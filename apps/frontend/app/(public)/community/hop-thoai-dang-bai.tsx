"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { PostEditor, type PostEditorHandle } from "./soan-bai-cong-dong";
import "./soan-bai-cong-dong.css";

export function PostComposer({
  accountId,
  authorName,
}: {
  accountId: string;
  authorName: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );
  function closeDialog() {
    setClosing(true);
    closeTimer.current = setTimeout(() => dialog.current?.close(), 120);
  }
  const editor = useRef<PostEditorHandle>(null);
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 6500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        className="community-create-post"
        type="button"
        onClick={() => {
          setClosing(false);
          setOpen(true);
        }}
      >
        <FeedIcon name="edit" /> Tạo bài viết
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="community-post-dialog"
          data-closing={closing}
          aria-labelledby={titleId}
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) editor.current?.requestClose();
          }}
          onClose={() => setOpen(false)}
        >
          <PostEditor
            ref={editor}
            titleId={titleId}
            authorName={authorName}
            accountId={accountId}
            onBusyChange={setBusy}
            onClose={closeDialog}
            onSuccess={(message) => {
              setToast(message);
              closeDialog();
            }}
          />
        </dialog>
      )}
      {toast && (
        <div className="community-post-toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
