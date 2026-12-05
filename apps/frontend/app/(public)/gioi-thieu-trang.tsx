/**
 * VAI TRÒ: Phần giới thiệu dùng chung cho các trang công khai.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */

import {
  type PublicPage,
  publicPages,
} from "../../lib/danh-muc-trang-cong-khai";
import { readPageIntro } from "../../lib/noi-dung-cong-khai";
import { SectionBanner } from "./banner-gioi-thieu";

export async function PageIntro({
  page,
}: {
  page: PublicPage;
  presentation?: "cover" | "poster";
}) {
  const { title, description, image, alt, linkUrl, linkLabel } =
    await readPageIntro(page);
  return (
    <SectionBanner
      title={title}
      description={description}
      eyebrow={`Văn Lang Alumni · ${publicPages[page].label}`}
      image={image || "/images/dung-chung/banner-van-lang.jpg"}
      alt={alt || "Cộng đồng cựu sinh viên Văn Lang"}
      actions={
        linkUrl && linkLabel ? (
          <a className="button" href={linkUrl}>
            {linkLabel} <span aria-hidden="true">→</span>
          </a>
        ) : undefined
      }
    />
  );
}
