/** Kiểm thử tích hợp Thẻ Alumni trên PostgreSQL tạm; không đọc .env hoặc ghi dữ liệu đang dùng. */
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { chromium } from "@playwright/test";
import { Pool } from "pg";
import { communityStore } from "../apps/backend/src/cong-dong.ts";
import { applicationStore } from "../apps/backend/src/ho-so-dang-ky.ts";
import { createHttpServer } from "../apps/backend/src/may-chu-http.ts";
import { serviceContentStore } from "../apps/backend/src/noi-dung-dich-vu.ts";
import { homepageStore } from "../apps/backend/src/noi-dung-trang-chu.ts";
import { eventStore } from "../apps/backend/src/su-kien.ts";
import { newsStore } from "../apps/backend/src/tin-tuc.ts";
import { careerStore } from "../apps/backend/src/viec-lam.ts";
import {
  defaultHubContent,
  newHubEntry,
} from "../apps/frontend/lib/noi-dung-the-alumni.ts";

const exec = promisify(execFile);
const name = `alumni-card-check-${randomUUID()}`;
const password = randomBytes(24).toString("hex");
const directory = "artifacts/alumni-card-review";
let started = false,
  pool,
  server,
  frontend,
  browser;
let serverOutput = "";
let currentPage;
const checks = [];
function pass(message) {
  checks.push(message);
  console.log(`PASS ${message}`);
}
async function wait(check, label) {
  for (let at = 0; at < 80; at++) {
    if (await check()) return;
    await delay(250);
  }
  throw new Error(`Timed out: ${label}\n${serverOutput.slice(-2000)}`);
}
async function freePort() {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}
try {
  await mkdir(directory, { recursive: true });
  await exec("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    name,
    "-e",
    "POSTGRES_USER=alumni",
    "-e",
    `POSTGRES_PASSWORD=${password}`,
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
  const env = {
    ...process.env,
    APP_ENV: "dev",
    DATABASE_URL: `postgresql://alumni:${password}@${address}/alumni`,
    HOST: "127.0.0.1",
    ALUMNI_QA_DEV: "false",
  };
  pool = new Pool({ connectionString: env.DATABASE_URL, max: 6 });
  await wait(
    () =>
      pool.query("SELECT 1").then(
        () => true,
        () => false,
      ),
    "PostgreSQL",
  );
  await exec(
    process.execPath,
    ["apps/backend/scripts/cap-nhat-cau-truc-du-lieu.ts"],
    { env },
  );
  await exec(
    process.execPath,
    ["apps/backend/scripts/cap-nhat-cau-truc-du-lieu.ts"],
    { env },
  );
  const applications = applicationStore(pool);
  server = createHttpServer(
    { version: "test", commit: "test" },
    async () => true,
    () => {},
    eventStore(pool),
    { admin: password, alumni: password, reviewer: password },
    applications,
    newsStore(pool),
    careerStore(pool),
    communityStore(pool),
    undefined,
    serviceContentStore(pool),
    (page, item) => homepageStore(pool, page, item),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  async function api(path, method = "GET", data, cookie = "", expected = 200) {
    const response = await fetch(`${origin}${path}`, {
      method,
      headers: {
        ...(data ? { "content-type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    assert.equal(
      response.status,
      expected,
      `${method} ${path}: ${await response.clone().text()}`,
    );
    return response;
  }
  async function login(data, staff = false) {
    const response = await api(
      staff ? "/api/admin/session" : "/api/session",
      "POST",
      data,
    );
    return response.headers.get("set-cookie").split(";")[0];
  }
  const admin = await login({ username: "admin", password }, true);
  const reviewer = await login({ username: "reviewer", password }, true);
  const route = "/api/admin/pages/alumni-card";
  await api(route, "GET", undefined, "", 401);
  await api(route, "GET", undefined, reviewer, 403);
  const draft = await (await api(route, "GET", undefined, admin)).json();
  const content = structuredClone(defaultHubContent);
  const slot = `alumni${randomUUID().replaceAll("-", "")}`;
  const image = {
    src: `/api/pages/alumni-card/images/${slot}`,
    alt: "Ảnh kiểm thử",
    fit: "contain",
    x: 50,
    y: 50,
    zoom: 1,
  };
  const bytes = await readFile(
    "apps/frontend/public/assets/alumni-cards/official/2.png",
  );
  const uploaded = await fetch(
    `${origin}${route}/images/${slot}?revision=${draft.revision}`,
    {
      method: "PUT",
      headers: { cookie: admin, "content-type": "image/png" },
      body: bytes,
    },
  );
  assert.equal(uploaded.status, 200, await uploaded.clone().text());
  let revision = (await uploaded.json()).revision;
  assert.equal((await fetch(`${origin}${image.src}`)).status, 404);
  content.sections.leaders = Array.from({ length: 8 }, (_, at) => ({
    ...newHubEntry(`Nhân sự kiểm thử ${at + 1}`),
    id: `leader-${at}`,
    subtitle: "Dữ liệu kiểm thử",
    images: [{ ...image, fit: "cover", y: 20 }],
    href: "/community",
  }));
  content.sections.liaisons = Array.from({ length: 7 }, (_, at) => ({
    ...newHubEntry(`Liên lạc kiểm thử ${at + 1}`),
    id: `liaison-${at}`,
    subtitle: "Đại diện kiểm thử",
    images: [image],
  }));
  content.sections.club[0].images = [image];
  content.sections.activities = [
    {
      ...newHubEntry("Album kiểm thử"),
      id: "album-test",
      images: [
        image,
        {
          ...image,
          src: "/assets/alumni-cards/official/4.png",
          alt: "Ảnh thứ hai kiểm thử",
        },
      ],
      date: "2026-11-30",
    },
  ];
  content.sections.faqs.push({
    ...newHubEntry("Câu hỏi chưa công bố"),
    id: "hidden-faq",
    visible: false,
    body: "Nội dung phải được giữ kín",
  });
  const publicBefore = await (await api("/api/pages/alumni-card")).json();
  const pageContent = {
    ...draft.content,
    title: "Thẻ Alumni Văn Lang",
    description: "Trang kiểm thử tích hợp",
    linkLabel: "",
    linkUrl: "",
    alumniHub: JSON.stringify(content),
  };
  const saveResponse = await api(
    route,
    "PATCH",
    { revision, content: pageContent },
    admin,
  );
  revision = (await saveResponse.json()).revision;
  assert.deepEqual(
    (await (await api("/api/pages/alumni-card")).json()).content,
    publicBefore.content,
  );
  await api(`${route}/publish`, "POST", { revision: revision - 1 }, admin, 409);
  await api(`${route}/publish`, "POST", { revision }, admin);
  const published = await (await api("/api/pages/alumni-card")).json();
  assert.ok(
    !published.content.alumniHub.includes("Nội dung phải được giữ kín"),
  );
  assert.equal((await fetch(`${origin}${image.src}`)).status, 200);
  pass(
    "CMS authentication, revision conflicts, draft isolation, publication and hidden-content filtering",
  );
  await pool.query(
    "INSERT INTO public.alumni_service_content(category,title,body,starts_at,ends_at,status) VALUES ('benefits','Ưu đãi kiểm thử hiệu lực','Nội dung kiểm thử',now()-interval '1 day',NULL,'published'), ('library','Thư viện hết hạn','Không được hiển thị',now()-interval '3 day',now()-interval '1 day','published'), ('library','Thư viện bản nháp','Không được hiển thị',now()-interval '1 day',NULL,'draft')",
  );
  const services = await (await api("/api/services")).json();
  assert.equal(services.length, 1);
  pass(
    "Published services respect start/end dates; draft and expired entries are excluded",
  );

  const users = [];
  for (let at = 0; at < 2; at++) {
    const email = `card-${at}@example.test`;
    await api(
      "/api/applications",
      "POST",
      {
        email,
        password,
        fullName: `Chủ thẻ kiểm thử ${at + 1}`,
        faculty: "Khoa kiểm thử",
        cohort: "K28",
        phone: "0900000000",
        identifierType: "mssv",
        identifier: `TESTCARD${at}`,
      },
      "",
      201,
    );
    const cookie = await login({ email, password });
    users.push({
      cookie,
      email,
      profile: await (
        await api("/api/applications/mine", "GET", undefined, cookie)
      ).json(),
    });
  }
  await api("/api/applications/mine", "GET", undefined, "", 401);
  const id = (
    await pool.query("SELECT id FROM public.alumni_accounts WHERE email=$1", [
      users[0].email,
    ])
  ).rows[0].id;
  await api(
    `/api/admin/applications/${id}/approve`,
    "POST",
    { verified: true },
    admin,
  );
  const own = await (
    await api("/api/applications/mine", "GET", undefined, users[0].cookie)
  ).json();
  const other = await (
    await api("/api/applications/mine", "GET", undefined, users[1].cookie)
  ).json();
  assert.ok(own.code);
  assert.equal(other.code, null);
  assert.notEqual(own.full_name, other.full_name);
  await api(route, "GET", undefined, users[0].cookie, 403);
  pass(
    "Card issuance stays in the existing approval flow and account data remains private",
  );

  const frontendPort = await freePort();
  const web = `http://127.0.0.1:${frontendPort}`;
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
    { env: { ...env, BACKEND_URL: origin }, stdio: ["ignore", "pipe", "pipe"] },
  );
  frontend.stdout.on("data", (bytes) => {
    serverOutput += bytes;
  });
  frontend.stderr.on("data", (bytes) => {
    serverOutput += bytes;
  });
  await wait(
    () =>
      fetch(`${web}/health`).then(
        (response) => response.ok,
        () => false,
      ),
    "Next.js",
  );
  browser = await chromium.launch({ headless: true, channel: "chrome" });
  const context = await browser.newContext();
  const page = await context.newPage();
  currentPage = page;
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const width of [1440, 941, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 960 });
    await page.goto(`${web}/alumni-card`, { waitUntil: "networkidle" });
    await page.locator(".hub-content").waitFor();
    assert.equal(await page.locator(".main-nav a").count(), 6);
    assert.equal(
      await page.locator(".main-nav a[href='/services']").count(),
      0,
    );
    assert.ok(
      await page
        .getByRole("heading", { name: "Thẻ của tôi", exact: true })
        .isVisible(),
    );
    assert.equal(await page.locator(".hub-card-actions").count(), 0);
    assert.equal(
      await page
        .locator("body")
        .evaluate((el) => el.scrollWidth <= window.innerWidth + 1),
      true,
      `Horizontal overflow ${width}`,
    );
    const broken = await page
      .locator("img")
      .evaluateAll((images) =>
        images
          .filter((img) => img.complete && !img.naturalWidth)
          .map((img) => img.src),
      );
    assert.deepEqual(broken, []);
    // Cuộn qua nội dung để ảnh lazy được tải trước khi chụp toàn trang.
    for (
      let y = 0;
      y < (await page.locator("body").evaluate((el) => el.scrollHeight));
      y += 800
    ) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await delay(40);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `${directory}/alumni-${width}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  const tracks = page.locator(
    ".hub-carousel:not(.hub-club-carousel) > .hub-carousel-track",
  );
  assert.equal(await tracks.count(), 2);
  await tracks.first().focus();
  await page.keyboard.press("End");
  assert.ok(await tracks.first().evaluate((el) => el.scrollLeft > 0));
  assert.equal(await tracks.nth(1).evaluate((el) => el.scrollLeft), 0);
  await page.keyboard.press("Home");
  await tracks.first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -120));
  const bounds = await tracks.first().boundingBox();
  await page.mouse.move(bounds.x + bounds.width * 0.7, bounds.y + 80);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.2, bounds.y + 80, {
    steps: 12,
  });
  await page.mouse.up();
  assert.ok(await tracks.first().evaluate((el) => el.scrollLeft > 0));
  assert.equal(new URL(page.url()).pathname, "/alumni-card");
  await page.goto(`${web}/alumni-card#faq`, { waitUntil: "networkidle" });
  const faq = page.locator(".hub-faq").first();
  await faq.locator("summary").click();
  assert.equal(await faq.getAttribute("open"), "");
  await page.locator(".hub-club-gallery .hub-gallery-open").first().click();
  await page.locator(".hub-lightbox[open]").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".hub-lightbox[open]").count(), 0);
  await page.locator(".hub-activity .hub-gallery-open").first().click();
  await page.locator(".hub-lightbox[open]").waitFor();
  await page.keyboard.press("ArrowRight");
  assert.ok(
    (
      await page
        .locator(".hub-lightbox[open] .hub-lightbox-toolbar")
        .textContent()
    ).includes("2 / 2"),
  );
  await page
    .locator(".hub-lightbox[open] .hub-lightbox-stage")
    .dispatchEvent("pointerdown", {
      pointerType: "touch",
      clientX: 100,
      clientY: 300,
    });
  await page
    .locator(".hub-lightbox[open] .hub-lightbox-stage")
    .dispatchEvent("pointerup", {
      pointerType: "touch",
      clientX: 260,
      clientY: 300,
    });
  assert.ok(
    (
      await page
        .locator(".hub-lightbox[open] .hub-lightbox-toolbar")
        .textContent()
    ).includes("1 / 2"),
  );
  await page.keyboard.press("Escape");
  await page.goto(`${web}/services#library`, { waitUntil: "networkidle" });
  await page.waitForURL("**/alumni-card#library");
  assert.deepEqual(errors, []);
  pass(
    "Desktop/tablet/mobile layouts, independent carousels, mouse drag, keyboard, FAQ, lightbox, legacy service anchors and console",
  );

  const cookieData = (cookie) => ({
    name: cookie.split("=")[0],
    value: cookie.split("=")[1],
    url: web,
  });
  await context.addCookies([cookieData(users[0].cookie)]);
  await page.goto(`${web}/alumni-card`, { waitUntil: "networkidle" });
  assert.equal(
    await page
      .locator('.hub-card-member .vlu-reference-card[data-tier="member"]')
      .count(),
    1,
  );
  assert.ok((await page.locator("#my-card").textContent()).includes(own.code));
  assert.equal(
    await page.locator("#my-card .vlu-card-identity strong").textContent(),
    own.full_name,
  );
  assert.equal(
    await page.locator("#my-card .vlu-card-identity span").textContent(),
    own.code,
  );
  await page.locator("#card-details summary").click();
  assert.equal(await page.locator("#card-details").getAttribute("open"), "");
  await page.locator("#card-details summary").click();
  await page.screenshot({
    path: `${directory}/approved-card.png`,
    fullPage: false,
  });
  const tierRoute = "/api/admin/card-tiers";
  await api(tierRoute, "GET", undefined, "", 401);
  await api(tierRoute, "GET", undefined, reviewer, 403);
  await api(tierRoute, "GET", undefined, users[0].cookie, 403);
  const engagement = await (
    await api(
      "/api/community/roles",
      "POST",
      {
        role: "engagement",
        reason: "Mentoring kiểm thử",
        evidence: "https://example.test/mentoring",
      },
      users[0].cookie,
      201,
    )
  ).json();
  const engagementPath = `/api/admin/community/roles/${engagement.id}`;
  await api(
    engagementPath,
    "PATCH",
    { action: "approve", revision: 1, note: "Chưa xác nhận" },
    admin,
    400,
  );
  await api(
    engagementPath,
    "PATCH",
    {
      action: "confirm",
      revision: 1,
      unit: "Alumni",
      note: "Đã đối chiếu mentoring",
    },
    reviewer,
    403,
  );
  await api(
    engagementPath,
    "PATCH",
    {
      action: "confirm",
      revision: 1,
      unit: "Alumni",
      note: "Đã đối chiếu mentoring",
    },
    admin,
  );
  await api(
    engagementPath,
    "PATCH",
    { action: "approve", revision: 1, note: "Dữ liệu cũ" },
    admin,
    409,
  );
  await api(
    engagementPath,
    "PATCH",
    { action: "approve", revision: 2, note: "Đủ điều kiện Gắn kết" },
    admin,
  );
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(
    await page
      .locator(
        '.hub-card-engagement .vlu-reference-card[data-tier="engagement"]',
      )
      .count(),
    1,
  );
  await context.clearCookies();
  await context.addCookies([cookieData(users[1].cookie)]);
  await page.goto(`${web}/alumni-card`, { waitUntil: "networkidle" });
  assert.equal(
    await page.locator("#my-card .hub-personal-card-art").count(),
    0,
  );
  assert.equal(await page.locator("#my-card .vlu-card-identity").count(), 0);
  assert.ok(
    (await page.locator("#my-card").textContent()).includes(
      "Đang chờ xét duyệt",
    ),
  );
  assert.ok(!(await page.locator("#my-card").textContent()).includes(own.code));
  pass(
    "Browser uses real profile data and active tiers in the new red card, and never renders a card for pending users",
  );

  await context.clearCookies();
  await context.addCookies([cookieData(admin)]);
  await page.goto(`${web}/admin/pages/alumni-card`, {
    waitUntil: "networkidle",
  });
  const titleInput = page.getByLabel("Tiêu đề banner", { exact: true });
  await page.screenshot({ path: `${directory}/cms.png`, fullPage: false });
  const leadersGroup = page.locator(".alumni-editor-group").filter({
    has: page.locator("summary", { hasText: "Nhân sự chủ chốt CLB" }),
  });
  await leadersGroup.locator(":scope > summary").click();
  await leadersGroup
    .getByRole("button", { name: "Đưa Nhân sự kiểm thử 1 xuống", exact: true })
    .click();
  await leadersGroup
    .locator("input[type='file']")
    .first()
    .setInputFiles("apps/frontend/public/assets/alumni-cards/official/4.png");
  await page
    .getByText(
      "Đã tải ảnh vào bản nháp. Lưu nội dung rồi Công bố để hiển thị.",
      { exact: true },
    )
    .waitFor();
  await titleInput.fill("Tiêu đề nháp kiểm thử");
  await page.getByRole("button", { name: "Lưu bản nháp", exact: true }).click();
  await page
    .getByText(
      "Đã lưu bản nháp. Nội dung công khai chỉ thay đổi sau khi Công bố.",
      { exact: true },
    )
    .waitFor();
  assert.equal(
    (await (await api("/api/pages/alumni-card")).json()).content.title,
    "Thẻ Alumni Văn Lang",
  );
  await page
    .getByRole("button", { name: "Xem trước bản nháp", exact: true })
    .click();
  assert.equal(await page.locator(".alumni-editor-preview[open]").count(), 1);
  await page
    .getByRole("button", { name: "Đóng xem trước", exact: true })
    .click();
  await page.getByRole("button", { name: "Công bố", exact: true }).click();
  await page
    .getByText("Đã công bố nội dung và ảnh lên trang Thẻ Alumni.", {
      exact: true,
    })
    .waitFor();
  assert.equal(
    (await (await api("/api/pages/alumni-card")).json()).content.title,
    "Tiêu đề nháp kiểm thử",
  );
  pass(
    "Admin browser saves a draft, previews it and publishes the same content through the real API",
  );
  const finalDraft = await (await api(route, "GET", undefined, admin)).json();
  const ordered = JSON.parse(finalDraft.content.alumniHub);
  assert.equal(ordered.sections.leaders[0].title, "Nhân sự kiểm thử 2");
  assert.equal(ordered.sections.leaders[0].images.length, 2);
  // Luồng hạng thẻ qua giao diện thật, proxy, API và PostgreSQL.
  await page.goto(`${web}/admin/card-tiers?status=approved`, {
    waitUntil: "networkidle",
  });
  let requestCard = page.locator(".tier-request").filter({ hasText: own.code });
  await requestCard.locator(":scope > summary").click();
  const renewal = requestCard
    .locator(".tier-review-actions > details")
    .filter({ has: page.locator("summary", { hasText: "Xác nhận duy trì" }) });
  await renewal.locator("summary").click();
  await renewal
    .getByRole("textbox")
    .fill("Rà soát: tiếp tục mentoring và kết nối cộng đồng");
  await renewal.getByRole("button").click();
  await page
    .getByText("Đã lưu quyết định và lịch sử hạng thẻ.", { exact: true })
    .waitFor();
  await page.waitForFunction(
    () =>
      document.querySelector('.tier-request input[name="revision"]')?.value ===
      "4",
  );
  const renewalResults = await Promise.all(
    [1, 2].map(() =>
      fetch(`${origin}${engagementPath}`, {
        method: "PATCH",
        headers: { cookie: admin, "content-type": "application/json" },
        body: JSON.stringify({
          action: "renew",
          revision: 4,
          note: "Rà soát đồng thời",
        }),
      }),
    ),
  );
  assert.deepEqual(
    renewalResults.map((result) => result.status).sort(),
    [200, 409],
  );
  await pool.query(
    "UPDATE public.alumni_role_requests SET review_due_at=now()-interval '1 day' WHERE id=$1",
    [engagement.id],
  );
  await page.goto(`${web}/admin/card-tiers?status=due`, {
    waitUntil: "networkidle",
  });
  assert.equal(await page.locator(".tier-request").count(), 1);
  await page.screenshot({
    path: `${directory}/admin-card-tiers.png`,
    fullPage: true,
  });
  assert.deepEqual(
    (
      await (
        await api("/api/applications/mine", "GET", undefined, users[0].cookie)
      ).json()
    ).roles,
    ["engagement"],
  );
  const nomineeId = (
    await pool.query("SELECT id FROM public.alumni_accounts WHERE email=$1", [
      users[1].email,
    ])
  ).rows[0].id;
  await api(
    `/api/admin/applications/${nomineeId}/approve`,
    "POST",
    { verified: true },
    admin,
  );
  await api(
    "/api/community/roles",
    "POST",
    {
      role: "ambassador",
      targetCode: own.code,
      reason: "Tự đề cử",
      evidence: "https://example.test/evidence",
    },
    users[0].cookie,
    400,
  );
  const ambassador = await (
    await api(
      "/api/community/roles",
      "POST",
      {
        role: "ambassador",
        targetCode: own.code,
        reason: "Đóng góp nổi bật kiểm thử",
        evidence: "https://example.test/evidence",
      },
      users[1].cookie,
      201,
    )
  ).json();
  await page.goto(`${web}/admin/card-tiers`, { waitUntil: "networkidle" });
  requestCard = page.locator(".tier-request").filter({ hasText: own.code });
  await requestCard.locator(":scope > summary").click();
  const confirmation = requestCard
    .locator(".tier-review-actions > details")
    .filter({ has: page.locator("summary", { hasText: "Xác nhận đóng góp" }) });
  await confirmation.locator("summary").click();
  await confirmation
    .getByLabel("Đơn vị Alumni xác nhận")
    .fill("Ban Alumni kiểm thử");
  await confirmation
    .getByRole("textbox")
    .last()
    .fill("Đã đối chiếu minh chứng đóng góp nổi bật");
  await confirmation.getByRole("button").click();
  await page.waitForFunction(() => !document.querySelector(".tier-request"));
  const ambassadorPath = `/api/admin/community/roles/${ambassador.id}`;
  await api(
    ambassadorPath,
    "PATCH",
    { action: "approve", revision: 2, note: "Thiếu căn cứ Trường" },
    admin,
    400,
  );
  await page.goto(`${web}/admin/card-tiers?status=confirmed`, {
    waitUntil: "networkidle",
  });
  requestCard = page.locator(".tier-request").filter({ hasText: own.code });
  await requestCard.locator(":scope > summary").click();
  const approval = requestCard
    .locator(".tier-review-actions > details")
    .filter({ has: page.locator("summary", { hasText: "Duyệt hạng" }) });
  await approval.locator("summary").click();
  await approval
    .getByLabel("Căn cứ chấp thuận của Trường")
    .fill("Biên bản kiểm thử 01");
  await approval.getByRole("textbox").last().fill("Trường chấp thuận đề cử");
  await approval.getByRole("button").click();
  await page.waitForFunction(() => !document.querySelector(".tier-request"));
  await page.goto(
    `${web}/admin/card-tiers?q=${encodeURIComponent(own.code)}&tier=ambassador`,
    { waitUntil: "networkidle" },
  );
  assert.equal(await page.locator(".tier-table tbody tr").count(), 1);
  assert.ok(
    (await page.locator(".tier-table tbody").textContent()).includes(
      "VLU Ambassador",
    ),
  );
  await context.addCookies([cookieData(users[0].cookie)]);
  await page.goto(`${web}/alumni-card`, { waitUntil: "networkidle" });
  assert.equal(
    await page
      .locator('#my-card .vlu-reference-card[data-tier="ambassador"]')
      .count(),
    1,
  );
  assert.equal(
    await page.locator("#my-card .vlu-card-identity span").textContent(),
    own.code,
  );
  await page.goto(`${web}/admin/card-tiers?status=approved`, {
    waitUntil: "networkidle",
  });
  requestCard = page.locator(".tier-request").filter({ hasText: own.code });
  await requestCard.locator(":scope > summary").click();
  const ending = requestCard
    .locator(".tier-review-actions > details")
    .filter({ has: page.locator("summary", { hasText: "Kết thúc hạng" }) });
  await ending.locator("summary").click();
  await ending.getByRole("textbox").fill("Kết thúc nhiệm kỳ Đại sứ kiểm thử");
  await ending.getByRole("button").click();
  await page.waitForFunction(() => !document.querySelector(".tier-request"));
  await page.goto(`${web}/alumni-card`, { waitUntil: "networkidle" });
  assert.equal(
    await page
      .locator('#my-card .vlu-reference-card[data-tier="engagement"]')
      .count(),
    1,
  );
  await api(
    engagementPath,
    "PATCH",
    { action: "end", revision: 5, note: "Kết thúc đóng góp kiểm thử" },
    admin,
  );
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(
    await page
      .locator('#my-card .vlu-reference-card[data-tier="member"]')
      .count(),
    1,
  );
  assert.equal(
    await page.locator("#my-card .vlu-card-identity span").textContent(),
    own.code,
  );
  await api(
    engagementPath,
    "PATCH",
    { action: "renew", revision: 6, note: "Không được khôi phục" },
    admin,
    409,
  );
  const allRoles = await (
    await api("/api/admin/community/roles", "GET", undefined, admin)
  ).json();
  assert.deepEqual(
    allRoles
      .find((item) => item.id === ambassador.id)
      .history.map((entry) => entry.action),
    ["end", "approve", "confirm"],
  );
  assert.equal(
    allRoles.find((item) => item.id === engagement.id).history.length,
    5,
  );
  const rejected = await (
    await api(
      "/api/community/roles",
      "POST",
      {
        role: "engagement",
        reason: "Đề nghị mới",
        evidence: "https://example.test/new",
      },
      users[0].cookie,
      201,
    )
  ).json();
  await api(
    `/api/admin/community/roles/${rejected.id}`,
    "PATCH",
    { action: "reject", revision: 1, note: "Minh chứng chưa đủ" },
    admin,
  );
  await api(
    `/api/admin/community/roles/${rejected.id}`,
    "PATCH",
    { action: "approve", revision: 2, note: "Không được duyệt lại" },
    admin,
    409,
  );
  await page.goto(`${web}/admin/community?tab=roles`, {
    waitUntil: "networkidle",
  });
  assert.ok(page.url().includes("/admin/card-tiers"));
  pass(
    "Card tier Admin: confirmation, university reference, approval, renewal, overdue reminders, audit history, concurrent decisions, authorization, search and highest active tier fallback with unchanged Alumni code",
  );
  assert.deepEqual(errors, []);
  // Chụp nội dung mặc định trên database tạm sau khi bỏ riêng các fixture.
  const cleanContent = {
    ...finalDraft.content,
    title: "Thẻ Alumni Văn Lang",
    description:
      "Tấm thẻ kết nối bền vững giữa cựu sinh viên và Trường Đại học Văn Lang, mở ra hệ sinh thái ưu đãi, dịch vụ và cơ hội đồng hành lâu dài.",
    alumniHub: JSON.stringify(defaultHubContent),
  };
  const clean = await (
    await api(
      route,
      "PATCH",
      { revision: finalDraft.revision, content: cleanContent },
      admin,
    )
  ).json();
  await api(`${route}/publish`, "POST", { revision: clean.revision }, admin);
  await pool.query("DELETE FROM public.alumni_service_content");
  await context.clearCookies();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 960 });
    await page.goto(`${web}/alumni-card`, { waitUntil: "networkidle" });
    await page.screenshot({
      path: `${directory}/final-${width}.png`,
      fullPage: true,
    });
  }
  await writeFile(
    `${directory}/results.json`,
    JSON.stringify({ checks, consoleErrors: errors }, null, 2),
  );
} catch (error) {
  if (currentPage && !currentPage.isClosed()) {
    await currentPage
      .screenshot({ path: `${directory}/failure.png`, fullPage: true })
      .catch(() => {});
    await writeFile(
      `${directory}/failure.html`,
      await currentPage.content(),
    ).catch(() => {});
  }
  throw error;
} finally {
  await writeFile(`${directory}/server.log`, serverOutput).catch(() => {});
  await browser?.close();
  if (frontend && frontend.exitCode === null) {
    if (process.platform === "win32")
      await exec("taskkill", ["/PID", String(frontend.pid), "/T", "/F"]).catch(
        () => {},
      );
    else frontend.kill("SIGTERM");
  }
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await pool?.end();
  if (started) await exec("docker", ["rm", "-f", name]);
}
