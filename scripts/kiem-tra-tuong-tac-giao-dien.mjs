import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import sharp from "sharp";

export async function checkPostInteractionUI({
  browser,
  origin,
  base,
  pool,
  call,
  admin,
}) {
  const people = [];
  for (const fullName of [
    "Lê Phan Minh Hải",
    "Lê Thùy Linh",
    "Đặng Anh Khoa",
  ]) {
    const email = `visual-${randomUUID()}@example.test`,
      password = randomUUID();
    await call(
      "/applications",
      "POST",
      {
        fullName,
        email,
        password,
        identifierType: "cccd",
        identifier: String(randomInt(100000000000, 999999999999)),
        faculty: "Khoa Công nghệ",
        phone: "0901234567",
      },
      undefined,
      201,
    );
    const login = await call("/session", "POST", { email, password });
    const person = {
      id: login.result.account.id,
      cookie: login.response.headers.get("set-cookie").split(";")[0],
    };
    await call(
      `/admin/applications/${person.id}/approve`,
      "POST",
      { verified: true },
      admin,
    );
    people.push(person);
  }
  const [a, b, c] = people,
    ids = [];
  for (const path of [
    "apps/frontend/public/images/dung-chung/banner-van-lang.jpg",
    "apps/frontend/public/images/su-kien/anh-ket-noi-cong-dong.jpg",
  ]) {
    const image = await sharp(await readFile(path))
      .resize({ width: 1000, withoutEnlargement: true })
      .jpeg()
      .toBuffer();
    const r = await fetch(`${base}/api/community/media`, {
      method: "POST",
      headers: {
        cookie: a.cookie,
        "Content-Type": "image/jpeg",
        "X-File-Name": "van-lang.jpg",
      },
      body: image,
    });
    assert.equal(r.status, 201);
    ids.push((await r.json()).id);
  }
  const body =
    "Vừa có dịp quay lại trường dự Ngày hội Kết nối Doanh nghiệp. Thật vui khi được gặp lại các thầy cô và nhiều anh chị cựu sinh viên. Cảm ơn Nhà trường đã luôn kết nối và tạo cơ hội để cộng đồng Alumni cùng đóng góp! 🎓";
  const post = (
    await call(
      "/community/posts",
      "POST",
      { body, topic: "intro", media_ids: ids },
      a.cookie,
      201,
    )
  ).result;
  await call(
    `/admin/community/posts/${post.id}`,
    "PATCH",
    { action: "approve", revision: post.revision },
    admin,
  );
  const endpoint = `/community/posts/${post.id}`;
  const root = (
    await call(
      `${endpoint}/comments`,
      "POST",
      { body: "Không khí sự kiện rất sôi nổi và ý nghĩa! ❤️" },
      b.cookie,
      201,
    )
  ).result;
  for (const text of [
    "Đúng vậy, rất nhiều cơ hội kết nối thực tế cho sinh viên.",
    "Mong được tham gia những chương trình tiếp theo.",
    "Cảm ơn các anh chị đã chia sẻ.",
    "Hẹn gặp lại mọi người ở Văn Lang!",
  ])
    await call(
      `${endpoint}/comments`,
      "POST",
      { body: text, parent_id: root.id },
      c.cookie,
      201,
    );
  await call(
    `${endpoint}/comments`,
    "POST",
    { body: "Rất mong sẽ có thêm nhiều hoạt động kết nối như thế này! 👏" },
    a.cookie,
    201,
  );
  await call(`${endpoint}/reaction`, "PUT", { reaction: "like" }, b.cookie);
  await call(`${endpoint}/reaction`, "PUT", { reaction: "love" }, c.cookie);
  await call(`/community/comments/${root.id}/like`, "POST", {}, a.cookie);
  const context = await browser.newContext({
    viewport: { width: 1536, height: 1024 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const [name, value] = b.cookie.split("=");
  await context.addCookies([{ name, value, url: origin }]);
  const page = await context.newPage(),
    errors = [];
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(`${origin}/community`);
    const card = page
      .locator(
        ".community-feed > .community-feed-post:not(:has(.post-original-preview))",
      )
      .filter({ hasText: body })
      .first();
    await card.getByRole("button", { name: "Bình luận", exact: true }).click();
    const dialog = page.getByRole("dialog", {
      name: "Bài viết của Lê Phan Minh Hải",
    });
    await expect(dialog.locator(".comment-bubble").first()).toBeVisible();
    await dialog.getByLabel("Sắp xếp bình luận").selectOption("all");
    await expect(dialog.locator(".comment-bubble").first()).toContainText(
      "Không khí sự kiện",
    );
    await expect(dialog.locator(".community-media img")).toHaveCount(2);
    await expect
      .poll(() =>
        dialog
          .locator(".community-media img")
          .evaluateAll((images) =>
            images.every((i) => i.complete && i.naturalWidth > 0),
          ),
      )
      .toBe(true);
    const like = dialog
      .getByRole("button", { name: "Thích", exact: true })
      .first();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await expect(like).toHaveCSS("color", "rgb(211, 19, 52)");
    await expect(dialog.getByText("Báo cáo", { exact: true })).toHaveCount(0);
    await page.mouse.move(1400, 20);
    await mkdir("output/interactions", { recursive: true });
    await page.screenshot({ path: "output/interactions/popup-desktop.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await page.screenshot({ path: "output/interactions/popup-mobile.png" });
    await page.setViewportSize({ width: 1536, height: 1024 });
    const heading = await dialog
        .locator(".community-comment-dialog-heading")
        .boundingBox(),
      composer = await dialog.locator(".comment-compose-sticky").boundingBox();
    await dialog.locator(".comment-scroll-region").evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    assert.equal(
      (await dialog.locator(".community-comment-dialog-heading").boundingBox())
        .y,
      heading.y,
    );
    assert.equal(
      (await dialog.locator(".comment-compose-sticky").boundingBox()).y,
      composer.y,
    );
    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "false");
    await expect(like).not.toHaveCSS("color", "rgb(211, 19, 52)");
    for (const [id, label] of [
      ["love", "Yêu thích"],
      ["care", "Thương thương"],
      ["haha", "Haha"],
      ["wow", "Wow"],
      ["sad", "Buồn"],
      ["angry", "Phẫn nộ"],
      ["like", "Thích"],
    ]) {
      await dialog
        .getByRole("button", { name: "Chọn cảm xúc", exact: true })
        .click();
      await dialog
        .locator(".post-reaction-picker")
        .getByRole("button", { name: label, exact: true })
        .click();
      await expect
        .poll(
          async () =>
            (
              await pool.query(
                "SELECT reaction FROM community_likes WHERE account_id=$1 AND post_id=$2",
                [b.id, post.id],
              )
            ).rows[0]?.reaction,
        )
        .toBe(id);
    }
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: /lượt cảm xúc/ }).click();
    const list = page.getByRole("dialog", { name: "Người đã bày tỏ cảm xúc" });
    await expect(
      list.getByRole("link", { name: /Lê Thùy Linh/ }),
    ).toBeVisible();
    await list.getByRole("button", { name: "Yêu thích", exact: true }).click();
    await expect(list.getByRole("link")).toHaveCount(1);
    await list.getByRole("button", { name: "Đóng", exact: true }).click();
    const item = dialog
      .locator(".comment-item:not(.comment-item-reply)")
      .filter({ hasText: "Không khí sự kiện" });
    await item.getByRole("button", { name: "Thích", exact: true }).click();
    await expect(
      item.getByRole("button", { name: "Thích", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await dialog
      .getByRole("button", { name: "Xem thêm 1 phản hồi", exact: false })
      .click();
    await expect(
      dialog.getByText("Hẹn gặp lại mọi người ở Văn Lang!", { exact: true }),
    ).toBeVisible();
    const input = dialog.getByLabel("Viết bình luận", { exact: true });
    await input.fill("Kiểm thử bàn phím");
    await input.press("Shift+Enter");
    await input.press("End");
    await input.press("ArrowDown");
    await input.type("Xuống dòng");
    await input.press("Enter");
    await expect(input).toHaveValue("");
    await expect(
      dialog.getByText("Kiểm thử bàn phím\nXuống dòng", { exact: true }),
    ).toBeVisible();
    const image = await sharp({
      create: { width: 32, height: 32, channels: 3, background: "#d31334" },
    })
      .png()
      .toBuffer();
    await dialog.locator("input[type=file]").first().setInputFiles({
      name: "binh-luan.png",
      mimeType: "image/png",
      buffer: image,
    });
    await expect(dialog.locator(".comment-pending-media img")).toHaveCount(1);
    await dialog
      .getByRole("button", { name: "Gửi bình luận", exact: true })
      .click();
    await expect(dialog.locator(".comment-attachments img")).toHaveCount(1);
    await input.fill("Nội dung được giữ khi gửi lỗi");
    await page.route(`**/api/community/posts/${post.id}/comments`, (route) =>
      route.request().method() === "POST" ? route.abort() : route.continue(),
    );
    await input.press("Enter");
    await expect(dialog.locator(".comment-status")).toContainText(
      "Không kết nối",
    );
    await expect(input).toHaveValue("Nội dung được giữ khi gửi lỗi");
    await page.unroute(`**/api/community/posts/${post.id}/comments`);
    await input.fill("");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.mouse.move(380, 0);
    await dialog.locator(".comment-scroll-region").evaluate((el) => {
      el.scrollTop = 0;
    });
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await page.setViewportSize({ width: 1536, height: 1024 });
    await dialog
      .getByRole("button", { name: "Đóng bình luận", exact: true })
      .click();
    await expect(
      card.getByRole("button", { name: "Thích", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await card.getByRole("button", { name: "Đăng lại", exact: true }).click();
    await card
      .getByRole("button", { name: "Đăng lại kèm suy nghĩ", exact: true })
      .click();
    const quote = page.getByRole("dialog", { name: "Đăng lại kèm suy nghĩ" });
    await quote
      .getByLabel("Suy nghĩ của bạn")
      .fill("Một hoạt động kết nối rất ý nghĩa.");
    await quote.getByRole("button", { name: "Đăng lại", exact: true }).click();
    await expect(quote).toHaveCount(0);
    await expect
      .poll(async () =>
        Number(
          (
            await pool.query(
              "SELECT count(*) n FROM alumni_community_posts WHERE author_id=$1 AND original_post_id=$2",
              [b.id, post.id],
            )
          ).rows[0].n,
        ),
      )
      .toBe(1);
    await expect(
      page
        .locator(".community-feed > .community-feed-post > .community-copy")
        .filter({ hasText: "Một hoạt động kết nối rất ý nghĩa." }),
    ).toBeVisible({ timeout: 15000 });
    const profilePage = await context.newPage();
    try {
      await profilePage.goto(`${origin}/community/profiles/${b.id}`);
      await expect(
        profilePage
          .locator(".community-feed-post > .community-copy")
          .filter({ hasText: "Một hoạt động kết nối rất ý nghĩa." }),
      ).toBeVisible({ timeout: 15000 });
    } finally {
      await profilePage.close();
    }
    await card
      .getByRole("button", { name: "Hoàn tác bài đăng lại", exact: true })
      .click();
    await card.getByRole("button", { name: "Chia sẻ", exact: true }).click();
    const share = page.getByRole("dialog", { name: "Chia sẻ bài viết" });
    await share
      .getByRole("button", { name: "Sao chép liên kết", exact: true })
      .click();
    await expect(share.getByRole("status")).toContainText(
      "Đã sao chép liên kết",
    );
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      `${origin}/community/posts/${post.id}`,
    );
    await share.getByRole("button", { name: "Đóng", exact: true }).click();
    assert.deepEqual(errors, []);
    console.log(
      "PASS reference popup desktop/mobile, fixed header/composer, all reactions/sync, comment likes/replies/Enter/image/error retention, quote/undo, share popup/clipboard",
    );
  } catch (error) {
    await page
      .screenshot({ path: "output/interactions/failure.png" })
      .catch(() => {});
    console.error(
      "Interaction UI state",
      await page.locator("dialog[open]").count(),
      await page
        .locator(".comment-status,.post-interaction-status")
        .allTextContents(),
    );
    throw error;
  } finally {
    await context.close();
  }
}
