/**
 * VAI TRÒ: Kiểm tra các luồng nền tảng nghề nghiệp.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
// Real PostgreSQL and HTTP integration checks in a disposable, loopback-only database.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { Pool } from "pg";
import { applicationStore } from "../apps/backend/src/ho-so-dang-ky.ts";
import { createHttpServer } from "../apps/backend/src/may-chu-http.ts";
import { homepageStore } from "../apps/backend/src/noi-dung-trang-chu.ts";
import { eventStore } from "../apps/backend/src/su-kien.ts";
import { careerStore } from "../apps/backend/src/viec-lam.ts";

const container = `alumni-career-test-${randomUUID()}`;
const password = randomBytes(20).toString("hex");
let started = false,
  pool,
  server;
let passed = 0;
async function run(command, args) {
  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let output = "",
    error = "";
  child.stdout.on("data", (data) => (output += data));
  child.stderr.on("data", (data) => (error += data));
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error(`${command} failed: ${error.slice(0, 400)}`);
  return output.trim();
}
try {
  await run("docker", [
    "run",
    "--detach",
    "--rm",
    "--name",
    container,
    "--env",
    "POSTGRES_USER=alumni",
    "--env",
    `POSTGRES_PASSWORD=${password}`,
    "--env",
    "POSTGRES_DB=alumni",
    "--publish",
    "127.0.0.1::5432",
    "--tmpfs",
    "/var/lib/postgresql/data:rw,size=256m",
    "postgres:17.12-bookworm",
  ]);
  started = true;
  const address = await run("docker", ["port", container, "5432/tcp"]);
  assert.match(address, /^127\.0\.0\.1:\d+$/);
  pool = new Pool({
    connectionString: `postgresql://alumni:${password}@${address}/alumni`,
    max: 8,
  });
  for (let attempt = 0; ; attempt++) {
    try {
      await pool.query("SELECT 1");
      break;
    } catch (error) {
      if (attempt > 40) throw error;
      await delay(250);
    }
  }
  for (const name of (await readdir("db/migrations"))
    .filter((name) => name.endsWith(".sql"))
    .sort())
    await pool.query(await readFile(`db/migrations/${name}`, "utf8"));
  await pool.query(
    "CREATE TABLE public.schema_migrations(name text PRIMARY KEY,checksum text,applied_at timestamptz DEFAULT now());INSERT INTO public.schema_migrations(name) VALUES('018_community_network.sql')",
  );
  console.log("PASS all migrations on disposable PostgreSQL");
  passed++;
  const accounts = applicationStore(pool),
    career = careerStore(pool);
  const actorPassword = "Career-qa-2026-Only";
  const actors = {};
  for (const name of ["owner", "candidate", "outsider"]) {
    await accounts.register({
      email: `${name}@career.example.test`,
      password: actorPassword,
      fullName: `Career QA ${name}`,
      identifierType: "mssv",
      identifier: `QA${name.toUpperCase()}`,
      faculty: "Công nghệ thông tin",
      phone: "0900000000",
      cohort: "2020",
    });
    const id = await accounts.authenticate(
      `${name}@career.example.test`,
      actorPassword,
    );
    assert.ok(id);
    await accounts.approve(id, "qa-admin", true);
    actors[name] = id;
  }
  server = createHttpServer(
    { version: "qa", commit: "career-platform" },
    async () => true,
    () => {},
    eventStore(pool),
    { admin: actorPassword, alumni: actorPassword },
    accounts,
    undefined,
    career,
    undefined,
    undefined,
    undefined,
    (page, item) => homepageStore(pool, page, item),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  async function call(path, method = "GET", body, cookie, expected = 200) {
    const response = await fetch(`${base}/api/${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.equal(
      response.status,
      expected,
      `${method} ${path}: ${response.status} ${await response.clone().text()}`,
    );
    return response;
  }
  async function login(name, admin = false) {
    const response = await call(
      admin ? "admin/session" : "session",
      "POST",
      admin
        ? { username: "admin", password: actorPassword }
        : { email: `${name}@career.example.test`, password: actorPassword },
    );
    return response.headers.get("set-cookie").split(";")[0];
  }
  const admin = await login("admin", true),
    owner = await login("owner"),
    candidate = await login("candidate"),
    outsider = await login("outsider");
  await call("admin/career", "GET", null, candidate, 403);
  await call("career/saved", "GET", null, null, 401);
  passed += 2;
  const draft = {
    title: "Lập trình viên React",
    company: "Đơn vị tuyển dụng QA",
    location: "TP. Hồ Chí Minh",
    mode: "hybrid",
    description: "Phát triển sản phẩm với React, TypeScript.",
    publish: false,
    details: {
      version: 1,
      category: "Công nghệ thông tin",
      level: "Nhân viên",
      experience: "Không yêu cầu",
      employment: "full-time",
      vacancies: 2,
      salaryMode: "range",
      salaryMin: 15000000,
      salaryMax: 30000000,
      deadline: "2099-12-31",
      requirements: "Kiến thức React",
      benefits: "Đào tạo chuyên môn",
      contactName: "Nhân sự",
      contactEmail: "owner@career.example.test",
      skills: "React, TypeScript",
      screeningQuestions: [
        { id: "q-1", label: "Kinh nghiệm React", required: true },
      ],
    },
  };
  await call("career/companies", "POST", {}, owner, 404);
  passed++;
  const job = await (
    await call("career/own-jobs", "POST", draft, owner, 201)
  ).json();
  assert.equal(job.moderation_status, "draft");
  await call(`career/own-jobs/${job.id}/publish`, "POST", {}, owner);
  assert.equal((await (await call("career-public/search")).json()).total, 0);
  await call(
    `admin/career/jobs/${job.id}`,
    "PATCH",
    { status: "rejected", note: "Bổ sung nội dung" },
    admin,
  );
  await call(
    `career/own-jobs/${job.id}`,
    "PATCH",
    { ...draft, publish: true },
    owner,
  );
  await call(
    `admin/career/jobs/${job.id}`,
    "PATCH",
    { status: "published", note: "Nội dung hợp lệ" },
    admin,
  );
  passed += 5;
  const second = await (
    await call(
      "career/own-jobs",
      "POST",
      { ...draft, title: "Frontend TypeScript", publish: true },
      owner,
      201,
    )
  ).json();
  await call(
    `admin/career/jobs/${second.id}`,
    "PATCH",
    { status: "published", note: "Hợp lệ" },
    admin,
  );
  const filtered = await (
    await call(
      `career-public/search?q=React&category=${encodeURIComponent("Công nghệ thông tin")}&mode=hybrid&salaryMin=20000000&noExperience=1&sort=salary`,
    )
  ).json();
  assert.equal(filtered.total, 2);
  assert.equal(
    (await (await call("career-public/search?q=no-match-xyz")).json()).total,
    0,
  );
  await call("career-public/search?salaryMin=NaN", "GET", null, null, 400);
  passed += 3;
  for (let i = 0; i < 2; i++)
    await call(`career/saved/${job.id}`, "POST", {}, candidate);
  assert.equal(
    (await (await call("career/saved", "GET", null, candidate)).json()).length,
    1,
  );
  await call(`career/saved/${job.id}`, "DELETE", {}, candidate);
  passed += 2;
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF");
  const upload = await fetch(`${base}/api/career/cvs`, {
    method: "POST",
    headers: {
      cookie: candidate,
      "Content-Type": "application/pdf",
      "X-CV-Name": "CV%20test",
    },
    body: pdf,
  });
  assert.equal(upload.status, 201);
  const cv = await upload.json();
  const invalid = await fetch(`${base}/api/career/cvs`, {
    method: "POST",
    headers: {
      cookie: candidate,
      "Content-Type": "application/pdf",
      "X-CV-Name": "bad",
    },
    body: "not PDF",
  });
  assert.equal(invalid.status, 415);
  passed += 2;
  const input = {
    cvId: cv.id,
    fullName: "Career QA candidate",
    email: "candidate@career.example.test",
    phone: "0900000000",
    consent: true,
    coverLetter: "Ứng tuyển trong môi trường kiểm thử",
    answers: { "q-1": "React và TypeScript" },
  };
  await call(
    `career/jobs/${job.id}/apply`,
    "POST",
    { ...input, consent: false },
    candidate,
    400,
  );
  await call(`career/jobs/${job.id}/apply`, "POST", input, owner, 403);
  const app = await (
    await call(`career/jobs/${job.id}/apply`, "POST", input, candidate, 201)
  ).json();
  await call(`career/jobs/${job.id}/apply`, "POST", input, candidate, 409);
  passed += 4;
  await call(`career/applications/${app.id}/cv`, "GET", null, outsider, 404);
  const snapshot = await (
    await call(`career/applications/${app.id}/cv`, "GET", null, owner)
  ).arrayBuffer();
  assert.deepEqual(Buffer.from(snapshot), pdf);
  passed += 2;
  await call(
    `career/applications/${app.id}`,
    "PATCH",
    {
      status: "reviewing",
      recruiter_note: "SECRET_INTERNAL",
      public_message: "Hồ sơ đang xem xét",
    },
    owner,
  );
  const history = await (
    await call("career/applications", "GET", null, candidate)
  ).json();
  assert.ok(!JSON.stringify(history).includes("SECRET_INTERNAL"));
  assert.deepEqual(
    history[0].history.map((entry) => entry.status),
    ["pending", "reviewing"],
  );
  passed += 2;

  const schedule = {
    starts_at: "2099-10-01T09:00:00+07:00",
    mode: "online",
    location: "https://example.test/interview",
    contact: "hr@example.test",
    message: "Mời phỏng vấn kiểm thử",
    preparation: "CV",
  };
  const interview = await (
    await call(
      `career/applications/${app.id}/interviews`,
      "POST",
      schedule,
      owner,
      201,
    )
  ).json();
  await call(
    `career/interviews/${interview.id}`,
    "PATCH",
    { response: "reschedule", note: "Xin đổi lịch" },
    candidate,
  );
  await call(
    `career/applications/${app.id}/interviews`,
    "POST",
    { ...schedule, id: interview.id, starts_at: "2099-10-02T09:00:00+07:00" },
    owner,
    201,
  );
  await call(
    `career/interviews/${interview.id}`,
    "PATCH",
    { response: "accepted" },
    candidate,
  );
  passed += 4;
  await call(`career/own-jobs/${job.id}/export`, "GET", null, outsider, 404);
  const exported = await (
    await call(`career/own-jobs/${job.id}/export`, "GET", null, owner)
  ).text();
  assert.ok(exported.includes("candidate@career.example.test"));
  assert.ok(!exported.includes("SECRET_INTERNAL"));
  passed += 2;
  await call(
    `career/own-jobs/${job.id}`,
    "PATCH",
    { ...draft, title: "Tiêu đề chờ sửa", publish: true },
    owner,
  );
  assert.equal(
    (await (await call(`career-public/jobs/${job.id}`)).json()).title,
    draft.title,
  );
  await call(
    `admin/career/jobs/${job.id}`,
    "PATCH",
    { status: "published", note: "Duyệt phiên bản mới" },
    admin,
  );
  assert.equal(
    (await (await call(`career-public/jobs/${job.id}`)).json()).title,
    "Tiêu đề chờ sửa",
  );
  passed += 2;
  const original = await (
    await call(`career/applications/${app.id}/cv`, "GET", null, candidate)
  ).arrayBuffer();
  await call(`career/cvs/${cv.id}`, "DELETE", {}, candidate);
  assert.deepEqual(
    Buffer.from(
      await (
        await call(`career/applications/${app.id}/cv`, "GET", null, candidate)
      ).arrayBuffer(),
    ),
    Buffer.from(original),
  );
  passed++;
  await call(
    `career/jobs/${job.id}/report`,
    "POST",
    { reason: "other", description: "Báo cáo trong môi trường kiểm thử" },
    candidate,
    201,
  );
  assert.equal(
    (await (await call("career/reports", "GET", null, owner)).json()).length,
    0,
  );
  passed += 2;
  await pool.query(
    "UPDATE public.career_jobs SET details=jsonb_set(details,'{deadline}','\"2000-01-01\"') WHERE id=$1",
    [second.id],
  );
  await call(`career/jobs/${second.id}/apply`, "POST", input, candidate, 409);
  passed++;
  const notifications = await (
    await call("career/notifications", "GET", null, candidate)
  ).json();
  assert.ok(notifications.length >= 3);
  assert.equal(
    new Set(notifications.map((n) => n.event_key)).size,
    notifications.length,
  );
  passed++;
  const publicRows = (await (await call("career-public/search")).json()).jobs;
  assert.ok(!JSON.stringify(publicRows).includes("review_note"));
  assert.ok(!JSON.stringify(publicRows).includes("pending_note"));
  passed++;
  await call(
    `career/applications/${app.id}`,
    "PATCH",
    { status: "pending" },
    owner,
    409,
  );
  passed++;
  await call(
    `career/applications/${app.id}/withdraw`,
    "POST",
    {},
    candidate,
    404,
  );
  passed++;
  const report = (
    await (await call("career/reports", "GET", null, candidate)).json()
  )[0];
  await call(
    `admin/career/reports/${report.id}`,
    "PATCH",
    { status: "resolved", result: "Đã xử lý kiểm thử" },
    admin,
  );
  assert.ok(
    (
      await (await call("career/notifications", "GET", null, candidate)).json()
    ).some((item) => item.title === "Kết quả xử lý báo cáo"),
  );
  passed++;
  const ownerCv = await career.addCv(actors.owner, {
    name: "CV owner test",
    data: pdf,
    mime_type: "application/pdf",
  });
  await call(`career/cvs/${ownerCv.id}/default`, "POST", {}, owner);
  assert.equal(
    (await (await call("career/cvs", "GET", null, owner)).json())[0].is_default,
    true,
  );
  passed++;
  const link = await (
    await call(`career/cvs/${ownerCv.id}/link`, "GET", null, owner)
  ).json();
  await call(link.url.slice(5), "GET", null, owner);
  await call(`${link.url.slice(5)}0`, "GET", null, owner, 403);
  passed += 2;
  await pool.query(
    "UPDATE public.alumni_cards SET revoked_at=now() WHERE account_id=$1",
    [actors.outsider],
  );
  await call("career/own-jobs", "POST", draft, outsider, 403);
  await pool.query(
    "UPDATE public.alumni_cards SET revoked_at=NULL WHERE account_id=$1",
    [actors.outsider],
  );
  passed++;
  if (process.argv.includes("--modal")) {
    const { verifyApplicationModal } = await import(
      "./kiem-tra-modal-ung-tuyen.mjs"
    );
    await verifyApplicationModal({
      base,
      call,
      draft,
      owner,
      admin,
      candidate,
      pool,
      accountId: actors.candidate,
      pdf,
    });
  }
  console.log(
    `PASS ${passed} PostgreSQL/HTTP checks: moderation, search, saved jobs, consent, apply, snapshots, privacy, interviews, notifications, expiration`,
  );
  if (process.env.CAREER_QA_KEEP === "1") {
    await mkdir("artifacts/career-platform", { recursive: true });
    await writeFile(
      "artifacts/career-platform/qa-context.json",
      JSON.stringify({
        base,
        jobId: job.id,
        ownerEmail: "owner@career.example.test",
        candidateEmail: "candidate@career.example.test",
        password: actorPassword,
      }),
    );
    console.log(
      `QA backend ready at ${base}; isolated fixture credentials in artifacts/career-platform/qa-context.json`,
    );
    await new Promise((resolve) => {
      process.once("SIGINT", resolve);
      process.once("SIGTERM", resolve);
    });
  }
} catch (error) {
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (pool) await pool.end();
  if (started)
    await run("docker", ["stop", container]).catch((error) =>
      console.error(error.message),
    );
}
