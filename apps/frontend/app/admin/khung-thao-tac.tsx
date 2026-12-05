"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

/** Nút thao tác mở một khung riêng, không dùng hàng accordion kéo dài. */
export function CmsActionPanel({
  title,
  triggerLabel = title,
  children,
}: {
  title: string;
  triggerLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!open) {
      if (element?.open) element.close();
      return;
    }
    element?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);
  return (
    <div className="cms-action-panel">
      <button
        className="cms-action-trigger"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
        <span aria-hidden="true">↗</span>
      </button>
      <dialog
        ref={dialog}
        className="cms-record-dialog"
        aria-labelledby={headingId}
        onClose={() => setOpen(false)}
      >
        <header>
          <h2 id={headingId}>{title}</h2>
          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </header>
        <div className="cms-record-body">{open ? children : null}</div>
      </dialog>
    </div>
  );
}
