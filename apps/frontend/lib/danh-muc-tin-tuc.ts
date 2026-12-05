/**
 * VAI TRÒ: Nhãn bài tin, bộ lọc và đường dẫn phân trang.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { NewsItem } from "./tin-tuc";

export const newsTopics = [
  "Cộng đồng Alumni",
  "Hoạt động kết nối",
  "Câu chuyện Alumni",
  "Hợp tác doanh nghiệp",
];

export function normalizeNewsSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLocaleLowerCase("vi")
    .trim()
    .replace(/\s+/g, " ");
}

export function filterNews(articles: NewsItem[], query: string, tag: string) {
  const words = normalizeNewsSearch(query).split(" ").filter(Boolean);
  return articles.filter(
    (article) =>
      (!tag || article.tags?.includes(tag)) &&
      words.every((word) => normalizeNewsSearch(article.title).includes(word)),
  );
}

export function newsCatalogUrl(query = "", tag = "", page = 1) {
  const params = new URLSearchParams({ view: "all" });
  if (query) params.set("q", query);
  if (tag) params.set("tag", tag);
  if (page > 1) params.set("page", String(page));
  return `/news?${params}`;
}
