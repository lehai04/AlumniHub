/**
 * VAI TRÒ: Kiểm thử: dữ liệu và quy tắc quản lý nội dung trang chủ.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pool } from "pg";
import { homepageStore } from "../src/noi-dung-trang-chu.ts";

test("rejects executable and protocol-relative career links before saving CMS content", async () => {
  let writes = 0;
  const store = homepageStore({
    query: async () => {
      writes++;
      return { rowCount: 1, rows: [{ revision: 1 }] };
    },
  } as unknown as Pool);
  for (const url of [
    "javascript:alert(1)",
    "data:text/html,test",
    "//external.example",
  ]) {
    await assert.rejects(
      () => store.save({ revision: 0, content: { career1Url: url } }),
      { message: "invalid_page_link", status: 400 },
    );
  }
  assert.equal(writes, 0);
  await store.save({
    revision: 0,
    content: { career1Url: "/career?tab=recruit" },
  });
  await store.save({
    revision: 0,
    content: { career1Url: "https://ejob.vlu.edu.vn/" },
  });
  assert.equal(writes, 2);
});

test("news drafts validate author, tags and supplemental links before writing", async () => {
  const saved: string[] = [];
  const store = homepageStore(
    {
      query: async (_sql: string, values: unknown[]) => {
        saved.push(String(values[0]));
        return { rowCount: 1, rows: [{ revision: 1 }] };
      },
    } as unknown as Pool,
    "example",
    "news",
  );
  const content = {
    title: "Bài tin",
    summary: "Tóm tắt",
    body: "Nội dung",
    author: "Tác giả",
    tags: " Cộng đồng Alumni , Cộng đồng Alumni ",
    linkLabel: "",
    linkUrl: "",
  };
  for (const extra of [
    { author: "x".repeat(121) },
    { tags: Array(9).fill("tag").join(",") },
    { tags: "x".repeat(49) },
    { linkUrl: "javascript:alert(1)", linkLabel: "Mở" },
    { linkUrl: "/news" },
  ]) {
    await assert.rejects(
      store.save({ revision: 0, content: { ...content, ...extra } }),
      { status: 400 },
    );
  }
  assert.equal(saved.length, 0);
  await store.save({ revision: 0, content });
  assert.equal(JSON.parse(saved[0]).tags, "Cộng đồng Alumni");
});
