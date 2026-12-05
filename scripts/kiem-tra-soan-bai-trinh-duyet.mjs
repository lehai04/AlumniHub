import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { expect } from "@playwright/test";

export async function checkComposerBrowser({
  browser,
  origin,
  cookie,
  pool,
  account,
  call,
  admin,
}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const [name, value] = cookie.split("=");
  await context.addCookies([{ name, value, url: origin }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", async (response) => {
    if (
      response.status() >= 400 &&
      response.url().includes("/api/community/media")
    ) {
      console.error(
        "Composer upload rejected",
        response.status(),
        await response.text().catch(() => "Response closed"),
      );
    }
  });
  const dialog = page.getByRole("dialog");
  const click = (label) =>
    dialog.getByRole("button", { name: label, exact: true }).click();
  const more = async (label) => {
    await click("Khác");
    await expect(
      dialog.getByRole("heading", { name: "Thêm vào bài viết", exact: true }),
    ).toBeVisible();
    await click(label);
  };
  const open = async () => {
    await page
      .getByRole("button", { name: "Tạo bài viết", exact: true })
      .click();
    await expect(
      dialog.getByLabel("Nội dung bài viết", { exact: true }),
    ).toBeEnabled();
  };
  await page.goto(`${origin}/community`);
  await open();
  await mkdir("output/composer", { recursive: true });
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.screenshot({
      animations: "disabled",
      path: `output/composer/empty-${width}.png`,
    });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(
    dialog.locator(".community-editor-options > button"),
  ).toHaveCount(7);
  await expect(
    dialog.getByRole("button", { name: "Đăng bài", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await open();
  await dialog
    .getByLabel("Nội dung bài viết", { exact: true })
    .fill("Chia sẻ kinh nghiệm cùng cộng đồng Văn Lang.");
  await click("Khác");
  await expect(dialog.locator(".community-more-grid > button")).toHaveCount(12);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      `Modal overflow at ${width}`,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `Page overflow at ${width}`,
    );
    await mkdir("output/composer", { recursive: true });
    await page.screenshot({
      animations: "disabled",
      path: `output/composer/more-${width}.png`,
    });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await click("Quay lại tạo bài viết");
  await expect(
    dialog.getByLabel("Nội dung bài viết", { exact: true }),
  ).toHaveValue("Chia sẻ kinh nghiệm cùng cộng đồng Văn Lang.");
  await click("Gắn thẻ");
  await dialog
    .getByLabel("Tìm theo họ tên hoặc mã Alumni")
    .fill("Community Test 2");
  await dialog
    .locator(".community-panel-list > button")
    .filter({ hasText: "Community Test 2" })
    .click();
  await click("Xác nhận");
  await expect(dialog.locator(".community-extras-preview")).toContainText(
    "Community Test 2",
  );
  await click("Cảm xúc/Hoạt động");
  await click("😊 vui vẻ");
  await click("Xác nhận");
  await click("Check-in");
  await dialog.getByLabel("Hoặc nhập địa điểm").fill("Văn Lang – buổi gặp mặt");
  await click("Xác nhận");
  await click("Thăm dò ý kiến");
  await dialog
    .getByLabel("Câu hỏi", { exact: true })
    .fill("Bạn muốn tham gia hoạt động nào?");
  await dialog
    .getByLabel("Lựa chọn 1", { exact: true })
    .fill("Kết nối nghề nghiệp");
  await dialog.getByLabel("Lựa chọn 2", { exact: true }).fill("Gặp gỡ bạn học");
  await click("Xác nhận");
  await click("Liên kết");
  await dialog
    .getByLabel("Liên kết, mỗi dòng một địa chỉ")
    .fill("javascript:alert(1)");
  await click("Xác nhận");
  await expect(dialog.getByRole("alert")).toContainText("HTTP/HTTPS");
  await dialog
    .getByLabel("Liên kết, mỗi dòng một địa chỉ")
    .fill("https://example.test/alumni");
  await click("Xác nhận");
  await more("Cột mốc đáng nhớ");
  await dialog.getByLabel("Tên cột mốc").fill("Trở lại cộng đồng Văn Lang");
  await dialog.getByLabel("Ngày diễn ra").fill("2026-12-03");
  await dialog.getByLabel("Đơn vị / tổ chức").fill("Văn Lang");
  await click("Xác nhận");
  await more("Chia sẻ sự kiện");
  await dialog
    .locator(".community-panel-list > button")
    .filter({ hasText: "Gặp gỡ Alumni" })
    .click();
  await click("Xác nhận");
  await more("Chia sẻ việc làm");
  await dialog.locator(".community-panel-list > button").first().click();
  await click("Xác nhận");
  await more("Màu nền bài viết");
  await dialog
    .getByRole("button", { name: "Đỏ Văn Lang", exact: true })
    .click();
  await click("Xác nhận");
  await expect(dialog.locator("output")).toContainText("Nền màu chỉ dùng");
  await click("Quay lại tạo bài viết");
  await dialog.locator("input[type=file]").setInputFiles([
    {
      name: "hanh-trinh.gif",
      mimeType: "image/gif",
      buffer: Buffer.from(
        "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
        "base64",
      ),
    },
    {
      name: "huong-dan.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Tài liệu cộng đồng Alumni"),
    },
  ]);
  await dialog
    .locator("input[type=file]")
    .setInputFiles("apps/backend/tests/fixtures/profile.jpg");
  await expect(dialog.locator(".community-file-preview")).toHaveCount(3);
  await dialog
    .getByRole("button", { name: "Đưa profile.jpg lên trước", exact: true })
    .click();
  await click("Lưu nháp");
  await expect(dialog.locator("output")).toContainText("Đã lưu nháp", {
    timeout: 30000,
  });
  await click("Đóng khung tạo bài viết");
  await expect(dialog).not.toBeVisible();
  await open();
  await expect(dialog.locator(".community-file-preview")).toHaveCount(3);
  await dialog.locator("input[type=file]").setInputFiles({
    name: "them-moi.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Kiểm tra thứ tự tệp mới và tệp đã lưu"),
  });
  for (let i = 0; i < 3; i++) await click("Đưa them-moi.txt lên trước");
  await expect(dialog.locator(".community-file-preview").first()).toContainText(
    "them-moi.txt",
  );
  await click("Lưu nháp");
  await expect(dialog.locator("output")).toContainText("Đã lưu nháp");
  const ordered = (
    await pool.query(
      "SELECT content FROM community_post_drafts WHERE account_id=$1",
      [account],
    )
  ).rows[0].content.media_ids;
  assert.equal(
    (
      await pool.query("SELECT name FROM community_media WHERE id=$1", [
        ordered[0],
      ])
    ).rows[0].name,
    "them-moi.txt",
  );
  await dialog.getByLabel("Gỡ tệp đã tải", { exact: true }).first().click();
  await expect(
    dialog.getByLabel("Nội dung bài viết", { exact: true }),
  ).toHaveValue("Chia sẻ kinh nghiệm cùng cộng đồng Văn Lang.");
  await dialog.getByLabel("Đối tượng xem bài viết").selectOption("connections");
  for (let i = 0; i < 18; i++) {
    await page.keyboard.press("Tab");
    assert.ok(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
      "keyboard focus stays inside modal",
    );
  }
  await click("Lên lịch đăng");
  const scheduled = new Date(Date.now() + 86400000);
  await dialog
    .getByLabel("Ngày và giờ đăng")
    .fill(
      `${scheduled.getFullYear()}-${String(scheduled.getMonth() + 1).padStart(2, "0")}-${String(scheduled.getDate()).padStart(2, "0")}T12:30`,
    );
  await click("Xác nhận");
  await expect(dialog).toContainText("Hẹn đăng:");
  await click("Hủy lịch đăng");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.screenshot({
      animations: "disabled",
      path: `output/composer/compose-${width}.png`,
    });
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  // A failed write keeps every field and uploaded media available for retry.
  await page.route("**/api/community/posts", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "backend_unavailable" }),
    }),
  );
  await click("Đăng bài");
  await expect(dialog.locator("output")).toContainText(
    "tạm thời không khả dụng",
  );
  await expect(dialog.locator(".community-file-preview")).toHaveCount(3);
  await page.unroute("**/api/community/posts");
  await dialog.getByLabel("Đối tượng xem bài viết").selectOption("community");
  await click("Đăng bài");
  await expect(dialog).not.toBeVisible({ timeout: 30000 });
  await expect(
    page.getByRole("status").filter({ hasText: "Đăng bài thành công" }),
  ).toBeVisible();
  const saved = (
    await pool.query(
      "SELECT id,revision FROM alumni_community_posts WHERE author_id=$1 AND body='Chia sẻ kinh nghiệm cùng cộng đồng Văn Lang.' ORDER BY created_at DESC LIMIT 1",
      [account],
    )
  ).rows[0];
  assert.ok(saved);
  await call(
    `/admin/community/posts/${saved.id}`,
    "PATCH",
    { action: "approve", revision: saved.revision },
    admin,
  );
  await page.goto(`${origin}/community/posts/${saved.id}`);
  await expect(
    page
      .locator(".community-copy")
      .filter({ hasText: "Chia sẻ kinh nghiệm cùng cộng đồng Văn Lang." }),
  ).toBeVisible();
  await expect(page.locator(".community-document-download")).toContainText(
    "huong-dan.txt",
  );
  await expect(page.locator(".community-media img")).toHaveCount(2);
  await expect(
    page.getByRole("link", { name: "Gặp gỡ Alumni", exact: false }),
  ).toBeVisible();
  await page.locator(".community-vote-option").first().click();
  await page.getByRole("button", { name: "Bình chọn", exact: true }).click();
  await expect(page.locator(".community-poll-voting")).toContainText(
    "1 người bình chọn",
  );
  await page.getByRole("button", { name: "Thích", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Thích", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByLabel("Viết bình luận", { exact: true })
    .fill("Bình luận sau khi nâng cấp soạn bài.");
  await page
    .getByRole("button", { name: "Gửi bình luận", exact: true })
    .click();
  await expect(
    page
      .locator(".comment-item")
      .filter({ hasText: "Bình luận sau khi nâng cấp soạn bài." }),
  ).toBeVisible();
  await page.goto(`${origin}/community`);
  await open();
  await dialog
    .getByLabel("Nội dung bài viết", { exact: true })
    .fill("Bản nháp chưa lưu");
  await page.keyboard.press("Escape");
  await expect(
    dialog.getByRole("heading", { name: "Lưu bài viết của bạn?" }),
  ).toBeVisible();
  await click("Tiếp tục chỉnh sửa");
  await expect(
    dialog.getByLabel("Nội dung bài viết", { exact: true }),
  ).toHaveValue("Bản nháp chưa lưu");
  await click("Đóng khung tạo bài viết");
  await click("Hủy bài viết");
  await expect(dialog).not.toBeVisible();
  await open();
  await dialog
    .getByLabel("Nội dung bài viết", { exact: true })
    .fill("Một chia sẻ ngắn của Alumni");
  await more("Màu nền bài viết");
  await dialog
    .getByRole("button", { name: "Đỏ Văn Lang", exact: true })
    .click();
  await click("Xác nhận");
  await expect(dialog.locator(".community-editor-writing")).toHaveAttribute(
    "data-colored",
    "true",
  );
  await dialog.locator("input[type=file]").setInputFiles({
    name: "tep-moi.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Tệp kiểm thử"),
  });
  await expect(
    dialog.getByRole("heading", { name: "Chuyển về nền trắng?", exact: true }),
  ).toBeVisible();
  await click("Hủy");
  await expect(dialog.locator(".community-editor-writing")).toHaveAttribute(
    "data-colored",
    "true",
  );
  await dialog.locator("input[type=file]").setInputFiles({
    name: "tep-moi.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Tệp kiểm thử"),
  });
  await click("Chuyển về nền trắng");
  await expect(dialog.locator(".community-editor-writing")).toHaveAttribute(
    "data-colored",
    "false",
  );
  await expect(dialog.locator(".community-file-preview")).toHaveCount(1);
  await click("Đóng khung tạo bài viết");
  await click("Hủy bài viết");
  await expect(dialog).not.toBeVisible();
  assert.deepEqual(errors, []);
  await context.close();
  console.log(
    "PASS Edge composer screens, retained data, real file drafts, failed-submit retry, publication, voting, comments, focus/ESC and 1440/768/390px layouts",
  );
}
