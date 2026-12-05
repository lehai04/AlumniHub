/**
 * VAI TRÒ: Danh sách và thao tác quản lý tin của nhà tuyển dụng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { normalizeCareerText } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import { type Candidate, type Job, workModes } from "../../../lib/viec-lam";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";
import { JobPostingWizard } from "./cac-buoc-dang-tuyen";
import { CareerNavigation } from "./dieu-huong-viec-lam";
import "./viec-lam-da-luu.css";
import "./quan-ly-tin-tuyen-dung.css";

const filters = [
  ["all", "Tất cả"],
  ["live", "Đang hiển thị"],
  ["draft", "Bản nháp"],
  ["pending", "Chờ duyệt"],
  ["needs_changes", "Yêu cầu chỉnh sửa"],
  ["rejected", "Bị từ chối"],
  ["suspended", "Bị đình chỉ"],
  ["hidden", "Tạm ẩn"],
  ["closed", "Đã đóng"],
  ["expired", "Đã hết hạn"],
] as const;
const status = (job: Job) =>
  job.moderation_status &&
  !["draft", "published"].includes(job.moderation_status)
    ? job.moderation_status
    : job.closed_at
      ? "closed"
      : !job.published_at
        ? "draft"
        : job.expired
          ? "expired"
          : "live";

export function RecruitJobs({
  jobs,
  candidates,
  preview = false,
  reference,
}: {
  jobs: Job[];
  candidates: { id: string; profile: Candidate }[];
  preview?: boolean;
  reference: string;
}) {
  const router = useRouter();
  const [samples, setSamples] = useState(jobs);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [days, setDays] = useState("");
  const [limit, setLimit] = useState(6);
  const [editor, setEditor] = useState<Job | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const current = preview ? samples : jobs;
  const visible = current.filter(
    (job) =>
      (filter === "all" || status(job) === filter) &&
      normalizeCareerText(`${job.title} ${job.company}`).includes(
        normalizeCareerText(query.trim()),
      ) &&
      (!days ||
        Boolean(
          job.created_at &&
            Date.parse(job.created_at) >=
              Date.parse(reference) - Number(days) * 86400000,
        )),
  );
  async function change(
    job: Job,
    action: "publish" | "close" | "hide" | "duplicate" | "delete",
  ) {
    setBusy(true);
    const error = preview
      ? null
      : await mutate(`/api/career/own-jobs/${job.id}/${action}`, "POST");
    setBusy(false);
    setMessage(
      error ??
        (action === "publish"
          ? "Đã gửi tin tuyển dụng để kiểm duyệt."
          : action === "close"
            ? "Đã đóng nhận ứng tuyển."
            : action === "hide"
              ? "Đã tạm ẩn tin."
              : action === "duplicate"
                ? "Đã tạo bản sao ở trạng thái nháp."
                : "Đã xóa tin khỏi danh sách."),
    );
    if (error) return;
    if (preview)
      setSamples((items) =>
        items.map((item) =>
          item.id === job.id
            ? {
                ...item,
                [action === "publish" ? "published_at" : "closed_at"]:
                  reference,
              }
            : item,
        ),
      );
    else router.refresh();
  }
  function reset() {
    setQuery("");
    setFilter("all");
    setDays("");
    setLimit(6);
  }
  if (editor)
    return (
      <div className="career-saved-page">
        <div className="saved-workspace recruit-workspace recruit-wizard-workspace">
          <CareerNavigation active="recruit" preview={preview} />
          <JobPostingWizard
            job={
              editor === "new"
                ? undefined
                : { ...editor, ...editor.pending_content }
            }
            previous={current[0]}
            preview={preview}
            today={new Date(reference).toLocaleDateString("en-CA", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
            onClose={() => setEditor(null)}
            onSaved={(saved, done) => {
              if (preview)
                setSamples((items) =>
                  items.some((item) => item.id === saved.id)
                    ? items.map((item) => (item.id === saved.id ? saved : item))
                    : [saved, ...items],
                );
              else router.refresh();
              if (done) {
                setEditor(null);
                reset();
                setMessage(
                  preview
                    ? "Đã đăng tin trong bản demo."
                    : "Đã gửi tin tuyển dụng để kiểm duyệt.",
                );
              }
            }}
          />
        </div>
      </div>
    );
  const postButton = (
    <>
      <span aria-hidden="true">⊕</span>Đăng tin tuyển dụng
    </>
  );
  return (
    <div className="career-saved-page">
      <div className="saved-workspace recruit-workspace">
        <CareerNavigation active="recruit" preview={preview} />
        <section className="recruit-main" aria-labelledby="recruit-title">
          {preview && (
            <p className="saved-notice">
              Bản demo quản lý tin; thao tác không ghi vào dữ liệu thật.{" "}
              <Link href="/career?tab=recruit">Mở tin của tôi →</Link>
            </p>
          )}
          <header className="recruit-heading">
            <div>
              <h1 id="recruit-title">Tin tuyển dụng đã đăng</h1>
              <p>
                Quản lý, theo dõi các tin tuyển dụng của bạn trên Alumni Hub.
              </p>
            </div>
            <button
              className="button button-primary"
              type="button"
              onClick={() => setEditor("new")}
            >
              {postButton}
            </button>
          </header>
          <nav className="recruit-filters" aria-label="Lọc tin tuyển dụng">
            {filters.map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={filter === id}
                onClick={() => {
                  setFilter(id);
                  setLimit(6);
                }}
              >
                {label} (
                {
                  current.filter((job) => id === "all" || status(job) === id)
                    .length
                }
                )
              </button>
            ))}
          </nav>
          <div className="recruit-tools">
            <label>
              <CareerIcon name="search" />
              <span className="career-sr-only">Tìm tin tuyển dụng</span>
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setLimit(6);
                }}
                placeholder="Tìm kiếm theo tiêu đề, công ty…"
                maxLength={160}
              />
            </label>
            <label>
              <CareerIcon name="calendar" />
              <span className="career-sr-only">Lọc theo thời gian đăng</span>
              <select
                aria-label="Lọc theo thời gian đăng"
                value={days}
                onChange={(event) => {
                  setDays(event.target.value);
                  setLimit(6);
                }}
              >
                <option value="">Lọc theo thời gian</option>
                <option value="7">7 ngày gần đây</option>
                <option value="30">30 ngày gần đây</option>
                <option value="90">90 ngày gần đây</option>
              </select>
            </label>
          </div>
          <p role="status">{message}</p>
          {visible.length === 0 ? (
            <div className="recruit-empty">
              <RecruitEmptyArt />
              <h2>
                {current.length
                  ? "Chưa tìm thấy tin phù hợp"
                  : "Chưa có tin đăng"}
              </h2>
              <p>
                {current.length
                  ? "Thử từ khóa khác hoặc bỏ bớt bộ lọc."
                  : "Hãy bắt đầu đăng tin đầu tiên."}
              </p>
              {current.length ? (
                <button
                  className="button button-outline"
                  type="button"
                  onClick={reset}
                >
                  Xóa bộ lọc
                </button>
              ) : (
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => setEditor("new")}
                >
                  {postButton}
                </button>
              )}
            </div>
          ) : (
            <div className="recruit-list">
              {visible.slice(0, limit).map((job) => (
                <article className="recruit-job" key={job.id}>
                  <header>
                    <CompanyMark company={job.company} />
                    <div>
                      <h2>{job.title}</h2>
                      <p>{job.company}</p>
                    </div>
                    <span className={`recruit-badge recruit-${status(job)}`}>
                      {filters.find(([id]) => id === status(job))?.[1]}
                    </span>
                  </header>
                  <div className="recruit-job-meta">
                    <span>
                      <CareerIcon name="pin" />
                      {job.location}
                    </span>
                    <span>
                      <CareerIcon name="briefcase" />
                      {workModes[job.mode]}
                    </span>
                    {job.created_at && (
                      <time dateTime={job.created_at}>
                        <CareerIcon name="calendar" />
                        {new Intl.DateTimeFormat("vi-VN", {
                          dateStyle: "short",
                          timeZone: "Asia/Ho_Chi_Minh",
                        }).format(new Date(job.created_at))}
                      </time>
                    )}
                    <span>
                      <CareerIcon name="user" />
                      {job.application_count ?? 0} hồ sơ
                    </span>
                  </div>
                  <footer>
                    <button type="button" onClick={() => setEditor(job)}>
                      <CareerIcon name="pen" />
                      Chỉnh sửa
                    </button>
                    {!preview && (
                      <Link href={`/career/received/${job.id}`}>
                        <CareerIcon name="folder" />
                        Xem hồ sơ ứng tuyển
                      </Link>
                    )}
                    {job.published_at && !preview && (
                      <Link href={`/career/jobs/${job.id}`}>
                        <CareerIcon name="eye" />
                        Xem tin
                      </Link>
                    )}
                    {!job.closed_at && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (
                            !job.published_at ||
                            window.confirm("Đóng nhận ứng tuyển cho tin này?")
                          )
                            void change(
                              job,
                              job.published_at ? "close" : "publish",
                            );
                        }}
                      >
                        {job.published_at
                          ? "Đóng nhận ứng tuyển"
                          : "Gửi kiểm duyệt"}
                      </button>
                    )}
                    {!preview && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void change(job, "duplicate")}
                        >
                          Nhân bản
                        </button>
                        {job.moderation_status === "published" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Tạm ẩn tin này khỏi trang tìm việc?",
                                )
                              )
                                void change(job, "hide");
                            }}
                          >
                            Tạm ẩn
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Xóa tin khỏi danh sách? Hồ sơ ứng tuyển đã nhận vẫn được giữ.",
                              )
                            )
                              void change(job, "delete");
                          }}
                        >
                          Xóa tin
                        </button>
                      </>
                    )}
                  </footer>
                  {job.pending_status && (
                    <p className="saved-notice">
                      Bản sửa:{" "}
                      {job.pending_status === "pending"
                        ? "Chờ duyệt"
                        : job.pending_status === "rejected"
                          ? "Cần chỉnh sửa"
                          : "Bản nháp"}{" "}
                      {job.pending_note}
                    </p>
                  )}
                  {job.review_note && (
                    <p className="saved-notice">
                      Ý kiến kiểm duyệt: {job.review_note}
                    </p>
                  )}
                  <p>
                    Lượt xem: {job.view_count ?? 0} · Lượt lưu:{" "}
                    {job.save_count ?? 0} · Hồ sơ chưa xử lý:{" "}
                    {job.unread_count ?? 0}
                  </p>
                </article>
              ))}
            </div>
          )}
          {visible.length > limit && (
            <button
              className="career-more"
              type="button"
              onClick={() => setLimit(limit + 6)}
            >
              Xem thêm tin tuyển dụng
            </button>
          )}
          {candidates.length > 0 && (
            <details className="recruit-candidates">
              <summary>Ứng viên đang tìm việc ({candidates.length})</summary>
              <p>
                Hồ sơ rút gọn được chia sẻ khi ứng viên bật chế độ tìm việc và
                bạn có tin đang tuyển.
              </p>
              {candidates.map(({ id, profile }) => (
                <article key={id}>
                  <Link href={`/career/candidates/${id}`}>
                    {profile.fullName}
                  </Link>
                  <p>
                    {[profile.specialty, profile.cohort]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </article>
              ))}
            </details>
          )}
        </section>
      </div>
    </div>
  );
}

function RecruitEmptyArt() {
  return (
    <svg
      className="recruit-empty-art"
      viewBox="0 0 240 210"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M49 58C72 18 139 10 170 37s61 87 27 122-116 36-151 2-18-66 3-103Z"
        fill="#FCF0F2"
      />
      <rect x="69" y="48" width="100" height="128" rx="14" fill="white" />
      <rect x="107" y="71" width="29" height="23" rx="4" fill="#E52B4B" />
      <path
        d="M115 71v-5h13v5M108 79h27M120 78v5"
        stroke="#AE1731"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M85 112h65M85 124h49M85 137h28"
        stroke="#E8E9EE"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="164" cy="151" r="23" stroke="#EC7187" strokeWidth="6" />
      <path
        d="m180 169 20 20"
        stroke="#EC7187"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="m183 40 5-11m7 17 10-6m-3 16 9 1"
        stroke="#D6193B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M70 175c-24-4-40-18-42-31 19-6 27 8 42 31Z" fill="#F5A2AE" />
      <path d="M69 175c-6-28-19-48-29-44-10 17 9 35 29 44Z" fill="#F8C2C9" />
    </svg>
  );
}
