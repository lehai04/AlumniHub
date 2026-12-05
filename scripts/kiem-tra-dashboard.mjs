import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
const dir = "output/cms-dashboard";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/admin/login`);
  await page.locator("input[name=username]").fill("admin");
  await page
    .locator("input[name=password]")
    .fill(env.STAFF_ADMIN_PASSWORD || env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/admin", { timeout: 45000 });
  await page.getByRole("heading", { name: "Tổng quan Alumni Hub" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const profilesResponse = await page.request.get(
    `${origin}/api/admin/applications`,
  );
  assert.equal(profilesResponse.status(), 200);
  const { applications } = await profilesResponse.json();
  assert.equal(
    await page.locator(".insights-stat > strong").first().textContent(),
    new Intl.NumberFormat("vi-VN").format(applications.length),
  );
  assert.equal(await page.locator(".cms-nav [aria-current=page]").count(), 1);
  assert.equal(await page.locator(".insights-warning").count(), 0);
  await page.screenshot({
    path: `${dir}/dashboard-desktop.png`,
    fullPage: true,
  });
  await page.screenshot({
    path: `${dir}/dashboard-preview.png`,
    fullPage: false,
  });
  await page
    .getByRole("combobox", { name: "Khoảng thời gian biểu đồ hồ sơ" })
    .selectOption("3");
  assert.equal(await page.locator(".insights-month").count(), 3);
  await page
    .getByRole("button", { name: "Xem bảng số liệu", exact: false })
    .click();
  assert.equal(await page.locator(".insights-data tbody tr").count(), 3);
  await page.getByRole("button", { name: "Đóng cửa sổ", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Khoảng thời gian biểu đồ hồ sơ" })
    .selectOption("12");
  assert.equal(await page.locator(".insights-month").count(), 12);
  await page
    .getByRole("combobox", { name: "Khoảng thời gian biểu đồ hồ sơ" })
    .selectOption("6");
  const responsive = [];
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const sizes = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.ok(sizes.document <= width, JSON.stringify(sizes));
    responsive.push(sizes);
    await page.screenshot({
      path: `${dir}/dashboard-${width}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${origin}/admin/pages/alumni-card`);
  await page.waitForURL("**/admin/pages/alumni-card");
  assert.equal(await page.locator(".cms-nav [aria-current=page]").count(), 1);
  const reviewerPassword =
    env.STAFF_REVIEWER_PASSWORD || env.LOCAL_REVIEWER_PASSWORD;
  let reviewer = "not configured";
  if (reviewerPassword) {
    const review = await browser.newPage();
    await review.goto(`${origin}/admin/login`);
    await review.locator("input[name=username]").fill("reviewer");
    await review.locator("input[name=password]").fill(reviewerPassword);
    await review
      .getByRole("button", { name: "Đăng nhập", exact: true })
      .click();
    await review.waitForURL("**/admin");
    await review
      .getByRole("heading", { name: "Tổng quan Alumni Hub" })
      .waitFor();
    assert.equal(await review.locator(".insights-stat").count(), 0);
    assert.equal(await review.locator(".cms-nav").getByRole("link").count(), 2);
    reviewer = "passed";
  }
  assert.deepEqual(errors, []);
  const result = {
    status: "passed",
    profiles: applications.length,
    responsive,
    periods: [3, 6, 12],
    reviewer,
    errors,
  };
  writeFileSync(`${dir}/verification.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
