/**
 * VAI TRÒ: Kiểm thử: quy tắc nhãn phân loại bài tin.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pool } from "pg";
import { newsStore, newsTags } from "../src/tin-tuc.ts";

test("normalizes and deduplicates news tags without allowing invalid input", () => {
  assert.deepEqual(newsTags([" Cộng  đồng ", "cộng đồng", "Alumni"]), [
    "cộng đồng",
    "Alumni",
  ]);
  assert.deepEqual(newsTags([]), []);
  for (const value of [
    null,
    "tag",
    [1],
    [" "],
    ["x".repeat(49)],
    Array(9).fill("a"),
  ]) {
    assert.throws(() => newsTags(value), { status: 400 });
  }
});

test("updating tags preserves article content and handles missing articles", async () => {
  let found = true;
  const calls: { sql: string; values: unknown[] }[] = [];
  const pool = {
    async query(sql: string, values: unknown[]) {
      calls.push({ sql, values });
      return { rows: found ? [{ slug: "example", tags: values[1] }] : [] };
    },
  } as unknown as Pool;
  const store = newsStore(pool);
  await store.updateTags("example", { tags: [" Alumni "] });
  assert.match(calls[0].sql, /SET tags=\$2 WHERE slug=\$1/);
  assert.deepEqual(calls[0].values, ["example", ["Alumni"]]);
  found = false;
  await assert.rejects(store.updateTags("missing", { tags: [] }), {
    status: 404,
  });
});
