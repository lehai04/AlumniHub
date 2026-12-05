/**
 * VAI TRÒ: Kiểm tra tìm kiếm trên banner và thao tác trang Việc làm local.
 * Chỉ đọc API; kiểm tra nút lưu của khách đưa đến trang đăng nhập.
 */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const origin = "http://127.0.0.1:8080";
const output = "artifacts/lam-dep-viec-lam";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
const capture = !process.argv.includes("--khong-chup");
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(
      (
        await page.goto(`${origin}/career`, { waitUntil: "networkidle" })
      ).status(),
      200,
    );
    assert.equal(await page.locator("h1").count(), 1);
    const banner = await page.locator(".career-masthead").boundingBox();
    const finder = await page
      .locator(".career-masthead .career-finder")
      .boundingBox();
    assert.ok(
      finder.y >= banner.y &&
        finder.y + finder.height <= banner.y + banner.height,
    );
    assert.ok(finder.x >= 0 && finder.x + finder.width <= width);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    for (
      let y = 0;
      y < (await page.evaluate(() => document.body.scrollHeight));
      y += 800
    ) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(80);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() =>
      [...document.images].every((image) => image.complete),
    );
    if (capture)
      await page.screenshot({
        path: `${output}/sau-${width}.png`,
        fullPage: true,
      });
    results.push({ width, searchOnBanner: true, overflow: false });
  }

  const current = await page.locator(".career-campaign h2").textContent();
  await page.getByRole("button", { name: "Banner tiếp theo" }).click();
  assert.notEqual(
    await page.locator(".career-campaign h2").textContent(),
    current,
  );
  await page.getByRole("button", { name: "Banner trước" }).click();
  assert.equal(
    await page.locator(".career-campaign h2").textContent(),
    current,
  );

  const cards = page.locator(".career-job-card");
  const initial = await cards.count();
  if (initial) {
    const save = cards
      .first()
      .getByRole("button", { name: "Lưu việc làm", exact: true });
    await save.click();
    await page.waitForURL("**/account");
    await page.goto(`${origin}/career`, { waitUntil: "networkidle" });
  }
  await page
    .locator(".career-industries")
    .getByRole("button", { name: "Marketing", exact: true })
    .click();
  assert.equal(
    await page.getByRole("combobox", { name: "Lọc ngành nghề" }).inputValue(),
    "Marketing",
  );
  await page.getByRole("button", { name: "Xóa bộ lọc", exact: true }).click();
  assert.equal(await cards.count(), initial);
  const more = page.getByRole("button", { name: "Xem thêm việc làm" });
  if (await more.count()) {
    await more.click();
    assert.ok((await cards.count()) > initial);
  }

  const form = page.locator(".career-masthead .career-finder");
  await form.locator('input[name="q"]').fill("Thiết kế");
  await form
    .locator('select[name="category"]')
    .selectOption({ label: "Thiết kế" });
  await form.getByRole("button", { name: "Tìm việc ngay" }).click();
  await page.waitForURL("**/career?**");
  const url = new URL(page.url());
  assert.equal(url.searchParams.get("q"), "Thiết kế");
  assert.equal(url.searchParams.get("category"), "Thiết kế");
  assert.deepEqual(errors, []);
  const report = {
    results,
    campaign: "passed",
    guestSaveToLogin: "passed",
    filters: "passed",
    search: "passed",
    errors,
  };
  await writeFile(`${output}/ket-qua.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
