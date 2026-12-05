"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { SessionForm } from "../components/bieu-mau-dang-nhap";
import { CareerIcon } from "./career/bieu-tuong-viec-lam";

export function HeaderAccountMenu({
  signedIn,
  unit = false,
  children,
}: {
  signedIn: boolean;
  unit?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent | FocusEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);
  if (!signedIn)
    return (
      <Link
        className="header-member"
        href="/account"
        aria-label="Đăng nhập tài khoản Alumni"
      >
        {children}
      </Link>
    );
  return (
    <div className="header-account-dropdown" ref={root}>
      <button
        className="header-member header-member-trigger"
        type="button"
        ref={trigger}
        aria-label="Menu tài khoản"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        {children}
        <svg
          className="header-member-chevron"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="m4 6 4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <nav
        className="header-account-menu"
        id={panelId}
        aria-label="Tài khoản cá nhân"
        data-open={open}
        aria-hidden={!open}
        inert={!open}
      >
        {unit ? (
          <>
            <Link href="/giving/manage" onClick={() => setOpen(false)}>
              <CareerIcon name="file" />
              Đồng hành & Tài trợ
            </Link>
            <SessionForm signedIn portal="unit" />
          </>
        ) : (
          <>
            <Link href="/career?tab=profile" onClick={() => setOpen(false)}>
              <CareerIcon name="user" />
              Hồ sơ cá nhân
            </Link>
            <Link href="/alumni-card" onClick={() => setOpen(false)}>
              <CareerIcon name="file" />
              Thẻ Alumni
            </Link>
            <SessionForm signedIn />
            <Link href="/giving/mine" onClick={() => setOpen(false)}>
              <CareerIcon name="file" />
              Tài trợ của tôi
            </Link>
          </>
        )}
      </nav>
    </div>
  );
}
