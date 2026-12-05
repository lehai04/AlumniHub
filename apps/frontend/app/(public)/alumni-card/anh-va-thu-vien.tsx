"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import type { HubImage } from "../../../lib/noi-dung-the-alumni";

export function HubImageFrame({
  image,
  className = "",
  priority = false,
  original = false,
}: {
  image?: HubImage;
  className?: string;
  priority?: boolean;
  original?: boolean;
}) {
  const [failed, setFailed] = useState("");
  const style = image
    ? ({
        "--image-x": `${image.x}%`,
        "--image-y": `${image.y}%`,
        "--image-zoom": original ? 1 : image.zoom,
        "--image-fit": original ? "contain" : image.fit,
      } as CSSProperties)
    : undefined;
  return (
    <div className={`hub-image ${className}`} style={style}>
      {image?.src && failed !== image.src ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(max-width: 640px) 92vw, (max-width: 960px) 48vw, 560px"
          unoptimized
          preload={priority}
          onError={() => setFailed(image.src)}
        />
      ) : (
        <span className="hub-image-placeholder">
          {image?.src ? "Ảnh đang được cập nhật" : "Hình ảnh sẽ được cập nhật"}
        </span>
      )}
    </div>
  );
}

export function HubLightbox({
  images,
  label,
  date,
  className = "",
  previewLimit,
}: {
  images: HubImage[];
  label: string;
  date?: string;
  className?: string;
  previewLimit?: number;
}) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const heading = useId();
  useEffect(() => {
    if (!open) return;
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, [open]);
  if (!images.length) return <HubImageFrame />;
  function change(delta: number) {
    setIndex((current) => (current + delta + images.length) % images.length);
  }
  return (
    <div className={`hub-gallery ${className}`}>
      {images.slice(0, previewLimit).map((image, item) => (
        <button
          className="hub-gallery-open"
          key={image.src}
          type="button"
          aria-label={`Xem ảnh ${item + 1}: ${image.alt || label}`}
          onClick={() => {
            setIndex(item);
            setOpen(true);
          }}
        >
          <HubImageFrame image={image} />
        </button>
      ))}
      <dialog
        ref={dialog}
        className="hub-lightbox"
        aria-labelledby={heading}
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            change(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {open && (
          <>
            <div className="hub-lightbox-toolbar">
              <h2 id={heading}>
                {label}
                {date && (
                  <small className="hub-lightbox-date">
                    {new Intl.DateTimeFormat("vi-VN", {
                      dateStyle: "long",
                      timeZone: "Asia/Ho_Chi_Minh",
                    }).format(new Date(`${date}T00:00:00+07:00`))}
                  </small>
                )}
              </h2>
              <span>
                {index + 1} / {images.length}
              </span>
              <button
                type="button"
                aria-label="Đóng ảnh"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <div
              className="hub-lightbox-stage"
              onPointerDown={(event) => {
                if (event.pointerType === "touch")
                  swipe.current = { x: event.clientX, y: event.clientY };
              }}
              onPointerUp={(event) => {
                const start = swipe.current;
                swipe.current = null;
                if (!start) return;
                const dx = event.clientX - start.x;
                const dy = event.clientY - start.y;
                if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5)
                  change(dx < 0 ? 1 : -1);
              }}
              onPointerCancel={() => {
                swipe.current = null;
              }}
            >
              <HubImageFrame
                key={images[index].src}
                image={images[index]}
                className="hub-lightbox-image"
                original
              />
            </div>
            <p>{images[index].alt}</p>
            {images.length > 1 && (
              <div className="hub-lightbox-navigation">
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={() => change(-1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Ảnh tiếp theo"
                  onClick={() => change(1)}
                >
                  →
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
