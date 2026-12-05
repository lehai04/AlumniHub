/**
 * VAI TRÒ: Danh sách URL cho công cụ tìm kiếm trong khu vực ..
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { publicNavigation } from "../lib/danh-muc-trang-cong-khai";
import { type Event, readBackend } from "../lib/ket-noi-may-chu";
import type { NewsItem } from "../lib/tin-tuc";
import { indexedSiteOrigin } from "../lib/toi-uu-tim-kiem";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = indexedSiteOrigin();
  if (!origin) return [];

  const [newsResponse, eventsResponse] = await Promise.all([
    readBackend("/api/news"),
    readBackend("/api/events"),
  ]);
  if (!newsResponse.ok || !eventsResponse.ok)
    throw new Error("Cannot load published entries for sitemap");
  const [news, events]: [NewsItem[], Event[]] = await Promise.all([
    newsResponse.json(),
    eventsResponse.json(),
  ]);
  return [
    { url: `${origin}/` },
    ...publicNavigation
      .filter(({ href }) => !href.includes("#"))
      .map(({ href }) => ({ url: `${origin}${href}` })),
    ...news.map(({ slug }) => ({ url: `${origin}/news/${slug}` })),
    ...events.map(({ slug }) => ({ url: `${origin}/events/${slug}` })),
  ];
}
