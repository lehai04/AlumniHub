import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
const dir = "output/cms-unified";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
const errors = [];
const failed = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 500) failed.push({ url: r.url(), status: r.status() });
  });
  await page.goto(`${origin}/admin/login`);
  await page.locator("input[name=username]").fill("admin");
  await page
    .locator("input[name=password]")
    .fill(env.STAFF_ADMIN_PASSWORD || env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/admin");
  const routes = [
    ["events", "/admin/events"],
    ["applications", "/admin/applications"],
    ["services", "/admin/services"],
    ["community", "/admin/community"],
    ["members", "/admin/community?tab=members"],
    ["collaborations", "/admin/community?tab=collaborations"],
    ["tiers", "/admin/card-tiers"],
    ["career", "/admin/career"],
  ];
  for (const [name, route] of routes) {
    await page.setViewportSize({ width: 1440, height: 1050 });
    const response = await page.goto(origin + route, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    assert.equal(response.status(), 200, route);
    assert.ok((await page.locator(".cms-data-surface").count()) > 0, route);
    for (const table of await page.locator(".cms-data-table").all()) {
      const columns = await table.locator("thead th").count();
      for (const row of await table.locator("tbody tr").all())
        assert.equal(
          await row.locator("td").count(),
          columns,
          `${route} columns`,
        );
    }
    const surface = page.locator(".cms-data-surface").first();
    const rows = await surface.locator("tbody tr").count();
    const search = surface.getByRole("searchbox");
    await search.fill("zzzz-cms-no-result");
    assert.equal(await surface.locator("tbody tr").count(), 0, route);
    await search.fill("");
    assert.equal(await surface.locator("tbody tr").count(), rows, route);
    const next = surface.getByRole("button", {
      name: "Trang sau của bảng",
      exact: true,
    });
    if ((await next.count()) && (await next.isEnabled())) {
      const firstTitle = await surface
        .locator(".cms-data-title")
        .first()
        .textContent();
      await next.click();
      assert.notEqual(
        await surface.locator(".cms-data-title").first().textContent(),
        firstTitle,
      );
      await surface
        .getByRole("button", { name: "Trang trước của bảng", exact: true })
        .click();
    }
    if (
      await surface
        .getByRole("button", { name: "Chi tiết", exact: false })
        .count()
    ) {
      const open = surface
        .getByRole("button", { name: "Chi tiết", exact: false })
        .first();
      await open.click();
      const dialog = page.locator("dialog[open]");
      await dialog.waitFor();
      assert.ok(await dialog.locator(".cms-record-body").textContent());
      if (name === "events") {
        assert.equal(await dialog.locator("input[name=capacity]").count(), 1);
        assert.equal(
          await dialog
            .getByRole("link", { name: "Biên tập nội dung", exact: true })
            .count(),
          1,
        );
      }
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
      await open.click();
      await page
        .getByRole("button", { name: "Đóng chi tiết", exact: true })
        .click();
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    }
    await page.getByRole("heading", { level: 1 }).click();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.CMS_SKIP_SCREENSHOTS !== "true")
      await page.screenshot({
        path: `${dir}/${name}-desktop.png`,
        fullPage: false,
      });
    await page.setViewportSize({ width: 390, height: 900 });
    const size = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert.ok(size.scroll <= size.width, `${route} overflow ${size.scroll}`);
    if (
      await surface
        .getByRole("button", { name: "Chi tiết", exact: false })
        .count()
    ) {
      await surface
        .getByRole("button", { name: "Chi tiết", exact: false })
        .first()
        .click();
      assert.ok(
        await page
          .locator("dialog[open]")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
        "mobile dialog overflow",
      );
      if (process.env.CMS_SKIP_SCREENSHOTS !== "true")
        await page.screenshot({
          path: `${dir}/event-detail-mobile.png`,
          fullPage: false,
        });
      await page
        .getByRole("button", { name: "Đóng chi tiết", exact: true })
        .click();
    }
    results.push({ route, rows, mobile: size });
  }
  for (const route of [
    "/admin/events/new",
    "/admin/services/new",
    "/admin/homepage",
    "/admin/pages/alumni-card",
    "/admin/pages/news",
  ]) {
    const response = await page.goto(origin + route, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    assert.equal(response.status(), 200, route);
    assert.ok(await page.locator(".cms-manage").count(), route);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${route} mobile overflow`,
    );
    results.push({ route, form: true });
  }
  const profiles = await (
    await page.request.get(`${origin}/api/admin/applications`)
  ).json();
  const withCode = profiles.applications.find((row) => row.code);
  if (withCode) {
    await page.goto(
      `${origin}/admin/applications?code=${encodeURIComponent(withCode.code)}`,
    );
    await page.locator("dialog[open]").waitFor();
    assert.equal(
      await page.locator("dialog[open] h2").first().textContent(),
      withCode.full_name,
    );
    await page
      .getByRole("button", { name: "Đóng chi tiết", exact: true })
      .click();
    results.push({ barcode: true });
  }
  const posts = await (
    await page.request.get(`${origin}/api/admin/community/posts?page=1`)
  ).json();
  const mediaId = posts.flatMap((post) => post.media_ids ?? [])[0];
  if (mediaId) {
    const path = `${origin}/api/admin/community/media/${mediaId}?metadata=1`;
    const media = await page.request.get(path);
    assert.equal(media.status(), 200, "staff can read media metadata");
    assert.ok((await media.json()).mime);
    const anonymous = await browser.newContext();
    assert.equal(
      (await anonymous.request.get(path)).status(),
      401,
      "anonymous cannot read admin media",
    );
    await anonymous.close();
    assert.equal(
      (
        await page.request.get(
          `${origin}/api/admin/community/media/00000000-0000-4000-8000-000000000000?metadata=1`,
        )
      ).status(),
      404,
    );
    results.push({ staffMedia: true, anonymousMediaDenied: true });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  writeFileSync(
    `${dir}/verification.json`,
    JSON.stringify({ results, errors, failed }, null, 2),
  );
  console.log(JSON.stringify({ status: "passed", results, errors, failed }));
} finally {
  await browser.close();
}
