/**
 * VAI TRÒ: Hiển thị các lượt ứng tuyển và tiến độ xử lý.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import { previewJobs } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { applicationStatuses, type History } from "../../../lib/viec-lam";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";
import { CareerNavigation } from "./dieu-huong-viec-lam";
import { CareerActionForm } from "./thao-tac-viec-lam";
import "./viec-lam-da-luu.css";
import "./theo-doi-ung-tuyen.css";

const stages = [
  "Đã nộp hồ sơ",
  "Nhà tuyển dụng đã xem",
  "Hẹn phỏng vấn",
  "Kết quả",
];
const filters = [
  ["all", "Tất cả"],
  ["pending", "Đang chờ"],
  ["viewed", "Đã xem"],
  ["interview", "Phỏng vấn"],
  ["result", "Kết quả"],
] as const;
export const careerDate = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));

export function ApplicationHistory({
  history,
  preview = false,
}: {
  history: History[];
  preview?: boolean;
  accountId?: string;
}) {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [limit, setLimit] = useState(5);
  const matches = (item: History, id: string) =>
    id === "all" ||
    (id === "result"
      ? ["accepted", "rejected"].includes(item.status)
      : item.status === id);
  const visible = history
    .filter((item) => matches(item, filter))
    .sort(
      (a, b) =>
        (sort === "newest" ? -1 : 1) *
        a.submitted_at.localeCompare(b.submitted_at),
    );
  return (
    <div className="career-saved-page career-tracking-page">
      <h1 className="career-sr-only">Việc làm đã ứng tuyển</h1>
      <div className="saved-workspace">
        <CareerNavigation active="history" preview={preview} />
        <div className="saved-main">
          {preview && (
            <p className="saved-notice">
              Bản demo tiến độ ứng tuyển; không phải kết quả tuyển dụng thật.{" "}
              <Link href="/career?tab=history">Mở dữ liệu của tôi →</Link>
            </p>
          )}
          <nav className="tracking-filters" aria-label="Lọc đơn ứng tuyển">
            {filters.map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={filter === id}
                onClick={() => {
                  setFilter(id);
                  setLimit(5);
                }}
              >
                {label} ({history.filter((item) => matches(item, id)).length})
              </button>
            ))}
          </nav>
          <div className="tracking-summary">
            <strong>{visible.length} đơn ứng tuyển</strong>
            <label>
              Sắp xếp:{" "}
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest">Mới nhất</option>
                <option value="oldest">Cũ nhất</option>
              </select>
            </label>
          </div>
          <div className="tracking-list">
            {visible.slice(0, limit).map((item) => {
              const step =
                item.status === "pending"
                  ? 0
                  : item.status === "viewed"
                    ? 1
                    : item.status === "interview"
                      ? 2
                      : 3;
              return (
                <article className="tracking-application" key={item.id}>
                  <header>
                    <CompanyMark
                      company={item.company}
                      brand={
                        previewJobs.find((job) => job.id === item.job_id)?.brand
                      }
                    />
                    <div>
                      <h2>{item.title}</h2>
                      <p>{item.company}</p>
                    </div>
                    <time dateTime={item.submitted_at}>
                      <CareerIcon name="calendar" />
                      Ứng tuyển ngày
                      <br />
                      {careerDate(item.submitted_at)}
                    </time>
                    <span className={`tracking-status status-${item.status}`}>
                      {applicationStatuses[item.status]}
                    </span>
                  </header>
                  <ol
                    className="tracking-progress"
                    aria-label={`Tiến độ: ${applicationStatuses[item.status]}`}
                  >
                    {stages.map((label, index) => (
                      <li
                        key={label}
                        className={index <= step ? "is-complete" : ""}
                        aria-current={index === step ? "step" : undefined}
                      >
                        <span />
                        {label}
                      </li>
                    ))}
                  </ol>
                  {item.interview_at && item.status === "interview" && (
                    <p className="tracking-note note-interview">
                      <CareerIcon name="calendar" />
                      Lịch phỏng vấn:{" "}
                      {new Intl.DateTimeFormat("vi-VN", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "Asia/Ho_Chi_Minh",
                      }).format(new Date(item.interview_at))}
                    </p>
                  )}
                  {item.recruiter_note && (
                    <p className={`tracking-note note-${item.status}`}>
                      {item.recruiter_note}
                    </p>
                  )}
                  {!preview && (
                    <details className="career-platform-card">
                      <summary>Lịch sử xử lý và lịch phỏng vấn</summary>
                      <ol>
                        {item.history?.map((entry) => (
                          <li key={entry.id}>
                            {careerDate(entry.created_at)} ·{" "}
                            {applicationStatuses[
                              entry.status as keyof typeof applicationStatuses
                            ] ?? entry.status}
                            {entry.note ? ` · ${entry.note}` : ""}
                          </li>
                        ))}
                      </ol>
                      {item.interviews?.map((interview) => (
                        <section
                          className="career-platform-card"
                          key={interview.id}
                        >
                          <h3>Lời mời phỏng vấn</h3>
                          <p>
                            {new Date(interview.starts_at).toLocaleString(
                              "vi-VN",
                              { timeZone: "Asia/Ho_Chi_Minh" },
                            )}
                          </p>
                          <p>
                            {interview.mode === "online"
                              ? "Trực tuyến"
                              : "Trực tiếp"}{" "}
                            · {interview.location}
                          </p>
                          <p>{interview.contact}</p>
                          <p>{interview.message}</p>
                          <p>
                            Cần chuẩn bị:{" "}
                            {interview.preparation || "Không yêu cầu thêm"}
                          </p>
                          <p>
                            Phản hồi:{" "}
                            {{
                              pending: "Chưa phản hồi",
                              accepted: "Đã xác nhận",
                              declined: "Đã từ chối",
                              reschedule: "Đề nghị đổi lịch",
                              cancelled: "Đã hủy",
                            }[interview.response] ?? interview.response}{" "}
                            {interview.response_note}
                          </p>
                          {interview.response !== "cancelled" &&
                            Date.parse(interview.starts_at) > Date.now() && (
                              <CareerActionForm
                                endpoint={`/api/career/interviews/${interview.id}`}
                                method="PATCH"
                                label="Gửi phản hồi"
                              >
                                <label>
                                  Phản hồi lịch
                                  <select name="response">
                                    <option value="accepted">
                                      Xác nhận tham dự
                                    </option>
                                    <option value="declined">
                                      Từ chối lịch
                                    </option>
                                    <option value="reschedule">
                                      Đề nghị đổi lịch
                                    </option>
                                  </select>
                                </label>
                                <label>
                                  Lời nhắn (bắt buộc khi đề nghị đổi lịch)
                                  <textarea name="note" maxLength={1500} />
                                </label>
                              </CareerActionForm>
                            )}
                        </section>
                      ))}
                    </details>
                  )}
                  <footer>
                    <Link href={`/career/jobs/${item.job_id}`}>
                      <CareerIcon name="eye" />
                      Xem việc làm
                    </Link>
                    <Link
                      className="tracking-primary"
                      href={`/career?tab=profile${preview ? "&preview=1" : ""}`}
                    >
                      <CareerIcon name="pen" />
                      Cập nhật hồ sơ
                    </Link>
                    {item.contact_url ? (
                      <a
                        href={item.contact_url}
                        target={
                          item.contact_url.startsWith("https:")
                            ? "_blank"
                            : undefined
                        }
                        rel="noreferrer"
                      >
                        <CareerIcon name="mail" />
                        Liên hệ nhà tuyển dụng
                      </a>
                    ) : (
                      <span className="tracking-contact-note">
                        Chưa cung cấp liên hệ
                      </span>
                    )}
                    {!preview && (
                      <a
                        className="tracking-cv"
                        href={`/api/career/applications/${item.id}/cv`}
                        download
                      >
                        <CareerIcon name="download" />
                        {item.cv_name} · Bản đã nộp
                      </a>
                    )}
                  </footer>
                </article>
              );
            })}
          </div>
          {visible.length === 0 && (
            <div className="saved-empty">
              <CareerIcon name="send" />
              <h2>Chưa có đơn ứng tuyển</h2>
              <p>Các đơn đúng bộ lọc sẽ xuất hiện tại đây.</p>
              <Link className="button button-primary" href="/career">
                Tìm việc làm
              </Link>
            </div>
          )}
          {visible.length > limit && (
            <button
              className="career-more"
              type="button"
              onClick={() => setLimit(limit + 5)}
            >
              Xem thêm đơn ứng tuyển
            </button>
          )}
          <p className="saved-storage-note">
            Cập nhật hồ sơ không thay đổi CV đã nộp. Mỗi tin chỉ nhận một đơn từ
            tài khoản của bạn.
          </p>
        </div>
        <aside className="tracking-overview">
          <h2>
            <CareerIcon name="chart" />
            Tổng quan đơn ứng tuyển
          </h2>
          {filters.map(([id, label]) => (
            <button
              type="button"
              key={id}
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
            >
              <span>{label}</span>
              <strong>
                {history.filter((item) => matches(item, id)).length}
              </strong>
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
}
