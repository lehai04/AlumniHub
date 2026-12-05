import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import pg from "pg";
import { checkNotificationNavigation } from "./kiem-tra-dieu-huong-thong-bao.mjs";

const origin = process.env.SMOKE_URL;
await mkdir("output", { recursive: true });
assert.ok(
  process.env.ALUMNI_CHECK === "true" &&
    new URL(origin).hostname === "127.0.0.1",
);
const browser = await chromium.launch({ channel: "chrome", headless: true });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const errors = [];
const progress = (value) => console.log("Notifications: " + value);
try {
  const admin = await browser.newContext();
  assert.ok(
    (
      await admin.request.post(origin + "/api/admin/session", {
        data: { username: "admin", password: process.env.LOCAL_ADMIN_PASSWORD },
      })
    ).ok(),
  );
  async function account() {
    const context = await browser.newContext();
    const email = "notifications-" + randomUUID() + "@example.test",
      password = randomUUID();
    const created = await context.request.post(origin + "/api/applications", {
      data: {
        email,
        password,
        fullName: "Cựu sinh viên kiểm thử",
        identifierType: "mssv",
        identifier: randomUUID().replaceAll("-", "").slice(0, 16),
        faculty: "Khoa kiểm thử",
        phone: "0901234567",
      },
    });
    assert.equal(created.status(), 201);
    assert.ok(
      (
        await context.request.post(origin + "/api/session", {
          data: { email, password },
        })
      ).ok(),
    );
    const session = await (
      await context.request.get(origin + "/api/session")
    ).json();
    assert.ok(
      (
        await admin.request.post(
          origin + "/api/admin/applications/" + session.account.id + "/approve",
          { data: { verified: true } },
        )
      ).ok(),
    );
    return { context, id: session.account.id, email, password };
  }
  const member = await account(),
    other = await account();
  const fixtureIds = [];
  for (let i = 0; i < 26; i++) {
    const kind = i % 2 ? "interaction:comment:" : "system-test:";
    const row = await db.query(
      `INSERT INTO career_notifications(account_id,event_key,title,body,href,created_at,actor_ids) VALUES($1,$2,$3,$4,$5,'2026-12-03T02:00:00.123456Z',ARRAY[$6::uuid]) RETURNING id`,
      [
        member.id,
        kind + randomUUID(),
        i % 2
          ? "Cựu sinh viên kiểm thử đã bình luận về bài viết của bạn."
          : "Thông tin sự kiện Alumni Văn Lang",
        "Cập nhật dành cho tài khoản kiểm thử",
        i === 0 ? "/missing-notification-content" : "/alumni-card#my-card",
        other.id,
      ],
    );
    fixtureIds.push(row.rows[0].id);
  }
  const get = async (params = "") => {
    const r = await member.context.request.get(
      origin + "/api/career/notifications?view=inbox" + params,
    );
    assert.equal(r.status(), 200);
    return r.json();
  };
  const inbox = await get();
  assert.equal(inbox.unreadCount, 27);
  assert.equal(inbox.items.length, 20);
  assert.ok(inbox.nextCursor);
  const second = await get("&cursor=" + encodeURIComponent(inbox.nextCursor));
  assert.equal(second.items.length, 7);
  assert.equal(
    new Set([...inbox.items, ...second.items].map((i) => i.id)).size,
    27,
  );
  assert.ok(
    (await get("&filter=interactions")).items.every(
      (i) => i.category === "interactions",
    ),
  );
  assert.equal(
    (
      await member.context.request.get(
        origin + "/api/career/notifications?view=inbox&filter=bad",
      )
    ).status(),
    400,
  );
  assert.equal(
    (
      await member.context.request.get(
        origin + "/api/career/notifications?view=inbox&cursor=bad",
      )
    ).status(),
    400,
  );
  for (const action of ["read", "unread"])
    assert.equal(
      (
        await other.context.request.post(
          origin + `/api/career/notifications/${fixtureIds[0]}/${action}`,
          { data: {} },
        )
      ).status(),
      404,
    );
  assert.equal(
    (
      await other.context.request.delete(
        origin + `/api/career/notifications/${fixtureIds[0]}`,
        { data: {} },
      )
    ).status(),
    404,
  );
  progress("API ownership, filters and pagination passed");
  const page = await member.context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  let requests = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/career/notifications") && ++requests < 35)
      console.log(
        "Notification request " + r.method() + " " + r.url().split("/api")[1],
      );
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(origin + "/events", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Thông báo/ }).click();
  const panel = page.locator(".notification-dropdown");
  await panel.waitFor({ state: "visible" });
  await panel
    .locator(".notification-row")
    .first()
    .waitFor({ state: "visible" });
  assert.equal(await panel.locator(".notification-row").count(), 20);
  assert.ok(
    await panel.evaluate(
      (e) =>
        e.getBoundingClientRect().width >= 400 &&
        e.getBoundingClientRect().width <= 440,
    ),
  );
  assert.ok(
    await panel.evaluate((e) => e.getBoundingClientRect().height <= 601),
  );
  await page.screenshot({ path: "output/thong-bao-desktop.png" });
  await panel
    .getByRole("button", { name: "Tùy chọn thông báo", exact: true })
    .click();
  await panel
    .getByRole("menuitem", { name: "Đánh dấu tất cả đã đọc", exact: true })
    .click();
  await page.waitForFunction(
    () => !document.querySelector(".header-notification-count"),
  );
  assert.equal((await get()).unreadCount, 0);
  await panel.getByRole("button", { name: "Chưa đọc", exact: true }).click();
  await panel
    .getByText("Bạn đã đọc tất cả thông báo.", { exact: true })
    .waitFor();
  await panel.getByRole("button", { name: "Tất cả", exact: true }).click();
  await panel.locator(".notification-row-more").first().click();
  await panel
    .getByRole("menuitem", { name: "Đánh dấu chưa đọc", exact: true })
    .click();
  await page.waitForFunction(
    () =>
      document.querySelector(".header-notification-count")?.textContent === "1",
  );
  await panel.locator(".notification-row-more").first().click();
  await panel
    .getByRole("menuitem", { name: "Xóa thông báo", exact: true })
    .click();
  await page.waitForFunction(
    () => !document.querySelector(".header-notification-count"),
  );
  assert.equal((await get()).unreadCount, 0);
  await panel
    .getByRole("button", { name: "Tùy chọn thông báo", exact: true })
    .click();
  await panel
    .getByRole("menuitem", { name: "Cài đặt thông báo", exact: true })
    .click();
  await Promise.all([
    page.waitForResponse(
      (r) =>
        r.url().endsWith("/notifications/settings") &&
        r.request().method() === "PATCH",
    ),
    panel.getByLabel("Thông báo tương tác", { exact: true }).uncheck(),
  ]);
  assert.equal((await get()).preferences.interactions, false);
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: /^Thông báo/ }).click();
  await panel.waitFor({ state: "visible" });
  await page.locator("h1").first().click();
  await panel.waitFor({ state: "hidden" });
  await member.context.request.patch(
    origin + "/api/career/notifications/settings",
    { data: { interactions: true, system: true } },
  );
  await page.goto(origin + "/career/notifications", {
    waitUntil: "domcontentloaded",
  });
  await page
    .locator(".notification-page .notification-row")
    .first()
    .waitFor({ state: "visible" });
  await page.locator(".notification-load-more").scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () =>
      document.querySelectorAll(".notification-page .notification-row")
        .length === 26,
  );
  progress("history pagination passed");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/events", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Thông báo/ }).click();
  await page.waitForURL("**/career/notifications");
  await page.locator(".notification-page").waitFor();
  assert.ok(
    await page
      .locator(".notification-page")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  );
  await page.screenshot({ path: "output/thong-bao-mobile.png" });
  // Nội dung gốc không còn: dùng thông báo thuộc chính tài khoản kiểm thử.
  assert.equal(
    (
      await member.context.request.post(
        `${origin}/api/career/notifications/${fixtureIds[0]}/unread`,
        { data: {} },
      )
    ).status(),
    200,
  );
  await page.goto(origin + "/career/notifications", {
    waitUntil: "domcontentloaded",
  });
  await page
    .locator(".notification-page")
    .getByRole("button", { name: "Chưa đọc", exact: true })
    .click();
  const missing = page.locator(
    '.notification-row-link[href="/missing-notification-content"]',
  );
  await missing.click();
  await page
    .getByText(
      "Nội dung đã bị xóa, không còn khả dụng hoặc bạn không có quyền xem.",
      { exact: true },
    )
    .waitFor();
  const navigationChecks = await checkNotificationNavigation({
    browser,
    db,
    origin,
    member,
    other,
    admin,
    page,
    fixtureIds,
  });
  assert.equal(errors.length, 0, errors.join("\n"));
  await writeFile(
    "output/ket-qua-thong-bao.json",
    JSON.stringify(
      {
        passed: true,
        checks: [
          "ownership",
          "pagination with identical timestamps",
          "filters",
          "read and unread",
          "delete",
          "preferences",
          "badge sync",
          "Escape and outside click",
          "history infinite scroll",
          "mobile route and overflow",
          "deleted target",
          ...navigationChecks,
        ],
        errors,
      },
      null,
      2,
    ),
  );
  console.log("Notification API and desktop/mobile browser checks passed");
} finally {
  await db.end();
  await browser.close();
}
