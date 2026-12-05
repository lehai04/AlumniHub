/** Chỉ chạy trên stack tạm của kiem-tra-toan-bo.mjs, không đọc .env. */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

assert.equal(
  process.env.ALUMNI_CHECK,
  "true",
  "Chỉ dùng database kiểm thử biệt lập.",
);
const baseURL = process.env.SMOKE_URL;
assert.ok(baseURL && new URL(baseURL).hostname === "127.0.0.1");
const browser = await chromium.launch({
  ...(process.platform === "win32" ? { channel: "msedge" } : {}),
  headless: true,
});
const errors = [];
try {
  const admin = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 1000 },
  });
  const unit = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 1000 },
  });
  const donor = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 1000 },
  });
  const guest = await browser.newContext({ baseURL });
  assert.equal(
    (
      await admin.request.post("/api/admin/session", {
        data: { username: "admin", password: process.env.LOCAL_ADMIN_PASSWORD },
      })
    ).status(),
    200,
  );
  assert.equal(
    (
      await unit.request.post("/api/unit/session", {
        data: {
          username: "reviewer",
          password: process.env.LOCAL_REVIEWER_PASSWORD,
        },
      })
    ).status(),
    403,
  );
  assert.equal(
    (
      await donor.request.post("/api/session", {
        data: {
          username: "alumni",
          password: process.env.LOCAL_ALUMNI_PASSWORD,
        },
      })
    ).status(),
    200,
  );
  assert.equal((await guest.request.get("/api/unit/giving")).status(), 401);
  assert.equal((await unit.request.get("/api/unit/giving")).status(), 401);
  assert.equal(
    (
      await unit.request.post("/api/unit/giving/units", {
        data: {
          accountId: "local:reviewer",
          name: "Khoa Công nghệ thông tin",
          active: true,
        },
      })
    ).status(),
    401,
  );
  assert.equal(
    (
      await admin.request.post("/api/admin/giving/units", {
        data: {
          accountId: "local:reviewer",
          name: "Khoa Công nghệ thông tin",
          active: true,
        },
      })
    ).status(),
    200,
  );
  const page = await unit.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/unit/login");
  await page.locator('input[name="username"]').fill("reviewer");
  await page
    .locator('input[name="password"]')
    .fill(process.env.LOCAL_REVIEWER_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/giving\/manage$/);
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".site-header")).toBeVisible();
  await expect(page.locator(".cms-sidebar")).toHaveCount(0);
  await expect(page.locator(".header-member-details")).toContainText(
    "Khoa Công nghệ thông tin",
  );
  assert.equal((await unit.request.get("/api/admin/giving")).status(), 401);
  assert.equal(
    (
      await unit.request.post("/api/unit/giving/units", {
        data: { accountId: "hijack", name: "Other", active: true },
      })
    ).status(),
    403,
  );
  await page
    .getByRole("link", { name: "Tin tức", exact: true })
    .first()
    .click();
  await expect(page.locator(".header-member-details")).toContainText(
    "Khoa Công nghệ thông tin",
  );
  await page
    .locator("#public-navigation")
    .getByRole("link", { name: "Đồng hành & Tài trợ", exact: true })
    .click();
  await expect(page).toHaveURL(/\/giving\/manage$/);
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: "+ Tạo chương trình", exact: true })
    .click();
  await page.locator('select[name="ownerId"]').selectOption("local:reviewer");
  const fields = {
    title: "Học bổng Tiếp nối Văn Lang",
    deadline: "2030-12-31",
    summary: "Cùng trao cơ hội học tập cho sinh viên vượt khó.",
    description:
      "Trao học bổng cho sinh viên có hoàn cảnh khó khăn. Khoa công bố kết quả và việc sử dụng tài trợ sau chương trình.",
    target: "100000000",
    bankName: "Ngân hàng thử nghiệm",
    bankAccount: "123456789",
    bankHolder: "TRUONG DAI HOC VAN LANG",
    contactName: "Phòng công tác sinh viên",
    contactEmail: "giving@example.test",
    contactPhone: "0901234567",
  };
  for (const [name, value] of Object.entries(fields))
    await page.locator(`form [name="${name}"]`).fill(value);
  await page.getByRole("button", { name: "Lưu bản nháp", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Lưu nội dung", exact: true }),
  ).toBeVisible();
  const campaigns = await (await unit.request.get("/api/unit/giving")).json();
  const id = campaigns[0].id;
  assert.equal((await guest.request.get(`/api/giving/${id}`)).status(), 404);
  assert.equal((await guest.request.get("/api/giving")).status(), 200);
  assert.equal(
    (await guest.request.get("/api/giving"))
      .headers()
      ["content-type"].includes("json"),
    true,
  );
  async function current() {
    return (await (await unit.request.get("/api/unit/giving")).json()).find(
      (c) => c.id === id,
    );
  }
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}`, {
        data: { action: "submit", revision: (await current()).revision },
      })
    ).status(),
    400,
  );
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n",
  );
  await mkdir("output/giving", { recursive: true });
  await expect(page.locator(".giving-document-row")).toHaveCount(5);
  await page
    .locator(".giving-document-panel")
    .screenshot({ path: "output/giving/documents-empty.png" });
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "ke-hoach.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });
  await expect(page.getByText("ke-hoach.pdf", { exact: true })).toBeVisible();
  await mkdir("output/giving", { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/giving/unit-program.png",
    fullPage: true,
  });
  const doc = (await current()).documents[0];
  assert.equal(
    (await guest.request.get(`/api/giving/documents/${doc.id}`)).status(),
    404,
  );
  assert.equal(
    (await unit.request.get(`/api/giving/documents/${doc.id}`)).status(),
    200,
  );
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}/documents`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": "fake.pdf",
        },
        data: Buffer.from("not a PDF"),
      })
    ).status(),
    400,
  );
  const uploads = await Promise.all(
    Array.from({ length: 5 }, (_, i) =>
      unit.request.post(`/api/unit/giving/${id}/documents`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": `plan-${i}.pdf`,
        },
        data: pdf,
      }),
    ),
  );
  assert.deepEqual(
    uploads.map((r) => r.status()).sort(),
    [201, 201, 201, 201, 400],
  );
  assert.equal((await current()).documents.length, 5);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: /Học bổng Tiếp nối Văn Lang/ })
    .click();
  await expect(
    page.locator('.giving-document-row[data-uploaded="true"]'),
  ).toHaveCount(5);
  const updatedPdf = Buffer.from(
    pdf.toString().replace("%%EOF", "% updated\n%%EOF"),
  );
  await page
    .locator(".giving-document-row")
    .filter({ has: page.getByText("ke-hoach.pdf", { exact: true }) })
    .locator('input[type="file"]')
    .setInputFiles({
      name: "ke-hoach-cap-nhat.pdf",
      mimeType: "application/pdf",
      buffer: updatedPdf,
    });
  await expect(
    page.getByText("ke-hoach-cap-nhat.pdf", { exact: true }),
  ).toBeVisible();
  assert.equal((await current()).documents.length, 5);
  const inline = await unit.request.get(
    `/api/giving/documents/${doc.id}?view=inline`,
  );
  assert.equal(inline.status(), 200);
  assert.match(inline.headers()["content-disposition"], /^inline;/);
  assert.deepEqual(await inline.body(), updatedPdf);
  assert.equal(
    (
      await unit.request.put(`/api/unit/giving/documents/${doc.id}`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": "broken.pdf",
        },
        data: Buffer.from("not a PDF"),
      })
    ).status(),
    400,
  );
  assert.deepEqual(
    await (await unit.request.get(`/api/giving/documents/${doc.id}`)).body(),
    updatedPdf,
  );
  assert.equal(
    (
      await guest.request.put(`/api/unit/giving/documents/${doc.id}`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": "hijack.pdf",
        },
        data: pdf,
      })
    ).status(),
    401,
  );
  await page
    .locator(".giving-document-panel")
    .screenshot({ path: "output/giving/documents-full-desktop.png" });
  for (const width of [1024, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      `Document rows overflow at ${width}px`,
    );
  }
  await page.locator(".giving-document-panel").screenshot({
    path: "output/giving/documents-full-mobile.png",
    style: ".site-header, .skip-link { visibility: hidden !important; }",
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  // Removing an attachment frees a slot and increments the reviewed version.
  const removable = (await current()).documents.find((d) => d.id !== doc.id);
  await page
    .getByRole("button", { name: `Xóa ${removable.name}`, exact: true })
    .click();
  await expect(
    page.locator('.giving-document-row[data-uploaded="true"]'),
  ).toHaveCount(4);
  assert.equal((await current()).documents.length, 4);
  let revision = (await current()).revision;
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}`, {
        data: { action: "submit", revision },
      })
    ).status(),
    200,
  );
  assert.equal(
    (
      await unit.request.put(`/api/unit/giving/documents/${doc.id}`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": "locked.pdf",
        },
        data: pdf,
      })
    ).status(),
    409,
  );
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}`, {
        data: { action: "publish", revision: revision + 1 },
      })
    ).status(),
    409,
  );
  assert.equal(
    (
      await admin.request.post(`/api/admin/giving/${id}`, {
        data: { action: "publish", revision },
      })
    ).status(),
    409,
  );
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}/documents`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": "late.pdf",
        },
        data: pdf,
      })
    ).status(),
    409,
  );
  revision = (await current()).revision;
  assert.equal(
    (
      await admin.request.post(`/api/admin/giving/${id}`, {
        data: {
          action: "changes",
          revision,
          note: "Bổ sung căn cứ tiếp nhận tài trợ.",
        },
      })
    ).status(),
    200,
  );
  revision = (await current()).revision;
  assert.equal(
    (
      await unit.request.patch(`/api/unit/giving/${id}`, {
        data: {
          ...fields,
          target: Number(fields.target),
          category: "scholarship",
          revision,
        },
      })
    ).status(),
    200,
  );
  revision = (await current()).revision;
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}`, {
        data: { action: "submit", revision },
      })
    ).status(),
    200,
  );
  const adminPage = await admin.newPage();
  adminPage.on("pageerror", (e) => errors.push(e.message));
  await adminPage.goto("/admin/giving");
  await adminPage
    .getByRole("button", { name: /Học bổng Tiếp nối Văn Lang/ })
    .click();
  await adminPage
    .getByRole("button", { name: "Duyệt & Công khai", exact: true })
    .click();
  await expect(
    adminPage.getByRole("button", { name: "Kết thúc tiếp nhận", exact: true }),
  ).toBeVisible();
  assert.equal(
    (await guest.request.get(`/api/giving/documents/${doc.id}`)).status(),
    200,
  );
  assert.equal(
    (await guest.request.get(`/api/unit/giving/${id}/registrations`)).status(),
    401,
  );
  assert.equal(
    (
      await donor.request.post(`/api/giving/${id}/register`, { data: {} })
    ).status(),
    400,
  );
  const donorPage = await donor.newPage();
  donorPage.on("pageerror", (e) => errors.push(e.message));
  await donorPage.goto(`/giving/${id}`);
  for (const [name, value] of Object.entries({
    fullName: "Nguyễn Văn An",
    email: "alumni@example.test",
    phone: "0901234567",
    amount: "500000",
  }))
    await donorPage.locator(`form [name="${name}"]`).fill(value);
  await donorPage
    .getByRole("button", { name: "Gửi đăng ký tài trợ", exact: true })
    .click();
  await expect(
    donorPage.getByText("Đã ghi nhận đăng ký của bạn", { exact: true }),
  ).toBeVisible();
  let mine = await (await donor.request.get("/api/giving/mine")).json();
  const registration = mine.registrations[0];
  assert.equal(mine.totalPoints, 0);
  const details = {
    fullName: "Nguyễn Văn An",
    email: "alumni@example.test",
    phone: "0901234567",
    amount: 500000,
    kind: "money",
    publicName: false,
  };
  assert.equal(
    (
      await donor.request.post(`/api/giving/${id}/register`, { data: details })
    ).status(),
    409,
  );
  await donorPage.goto("/giving/mine");
  await donorPage
    .getByRole("button", { name: "Tôi đã chuyển tiền / bàn giao", exact: true })
    .click();
  await expect(
    donorPage.getByText("Đơn vị đang đối soát đóng góp của bạn.", {
      exact: true,
    }),
  ).toBeVisible();
  mine = await (await donor.request.get("/api/giving/mine")).json();
  assert.equal(mine.totalPoints, 0);
  assert.equal(
    (
      await donor.request.patch(
        `/api/giving/registrations/${registration.id}`,
        { data: { action: "receive", amount: 500000, note: "self" } },
      )
    ).status(),
    409,
  );
  const received = await Promise.all(
    [unit, admin].map((context) =>
      context.request.patch(
        `/api/${context === unit ? "unit" : "admin"}/giving/registrations/${registration.id}`,
        {
          data: {
            action: "receive",
            amount: 450000,
            note: "Đã đối chiếu ngân hàng, thực nhận 450.000 VNĐ.",
          },
        },
      ),
    ),
  );
  assert.deepEqual(received.map((r) => r.status()).sort(), [200, 409]);
  mine = await (await donor.request.get("/api/giving/mine")).json();
  assert.equal(mine.totalPoints, 50);
  assert.equal(mine.points.length, 1);
  assert.equal(mine.registrations[0].received_amount, "450000");
  assert.equal(
    (await (await guest.request.get(`/api/giving/${id}`)).json())
      .received_total,
    "450000",
  );
  assert.equal(
    (
      await donor.request.patch(
        `/api/giving/registrations/${registration.id}`,
        { data: { action: "cancel" } },
      )
    ).status(),
    409,
  );
  await donorPage.reload();
  await expect(donorPage.locator(".giving-points strong")).toHaveText("50");
  await admin.request.post("/api/admin/giving/units", {
    data: {
      accountId: "local:reviewer",
      name: "Khoa Công nghệ thông tin",
      active: false,
    },
  });
  assert.equal(
    (await unit.request.get(`/api/unit/giving/${id}/registrations`)).status(),
    403,
  );
  await admin.request.post("/api/admin/giving/units", {
    data: {
      accountId: "local:reviewer",
      name: "Khoa Công nghệ thông tin",
      active: true,
    },
  });
  // An owner's permissions never extend to another unit's draft or donor data.
  await admin.request.post("/api/admin/giving/units", {
    data: { accountId: "staff:other", name: "Khoa khác", active: true },
  });
  const other = await (
    await admin.request.post("/api/admin/giving", {
      data: {
        ...fields,
        target: 0,
        category: "community",
        ownerId: "staff:other",
      },
    })
  ).json();
  assert.equal(
    (
      await unit.request.get(`/api/unit/giving/${other.id}/registrations`)
    ).status(),
    403,
  );
  const publicText = await (await guest.request.get("/api/giving")).text();
  assert.ok(!publicText.includes("alumni@example.test"));
  assert.ok(!publicText.includes("review_note"));
  // In-kind contributions use the same verified receipt flow without inventing a monetary value.
  const equipment = await (
    await unit.request.post("/api/unit/giving", {
      data: {
        ...fields,
        title: "Thiết bị cho không gian học tập",
        summary:
          "Đồng hành cùng sinh viên qua những thiết bị học tập thiết thực.",
        target: 0,
        category: "facilities",
      },
    })
  ).json();
  assert.ok(equipment.id);
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${equipment.id}/documents`, {
        headers: {
          "content-type": "application/pdf",
          "x-file-name": "de-xuat.pdf",
        },
        data: pdf,
      })
    ).status(),
    201,
  );
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${equipment.id}`, {
        data: { action: "submit", revision: 2 },
      })
    ).status(),
    200,
  );
  assert.equal(
    (
      await admin.request.post(`/api/admin/giving/${equipment.id}`, {
        data: { action: "publish", revision: 3 },
      })
    ).status(),
    200,
  );
  assert.equal(
    (
      await donor.request.post(`/api/giving/${equipment.id}/register`, {
        data: {
          ...details,
          kind: "in_kind",
          description: "10 máy tính đã qua sử dụng, bàn giao tại khoa.",
          amount: 999999,
        },
      })
    ).status(),
    201,
  );
  await page.goto("/giving/manage");
  await page
    .getByRole("button", { name: /Thiết bị cho không gian học tập/ })
    .click();
  await page
    .getByRole("button", { name: "Danh sách tài trợ", exact: true })
    .click();
  await page.locator(".giving-reconcile summary").click();
  await page
    .locator('textarea[name="note"]')
    .fill("Biên bản bàn giao: đã nhận đủ 10 máy tính.");
  await page
    .getByRole("checkbox", { name: /Tôi đã kiểm tra và xác nhận/ })
    .check();
  await page
    .getByRole("button", {
      name: "Xác nhận tiếp nhận & Cộng 50 điểm",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Đã tiếp nhận · +50 điểm", { exact: true }),
  ).toBeVisible();
  mine = await (await donor.request.get("/api/giving/mine")).json();
  assert.equal(mine.totalPoints, 100);
  assert.equal(mine.points.length, 2);
  const equipmentPublic = await (
    await guest.request.get(`/api/giving/${equipment.id}`)
  ).json();
  assert.equal(equipmentPublic.received_total, "0");
  assert.equal(equipmentPublic.received_count, 1);
  await page.locator('select[name="receiptStatus"]').selectOption("received");
  await expect(
    page.getByText("Đã tiếp nhận · +50 điểm", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/giving/unit-sponsors-desktop.png",
    fullPage: true,
  });
  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      `Unit portal must not overflow at ${width}px`,
    );
  }
  await page.screenshot({
    path: "output/giving/unit-sponsors-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await mkdir("output/giving", { recursive: true });
  await donorPage.goto("/giving");
  await donorPage.screenshot({
    path: "output/giving/desktop.png",
    fullPage: true,
  });
  assert.equal(
    await donorPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
    "Desktop must not overflow",
  );
  for (const width of [1024, 390]) {
    await donorPage.setViewportSize({ width, height: 844 });
    await donorPage.goto("/giving");
    assert.equal(
      await donorPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      `No horizontal overflow at ${width}px`,
    );
  }
  await donorPage.screenshot({
    path: "output/giving/mobile.png",
    fullPage: true,
  });
  await donorPage.goto(`/giving/${id}`);
  assert.equal(
    await donorPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await donorPage.screenshot({
    path: "output/giving/detail-mobile.png",
    fullPage: true,
  });
  await adminPage.reload();
  await adminPage
    .getByRole("button", {
      name: /Khoa Công nghệ thông tin.*Học bổng Tiếp nối Văn Lang/,
    })
    .click();
  await adminPage
    .getByRole("button", { name: "Xem danh sách đăng ký", exact: true })
    .click();
  await adminPage.screenshot({
    path: "output/giving/admin.png",
    fullPage: true,
  });
  revision = (await current()).revision;
  assert.equal(
    (
      await unit.request.post(`/api/unit/giving/${id}`, {
        data: { action: "close", revision },
      })
    ).status(),
    200,
  );
  assert.equal(
    (
      await donor.request.post(`/api/giving/${id}/register`, { data: details })
    ).status(),
    409,
  );
  assert.deepEqual(errors, []);
  await page
    .getByRole("button", { name: "Menu tài khoản", exact: true })
    .click();
  await page.getByRole("button", { name: "Đăng xuất", exact: true }).click();
  await expect(page).toHaveURL(/\/unit\/login$/);
  assert.equal((await unit.request.get("/api/unit/giving")).status(), 401);
  console.log(
    "Giving passed: unit permissions, moderation, 5-PDF concurrency, private donor data, actual receipts, exactly-once 50 points and desktop/mobile UI.",
  );
} catch (error) {
  console.error(error);
  await mkdir("output/giving", { recursive: true });
  let index = 0;
  for (const context of browser.contexts())
    for (const page of context.pages()) {
      console.error(
        "Giving browser state:",
        page.url(),
        await page
          .locator("main")
          .textContent()
          .catch(() => "unavailable"),
      );
      await page
        .screenshot({
          path: `output/giving/failure-${index++}.png`,
          fullPage: true,
        })
        .catch(() => {});
    }
  console.error("Browser errors:", errors);
  throw error;
} finally {
  await browser.close();
}
