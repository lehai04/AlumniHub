"use client";

import { useId, useRef, useState } from "react";
import { givingFilesError } from "../../lib/gui-chuong-trinh-tai-tro";
import "./chon-ho-so-tai-tro.css";

const fileKey = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}`;

export function GivingFilePicker({
  files,
  onChange,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const headingId = useId();
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  function addFiles(incoming: File[]) {
    if (disabled || !incoming.length) return;
    const combined = [
      ...new Map(
        [...files, ...incoming].map((file) => [fileKey(file), file]),
      ).values(),
    ];
    const invalid = givingFilesError(combined);
    setError(invalid);
    if (!invalid) onChange(combined);
  }
  return (
    <section className="giving-file-picker" aria-labelledby={headingId}>
      <header className="giving-picker-heading">
        <span className="giving-picker-step">04</span>
        <div>
          <h3 id={headingId}>Hồ sơ đính kèm</h3>
          <p>Kế hoạch, công văn hoặc đề xuất hợp tác của đơn vị.</p>
        </div>
        <span className="giving-picker-count">{files.length}/5 file</span>
      </header>
      <fieldset
        aria-label="Tải hồ sơ PDF"
        className="giving-picker-drop"
        data-dragging={dragging}
        aria-disabled={disabled}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(Array.from(event.dataTransfer.files));
        }}
      >
        <span className="giving-picker-upload-icon" aria-hidden="true">
          <PickerIcon kind="upload" />
        </span>
        <div className="giving-picker-prompt">
          <strong>Kéo thả hồ sơ PDF vào đây</strong>
          <p>Tối đa 5 file · Mỗi file không quá 10 MB</p>
        </div>
        <button
          type="button"
          className="giving-picker-browse"
          disabled={disabled || files.length >= 5}
          onClick={() => input.current?.click()}
        >
          <span aria-hidden="true">+</span>{" "}
          {files.length ? "Thêm file PDF" : "Chọn file PDF"}
        </button>
        <input
          ref={input}
          type="file"
          hidden
          accept="application/pdf,.pdf"
          multiple
          disabled={disabled}
          aria-label="Chọn hồ sơ PDF"
          onChange={(event) => {
            addFiles(Array.from(event.currentTarget.files ?? []));
            event.currentTarget.value = "";
          }}
        />
      </fieldset>
      {error && (
        <p className="giving-picker-error" role="alert">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="giving-picker-files" aria-label="Hồ sơ đã chọn">
          {files.map((file) => (
            <li key={fileKey(file)}>
              <span className="giving-picker-pdf" aria-hidden="true">
                <PickerIcon kind="file" />
                <small>PDF</small>
              </span>
              <div className="giving-picker-file-name">
                <strong>{file.name}</strong>
                <span>
                  {file.size >= 1048576
                    ? `${(file.size / 1048576).toFixed(1)} MB`
                    : `${Math.max(1, Math.round(file.size / 1024))} KB`}{" "}
                  · Đã chọn
                </span>
              </div>
              <button
                type="button"
                className="giving-picker-remove"
                aria-label={`Xóa ${file.name}`}
                disabled={disabled}
                onClick={() => {
                  onChange(
                    files.filter((item) => fileKey(item) !== fileKey(file)),
                  );
                  setError(null);
                }}
              >
                <PickerIcon kind="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="giving-picker-footnote">
        <PickerIcon kind="lock" /> Hồ sơ được tải lên khi bạn gửi duyệt.
      </p>
    </section>
  );
}

function PickerIcon({ kind }: { kind: "upload" | "file" | "close" | "lock" }) {
  const paths = {
    upload: "M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6",
    file: "M6 3h9l4 4v14H6V3Zm9 0v5h4M10 12h5M10 16h5",
    close: "m6 6 12 12M6 18 18 6",
    lock: "M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4M12 14v3",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}
