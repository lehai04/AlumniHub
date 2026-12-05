import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
mkdirSync("output/cms-news", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/admin/login`);
  await page.locator("input[name=username]").fill("admin");
  await page
    .locator("input[name=password]")
    .fill(env.STAFF_ADMIN_PASSWORD || env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/admin");
  await page.goto(`${origin}/admin/news`);
  await page.getByRole("heading", { name: "Tin tức", exact: true }).waitFor();
  const api = await page.request.get(`${origin}/api/admin/news`);
  assert.equal(api.status(), 200);
  const articles = await api.json();
  assert.equal(
    await page.locator(".news-list-table tbody tr").count(),
    Math.min(10, articles.length),
  );
  if (articles.length > 10) {
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    assert.equal(
      await page.locator(".news-list-table tbody tr").count(),
      Math.min(10, articles.length - 10),
    );
    await page
      .getByRole("button", { name: "Trang trước", exact: true })
      .click();
  }
  await page
    .getByRole("searchbox", { name: "Tìm bài viết" })
    .fill("zzzz-no-matching-article");
  await page
    .getByText("Không tìm thấy bài viết phù hợp", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Xóa bộ lọc", exact: true }).click();
  await page.getByRole("button", { name: /Bản nháp/ }).click();
  assert.equal(await page.locator(".news-status-published").count(), 0);
  await page.getByRole("button", { name: /Tất cả/ }).click();
  await page
    .getByRole("combobox", { name: "Sắp xếp bài viết" })
    .selectOption("title");
  const expected = [...articles].sort((a, b) =>
    a.title.localeCompare(b.title, "vi"),
  )[0];
  if (expected)
    assert.equal(
      await page.locator(".news-row-title").first().textContent(),
      expected.title,
    );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "output/cms-news/news-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 1000 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: "output/cms-news/news-mobile.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Tạo tin mới", exact: true }).click();
  await page.waitForURL("**/admin/news/new");
  assert.equal(await page.locator("input[name=slug]").count(), 1);
  await page.goto(`${origin}/admin/news`);
  await page.locator(".news-row-actions > a").first().click();
  await page
    .getByRole("heading", { name: "Biên tập bài tin", exact: true })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      status: "passed",
      articles: articles.length,
      checks: [
        "pagination",
        "search empty/reset",
        "status filter",
        "sort",
        "mobile overflow",
        "create route",
        "edit route",
      ],
      errors,
    }),
  );
} finally {
  await browser.close();
}
