/**
 * VAI TRÒ: Chỉ dẫn lập chỉ mục trong khu vực ..
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { indexedSiteOrigin } from "../lib/toi-uu-tim-kiem";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const origin = indexedSiteOrigin();
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(origin && { sitemap: `${origin}/sitemap.xml` }),
  };
}
