/** Kiểm tra responsive bằng dữ liệu giả lập; chỉ mở máy chủ loopback, không đọc .env hoặc database. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { previewProfile } from "../apps/frontend/lib/ho-so-nghe-nghiep.ts";

const output = "artifacts/responsive";
await mkdir(output, { recursive: true });
const stamp = new Date().toISOString();
const future = new Date(Date.now() + 86400000 * 10).toISOString();
const name = "Nguyễn Hoàng Minh Anh";
const member = { id: "00000000-0000-4000-8000-000000000001", role: "alumni" };
const profile = {
  ...previewProfile,
  profile: {
    ...previewProfile.profile,
    fullName: name,
    email: "alumni.responsive@example.test",
    linkedin: "https://www.linkedin.com/in/alumni-responsive-long-profile-name",
    location: "Phường Bình Thạnh, Thành phố Hồ Chí Minh",
    faculty: "Mạng máy tính và truyền thông dữ liệu",
  },
};
const application = {
  id: member.id,
  full_name: name,
  email: profile.profile.email,
  phone: "0901234567",
  faculty: "Mạng máy tính và truyền thông dữ liệu",
  cohort: "K24",
  identifier_type: "mssv",
  identifier: "207IT01234",
  occupation: "Chuyên viên phát triển sản phẩm",
  workplace: "Công ty công nghệ và truyền thông Văn Lang",
  created_at: stamp,
  code: "ALN 071226 000001",
  issued_at: stamp,
  revoked_at: null,
  roles: [],
};
const news = Array.from({ length: 7 }, (_, i) => ({
  slug: `responsive-news-${i}`,
  title: `Kết nối cộng đồng cựu sinh viên và phát triển nghề nghiệp bền vững ${i + 1}`,
  summary: "Dữ liệu giả lập để kiểm tra bố cục với nội dung tiếng Việt dài.",
  cover: "community",
  description:
    "Dữ liệu giả lập để kiểm tra bố cục với nội dung tiếng Việt dài.",
  body: "Nội dung minh họa để kiểm tra giao diện.",
  content: "Nội dung minh họa",
  tags: ["Câu chuyện Alumni"],
  created_at: stamp,
  published_at: stamp,
  withdrawn_at: null,
  uploaded_cover: false,
  author_name: "Ban liên lạc Alumni",
  content_revision: 1,
}));
const events = Array.from({ length: 4 }, (_, i) => ({
  ...news[i],
  slug: `responsive-event-${i}`,
  title:
    "Hội nghị kết nối doanh nghiệp và cựu sinh viên Trường Đại học Văn Lang",
  location: "Hội trường Trịnh Công Sơn, Cơ sở chính Đại học Văn Lang",
  starts_at: future,
  capacity: 100,
  guest_limit: 2,
  registered_people: 20,
  registration_closed_at: null,
}));
const campaign = {
  id: "00000000-0000-4000-8000-000000000010",
  unit_name: "Trung tâm Phát triển Cựu sinh viên và Doanh nghiệp",
  status: "published",
  revision: 1,
  received_total: "25000000",
  received_count: 15,
  documents: [],
  content: {
    title: "Đồng hành cùng sinh viên Văn Lang trên hành trình phát triển",
    summary: "Học bổng kết nối và phát triển cộng đồng",
    description: "Nội dung chương trình minh họa.",
    category: "scholarship",
    deadline: future.slice(0, 10),
    target: 100000000,
    bankName: "Ngân hàng thương mại",
    bankAccount: "1234567890",
    bankHolder: "TRUONG DAI HOC VAN LANG",
    contactName: name,
    contactEmail: "responsive@example.test",
    contactPhone: "0901234567",
  },
};
const unhandled = new Set();
const fixture = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname;
  const signed = req.headers.cookie?.includes("alumni_session=responsive");
  const staff = req.headers.cookie?.includes("alumni_staff_session=responsive");
  let data;
  if (path === "/api/session")
    data = {
      account: signed ? member : null,
      localLogin: false,
      passwordResetEnabled: true,
      registrationEnabled: true,
    };
  else if (path === "/api/admin/session")
    data = {
      account: staff ? { id: "responsive-admin", role: "admin" } : null,
      loginEnabled: true,
      passwordResetEnabled: true,
    };
  else if (path === "/api/unit/session")
    data = { account: null, unit: null, loginEnabled: false };
  else if (path === "/api/applications/mine") data = application;
  else if (
    path.endsWith("/homepage") ||
    path.startsWith("/api/pages/") ||
    path.startsWith("/api/admin/pages/")
  )
    data = { content: {}, hero: false, images: {}, revision: 1 };
  else if (path === "/api/news" || path === "/api/admin/news") data = news;
  else if (path === "/api/events" || path === "/api/admin/events")
    data = events;
  else if (path.startsWith("/api/news/"))
    data = news.find((n) => path.endsWith(n.slug)) ?? news[0];
  else if (path.startsWith("/api/events/"))
    data = events.find((n) => path.endsWith(n.slug)) ?? events[0];
  else if (path.endsWith("/services")) data = [];
  else if (path === "/api/admin/applications")
    data = { applications: [application] };
  else if (path === "/api/admin/card-tiers")
    data = { items: [application], total: 1, page: 1 };
  else if (path === "/api/admin/career")
    data = { jobs: [], reports: [], audit: [], statistics: {}, catalogs: [] };
  else if (path === "/api/career/profile") data = profile;
  else if (path === "/api/career-public/search")
    data = { jobs: [], total: 0, page: 1, pageSize: 50 };
  else if (path.endsWith("/catalogs")) data = [];
  else if (path.includes("/notifications"))
    data = { items: [], unread: 0, unreadCount: 0, total: 0, hasMore: false };
  else if (path === "/api/giving/mine")
    data = { registrations: [], totalPoints: 150, points: [] };
  else if (path === "/api/giving" || path === "/api/admin/giving")
    data = [campaign];
  else if (path === "/api/admin/giving/units") data = [];
  else if (path === "/api/giving/00000000-0000-4000-8000-000000000010")
    data = campaign;
  else if (path === "/api/community/feed") data = { items: [], hasMore: false };
  else if (path.startsWith("/api/community/profiles/"))
    data = { person: application, profile: {}, posts: [] };
  else if (
    path.startsWith("/api/locations/") ||
    path === "/api/career-public/top-industries"
  )
    data = [];
  else if (path === "/health") data = { status: "ok" };
  else if (path === "/api/applications/card-barcode") {
    res.writeHead(200, { "content-type": "image/svg+xml" });
    res.end(
      '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="40"><path d="M8 0v40m8-40v40m12-40v40m16-40v40m8-40v40m8-40v40m16-40v40m12-40v40m20-40v40m8-40v40m16-40v40m12-40v40m8-40v40m20-40v40m12-40v40m8-40v40" stroke="black" stroke-width="4"/></svg>',
    );
    return;
  } else if (
    path.startsWith("/api/career/") ||
    path.startsWith("/api/community/") ||
    path.startsWith("/api/admin/community/")
  )
    data = [];
  else {
    unhandled.add(path);
    data = [];
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(data));
});
fixture.listen(0, "127.0.0.1");
await once(fixture, "listening");
const base = `http://127.0.0.1:${fixture.address().port}`;
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const frontend = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "apps/frontend",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  {
    windowsHide: true,
    env: {
      ...process.env,
      BACKEND_URL: base,
      APP_ENV: "dev",
      ALUMNI_QA_DEV: "true",
      API_EXTERNAL_PROXY: "false",
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
let logs = "";
frontend.stdout.on("data", (c) => {
  logs += c;
});
frontend.stderr.on("data", (c) => {
  logs += c;
});
let browser;
const results = [];
try {
  for (let attempt = 0; ; attempt++) {
    try {
      await fetch(`${origin}/health`);
      break;
    } catch {
      if (attempt > 80) throw new Error(logs.slice(-2500));
      await delay(300);
    }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const guest = await browser.newContext({ reducedMotion: "reduce" });
  const alumni = await browser.newContext({ reducedMotion: "reduce" });
  const admin = await browser.newContext({ reducedMotion: "reduce" });
  await alumni.addCookies([
    { name: "alumni_session", value: "responsive", url: origin },
  ]);
  await admin.addCookies([
    { name: "alumni_staff_session", value: "responsive", url: origin },
  ]);
  const cases = [
    ...[
      "/",
      "/news",
      "/news?view=all",
      "/news/responsive-news-0",
      "/events",
      "/events?view=calendar",
      "/events/responsive-event-0",
      "/alumni-card",
      "/career",
      "/career?tab=profile&preview=1",
      "/career?tab=saved&preview=1",
      "/career?tab=history&preview=1",
      "/career?tab=recruit&preview=1",
      "/account",
      "/account?view=register",
      "/account/reset",
      "/giving",
      "/giving/00000000-0000-4000-8000-000000000010",
      "/admin/login",
    ].map((route) => [guest, route, "guest"]),
    ...[
      "/career?tab=profile",
      "/community",
      "/community?tab=people",
      "/community?tab=connections",
      "/community?tab=roles",
      "/giving/mine",
      "/alumni-card",
    ].map((route) => [alumni, route, "alumni"]),
    ...[
      "/admin",
      "/admin/applications",
      "/admin/news",
      "/admin/news/new",
      "/admin/events",
      "/admin/events/new",
      "/admin/services",
      "/admin/services/new",
      "/admin/career",
      "/admin/card-tiers",
      "/admin/homepage",
      "/admin/pages/alumni-card",
      "/admin/giving",
    ].map((route) => [admin, route, "admin"]),
  ];
  const widths = process.env.RESPONSIVE_WIDTHS?.split(",").map(Number) ?? [
    320, 390, 768, 1024, 1440,
  ];
  for (const [context, route, role] of cases) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      if (width === widths[0]) {
        const response = await page.goto(origin + route, {
          waitUntil: "networkidle",
          timeout: 60000,
        });
        assert.equal(response.status(), 200, `${role} ${route}: HTTP`);
      }
      await page.evaluate(() => document.fonts.ready);
      if (route === "/account?view=register") {
        const registration = page.locator(
          '.auth-register input[name="fullName"]',
        );
        if (await registration.isVisible()) {
          await registration.fill(name);
          await page
            .locator('.auth-register input[name="identifier"]')
            .fill("207IT01234");
          await page
            .locator('.auth-register input[name="phone"]')
            .fill("0901234567");
          await page.getByRole("button", { name: "Tiếp theo →" }).click();
          await page
            .locator('select[name="faculty"]')
            .selectOption("Mạng máy tính và truyền thông dữ liệu");
        }
      }
      const geometry = await page.evaluate(() => ({
        viewport: innerWidth,
        scroll: document.documentElement.scrollWidth,
        heading: document.querySelector("h1")?.textContent,
        outside: [...document.querySelectorAll("main *")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const css = getComputedStyle(el);
            return (
              r.width > 0 &&
              (r.right > innerWidth + 2 || r.left < -2) &&
              css.position !== "absolute" &&
              css.position !== "fixed" &&
              !el.closest("[hidden], [inert], dialog:not([open])")
            );
          })
          .slice(0, 14)
          .map((el) => ({
            tag: el.tagName,
            class: el.className,
            text: el.textContent?.trim().slice(0, 65),
            width: Math.round(el.getBoundingClientRect().width),
          })),
      }));
      const row = { role, route, width, ...geometry, errors: [...errors] };
      results.push(row);
      // Kiểm tra thao tác bên cạnh hình học để không chỉ che phần tràn màn hình.
      if (role === "admin") {
        const toggle = page.getByRole("button", {
          name: "Menu quản trị",
          exact: false,
        });
        const nav = page.getByRole("navigation", {
          name: "Điều hướng quản trị",
        });
        if (width <= 1024) {
          assert.equal(await toggle.isVisible(), true);
          assert.equal(await nav.isVisible(), false);
          await toggle.click();
          assert.equal(await nav.isVisible(), true);
          const active = nav.locator('[aria-current="page"]');
          if (await active.count()) {
            const box = await active.first().boundingBox();
            assert.ok(
              box.x >= 0 && box.x + box.width <= width + 1,
              "Menu hiện trang đang mở",
            );
          }
          await nav.getByRole("link").first().focus();
          await page.keyboard.press("Escape");
          assert.equal(await nav.isVisible(), false);
          assert.equal(
            await toggle.evaluate((el) => el === document.activeElement),
            true,
          );
        } else assert.equal(await nav.isVisible(), true);
        if (width <= 640) {
          for (const table of await page
            .locator(".cms-data-table, .news-list-table")
            .all()) {
            assert.equal(
              await table.evaluate(
                (el) => el.scrollWidth <= el.clientWidth + 1,
              ),
              true,
              "Bảng co thành thẻ",
            );
            const cells = table.locator("tbody td");
            for (const cell of await cells.all())
              assert.ok(
                await cell.getAttribute("data-label"),
                "Ô dữ liệu giữ nhãn cột",
              );
          }
        }
      }
      if (route === "/career?tab=profile") {
        const sections = await page
          .locator(".profile-aside > section h3")
          .allTextContents();
        assert.ok(sections[0].includes("Điểm của tôi"));
        const completion = page.locator(".profile-completion");
        assert.equal(
          await completion.evaluate(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
          true,
        );
        await page
          .getByRole("button", { name: "Chỉnh sửa hồ sơ", exact: true })
          .click();
        const dialog = page.getByRole("dialog");
        await dialog.waitFor({ state: "visible" });
        assert.equal(
          await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          true,
          "Form hồ sơ không tràn ngang",
        );
        await page.keyboard.press("Escape");
        assert.equal(await dialog.isVisible(), false);
      }
      if (route === "/" && width <= 960) {
        const toggle = page.getByRole("button", {
          name: "Mở menu",
          exact: true,
        });
        await toggle.click();
        const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
        assert.equal(await nav.isVisible(), true);
        await nav.getByRole("link").first().focus();
        await page.keyboard.press("Escape");
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      }
      if (width === 320 || width === 768 || width === 1440)
        await page.screenshot({
          path: `${output}/${role}-${route.replace(/[^a-z0-9]/gi, "-")}-${width}.png`,
          fullPage: false,
        });
      console.log(
        JSON.stringify({
          role,
          route,
          width,
          scroll: geometry.scroll,
          errors: errors.length,
          outside: geometry.outside.slice(0, 3),
        }),
      );
    }
    await page.close();
  }
} finally {
  await browser?.close();
  frontend.kill();
  fixture.close();
  await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2));
  await writeFile(`${output}/server.log`, logs);
  console.log("Unhandled fixtures:", [...unhandled]);
}
if (results.some((r) => r.scroll > r.width + 1 || r.errors.length))
  process.exitCode = 1;
assert.equal(
  unhandled.size,
  0,
  `Thiếu dữ liệu kiểm tra: ${[...unhandled].join(", ")}`,
);
