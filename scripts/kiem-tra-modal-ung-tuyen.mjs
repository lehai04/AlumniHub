/** Browser → Next API proxy → actual backend → disposable PostgreSQL.
 * Run: node scripts/kiem-tra-nen-tang-nghe-nghiep.mjs --modal
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";

export async function verifyApplicationModal({
  base,
  call,
  draft,
  owner,
  admin,
  candidate,
  pool,
  accountId,
  pdf,
}) {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const output = "artifacts/modal-ung-tuyen";
  await mkdir(output, { recursive: true });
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
      env: { ...process.env, BACKEND_URL: base, ALUMNI_QA_DEV: "true" },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let logs = "";
  frontend.stdout.on("data", (chunk) => {
    logs += chunk;
  });
  frontend.stderr.on("data", (chunk) => {
    logs += chunk;
  });
  const origin = `http://127.0.0.1:${port}`;
  let browser;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        await fetch(`${origin}/health`);
        break;
      } catch {
        if (attempt > 100)
          throw new Error(`Next startup failed: ${logs.slice(-2000)}`);
        await delay(300);
      }
    }
    const job = await (
      await call(
        "career/own-jobs",
        "POST",
        { ...draft, title: "Kiểm thử modal ứng tuyển", publish: true },
        owner,
        201,
      )
    ).json();
    await call(
      `admin/career/jobs/${job.id}`,
      "PATCH",
      { status: "published", note: "QA modal" },
      admin,
    );
    const beforeProfile = await (
      await call("career/profile", "GET", null, candidate)
    ).json();
    const count = async () =>
      Number(
        (
          await pool.query(
            "SELECT count(*) FROM public.career_cvs WHERE account_id=$1",
            [accountId],
          )
        ).rows[0].count,
      );
    const beforeCvs = await count();
    browser = await chromium.launch({ channel: "chrome", headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const split = candidate.indexOf("=");
    await context.addCookies([
      {
        name: candidate.slice(0, split),
        value: candidate.slice(split + 1),
        url: origin,
      },
    ]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${origin}/career/jobs/${job.id}`, {
      waitUntil: "networkidle",
      timeout: 120000,
    });
    assert.equal(
      (await page
        .getByRole("button", { name: "Ứng tuyển ngay", exact: true })
        .count()) > 0,
      true,
    );
    const open = async () => {
      await page
        .getByRole("button", { name: "Ứng tuyển ngay", exact: true })
        .first()
        .click();
      await page.locator("dialog[open]").waitFor();
    };
    await open();
    const modal = page.locator("dialog[open]");
    assert.equal(
      await modal.locator('input[name="consent"]').isChecked(),
      false,
    );
    assert.equal(
      await modal
        .getByRole("button", { name: "Nộp hồ sơ", exact: true })
        .isDisabled(),
      true,
    );
    if (beforeCvs === 0)
      assert.equal(
        await modal
          .getByText("Bạn chưa có CV trong hồ sơ.", { exact: false })
          .count(),
        1,
      );
    await modal
      .locator('input[name="fullName"]')
      .fill("Ứng viên kiểm thử modal");
    await modal.locator('input[name="email"]').fill("invalid");
    await modal.locator('input[name="phone"]').click();
    assert.equal(
      await modal.getByText("Nhập địa chỉ email hợp lệ.").count(),
      1,
    );
    await modal
      .locator('input[name="email"]')
      .fill("modal@career.example.test");
    await modal.locator('input[name="phone"]').fill("+84 900 000 000");
    await modal
      .locator('textarea[name="answer:q-1"]')
      .fill("Kinh nghiệm React và TypeScript");
    await modal
      .locator('textarea[name="coverLetter"]')
      .fill("Thư giới thiệu cho vị trí kiểm thử.");
    await modal
      .getByRole("button", { name: "Tải CV mới", exact: true })
      .first()
      .click();
    await page.waitForFunction(
      () => !document.querySelector(".application-drop")?.disabled,
    );
    await modal.locator('input[type="file"]').setInputFiles({
      name: "fake.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("executable"),
    });
    await modal
      .getByText("Nội dung tệp không đúng định dạng.", { exact: false })
      .waitFor();
    await modal.locator('input[type="file"]').setInputFiles({
      name: "CV-modal.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
    await modal.getByText("CV-modal.pdf", { exact: true }).waitFor();
    await modal.locator('input[name="consent"]').check();
    const submit = modal.getByRole("button", {
      name: "Tải CV lên và ứng tuyển",
      exact: true,
    });
    assert.equal(await submit.isEnabled(), true);
    const layouts = [];
    for (const width of [1440, 820, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      const geometry = await modal.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const footer = element.querySelector("footer").getBoundingClientRect();
        return {
          left: box.left,
          right: box.right,
          bottom: box.bottom,
          width: box.width,
          height: box.height,
          footerBottom: footer.bottom,
          overflow: element.scrollWidth > element.clientWidth,
        };
      });
      assert.ok(
        geometry.left >= 0 &&
          geometry.right <= width + 1 &&
          geometry.bottom <= 1001,
      );
      assert.equal(geometry.overflow, false);
      assert.ok(geometry.footerBottom <= geometry.bottom);
      const scroller = modal.locator(".application-scroll");
      await scroller.evaluate((element) => {
        element.scrollTop = 0;
      });
      await page.screenshot({ path: `${output}/${width}.png` });
      layouts.push({ width, ...geometry });
    }
    assert.equal(
      await modal
        .locator(".application-guidance")
        .evaluate((element) => element.open),
      true,
    ); // resize preserves user accordion state
    await page.keyboard.press("Escape"); // Dirty dialog must ask before discarding.
    // Playwright dismisses confirm dialogs by default, so it remains open.
    assert.equal(await modal.isVisible(), true);
    // Verify native modal keeps keyboard focus within the dialog.
    await modal
      .getByRole("button", { name: "Đóng biểu mẫu ứng tuyển" })
      .focus();
    await page.keyboard.press("Shift+Tab");
    assert.equal(
      await modal.evaluate((element) =>
        element.contains(document.activeElement),
      ),
      true,
    );
    // Fault injection only in QA: upload succeeds on real backend, first apply fails.
    let applyCalls = 0;
    let uploadCalls = 0;
    page.on("request", (request) => {
      if (
        request.method() === "POST" &&
        request.url().endsWith("/api/career/cvs")
      )
        uploadCalls++;
    });
    await page.route(`**/api/career/jobs/${job.id}/apply`, async (route) => {
      applyCalls++;
      if (applyCalls === 1)
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: '{"error":"backend_unavailable"}',
        });
      else await route.continue();
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await submit.click();
    await modal
      .getByText("Chưa thể xử lý yêu cầu. Vui lòng thử lại.", { exact: true })
      .waitFor();
    assert.equal(await count(), beforeCvs + 1);
    assert.equal(
      await modal.locator('textarea[name="coverLetter"]').inputValue(),
      "Thư giới thiệu cho vị trí kiểm thử.",
    );
    assert.equal(
      await modal.locator('input[name="consent"]').isChecked(),
      true,
    );
    const saved = modal.locator('input[type="radio"]:checked');
    assert.equal(await saved.count(), 1);
    await modal.getByRole("button", { name: "Nộp hồ sơ", exact: true }).click();
    await modal
      .getByRole("heading", { name: "Ứng tuyển thành công!" })
      .waitFor();
    assert.equal(uploadCalls, 1);
    assert.equal(applyCalls, 2);
    assert.equal(await count(), beforeCvs + 1);
    const applications = await pool.query(
      "SELECT candidate,consent_at FROM public.career_applications WHERE account_id=$1 AND job_id=$2",
      [accountId, job.id],
    );
    assert.equal(applications.rowCount, 1);
    assert.ok(applications.rows[0].consent_at);
    assert.equal(
      applications.rows[0].candidate.email,
      "modal@career.example.test",
    );
    assert.deepEqual(
      await (await call("career/profile", "GET", null, candidate)).json(),
      beforeProfile,
    );
    await page.screenshot({ path: `${output}/success.png` });
    await modal
      .getByRole("button", { name: "Đóng biểu mẫu ứng tuyển" })
      .click();
    await page
      .getByRole("link", { name: "Đã ứng tuyển · Xem lịch sử" })
      .first()
      .waitFor();
    const existingJob = await (
      await call(
        "career/own-jobs",
        "POST",
        { ...draft, title: "Ứng tuyển bằng CV đã lưu", publish: true },
        owner,
        201,
      )
    ).json();
    await call(
      `admin/career/jobs/${existingJob.id}`,
      "PATCH",
      { status: "published", note: "QA existing CV" },
      admin,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/career/jobs/${existingJob.id}`, {
      waitUntil: "networkidle",
      timeout: 120000,
    });
    await open();
    assert.equal(
      await modal
        .locator(".application-guidance")
        .evaluate((element) => element.open),
      false,
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    assert.equal(
      await page.evaluate(() =>
        document.activeElement?.textContent.includes("Ứng tuyển ngay"),
      ),
      true,
    );
    await open();
    await modal
      .locator('input[name="fullName"]')
      .fill("Ứng viên kiểm thử CV cũ");
    await modal
      .locator('input[name="email"]')
      .fill("saved@career.example.test");
    await modal.locator('input[name="phone"]').fill("0900000000");
    await modal.locator('textarea[name="answer:q-1"]').fill("React");
    await modal.locator('input[type="radio"]').first().check();
    await modal.locator('input[name="consent"]').check();
    await page.screenshot({ path: `${output}/mobile-existing.png` });
    await modal.getByRole("button", { name: "Nộp hồ sơ", exact: true }).click();
    await modal
      .getByRole("heading", { name: "Ứng tuyển thành công!" })
      .waitFor();
    assert.equal(uploadCalls, 1);
    assert.equal(await count(), beforeCvs + 1);
    assert.equal(
      Number(
        (
          await pool.query(
            "SELECT count(*) FROM public.career_applications WHERE job_id=$1 AND account_id=$2",
            [existingJob.id, accountId],
          )
        ).rows[0].count,
      ),
      1,
    );
    assert.deepEqual(errors, []);
    await writeFile(
      `${output}/results.json`,
      JSON.stringify(
        {
          layouts,
          uploadCalls,
          applyCalls,
          singleApplication: true,
          profileUnchanged: true,
          consoleErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log(
      "PASS modal browser: desktop/tablet/mobile, file validation, consent, real upload, failed apply + retry without duplicate CV, success, database snapshot, unchanged profile, no page errors",
    );
  } finally {
    await browser?.close();
    frontend.kill();
    await writeFile(`${output}/next.log`, logs);
  }
}
