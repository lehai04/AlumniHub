import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import sharp from "sharp";

// Called only inside test:community's disposable PostgreSQL/S3 fixtures.
export async function checkPostInteractions({ pool, call, admin, base }) {
  const people = [];
  for (let i = 0; i < 3; i++) {
    const password = randomUUID(),
      email = `reactions-${randomUUID()}@example.test`;
    await call(
      "/applications",
      "POST",
      {
        fullName: `Interaction Spec ${i}`,
        email,
        password,
        identifierType: "cccd",
        identifier: String(randomInt(100000000000, 999999999999)),
        faculty: "Kiểm thử",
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
  const [a, b, c] = people;
  const make = async (owner, body, audience = "community") => {
    const p = (
      await call(
        "/community/posts",
        "POST",
        { body, audience, topic: "intro" },
        owner.cookie,
        201,
      )
    ).result;
    await call(
      `/admin/community/posts/${p.id}`,
      "PATCH",
      { action: "approve", revision: p.revision },
      admin,
    );
    return p;
  };
  const p = await make(a, "Bài kiểm thử đầy đủ tương tác");
  const url = `/community/posts/${p.id}`,
    read = async () => (await call(url, "GET", undefined, b.cookie)).result;
  await call(`${url}/reaction`, "PUT", { reaction: "love" }, b.cookie);
  await call(`${url}/reaction`, "PUT", { reaction: "love" }, b.cookie);
  let data = await read();
  assert.equal(data.likes, 1);
  assert.equal(data.reaction, "love");
  assert.equal(data.reactions.love, 1);
  await call(`${url}/reaction`, "PUT", { reaction: "haha" }, b.cookie);
  data = await read();
  assert.equal(data.likes, 1);
  assert.equal(data.reactions.haha, 1);
  assert.equal(data.reactions.love, undefined);
  await call(`${url}/reaction`, "PUT", { reaction: "wow" }, c.cookie);
  await call(`${url}/reaction`, "PUT", { reaction: "invalid" }, c.cookie, 400);
  const reactors = (
    await call(`${url}/reactions?reaction=haha`, "GET", undefined, b.cookie)
  ).result;
  assert.equal(reactors.length, 1);
  assert.equal(reactors[0].id, b.id);
  assert.equal(
    (await call(`${url}/reactions?reaction=`, "GET", undefined, b.cookie))
      .result.length,
    2,
  );
  const notifications = (
    await pool.query(
      "SELECT * FROM career_notifications WHERE account_id=$1 AND event_key=$2",
      [a.id, `interaction:reaction:${p.id}`],
    )
  ).rows;
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].actor_ids.length, 2);
  await call(`${url}/reaction`, "DELETE", {}, b.cookie);
  assert.equal((await read()).likes, 1);
  await call(`${url}/reaction`, "PUT", { reaction: "like" }, a.cookie);
  assert.equal(
    Number(
      (
        await pool.query(
          "SELECT count(*) n FROM career_notifications WHERE account_id=$1 AND $1=ANY(actor_ids)",
          [a.id],
        )
      ).rows[0].n,
    ),
    0,
  );

  const image = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "#c31335" },
  })
    .png()
    .toBuffer();
  const uploaded = await fetch(`${base}/api/community/media`, {
    method: "POST",
    headers: {
      cookie: b.cookie,
      "Content-Type": "image/png",
      "X-File-Name": "comment.png",
    },
    body: image,
  });
  assert.equal(uploaded.status, 201);
  const media = (await uploaded.json()).id;
  const comment = (
    await call(
      `${url}/comments`,
      "POST",
      {
        body: "Ảnh và @Interaction Spec 2",
        media_ids: [media],
        mentioned_ids: [c.id],
      },
      b.cookie,
      201,
    )
  ).result;
  await call(
    `${url}/comments`,
    "POST",
    { body: "", media_ids: [media] },
    b.cookie,
    201,
  );
  await call(`${url}/comments`, "POST", { body: "" }, b.cookie, 400);
  await call(
    `${url}/comments`,
    "POST",
    { body: "x".repeat(2001) },
    b.cookie,
    400,
  );
  await call(
    `${url}/comments`,
    "POST",
    { body: "Stolen media", media_ids: [media] },
    c.cookie,
    400,
  );
  await call(`/community/comments/${comment.id}/like`, "POST", {}, a.cookie);
  await call(`/community/comments/${comment.id}/like`, "POST", {}, a.cookie);
  let comments = (
    await call(`${url}/comments?sort=relevant`, "GET", undefined, a.cookie)
  ).result;
  assert.equal(comments[0].id, comment.id);
  assert.equal(comments[0].likes, 1);
  assert.equal(comments[0].liked, true);
  assert.equal(
    (
      await fetch(`${base}/api/community/media/${media}?metadata=1`, {
        headers: { cookie: c.cookie },
      })
    ).status,
    200,
  );
  assert.equal(
    Number(
      (
        await pool.query(
          "SELECT count(*) n FROM career_notifications WHERE account_id=$1 AND event_key=$2",
          [c.id, `interaction:mention:${p.id}`],
        )
      ).rows[0].n,
    ),
    1,
  );
  await call(
    `${url}/comment-settings`,
    "PATCH",
    { closed: true },
    c.cookie,
    403,
  );
  await call(`${url}/comment-settings`, "PATCH", { closed: true }, a.cookie);
  await call(`${url}/comments`, "POST", { body: "Closed" }, c.cookie, 409);
  await call(`${url}/comment-settings`, "PATCH", { closed: false }, a.cookie);
  await call(
    `/community/comments/${comment.id}/visibility`,
    "PATCH",
    { hidden: true },
    c.cookie,
    403,
  );
  await call(
    `/community/comments/${comment.id}/visibility`,
    "PATCH",
    { hidden: true },
    a.cookie,
  );
  comments = (await call(`${url}/comments`, "GET", undefined, c.cookie)).result;
  assert.equal(
    comments.find((row) => row.id === comment.id).media_ids.length,
    0,
  );
  await call(
    `/community/comments/${comment.id}/visibility`,
    "PATCH",
    { hidden: false },
    a.cookie,
  );
  const firstReply = (
    await call(
      `${url}/comments`,
      "POST",
      { body: "Reply from C", parent_id: comment.id },
      c.cookie,
      201,
    )
  ).result;
  await call(
    `${url}/comments`,
    "POST",
    {
      body: "Reply addressed to C",
      parent_id: comment.id,
      reply_to_id: firstReply.id,
    },
    a.cookie,
    201,
  );
  assert.equal(
    Number(
      (
        await pool.query(
          "SELECT count(*) n FROM career_notifications WHERE account_id=$1 AND event_key=$2",
          [c.id, `interaction:reply:${p.id}`],
        )
      ).rows[0].n,
    ),
    1,
  );
  // Large fixtures verify bounded roots/replies and a deep link beyond page one.
  for (let n = 0; n < 12; n++)
    await pool.query(
      "INSERT INTO community_comments(post_id,author_id,body) VALUES($1,$2,$3)",
      [p.id, c.id, `Root ${n}`],
    );
  for (let n = 0; n < 13; n++)
    await pool.query(
      "INSERT INTO community_comments(post_id,author_id,parent_id,body) VALUES($1,$2,$3,$4)",
      [p.id, c.id, comment.id, `Reply ${n}`],
    );
  comments = (
    await call(`${url}/comments?sort=all`, "GET", undefined, b.cookie)
  ).result;
  assert.equal(comments.filter((row) => !row.parent_id).length, 10);
  assert.equal(
    comments.filter((row) => row.parent_id === comment.id).length,
    3,
  );
  const replies = (
    await call(
      `${url}/comments?parent=${comment.id}&page=2`,
      "GET",
      undefined,
      b.cookie,
    )
  ).result;
  assert.equal(replies.length, 5);
  await call(`/community/comments/${comment.id}`, "DELETE", {}, b.cookie);
  comments = (
    await call(`${url}/comments?sort=all`, "GET", undefined, c.cookie)
  ).result;
  assert.equal(comments.find((row) => row.id === comment.id).unavailable, true);
  assert.equal(
    comments.filter((row) => row.parent_id === comment.id).length,
    3,
  );

  await call(`${url}/repost`, "POST", {}, a.cookie, 400);
  await call(`${url}/repost`, "POST", {}, c.cookie);
  await call(`${url}/repost`, "POST", {}, c.cookie);
  assert.equal((await read()).reposts, 1);
  const feed = (await call("/community/board", "GET", undefined, b.cookie))
    .result;
  assert.ok(
    feed.items.some(
      (item) =>
        item.content.reposted_by_id === c.id && item.content.id === p.id,
    ),
  );
  const profile = (
    await call(`/community/profiles/${c.id}`, "GET", undefined, b.cookie)
  ).result;
  assert.equal(profile.reposts[0].post.author_name, "Interaction Spec 0");
  const key = randomUUID();
  const quote = (
    await call(
      `${url}/quote`,
      "POST",
      { body: "Suy nghĩ riêng", audience: "community", submission_key: key },
      b.cookie,
      201,
    )
  ).result;
  const retry = (
    await call(
      `${url}/quote`,
      "POST",
      { body: "Suy nghĩ riêng", submission_key: key },
      b.cookie,
      201,
    )
  ).result;
  assert.equal(quote.id, retry.id);
  assert.equal(quote.status, "visible");
  assert.equal(retry.status, "visible");
  assert.ok(
    (
      await call("/community/board", "GET", undefined, c.cookie)
    ).result.items.some((item) => item.content.id === quote.id),
  );
  assert.ok(
    (
      await call(`/community/profiles/${b.id}`, "GET", undefined, c.cookie)
    ).result.posts.some((item) => item.id === quote.id),
  );
  let quoted = (
    await call(`/community/posts/${quote.id}`, "GET", undefined, c.cookie)
  ).result;
  assert.equal(quoted.original.body, "Bài kiểm thử đầy đủ tương tác");
  assert.equal(quoted.author_id, b.id);
  const revised = (
    await call(
      url,
      "PATCH",
      { body: "Bản gốc đã cập nhật", topic: "intro", audience: "community" },
      a.cookie,
    )
  ).result;
  await call(
    `/admin/community/posts/${p.id}`,
    "PATCH",
    { action: "approve", revision: revised.revision },
    admin,
  );
  quoted = (
    await call(`/community/posts/${quote.id}`, "GET", undefined, c.cookie)
  ).result;
  assert.equal(quoted.original.body, "Bản gốc đã cập nhật");
  const restricted = (
    await call(
      url,
      "PATCH",
      { body: "Nội dung riêng tư", topic: "intro", audience: "private" },
      a.cookie,
    )
  ).result;
  await call(
    `/admin/community/posts/${p.id}`,
    "PATCH",
    { action: "approve", revision: restricted.revision },
    admin,
  );
  quoted = (
    await call(`/community/posts/${quote.id}`, "GET", undefined, c.cookie)
  ).result;
  assert.equal(quoted.original, null);
  assert.ok(!JSON.stringify(quoted).includes("Nội dung riêng tư"));
  await call(`${url}/reaction`, "PUT", { reaction: "love" }, c.cookie, 404);
  assert.equal(
    (
      await fetch(`${base}/api/community/media/${media}?metadata=1`, {
        headers: { cookie: c.cookie },
      })
    ).status,
    404,
  );
  await call(`${url}/repost`, "DELETE", {}, c.cookie);
  console.log(
    "PASS reactions/change/remove/unique/filter; grouped notifications; comment images/mentions/likes/ownership/closed/hidden/pagination; direct/quote repost/privacy/live references",
  );
}
