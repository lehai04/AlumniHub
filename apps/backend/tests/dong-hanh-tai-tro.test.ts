import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pool } from "pg";
import {
  givingContent,
  givingPdf,
  givingRegistration,
  givingStore,
} from "../src/dong-hanh-tai-tro.ts";

test("public acknowledgements respect name consent and exclude private registration fields", async () => {
  const calls: { sql: string; values: unknown[] }[] = [];
  const entries = [true, false, undefined, "true"].map((consent, index) => ({
    id: `registration-${index}`,
    public_name: consent,
    full_name: " Nguyễn Văn A ",
    kind: index === 0 ? "in_kind" : "money",
    received_at: "2026-12-07T01:00:00.000Z",
    email: "private@example.test",
    phone: "0901234567",
    received_amount: 500000,
    receipt_note: "Internal reconciliation evidence",
    account_id: "private-account",
  }));
  const pool = {
    async query(sql: string, values: unknown[]) {
      calls.push({ sql, values });
      return {
        rows:
          calls.length === 1
            ? [{ id: "campaign", review_note: "Private review" }]
            : entries,
      };
    },
  } as unknown as Pool;
  const result = await givingStore(pool).get("campaign");
  assert.equal(result.review_note, undefined);
  assert.equal(result.acknowledgements.length, 4);
  assert.equal(result.acknowledgements[0].name, "Nguyễn Văn A");
  assert.equal(result.acknowledgements[0].kind, "in_kind");
  for (const entry of result.acknowledgements.slice(1)) {
    assert.equal(entry.name, "Nhà tài trợ ẩn danh");
  }
  for (const entry of result.acknowledgements) {
    assert.deepEqual(Object.keys(entry).sort(), [
      "id",
      "kind",
      "name",
      "received_at",
    ]);
    assert.match(entry.id, /^[a-f0-9]{24}$/);
    assert.equal(entry.received_at, entries[0].received_at);
  }
  assert.match(calls[0].sql, /c.status IN \('published','closed'\)/);
  assert.match(calls[1].sql, /status='received'/);
  assert.match(calls[1].sql, /LIMIT 100/);
  assert.deepEqual(calls[1].values, ["campaign"]);
});

test("unavailable campaigns do not expose acknowledgements", async () => {
  let queries = 0;
  const pool = {
    async query() {
      queries++;
      return { rows: [] };
    },
  } as unknown as Pool;
  await assert.rejects(
    givingStore(pool).get("private-campaign"),
    /giving_not_found/,
  );
  assert.equal(queries, 1);
});

const campaign = {
  title: "Học bổng Văn Lang",
  summary: "Cùng trao cơ hội học tập",
  description: "Hỗ trợ sinh viên vượt khó.",
  category: "scholarship",
  deadline: "2030-12-31",
  target: 100000000,
  bankName: "Ngân hàng",
  bankAccount: "12345678",
  bankHolder: "TRUONG DAI HOC VAN LANG",
  contactName: "Người phụ trách",
  contactEmail: "giving@example.test",
  contactPhone: "0901234567",
};
test("giving campaign validates calendar dates, money and receiving contacts", () => {
  assert.equal(givingContent(campaign).title, campaign.title);
  for (const patch of [
    { deadline: "2030-02-30" },
    { target: -1 },
    { target: 1.1 },
    { target: "100" },
    { contactEmail: "invalid" },
    { contactPhone: "--------" },
    { bankAccount: "12\n34" },
    { description: "" },
    { category: "unknown" },
  ])
    assert.throws(
      () => givingContent({ ...campaign, ...patch }),
      /invalid_giving_fields/,
    );
});
test("pledges require valid money or an explicit description of in-kind contributions", () => {
  const input = {
    fullName: "Nguyễn Văn A",
    email: "alumni@example.test",
    phone: "0901234567",
    kind: "money",
    amount: 500000,
    publicName: false,
  };
  assert.equal(givingRegistration(input).amount, 500000);
  assert.equal(
    givingRegistration({
      ...input,
      kind: "in_kind",
      description: "10 bộ máy tính",
    }).amount,
    0,
  );
  for (const patch of [
    { amount: 0 },
    { amount: Infinity },
    { amount: 0.5 },
    { kind: "in_kind", description: "" },
    { publicName: "false" },
    { email: "invalid" },
    { phone: "--------" },
  ])
    assert.throws(
      () => givingRegistration({ ...input, ...patch }),
      /invalid_giving_fields/,
    );
});
test("giving documents reject disguised files, broken PDFs, unsafe names and files over 10MB", () => {
  const pdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n");
  assert.equal(
    givingPdf(pdf, "application/pdf", "kế hoạch.pdf").name,
    "kế hoạch.pdf",
  );
  for (const [data, mime, name] of [
    [pdf, "text/plain", "plan.pdf"],
    [pdf, "application/pdf", "plan.exe"],
    [pdf, "application/pdf", "../plan.pdf"],
    [Buffer.from("fake PDF"), "application/pdf", "plan.pdf"],
    [Buffer.from("%PDF-1.7\nmissing EOF"), "application/pdf", "plan.pdf"],
  ] as const)
    assert.throws(() => givingPdf(data, mime, name), /giving_pdf_required/);
  assert.throws(
    () => givingPdf(Buffer.alloc(10485761), "application/pdf", "plan.pdf"),
    /giving_pdf_limit/,
  );
});
