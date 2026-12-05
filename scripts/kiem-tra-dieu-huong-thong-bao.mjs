import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

export async function checkNotificationNavigation({
  browser,
  db,
  origin,
  member,
  other,
  admin,
  page,
  fixtureIds,
}) {
  const checks = [];
  const api = (context, path, method = "GET", data) =>
    context.request.fetch(`${origin}/api${path}`, {
      method,
      ...(data ? { data } : {}),
    });
  const state = async (id) =>
    (
      await db.query(
        "SELECT read_at::text AS read_at,deleted_at FROM career_notifications WHERE id=$1 AND account_id=$2",
        [id, member.id],
      )
    ).rows[0];
  async function setUnread(id) {
    assert.equal(
      (
        await api(
          member.context,
          `/career/notifications/${id}/unread`,
          "POST",
          {},
        )
      ).status(),
      200,
    );
    assert.equal((await state(id)).read_at, null);
  }
  async function inbox() {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${origin}/career/notifications`, {
      waitUntil: "domcontentloaded",
    });
    await page
      .locator(
        '.notification-page .notification-scroll[aria-busy="false"] .notification-row',
      )
      .first()
      .waitFor();
  }
  const row = (id) =>
    page.locator(`.notification-page [data-notification-id="${id}"]`);
  async function notice(href, title) {
    return (
      await db.query(
        "INSERT INTO career_notifications(account_id,event_key,title,body,href) VALUES($1,$2,$3,'',$4) RETURNING id,href",
        [member.id, `navigation-test:${randomUUID()}`, title, href],
      )
    ).rows[0];
  }
  async function createPost(author, body) {
    const created = await api(author.context, "/community/posts", "POST", {
      topic: "intro",
      body,
    });
    assert.equal(created.status(), 201, await created.text());
    const post = await created.json();
    const approved = await api(
      admin,
      `/admin/community/posts/${post.id}`,
      "PATCH",
      { action: "approve", revision: post.revision, note: "" },
    );
    assert.equal(approved.status(), 200, await approved.text());
    return post;
  }
  const post = await createPost(
    member,
    "Bài viết xác minh điều hướng thông báo",
  );
  const commentResponse = await api(
    other.context,
    `/community/posts/${post.id}/comments`,
    "POST",
    { body: "Bình luận đích của thông báo" },
  );
  assert.equal(commentResponse.status(), 201, await commentResponse.text());
  const comment = await commentResponse.json();
  const commentHref = `/community/posts/${post.id}?comment=${comment.id}`;
  const commentNotice = (
    await db.query(
      "SELECT id,href FROM career_notifications WHERE account_id=$1 AND href=$2 ORDER BY created_at DESC LIMIT 1",
      [member.id, commentHref],
    )
  ).rows[0];
  assert.ok(commentNotice, "Bình luận phải tạo thông báo thật");
  const replyPost = await createPost(
    other,
    "Bài viết kiểm tra thông báo trả lời",
  );
  const rootResponse = await api(
    member.context,
    `/community/posts/${replyPost.id}/comments`,
    "POST",
    { body: "Bình luận nhận phản hồi" },
  );
  assert.equal(rootResponse.status(), 201);
  const root = await rootResponse.json();
  const replyResponse = await api(
    other.context,
    `/community/posts/${replyPost.id}/comments`,
    "POST",
    { body: "Phản hồi đích của thông báo", parent_id: root.id },
  );
  assert.equal(replyResponse.status(), 201, await replyResponse.text());
  const reply = await replyResponse.json();
  const replyHref = `/community/posts/${replyPost.id}?comment=${reply.id}`;
  const replyNotice = (
    await db.query(
      "SELECT id,href FROM career_notifications WHERE account_id=$1 AND href=$2 ORDER BY created_at DESC LIMIT 1",
      [member.id, replyHref],
    )
  ).rows[0];
  assert.ok(replyNotice, "Phản hồi phải tạo thông báo thật");
  const event = (
    await db.query(
      "SELECT slug,title FROM events WHERE published_at IS NOT NULL ORDER BY slug LIMIT 1",
    )
  ).rows[0];
  const job = (
    await db.query(
      "SELECT id,title FROM career_jobs WHERE published_at IS NOT NULL AND moderation_status='published' AND deleted_at IS NULL LIMIT 1",
    )
  ).rows[0];
  const news = (
    await db.query(
      "SELECT slug,title FROM news_articles WHERE published_at IS NOT NULL LIMIT 1",
    )
  ).rows[0];
  assert.ok(
    event && job && news,
    "Cần dữ liệu sự kiện, tin tuyển dụng và tin tức thật từ smoke test",
  );
  const card = await notice("/alumni-card#my-card", "Kiểm tra mở thẻ Alumni");
  const targets = [
    {
      item: await notice(`/events/${event.slug}`, "Kiểm tra mở sự kiện"),
      selector: ".event-heading h1",
      text: event.title,
    },
    {
      item: await notice(`/career/jobs/${job.id}`, "Kiểm tra mở việc làm"),
      selector: "h1",
      text: job.title,
    },
    {
      item: await notice(`/news/${news.slug}`, "Kiểm tra mở tin tức"),
      selector: "h1",
      text: news.title,
    },
    {
      item: await notice(`/community/posts/${post.id}`, "Kiểm tra mở bài viết"),
      selector: ".community-copy",
      text: "Bài viết xác minh điều hướng thông báo",
    },
    {
      item: commentNotice,
      selector: `#comment-${comment.id}`,
      text: "Bình luận đích của thông báo",
    },
    {
      item: replyNotice,
      selector: `#comment-${reply.id}`,
      text: "Phản hồi đích của thông báo",
    },
    { item: card, selector: "#my-card", text: "Thẻ của tôi" },
  ];
  for (const { item, selector, text } of targets) {
    await setUnread(item.id);
    await inbox();
    await row(item.id).locator(".notification-row-link").click();
    await page.waitForURL(
      (url) => url.href === new URL(item.href, origin).href,
    );
    await page.locator(selector).filter({ hasText: text }).first().waitFor();
    assert.ok((await state(item.id)).read_at, `Phải lưu đã đọc: ${item.href}`);
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.ok((await state(item.id)).read_at);
    await inbox();
    await page.waitForFunction((id) => {
      const r = document.querySelector(`[data-notification-id="${id}"]`);
      return r && !r.classList.contains("is-unread");
    }, item.id);
    checks.push(`Mở đúng ${item.href} và giữ đã đọc sau tải lại`);
    console.log(
      `Notification target passed: ${new URL(item.href, origin).pathname}`,
    );
  }
  console.log(
    "Notification navigation: 7 target types and persisted read state passed",
  );
  // Tab đang hiển thị đã đọc, trong khi tab khác vừa đổi lại chưa đọc.
  await inbox();
  assert.ok(!(await row(card.id).getAttribute("class")).includes("is-unread"));
  await setUnread(card.id);
  await row(card.id).locator(".notification-row-link").click();
  await page.waitForURL((url) => url.hash === "#my-card");
  const firstRead = (await state(card.id)).read_at;
  assert.ok(firstRead);
  await inbox();
  await row(card.id).locator(".notification-row-link").click();
  await page.waitForURL((url) => url.hash === "#my-card");
  assert.equal(
    (await state(card.id)).read_at,
    firstRead,
    "Đọc lặp lại phải giữ mốc đã đọc đầu tiên",
  );
  checks.push(
    "Trạng thái tab cũ được xác nhận lại với backend; đọc lặp không đổi read_at",
  );
  await inbox();
  await row(card.id).locator(".notification-row-more").click();
  await row(card.id)
    .getByRole("menuitem", { name: "Đánh dấu chưa đọc", exact: true })
    .click();
  await page.waitForFunction(
    (id) =>
      document
        .querySelector(`[data-notification-id="${id}"]`)
        ?.classList.contains("is-unread"),
    card.id,
  );
  assert.equal((await state(card.id)).read_at, null);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    (id) =>
      document
        .querySelector(`[data-notification-id="${id}"]`)
        ?.classList.contains("is-unread"),
    card.id,
  );
  const fresh = await browser.newContext();
  assert.equal(
    (
      await api(fresh, "/session", "POST", {
        email: member.email,
        password: member.password,
      })
    ).status(),
    200,
  );
  let freshResponse = await api(fresh, "/career/notifications?view=inbox");
  // Nhiều lượt reload liên tiếp ở trên là kiểm thử dồn tải. Giữ nguyên giới hạn API của ứng dụng.
  for (let retry = 0; freshResponse.status() === 429 && retry < 6; retry++) {
    console.log(
      "Notification test: respecting the API rate window before checking the new session",
    );
    await delay(10000);
    freshResponse = await api(fresh, "/career/notifications?view=inbox");
  }
  assert.equal(freshResponse.status(), 200, await freshResponse.text());
  const freshRows = await freshResponse.json();
  assert.equal(freshRows.items.find((n) => n.id === card.id).read_at, null);
  await fresh.close();
  checks.push("Chưa đọc được lưu sau reload và đăng nhập ở phiên mới");
  // Mở bằng chuột giữa cũng phải ghi trạng thái vào backend.
  await inbox();
  const popupPromise = member.context.waitForEvent("page");
  await row(card.id)
    .locator(".notification-row-link")
    .click({ button: "middle" });
  const popup = await popupPromise;
  await popup.waitForLoadState("domcontentloaded");
  await page.waitForFunction(
    (id) =>
      !document
        .querySelector(`[data-notification-id="${id}"]`)
        ?.classList.contains("is-unread"),
    card.id,
  );
  assert.ok((await state(card.id)).read_at);
  await popup.close();
  checks.push("Mở bằng chuột giữa vẫn lưu đã đọc");
  checks.push(
    ...(await checkConcurrentNotificationOpens({ db, origin, member, page })),
  );
  // Lỗi ghi backend không được làm giao diện giả vờ đã đọc hay điều hướng.
  await setUnread(card.id);
  await inbox();
  const blocked = `**/api/career/notifications/${card.id}/read`;
  await page.route(blocked, (route) => route.abort("failed"));
  await row(card.id).locator(".notification-row-link").click();
  await page
    .locator(".notification-page .notification-error")
    .first()
    .waitFor();
  assert.equal(new URL(page.url()).pathname, "/career/notifications");
  assert.equal((await state(card.id)).read_at, null);
  await page.unroute(blocked);
  checks.push("Lỗi lưu giữ nguyên chưa đọc và không mở sai nội dung");
  // Xác minh trạng thái cả phần lịch sử ngoài 20 hàng đầu.
  await inbox();
  const older = (
    await db.query(
      "SELECT id FROM career_notifications WHERE id=ANY($1::uuid[]) ORDER BY created_at,id LIMIT 1",
      [fixtureIds],
    )
  ).rows[0].id;
  for (let pass = 0; pass < 5 && !(await row(older).count()); pass++) {
    const before = await page
      .locator(".notification-page .notification-row")
      .count();
    await page.evaluate(() =>
      document
        .querySelector(".notification-page .notification-load-more")
        ?.scrollIntoView(),
    );
    await page.waitForFunction(
      ({ n, id }) =>
        !!document.querySelector(`[data-notification-id="${id}"]`) ||
        document.querySelectorAll(".notification-page .notification-row")
          .length > n,
      { n: before, id: older },
    );
  }
  await setUnread(older);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForFunction(
    (id) =>
      document
        .querySelector(`[data-notification-id="${id}"]`)
        ?.classList.contains("is-unread"),
    older,
  );
  checks.push("Đồng bộ trạng thái từ phiên khác cho cả lịch sử đã tải");
  // Không mở nhầm bài khi đích là bình luận đã bị xóa hoặc bài đã bị gỡ.
  assert.equal(
    (
      await api(
        other.context,
        `/community/comments/${comment.id}`,
        "DELETE",
        {},
      )
    ).status(),
    200,
  );
  await inbox();
  await row(commentNotice.id).locator(".notification-row-link").click();
  await page
    .locator(".notification-page")
    .getByText(
      "Nội dung đã bị xóa, không còn khả dụng hoặc bạn không có quyền xem.",
      { exact: true },
    )
    .waitFor();
  assert.equal(new URL(page.url()).pathname, "/career/notifications");
  assert.equal(
    (
      await api(other.context, `/community/posts/${replyPost.id}`, "DELETE", {})
    ).status(),
    200,
  );
  await inbox();
  await row(replyNotice.id).locator(".notification-row-link").click();
  await page
    .locator(".notification-page")
    .getByText(
      "Nội dung đã bị xóa, không còn khả dụng hoặc bạn không có quyền xem.",
      { exact: true },
    )
    .waitFor();
  assert.equal(new URL(page.url()).pathname, "/career/notifications");
  checks.push(
    "Bình luận đã xóa và bài đã gỡ hiển thị đúng thông báo không khả dụng",
  );
  return checks;
}

