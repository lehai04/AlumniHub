"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { NotificationInbox } from "../../lib/viec-lam";
import { CareerIcon } from "./career/bieu-tuong-viec-lam";
import { NotificationContent } from "./notifications/danh-sach-thong-bao";
import { useNotifications } from "./notifications/dung-thong-bao";

export function HeaderNotifications({
  signedIn,
  enabled,
  initialInbox,
}: {
  signedIn: boolean;
  enabled: boolean;
  initialInbox: NotificationInbox | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const id = useId();
  const inbox = useNotifications(enabled, initialInbox);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (params.get("notifications") === "1") {
      if (window.matchMedia("(max-width: 600px)").matches)
        router.replace("/career/notifications");
      else setOpen(true);
    }
  }, [params, router]);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const focus = (e: FocusEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const navigate = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    document.addEventListener("focusin", focus);
    window.addEventListener("alumni-notifications-navigate", navigate);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      document.removeEventListener("focusin", focus);
      window.removeEventListener("alumni-notifications-navigate", navigate);
    };
  }, [open]);
  return (
    <div className="header-notifications" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="header-notification-trigger"
        aria-label={`Thông báo${inbox.data.unreadCount ? `, ${inbox.data.unreadCount} chưa đọc` : ""}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (window.matchMedia("(max-width: 600px)").matches) {
            router.push(
              signedIn
                ? "/career/notifications"
                : "/account?next=%2Fcareer%2Fnotifications",
            );
            return;
          }
          setOpen(!open);
        }}
      >
        <CareerIcon name="bell" />
        {inbox.data.unreadCount > 0 && (
          <span className="header-notification-count" aria-hidden="true">
            {inbox.data.unreadCount > 99 ? "99+" : inbox.data.unreadCount}
          </span>
        )}
      </button>
      <section
        ref={panel}
        className="header-notification-panel notification-dropdown"
        id={id}
        aria-label="Thông báo"
        data-open={open}
        aria-hidden={!open}
        inert={!open}
      >
        {open && (
          <NotificationContent
            inbox={inbox}
            signedIn={signedIn}
            close={close}
          />
        )}
      </section>
    </div>
  );
}
