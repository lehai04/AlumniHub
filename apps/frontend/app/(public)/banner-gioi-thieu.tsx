/**
 * VAI TRÒ: Banner ảnh, tiêu đề và hành động đầu trang.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";
import type { ReactNode } from "react";
import "./banner-gioi-thieu.css";

export function SectionBanner({
  title,
  description,
  eyebrow,
  image,
  alt = "",
  actions,
  caption,
  headingId,
  priority = true,
}: {
  title: ReactNode;
  description?: string;
  eyebrow: string;
  image: string;
  alt?: string;
  actions?: ReactNode;
  caption?: string;
  headingId?: string;
  priority?: boolean;
}) {
  return (
    <header className="section-banner">
      <div className="section-banner-copy">
        <p className="section-banner-eyebrow">
          <span aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 id={headingId}>{title}</h1>
        {description && (
          <p className="section-banner-description">{description}</p>
        )}
        {actions && <div className="section-banner-actions">{actions}</div>}
      </div>
      <div className="section-banner-media">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="100vw"
          preload={priority}
          unoptimized
        />
        {caption && <span className="section-banner-caption">{caption}</span>}
      </div>
    </header>
  );
}
