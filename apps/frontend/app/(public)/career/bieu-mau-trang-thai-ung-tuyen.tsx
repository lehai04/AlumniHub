/**
 * VAI TRÒ: Cập nhật trạng thái xử lý một lượt ứng tuyển.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import { type Application, applicationStatuses } from "../../../lib/viec-lam";

export function ApplicationStatusForm({
  application,
}: {
  application: Application;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(application.status);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    const error = await mutate(
      `/api/career/applications/${application.id}`,
      "PATCH",
      {
        status,
        interview_at: data.get("interview_at")
          ? new Date(String(data.get("interview_at"))).toISOString()
          : "",
        recruiter_note: data.get("recruiter_note"),
        public_message: data.get("public_message"),
        contact_url: data.get("contact_url"),
      },
    );
    setBusy(false);
    setMessage(error ?? "Đã cập nhật tiến độ cho ứng viên.");
    if (!error) router.refresh();
  }
  return (
    <form className="event-form" onSubmit={save}>
      <label>
        Trạng thái ứng tuyển
        <select
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as Application["status"])
          }
        >
          {Object.entries(applicationStatuses)
            .filter(
              ([value]) =>
                value === application.status ||
                application.allowed_statuses?.includes(
                  value as Application["status"],
                ),
            )
            .map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
        </select>
      </label>
      {status === "interview" && (
        <label>
          Lịch phỏng vấn (giờ địa phương)
          <input
            type="datetime-local"
            name="interview_at"
            required
            defaultValue={
              application.interview_at
                ? localTime(application.interview_at)
                : ""
            }
          />
        </label>
      )}
      <label>
        Thông tin gửi ứng viên
        <textarea
          name="public_message"
          maxLength={1500}
          placeholder="Địa điểm, hình thức phỏng vấn hoặc hướng dẫn tiếp theo"
        />
      </label>
      <label>
        Ghi chú nội bộ (ứng viên không xem được)
        <textarea
          name="recruiter_note"
          maxLength={1500}
          defaultValue={application.recruiter_note}
        />
      </label>
      <label>
        Liên hệ tuyển dụng (HTTPS hoặc mailto:)
        <input
          name="contact_url"
          maxLength={300}
          defaultValue={application.contact_url}
          placeholder="mailto:tuyendung@congty.vn"
        />
      </label>
      <button className="button button-primary" disabled={busy} type="submit">
        {busy ? "Đang lưu…" : "Cập nhật trạng thái"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}

function localTime(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
