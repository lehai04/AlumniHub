import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
const dir = "output/cms-no-accordion";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
const results = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/admin/login`);
  await page.locator("input[name=username]").fill("admin");
  await page
    .locator("input[name=password]")
    .fill(env.STAFF_ADMIN_PASSWORD || env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/admin");
  const cases = [
    ["/admin/services", "Hộp thư thử nghiệm local"],
    ["/admin/career", "+ Thêm danh mục"],
    ["/admin/card-tiers", "Tiêu chí và quy trình phân hạng"],
    ["/admin", "Xem bảng số liệu"],
  ];
  for (const [route, name] of cases) {
    await page.goto(origin + route, { waitUntil: "networkidle" });
    assert.equal(
      await page.locator("details").count(),
      0,
      `${route} no accordion`,
    );
    const trigger = page.getByRole("button", { name, exact: false });
    assert.ok((await trigger.boundingBox()).width < 500, "compact action");
    await trigger.click();
    await page.locator("dialog[open]").waitFor();
    if (route === "/admin/services")
      assert.equal(
        await page.locator("dialog[open] input[type=email]").count(),
        1,
      );
    if (route === "/admin/career")
      assert.equal(
        await page.locator("dialog[open] input[name=name]").count(),
        1,
      );
    if (route === "/admin")
      assert.equal(await page.locator("dialog[open] tbody tr").count(), 6);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    if (route === "/admin/services")
      await page.screenshot({ path: `${dir}/services.png` });
    results.push({ route, compactButton: true, dialog: true });
  }
  await page.goto(`${origin}/admin/career`, { waitUntil: "networkidle" });
  const firstJob = page
    .locator(".cms-data-surface")
    .first()
    .getByRole("button", { name: "Chi tiết", exact: false })
    .first();
  if (await firstJob.count()) {
    await firstJob.click();
    assert.equal(
      await page.locator("dialog[open] details").count(),
      0,
      "compact job preview has no accordion",
    );
    await page
      .getByRole("button", { name: "Đóng chi tiết", exact: true })
      .click();
  }
  await page
    .getByRole("link", { name: "Trang giới thiệu", exact: true })
    .click();
  await page.waitForURL("**/admin/pages");
  assert.equal(await page.locator(".cms-data-table tbody tr").count(), 6);
  assert.equal(await page.locator(".cms-nav [aria-current=page]").count(), 1);
  const cardRow = page
    .locator(".cms-data-table tbody tr")
    .filter({ has: page.getByText("Thẻ Alumni", { exact: true }) });
  await cardRow.getByRole("link", { name: "Biên tập", exact: false }).click();
  await page.waitForURL("**/admin/pages/alumni-card");
  assert.equal(
    await page.locator("details:not(.alumni-editor-preview details)").count(),
    0,
  );
  const title = page.getByRole("textbox", {
    name: "Tiêu đề banner",
    exact: true,
  });
  const initial = await title.inputValue();
  await title.fill(`${initial} (kiểm tra chưa lưu)`);
  await page
    .locator(".alumni-editor-sections")
    .getByRole("button", { name: /Câu hỏi thường gặp/ })
    .click();
  assert.equal(await page.locator(".alumni-editor-group:visible").count(), 1);
  await page
    .locator(".alumni-editor-sections")
    .getByRole("button", { name: "Banner & Nút hành động", exact: true })
    .click();
  assert.equal(await title.inputValue(), `${initial} (kiểm tra chưa lưu)`);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(
    await page
      .getByRole("textbox", { name: "Tiêu đề banner", exact: true })
      .inputValue(),
    initial,
  );
  await page.screenshot({ path: `${dir}/editor-sections.png` });
  for (const route of [
    "/admin/pages",
    "/admin/pages/alumni-card",
    "/admin/services",
    "/admin/card-tiers",
  ]) {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(origin + route, { waitUntil: "networkidle" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${route} mobile overflow`,
    );
  }
  const anonymous = await browser.newContext();
  const anon = await anonymous.newPage();
  await anon.goto(`${origin}/admin/pages`);
  await anon.waitForURL("**/admin/login");
  await anonymous.close();
  assert.deepEqual(errors, []);
  writeFileSync(
    `${dir}/verification.json`,
    JSON.stringify(
      { results, editorStatePreserved: true, anonymousDenied: true, errors },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      status: "passed",
      results,
      editorStatePreserved: true,
      anonymousDenied: true,
      errors,
    }),
  );
} finally {
  await browser.close();
}
