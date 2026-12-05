"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { CommentThread } from "./luong-binh-luan";
import "./binh-luan.css";
import type { SocialPost } from "../../../lib/cong-dong";

export function CommentDialog({
  postId,
  authorName,
  member,
  accountId,
  children,
  post,
}: {
  postId: string;
  authorName: string;
  member: boolean;
  accountId?: string;
  children: ReactNode;
  post: SocialPost;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const show = (event: Event) => {
      if ((event as CustomEvent).detail === postId) setOpen(true);
    };
    window.addEventListener("community:open-comments", show);
    return () => window.removeEventListener("community:open-comments", show);
  }, [postId]);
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
        className="button button-outline"
        type="button"
        onClick={() => setOpen(true)}
      >
        <FeedIcon name="comment" /> Bình luận
      </button>
      {open && (
        <dialog
          className="community-comment-dialog"
          ref={dialog}
          aria-labelledby={titleId}
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <header className="community-comment-dialog-heading">
            <h2 id={titleId}>Bài viết của {authorName}</h2>
            <button
              type="button"
              aria-label="Đóng bình luận"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              <FeedIcon name="close" />
            </button>
          </header>
          <CommentThread
            postId={postId}
            member={member}
            accountId={accountId}
            onBusyChange={setBusy}
            post={post}
          >
            {children}
          </CommentThread>
        </dialog>
      )}
    </>
  );
}
