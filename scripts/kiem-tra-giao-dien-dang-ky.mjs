import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";

const env = parseEnv(readFileSync(".env", "utf8"));
const origin = "http://127.0.0.1:8082";
const dir = "output/cms-registrations";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
const results = [];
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
  await page.waitForURL("**/admin");
  const events = await (
    await page.request.get(`${origin}/api/admin/events`)
  ).json();
  const empty = events.find((e) => e.registration_count === 0);
  const populated = events.find((e) => e.registration_count > 0);
  assert.ok(empty);
  assert.ok(populated);
  for (const [kind, event] of [
    ["empty", empty],
    ["populated", populated],
  ]) {
    const path = `/admin/events/${event.slug}/registrations`;
    const report = await (
      await page.request.get(`${origin}/api${path}`)
    ).json();
    const response = await page.goto(origin + path, {
      waitUntil: "networkidle",
    });
    assert.equal(response.status(), 200);
    assert.equal(
      await page.locator(".registration-metrics dd").nth(0).textContent(),
      String(report.registration_count),
    );
    assert.equal(
      await page.locator(".registration-metrics dd").nth(1).textContent(),
      String(report.expected_attendees),
    );
    const exported = await page.request.get(`${origin}/api${path}-export`);
    assert.equal(exported.status(), 200);
    assert.ok(exported.headers()["content-type"].includes("spreadsheetml"));
    assert.equal((await exported.body()).subarray(0, 2).toString(), "PK");
    if (kind === "empty")
      await page.getByText("Chưa có lượt đăng ký", { exact: true }).waitFor();
    if (kind === "populated") {
      assert.equal(
        await page.locator(".cms-data-table tbody tr").count(),
        Math.min(report.registrations.length, 10),
      );
      const query =
        report.registrations[0].full_name ||
        report.registrations[0].alumni_code;
      await page.getByRole("searchbox").fill(query);
      assert.ok(await page.locator(".cms-data-table tbody tr").count());
      const refreshed = page.waitForResponse(
        (r) => r.url().includes(path) && r.request().headers().rsc === "1",
      );
      await page
        .getByRole("button", { name: "Cập nhật danh sách", exact: true })
        .click();
      assert.equal((await refreshed).status(), 200);
      assert.equal(await page.getByRole("searchbox").inputValue(), query);
      await page.getByRole("searchbox").fill("");
      const automatic = await page.waitForResponse(
        (r) => r.url().includes(path) && r.request().headers().rsc === "1",
        { timeout: 22000 },
      );
      assert.equal(automatic.status(), 200);
      await page
        .getByRole("button", { name: "Chi tiết", exact: false })
        .first()
        .click();
      await page.locator("dialog[open]").waitFor();
      assert.ok(await page.locator(".registration-person").textContent());
      assert.ok(await page.locator(".registration-guests").textContent());
      await page
        .getByRole("button", { name: "Đóng chi tiết", exact: true })
        .click();
    }
    await page.getByRole("heading", { level: 1 }).click();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${dir}/${kind}-desktop.png` });
    await page.setViewportSize({ width: 390, height: 1000 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: `${dir}/${kind}-mobile.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 1100 });
    results.push({
      kind,
      slug: event.slug,
      registrations: report.registration_count,
      export: true,
    });
  }
  assert.deepEqual(errors, []);
  writeFileSync(
    `${dir}/verification.json`,
    JSON.stringify({ results, errors, refresh: true, search: true }, null, 2),
  );
  console.log(
    JSON.stringify({
      status: "passed",
      results,
      errors,
      refresh: true,
      search: true,
    }),
  );
} finally {
  await browser.close();
}
