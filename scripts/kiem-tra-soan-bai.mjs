import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eventStore } from "../apps/backend/src/su-kien.ts";
import { deliverPostTags } from "../apps/backend/src/thong-bao-gan-the.ts";
import { communitySocialStore } from "../apps/backend/src/tuong-tac-cong-dong.ts";
import { linkMetadata } from "../apps/backend/src/xem-truoc-lien-ket.ts";

export async function checkComposer({ pool, people, base, admin, call }) {
  const [alice, bob, charlie] = people;
  await pool.query(
    "UPDATE public.alumni_cards SET revoked_at=NULL WHERE account_id=ANY($1::uuid[])",
    [[alice.id, bob.id, charlie.id]],
  );
  const social = communitySocialStore(pool);
  const approve = (post) =>
    social.reviewPost("local:test", post.id, {
      action: "approve",
      revision: post.revision,
    });
  const input = {
    body: "Composer integration",
    submission_key: randomUUID(),
    audience: "private",
    extras: {
      tags: [bob.id],
      feeling: "😊 vui vẻ",
      location: "Văn Lang",
      background: "white",
      milestone: {
        kind: "Tốt nghiệp",
        title: "Hành trình mới",
        date: "2026-12-03",
        organization: "Văn Lang",
        description: "Một cột mốc.",
      },
    },
  };
  const results = await Promise.all([
    social.savePost(alice.id, null, input),
    social.savePost(alice.id, null, input),
  ]);
  assert.equal(
    results[0].id,
    results[1].id,
    "concurrent submissions must create one post",
  );
  const post = results[0];
  await approve(post);
  await assert.rejects(() => social.post(bob.id, post.id), /post_not_found/);
  await assert.rejects(
    () => social.comments(bob.id, post.id, new URLSearchParams()),
    /post_not_found/,
  );
  await assert.rejects(
    () => social.comment(bob.id, post.id, { body: "Not allowed" }),
    /post_not_found/,
  );
  await assert.rejects(
    () => social.toggle(bob.id, post.id, "like", true),
    /post_not_found/,
  );
  await assert.rejects(
    () => social.toggle(bob.id, post.id, "repost", true),
    /post_not_found/,
  );
  assert.equal(
    (await social.post(alice.id, post.id)).extras.milestone.title,
    "Hành trình mới",
  );
  assert.ok(
    !(await social.feed(bob.id, new URLSearchParams())).items.some(
      (p) => p.id === post.id,
    ),
  );
  await deliverPostTags(pool);
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM career_notifications WHERE account_id=$1 AND event_key LIKE $2",
        [bob.id, `post-tag:${post.id}:%`],
      )
    ).rowCount,
    0,
    "private post tags must not notify inaccessible recipients",
  );
  const connection = await pool.query(
    "INSERT INTO community_connections(requester_id,recipient_id,status) VALUES($1,$2,'accepted') ON CONFLICT (LEAST(requester_id,recipient_id),GREATEST(requester_id,recipient_id)) DO UPDATE SET status='accepted' RETURNING id",
    [alice.id, bob.id],
  );
  const revised = await social.savePost(alice.id, post.id, {
    ...input,
    audience: "connections",
  });
  await assert.rejects(() => social.post(bob.id, post.id), /post_not_found/);
  await approve(revised);
  assert.equal((await social.post(bob.id, post.id)).audience, "connections");
  await assert.rejects(
    () => social.post(charlie.id, post.id),
    /post_not_found/,
  );
  await Promise.all([deliverPostTags(pool), deliverPostTags(pool)]);
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM career_notifications WHERE account_id=$1 AND event_key=$2",
        [bob.id, `post-tag:${post.id}:2`],
      )
    ).rowCount,
    1,
  );
  await social.toggle(bob.id, post.id, "repost", true);
  assert.ok(
    (await social.profile(bob.id, bob.id, new URLSearchParams())).reposts.find(
      (p) => p.post_id === post.id,
    ).post,
  );
  assert.equal(
    (
      await social.profile(charlie.id, bob.id, new URLSearchParams())
    ).reposts.find((p) => p.post_id === post.id).post,
    null,
    "profile must use viewer permissions, not profile-owner permissions",
  );
  await pool.query(
    "UPDATE community_connections SET status='cancelled' WHERE id=$1",
    [connection.rows[0].id],
  );
  await assert.rejects(() => social.post(bob.id, post.id), /post_not_found/);
  console.log(
    "PASS composer privacy across feed/detail/comments/likes/reposts, published revisions and tag delivery",
  );

  const scheduled = await social.savePost(alice.id, null, {
    body: "Scheduled composer",
    scheduled_at: new Date(Date.now() + 86400000).toISOString(),
    extras: { tags: [bob.id] },
  });
  await approve(scheduled);
  assert.ok(
    Date.parse(
      (await social.myPosts(alice.id, new URLSearchParams())).find(
        (p) => p.id === scheduled.id,
      ).published_at,
    ) > Date.now(),
  );
  await assert.rejects(
    () => social.post(bob.id, scheduled.id),
    /post_not_found/,
  );
  await deliverPostTags(pool);
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM community_tag_deliveries WHERE post_id=$1",
        [scheduled.id],
      )
    ).rowCount,
    0,
  );
  await pool.query(
    "UPDATE alumni_community_posts SET published_at=now()-interval '1 second' WHERE id=$1",
    [scheduled.id],
  );
  assert.equal(
    (await social.post(bob.id, scheduled.id)).body,
    "Scheduled composer",
  );
  await deliverPostTags(pool);
  await deliverPostTags(pool);
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM community_tag_deliveries WHERE post_id=$1",
        [scheduled.id],
      )
    ).rowCount,
    1,
  );
  const late = await social.savePost(alice.id, null, {
    body: "Late approval",
    scheduled_at: new Date(Date.now() + 86400000).toISOString(),
  });
  await pool.query(
    "UPDATE community_post_versions SET scheduled_at=now()-interval '1 day' WHERE post_id=$1",
    [late.id],
  );
  await approve(late);
  assert.ok(
    Date.parse((await social.post(bob.id, late.id)).published_at) >
      Date.now() - 10000,
  );
  console.log(
    "PASS scheduled visibility, late approval and delayed/idempotent tag notifications",
  );

  const pollPost = await social.savePost(alice.id, null, {
    extras: {
      poll: {
        question: "Bạn chọn gì?",
        options: ["A", "B", "C"],
        days: 1,
        multiple: false,
      },
    },
  });
  await approve(pollPost);
  await assert.rejects(
    () => social.poll(bob.id, pollPost.id, { choices: [0, 1] }),
    /invalid_vote/,
  );
  const votes = await Promise.allSettled([
    social.poll(bob.id, pollPost.id, { choices: [1] }),
    social.poll(bob.id, pollPost.id, { choices: [1] }),
  ]);
  assert.equal(votes.filter((v) => v.status === "fulfilled").length, 1);
  assert.deepEqual(
    (await social.poll(alice.id, pollPost.id)).counts,
    [0, 1, 0],
  );
  assert.equal((await social.poll(alice.id, pollPost.id)).total, 1);
  await pool.query(
    "UPDATE alumni_community_posts SET published_at=now()-interval '2 days' WHERE id=$1",
    [pollPost.id],
  );
  await assert.rejects(
    () => social.poll(charlie.id, pollPost.id, { choices: [0] }),
    /poll_closed/,
  );
  const multi = await social.savePost(alice.id, null, {
    extras: {
      poll: {
        question: "Chọn nhiều",
        options: ["A", "B"],
        days: 7,
        multiple: true,
      },
    },
  });
  await approve(multi);
  assert.deepEqual(
    (await social.poll(bob.id, multi.id, { choices: [0, 1] })).counts,
    [1, 1],
  );
  console.log(
    "PASS single/multiple poll ballots, concurrent duplicate prevention, results and deadline",
  );

  const file = await fetch(`${base}/api/community/media`, {
    method: "POST",
    headers: {
      cookie: alice.cookie,
      "Content-Type": "text/plain",
      "X-File-Name": encodeURIComponent("Hướng dẫn.txt"),
    },
    body: "Tài liệu thử nghiệm",
  });
  assert.equal(file.status, 201);
  const media = await file.json();
  const filePost = await social.savePost(alice.id, null, {
    body: "Tài liệu riêng tư",
    audience: "private",
    media_ids: [media.id],
  });
  await approve(filePost);
  await assert.rejects(() => social.media(bob.id, media.id), /media_not_found/);
  assert.equal((await social.media(alice.id, media.id)).name, "Hướng dẫn.txt");
  const draft = {
    body: "Nháp đầy đủ",
    links: ["https://example.test"],
    audience: "connections",
    scheduled_at: null,
    extras: { tags: [bob.id], location: "Văn Lang", background: "white" },
    media_ids: [media.id],
    submission_key: randomUUID(),
  };
  await social.draft(alice.id, draft);
  assert.equal((await social.draft(alice.id)).content.media_ids[0], media.id);
  assert.equal((await social.draft(charlie.id)).content, null);
  await assert.rejects(() => social.draft(bob.id, draft), /invalid_post_media/);
  await assert.rejects(
    () => social.draft(alice.id, { ...draft, links: ["javascript:alert(1)"] }),
    /invalid_link/,
  );
  await call(
    "/community/draft",
    "PUT",
    { ...draft, media_ids: [], submission_key: randomUUID() },
    charlie.cookie,
  );
  assert.equal(
    (await call("/community/draft", "GET", undefined, charlie.cookie)).result
      .content.body,
    draft.body,
  );
  await call("/community/draft", "DELETE", undefined, charlie.cookie);
  await social.draft(alice.id, null);
  const gif = Buffer.from(
    "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    "base64",
  );
  const uploadedGif = await fetch(`${base}/api/community/media`, {
    method: "POST",
    headers: {
      cookie: alice.cookie,
      "Content-Type": "image/gif",
      "X-File-Name": "alumni.gif",
    },
    body: gif,
  });
  assert.equal(uploadedGif.status, 201);
  assert.equal((await uploadedGif.json()).mime, "image/gif");
  assert.deepEqual(await linkMetadata("http://127.0.0.1/secret"), {
    url: "http://127.0.0.1/secret",
    domain: "127.0.0.1",
  });
  await assert.rejects(
    () => linkMetadata("javascript:alert(1)"),
    /invalid_link/,
  );
  console.log(
    "PASS document/GIF upload, private file access, persistent drafts, draft ownership and safe link fallback",
  );
  const events = eventStore(pool);
  await events.create({
    slug: "composer-alumni-meeting",
    title: "Gặp gỡ Alumni",
    description: "Sự kiện kiểm thử biệt lập",
    location: "Văn Lang",
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    capacity: 100,
  });
  await events.publish("composer-alumni-meeting");
  await pool.query(
    "UPDATE career_jobs SET deleted_at=NULL,closed_at=NULL,moderation_status='published',details=details-'deadline' WHERE title='Unapproved title'",
  );
  const eventItems = await social.attachments(
    bob.id,
    new URLSearchParams("kind=events&q=Alumni"),
  );
  const jobItems = await social.attachments(
    bob.id,
    new URLSearchParams("kind=jobs"),
  );
  assert.equal(eventItems[0].id, "composer-alumni-meeting");
  assert.ok(jobItems.length > 0);
  const shared = await social.savePost(bob.id, null, {
    extras: { event: eventItems[0].id, job: jobItems[0].id },
  });
  await approve(shared);
  const publicShared = await social.post(charlie.id, shared.id);
  assert.equal(publicShared.extras.event_preview.title, "Gặp gỡ Alumni");
  assert.equal(publicShared.extras.job_preview.title, jobItems[0].title);
  await assert.rejects(
    () =>
      social.savePost(bob.id, null, { extras: { event: "unpublished-event" } }),
    /event_unavailable/,
  );
  await assert.rejects(
    () => social.savePost(bob.id, null, { extras: { job: randomUUID() } }),
    /job_unavailable/,
  );
  console.log(
    "PASS published event/job discovery, canonical previews and unavailable-reference rejection",
  );
}
