import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
const dir = "output/cms-excel-profile";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  async function login(target, username, password) {
    await target.goto(`${origin}/admin/login`);
    await target.locator("input[name=username]").fill(username);
    await target.locator("input[name=password]").fill(password);
    await target
      .getByRole("button", { name: "Đăng nhập", exact: true })
      .click();
    await target.waitForURL("**/admin");
  }
  await login(
    page,
    "admin",
    env.STAFF_ADMIN_PASSWORD || env.LOCAL_ADMIN_PASSWORD,
  );
  await page.goto(`${origin}/admin/events`);
  const surface = page.locator(".cms-data-surface").first();
  async function exportRows() {
    const download = page.waitForEvent("download");
    await surface
      .getByRole("button", { name: "Xuất Excel", exact: true })
      .click();
    const file = await download;
    assert.ok(file.suggestedFilename().endsWith(".xlsx"));
    const path = `${dir}/${file.suggestedFilename()}`;
    await file.saveAs(path);
    const files = unzipSync(readFileSync(path));
    assert.ok(files["[Content_Types].xml"]);
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
    assert.ok(sheet.includes("inlineStr"));
    assert.ok(!sheet.includes("<f>"), "No executable spreadsheet formulas");
    assert.ok(sheet.includes("autoFilter") && sheet.includes('state="frozen"'));
    const expected = Number(
      (
        await surface.locator(".cms-data-pagination > span").textContent()
      ).match(/\/\s*(\d+)/)[1],
    );
    const count = (sheet.match(/<row /g) || []).length - 1;
    assert.equal(
      count,
      expected,
      "All filtered rows exported across pagination",
    );
    return { count, path, sheet };
  }
  const all = await exportRows();
  assert.ok(all.count > 10, "Export includes subsequent pages");
  const title = await surface.locator(".cms-data-title").first().textContent();
  await surface.getByRole("searchbox").fill(title);
  const filtered = await exportRows();
  assert.ok(filtered.count < all.count);
  assert.ok(
    filtered.sheet.includes(
      title
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;"),
    ),
  );
  await surface.getByRole("searchbox").fill("zzzz-no-results-excel");
  await surface
    .getByRole("button", { name: "Xuất Excel", exact: true })
    .isDisabled()
    .then(assert.ok);
  results.push({
    excel: "passed",
    allRows: all.count,
    filteredRows: filtered.count,
  });
  await page.goto(`${origin}/admin/career`);
  const audit = page.locator("#career-admin-audit");
  assert.ok(!(await audit.textContent()).includes("create_job"));
  assert.ok(!(await audit.textContent()).includes("moderate_job"));
  results.push({ audit: "Vietnamese labels" });
  await page.goto(`${origin}/admin/news`);
  const newsRows = await page.locator(".news-list-table tbody tr").count();
  if (newsRows) {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Xuất Excel", exact: true }).click();
    const newsFile = await download;
    await newsFile.saveAs(`${dir}/news.xlsx`);
    const sheet = strFromU8(
      unzipSync(readFileSync(`${dir}/news.xlsx`))["xl/worksheets/sheet1.xml"],
    );
    assert.ok(sheet.includes("Tác giả"));
    assert.ok(await page.locator(".cms-data-status svg").count());
    results.push({ newsExcel: "passed" });
  }
  await page.setViewportSize({ width: 390, height: 900 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: `${dir}/news-mobile.png`, fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto(`${origin}/admin/profile`);
  await page
    .getByRole("heading", { name: "Hồ sơ của tôi", exact: true })
    .waitFor();
  assert.match(await page.title(), /Hồ sơ quản trị viên/);
  assert.match(
    await page.locator('meta[name="robots"]').getAttribute("content"),
    /noindex/,
  );
  assert.equal(
    await page.locator('.cms-nav a[aria-current="page"]').textContent(),
    "Hồ sơ của tôi",
  );
  await page.screenshot({ path: `${dir}/profile-desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 900 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: `${dir}/profile-mobile.png`, fullPage: true });
  results.push({ profile: "passed", mobile: "390px, no overflow" });
  const anonymous = await browser.newContext();
  const guest = await anonymous.newPage();
  await guest.goto(`${origin}/admin/profile`);
  assert.ok(guest.url().includes("/admin/login"));
  await anonymous.close();
  const reviewerPassword =
    env.STAFF_REVIEWER_PASSWORD || env.LOCAL_REVIEWER_PASSWORD;
  if (reviewerPassword) {
    const context = await browser.newContext();
    const reviewer = await context.newPage();
    await login(reviewer, "reviewer", reviewerPassword);
    await reviewer.goto(`${origin}/admin/profile`);
    assert.match(
      await reviewer.locator(".cms-profile-banner").textContent(),
      /Người duyệt nội dung/,
    );
    assert.equal(
      await reviewer.locator('.cms-nav a[href="/admin/applications"]').count(),
      0,
    );
    results.push({ reviewer: "profile and restricted navigation passed" });
    await context.close();
  }
  assert.deepEqual(errors, []);
  writeFileSync(
    `${dir}/verification.json`,
    JSON.stringify({ results, errors }, null, 2),
  );
  console.log(JSON.stringify({ status: "passed", results, errors }));
} finally {
  await browser.close();
}
