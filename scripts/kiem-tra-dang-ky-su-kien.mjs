/** Kiểm tra biểu mẫu đăng ký trên stack tạm của kiem-tra-toan-bo.mjs. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium, expect } from "@playwright/test";

assert.equal(
  process.env.ALUMNI_CHECK,
  "true",
  "Chỉ chạy trên stack kiểm thử biệt lập.",
);
const baseURL = process.env.SMOKE_URL;
assert.ok(baseURL && new URL(baseURL).hostname === "127.0.0.1");
const browser = await chromium.launch({
  ...(process.platform === "win32" ? { channel: "msedge" } : {}),
  headless: true,
});
try {
  const context = await browser.newContext({ baseURL });
  const api = context.request;
  const adminLogin = await api.post("/api/admin/session", {
    data: {
      username: "admin",
      password: process.env.LOCAL_ADMIN_PASSWORD,
    },
  });
  assert.equal(adminLogin.status(), 200);
  const slug = `browser-guests-${randomUUID()}`;
  const created = await api.post("/api/admin/events", {
    data: {
      slug,
      title: "Kiểm tra người đi kèm",
      description: "Dữ liệu thử nghiệm",
      location: "Văn Lang",
      startsAt: "2030-04-01T10:00:00+07:00",
      capacity: 6,
      guestLimit: 5,
    },
  });
  assert.equal(created.status(), 201);
  assert.equal(
    (
      await api.post(`/api/admin/events/${slug}/publish`, { data: {} })
    ).status(),
    200,
  );
  assert.equal(
    (
      await api.post("/api/session", {
        data: {
          username: "alumni",
          password: process.env.LOCAL_ALUMNI_PASSWORD,
        },
      })
    ).status(),
    200,
  );
  const cmsPage = await context.newPage();
  await cmsPage.goto("/admin/events");
  await cmsPage
    .getByRole("searchbox", { name: "Tìm sự kiện", exact: true })
    .fill("Kiểm tra người đi kèm");
  const eventCard = cmsPage.locator(".cms-data-table tbody tr").filter({
    has: cmsPage.getByText("Kiểm tra người đi kèm", { exact: true }),
  });
  await expect(eventCard).toContainText("0 lượt đăng ký");
  await eventCard.getByRole("link", { name: /Đăng ký/ }).click();
  await expect(
    cmsPage.getByText("Chưa có lượt đăng ký", { exact: true }),
  ).toBeVisible();
  await expect(cmsPage.getByText("Tự cập nhật mỗi 15 giây")).toBeVisible();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/events/${slug}`);
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const select = dialog.locator('select[name="guests"]');
  await expect(select.locator("option")).toHaveCount(6);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await select.selectOption("5");
    await expect(dialog.locator("fieldset")).toHaveCount(5);
    assert.equal(
      await dialog.evaluate((el) => el.scrollWidth > el.clientWidth),
      false,
    );
    await select.selectOption("2");
    await expect(dialog.locator("fieldset")).toHaveCount(2);
    await select.selectOption("0");
    await expect(dialog.locator("fieldset")).toHaveCount(0);
  }
  await select.selectOption("5");
  assert.equal(
    await dialog.locator("form").evaluate((form) => form.checkValidity()),
    false,
  );
  for (let index = 0; index < 5; index++) {
    await dialog
      .locator(`[name="guest-${index}-name"]`)
      .fill(`Khách ${index + 1}`);
    await dialog
      .locator(`[name="guest-${index}-phone"]`)
      .fill(`090123456${index}`);
  }
  await dialog.locator('[name="guest-0-email"]').fill("guest@example.test");
  assert.equal(
    await dialog.locator("form").evaluate((form) => form.checkValidity()),
    true,
  );
  const registered = page.waitForResponse(
    (response) =>
      response.url().endsWith(`/api/events/${slug}/registrations`) &&
      response.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: "Đăng ký", exact: true }).click();
  assert.equal((await registered).status(), 201);
  await expect(dialog).not.toBeVisible();
  await page.getByRole("button", { name: "Đã đăng ký", exact: true }).click();
  await expect(dialog.getByText("Khách 5", { exact: false })).toBeVisible();
  const own = await (await api.get(`/api/events/${slug}/registrations`)).json();
  assert.equal(own.registration.guests, 5);
  assert.equal(own.registration.guest_details.length, 5);
  assert.equal(own.registration.guest_details[1].email, "");
  const report = await (
    await api.get(`/api/admin/events/${slug}/registrations`)
  ).json();
  assert.deepEqual(
    report.registrations[0].guest_details,
    own.registration.guest_details,
  );
  await cmsPage.bringToFront();
  await expect(
    cmsPage.locator(".registration-report .cms-data-table tbody tr"),
  ).toHaveCount(1, { timeout: 25000 });
  await cmsPage
    .getByRole("button", { name: "Chi tiết", exact: false })
    .first()
    .click();
  const guestPanel = cmsPage.locator("dialog[open] .registration-guests");
  for (const text of [
    "Khách 5",
    "0901234564",
    "guest@example.test",
    "Không cung cấp",
  ])
    await expect(guestPanel).toContainText(text);
  await cmsPage
    .getByRole("button", { name: "Đóng chi tiết", exact: true })
    .click();
  await cmsPage.goto("/admin/events");
  await cmsPage
    .getByRole("searchbox", { name: "Tìm sự kiện", exact: true })
    .fill("Kiểm tra người đi kèm");
  await expect(eventCard).toContainText("1 lượt đăng ký");
  await expect(eventCard).toContainText("6/6 người");
  await eventCard.getByRole("link", { name: /Đăng ký/ }).click();
  page.once("dialog", (confirmation) => confirmation.accept());
  await dialog
    .getByRole("button", { name: "Hủy đăng ký", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(
    dialog.getByText("Sau khi hủy, bạn chỉ có thể đăng ký lại cho bản thân."),
  ).toBeVisible();
  await expect(dialog.locator("fieldset")).toHaveCount(0);
  await expect(select).toHaveCount(0);
  await cmsPage.bringToFront();
  await expect(
    cmsPage.getByText("Chưa có lượt đăng ký", { exact: true }),
  ).toBeVisible({ timeout: 25_000 });
  await cmsPage.goto("/admin/events");
  await cmsPage
    .getByRole("searchbox", { name: "Tìm sự kiện", exact: true })
    .fill("Kiểm tra người đi kèm");
  await expect(eventCard).toContainText("0 lượt đăng ký");
  await expect(eventCard).toContainText("0/6 người");
  assert.deepEqual(errors, []);
  console.log(
    "Browser: desktop/mobile guest fields, required contacts, optional email, five-person booking, live CMS report/counts and cancellation passed",
  );
} finally {
  await browser.close();
}
