"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { GivingCampaign } from "../../lib/dong-hanh-tai-tro";
import {
  mutationResult,
  redirectExpiredUnitSession,
} from "../../lib/gui-thay-doi-du-lieu";

function FileIcon({
  action,
}: {
  action: "file" | "upload" | "view" | "replace" | "delete" | "check";
}) {
  const paths = {
    file: "M5 3h9l5 5v13H5ZM14 3v6h5M8 13h8M8 17h6",
    upload: "M12 16V3m-5 5 5-5 5 5M4 14v7h16v-7",
    view: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    replace: "M20 7V3l-3 3a8 8 0 1 0 2 11M20 3h-5",
    delete: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
    check: "m5 12 4 4L19 6",
  };
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[action]} />
    </svg>
  );
}
export function GivingDocuments({
  campaignId,
  documents,
  editable,
  disabled,
  apiBase,
  onBusyChange,
}: {
  campaignId: string;
  documents: GivingCampaign["documents"];
  editable: boolean;
  disabled: boolean;
  apiBase: string;
  onBusyChange: (value: boolean) => void;
}) {
  const router = useRouter();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [active, setActive] = useState<number | null>(null),
    [error, setError] = useState<string | null>(null),
    [message, setMessage] = useState("");
  async function upload(index: number, file: File | undefined) {
    if (!file) return;
    setError(null);
    setMessage("");
    if (
      !file.size ||
      file.size > 10485760 ||
      !/\.pdf$/i.test(file.name) ||
      (file.type && file.type !== "application/pdf")
    ) {
      setError("Chọn file PDF hợp lệ, mỗi file không quá 10 MB.");
      return;
    }
    const document = documents[index];
    if (!document && documents.length >= 5) {
      setError("Mỗi chương trình chỉ được đính kèm tối đa 5 PDF.");
      return;
    }
    setActive(index);
    onBusyChange(true);
    try {
      const response = await fetch(
        document
          ? `${apiBase}/documents/${document.id}`
          : `${apiBase}/${campaignId}/documents`,
        {
          method: document ? "PUT" : "POST",
          headers: {
            "content-type": "application/pdf",
            "x-file-name": encodeURIComponent(file.name),
          },
          body: file,
        },
      );
      redirectExpiredUnitSession(apiBase, response.status);
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload.error === "giving_transition"
            ? "Chương trình đã đổi trạng thái. Tải lại trang trước khi cập nhật hồ sơ."
            : payload.error === "giving_pdf_required"
              ? "Nội dung file không phải PDF hợp lệ. File cũ được giữ nguyên nếu bạn đang thay thế."
              : "Không tải được tài liệu. Vui lòng kiểm tra quyền, định dạng và kích thước rồi thử lại.",
        );
      }
      setMessage(
        document
          ? "Đã thay thế tài liệu thành công."
          : "Đã tải tài liệu lên thành công.",
      );
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Không tải được tài liệu.",
      );
    } finally {
      setActive(null);
      onBusyChange(false);
      if (inputs.current[index]) inputs.current[index].value = "";
    }
  }
  async function remove(index: number, id: string) {
    setActive(index);
    onBusyChange(true);
    setError(null);
    setMessage("");
    try {
      const result = await mutationResult(
        `${apiBase}/documents/${id}`,
        "DELETE",
      );
      setError(result.error);
      if (!result.error) {
        setMessage("Đã xóa tài liệu.");
        router.refresh();
      }
    } finally {
      setActive(null);
      onBusyChange(false);
    }
  }
  return (
    <section className="giving-panel giving-document-panel">
      <header className="giving-document-heading">
        <FileIcon action="file" />
        <div>
          <h2>
            Hồ sơ đính kèm{" "}
            <span className="giving-document-count">
              ({documents.length}/5)
            </span>
          </h2>
          <p>
            Chỉ PDF, tối đa 10 MB/file. Lưu nội dung trước khi thêm, thay thế
            hoặc xóa tài liệu.
          </p>
        </div>
      </header>
      {error && (
        <p className="giving-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="giving-document-message" role="status">
          {message}
        </p>
      )}
      <div className="giving-document-slots">
        {Array.from({ length: 5 }, (_, index) => {
          const document = documents[index];
          return (
            <div
              className="giving-document-row"
              key={document?.id ?? `empty-${index}`}
              data-uploaded={Boolean(document)}
              aria-busy={active === index}
            >
              <span className="giving-document-symbol">
                <FileIcon action="file" />
                {document && <small>PDF</small>}
              </span>
              <div className="giving-document-name">
                {document ? (
                  <>
                    <strong>{document.name}</strong>
                    <small>
                      {document.size < 1048576
                        ? `${Math.max(1, Math.round(document.size / 1024))} KB`
                        : `${(document.size / 1048576).toFixed(2)} MB`}
                    </small>
                  </>
                ) : (
                  <>
                    <strong>Tài liệu {index + 1}</strong>
                    <span
                      className="giving-document-requirement"
                      data-required={index === 0}
                    >
                      {index === 0 ? "Bắt buộc" : "Tùy chọn"}
                    </span>
                  </>
                )}
              </div>
              {active === index ? (
                <span className="giving-document-pending" role="status">
                  Đang cập nhật…
                </span>
              ) : document ? (
                <span className="giving-document-success">
                  <FileIcon action="check" />
                  Đã tải lên
                </span>
              ) : !editable ? (
                <span className="giving-hint">Chưa đính kèm</span>
              ) : null}
              <div className="giving-document-actions">
                {document && (
                  <a
                    className="giving-file-action"
                    href={`/api/giving/documents/${document.id}?view=inline`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Xem ${document.name}`}
                  >
                    <FileIcon action="view" />
                    Xem
                  </a>
                )}
                {editable && (
                  <>
                    <input
                      hidden
                      className="giving-file-input"
                      ref={(node) => {
                        inputs.current[index] = node;
                      }}
                      type="file"
                      accept="application/pdf,.pdf"
                      aria-label={
                        document
                          ? `Thay thế ${document.name}`
                          : `Tải tài liệu ${index + 1}`
                      }
                      disabled={disabled || active !== null}
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        void upload(index, file);
                      }}
                    />
                    <button
                      className={`giving-file-action${document ? "" : " giving-file-upload"}`}
                      type="button"
                      disabled={disabled || active !== null}
                      onClick={() => inputs.current[index]?.click()}
                      aria-label={
                        document
                          ? `Thay thế ${document.name}`
                          : `Tải tài liệu ${index + 1}`
                      }
                    >
                      <FileIcon action={document ? "replace" : "upload"} />
                      {document ? "Thay thế" : "Tải lên"}
                    </button>
                    {document && (
                      <button
                        className="giving-file-action giving-file-delete"
                        type="button"
                        disabled={disabled || active !== null}
                        onClick={() => {
                          void remove(index, document.id);
                        }}
                        aria-label={`Xóa ${document.name}`}
                      >
                        <FileIcon action="delete" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="giving-document-footnote">
        Cần ít nhất 1 tài liệu PDF để gửi Admin kiểm duyệt.
      </p>
    </section>
  );
}
