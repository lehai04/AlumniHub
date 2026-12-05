/**
 * VAI TRÒ: Thao tác trên dữ liệu việc làm từ giao diện.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import { CareerIcon } from "./bieu-tuong-viec-lam";

export function CareerActionForm({
  endpoint,
  method = "POST",
  children,
  label = "Lưu",
  numbers = [],
  booleans = [],
  dates = [],
}: {
  endpoint: string;
  method?: string;
  children: ReactNode;
  label?: string;
  numbers?: string[];
  booleans?: string[];
  dates?: string[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const input: Record<string, unknown> = {};
    for (const [name, value] of form) {
      const parts = name.split(".");
      if (parts.length === 2) {
        const nested = (input[parts[0]] ?? {}) as Record<string, unknown>;
        nested[parts[1]] = value;
        input[parts[0]] = nested;
      } else input[name] = numbers.includes(name) ? Number(value) : value;
    }
    for (const name of booleans) input[name] = form.get(name) === "on";
    for (const name of dates)
      if (input[name])
        input[name] = new Date(String(input[name])).toISOString();
    setBusy(true);
    const error = await mutate(endpoint, method, input);
    setBusy(false);
    setMessage(error ?? "Đã lưu thay đổi.");
    if (!error) router.refresh();
  }
  return (
    <form className="career-platform-form" onSubmit={submit}>
      {children}
      <button className="button button-primary" type="submit" disabled={busy}>
        {busy ? "Đang xử lý…" : label}
      </button>
      <output aria-live="polite">{message}</output>
    </form>
  );
}
export function CareerActionButton({
  endpoint,
  method = "POST",
  body = {},
  children,
  confirmation,
}: {
  endpoint: string;
  method?: string;
  body?: Record<string, unknown>;
  children: ReactNode;
  confirmation?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <span className="career-action-button">
      <button
        className="button button-outline"
        type="button"
        disabled={busy}
        onClick={async () => {
          if (busy || (confirmation && !window.confirm(confirmation))) return;
          setBusy(true);
          const error = await mutate(endpoint, method, body);
          setBusy(false);
          setMessage(error ?? "Đã cập nhật.");
          if (!error) router.refresh();
        }}
      >
        {busy ? "Đang xử lý…" : children}
      </button>
      <output aria-live="polite">{message}</output>
    </span>
  );
}
export function CareerDocumentUpload({ endpoint }: { endpoint: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <form
      className="career-platform-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const file = new FormData(event.currentTarget).get("file");
        if (!(file instanceof File) || !file.size) return;
        setBusy(true);
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/pdf",
              "X-CV-Name": encodeURIComponent(file.name),
            },
            body: file,
          });
          setMessage(
            response.ok
              ? "Đã tải giấy tờ lên kho riêng tư."
              : "Chưa tải được giấy tờ. Chọn PDF hợp lệ tối đa 5 MB.",
          );
          if (response.ok) router.refresh();
        } catch {
          setMessage("Không kết nối được máy chủ.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Giấy tờ xác thực (PDF, tối đa 5 MB)
        <input type="file" name="file" accept=".pdf,application/pdf" required />
      </label>
      <button type="submit" className="button button-outline" disabled={busy}>
        Tải giấy tờ riêng tư
      </button>
      <output aria-live="polite">{message}</output>
    </form>
  );
}
export function ShareJob() {
  const [message, setMessage] = useState("");
  return (
    <span className="career-action-button">
      <button
        type="button"
        className="button button-outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              window.location.origin + window.location.pathname,
            );
            setMessage("Đã sao chép liên kết việc làm.");
          } catch {
            setMessage("Bạn có thể sao chép địa chỉ trên thanh trình duyệt.");
          }
        }}
      >
        <CareerIcon name="share" /> Chia sẻ
      </button>
      <output aria-live="polite">{message}</output>
    </span>
  );
}
