/** biome-ignore-all lint/a11y/noRedundantRoles: Giữ ngữ nghĩa bảng khi CSS chuyển hàng thành thẻ trên điện thoại. */
"use client";

import Link from "next/link";
import { useState } from "react";
import type { Article } from "../../../lib/tin-tuc";
import { CmsStatus } from "../bang-quan-tri";
import { CmsIcon } from "../bieu-tuong-quan-tri";
import { ArticleForm } from "./bieu-mau-bai-tin";
import "./danh-sach-tin.css";

type NewsRow = Pick<
  Article,
  "slug" | "title" | "author_name" | "published_at" | "withdrawn_at"
>;
type Status = "all" | "published" | "draft" | "withdrawn";
const labels = {
  all: "Tất cả",
  published: "Đã công bố",
  draft: "Bản nháp",
  withdrawn: "Đã gỡ",
};
const dates = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
function statusOf(row: NewsRow): Exclude<Status, "all"> {
  return row.withdrawn_at
    ? "withdrawn"
    : row.published_at
      ? "published"
      : "draft";
}
function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLocaleLowerCase("vi-VN");
}

export function NewsList({ articles }: { articles: NewsRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const counts = { all: articles.length, published: 0, draft: 0, withdrawn: 0 };
  for (const row of articles) counts[statusOf(row)]++;
  const matches = articles
    .filter(
      (row) =>
        (status === "all" || statusOf(row) === status) &&
        normalize(`${row.title} ${row.slug} ${row.author_name ?? ""}`).includes(
          normalize(query.trim()),
        ),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title, "vi")
        : (b.published_at ?? "").localeCompare(a.published_at ?? ""),
    );
  const pageCount = Math.max(1, Math.ceil(matches.length / 10));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * 10;
  const rows = matches.slice(start, start + 10);
  async function exportExcel() {
    setExporting(true);
    setMessage("");
    try {
      const { downloadCmsWorkbook } = await import("../xuat-excel");
      downloadCmsWorkbook(
        "Tin tức",
        ["Bài viết", "Tác giả", "Trạng thái", "Ngày công bố"],
        matches.map((row) => [
          row.title,
          row.author_name ?? "",
          labels[statusOf(row)],
          row.published_at
            ? dates.format(new Date(row.published_at))
            : "Chưa công bố",
        ]),
      );
      setMessage(`Đã xuất ${matches.length} bài viết theo bộ lọc.`);
    } catch {
      setMessage("Chưa xuất được Excel. Vui lòng thử lại.");
    } finally {
      setExporting(false);
    }
  }
  return (
    <section className="news-manager">
      <header className="news-manager-heading">
        <div>
          <h1>Tin tức</h1>
          <p>Quản lý bài viết và trạng thái công bố</p>
        </div>
        <Link className="news-create-button" href="/admin/news/new">
          <span aria-hidden="true">+</span> Tạo tin mới
        </Link>
      </header>
      <div className="news-list-surface">
        <div className="cms-list-heading">
          <div>
            <strong>Danh sách tin tức</strong>
            <span>Xuất toàn bộ kết quả theo bộ lọc và thứ tự sắp xếp</span>
          </div>
          <button
            className="cms-export-button"
            type="button"
            disabled={exporting || !matches.length}
            onClick={exportExcel}
          >
            <CmsIcon name="download" />
            {exporting ? "Đang xuất…" : "Xuất Excel"}
          </button>
        </div>
        <output className="cms-export-message" aria-live="polite">
          {message}
        </output>
        <fieldset className="news-list-tabs">
          <legend className="news-visually-hidden">Lọc theo trạng thái</legend>
          {(Object.keys(labels) as Status[]).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={status === key}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {labels[key]}
              <span>{counts[key]}</span>
            </button>
          ))}
        </fieldset>
        <div className="news-list-toolbar">
          <label className="news-list-search">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 5 5" />
            </svg>
            <input
              type="search"
              aria-label="Tìm bài viết"
              placeholder="Tìm tiêu đề, tác giả hoặc mã bài…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            aria-label="Sắp xếp bài viết"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="latest">Công bố gần nhất</option>
            <option value="title">Tiêu đề A–Z</option>
          </select>
        </div>
        <div className="news-table-scroll">
          <table className="news-list-table" role="table">
            <caption className="news-visually-hidden">
              Danh sách tin tức
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  Bài viết
                </th>
                <th scope="col" role="columnheader">
                  Trạng thái
                </th>
                <th scope="col" role="columnheader">
                  Ngày công bố
                </th>
                <th scope="col" role="columnheader">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((row) => (
                <tr key={row.slug} role="row">
                  <td role="cell" data-label="Bài viết">
                    <Link
                      className="news-row-title"
                      href={`/admin/items/news/${row.slug}`}
                    >
                      {row.title}
                    </Link>
                    <p className="news-row-meta">
                      {row.author_name || "Chưa có tác giả"}
                    </p>
                  </td>
                  <td role="cell" data-label="Trạng thái">
                    <CmsStatus
                      tone={
                        statusOf(row) === "published"
                          ? "success"
                          : statusOf(row) === "draft"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {labels[statusOf(row)]}
                    </CmsStatus>
                  </td>
                  <td
                    role="cell"
                    data-label="Ngày công bố"
                    className="news-row-date"
                  >
                    {row.published_at
                      ? dates.format(new Date(row.published_at))
                      : "—"}
                  </td>
                  <td role="cell" data-label="Thao tác">
                    <div className="news-row-actions">
                      <Link href={`/admin/items/news/${row.slug}`}>
                        Biên tập
                        <CmsIcon name="arrow" />
                      </Link>
                      <ArticleForm article={row} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <div className="news-list-empty">
            <strong>
              {articles.length
                ? "Không tìm thấy bài viết phù hợp"
                : "Chưa có bài viết"}
            </strong>
            <p>
              {articles.length
                ? "Thử đổi từ khóa hoặc bộ lọc trạng thái"
                : "Chọn Tạo tin mới để bắt đầu soạn bài"}
            </p>
            {(query || status !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatus("all");
                  setPage(1);
                }}
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        )}
        <footer className="news-list-pagination">
          <p aria-live="polite">
            {matches.length
              ? `${start + 1}–${Math.min(start + 10, matches.length)}`
              : "0"}{" "}
            / {matches.length} bài viết
          </p>
          <div>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              aria-label="Trang trước"
            >
              ←
            </button>
            <span>
              Trang {currentPage} / {pageCount}
            </span>
            <button
              type="button"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
              aria-label="Trang sau"
            >
              →
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
