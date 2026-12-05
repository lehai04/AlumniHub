/**
 * VAI TRÒ: Kiểm thử: các chức năng và dữ liệu của nền tảng nghề nghiệp.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import { matchCareerJobs } from "../src/goi-y-viec-lam.ts";
import { assertApplicationTransition } from "../src/nghe-nghiep-dung-chung.ts";
import {
  careerCvPolicy,
  careerFileToken,
  checkCareerFileToken,
  validateCareerFile,
} from "../src/tep-ho-so-nghe-nghiep.ts";
import { careerSearchQuery } from "../src/tim-kiem-viec-lam.ts";
import { applicationInput } from "../src/xu-ly-ung-tuyen.ts";

test("search binds user input and rejects malformed pagination and salary bounds", () => {
  const term = "' OR 1=1 --";
  const query = careerSearchQuery(
    new URLSearchParams({
      q: term,
      category: "CNTT",
      location: "Huế",
      mode: "remote",
      page: "2",
    }),
  );
  assert.ok(!query.where.includes(term));
  assert.equal(query.values[0], term);
  assert.equal(query.page, 2);
  const invalidFilters: Record<string, string>[] = [
    { page: "0" },
    { pageSize: "51" },
    { sort: "random()" },
    { salaryMin: "NaN" },
    { salaryMin: "100", salaryMax: "50" },
    { currency: "EUR" },
  ];
  for (const params of invalidFilters)
    assert.throws(() => careerSearchQuery(new URLSearchParams(params)));
});
test("salary comparisons use an explicit currency and relevance prioritizes matching titles", () => {
  const query = careerSearchQuery(
    new URLSearchParams({
      q: "React",
      salaryMin: "1000",
      currency: "USD",
      sort: "relevance",
    }),
  );
  assert.ok(query.values.includes("USD"));
  assert.match(query.where, /currency/);
  assert.match(query.order, />0\) DESC/);
});
test("application requires explicit consent and answers only configured questions", () => {
  const questions = [{ id: "react", required: true }];
  assert.throws(() => applicationInput({ consent: false }, questions));
  assert.throws(() => applicationInput({ consent: true }, questions));
  assert.throws(() =>
    applicationInput(
      { consent: true, answers: { react: "yes", unexpected: "x" } },
      questions,
    ),
  );
  assert.deepEqual(
    applicationInput({ consent: true, answers: { react: " yes " } }, questions)
      .answers,
    { react: "yes" },
  );
});
test("status transitions prevent jumping directly from new application to hiring", () => {
  assert.doesNotThrow(() =>
    assertApplicationTransition("pending", "reviewing"),
  );
  assert.doesNotThrow(() =>
    assertApplicationTransition("interview", "accepted"),
  );
  for (const [previous, next] of [
    ["pending", "accepted"],
    ["rejected", "reviewing"],
    ["accepted", "pending"],
    ["pending", "withdrawn"],
  ])
    assert.throws(() => assertApplicationTransition(previous, next));
});
test("CV signatures reject MIME spoofing and executable names", () => {
  const pdf = Buffer.from("%PDF-1.4\n%%EOF");
  assert.equal(
    validateCareerFile(pdf, "application/pdf", "CV").mime_type,
    "application/pdf",
  );
  assert.throws(() =>
    validateCareerFile(Buffer.from("script"), "application/pdf", "CV"),
  );
  assert.throws(() => validateCareerFile(pdf, "text/html", "CV"));
  assert.throws(() => validateCareerFile(pdf, "application/pdf", "../CV"));
});
test("DOCX validation rejects macro containers and missing document contents", () => {
  const mime =
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const valid = Buffer.from(
    zipSync({
      "word/document.xml": strToU8("<document/>"),
      "[Content_Types].xml": strToU8("<Types/> "),
    }),
  );
  assert.equal(validateCareerFile(valid, mime, "CV").mime_type, mime);
  assert.throws(() =>
    validateCareerFile(
      Buffer.from(
        zipSync({
          "word/document.xml": strToU8("<x/>"),
          "word/vbaProject.bin": new Uint8Array([1]),
        }),
      ),
      mime,
      "CV",
    ),
  );
  assert.throws(() =>
    validateCareerFile(
      Buffer.from(zipSync({ "random.txt": strToU8("x") })),
      mime,
      "CV",
    ),
  );
});
test("signed CV links are bound to account, file, expiry and signature", () => {
  const link = careerFileToken("account", "file");
  assert.doesNotThrow(() =>
    checkCareerFileToken("account", "file", String(link.expires), link.token),
  );
  for (const [account, id, expiry, token] of [
    ["other", "file", link.expires, link.token],
    ["account", "other", link.expires, link.token],
    ["account", "file", Date.now() - 1, link.token],
    ["account", "file", link.expires, "0".repeat(64)],
  ])
    assert.throws(() =>
      checkCareerFileToken(
        String(account),
        String(id),
        String(expiry),
        String(token),
      ),
    );
});
test("recommendations expose honest reasons and ignore sensitive candidate attributes", () => {
  const jobs = [
    {
      id: "1",
      title: "React developer",
      location: "Huế",
      description: "TypeScript",
      details: { skills: "React", currency: "VND", salaryMax: 20000000 },
    },
  ];
  const profile = {
    skills: "React",
    desiredLocation: "Huế",
    desiredSalary: "15000000",
  };
  const result = matchCareerJobs(jobs, profile);
  assert.ok(result[0].match_reasons.length >= 2);
  assert.ok(!("score" in result[0]));
  assert.deepEqual(
    result,
    matchCareerJobs(jobs, {
      ...profile,
      birthDate: "2000-01-01",
      gender: "female",
      maritalStatus: "single",
    }),
  );
  assert.equal(matchCareerJobs(jobs, { skills: "Unrelated" }).length, 0);
});

test("CV policy reports the same configured size enforced during validation", () => {
  const previous = process.env.CAREER_CV_MAX_BYTES;
  try {
    process.env.CAREER_CV_MAX_BYTES = "1024";
    assert.equal(careerCvPolicy().maxBytes, 1024);
    assert.throws(() =>
      validateCareerFile(Buffer.alloc(1025), "application/pdf", "CV"),
    );
    process.env.CAREER_CV_MAX_BYTES = "10485760";
    assert.equal(careerCvPolicy().maxBytes, 0);
    assert.throws(() =>
      validateCareerFile(
        Buffer.from("%PDF-1.4\n%%EOF"),
        "application/pdf",
        "CV",
      ),
    );
  } finally {
    if (previous === undefined) delete process.env.CAREER_CV_MAX_BYTES;
    else process.env.CAREER_CV_MAX_BYTES = previous;
  }
});
