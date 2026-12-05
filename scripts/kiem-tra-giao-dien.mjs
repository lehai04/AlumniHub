/**
 * VAI TRÒ: Chụp và kiểm tra giao diện trên các kích thước màn hình.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

// Read-only visual review: never submits application or administration forms.
const origin = process.env.UI_REVIEW_URL || "http://127.0.0.1:8080";
const destination = new URL(origin);
if (!["127.0.0.1", "localhost", "[::1]"].includes(destination.hostname)) {
  throw new Error("UI review only runs against localhost");
}
const stage = process.argv[2] || "after";
const directory = `artifacts/ui-review/${stage}`;
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const results = [];
const routes = [
  "/",
  "/news",
  "/events",
  "/services",
  "/community",
  "/career",
  "/career/search",
  "/career/companies",
  "/account",
  "/account?view=register",
  "/account/reset",
  "/alumni-card",
  "/admin/login",
  "/admin",
  "/missing-ui-review-page",
];
if (stage !== "before") {
  routes.push(
    ...["profile", "saved", "history", "alerts", "recruit", "cvs"].map(
      (tab) => `/career?tab=${tab}&preview=1`,
    ),
  );
  for (const kind of ["news", "events"]) {
    const response = await fetch(`${origin}/api/${kind}`);
    if (response.ok) {
      const items = await response.json();
      if (items[0]?.slug) routes.push(`/${kind}/${items[0].slug}`);
    }
  }
}
try {
  for (const width of stage === "before" ? [1440] : [1440, 768, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 960 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const route of routes) {
      errors.length = 0;
      try {
        const response = await page.goto(`${origin}${route}`, {
          waitUntil: "networkidle",
          timeout: 45000,
        });
        const name =
          route === "/" ? "home" : route.replace(/[^a-z0-9]+/gi, "-");
        // Trigger lazy images before judging whether any asset failed to load.
        await page.locator("img[loading='lazy']").evaluateAll((images) =>
          images.forEach((image) => {
            image.loading = "eager";
          }),
        );
        await page.evaluate(() =>
          Promise.all(
            [...document.images].map((image) => image.decode().catch(() => {})),
          ),
        );
        await page.screenshot({
          path: `${directory}/${width}-${name}.png`,
          fullPage: true,
        });
        const layout = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          heading: document.querySelector("h1")?.textContent,
          brokenImages: [...document.images]
            .filter((image) => !image.complete || image.naturalWidth === 0)
            .map((image) => image.getAttribute("src")),
        }));
        if (width < 960 && route === "/") {
          const toggle = page.getByRole("button", {
            name: "Menu",
            exact: true,
          });
          await toggle.click();
          await page
            .getByRole("navigation", { name: "Điều hướng chính" })
            .getByRole("link")
            .first()
            .focus();
          await page.keyboard.press("Escape");
          if ((await toggle.getAttribute("aria-expanded")) !== "false")
            throw new Error("Mobile menu did not close with Escape");
        }
        if (route === "/account") {
          const password = page.locator(".auth-login input[name='password']");
          if (await password.count()) {
            await password.fill("ui-review-unsent");
            const visibility = page.locator(".auth-login .password-toggle");
            await visibility.click();
            if ((await password.getAttribute("type")) !== "text")
              throw new Error("Password visibility toggle failed");
            await visibility.click();
            await password.fill("");
          }
        }
        results.push({
          width,
          route,
          status: response?.status(),
          finalUrl: page.url(),
          ...layout,
          errors: [...errors],
        });
        console.log(
          `${width} ${route}: ${response?.status()}${layout.overflow ? " OVERFLOW" : ""}`,
        );
      } catch (error) {
        results.push({ width, route, error: error.message });
      }
    }
    if (stage !== "before" && process.env.LOCAL_ADMIN_PASSWORD) {
      const response = await page
        .context()
        .request.post(`${origin}/api/admin/session`, {
          data: {
            username: "admin",
            password: process.env.LOCAL_ADMIN_PASSWORD,
          },
        });
      if (!response.ok())
        throw new Error(`Local admin sign-in returned ${response.status()}`);
      for (const route of [
        "/admin",
        "/admin/homepage",
        "/admin/news",
        "/admin/events",
        "/admin/services",
        "/admin/applications",
        "/admin/community",
        "/admin/career",
        "/admin/pages/community",
      ]) {
        const response = await page.goto(`${origin}${route}`, {
          waitUntil: "networkidle",
          timeout: 45000,
        });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        );
        results.push({
          width,
          route,
          status: response?.status(),
          overflow,
          errors: [...errors],
        });
        await page.screenshot({
          path: `${directory}/${width}-${route.replace(/[^a-z0-9]+/gi, "-")}-staff.png`,
          fullPage: true,
        });
        console.log(
          `${width} ${route} (staff): ${response?.status()}${overflow ? " OVERFLOW" : ""}`,
        );
        errors.length = 0;
      }
    }
    if (
      stage !== "before" &&
      process.env.UI_REVIEW_MEMBER_EMAIL &&
      process.env.UI_REVIEW_MEMBER_PASSWORD
    ) {
      const login = await page.context().request.post(`${origin}/api/session`, {
        data: {
          email: process.env.UI_REVIEW_MEMBER_EMAIL,
          password: process.env.UI_REVIEW_MEMBER_PASSWORD,
        },
      });
      if (!login.ok())
        throw new Error(`Member sign-in returned ${login.status()}`);
      for (const route of [
        "/account",
        "/alumni-card",
        ...["profile", "saved", "history", "alerts", "recruit", "cvs"].map(
          (tab) => `/career?tab=${tab}`,
        ),
        ...[
          "posts",
          "mine",
          "people",
          "connections",
          "notifications",
          "roles",
          "collaborations",
        ].map((tab) => `/community?tab=${tab}`),
      ]) {
        errors.length = 0;
        const response = await page.goto(`${origin}${route}`, {
          waitUntil: "networkidle",
          timeout: 45000,
        });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        );
        results.push({
          width,
          route,
          member: true,
          status: response?.status(),
          overflow,
          errors: [...errors],
        });
        await page.screenshot({
          path: `${directory}/${width}-${route.replace(/[^a-z0-9]+/gi, "-")}-member.png`,
          fullPage: true,
        });
        if (route === "/career?tab=profile") {
          await page
            .getByRole("button", { name: "Chỉnh sửa hồ sơ", exact: true })
            .click();
          await page.getByRole("dialog").waitFor({ state: "visible" });
          const modalOverflow = await page
            .getByRole("dialog")
            .evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth + 1);
          if (modalOverflow)
            throw new Error(`Profile editor overflows at ${width}px`);
          await page.screenshot({
            path: `${directory}/${width}-profile-editor.png`,
            fullPage: true,
          });
          await page.keyboard.press("Escape");
          if (await page.getByRole("dialog").isVisible())
            throw new Error("Profile dialog did not close with Escape");
        }
        console.log(
          `${width} ${route} (member): ${response?.status()}${overflow ? " OVERFLOW" : ""}`,
        );
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${directory}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (
  results.some(
    (result) =>
      result.error ||
      result.overflow ||
      result.errors?.length ||
      result.status >= 500,
  )
)
  process.exitCode = 1;
