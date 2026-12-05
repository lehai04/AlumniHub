/**
 * VAI TRÒ: Kiểm tra tìm kiếm, nhãn và phân trang tin tức.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filterNews,
  newsCatalogUrl,
} from "../apps/frontend/lib/danh-muc-tin-tuc.ts";

const articles = [
  {
    slug: "one",
    title: "Kết nối cộng đồng Văn Lang",
    summary: "",
    cover: null,
    published_at: "2026-01-01",
    tags: ["Cộng đồng Alumni"],
  },
  {
    slug: "two",
    title: "Đồng hành cùng doanh nghiệp",
    summary: "Văn Lang",
    cover: null,
    published_at: "2026-01-02",
    tags: ["Hợp tác doanh nghiệp"],
  },
  {
    slug: "three",
    title: "VĂN LANG: câu chuyện trở về",
    summary: "",
    cover: null,
    published_at: "2026-01-03",
  },
];
test("search supports Vietnamese accents, case, repeated spaces and combined tags", () => {
  assert.equal(filterNews(articles, "  VAN   lang ", "").length, 2);
  assert.equal(
    filterNews(articles, "dong hanh", "Hợp tác doanh nghiệp")[0].slug,
    "two",
  );
  assert.equal(
    filterNews(articles, "Văn Lang", "Hợp tác doanh nghiệp").length,
    0,
  );
  assert.equal(filterNews(articles, "", "Cộng đồng Alumni").length, 1);
  assert.equal(filterNews(articles, "", "").length, 3);
});
test("pagination URLs retain escaped query and tag, and omit page on reset", () => {
  const url = new URL(
    newsCatalogUrl("Văn & Lang", "Hợp tác doanh nghiệp", 2),
    "https://example.test",
  );
  assert.equal(url.searchParams.get("q"), "Văn & Lang");
  assert.equal(url.searchParams.get("tag"), "Hợp tác doanh nghiệp");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(
    new URL(newsCatalogUrl("test", "tag"), url).searchParams.has("page"),
    false,
  );
});
