/**
 * VAI TRÒ: Đọc nội dung biên tập cho khách truy cập.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { cache } from "react";
import { type PublicPage, publicPages } from "./danh-muc-trang-cong-khai";
import { readBackend } from "./ket-noi-may-chu";
import type { Homepage } from "./noi-dung-trang-chu";

export const readPageIntro = cache(async (page: PublicPage) => {
  const response = await readBackend(`/api/pages/${page}`);
  if (!response.ok) throw new Error("Page content unavailable");
  const { content, hero, revision }: Homepage = await response.json();
  const defaults = publicPages[page];
  return {
    title: content.title?.trim() || defaults.title,
    description: content.description ?? defaults.description,
    image: hero
      ? `/api/pages/${page}/image?v=${revision}`
      : "image" in defaults
        ? defaults.image
        : undefined,
    alt: hero ? (content.imageAlt ?? "") : "",
    linkUrl: content.linkUrl,
    linkLabel: content.linkLabel,
  };
});
