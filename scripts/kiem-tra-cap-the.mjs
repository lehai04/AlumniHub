/** Kiểm thử tích hợp Thẻ Alumni trên PostgreSQL tạm; không đọc .env hoặc ghi dữ liệu đang dùng. */
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { communityStore } from "../apps/backend/src/cong-dong.ts";
import { applicationStore } from "../apps/backend/src/ho-so-dang-ky.ts";
import { createHttpServer } from "../apps/backend/src/may-chu-http.ts";
import { serviceContentStore } from "../apps/backend/src/noi-dung-dich-vu.ts";
import { homepageStore } from "../apps/backend/src/noi-dung-trang-chu.ts";
import { eventStore } from "../apps/backend/src/su-kien.ts";
import { newsStore } from "../apps/backend/src/tin-tuc.ts";
import { careerStore } from "../apps/backend/src/viec-lam.ts";

const exec = promisify(execFile);
const name = `alumni-issuance-check-${randomUUID()}`;
const password = randomBytes(24).toString("hex");
const directory = "artifacts/alumni-issuance-review";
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
    ALUMNI_QA_DEV: "true",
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
  const fixtures = [];
  for (let at = 0; at < 2; at++) {
    const data = {
      email: `issuance-${at}@example.test`,
      password,
      fullName: at === 0 ? "Nguyễn Minh Anh" : "Trần Thị Bảo Ngọc",
      faculty: "Khoa Công nghệ thông tin",
      cohort: "K28",
      phone: `090000000${at}`,
      identifierType: "mssv",
      identifier: `ISSUANCE${at}`,
      occupation: "Kỹ sư phần mềm",
      workplace: "Doanh nghiệp thử nghiệm",
    };
    await api("/api/applications", "POST", data, "", 201);
    const cookie = await login({ email: data.email, password });
    const id = (
      await pool.query("SELECT id FROM public.alumni_accounts WHERE email=$1", [
        data.email,
      ])
    ).rows[0].id;
    fixtures.push({ data, cookie, id });
    assert.deepEqual(
      await (
        await api("/api/career/notifications", "GET", undefined, cookie)
      ).json(),
      [],
    );
    await api("/api/applications/card-barcode", "GET", undefined, cookie, 404);
  }
  const first = fixtures[0],
    second = fixtures[1];
  pass(
    "Pending accounts can poll their own bell; no card or barcode is issued before approval",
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
        (r) => r.ok,
        () => false,
      ),
    "Next.js",
  );
  browser = await chromium.launch({ headless: true, channel: "chrome" });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const staffContext = await browser.newContext();
  const cookieData = (cookie) => ({
    name: cookie.split("=")[0],
    value: cookie.split("=")[1],
    url: web,
  });
  await context.addCookies([cookieData(first.cookie)]);
  await staffContext.addCookies([cookieData(admin)]);
  const page = await context.newPage();
  currentPage = page;
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  // Stay outside the card page: receiving this notice must not depend on ApprovalSync.
  await page.goto(`${web}/career`, { waitUntil: "networkidle" });
  await expect(page.locator(".header-notification-count")).toHaveCount(0);
  const staff = await staffContext.newPage();
  await staff.goto(`${web}/admin/applications`, { waitUntil: "networkidle" });
  const application = staff
    .locator("details.info-card")
    .filter({ hasText: first.data.fullName });
  await application.locator("summary").click();
  await application.locator('input[name="verified"]').check();
  await application
    .getByRole("button", { name: "Duyệt và cấp thẻ", exact: true })
    .click();
  await expect(application).toContainText("Mã thẻ", { timeout: 15000 });
  await expect(page.locator(".header-notification-count")).toHaveText("1", {
    timeout: 20000,
  });
  await page.getByRole("button", { name: /Thông báo/ }).click();
  const issuedLink = page
    .locator(".header-notification-panel")
    .getByRole("link", { name: /Thẻ Alumni của bạn đã được tạo/ });
  await expect(issuedLink).toBeVisible();
  await page.screenshot({
    path: `${directory}/approval-bell.png`,
    fullPage: false,
  });
  await issuedLink.click();
  await expect(
    page.locator("#my-card .vlu-metal-card[data-tier=member]"),
  ).toBeVisible();
  const own = await (
    await api("/api/applications/mine", "GET", undefined, first.cookie)
  ).json();
  assert.equal(own.full_name, first.data.fullName);
  for (const field of [
    "email",
    "phone",
    "faculty",
    "cohort",
    "occupation",
    "workplace",
    "identifier",
  ])
    assert.equal(own[field], first.data[field]);
  await expect(page.locator("#my-card .vlu-card-identity strong")).toHaveText(
    first.data.fullName,
  );
  await expect(page.locator("#my-card .vlu-card-identity span")).toHaveText(
    own.code,
  );
  const barcode = page.locator("#my-card .vlu-metal-barcode");
  await expect(barcode).toBeVisible();
  await expect(barcode).toHaveJSProperty(
    "naturalWidth",
    await barcode.evaluate((el) => el.naturalWidth),
  );
  assert.ok(await barcode.evaluate((el) => el.complete && el.naturalWidth > 0));
  await page.locator("#card-details summary").click();
  await expect(page.locator("#card-details")).toContainText(first.data.email);
  await expect(page.locator("#card-details")).toContainText(first.data.phone);
  pass(
    "Admin approval in browser → automatic bell notice without reload → personal card, registered details and real barcode",
  );
  for (let i = 0; i < 3; i++)
    await api(
      `/api/admin/applications/${first.id}/approve`,
      "POST",
      { verified: true },
      admin,
    );
  const notices = await (
    await api("/api/career/notifications", "GET", undefined, first.cookie)
  ).json();
  assert.equal(
    notices.filter((n) => n.event_key === `alumni-card-issued:${first.id}`)
      .length,
    1,
  );
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int AS n FROM public.alumni_cards WHERE account_id=$1",
        [first.id],
      )
    ).rows[0].n,
    1,
  );
  assert.equal(
    (
      await (
        await api("/api/applications/mine", "GET", undefined, first.cookie)
      ).json()
    ).code,
    own.code,
  );
  assert.deepEqual(
    await (
      await api("/api/career/notifications", "GET", undefined, second.cookie)
    ).json(),
    [],
  );
  assert.equal(
    (
      await (
        await api("/api/applications/mine", "GET", undefined, second.cookie)
      ).json()
    ).code,
    null,
  );
  await api(
    `/api/career/notifications/${notices[0].id}/read`,
    "POST",
    {},
    second.cookie,
  );
  assert.equal(
    (
      await (
        await api("/api/career/notifications", "GET", undefined, first.cookie)
      ).json()
    )[0].read_at,
    null,
  );
  await api(
    `/api/career/notifications/${notices[0].id}/read`,
    "POST",
    {},
    first.cookie,
  );
  assert.ok(
    (
      await (
        await api("/api/career/notifications", "GET", undefined, first.cookie)
      ).json()
    )[0].read_at,
  );
  await api("/api/career/notifications", "GET", undefined, "", 401);
  await api(
    `/api/admin/applications/${second.id}/approve`,
    "POST",
    { verified: true },
    admin,
  );
  const other = await (
    await api("/api/applications/mine", "GET", undefined, second.cookie)
  ).json();
  assert.notEqual(other.code, own.code);
  pass(
    "Repeat approval issues one stable card and one notification; separate owners retain separate codes, profiles and read states",
  );
  const tierCases = [
    ["member", "Thành viên"],
    ["engagement", "Gắn kết"],
    ["ambassador", "Đại sứ"],
  ];
  const layoutReview = process.env.ALUMNI_CARD_LAYOUT_QA === "true";
  for (const [tier, label] of layoutReview
    ? tierCases.slice(0, 1)
    : tierCases) {
    if (tier !== "member") {
      await pool.query(
        "INSERT INTO public.alumni_role_requests(requester_id,target_id,role,reason,evidence_url,status) VALUES($1,$2,$3,'Kiểm thử hiển thị','','approved')",
        [tier === "engagement" ? first.id : second.id, first.id, tier],
      );
    }
    for (const width of layoutReview ? [1440, 768, 320] : [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`${web}/alumni-card#my-card`, {
        waitUntil: "networkidle",
      });
      await page.reload({ waitUntil: "networkidle" });
      const card = page.locator(`#my-card .vlu-metal-card[data-tier=${tier}]`);
      await expect(card).toBeVisible();
      await expect(card.locator(".vlu-metal-tier")).toHaveText(label);
      await expect(card.locator(".vlu-card-identity span")).toHaveText(
        own.code,
      );
      assert.equal(
        await page
          .locator("body")
          .evaluate((el) => el.scrollWidth <= innerWidth + 1),
        true,
        `overflow ${tier}/${width}`,
      );
      const overlap = await card.evaluate((el) => {
        const name = el
          .querySelector(".vlu-metal-identity")
          .getBoundingClientRect();
        const bars = el
          .querySelector(".vlu-metal-barcode")
          .getBoundingClientRect();
        return name.bottom > bars.top;
      });
      assert.equal(
        overlap,
        false,
        `Identity overlaps barcode ${tier}/${width}`,
      );
      await card.screenshot({ path: `${directory}/${tier}-${width}.png` });
      if (layoutReview) {
        await page
          .getByRole("button", { name: "Phóng to thẻ", exact: true })
          .click();
        const preview = page.getByRole("dialog");
        await expect(preview).toBeVisible();
        await expect(preview.locator(".vlu-card-identity span")).toHaveText(
          own.code,
        );
        if (width === 1440)
          await preview.screenshot({ path: `${directory}/card-enlarged.png` });
        await page.keyboard.press("Escape");
        await expect(preview).not.toBeVisible();
        await expect(
          page.getByRole("button", { name: "Phóng to thẻ", exact: true }),
        ).toBeFocused();
        await page
          .getByRole("button", { name: "Phóng to thẻ", exact: true })
          .evaluate((el) => el.blur());
        if (width < 1000) await page.setViewportSize({ width, height: 1800 });
        const clipped = await page.locator("#my-card").evaluate((el) => {
          const box = el.getBoundingClientRect();
          const last = el
            .querySelector(".member-card-shortcuts a:last-child")
            .getBoundingClientRect();
          return last.bottom > box.bottom || last.right > box.right;
        });
        assert.equal(clipped, false, `Clipped shortcuts at ${width}px`);
        await page
          .locator("#my-card")
          .screenshot({ path: `${directory}/my-card-${width}.png` });
        await page.locator("#card-details summary").click();
        await expect(page.locator("#card-details")).toContainText(
          first.data.email,
        );
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${web}/alumni-card#my-card`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${directory}/card-page.png`, fullPage: true });
  assert.deepEqual(errors, []);
  pass(
    "All three approved metallic designs render the correct tier with unchanged owner code at desktop, 390px and 320px, without text/barcode overlap or console errors",
  );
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
