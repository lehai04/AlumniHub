/**
 * VAI TRÒ: Đọc nguồn tin tức và sự kiện đã công bố.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { cache } from "react";
import { type Event, readBackend } from "./ket-noi-may-chu";
import type { NewsItem } from "./tin-tuc";

// Dùng chung dữ liệu trong một lượt render, kể cả khi metadata cũng cần đọc.
export const readNews = cache(async (): Promise<NewsItem[]> => {
  const response = await readBackend("/api/news");
  if (!response.ok) throw new Error("News endpoint unavailable");
  return response.json();
});

export const readEvents = cache(async (): Promise<Event[]> => {
  const response = await readBackend("/api/events");
  if (!response.ok) throw new Error("Events endpoint unavailable");
  return response.json();
});
