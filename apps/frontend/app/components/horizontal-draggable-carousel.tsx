"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

/** Touch dùng cuộn tự nhiên; Pointer Events thêm thao tác kéo chuột và bút. */
export function HorizontalDraggableCarousel({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  const viewport = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; x: number; scroll: number } | null>(null);
  const moved = useRef(false);
  const [ends, setEnds] = useState({ start: true, end: true });
  const [pages, setPages] = useState({ count: 1, current: 0 });
  const update = useCallback(() => {
    const el = viewport.current;
    if (el) {
      setEnds({
        start: el.scrollLeft <= 2,
        end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2,
      });
      const card =
        el.firstElementChild?.getBoundingClientRect().width || el.clientWidth;
      const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0;
      const count = Math.max(
        1,
        el.children.length -
          Math.round((el.clientWidth + gap) / (card + gap)) +
          1,
      );
      setPages({
        count,
        current: Math.round(
          (el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)) *
            (count - 1),
        ),
      });
    }
  }, []);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    const mutations = new MutationObserver(() => {
      for (const child of el.children) observer.observe(child);
      update();
    });
    mutations.observe(el, { childList: true });
    update();
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [update]);
  function scroll(direction: number) {
    const el = viewport.current;
    el?.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className={`hub-carousel ${className}`}>
      <div className="hub-carousel-controls" hidden={ends.start && ends.end}>
        <button
          type="button"
          aria-label={`${label}: trước`}
          aria-controls={id}
          disabled={ends.start}
          onClick={() => scroll(-1)}
        >
          ←
        </button>
        <button
          type="button"
          aria-label={`${label}: tiếp theo`}
          aria-controls={id}
          disabled={ends.end}
          onClick={() => scroll(1)}
        >
          →
        </button>
      </div>
      <section
        id={id}
        className="hub-carousel-track"
        ref={viewport}
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Vùng cuộn cần nhận focus để điều hướng Arrow/Home/End.
        tabIndex={0}
        onScroll={update}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            if (event.key === "Home" || event.key === "End")
              event.currentTarget.scrollTo({
                left:
                  event.key === "Home" ? 0 : event.currentTarget.scrollWidth,
                behavior: "instant",
              });
            else scroll(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.pointerType === "touch" || event.button !== 0) return;
          event.preventDefault();
          moved.current = false;
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            scroll: event.currentTarget.scrollLeft,
          };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          if (!(event.buttons & 1)) {
            drag.current = null;
            return;
          }
          const delta = event.clientX - start.x;
          if (!moved.current && Math.abs(delta) < 6) return;
          moved.current = true;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.dataset.dragging = "true";
          event.currentTarget.scrollLeft = start.scroll - delta;
        }}
        onPointerUp={(event) => {
          drag.current = null;
          delete event.currentTarget.dataset.dragging;
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={(event) => {
          drag.current = null;
          moved.current = false;
          delete event.currentTarget.dataset.dragging;
        }}
        onPointerLeave={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId))
            drag.current = null;
        }}
        onLostPointerCapture={(event) => {
          drag.current = null;
          delete event.currentTarget.dataset.dragging;
        }}
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
          }
        }}
      >
        {children}
      </section>
      {pages.count > 1 && (
        <nav className="hub-carousel-dots" aria-label={`${label}: chọn vị trí`}>
          {Array.from({ length: pages.count }, (_, index) => index).map(
            (page) => (
              <button
                key={page}
                type="button"
                aria-label={`${label}: vị trí ${page + 1}`}
                aria-current={pages.current === page ? "true" : undefined}
                onClick={() => {
                  const el = viewport.current;
                  if (el)
                    el.scrollTo({
                      left:
                        ((el.scrollWidth - el.clientWidth) * page) /
                        Math.max(1, pages.count - 1),
                      behavior: window.matchMedia(
                        "(prefers-reduced-motion: reduce)",
                      ).matches
                        ? "instant"
                        : "smooth",
                    });
                }}
              />
            ),
          )}
        </nav>
      )}
    </div>
  );
}
