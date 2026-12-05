import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
const dir = "output/cms-details";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
const results = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/admin/login`);
  await page.locator("input[name=username]").fill("admin");
  await page
    .locator("input[name=password]")
    .fill(env.STAFF_ADMIN_PASSWORD || env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/admin");
  for (const [name, path] of [
    ["events", "/admin/events"],
    ["applications", "/admin/applications"],
    ["community", "/admin/community"],
    ["members", "/admin/community?tab=members"],
    ["career", "/admin/career"],
  ]) {
    await page.setViewportSize({ width: 1440, height: 1050 });
    await page.goto(origin + path, { waitUntil: "networkidle" });
    await page
      .locator(".cms-data-actions")
      .getByRole("button", { name: "Chi tiết", exact: false })
      .first()
      .click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    assert.ok(await dialog.locator(".cms-record-overview").count());
    assert.ok(await dialog.locator(".cms-detail-section").count());
    assert.equal(await dialog.locator("details").count(), 0);
    const header = await dialog
      .locator(":scope > header")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(header, "rgb(24, 34, 56)");
    if (name === "events") {
      assert.equal(await dialog.locator("input[name=capacity]").count(), 1);
      assert.ok(
        await dialog
          .getByRole("heading", { name: "Thiết lập đăng ký", exact: true })
          .count(),
      );
    }
    if (name === "applications")
      assert.ok(
        await dialog
          .getByRole("heading", { name: "Liên hệ & Nghề nghiệp", exact: true })
          .count(),
      );
    if (name === "members")
      assert.equal(await dialog.locator("textarea[name=note]").count(), 1);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${dir}/${name}-desktop.png` });
    await page.setViewportSize({ width: 390, height: 900 });
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      `${name} dialog overflow`,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${name} page overflow`,
    );
    await page.screenshot({ path: `${dir}/${name}-mobile.png` });
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    assert.equal(await page.evaluate(() => document.body.style.overflow), "");
    results.push({ name, dialog: true, mobile: true });
  }
  const events = await (
    await page.request.get(`${origin}/api/admin/events`)
  ).json();
  const news = await (
    await page.request.get(`${origin}/api/admin/news`)
  ).json();
  const paths = [
    "/admin/homepage",
    "/admin/pages/alumni-card",
    "/admin/pages/news",
    `/admin/items/events/${events[0].slug}`,
    `/admin/items/news/${news[0].slug}`,
  ];
  for (const path of paths) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    const response = await page.goto(origin + path, {
      waitUntil: "networkidle",
    });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator(".cms-editor-heading").count(), 1);
    if (path === "/admin/pages/alumni-card")
      await page.screenshot({ path: `${dir}/editor-desktop.png` });
    await page.setViewportSize({ width: 390, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${path} overflow`,
    );
    results.push({ path, editor: true });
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
