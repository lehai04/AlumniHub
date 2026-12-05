/**
 * VAI TRÒ: Kết nối, theo dõi và tương tác với bài viết.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import "./thao-tac-tuong-tac.css";

export function ActionError({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <span className="community-action-error" role="alert">
      <span>
        {message}
        {message === "Phiên đã hết hoặc bạn chưa đăng nhập." && (
          <a
            href={`/account?next=${encodeURIComponent(typeof window === "undefined" ? "/community" : window.location.pathname + window.location.search)}`}
          >
            Đăng nhập lại
          </a>
        )}
      </span>
      <button type="button" aria-label="Đóng thông báo" onClick={onClose}>
        <FeedIcon name="close" />
      </button>
    </span>
  );
}

export function CommunityAction({
  endpoint,
  method = "POST",
  body = {},
  children,
  confirm,
  pressed,
}: {
  endpoint: string;
  method?: string;
  body?: Record<string, unknown>;
  children: ReactNode;
  confirm?: string;
  pressed?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function act() {
    if (busy || (confirm && !window.confirm(confirm))) return;
    setBusy(true);
    setMessage("");
    const error = await mutate(endpoint, method, body);
    setMessage(error ?? "");
    setBusy(false);
    if (!error) router.refresh();
  }
  return (
    <span className="community-action">
      <button
        type="button"
        className="button button-outline"
        aria-pressed={pressed}
        disabled={busy}
        onClick={act}
      >
        {busy ? "Đang xử lý…" : children}
      </button>
      <ActionError message={message} onClose={() => setMessage("")} />
    </span>
  );
}
export function CommunityForm({
  endpoint,
  method = "POST",
  children,
  label = "Gửi",
  fixed = {},
  success = "Đã lưu thay đổi.",
}: {
  endpoint: string;
  method?: string;
  children: ReactNode;
  label?: string;
  fixed?: Record<string, unknown>;
  success?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const element = event.currentTarget;
    const data = Object.fromEntries(new FormData(element));
    setBusy(true);
    const error = await mutate(endpoint, method, { ...data, ...fixed });
    setMessage(error ?? success);
    setBusy(false);
    if (!error) {
      element.reset();
      router.refresh();
    }
  }
  return (
    <form onSubmit={submit} className="community-form">
      {children}
      <button type="submit" className="button button-primary" disabled={busy}>
        {busy ? "Đang xử lý…" : label}
      </button>
      <output aria-live="polite">{message}</output>
    </form>
  );
}
export function SharePost({ id }: { id: string }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 3500);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <span className="community-action">
      <button
        className="button button-outline"
        type="button"
        onClick={async () => {
          setMessage("");
          setStatus("");
          const url = new URL(`/community/posts/${id}`, window.location.origin)
            .href;
          try {
            if (typeof navigator.share === "function") {
              await navigator.share({ url });
              setStatus("Đã chia sẻ");
            } else {
              await navigator.clipboard.writeText(url);
              setStatus("Đã sao chép");
            }
          } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError"))
              setMessage(
                "Chưa chia sẻ được. Bạn có thể sao chép địa chỉ trang bài viết.",
              );
          }
        }}
      >
        <FeedIcon name={status ? "check" : "arrow"} /> {status || "Chia sẻ"}
      </button>
      <ActionError message={message} onClose={() => setMessage("")} />
    </span>
  );
}
