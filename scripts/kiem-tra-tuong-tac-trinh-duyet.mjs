import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { expect as playwrightExpect } from "@playwright/test";

const expect = playwrightExpect.configure({ timeout: 15000 });

// Runs against the isolated database and real Next.js/API servers owned by test:community.
export async function checkCommunityInteractionsBrowser({
  browser,
  origin,
  pool,
  call,
  admin,
}) {
  // Fresh accounts keep each browser story below the real per-account write limit.
  const people = [];
  for (let index = 0; index < 3; index++) {
    const email = `interaction-${randomUUID()}@example.test`,
      password = randomUUID();
    await call(
      "/applications",
      "POST",
      {
        fullName: `Community UI ${index}`,
        email,
        password,
        identifierType: "cccd",
        identifier: String(randomInt(100000000000, 999999999999)),
        faculty: "Khoa kiểm thử",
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
  const [alice, bob, charlie] = people;
  const errors = [];
  const contexts = [];
  async function member(person) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    contexts.push(context);
    const [name, value] = person.cookie.split("=");
    await context.addCookies([{ name, value, url: origin }]);
    // Exercise the browser's real clipboard fallback without opening an OS share window.
    await context.addInitScript(() =>
      Object.defineProperty(navigator, "share", {
        value: undefined,
        configurable: true,
      }),
    );
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", async (response) => {
      if (
        response.status() >= 400 &&
        response.status() !== 401 &&
        response.url().includes("/api/community/")
      )
        console.error(
          "Community request rejected",
          response.status(),
          new URL(response.url()).pathname,
          await response.text().catch(() => "Response closed during cleanup"),
        );
    });
    return { context, page };
  }
  async function count(sql, values = []) {
    return Number((await pool.query(sql, values)).rows[0].n);
  }
  async function committed(sql, values, expected = 1) {
    await expect
      .poll(() => count(sql, values), { timeout: 15000 })
      .toBe(expected);
  }
  const click = (scope, name) =>
    scope.getByRole("button", { name, exact: true }).click();
  try {
    const a = await member(alice),
      b = await member(bob),
      c = await member(charlie);
    const title = `Kiểm tra thảo luận thực tế ${randomUUID()}`;
    const post = (
      await call(
        "/community/posts",
        "POST",
        { body: title, topic: "intro" },
        alice.cookie,
        201,
      )
    ).result;
    await call(
      `/admin/community/posts/${post.id}`,
      "PATCH",
      { action: "approve", revision: post.revision },
      admin,
    );
    const postUrl = `${origin}/community/posts/${post.id}`;
    await b.page.goto(`${origin}/community`);
    const card = b.page
      .locator(
        ".community-feed > .community-feed-post:not(:has(.post-reposted-by))",
      )
      .filter({ hasText: title })
      .first();
    await expect(card).toBeVisible();
    await click(card, "Thích");
    await committed(
      "SELECT count(*) AS n FROM community_likes WHERE account_id=$1 AND post_id=$2",
      [bob.id, post.id],
    );
    await expect(
      card.getByRole("button", { name: "Thích", exact: true }),
    ).toBeVisible();
    await expect(
      card.getByRole("button", { name: "Thích", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await click(card, "Thích");
    await committed(
      "SELECT count(*) AS n FROM community_likes WHERE account_id=$1 AND post_id=$2",
      [bob.id, post.id],
      0,
    );
    await click(card, "Đăng lại");
    await click(card, "Đăng lại ngay");
    await committed(
      "SELECT count(*) AS n FROM community_reposts WHERE account_id=$1 AND post_id=$2",
      [bob.id, post.id],
    );
    await click(card, "Đã đăng lại");
    await click(card, "Hủy đăng lại");
    await committed(
      "SELECT count(*) AS n FROM community_reposts WHERE account_id=$1 AND post_id=$2",
      [bob.id, post.id],
      0,
    );
    await click(card, "Chia sẻ");
    const shareDialog = b.page.getByRole("dialog", {
      name: "Chia sẻ bài viết",
    });
    await click(shareDialog, "Sao chép liên kết");
    await expect(shareDialog.getByRole("status")).toContainText(
      "Đã sao chép liên kết",
    );
    assert.equal(
      await b.page.evaluate(() => navigator.clipboard.readText()),
      postUrl,
    );
    await click(shareDialog, "Đóng");
    await expect(card.getByText("Báo cáo", { exact: true })).toHaveCount(0);
    console.log(
      "PASS browser like/unlike, repost/undo and real clipboard; no inline action messages",
    );

    await a.page.goto(postUrl);
    await a.page
      .getByLabel("Viết bình luận", { exact: true })
      .fill("Bình luận gốc qua trình duyệt thật");
    await click(a.page, "Gửi bình luận");
    await expect(
      a.page
        .locator(".comment-bubble")
        .filter({ hasText: "Bình luận gốc qua trình duyệt thật" }),
    ).toBeVisible();
    const root = (
      await pool.query(
        "SELECT id FROM community_comments WHERE post_id=$1 AND parent_id IS NULL AND body=$2",
        [post.id, "Bình luận gốc qua trình duyệt thật"],
      )
    ).rows[0];
    assert.ok(root);
    await click(card, "Bình luận");
    const discussion = b.page.getByRole("dialog");
    const rootItem = discussion
      .locator(".comment-item")
      .filter({ hasText: "Bình luận gốc qua trình duyệt thật" });
    await click(rootItem, "Trả lời");
    await discussion
      .getByLabel("Trả lời Community UI 0", { exact: true })
      .fill("Phản hồi cấp một qua trình duyệt");
    await click(discussion, "Gửi trả lời");
    await expect(
      discussion
        .locator(".comment-bubble")
        .filter({ hasText: "Phản hồi cấp một qua trình duyệt" }),
    ).toBeVisible();
    await committed(
      "SELECT count(*) AS n FROM community_comments WHERE post_id=$1 AND parent_id=$2 AND author_id=$3 AND body=$4",
      [post.id, root.id, bob.id, "Phản hồi cấp một qua trình duyệt"],
    );
    await a.page.reload();
    const replyItem = a.page
      .locator(".comment-item-reply")
      .filter({ hasText: "Phản hồi cấp một qua trình duyệt" });
    await click(replyItem, "Trả lời");
    await a.page
      .getByLabel("Trả lời Community UI 1", { exact: true })
      .fill("Trả lời vào phản hồi có sẵn");
    await click(a.page, "Gửi trả lời");
    await expect(
      a.page
        .locator(".comment-bubble")
        .filter({ hasText: "@Community UI 1 Trả lời vào phản hồi có sẵn" }),
    ).toBeVisible();
    await committed(
      "SELECT count(*) AS n FROM community_comments WHERE post_id=$1 AND parent_id=$2 AND body=$3",
      [post.id, root.id, "@Community UI 1 Trả lời vào phản hồi có sẵn"],
    );
    await b.page.keyboard.press("Escape");
    await click(card, "Bình luận");
    const own = discussion
      .locator(".comment-item-reply")
      .filter({ hasText: "Phản hồi cấp một qua trình duyệt" });
    await own.locator(".comment-more > summary").click();
    await click(own, "Chỉnh sửa");
    await own
      .getByLabel("Chỉnh sửa bình luận", { exact: true })
      .fill("Phản hồi đã chỉnh sửa thực tế");
    await click(own, "Lưu bình luận");
    await expect(
      discussion
        .locator(".comment-bubble")
        .filter({ hasText: "Phản hồi đã chỉnh sửa thực tế" }),
    ).toBeVisible();
    await committed(
      "SELECT count(*) AS n FROM community_comments WHERE post_id=$1 AND body=$2 AND edited_at IS NOT NULL",
      [post.id, "Phản hồi đã chỉnh sửa thực tế"],
    );
    await expect(discussion.getByText("Báo cáo", { exact: true })).toHaveCount(
      0,
    );
    const original = a.page
      .locator(".comment-item:not(.comment-item-reply)")
      .filter({ hasText: "Bình luận gốc qua trình duyệt thật" });
    await original.locator(".comment-more > summary").click();
    a.page.once("dialog", (dialog) => dialog.accept());
    await click(original, "Xóa bình luận");
    await expect(
      a.page
        .locator(".comment-bubble")
        .filter({ hasText: "Bình luận đã bị xóa" }),
    ).toBeVisible();
    await expect(
      a.page
        .locator(".comment-bubble")
        .filter({ hasText: "@Community UI 1 Trả lời vào phản hồi có sẵn" }),
    ).toBeVisible();
    await committed(
      "SELECT count(*) AS n FROM community_comments WHERE id=$1 AND deleted_at IS NOT NULL",
      [root.id],
    );
    for (const width of [1440, 390]) {
      await b.page.setViewportSize({ width, height: 1000 });
      assert.ok(
        await discussion.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await b.page.screenshot({
        path: `output/community-discussion-verified-${width}.png`,
      });
    }
    console.log(
      "PASS browser root comment, root reply, reply to reply, persisted parent/mention, edit/delete without report actions and preserved replies; desktop/mobile",
    );

    // Restrict fixture reset to this pair inside the disposable test database.
    await pool.query(
      "DELETE FROM community_connections WHERE (requester_id=$1 AND recipient_id=$2) OR (requester_id=$2 AND recipient_id=$1)",
      [bob.id, charlie.id],
    );
    await pool.query(
      "DELETE FROM community_follows WHERE (account_id=$1 AND target_id=$2) OR (account_id=$2 AND target_id=$1)",
      [bob.id, charlie.id],
    );
    await b.page.setViewportSize({ width: 1440, height: 1000 });
    await b.page.goto(`${origin}/community?tab=people&q=Community%20UI%202`);
    const person = b.page
      .locator(".network-member-card")
      .filter({ hasText: "Community UI 2" });
    await click(person, "Kết nối");
    await expect(
      person.getByRole("button", { name: "Rút lời mời", exact: true }),
    ).toBeVisible();
    await committed(
      "SELECT count(*) AS n FROM community_connections WHERE requester_id=$1 AND recipient_id=$2 AND status='pending'",
      [bob.id, charlie.id],
    );
    await c.page.goto(`${origin}/community?tab=connections`);
    const incoming = c.page
      .locator(".connections-group-incoming .connections-person")
      .filter({ hasText: "Community UI 1" });
    await click(incoming, "Chấp nhận");
    const connected = c.page
      .locator(".connections-group-accepted .connections-person")
      .filter({ hasText: "Community UI 1" });
    await expect(connected).toBeVisible();
    await committed(
      "SELECT count(*) AS n FROM community_follows WHERE (account_id=$1 AND target_id=$2) OR (account_id=$2 AND target_id=$1)",
      [bob.id, charlie.id],
      2,
    );
    await connected.locator("summary").click();
    c.page.once("dialog", (dialog) => dialog.accept());
    await click(connected, "Hủy kết nối");
    await expect(connected).toHaveCount(0);
    await committed(
      "SELECT count(*) AS n FROM community_follows WHERE (account_id=$1 AND target_id=$2) OR (account_id=$2 AND target_id=$1)",
      [bob.id, charlie.id],
      0,
    );
    await b.page.reload();
    await click(person, "Kết nối");
    await expect(
      person.getByRole("button", { name: "Rút lời mời", exact: true }),
    ).toBeVisible();
    await click(person, "Rút lời mời");
    await expect(
      person.getByRole("button", { name: "Kết nối", exact: true }),
    ).toBeVisible();
    await click(person, "Kết nối");
    await expect(
      person.getByRole("button", { name: "Rút lời mời", exact: true }),
    ).toBeVisible();
    await c.page.reload();
    await click(incoming, "Bỏ qua");
    await expect(incoming).toHaveCount(0);
    await b.page.reload();
    await click(person, "Theo dõi");
    await expect(
      person.getByRole("button", { name: "Bỏ theo dõi", exact: true }),
    ).toBeVisible();
    await click(person, "Bỏ theo dõi");
    await expect(
      person.getByRole("button", { name: "Theo dõi", exact: true }),
    ).toBeVisible();
    console.log(
      "PASS browser connect, receive/accept, mutual follows, disconnect cleanup, re-invite/cancel/reject and follow/unfollow",
    );

    await b.page.goto(`${origin}/community`);
    await expect(card).toBeVisible();
    await b.context.request.delete(`${origin}/api/session`, { data: {} });
    await click(card, "Thích");
    await expect(b.page.locator(".community-action-error")).toContainText(
      "Phiên đã hết",
    );
    await expect(
      b.page.getByRole("link", { name: "Đăng nhập lại", exact: true }),
    ).toHaveAttribute("href", /account\?next=/);
    await expect(card.locator(".community-action > output")).toHaveCount(0);
    await click(b.page, "Đóng thông báo");
    await expect(b.page.locator(".community-action-error")).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS real session expiration, clear sign-in action, dismissible error and no tiny persisted messages",
    );
  } catch (error) {
    console.error("Community browser failure", error);
    for (const [index, context] of contexts.entries()) {
      const page = context.pages()[0];
      if (!page || page.isClosed()) continue;
      await page
        .screenshot({ path: `output/community-check-failure-${index}.png` })
        .catch(() => {});
      console.error(
        "Browser failure context",
        index,
        new URL(page.url()).pathname,
        await page
          .locator(".community-action-error, .comment-status")
          .allTextContents(),
      );
    }
    throw error;
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}
