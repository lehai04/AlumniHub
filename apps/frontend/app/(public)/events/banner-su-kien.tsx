/**
 * VAI TRÒ: Phần giới thiệu nổi bật của trang sự kiện.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import Link from "next/link";
import { useState } from "react";
import { SectionBanner } from "../banner-gioi-thieu";
import { EventIcon } from "./bieu-tuong-su-kien";

type Slide = {
  id: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  href: string;
  label: string;
};
export function EventHero({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0);
  // Đổi tab có thể làm danh sách banner ngắn lại; vẫn giữ một banner hiển thị.
  const current = Math.min(active, slides.length - 1);
  return (
    <section
      className="events-hero"
      aria-label="Hoạt động cộng đồng Alumni"
      aria-roledescription="trình chiếu"
    >
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className="events-hero-slide"
          data-active={current === index}
          aria-hidden={current !== index}
          inert={current !== index}
        >
          <SectionBanner
            eyebrow="Văn Lang Alumni · Sự kiện"
            title={slide.title}
            description={slide.description}
            image={slide.image}
            alt={slide.alt}
            priority={index === 0}
            actions={
              <Link className="button" href={slide.href}>
                {slide.label}
                <EventIcon name="arrow" />
              </Link>
            }
          />
        </div>
      ))}
      {slides.length > 1 && (
        <div className="events-hero-dots">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Banner ${index + 1}: ${slide.title}`}
              aria-pressed={index === current}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
