"use client";

import Link from "next/link";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { SocialComment, SocialPost } from "../../../lib/cong-dong";
import { mutationResult } from "../../../lib/gui-thay-doi-du-lieu";
import { MediaItem } from "./anh-video-bai-viet";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { refreshPost, usePost } from "./tuong-tac-bai-viet";
import "./binh-luan.css";

function Initials({ name }: { name: string }) {
  return (
    <span className="comment-avatar" aria-hidden="true">
      {name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((p) => p[0])
        .join("")}
    </span>
  );
}
function commentDate(value: string) {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "Vừa xong";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} phút`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} giờ`;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}
type Person = { id: string; full_name: string };
export function CommentThread({
  postId,
  member,
  accountId,
  initialComments,
  initialPage = 1,
  onBusyChange,
  post,
  children,
}: {
  postId: string;
  member: boolean;
  accountId?: string;
  initialComments?: SocialComment[];
  initialPage?: number;
  onBusyChange?: (busy: boolean) => void;
  post?: SocialPost;
  children?: ReactNode;
}) {
  const [fallback] = useState(() => ({ id: postId }) as SocialPost);
  const current = usePost(post ?? fallback);
  const [comments, setComments] = useState<SocialComment[]>(
      initialComments ?? [],
    ),
    [page, setPage] = useState(initialPage),
    [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(!initialComments),
    [loadError, setLoadError] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [reply, setReply] = useState<SocialComment | null>(null),
    [editing, setEditing] = useState<string | null>(null),
    [body, setBody] = useState(""),
    [emoji, setEmoji] = useState(false);
  const [media, setMedia] = useState<string[]>([]),
    [uploading, setUploading] = useState(false),
    [mentions, setMentions] = useState<Person[]>([]),
    [suggestions, setSuggestions] = useState<Person[]>([]);
  const [replyBusy, setReplyBusy] = useState<string | null>(null),
    [moreReplies, setMoreReplies] = useState<Record<string, boolean>>({});
  const input = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null),
    gif = useRef<HTMLInputElement>(null),
    requestId = useRef(0),
    bodyId = useId();
  const endpoint = `/api/community/posts/${postId}/comments`,
    replyPrefix = reply?.parent_id ? `@${reply.author_name} ` : "",
    bodyLimit = 2000 - replyPrefix.length;
  const [hasMore, setHasMore] = useState(false),
    [selfName, setSelfName] = useState("Bạn");
  const busyRef = useRef(false);
  useEffect(() => {
    if (!member || !accountId) return;
    const c = new AbortController();
    fetch(`/api/community/profiles/${accountId}`, { signal: c.signal })
      .then(async (r) => {
        if (r.ok) setSelfName((await r.json()).person.full_name);
      })
      .catch(() => {});
    return () => c.abort();
  }, [accountId, member]);
  const reload = useCallback(
    async (signal?: AbortSignal) => {
      const request = ++requestId.current;
      setLoading(true);
      setLoadError("");
      try {
        const focus = new URLSearchParams(window.location.search).get(
          "comment",
        );
        const response = await fetch(
          `${endpoint}?page=${page}&sort=${sort}${focus ? `&focus=${encodeURIComponent(focus)}` : ""}`,
          {
            signal,
            cache: "no-store",
          },
        );
        if (!response.ok) throw new Error();
        const rows: SocialComment[] = await response.json();
        if (request === requestId.current) {
          setComments(rows);
          setHasMore(rows.filter((c) => !c.parent_id).length === 10);
          setMoreReplies({});
        }
      } catch {
        if (!signal?.aborted && request === requestId.current)
          setLoadError("Chưa tải được bình luận. Vui lòng thử lại.");
      } finally {
        if (!signal?.aborted && request === requestId.current)
          setLoading(false);
      }
    },
    [endpoint, page, sort],
  );
  useEffect(() => {
    const c = new AbortController();
    void reload(c.signal);
    return () => {
      c.abort();
      ++requestId.current;
    };
  }, [reload]);
  useEffect(() => {
    const focus = (e: Event) => {
      if ((e as CustomEvent).detail === postId) input.current?.focus();
    };
    window.addEventListener("community:open-comments", focus);
    return () => window.removeEventListener("community:open-comments", focus);
  }, [postId]);
  useEffect(() => {
    const query = body.match(/@([^@\n]{1,60})$/)?.[1];
    if (!query || mentions.some((p) => body.endsWith(`@${p.full_name} `))) {
      setSuggestions([]);
      return;
    }
    const c = new AbortController(),
      timer = setTimeout(() => {
        fetch(`/api/community/people?q=${encodeURIComponent(query)}`, {
          signal: c.signal,
        })
          .then(async (r) => {
            if (r.ok) setSuggestions((await r.json()).slice(0, 5));
          })
          .catch(() => {});
      }, 250);
    return () => {
      c.abort();
      clearTimeout(timer);
    };
  }, [body, mentions]);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("comment");
    if (id && comments.some((c) => c.id === id))
      document
        .getElementById(`comment-${id}`)
        ?.scrollIntoView({ block: "center" });
  }, [comments]);
  async function update(
    path: string,
    method: string,
    data: Record<string, unknown>,
    success: string,
    focusCreated = false,
  ) {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setMessage("");
    try {
      const { error, data: result } = await mutationResult(path, method, data);
      if (error) {
        setMessage(error);
        return false;
      }
      setMessage(success);
      await reload();
      if (focusCreated && result?.id) {
        try {
          const response = await fetch(
            `${endpoint}?focus=${result.id}&sort=${sort}`,
          );
          if (response.ok) {
            const focused: SocialComment[] = await response.json();
            setComments((old) => [
              ...focused,
              ...old.filter((c) => !focused.some((row) => row.id === c.id)),
            ]);
          }
        } catch {
          setMessage(
            "Đã gửi. Chưa tải được bình luận mới, vui lòng thử tải lại danh sách.",
          );
        }
      }
      await refreshPost(postId);
      return true;
    } finally {
      busyRef.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading || (!body.trim() && !media.length)) return;
    if (body.trim().length > bodyLimit) {
      setMessage(
        "Bình luận tối đa 2.000 ký tự, bao gồm tên người được trả lời.",
      );
      return;
    }
    if (
      await update(
        endpoint,
        "POST",
        {
          body: replyPrefix + body.trim(),
          media_ids: media,
          mentioned_ids: mentions
            .filter((p) => body.includes(`@${p.full_name}`))
            .map((p) => p.id),
          ...(reply
            ? { parent_id: reply.parent_id ?? reply.id, reply_to_id: reply.id }
            : {}),
        },
        reply ? "Đã gửi trả lời." : "Đã gửi bình luận.",
        true,
      )
    ) {
      setBody("");
      setReply(null);
      setMedia([]);
      setMentions([]);
      setEmoji(false);
      if (page !== 1) setPage(1);
      requestAnimationFrame(() => input.current?.focus());
    }
  }
  async function upload(files: FileList | null) {
    if (!files?.length || uploading) return;
    if (media.length + files.length > 4) {
      setMessage("Chọn tối đa 4 ảnh/GIF cho một bình luận.");
      return;
    }
    setUploading(true);
    onBusyChange?.(true);
    setMessage("");
    try {
      for (const item of Array.from(files)) {
        if (
          !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
            item.type,
          ) ||
          item.size > 10 * 1024 * 1024
        )
          throw new Error("Chọn ảnh JPG, PNG, WebP hoặc GIF không quá 10 MB.");
        const r = await fetch("/api/community/media", {
          method: "POST",
          headers: {
            "Content-Type": item.type,
            "X-File-Name": encodeURIComponent(item.name),
          },
          body: item,
        });
        const data = await r.json();
        if (!r.ok) throw new Error("Chưa tải được ảnh/GIF. Vui lòng thử lại.");
        setMedia((old) => [...old, data.id]);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Chưa tải được tệp.");
    } finally {
      setUploading(false);
      onBusyChange?.(false);
    }
  }
  async function loadReplies(root: SocialComment) {
    setReplyBusy(root.id);
    setMessage("");
    const count = comments.filter((c) => c.parent_id === root.id).length,
      replyPage = count < 10 ? 1 : Math.floor(count / 10) + 1;
    try {
      const r = await fetch(`${endpoint}?parent=${root.id}&page=${replyPage}`);
      if (!r.ok) throw new Error();
      const rows: SocialComment[] = await r.json();
      setComments((old) => [
        ...old.filter((c) => !rows.some((row) => row.id === c.id)),
        ...rows,
      ]);
      setMoreReplies((old) => ({ ...old, [root.id]: rows.length === 10 }));
    } catch {
      setMessage("Chưa tải được phản hồi. Vui lòng thử lại.");
    } finally {
      setReplyBusy(null);
    }
  }
  async function copyComment(c: SocialComment) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/community/posts/${postId}?comment=${c.id}`,
      );
      setMessage("Đã sao chép liên kết bình luận");
    } catch {
      setMessage("Chưa sao chép được liên kết. Vui lòng thử lại.");
    }
  }
  function renderComment(c: SocialComment) {
    return (
      <article
        id={`comment-${c.id}`}
        className={`comment-item${c.parent_id ? " comment-item-reply" : ""}${reply?.id === c.id ? " comment-item-active" : ""}`}
        key={c.id}
      >
        <Initials name={c.author_name} />
        <div className="comment-item-content">
          <div className="comment-bubble">
            {member ? (
              <Link href={`/community/profiles/${c.author_id}`}>
                {c.author_name}
              </Link>
            ) : (
              <strong>{c.author_name}</strong>
            )}
            <p className="comment-text">{c.body}</p>
          </div>
          {!!c.media_ids?.length && (
            <div className="comment-attachments">
              {c.media_ids.map((id, index) => (
                <MediaItem key={id} id={id} index={index} admin={false} />
              ))}
            </div>
          )}
          <div className="comment-meta">
            <time
              dateTime={c.created_at}
              title={new Date(c.created_at).toLocaleString("vi-VN")}
            >
              {commentDate(c.created_at)}
            </time>
            {c.edited_at && <span>Đã chỉnh sửa</span>}
            {c.hidden && accountId === post?.author_id && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void update(
                    `/api/community/comments/${c.id}/visibility`,
                    "PATCH",
                    { hidden: false },
                    "Đã hiện bình luận.",
                  )
                }
              >
                Hiện bình luận
              </button>
            )}
            {member && !c.unavailable && (
              <>
                <button
                  type="button"
                  className="comment-like"
                  aria-pressed={c.liked ?? false}
                  disabled={busy}
                  onClick={() =>
                    void update(
                      `/api/community/comments/${c.id}/like`,
                      c.liked ? "DELETE" : "POST",
                      {},
                      "",
                    )
                  }
                >
                  Thích
                </button>
                <button
                  type="button"
                  className="comment-reply-button"
                  aria-pressed={reply?.id === c.id}
                  disabled={busy || current.comments_closed}
                  onClick={() => {
                    setReply(c);
                    setMessage("");
                    requestAnimationFrame(() => input.current?.focus());
                  }}
                >
                  Trả lời
                </button>
                <details className="comment-more">
                  <summary
                    aria-label={`Tùy chọn bình luận của ${c.author_name}`}
                  >
                    •••
                  </summary>
                  <div className="comment-more-content">
                    <button type="button" onClick={() => void copyComment(c)}>
                      Sao chép liên kết
                    </button>
                    {accountId === c.author_id && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setEditing(editing === c.id ? null : c.id)
                          }
                        >
                          Chỉnh sửa
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Xóa bình luận? Các câu trả lời sẽ được giữ lại.",
                              )
                            )
                              void update(
                                `/api/community/comments/${c.id}`,
                                "DELETE",
                                {},
                                "Đã xóa bình luận.",
                              );
                          }}
                        >
                          Xóa bình luận
                        </button>
                      </>
                    )}
                    {accountId === post?.author_id && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void update(
                            `/api/community/comments/${c.id}/visibility`,
                            "PATCH",
                            { hidden: true },
                            "Đã ẩn bình luận.",
                          )
                        }
                      >
                        Ẩn bình luận
                      </button>
                    )}
                  </div>
                </details>
              </>
            )}
            {!!c.likes && !c.unavailable && (
              <span className="comment-like-count">
                <span>
                  <FeedIcon name="like" />
                </span>
                {c.likes}
              </span>
            )}
          </div>
          {editing === c.id && (
            <form
              className="comment-edit"
              onSubmit={async (e) => {
                e.preventDefault();
                const value = String(
                  new FormData(e.currentTarget).get("body") ?? "",
                ).trim();
                if (
                  await update(
                    `/api/community/comments/${c.id}`,
                    "PATCH",
                    { body: value },
                    "Đã cập nhật bình luận.",
                  )
                )
                  setEditing(null);
              }}
            >
              <label htmlFor={`${bodyId}-edit-${c.id}`}>
                Chỉnh sửa bình luận
              </label>
              <textarea
                id={`${bodyId}-edit-${c.id}`}
                name="body"
                defaultValue={c.body}
                maxLength={2000}
                disabled={busy}
              />
              <div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setEditing(null)}
                >
                  Hủy
                </button>
                <button type="submit" disabled={busy}>
                  Lưu bình luận
                </button>
              </div>
            </form>
          )}
        </div>
      </article>
    );
  }
  const roots = comments.filter((c) => !c.parent_id);
  return (
    <section
      className="community-comment-thread"
      id="community-comments"
      aria-label="Bình luận bài viết"
    >
      <div className="comment-scroll-region">
        {children}
        <div className="comment-thread-heading">
          <label className="comment-sort">
            <span className="comment-sr-only">Sắp xếp bình luận</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">Tất cả bình luận</option>
              <option value="newest">Mới nhất</option>
              <option value="relevant">Phù hợp nhất</option>
            </select>
            <FeedIcon name="chevron" />
          </label>
          {loading && <span role="status">Đang tải…</span>}
        </div>
        {loadError ? (
          <div className="comment-load-error" role="alert">
            <p>{loadError}</p>
            <button type="button" onClick={() => void reload()}>
              Thử lại
            </button>
          </div>
        ) : (
          <>
            {!loading && !comments.length && (
              <p className="comment-empty">
                Chưa có bình luận. Hãy chia sẻ cảm nghĩ của bạn.
              </p>
            )}
            <div className="comment-list">
              {roots.map((root) => {
                const replies = comments.filter((c) => c.parent_id === root.id);
                return (
                  <div className="comment-conversation" key={root.id}>
                    {renderComment(root)}
                    {replies.map(renderComment)}
                    {((root.reply_count ?? 0) > replies.length ||
                      moreReplies[root.id]) && (
                      <button
                        className="comment-expand-replies"
                        type="button"
                        disabled={replyBusy === root.id}
                        onClick={() => void loadReplies(root)}
                      >
                        {replyBusy === root.id
                          ? "Đang tải…"
                          : `Xem thêm ${Math.max(0, (root.reply_count ?? 0) - replies.length)} phản hồi`}
                        <FeedIcon name="chevron" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
        {(page > 1 || hasMore) && (
          <nav className="comment-pagination" aria-label="Phân trang bình luận">
            <button
              type="button"
              disabled={loading || busy || page === 1}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </button>
            <span>Trang {page}</span>
            <button
              type="button"
              disabled={loading || busy || !hasMore}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </button>
          </nav>
        )}
      </div>
      <div className="comment-compose-sticky">
        {member && !current.comments_closed ? (
          <>
            {reply && (
              <div className="comment-reply-to">
                <span className="comment-reply-context">
                  <strong>Đang trả lời {reply.author_name}</strong>
                  <span>{reply.body}</span>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setReply(null)}
                >
                  Hủy trả lời
                </button>
              </div>
            )}
            {!!media.length && (
              <div className="comment-pending-media">
                {media.map((id, index) => (
                  <div key={id}>
                    <MediaItem id={id} index={index} admin={false} />
                    <button
                      type="button"
                      aria-label="Gỡ ảnh đính kèm"
                      disabled={busy || uploading}
                      onClick={() =>
                        setMedia((old) => old.filter((value) => value !== id))
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {suggestions.length > 0 && (
              <div className="comment-mentions">
                {suggestions.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => {
                      setBody(
                        body.replace(/@([^@\n]{1,60})$/, `@${p.full_name} `),
                      );
                      setMentions((old) =>
                        old.some((item) => item.id === p.id)
                          ? old
                          : [...old, p],
                      );
                      setSuggestions([]);
                      input.current?.focus();
                    }}
                  >
                    {p.full_name}
                  </button>
                ))}
              </div>
            )}
            <form className="comment-compose" onSubmit={submit}>
              <Initials name={selfName} />
              <div className="comment-compose-box">
                <label className="comment-sr-only" htmlFor={bodyId}>
                  {reply ? `Trả lời ${reply.author_name}` : "Viết bình luận"}
                </label>
                <textarea
                  id={bodyId}
                  ref={input}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={bodyLimit}
                  rows={1}
                  disabled={busy}
                  placeholder={
                    reply ? `Trả lời ${reply.author_name}…` : "Viết bình luận…"
                  }
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <button
                  type="button"
                  aria-label="Chèn cảm xúc vào bình luận"
                  aria-expanded={emoji}
                  disabled={busy}
                  onClick={() => setEmoji(!emoji)}
                >
                  <FeedIcon name="smile" />
                </button>
                <button
                  type="button"
                  aria-label="Đính kèm ảnh"
                  disabled={busy || uploading}
                  onClick={() => file.current?.click()}
                >
                  <FeedIcon name="image" />
                </button>
                <button
                  type="button"
                  aria-label="Đính kèm GIF"
                  disabled={busy || uploading}
                  onClick={() => gif.current?.click()}
                >
                  <span className="comment-gif-icon">GIF</span>
                </button>
                {(body.trim() || media.length > 0) && (
                  <button
                    type="submit"
                    className="comment-send"
                    aria-label={reply ? "Gửi trả lời" : "Gửi bình luận"}
                    disabled={busy || uploading}
                  >
                    <FeedIcon name="send" />
                  </button>
                )}
              </div>
              <input
                hidden
                ref={file}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  void upload(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                hidden
                ref={gif}
                type="file"
                accept="image/gif"
                onChange={(e) => {
                  void upload(e.target.files);
                  e.target.value = "";
                }}
              />
            </form>
            {emoji && (
              <div className="comment-emojis">
                {["😊", "❤️", "🎉", "👏", "🎓", "🤝", "😂", "😮"].map(
                  (value) => (
                    <button
                      type="button"
                      key={value}
                      aria-label={`Chèn ${value}`}
                      onClick={() => {
                        const start =
                            input.current?.selectionStart ?? body.length,
                          end = input.current?.selectionEnd ?? start;
                        setBody(
                          (
                            body.slice(0, start) +
                            value +
                            body.slice(end)
                          ).slice(0, bodyLimit),
                        );
                        setEmoji(false);
                        requestAnimationFrame(() => input.current?.focus());
                      }}
                    >
                      {value}
                    </button>
                  ),
                )}
              </div>
            )}
            {(busy || uploading || body.length > 1800) && (
              <p className="comment-compose-hint">
                {uploading
                  ? "Đang tải tệp…"
                  : busy
                    ? "Đang gửi…"
                    : `${body.length} / ${bodyLimit} ký tự`}
              </p>
            )}
          </>
        ) : (
          <p className="comment-empty">
            {current.comments_closed
              ? "Tác giả đã tắt bình luận cho bài viết này."
              : "Đăng nhập bằng tài khoản Alumni đã xác minh để bình luận."}
          </p>
        )}
        <output className="comment-status" aria-live="polite">
          {message}
        </output>
      </div>
    </section>
  );
}
