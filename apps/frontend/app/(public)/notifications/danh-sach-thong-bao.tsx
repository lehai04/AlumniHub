"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type {
  CareerNotification,
  NotificationInbox,
} from "../../../lib/viec-lam";
import { CareerIcon } from "../career/bieu-tuong-viec-lam";
import { notificationDestination } from "./dich-thong-bao";
import { type NotificationFilter, useNotifications } from "./dung-thong-bao";
import "./thong-bao.css";

export function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  );
}
export function relativeTime(date: string, now: number) {
  const elapsed = Math.max(0, now - new Date(date).getTime());
  if (elapsed < 60000) return "Vừa xong";
  if (elapsed < 3600000) return `${Math.floor(elapsed / 60000)} phút trước`;
  if (elapsed < 86400000) return `${Math.floor(elapsed / 3600000)} giờ trước`;
  if (elapsed < 172800000) return "Hôm qua";
  if (elapsed < 604800000)
    return `${Math.floor(elapsed / 86400000)} ngày trước`;
  return new Date(date).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
}
const icons = {
  reaction: "heart",
  comment: "message",
  reply: "reply",
  share: "share",
  repost: "repeat",
  tag: "user",
  post: "file",
  card: "card",
  job: "briefcase",
  event: "calendar",
  system: "bell",
} as const;

