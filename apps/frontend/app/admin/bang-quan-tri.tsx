/** biome-ignore-all lint/a11y/noRedundantRoles: Giữ ngữ nghĩa bảng khi CSS chuyển hàng thành thẻ trên điện thoại. */
"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { CmsIcon, type CmsIconName } from "./bieu-tuong-quan-tri";
import { cmsCellText } from "./van-ban-bang";

export type CmsTableRow = {
  id: string;
  title: string;
  subtitle?: string;
  search?: string;
  status?: string;
  cells: ReactNode[];
  detail?: ReactNode;
  actions?: ReactNode;
  detailSummary?: { label: string; value: ReactNode }[];
  filterValues?: Record<string, string>;
  exportCells?: (string | number)[];
};
export type CmsTableFilter = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
};
export function CmsDataTable({
  columns,
  rows,
  statuses,
  label,
  partial = false,
  initialOpenId,
  emptyState,
  itemLabel = "mục",
  heading,
  filters = [],
  searchPlaceholder,
  searchOnSubmit = false,
}: {
  columns: string[];
  rows: CmsTableRow[];
  statuses?: Record<string, string>;
  label: string;
  partial?: boolean;
  initialOpenId?: string;
  emptyState?: ReactNode;
  itemLabel?: string;
  heading?: ReactNode;
  filters?: CmsTableFilter[];
  searchPlaceholder?: string;
  searchOnSubmit?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [draftQuery, setDraftQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialOpenId ?? null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const filtersId = useId();
  const selected = rows.find((row) => row.id === selectedId);
  useEffect(() => {
    const element = dialog.current;
    if (selectedId && selected && element && !element.open) element.showModal();
    if (!selected && element?.open) element.close();
    if (!selected) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [selectedId, selected]);
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLocaleLowerCase("vi-VN");
  const filtered = rows.filter(
    (row) =>
      (!status || row.status === status) &&
      filters.every(
        (filter) =>
          !filterValues[filter.key] ||
          row.filterValues?.[filter.key] === filterValues[filter.key],
      ) &&
      normalize(
        `${row.title} ${row.subtitle ?? ""} ${row.search ?? ""}`,
      ).includes(normalize(query.trim())),
  );
  const pageCount = partial ? 1 : Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pageCount);
  const start = partial ? 0 : (currentPage - 1) * 10;
  const shown = partial ? filtered : filtered.slice(start, start + 10);
  const hasActions = rows.some((row) => row.detail || row.actions);
  async function exportExcel() {
    setExporting(true);
    setExportMessage("");
    try {
      const { downloadCmsWorkbook } = await import("./xuat-excel");
      downloadCmsWorkbook(
        label,
        columns,
        filtered.map(
          (row) =>
            row.exportCells ?? [
              [row.title, row.subtitle].filter(Boolean).join("\n"),
              ...row.cells.map(cmsCellText),
            ],
        ),
      );
      setExportMessage(
        `Đã xuất ${filtered.length} ${itemLabel}${partial ? " trong trang hiện tại" : " theo bộ lọc"}.`,
      );
    } catch {
      setExportMessage("Chưa xuất được Excel. Vui lòng thử lại.");
    } finally {
      setExporting(false);
    }
  }
  return (
    <div
      className={`cms-data-surface${heading ? " cms-data-with-heading" : ""}`}
    >
      {heading}
      <div className="cms-list-heading">
        <div>
          <strong>{label}</strong>
          <span>
            {partial
              ? "Xuất dữ liệu trong trang hiện tại"
              : "Xuất toàn bộ kết quả theo bộ lọc, gồm các trang tiếp theo"}
          </span>
        </div>
        <button
          className="cms-export-button"
          type="button"
          disabled={exporting || !filtered.length}
          onClick={exportExcel}
        >
          <CmsIcon name="download" />
          {exporting ? "Đang xuất…" : "Xuất Excel"}
        </button>
      </div>
      <output className="cms-export-message" aria-live="polite">
        {exportMessage}
      </output>
      {statuses && (
        <fieldset className="cms-data-tabs">
          <legend className="cms-sr-only">
            {label}: lọc trạng thái{partial ? " trong trang hiện tại" : ""}
          </legend>
          {[["", "Tất cả"], ...Object.entries(statuses)].map(([key, text]) => (
            <button
              type="button"
              key={key}
              aria-pressed={status === key}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {text}
              <span>
                {rows.filter((row) => !key || row.status === key).length}
              </span>
            </button>
          ))}
        </fieldset>
      )}
      <form
        className={`cms-data-toolbar${filters.length ? " cms-data-filters" : ""}`}
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(draftQuery);
          setPage(1);
        }}
      >
        <div className="cms-search-control">
          <label>
            <span
              className={searchOnSubmit ? "cms-filter-label" : "cms-sr-only"}
            >
              {searchOnSubmit
                ? "Tìm kiếm"
                : `Tìm ${label.toLocaleLowerCase("vi-VN")}`}
            </span>
            <input
              type="search"
              placeholder={
                searchPlaceholder ??
                (partial
                  ? "Tìm trong trang hiện tại…"
                  : `Tìm ${label.toLocaleLowerCase("vi-VN")}…`)
              }
              value={searchOnSubmit ? draftQuery : query}
              onChange={(event) => {
                setDraftQuery(event.target.value);
                if (!searchOnSubmit) {
                  setQuery(event.target.value);
                  setPage(1);
                }
              }}
            />
          </label>
          {searchOnSubmit && (
            <button className="cms-search-submit" type="submit">
              Tìm
            </button>
          )}
        </div>
        {filters.map((filter) => (
          <div className="cms-filter-control" key={filter.key}>
            <label
              className="cms-filter-label"
              htmlFor={`${filtersId}-${filter.key}`}
            >
              {filter.label}
            </label>
            <select
              id={`${filtersId}-${filter.key}`}
              value={filterValues[filter.key] ?? ""}
              onChange={(event) => {
                setFilterValues((current) => ({
                  ...current,
                  [filter.key]: event.target.value,
                }));
                setPage(1);
              }}
            >
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ))}
        {!filters.length && (
          <span>
            {partial
              ? "Dữ liệu trong trang hiện tại"
              : `${rows.length} ${itemLabel}`}
          </span>
        )}
      </form>
      <div className="cms-data-scroll">
        <table className="cms-data-table" role="table">
          <caption className="cms-sr-only">{label}</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                {columns[0]}
              </th>
              {columns.slice(1).map((column) => (
                <th scope="col" role="columnheader" key={column}>
                  {column}
                </th>
              ))}
              {hasActions && (
                <th scope="col" role="columnheader">
                  Thao tác
                </th>
              )}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {shown.map((row) => (
              <tr key={row.id} role="row">
                <td role="cell" data-label={columns[0]}>
                  {row.detail ? (
                    <button
                      type="button"
                      className="cms-data-title"
                      onClick={() => setSelectedId(row.id)}
                    >
                      {row.title}
                    </button>
                  ) : (
                    <strong className="cms-data-title">{row.title}</strong>
                  )}
                  {row.subtitle && (
                    <p className="cms-data-subtitle">{row.subtitle}</p>
                  )}
                </td>
                {row.cells.map((cell, index) => (
                  <td
                    role="cell"
                    data-label={columns[index + 1]}
                    key={columns[index + 1]}
                  >
                    {cell}
                  </td>
                ))}
                {hasActions && (
                  <td role="cell" data-label="Thao tác">
                    <div className="cms-data-actions">
                      {row.detail && (
                        <button
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                        >
                          Chi tiết <span aria-hidden="true">→</span>
                        </button>
                      )}
                      {row.actions}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length === 0 && (
        <div className="cms-data-empty">
          {rows.length === 0 && emptyState ? (
            emptyState
          ) : (
            <>
              <strong>
                {rows.length ? "Không có kết quả phù hợp" : "Chưa có dữ liệu"}
              </strong>
              <p>
                {rows.length
                  ? "Thử thay đổi từ khóa hoặc trạng thái"
                  : "Các mục mới sẽ xuất hiện tại đây"}
              </p>
              {(query ||
                status ||
                Object.values(filterValues).some(Boolean)) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setDraftQuery("");
                    setFilterValues({});
                    setStatus("");
                    setPage(1);
                  }}
                >
                  Xóa bộ lọc
                </button>
              )}
            </>
          )}
        </div>
      )}
      <footer className="cms-data-pagination">
        <span aria-live="polite">
          {filtered.length
            ? `${start + 1}–${Math.min(start + shown.length, filtered.length)}`
            : "0"}{" "}
          / {filtered.length} {itemLabel}
          {partial ? " trong trang này" : ""}
        </span>
        {!partial && (
          <div>
            <button
              type="button"
              aria-label="Trang trước của bảng"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ←
            </button>
            <span>
              Trang {currentPage} / {pageCount}
            </span>
            <button
              type="button"
              aria-label="Trang sau của bảng"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              →
            </button>
          </div>
        )}
      </footer>
      <dialog
        ref={dialog}
        className="cms-record-dialog"
        aria-labelledby={headingId}
        onClose={() => setSelectedId(null)}
      >
        <header>
          <div>
            <small className="cms-record-kicker">
              {label}
              {selected?.status && statuses?.[selected.status] && (
                <span>{statuses[selected.status]}</span>
              )}
            </small>
            <h2 id={headingId}>{selected?.title ?? "Chi tiết"}</h2>
            {selected?.subtitle && (
              <p className="cms-record-subtitle">{selected.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Đóng chi tiết"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </header>
        <div className="cms-record-body">
          {selected && (
            <dl className="cms-record-overview">
              {(
                selected.detailSummary ??
                selected.cells.map((value, index) => ({
                  label: columns[index + 1],
                  value,
                }))
              ).map((field) => (
                <div key={field.label}>
                  <dt>{field.label}</dt>
                  <dd>{field.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="cms-record-content">{selected?.detail}</div>
        </div>
      </dialog>
    </div>
  );
}

export function CmsStatus({
  children,
  tone = "neutral",
  icon,
}: {
  children: ReactNode;
  tone?: "success" | "warning" | "neutral" | "danger" | "info";
  icon?: CmsIconName;
}) {
  const text = cmsCellText(children).toLocaleLowerCase("vi-VN");
  const statusIcon =
    icon ??
    (/từ chối|thu hồi|đình chỉ|vi phạm/.test(text)
      ? "blocked"
      : /ẩn|đã tắt|đã gỡ|đóng|kết thúc/.test(text)
        ? "hidden"
        : /chờ|đang kiểm|cần chỉnh|nháp/.test(text)
          ? "clock"
          : tone === "success"
            ? "check"
            : tone === "warning"
              ? "clock"
              : tone === "danger"
                ? "blocked"
                : "info");
  return (
    <span className={`cms-data-status cms-data-status-${tone}`}>
      <CmsIcon name={statusIcon} />
      {children}
    </span>
  );
}
