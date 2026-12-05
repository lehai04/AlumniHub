/**
 * VAI TRÒ: Dữ liệu, ảnh và nghiệp vụ tin tức.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { type ItemAssets, itemImagePath } from "./noi-dung-chi-tiet";

export type NewsCover = "community" | "event";

export type NewsItem = ItemAssets & {
  slug: string;
  title: string;
  summary: string;
  cover: NewsCover | null;
  published_at: string;
  tags?: string[];
  author_name?: string | null;
};

export type Article = Omit<NewsItem, "published_at"> & {
  body: string;
  body_format?: "text" | "html";
  published_at: string | null;
  withdrawn_at: string | null;
};

export const covers = {
  community: {
    src: "/images/tin-tuc/anh-cong-dong-alumni.jpg",
    label: "Cộng đồng Alumni",
  },
  event: {
    src: "/images/tin-tuc/anh-hoi-thao-alumni.jpg",
    label: "Hoạt động kết nối",
  },
} satisfies Record<NewsCover, { src: string; label: string }>;

export function newsImage(
  article: Pick<NewsItem, "slug" | "cover"> & ItemAssets,
) {
  return article.uploaded_cover
    ? itemImagePath("news", article.slug, article.content_revision)
    : article.cover
      ? covers[article.cover].src
      : "/images/tin-tuc/anh-bai-viet-mac-dinh.jpg";
}
