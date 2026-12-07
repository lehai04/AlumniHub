/**
 * VAI TRÒ: Thanh điều hướng của website công khai.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { publicNavigation } from "../../lib/danh-muc-trang-cong-khai";

export function PublicNav({ unit = false }: { unit?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const mobile = window.matchMedia("(max-width: 960px)");
    const previousOverflow = document.body.style.overflow;
    if (mobile.matches) document.body.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => {
      if (mobile.matches) navigation.current?.querySelector("a")?.focus();
    });
    const closeOnDesktop = () => {
      if (!mobile.matches) setOpen(false);
    };
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !navigation.current?.contains(event.target) &&
        !button.current?.contains(event.target)
      )
        setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
      if (event.key === "Tab" && mobile.matches) {
        const header = button.current?.closest("header");
        const controls = Array.from(
          header?.querySelectorAll<HTMLElement>("a[href], button") ?? [],
        ).filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    mobile.addEventListener("change", closeOnDesktop);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      mobile.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  return (
    <>
      <button
        ref={button}
        type="button"
        className="public-menu-toggle"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        aria-controls="public-navigation"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d={open ? "m6 6 12 12M6 18 18 6" : "M4 6h16M4 12h16M4 18h16"} />
        </svg>
        <span>Menu</span>
      </button>
      <nav
        ref={navigation}
        id="public-navigation"
        className="main-nav"
        data-open={open}
        aria-label="Điều hướng chính"
      >
        <div className="public-nav-intro">
          <span>Alumni Hub</span>
          <p>Tiếp nối hành trình Văn Lang</p>
        </div>
        {publicNavigation
          .filter(({ href }) => !unit || href !== "/alumni-card")
          .map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
              >
                {label}
                <svg
                  className="public-nav-chevron"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </Link>
            );
          })}
      </nav>
    </>
  );
}