export async function checkConcurrentNotificationOpens({
  db,
  origin,
  member,
  page,
}) {
  const event = (
    await db.query(
      "SELECT slug FROM events WHERE published_at IS NOT NULL ORDER BY slug LIMIT 1",
    )
  ).rows[0];
  const rows = [];
  for (const href of ["/alumni-card#my-card", `/events/${event.slug}`]) {
    rows.push(
      (
        await db.query(
          "INSERT INTO career_notifications(account_id,event_key,title,body,href) VALUES($1,$2,$3,'',$4) RETURNING id,href",
          [
            member.id,
            `parallel-open:${randomUUID()}`,
            "Kiểm tra mở thông báo liên tiếp",
            href,
          ],
        )
      ).rows[0],
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${origin}/career/notifications`, {
    waitUntil: "domcontentloaded",
  });
  await page.locator(`[data-notification-id="${rows[0].id}"]`).waitFor();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const pattern = "**/api/career/notifications/*/read";
  await page.route(pattern, async (route) => {
    await gate;
    await route.continue();
  });
  const popups = [];
  const opened = (popup) => popups.push(popup);
  member.context.on("page", opened);
  const saved = rows.map((item) =>
    page.waitForResponse(
      (response) =>
        response.url().endsWith(`/notifications/${item.id}/read`) &&
        response.request().method() === "POST" &&
        response.ok(),
    ),
  );
  try {
    for (const item of rows)
      await page
        .locator(`[data-notification-id="${item.id}"] .notification-row-link`)
        .click({ button: "middle" });
    release();
    await Promise.all(saved);
    const states = (
      await db.query(
        "SELECT read_at FROM career_notifications WHERE account_id=$1 AND id=ANY($2::uuid[])",
        [member.id, rows.map((row) => row.id)],
      )
    ).rows;
    assert.equal(states.length, 2);
    assert.ok(states.every((row) => row.read_at));
  } finally {
    release();
    await page.unroute(pattern);
    member.context.off("page", opened);
    for (const popup of popups) await popup.close();
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  for (const item of rows)
    await page.waitForFunction((id) => {
      const row = document.querySelector(`[data-notification-id="${id}"]`);
      return row && !row.classList.contains("is-unread");
    }, item.id);
  await member.context.request.post(
    `${origin}/api/career/notifications/${rows[1].id}/unread`,
    { data: {} },
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .locator(`[data-notification-id="${rows[1].id}"] .notification-row-link`)
    .click();
  await page.waitForURL((url) => url.pathname === `/events/${event.slug}`);
  assert.ok(
    (
      await db.query("SELECT read_at FROM career_notifications WHERE id=$1", [
        rows[1].id,
      ])
    ).rows[0].read_at,
  );
  return [
    "Mở nhanh hai tab mới vẫn lưu đã đọc cho cả hai thông báo",
    "Bấm thông báo trên mobile mở đúng sự kiện và lưu đã đọc",
  ];
}
