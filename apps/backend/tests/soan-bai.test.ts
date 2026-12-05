import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { strToU8, zipSync } from "fflate";
import {
  documentTypes,
  validatePostFile,
} from "../src/kiem-tra-tep-bai-viet.ts";
import { composerInput } from "../src/noi-dung-bo-sung-bai-viet.ts";
import { postInput } from "../src/tuong-tac-cong-dong.ts";

test("composer validates privacy, schedules, poll contents and incompatible backgrounds", () => {
  assert.equal(postInput({ body: "Văn Lang" }).audience, "community");
  assert.throws(
    () => postInput({ body: "x", audience: "public" }),
    /invalid_audience/,
  );
  for (const scheduled_at of [
    "not-a-date",
    new Date(Date.now() - 1000).toISOString(),
    new Date(Date.now() + 367 * 86400000).toISOString(),
  ])
    assert.throws(
      () => postInput({ body: "x", scheduled_at }),
      /invalid_schedule/,
    );
  assert.doesNotThrow(() =>
    composerInput(
      { scheduled_at: new Date(Date.now() - 1000).toISOString() },
      true,
    ),
  );
  for (const options of [
    [],
    ["A"],
    ["A", "a"],
    ["A", " "],
    Array.from({ length: 11 }, (_, i) => String(i)),
  ])
    assert.throws(
      () =>
        postInput({
          extras: {
            poll: { question: "Q", options, days: 7, multiple: false },
          },
        }),
      /invalid_poll|invalid_career_fields/,
    );
  assert.doesNotThrow(() =>
    postInput({
      extras: {
        poll: { question: "Q", options: ["A", "B"], days: 7, multiple: true },
      },
    }),
  );
  assert.throws(
    () => postInput({ body: "x", extras: { tags: ["not-an-id"] } }),
    /invalid_tags/,
  );
  assert.throws(
    () => postInput({ body: "x", links: ["javascript:alert(1)"] }),
    /invalid_link/,
  );
  assert.throws(
    () => postInput({ body: "x", links: ["https://user:pass@example.com"] }),
    /invalid_link/,
  );
  assert.throws(
    () => postInput({ body: "x".repeat(301), extras: { background: "red" } }),
    /background_conflict/,
  );
  assert.throws(
    () =>
      postInput({
        body: "x",
        media_ids: ["00000000-0000-4000-8000-000000000001"],
        extras: { background: "red" },
      }),
    /background_conflict/,
  );
  assert.throws(
    () =>
      postInput({
        extras: {
          background: "red",
          poll: {
            question: "Q",
            options: ["A", "B"],
            days: 7,
            multiple: false,
          },
        },
      }),
    /background_conflict/,
  );
});

test("uploads inspect actual image, GIF, PDF, UTF-8 and Office contents", async () => {
  const jpeg = await readFile(
    new URL("./fixtures/profile.jpg", import.meta.url),
  );
  await validatePostFile(jpeg, "image/jpeg");
  await assert.rejects(
    () => validatePostFile(jpeg, "image/png"),
    /invalid_media_type/,
  );
  await validatePostFile(
    Buffer.from(
      "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      "base64",
    ),
    "image/gif",
  );
  await validatePostFile(Buffer.from("Xin chào Văn Lang"), "text/plain");
  await assert.rejects(
    () => validatePostFile(Buffer.from([0, 1, 255]), "text/plain"),
    /invalid_document/,
  );
  await validatePostFile(
    Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF"),
    "application/pdf",
  );
  await assert.rejects(
    () =>
      validatePostFile(
        Buffer.from("%PDF-1.4\n/JavaScript (alert(1))\n%%EOF"),
        "application/pdf",
      ),
    /invalid_document/,
  );
  for (const [index, entry] of [
    [1, "word/document.xml"],
    [2, "xl/workbook.xml"],
    [3, "ppt/presentation.xml"],
  ] as const) {
    const files = {
      "[Content_Types].xml": strToU8("<Types/>"),
      [entry]: strToU8("<document/>"),
    };
    await validatePostFile(Buffer.from(zipSync(files)), documentTypes[index]);
    await assert.rejects(
      () =>
        validatePostFile(
          Buffer.from(
            zipSync({ ...files, "word/vbaProject.bin": strToU8("macro") }),
          ),
          documentTypes[index],
        ),
      /invalid_document/,
    );
    await assert.rejects(
      () =>
        validatePostFile(
          Buffer.from(
            zipSync({
              ...files,
              "_rels/.rels": strToU8(
                '<Relationship TargetMode="External" Target="file:///secret"/>',
              ),
            }),
          ),
          documentTypes[index],
        ),
      /invalid_document/,
    );
  }
  await assert.rejects(
    () =>
      validatePostFile(
        Buffer.from("renamed malicious file"),
        "application/pdf",
      ),
    /invalid_document/,
  );
});