function NotificationRow({
  item,
  now,
  busy,
  action,
  onUnavailable,
}: {
  item: CareerNotification;
  now: number;
  busy: boolean;
  action: ReturnType<typeof useNotifications>["action"];
  onUnavailable: (message: string) => void;
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [opening, setOpening] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setMenu(false);
        ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    ref.current?.addEventListener("keydown", handleEscape);
    const node = ref.current;
    return () => {
      document.removeEventListener("pointerdown", close);
      node?.removeEventListener("keydown", handleEscape);
    };
  }, [menu]);
  async function visit(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
      void action("read", item.id);
      return;
    }
    e.preventDefault();
    if (opening || busy) return;
    setOpening(true);
    try {
      // Luôn lưu trên backend, kể cả khi trạng thái của tab hiện tại đã cũ.
      if (!(await action("read", item.id))) return;
      if (!(await notificationDestination(item.href))) {
        onUnavailable(
          "Nội dung đã bị xóa, không còn khả dụng hoặc bạn không có quyền xem.",
        );
        return;
      }
      router.push(item.href);
      window.dispatchEvent(new Event("alumni-notifications-navigate"));
    } catch {
      onUnavailable("Chưa mở được nội dung. Vui lòng thử lại sau.");
    } finally {
      setOpening(false);
    }
  }
  const icon = icons[item.kind ?? "system"];
  const exact = new Date(item.created_at).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
  return (
    <li
      className={`notification-row${item.read_at ? "" : " is-unread"}`}
      data-notification-id={item.id}
    >
      <Link
        href={item.href}
        prefetch={false}
        className="notification-row-link"
        onClick={visit}
        onAuxClick={(event) => {
          if (event.button === 1) void action("read", item.id);
        }}
        aria-busy={opening}
      >
        <span className="notification-avatar" aria-hidden="true">
          {item.actor?.avatar ? (
            <Image
              src={item.actor.avatar}
              alt=""
              width={44}
              height={44}
              unoptimized
            />
          ) : item.actor ? (
            <span>
              {item.actor.name
                .trim()
                .split(/\s+/)
                .slice(-2)
                .map((p) => p[0])
                .join("")}
            </span>
          ) : (
            <CareerIcon name={icon} />
          )}
          {item.actor && (
            <span className="notification-avatar-badge">
              <CareerIcon name={icon} />
            </span>
          )}
        </span>
        <span className="notification-copy">
          <span className="notification-title">{item.title}</span>
          {item.body && <span className="notification-body">{item.body}</span>}
          <time dateTime={item.created_at} title={exact}>
            {now ? relativeTime(item.created_at, now) : ""}
          </time>
        </span>
      </Link>
      <div className="notification-row-controls" ref={ref}>
        <span
          className="notification-unread-dot"
          role="img"
          aria-label={item.read_at ? undefined : "Chưa đọc"}
          hidden={!!item.read_at}
        />
        <button
          type="button"
          className="notification-icon-button notification-row-more"
          aria-label={`Tùy chọn: ${item.title}`}
          aria-expanded={menu}
          aria-haspopup="menu"
          onClick={() => setMenu(!menu)}
        >
          <MoreIcon />
        </button>
        {menu && (
          <div className="notification-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={async () => {
                await action(item.read_at ? "unread" : "read", item.id);
                setMenu(false);
              }}
            >
              {item.read_at ? "Đánh dấu chưa đọc" : "Đánh dấu đã đọc"}
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={async () => {
                await action("delete", item.id);
                setMenu(false);
              }}
            >
              Xóa thông báo
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export function NotificationContent({
  inbox,
  full = false,
  signedIn = true,
  close,
}: {
  inbox: ReturnType<typeof useNotifications>;
  full?: boolean;
  signedIn?: boolean;
  close?: () => void;
}) {
  const {
    data,
    filter,
    setFilter,
    loading,
    loadingMore,
    busy,
    error,
    refresh,
    action,
    savePreferences,
  } = inbox;
  const [options, setOptions] = useState(false);
  const [settings, setSettings] = useState(false);
  const [now, setNow] = useState(0);
  const [targetMessage, setTargetMessage] = useState("");
  const optionsRoot = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!options) return;
    const outside = (e: PointerEvent) => {
      if (!optionsRoot.current?.contains(e.target as Node)) setOptions(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOptions(false);
        optionsRoot.current
          ?.querySelector<HTMLButtonElement>("button")
          ?.focus();
      }
    };
    const node = optionsRoot.current;
    node?.addEventListener("keydown", handleEscape);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      node?.removeEventListener("keydown", handleEscape);
    };
  }, [options]);
  useEffect(() => {
    if (
      !full ||
      !data.nextCursor ||
      loading ||
      loadingMore ||
      error ||
      !end.current
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void refresh(data.nextCursor ?? undefined);
      },
      { rootMargin: "100px" },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [full, data.nextCursor, loading, loadingMore, error, refresh]);
  const tabs: [NotificationFilter, string][] = [
    ["all", "Tất cả"],
    ["unread", "Chưa đọc"],
    ["interactions", "Tương tác"],
    ["system", "Hệ thống"],
  ];
  const groups = [
    {
      label: "Mới",
      items: data.items.filter(
        (i) => !i.read_at || now - new Date(i.created_at).getTime() < 86400000,
      ),
    },
    {
      label: "Trước đó",
      items: data.items.filter(
        (i) => i.read_at && now - new Date(i.created_at).getTime() >= 86400000,
      ),
    },
  ];
  const Title = full ? "h1" : "h2";
  return (
    <div
      className={`notification-content${full ? " notification-content-full" : ""}`}
    >
      <header className="notification-heading">
        {full && (
          <Link
            href="/career"
            className="notification-icon-button notification-back"
            aria-label="Quay lại"
          >
            <span aria-hidden="true">←</span>
          </Link>
        )}
        <Title>
          Thông báo
          {data.unreadCount > 0 && (
            <span
              className="notification-heading-count"
              role="img"
              aria-label={`${data.unreadCount} chưa đọc`}
            >
              {data.unreadCount}
            </span>
          )}
        </Title>
        <div className="notification-heading-actions" ref={optionsRoot}>
          {signedIn && (
            <>
              <button
                className="notification-icon-button"
                type="button"
                aria-label="Tùy chọn thông báo"
                aria-haspopup="menu"
                aria-expanded={options}
                onClick={() => setOptions(!options)}
              >
                <MoreIcon />
              </button>
              {options && (
                <div className="notification-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={busy || !data.unreadCount}
                    onClick={() => {
                      void action("all");
                      setOptions(false);
                    }}
                  >
                    Đánh dấu tất cả đã đọc
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSettings(true);
                      setOptions(false);
                    }}
                  >
                    Cài đặt thông báo
                  </button>
                </div>
              )}
            </>
          )}
          {!full && (
            <button
              type="button"
              className="notification-icon-button"
              onClick={close}
              aria-label="Đóng thông báo"
            >
              <CareerIcon name="close" />
            </button>
          )}
        </div>
      </header>
      {signedIn && (
        <fieldset className="notification-filters" aria-label="Lọc thông báo">
          {tabs.map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={filter === value}
              onClick={() => {
                setFilter(value);
                setSettings(false);
              }}
            >
              {label}
            </button>
          ))}
          {full && (
            <button
              type="button"
              aria-pressed={filter === "read"}
              onClick={() => setFilter("read")}
            >
              Đã đọc
            </button>
          )}
        </fieldset>
      )}
      {settings && (
        <section
          className="notification-settings"
          aria-label="Cài đặt thông báo"
        >
          <div>
            <h3>Cài đặt thông báo</h3>
            <button
              className="notification-icon-button"
              type="button"
              aria-label="Đóng cài đặt"
              onClick={() => setSettings(false)}
            >
              <CareerIcon name="close" />
            </button>
          </div>
          <p>
            Chọn nhóm thông báo hiển thị trong hộp thư và số đếm trên chuông.
          </p>
          {(
            [
              ["interactions", "Thông báo tương tác"],
              ["system", "Thông báo hệ thống"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <span>{label}</span>
              <input
                type="checkbox"
                checked={data.preferences[key]}
                disabled={busy}
                onChange={(e) =>
                  void savePreferences({
                    ...data.preferences,
                    [key]: e.target.checked,
                  })
                }
              />
            </label>
          ))}
        </section>
      )}
      {targetMessage && (
        <p className="notification-error" role="status">
          {targetMessage}
        </p>
      )}
      <div className="notification-scroll" aria-busy={loading || loadingMore}>
        {!signedIn ? (
          <div className="notification-empty">
            <CareerIcon name="bell" />
            <h3>Đăng nhập để xem thông báo</h3>
            <p>Những cập nhật dành cho bạn được lưu tại đây.</p>
            <Link href="/account" onClick={close}>
              Đăng nhập
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="notification-error" role="alert">
                <p>{error}</p>
                <button
                  type="button"
                  disabled={loading || busy}
                  onClick={() => void refresh()}
                >
                  Thử lại
                </button>
              </div>
            )}
            {loading ? (
              <div
                className="notification-skeleton"
                role="status"
                aria-label="Đang tải thông báo"
              >
                {[0, 1, 2].map((i) => (
                  <div key={i}>
                    <span />
                    <div>
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                ))}
              </div>
            ) : data.items.length ? (
              groups
                .filter((g) => g.items.length)
                .map((g) => (
                  <section
                    className="notification-group"
                    key={g.label}
                    aria-label={g.label}
                  >
                    <h3>{g.label}</h3>
                    <ul>
                      {g.items.map((item) => (
                        <NotificationRow
                          key={item.id}
                          item={item}
                          now={now}
                          busy={busy}
                          action={action}
                          onUnavailable={setTargetMessage}
                        />
                      ))}
                    </ul>
                  </section>
                ))
            ) : (
              !error && (
                <div className="notification-empty">
                  <CareerIcon name={filter === "unread" ? "check" : "bell"} />
                  <h3>
                    {filter === "unread"
                      ? "Bạn đã đọc tất cả thông báo."
                      : filter === "all"
                        ? "Bạn chưa có thông báo nào."
                        : "Không có thông báo trong mục này."}
                  </h3>
                  {filter === "all" && (
                    <p>Những cập nhật mới sẽ xuất hiện tại đây.</p>
                  )}
                </div>
              )
            )}
            {full && data.nextCursor && (
              <div ref={end} className="notification-load-more">
                <button
                  type="button"
                  disabled={loadingMore || busy}
                  onClick={() => void refresh(data.nextCursor ?? undefined)}
                >
                  {loadingMore ? "Đang tải…" : "Tải thêm thông báo"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {!full && signedIn && (
        <footer className="notification-footer">
          <Link href="/career/notifications" onClick={close}>
            Xem tất cả thông báo
            <CareerIcon name="arrow" />
          </Link>
        </footer>
      )}
    </div>
  );
}

export function NotificationPage({
  initial,
  enabled,
}: {
  initial: NotificationInbox | null;
  enabled: boolean;
}) {
  const inbox = useNotifications(enabled, initial);
  return (
    <section className="notification-page">
      <NotificationContent inbox={inbox} full />
    </section>
  );
}
