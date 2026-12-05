/**
 * VAI TRÒ: Quản lý và hiển thị công việc đã lưu.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  type CareerListing,
  jobEmployment,
} from "../../../lib/du-lieu-xem-thu-viec-lam";
import { workModes } from "../../../lib/viec-lam";
import { useSavedJobs } from "../../../lib/viec-lam-da-luu";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";
import { CareerNavigation } from "./dieu-huong-viec-lam";
import { JobTitle } from "./tieu-de-cong-viec";
import "./viec-lam-da-luu.css";

const pageSize = 5;
const sampleDates = (jobs: CareerListing[], reference: string) =>
  Object.fromEntries(
    jobs.map((job, index) => [
      job.id,
      new Date(Date.parse(reference) - index * 86400000).toISOString(),
    ]),
  );
function savedDate(value?: string) {
  return value
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(new Date(value))
    : "Đã lưu trước đây";
}

export function SavedJobs({
  jobs,
  accountId,
  preview = false,
  reference,
}: {
  jobs: CareerListing[];
  accountId?: string;
  preview?: boolean;
  reference: string;
}) {
  const store = useSavedJobs(accountId);
  const [sample, setSample] = useState(() => sampleDates(jobs, reference));
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const ids = preview ? Object.keys(sample) : store.ids;
  const dates = preview ? sample : store.dates;
  const saved = jobs.filter((job) => ids.includes(job.id));
  const recent = (id: string) =>
    Boolean(dates[id] && Date.parse(dates[id]) >= Date.now() - 7 * 86400000);
  const filters = [
    ["all", "Tất cả", saved.length],
    ["recent", "Mới lưu", saved.filter((job) => recent(job.id)).length],
    [
      "open",
      "Đang tuyển",
      saved.filter((job) => !job.closed_at && !job.expired).length,
    ],
  ] as const;
  const visible = saved.filter(
    (job) =>
      filter === "all" ||
      (filter === "recent" ? recent(job.id) : !job.closed_at && !job.expired),
  );
  visible.sort((a, b) =>
    sort === "company"
      ? a.company.localeCompare(b.company, "vi")
      : (Date.parse(dates[b.id] ?? "") || 0) -
        (Date.parse(dates[a.id] ?? "") || 0),
  );
  if (sort === "oldest") visible.reverse();
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * pageSize;
  const missing = ids.length - saved.length;
  async function toggleSaved(job: CareerListing) {
    const exists = ids.includes(job.id);
    if (preview)
      setSample((value) => {
        const next = { ...value };
        if (exists) delete next[job.id];
        else next[job.id] = new Date().toISOString();
        return next;
      });
    else {
      const error = await store.toggle(job.id);
      if (error) {
        setMessage(error);
        return;
      }
    }
    setMessage(`${exists ? "Đã bỏ lưu" : "Đã lưu"} “${job.title}”.`);
  }
  return (
    <div className="career-saved-page">
      <h1 className="career-sr-only">Việc làm đã lưu</h1>
      <div className="saved-workspace">
        <CareerNavigation active="saved" preview={preview} />
        <div className="saved-main">
          {preview && (
            <p className="saved-notice">
              Bản xem trước với tin minh họa.{" "}
              <Link href="/career?tab=saved">
                Mở danh sách đã lưu của tôi →
              </Link>
            </p>
          )}
          <div className="saved-toolbar">
            <nav aria-label="Lọc việc làm đã lưu">
              {filters.map(([id, label, count]) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={filter === id}
                  onClick={() => {
                    setFilter(id);
                    setPage(1);
                  }}
                >
                  {id !== "all" && (
                    <CareerIcon name={id === "recent" ? "star" : "briefcase"} />
                  )}
                  {label} ({count})
                </button>
              ))}
            </nav>
            <label>
              <span>Sắp xếp:</span>
              <select
                aria-label="Sắp xếp việc làm đã lưu"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Mới lưu nhất</option>
                <option value="oldest">Lưu lâu nhất</option>
                <option value="company">Tên công ty</option>
              </select>
            </label>
          </div>
          <p className="saved-count">Đã lưu {saved.length} việc làm</p>
          {!preview && (
            <>
              <p role="status">
                {store.loading ? "Đang tải danh sách đã lưu…" : store.error}
              </p>
              <button
                type="button"
                className="button button-outline"
                onClick={async () =>
                  setMessage(
                    (await store.importLegacy()) ??
                      "Đã nhập các tin còn hợp lệ từ danh sách cũ.",
                  )
                }
              >
                Nhập việc làm đã lưu trước đây trên trình duyệt
              </button>
            </>
          )}
          <output className="saved-feedback" aria-live="polite">
            {message}
          </output>
          {missing > 0 && (
            <p className="saved-notice">
              {missing} tin đã lưu hiện không có trong danh sách được phép xem.
              Các dấu lưu này vẫn được giữ lại.
            </p>
          )}
          <div className="saved-list">
            {visible.slice(start, start + pageSize).map((job) => (
              <article className="saved-job" key={job.id}>
                <div className="saved-company">
                  <CompanyMark brand={job.brand} company={job.company} />
                  <small>{job.company}</small>
                </div>
                <div className="saved-job-content">
                  <h2>
                    <JobTitle job={job} />
                  </h2>
                  <p>{job.company}</p>
                  <div className="saved-job-meta">
                    <span>
                      <CareerIcon name="pin" />
                      {job.location}
                    </span>
                    <span>
                      <CareerIcon name="briefcase" />
                      {job.demo
                        ? {
                            "full-time": "Toàn thời gian",
                            freelance: "Freelance",
                            intern: "Thực tập",
                            "part-time": "Bán thời gian",
                          }[jobEmployment(job)]
                        : workModes[job.mode]}
                    </span>
                  </div>
                  <strong className="saved-salary">
                    <CareerIcon name="coins" />
                    {job.salary ?? "Mức lương chưa cập nhật"}
                  </strong>
                  <div className="saved-job-actions">
                    <Link
                      className="button button-outline"
                      href={`/career/jobs/${job.id}`}
                    >
                      Xem chi tiết ›
                    </Link>
                    {job.closed_at || job.expired ? (
                      <span className="saved-closed">
                        {job.expired ? "Đã hết hạn" : "Đã đóng tuyển"}
                      </span>
                    ) : (
                      <Link
                        className="button button-primary"
                        href={`/career/jobs/${job.id}#detail-${job.id}-apply`}
                      >
                        <CareerIcon name="send" />
                        Ứng tuyển ngay
                      </Link>
                    )}
                  </div>
                </div>
                <div className="saved-time">
                  <button
                    type="button"
                    aria-label={`Bỏ lưu ${job.title}`}
                    onClick={() => toggleSaved(job)}
                  >
                    <CareerIcon name="bookmark" />
                  </button>
                  <small>Đã lưu vào</small>
                  <time dateTime={dates[job.id]}>
                    {savedDate(dates[job.id])}
                  </time>
                </div>
              </article>
            ))}
          </div>
          {!visible.length && (
            <div className="saved-empty">
              <CareerIcon name="bookmark" />
              <h2>
                {saved.length
                  ? "Chưa có tin phù hợp với bộ lọc"
                  : "Bạn chưa lưu việc làm nào"}
              </h2>
              <p>
                Bấm “Lưu việc làm” ở trang tìm kiếm để theo dõi các cơ hội bạn
                quan tâm.
              </p>
              <Link className="button button-primary" href="/career">
                Khám phá việc làm
              </Link>
              {filter !== "all" && (
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => setFilter("all")}
                >
                  Xem tất cả tin đã lưu
                </button>
              )}
            </div>
          )}
          {visible.length > 0 && (
            <div className="saved-pagination">
              <p>
                Hiển thị {start + 1} –{" "}
                {Math.min(start + pageSize, visible.length)} trong{" "}
                {visible.length} việc làm
              </p>
              <nav aria-label="Phân trang việc làm đã lưu">
                <button
                  type="button"
                  aria-label="Trang trước"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  ‹
                </button>
                {Array.from({ length: pages }, (_, index) => index + 1)
                  .filter(
                    (value) =>
                      value === 1 ||
                      value === pages ||
                      Math.abs(value - currentPage) < 2,
                  )
                  .map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-current={currentPage === value ? "page" : undefined}
                      onClick={() => setPage(value)}
                    >
                      {value}
                    </button>
                  ))}
                <button
                  type="button"
                  aria-label="Trang sau"
                  disabled={currentPage === pages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  ›
                </button>
              </nav>
            </div>
          )}
          <p className="saved-storage-note">
            Việc làm đã lưu được đồng bộ theo tài khoản Alumni.
          </p>
        </div>
        <aside className="saved-tips" aria-label="Gợi ý cho bạn">
          <h2>
            <CareerIcon name="star" />
            Gợi ý & nhắc nhở cho bạn
          </h2>
          {[
            [
              "file",
              "Hoàn thiện hồ sơ",
              "Cập nhật kinh nghiệm và kỹ năng để ứng tuyển hiệu quả hơn.",
              "/career?tab=profile",
            ],
            [
              "search",
              "Khám phá thêm cơ hội",
              "Tìm theo vị trí, địa điểm và doanh nghiệp bạn quan tâm.",
              "/career",
            ],
            [
              "upload",
              "Giữ CV luôn cập nhật",
              "Quản lý CV riêng tư, sẵn sàng cho lần ứng tuyển tiếp theo.",
              "/career?tab=cvs",
            ],
          ].map(([icon, title, description, href]) => (
            <Link key={title} href={href}>
              <CareerIcon name={icon as "file" | "search" | "upload"} />
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>
              <span>›</span>
            </Link>
          ))}
        </aside>
      </div>
    </div>
  );
}
