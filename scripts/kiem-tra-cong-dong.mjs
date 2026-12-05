/**
 * VAI TRÒ: Kiểm tra các luồng chức năng cộng đồng.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
// Isolated PostgreSQL + real HTTP + S3/SMTP protocol fixtures. Never loads .env.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { createServer as httpServer } from "node:http";
import { createServer as tcpServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { Pool } from "pg";
import { communityStore } from "../apps/backend/src/cong-dong.ts";
import { communityHttp } from "../apps/backend/src/dinh-tuyen-cong-dong.ts";
import { applicationStore } from "../apps/backend/src/ho-so-dang-ky.ts";
import { createHttpServer } from "../apps/backend/src/may-chu-http.ts";
import { serviceContentStore } from "../apps/backend/src/noi-dung-dich-vu.ts";
import { homepageStore } from "../apps/backend/src/noi-dung-trang-chu.ts";
import { eventStore } from "../apps/backend/src/su-kien.ts";
import { newsStore } from "../apps/backend/src/tin-tuc.ts";
import { careerStore } from "../apps/backend/src/viec-lam.ts";
import { startEmailWorker } from "../apps/backend/src/xu-ly-hang-doi-email.ts";
import { checkComposer } from "./kiem-tra-soan-bai.mjs";
import { checkComposerBrowser } from "./kiem-tra-soan-bai-trinh-duyet.mjs";
import { checkPostInteractions } from "./kiem-tra-tuong-tac-bai-viet.mjs";
import { checkPostInteractionUI } from "./kiem-tra-tuong-tac-giao-dien.mjs";
import { checkCommunityInteractionsBrowser } from "./kiem-tra-tuong-tac-trinh-duyet.mjs";

const exec = promisify(execFile),
  name = `alumni-community-${randomUUID()}`;
const secret = randomBytes(24).toString("hex");
const env = {
  ...process.env,
  APP_ENV: "dev",
  HOST: "127.0.0.1",
  LOCAL_AUTH_ENABLED: "false",
  PUBLIC_SITE_URL: "https://alumni.example.test",
};
let pool,
  server,
  s3,
  smtp,
  frontend,
  stopEmail,
  started = false,
  dir;
const objects = new Map();
let delivered = 0,
  rejectMail = true;
const listen = async (server) => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
};
const close = (server) =>
  server
    ? new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      })
    : Promise.resolve();
const wait = async (predicate, label) => {
  for (let i = 0; i < 50; i++) {
    if (await predicate()) return;
    await delay(200);
  }
  throw new Error(`Timed out: ${label}`);
};
try {
  await exec("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    name,
    "-e",
    "POSTGRES_USER=alumni",
    "-e",
    `POSTGRES_PASSWORD=${secret}`,
    "-e",
    "POSTGRES_DB=alumni",
    "-p",
    "127.0.0.1::5432",
    "--tmpfs",
    "/var/lib/postgresql/data:rw,size=256m",
    "postgres:17.12-bookworm",
  ]);
  started = true;
  const address = (
    await exec("docker", ["port", name, "5432/tcp"])
  ).stdout.trim();
  assert.match(address, /^127\.0\.0\.1:\d+$/);
  env.DATABASE_URL = `postgresql://alumni:${secret}@${address}/alumni`;
  pool = new Pool({ connectionString: env.DATABASE_URL, max: 8 });
  await wait(
    () =>
      pool.query("SELECT 1").then(
        () => true,
        () => false,
      ),
    "PostgreSQL",
  );
  for (let i = 0; i < 2; i++)
    await exec(
      process.execPath,
      ["apps/backend/scripts/cap-nhat-cau-truc-du-lieu.ts"],
      { env },
    );
  assert.equal(
    (await pool.query("SELECT count(*)::int AS n FROM schema_migrations"))
      .rows[0].n,
    (await readdir("db/migrations")).filter((file) =>
      /^\d+_[a-z_]+\.sql$/.test(file),
    ).length,
  );
  console.log("PASS migration applies and re-runs on isolated PostgreSQL");
  s3 = httpServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    if (req.method === "PUT") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      objects.set(path, {
        body: Buffer.concat(chunks),
        mime: req.headers["content-type"],
      });
      res.writeHead(200, { ETag: '"test"' });
      res.end();
    } else if (req.method === "DELETE") {
      objects.delete(path);
      res.writeHead(204);
      res.end();
    } else {
      const object = objects.get(path);
      res.writeHead(object ? 200 : 404, {
        "Content-Type": object?.mime ?? "text/plain",
      });
      res.end(object?.body);
    }
  });
  const storagePort = await listen(s3);
  Object.assign(process.env, {
    APP_ENV: "dev",
    MEDIA_S3_BUCKET: "private-test",
    MEDIA_S3_REGION: "us-east-1",
    MEDIA_S3_ENDPOINT: `http://127.0.0.1:${storagePort}`,
    MEDIA_S3_PATH_STYLE: "true",
    AWS_ACCESS_KEY_ID: "fixture",
    AWS_SECRET_ACCESS_KEY: "fixture",
  });
  smtp = tcpServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 fixture ESMTP\r\n");
    let buffer = "",
      data = false;
    socket.on("data", (chunk) => {
      buffer += chunk;
      while (buffer.includes("\r\n")) {
        const end = buffer.indexOf("\r\n"),
          line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data) {
          if (line === ".") {
            data = false;
            if (rejectMail) socket.write("451 try later\r\n");
            else {
              delivered++;
              socket.write("250 accepted\r\n");
            }
          }
          continue;
        }
        if (/^EHLO|^HELO/.test(line)) socket.write("250 fixture\r\n");
        else if (/^DATA/.test(line)) {
          data = true;
          socket.write("354 continue\r\n");
        } else if (/^QUIT/.test(line)) {
          socket.end("221 bye\r\n");
        } else socket.write("250 OK\r\n");
      }
    });
  });
  const smtpPort = await listen(smtp);
  const passwords = { admin: secret, alumni: randomUUID() };
  server = createHttpServer(
    { version: "0.1.0", commit: "local" },
    async () => true,
    () => {},
    eventStore(pool),
    passwords,
    applicationStore(pool),
    newsStore(pool),
    careerStore(pool),
    communityStore(pool),
    undefined,
    serviceContentStore(pool),
    (page, item) => homepageStore(pool, page, item),
    {},
    communityHttp(pool),
  );
  const port = await listen(server),
    base = `http://127.0.0.1:${port}`;
  const call = async (path, method = "GET", body, cookie, expected = 200) => {
    const response = await fetch(`${base}/api${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    assert.equal(
      response.status,
      expected,
      `${method} ${path}: ${JSON.stringify(result)}`,
    );
    return { response, result };
  };
  const admin = (
    await call("/admin/session", "POST", {
      username: "admin",
      password: secret,
    })
  ).response.headers
    .get("set-cookie")
    .split(";")[0];
  const people = [];
  for (let i = 0; i < 4; i++) {
    const input = {
      fullName: `Community Test ${i}`,
      email: `community-${i}@example.test`,
      password: randomUUID(),
      identifierType: "cccd",
      identifier: String(i + 100000000000),
      faculty: "Khoa kiểm thử",
      phone: "0901234567",
    };
    await call("/applications", "POST", input, undefined, 201);
    const login = await call("/session", "POST", {
      email: input.email,
      password: input.password,
    });
    const cookie = login.response.headers.get("set-cookie").split(";")[0];
    const id = login.result.account.id;
    if (i < 3)
      await call(
        `/admin/applications/${id}/approve`,
        "POST",
        { verified: true },
        admin,
      );
    people.push({ id, cookie });
  }
  const [alice, bob, charlie, pending] = people;
  await call("/community/board", "GET", undefined, undefined, 401);
  await call("/community/board", "GET", undefined, pending.cookie);
  await call(
    "/community/posts",
    "POST",
    { body: "No permission" },
    pending.cookie,
    403,
  );
  await call(
    `/community/profiles/${alice.id}`,
    "GET",
    undefined,
    pending.cookie,
    403,
  );
  const post = (
    await call(
      "/community/posts",
      "POST",
      {
        body: "Approved version",
        topic: "intro",
        links: ["https://example.test"],
      },
      alice.cookie,
      201,
    )
  ).result;
  assert.equal(
    (await call("/community/board", "GET", undefined, bob.cookie)).result.items
      .length,
    0,
  );
  await call(
    `/admin/community/posts/${post.id}`,
    "PATCH",
    { action: "reject", revision: 1 },
    admin,
    400,
  );
  await call(
    `/admin/community/posts/${post.id}`,
    "PATCH",
    { action: "approve", revision: 1 },
    admin,
  );
  assert.equal(
    (
      await call(
        `/community/posts/${post.id}`,
        "GET",
        undefined,
        pending.cookie,
      )
    ).result.body,
    "Approved version",
  );
  await call(
    `/community/posts/${post.id}`,
    "PATCH",
    { body: "Unapproved revision" },
    bob.cookie,
    404,
  );
  const edited = (
    await call(
      `/community/posts/${post.id}`,
      "PATCH",
      { body: "Unapproved revision" },
      alice.cookie,
    )
  ).result;
  assert.equal(
    (await call(`/community/posts/${post.id}`, "GET", undefined, bob.cookie))
      .result.body,
    "Approved version",
  );
  await call(
    `/admin/community/posts/${post.id}`,
    "PATCH",
    { action: "approve", revision: 1 },
    admin,
    409,
  );
  await call(
    `/admin/community/posts/${post.id}`,
    "PATCH",
    { action: "reject", revision: edited.revision, note: "Please revise" },
    admin,
  );
  assert.equal(
    (await call(`/community/posts/${post.id}`, "GET", undefined, bob.cookie))
      .result.body,
    "Approved version",
  );
  console.log(
    "PASS authenticated readership, verified author, review reasons, revisions and stale review guard",
  );
  await call(`/community/posts/${post.id}/like`, "POST", {}, bob.cookie);
  await call(`/community/posts/${post.id}/like`, "POST", {}, bob.cookie);
  assert.equal(
    (await call(`/community/posts/${post.id}`, "GET", undefined, bob.cookie))
      .result.likes,
    1,
  );
  await call(
    `/community/posts/${post.id}/like`,
    "POST",
    {},
    pending.cookie,
    403,
  );
  const comment = (
    await call(
      `/community/posts/${post.id}/comments`,
      "POST",
      { body: "Root" },
      bob.cookie,
      201,
    )
  ).result;
  const reply = (
    await call(
      `/community/posts/${post.id}/comments`,
      "POST",
      { body: "Reply", parent_id: comment.id },
      alice.cookie,
      201,
    )
  ).result;
  await call(
    `/community/posts/${post.id}/comments`,
    "POST",
    { body: "Too deep", parent_id: reply.id },
    charlie.cookie,
    400,
  );
  await call(
    `/community/comments/${comment.id}`,
    "PATCH",
    { body: "Stolen" },
    charlie.cookie,
    404,
  );
  await call(
    `/community/comments/${comment.id}`,
    "PATCH",
    { body: "Edited" },
    bob.cookie,
  );
  await call(`/community/comments/${comment.id}`, "DELETE", {}, bob.cookie);
  const comments = (
    await call(
      `/community/posts/${post.id}/comments`,
      "GET",
      undefined,
      pending.cookie,
    )
  ).result;
  assert.equal(comments[0].body, "Bình luận đã bị xóa");
  assert.equal(comments[1].body, "Reply");
  await call(`/community/posts/${post.id}/repost`, "POST", {}, bob.cookie);
  assert.equal(
    (await call("/community/board", "GET", undefined, bob.cookie)).result.items
      .length,
    2,
  );
  assert.equal(
    (
      await call(
        `/community/profiles/${bob.id}`,
        "GET",
        undefined,
        alice.cookie,
      )
    ).result.reposts.length,
    1,
  );
  const report = (
    await call(
      "/community/reports",
      "POST",
      { kind: "post", id: post.id, reason: "Review please" },
      bob.cookie,
      201,
    )
  ).result;
  await call(`/community/posts/${post.id}`, "GET", undefined, bob.cookie);
  await call(
    `/admin/community/reports/${report.id}`,
    "PATCH",
    { action: "hide", note: "Moderation" },
    admin,
  );
  await call(`/community/posts/${post.id}`, "GET", undefined, bob.cookie, 404);
  assert.equal(
    (
      await call(
        `/community/profiles/${bob.id}`,
        "GET",
        undefined,
        alice.cookie,
      )
    ).result.reposts[0].post,
    null,
  );
  await call(`/community/posts/${post.id}/repost`, "DELETE", {}, bob.cookie);
  console.log(
    "PASS interaction ownership, single reply level, deleted parent, repost isolation and reported content",
  );
  await call(
    "/community/connections",
    "POST",
    { target_id: alice.id },
    alice.cookie,
    400,
  );
  const invitation = (
    await call(
      "/community/connections",
      "POST",
      { target_id: bob.id },
      alice.cookie,
      201,
    )
  ).result;
  await call(
    "/community/connections",
    "POST",
    { target_id: alice.id },
    bob.cookie,
    409,
  );
  await call(
    `/community/connections/${invitation.id}`,
    "PATCH",
    { action: "accept" },
    alice.cookie,
    409,
  );
  await call(
    `/community/connections/${invitation.id}`,
    "PATCH",
    { action: "accept" },
    bob.cookie,
  );
  await pool.query(
    `INSERT INTO career_profiles(account_id,profile) VALUES($1,$2)
     ON CONFLICT(account_id) DO UPDATE SET profile=career_profiles.profile || excluded.profile`,
    [
      alice.id,
      {
        jobTitle: "NetworkResearchRole",
        location: "TP. Hồ Chí Minh",
        intro: "Community profile introduction",
        experience: "Product team",
        education: "Đại học Văn Lang",
        skills: "React, TypeScript",
        projects: "Alumni project",
        activities: "Mentoring",
        certificates: "Professional certificate",
        linkedin: "https://www.linkedin.com/in/example",
        desiredSalary: "PRIVATE_SEARCH_PREFERENCE",
      },
    ],
  );
  const expandedProfile = (
    await call(`/community/profiles/${alice.id}`, "GET", undefined, bob.cookie)
  ).result.person;
  assert.equal(expandedProfile.job_title, "NetworkResearchRole");
  assert.equal(expandedProfile.projects, "Alumni project");
  assert.equal(expandedProfile.certificates, "Professional certificate");
  assert.equal(expandedProfile.connection.status, "accepted");
  assert.equal(expandedProfile.connection_count, 1);
  assert.equal(expandedProfile.follower_count, 1);
  assert.equal(expandedProfile.followed, true);
  assert.equal(Object.hasOwn(expandedProfile, "desiredSalary"), false);
  const directory = (
    await call(
      "/community/people?q=NetworkResearchRole",
      "GET",
      undefined,
      bob.cookie,
    )
  ).result;
  assert.equal(directory.length, 1);
  assert.equal(directory[0].id, alice.id);
  assert.equal(directory[0].job_title, "NetworkResearchRole");
  assert.equal(directory[0].location, "TP. Hồ Chí Minh");
  for (const privateField of ["email", "phone", "desiredSalary", "cover"])
    assert.equal(Object.hasOwn(directory[0], privateField), false);
  console.log(
    "PASS career fields in member discovery/profile, connection state, real counts and explicit field selection",
  );
  assert.equal(
    (await pool.query("SELECT count(*)::int AS n FROM community_follows"))
      .rows[0].n,
    2,
  );
  await call(`/community/follows/${alice.id}`, "DELETE", {}, bob.cookie);
  assert.equal(
    (await call("/community/connections", "GET", undefined, bob.cookie))
      .result[0].status,
    "accepted",
  );
  await call(
    `/community/connections/${invitation.id}`,
    "PATCH",
    { action: "disconnect" },
    alice.cookie,
  );
  assert.equal(
    (await pool.query("SELECT count(*)::int AS n FROM community_follows"))
      .rows[0].n,
    0,
  );
  const again = (
    await call(
      "/community/connections",
      "POST",
      { target_id: alice.id },
      bob.cookie,
      201,
    )
  ).result;
  await call(
    `/community/connections/${again.id}`,
    "PATCH",
    { action: "reject" },
    alice.cookie,
  );
  await call(
    "/community/connections",
    "POST",
    { target_id: bob.id },
    alice.cookie,
    201,
  );
  console.log(
    "PASS two-sided network, auto follows, disconnect cleanup and immediate re-invitation",
  );
  const jobInput = {
    title: "Alumni developer",
    company: "Unit entered directly",
    location: "HCM",
    mode: "hybrid",
    description: "A real test job",
    publish: true,
  };
  const job = (
    await call("/career/own-jobs", "POST", jobInput, alice.cookie, 201)
  ).result;
  await call(
    `/admin/career/jobs/${job.id}`,
    "PATCH",
    { status: "published", note: "Approved" },
    admin,
  );
  const revisionTime = (
    await call(`/career/jobs/${job.id}`, "GET", undefined, bob.cookie)
  ).result.published_at;
  await call(
    `/career/own-jobs/${job.id}`,
    "PATCH",
    { ...jobInput, title: "Unapproved title" },
    alice.cookie,
  );
  assert.equal(
    (await call(`/career/jobs/${job.id}`, "GET", undefined, bob.cookie)).result
      .title,
    jobInput.title,
  );
  await call(
    `/admin/career/jobs/${job.id}`,
    "PATCH",
    { status: "published" },
    admin,
  );
  const reviewed = (
    await call(`/career/jobs/${job.id}`, "GET", undefined, bob.cookie)
  ).result;
  assert.equal(reviewed.title, "Unapproved title");
  assert.equal(reviewed.published_at, revisionTime);
  assert.equal(
    (
      await call("/community/board", "GET", undefined, bob.cookie)
    ).result.items.some((item) => item.kind === "job" && item.id === job.id),
    false,
  );
  const cv = (
    await pool.query(
      "INSERT INTO career_cvs(account_id,name,data) VALUES($1,'Original CV',$2) RETURNING id",
      [bob.id, Buffer.from("%PDF-1.4\nOriginal\n%%EOF")],
    )
  ).rows[0];
  const application = (
    await call(
      `/career/jobs/${job.id}/apply`,
      "POST",
      { cvId: cv.id, consent: true },
      bob.cookie,
      201,
    )
  ).result;
  await call(
    `/career/applications/${application.id}/withdraw`,
    "POST",
    {},
    bob.cookie,
    404,
  );
  await call(
    `/career/own-jobs/${job.id}/applications`,
    "GET",
    undefined,
    charlie.cookie,
    404,
  );
  await pool.query("DELETE FROM career_cvs WHERE id=$1", [cv.id]);
  assert.equal(
    (
      await pool.query("SELECT cv_name FROM career_applications WHERE id=$1", [
        application.id,
      ])
    ).rows[0].cv_name,
    "Original CV",
  );
  await call(`/career/own-jobs/${job.id}/close`, "POST", {}, alice.cookie);
  await call(
    `/career/jobs/${job.id}/apply`,
    "POST",
    { cvId: cv.id, consent: true },
    charlie.cookie,
    409,
  );
  await call(
    `/career/applications/${application.id}`,
    "PATCH",
    { status: "reviewing" },
    alice.cookie,
  );
  await call(`/career/own-jobs/${job.id}/delete`, "POST", {}, alice.cookie);
  await call(
    `/career/own-jobs/${job.id}/applications`,
    "GET",
    undefined,
    alice.cookie,
  );
  await call(
    `/career/applications/${application.id}`,
    "PATCH",
    {
      status: "interview",
      interview_at: new Date(Date.now() + 86400000).toISOString(),
    },
    alice.cookie,
  );
  await call(
    `/career/applications/${application.id}`,
    "PATCH",
    { status: "accepted" },
    alice.cookie,
  );
  await call("/career/companies", "GET", undefined, alice.cookie, 404);
  console.log(
    "PASS individual recruitment, moderated edits, immutable CV, no withdrawal and deleted-job processing",
  );
  const upload = async (body, mime, cookie, expected) => {
    const r = await fetch(`${base}/api/community/media`, {
      method: "POST",
      headers: { cookie, "Content-Type": mime },
      body,
    });
    const data = await r.json();
    assert.equal(r.status, expected, JSON.stringify(data));
    return data;
  };
  const image = await readFile("apps/backend/tests/fixtures/profile.jpg");
  const media = await upload(image, "image/jpeg", alice.cookie, 201);
  await upload(Buffer.from("not a JPEG"), "image/jpeg", alice.cookie, 415);
  await upload(
    Buffer.alloc(10 * 1024 * 1024 + 1),
    "image/jpeg",
    alice.cookie,
    413,
  );
  await call(
    "/community/posts",
    "POST",
    { body: "Stolen media", media_ids: [media.id] },
    bob.cookie,
    400,
  );
  const mediaPost = (
    await call(
      "/community/posts",
      "POST",
      { body: "Media post", media_ids: [media.id] },
      alice.cookie,
      201,
    )
  ).result;
  await call(
    `/community/media/${media.id}?metadata=1`,
    "GET",
    undefined,
    bob.cookie,
    404,
  );
  await call(
    `/admin/community/posts/${mediaPost.id}`,
    "PATCH",
    { action: "approve", revision: 1 },
    admin,
  );
  assert.equal(
    (
      await call(
        `/community/media/${media.id}?metadata=1`,
        "GET",
        undefined,
        pending.cookie,
      )
    ).result.mime,
    "image/jpeg",
  );
  const binary = await fetch(`${base}/api/community/media/${media.id}`, {
    headers: { cookie: pending.cookie },
  });
  assert.equal(binary.status, 200);
  assert.deepEqual(Buffer.from(await binary.arrayBuffer()), image);
  dir = await mkdtemp(join(tmpdir(), "alumni-community-test-"));
  await exec("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=red:s=32x32:r=1",
    "-t",
    "1",
    "-pix_fmt",
    "yuv420p",
    join(dir, "short.mp4"),
  ]);
  const video = await upload(
    await readFile(join(dir, "short.mp4")),
    "video/mp4",
    alice.cookie,
    201,
  );
  assert.ok(Number(video.duration) <= 600);
  await upload(Buffer.from("fake video"), "video/mp4", alice.cookie, 415);
  await exec("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=red:s=32x32:r=1",
    "-t",
    "601",
    "-pix_fmt",
    "yuv420p",
    join(dir, "long.mp4"),
  ]);
  await upload(
    await readFile(join(dir, "long.mp4")),
    "video/mp4",
    alice.cookie,
    415,
  );
  console.log(
    "PASS private S3 upload/read, signature and size validation, media ownership and server-side video duration",
  );
  await call(
    `/admin/community/members/${alice.id}`,
    "PATCH",
    { action: "revoke", note: "Revocation test" },
    admin,
  );
  await call(
    `/community/posts/${mediaPost.id}`,
    "GET",
    undefined,
    bob.cookie,
    404,
  );
  await call(
    `/community/profiles/${alice.id}`,
    "GET",
    undefined,
    bob.cookie,
    403,
  );
  await call(
    "/community/posts",
    "POST",
    { body: "Revoked" },
    alice.cookie,
    403,
  );
  assert.equal(
    (await call("/career/applications", "GET", undefined, bob.cookie)).result[0]
      .id,
    application.id,
  );
  const likeMail = (
    await pool.query(
      "SELECT count(*)::int AS n FROM career_email_outbox o JOIN career_notifications n ON n.id=o.notification_id WHERE n.event_key LIKE 'like:%' OR n.event_key LIKE 'comment:%' OR n.event_key LIKE 'repost:%'",
    )
  ).rows[0].n;
  assert.equal(likeMail, 0);
  stopEmail = startEmailWorker(pool, {
    ...env,
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String(smtpPort),
    SMTP_FROM: "alumni@example.test",
  });
  await wait(
    async () =>
      (
        await pool.query(
          "SELECT 1 FROM career_email_outbox WHERE attempts>0 AND status='pending'",
        )
      ).rowCount > 0,
    "SMTP failure retry",
  );
  rejectMail = false;
  await pool.query("UPDATE career_email_outbox SET next_attempt_at=now()");
  await wait(() => delivered > 0, "SMTP delivery");
  await wait(
    async () =>
      (
        await pool.query(
          "SELECT 1 FROM career_email_outbox WHERE status='sent' AND sent_at IS NOT NULL",
        )
      ).rowCount > 0,
    "email delivery committed",
  );
  await call("/career/applications", "GET", undefined, pending.cookie, 403);
  await call(
    `/admin/community/members/${bob.id}`,
    "PATCH",
    { action: "revoke", note: "Candidate revocation" },
    admin,
  );
  assert.equal(
    (await call("/career/applications", "GET", undefined, bob.cookie)).result[0]
      .id,
    application.id,
  );
  const retained = await fetch(
    `${base}/api/career/applications/${application.id}/cv`,
    { headers: { cookie: bob.cookie } },
  );
  assert.equal(retained.status, 200);
  await call(
    `/admin/community/members/${bob.id}`,
    "PATCH",
    { action: "restore", note: "Restore candidate" },
    admin,
  );
  await call(
    `/community/posts/${"-".repeat(36)}`,
    "GET",
    undefined,
    bob.cookie,
    404,
  );
  console.log(
    "PASS revoked membership, retained applications, selective email, SMTP failure/backoff and actual protocol delivery",
  );
  await checkComposer({ pool, people, base, admin, call });
  await checkPostInteractions({ pool, call, admin, base });
  if (process.env.COMMUNITY_FRONTEND === "1") {
    const reserve = tcpServer();
    const frontendPort = await listen(reserve);
    await close(reserve);
    frontend = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "apps/frontend",
        "-H",
        "127.0.0.1",
        "-p",
        String(frontendPort),
      ],
      { env: { ...env, BACKEND_URL: base }, stdio: "ignore" },
    );
    const origin = `http://127.0.0.1:${frontendPort}`;
    await wait(
      () =>
        fetch(`${origin}/ready`).then(
          (r) => r.ok,
          () => false,
        ),
      "Next.js",
    );
    for (const [path, cookie, pattern] of [
      ["/community", bob.cookie, /Cộng đồng/],
      ["/community?tab=people", bob.cookie, /Community Test/],
      ["/community?tab=connections", bob.cookie, /Lời mời/],
      [`/community/profiles/${bob.id}`, bob.cookie, /Hồ sơ nghề nghiệp/],
      ["/admin/community", admin, /Kiểm duyệt bài viết/],
      ["/admin/community?tab=reports", admin, /Kiểm duyệt bài viết/],
      ["/career?tab=recruit", bob.cookie, /Tin tuyển dụng đã đăng/],
    ]) {
      const r = await fetch(`${origin}${path}`, { headers: { cookie } });
      assert.equal(r.status, 200, path);
      assert.match(await r.text(), pattern, path);
    }
    if (["1", "interactions"].includes(process.env.COMMUNITY_BROWSER)) {
      const { chromium } = await import("@playwright/test");
      const browser = await chromium.launch({
        channel: "msedge",
        headless: true,
      });
      try {
        if (process.env.COMMUNITY_BROWSER === "1")
          await checkComposerBrowser({
            browser,
            origin,
            cookie: bob.cookie,
            pool,
            account: bob.id,
            call,
            admin,
          });
        await checkPostInteractionUI({
          browser,
          origin,
          base,
          pool,
          call,
          admin,
        });
        if (process.env.COMMUNITY_BROWSER === "1")
          await checkCommunityInteractionsBrowser({
            browser,
            origin,
            pool,
            call,
            admin,
          });
      } finally {
        await browser.close();
      }
    }
    console.log(
      "PASS Next.js server rendering for community, people, connections, profile, moderation and individual recruiter",
    );
  }
  console.log(
    "Community integration checks completed; existing databases were not accessed.",
  );
} finally {
  stopEmail?.();
  frontend?.kill();
  await close(server);
  await close(s3);
  await close(smtp);
  await pool?.end();
  if (dir) await rm(dir, { recursive: true, force: true });
  if (started) await exec("docker", ["stop", name]).catch(() => {});
}
