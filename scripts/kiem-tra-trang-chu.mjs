/**
 * VAI TRÒ: Kiểm tra trang chủ, dữ liệu câu chuyện và tìm kết nối.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const origin = "http://127.0.0.1:8080";
const directory = "artifacts/home-alumni";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const events = await (await page.request.get(`${origin}/api/events`)).json();
  const articles = await (await page.request.get(`${origin}/api/news`)).json();
  const now = Date.now();
  const expected = events
    .filter((event) => Date.parse(event.starts_at) >= now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
    .slice(0, 3);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(
      (await page.goto(origin, { waitUntil: "networkidle" })).status(),
      200,
    );
    assert.ok(
      await page
        .getByRole("heading", { name: "Người Văn Lang", exact: true })
        .isVisible(),
    );
    const actual = await page
      .locator("#events .home-story h3")
      .allTextContents();
    assert.deepEqual(
      actual,
      expected.map((event) => event.title),
    );
    assert.equal(
      await page.locator("#events .home-event-status").count(),
      expected.length,
    );
    const storyCount = Math.min(
      3,
      articles.filter((article) => article.tags?.includes("Câu chuyện Alumni"))
        .length,
    );
    assert.equal(
      await page.locator(".home-alumni-grid article").count(),
      storyCount,
    );
    if (!storyCount)
      assert.ok(await page.locator(".home-alumni-invitation").isVisible());
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    // Trigger lazy images before capturing the complete page.
    for (
      let y = 0;
      y < (await page.evaluate(() => document.body.scrollHeight));
      y += 700
    ) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(80);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() =>
      [...document.images].every((image) => image.complete),
    );
    await page.screenshot({
      path: `${directory}/home-${width}.png`,
      fullPage: true,
    });
    results.push({
      width,
      events: actual.length,
      stories: storyCount,
      overflow: false,
    });
  }
  await page.getByLabel("Bạn muốn kết nối với ai?").fill("Kiến trúc");
  await page.getByRole("button", { name: "Tìm cựu sinh viên" }).click();
  await page.waitForURL("**/community?**");
  assert.equal(new URL(page.url()).searchParams.get("q"), "Kiến trúc");
  const login = page
    .getByRole("link", { name: "Đăng nhập", exact: true })
    .last();
  const href = await login.getAttribute("href");
  const next = new URL(href, origin).searchParams.get("next");
  assert.equal(new URL(next, origin).searchParams.get("q"), "Kiến trúc");
  await login.click();
  await page.waitForURL("**/account?**");
  assert.equal(new URL(page.url()).searchParams.get("next"), next);
  assert.deepEqual(errors, []);
  await writeFile(
    `${directory}/results.json`,
    JSON.stringify({ results, guestSearch: "passed", errors }, null, 2),
  );
  console.log(JSON.stringify({ results, guestSearch: "passed", errors }));
} finally {
  await browser.close();
}
