"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { SocialPost } from "../../../lib/cong-dong";
import { mutate, mutationResult } from "../../../lib/gui-thay-doi-du-lieu";
import { MediaItem } from "./anh-video-bai-viet";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { ActionError } from "./thao-tac-tuong-tac";
import "./tuong-tac-bai-viet.css";

export const reactions = [
  { id: "like", emoji: "👍", label: "Thích" },
  { id: "love", emoji: "❤️", label: "Yêu thích" },
  { id: "care", emoji: "🥰", label: "Thương thương" },
  { id: "haha", emoji: "😂", label: "Haha" },
  { id: "wow", emoji: "😮", label: "Wow" },
  { id: "sad", emoji: "😢", label: "Buồn" },
  { id: "angry", emoji: "😡", label: "Phẫn nộ" },
];
const postCache = new Map<string, SocialPost>();
let postChannel: BroadcastChannel | undefined;
function sharedChannel() {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;
  if (!postChannel) {
    postChannel = new BroadcastChannel("alumni-post-interactions");
    postChannel.onmessage = (event) => {
      const next = event.data as SocialPost;
      if (typeof next?.id === "string") {
        postCache.set(next.id, next);
        window.dispatchEvent(
          new CustomEvent("community:post", { detail: next }),
        );
      }
    };
  }
  return postChannel;
}
export function usePost(post: SocialPost) {
  const [current, setCurrent] = useState(() => postCache.get(post.id) ?? post);
  const previous = useRef(post);
  useEffect(() => {
    if (previous.current !== post) {
      previous.current = post;
      postCache.set(post.id, post);
      setCurrent(post);
    }
  }, [post]);
  useEffect(() => {
    sharedChannel();
    const receive = (event: Event) => {
      const next = (event as CustomEvent<SocialPost>).detail;
      if (next.id === post.id) setCurrent(next);
    };
    window.addEventListener("community:post", receive);
    return () => window.removeEventListener("community:post", receive);
  }, [post.id]);
  return current;
}
export async function refreshPost(id: string) {
  try {
    const response = await fetch(`/api/community/posts/${id}`, {
      cache: "no-store",
    });
    if (response.ok) {
      const next = await response.json();
      postCache.set(id, next);
      window.dispatchEvent(new CustomEvent("community:post", { detail: next }));
      sharedChannel()?.postMessage(next);
    }
  } catch {
    /* The next request can retry a failed refresh without dropping the draft. */
  }
}
export function FocusComment({ postId }: { postId: string }) {
  return (
    <button
      type="button"
      className="button button-outline"
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("community:open-comments", { detail: postId }),
        )
      }
    >
      <FeedIcon name="comment" />
      Bình luận
    </button>
  );
}
export function InteractionDialog({
  title,
  close,
  children,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    label = useId();
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.showModal();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="post-interaction-dialog"
      aria-labelledby={label}
      onClose={(event) => {
        event.stopPropagation();
        close();
      }}
      onCancel={(event) => {
        event.stopPropagation();
        if (busy) event.preventDefault();
      }}
    >
      <header>
        <h2 id={label}>{title}</h2>
        <button
          type="button"
          aria-label="Đóng"
          disabled={busy}
          onClick={() => ref.current?.close()}
        >
          <FeedIcon name="close" />
        </button>
      </header>
      <div className="post-interaction-dialog-body">{children}</div>
    </dialog>
  );
}
function Status({ message }: { message: string }) {
  return message ? (
    <p className="post-interaction-status" role="status">
      {message}
    </p>
  ) : null;
}

export function ReactionAction({ post }: { post: SocialPost }) {
  const current = usePost(post),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [open, setOpen] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null),
    held = useRef(false);
  const hidePicker = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const kind = current.reaction ?? (current.liked ? "like" : null),
    chosen = reactions.find((r) => r.id === kind);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  useEffect(
    () => () => {
      if (hold.current) clearTimeout(hold.current);
      if (hidePicker.current) clearTimeout(hidePicker.current);
    },
    [],
  );
  async function choose(reaction: string | null) {
    if (busy) return;
    setBusy(true);
    setError("");
    setOpen(false);
    const message = await mutate(
      `/api/community/posts/${post.id}/reaction`,
      reaction ? "PUT" : "DELETE",
      reaction ? { reaction } : {},
    );
    if (message) setError(message);
    else await refreshPost(post.id);
    setBusy(false);
  }
  return (
    <span
      className="community-action post-reaction-action"
      ref={root}
      role="toolbar"
      aria-label="Cảm xúc"
      onMouseEnter={() => {
        if (hidePicker.current) clearTimeout(hidePicker.current);
        setOpen(true);
      }}
      onMouseLeave={() => {
        hidePicker.current = setTimeout(() => setOpen(false), 180);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className="button button-outline post-like"
        aria-pressed={Boolean(kind)}
        aria-label={chosen?.label ?? "Thích"}
        aria-busy={busy}
        disabled={busy}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") {
            held.current = false;
            hold.current = setTimeout(() => {
              held.current = true;
              setOpen(true);
            }, 450);
          }
        }}
        onPointerUp={() => {
          if (hold.current) clearTimeout(hold.current);
        }}
        onPointerCancel={() => {
          if (hold.current) clearTimeout(hold.current);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
          if (e.key === "Escape") setOpen(false);
        }}
        onClick={() => {
          if (held.current) {
            held.current = false;
            return;
          }
          void choose(kind ? null : "like");
        }}
      >
        {kind && kind !== "like" ? (
          <span className="post-chosen-emoji">{chosen?.emoji}</span>
        ) : (
          <FeedIcon name="like" />
        )}
        {chosen?.label ?? "Thích"}
      </button>
      <button
        className="reaction-access"
        type="button"
        aria-label="Chọn cảm xúc"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        ⌃
      </button>
      {open && (
        <fieldset
          className="post-reaction-picker"
          aria-label="Cảm xúc bài viết"
        >
          {reactions.map((r) => (
            <button
              type="button"
              key={r.id}
              disabled={busy}
              aria-label={r.label}
              aria-pressed={kind === r.id}
              title={r.label}
              onClick={() => void choose(kind === r.id ? null : r.id)}
            >
              {r.emoji}
            </button>
          ))}
        </fieldset>
      )}
      <ActionError message={error} onClose={() => setError("")} />
    </span>
  );
}

export function PostStats({ post }: { post: SocialPost }) {
  const current = usePost(post),
    [open, setOpen] = useState(false),
    [filter, setFilter] = useState(""),
    [page, setPage] = useState(1);
  const [people, setPeople] = useState<
      { id: string; full_name: string; reaction: string }[]
    >([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [more, setMore] = useState(false);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(
      `/api/community/posts/${post.id}/reactions?reaction=${filter}&page=${page}`,
      { signal: controller.signal },
    )
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const rows = await r.json();
        setPeople((old) => (page === 1 ? rows : [...old, ...rows]));
        setMore(rows.length === 20);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Chưa tải được danh sách cảm xúc.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [open, filter, page, post.id]);
  const top = Object.entries(current.reactions ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  return (
    <>
      <div className="community-post-stats post-live-stats">
        <button
          type="button"
          className="post-stat-reactions"
          onClick={() => {
            setPage(1);
            setOpen(true);
          }}
          aria-label={`${current.likes ?? 0} lượt cảm xúc`}
        >
          <span className="post-reaction-badges">
            {top.map(([kind]) => (
              <span key={kind} data-kind={kind}>
                {kind === "like" ? (
                  <FeedIcon name="like" />
                ) : (
                  reactions.find((r) => r.id === kind)?.emoji
                )}
              </span>
            ))}
          </span>
          <span>
            {current.likes
              ? current.liked && current.likes === 1
                ? "Bạn"
                : `${current.liked ? "Bạn và " : ""}${current.liked ? Math.max(0, current.likes - 1) : current.likes}${current.liked ? " người khác" : " lượt thích"}`
              : "Chưa có lượt thích"}
          </span>
        </button>
        <span className="post-stat-totals">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("community:open-comments", { detail: post.id }),
              )
            }
          >
            {current.comments ?? 0} bình luận
          </button>
          <span>·</span>
          <span>{current.reposts ?? 0} lượt đăng lại</span>
        </span>
      </div>
      {open && (
        <InteractionDialog
          title="Người đã bày tỏ cảm xúc"
          close={() => setOpen(false)}
        >
          <fieldset className="reaction-filter" aria-label="Lọc cảm xúc">
            <button
              type="button"
              aria-pressed={!filter}
              onClick={() => {
                setFilter("");
                setPage(1);
              }}
            >
              Tất cả {current.likes ?? 0}
            </button>
            {reactions.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={filter === r.id}
                aria-label={r.label}
                onClick={() => {
                  setFilter(r.id);
                  setPage(1);
                }}
              >
                {r.emoji} {current.reactions?.[r.id] ?? 0}
              </button>
            ))}
          </fieldset>
          <div className="reaction-people">
            {people.map((p) => (
              <Link key={p.id} href={`/community/profiles/${p.id}`}>
                <span className="comment-avatar">
                  {p.full_name
                    .split(/\s+/)
                    .slice(-2)
                    .map((s) => s[0])
                    .join("")}
                </span>
                <strong>{p.full_name}</strong>
                <span>{reactions.find((r) => r.id === p.reaction)?.emoji}</span>
              </Link>
            ))}
          </div>
          {!people.length && !loading && !error && (
            <p>Chưa có cảm xúc trong mục này.</p>
          )}
          <Status message={error} />
          {loading && <p role="status">Đang tải…</p>}
          {more && (
            <button
              type="button"
              disabled={loading}
              onClick={() => setPage(page + 1)}
            >
              Xem thêm
            </button>
          )}
        </InteractionDialog>
      )}
    </>
  );
}

export function SharePostDialog({ post }: { post: SocialPost }) {
  const [open, setOpen] = useState(false),
    [message, setMessage] = useState("");
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/community/posts/${post.id}`
      : "";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Đã sao chép liên kết");
    } catch {
      setMessage(
        "Chưa sao chép được. Bạn có thể chọn và sao chép liên kết bên dưới.",
      );
    }
  }
  return (
    <span className="community-action">
      <button
        type="button"
        className="button button-outline"
        onClick={() => {
          setOpen(true);
          setMessage("");
        }}
      >
        <FeedIcon name="share" />
        Chia sẻ
      </button>
      {open && (
        <InteractionDialog
          title="Chia sẻ bài viết"
          close={() => setOpen(false)}
        >
          <div className="share-post-preview">
            <strong>{post.author_name}</strong>
            <p>{post.body.slice(0, 240)}</p>
          </div>
          <p className="share-privacy">
            Người nhận chỉ xem được bài viết khi có quyền truy cập.
          </p>
          <div className="share-methods">
            <button type="button" onClick={() => void copy()}>
              <FeedIcon name="link" />
              Sao chép liên kết
            </button>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent("Bài viết trên VLU Alumni Hub")}&body=${encodeURIComponent(url)}`}
            >
              Email
            </a>
            {typeof navigator !== "undefined" &&
              typeof navigator.share === "function" && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.share({ url });
                      setMessage(
                        "Đã chuyển liên kết tới chức năng chia sẻ của thiết bị",
                      );
                    } catch (e) {
                      if (
                        !(e instanceof DOMException && e.name === "AbortError")
                      )
                        setMessage("Thiết bị chưa chia sẻ được liên kết.");
                    }
                  }}
                >
                  Chia sẻ qua ứng dụng
                </button>
              )}
          </div>
          <label className="share-link">
            Liên kết bài viết
            <input
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
          <Status message={message} />
        </InteractionDialog>
      )}
    </span>
  );
}

export function RepostAction({
  post,
  accountId,
}: {
  post: SocialPost;
  accountId?: string;
}) {
  const current = usePost(post),
    router = useRouter(),
    [open, setOpen] = useState(false),
    [quote, setQuote] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [body, setBody] = useState(""),
    [audience, setAudience] = useState("community");
  const key = useRef("");
  const [savedQuote, setSavedQuote] = useState<string | null>(null);
  if (accountId === post.author_id) return null;
  async function toggle(enabled: boolean) {
    if (busy) return;
    setBusy(true);
    const error = await mutate(
      `/api/community/posts/${post.id}/repost`,
      enabled ? "POST" : "DELETE",
      {},
    );
    setMessage(error ?? (enabled ? "Đã đăng lại bài viết" : "Đã hủy đăng lại"));
    if (!error) {
      await refreshPost(post.id);
      router.refresh();
      setOpen(false);
    }
    setBusy(false);
  }
  return (
    <span className="community-action post-repost">
      <button
        type="button"
        className="button button-outline"
        aria-pressed={current.reposted ?? false}
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen(!open)}
      >
        <FeedIcon name="repost" />
        {current.reposted ? "Đã đăng lại" : "Đăng lại"}
      </button>
      {open && (
        <div className="post-action-menu">
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggle(!current.reposted)}
          >
            <FeedIcon name="repost" />
            {current.reposted ? "Hủy đăng lại" : "Đăng lại ngay"}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setQuote(true);
              setMessage("");
              key.current = crypto.randomUUID();
            }}
          >
            <FeedIcon name="edit" />
            Đăng lại kèm suy nghĩ
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </div>
      )}
      {message && (
        <span className="repost-feedback" role="status">
          {message}
          {current.reposted && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void toggle(false)}
            >
              Hoàn tác
            </button>
          )}
          {savedQuote && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const error = await mutate(
                  `/api/community/posts/${savedQuote}`,
                  "DELETE",
                );
                setBusy(false);
                setMessage(error ?? "Đã hủy bài đăng lại kèm suy nghĩ.");
                if (!error) {
                  setSavedQuote(null);
                  router.refresh();
                }
              }}
            >
              Hoàn tác bài đăng lại
            </button>
          )}
        </span>
      )}
      {quote && (
        <InteractionDialog
          title="Đăng lại kèm suy nghĩ"
          busy={busy}
          close={() => {
            if (!busy) setQuote(false);
          }}
        >
          <form
            className="quote-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              const { error, data } = await mutationResult(
                `/api/community/posts/${post.id}/quote`,
                "POST",
                { body, audience, submission_key: key.current },
              );
              setBusy(false);
              setMessage(error ?? "Đã đăng lại bài viết.");
              if (!error) {
                setSavedQuote(data.id);
                setQuote(false);
                setBody("");
                router.refresh();
              }
            }}
          >
            <label>
              Ai có thể xem?
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              >
                <option value="community">Cộng đồng Alumni</option>
                <option value="connections">Người đã kết nối</option>
                <option value="private">Chỉ mình tôi</option>
              </select>
            </label>
            <label className="comment-sr-only" htmlFor={`quote-${post.id}`}>
              Suy nghĩ của bạn
            </label>
            <textarea
              id={`quote-${post.id}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={10000}
              required
              placeholder="Chia sẻ suy nghĩ của bạn…"
            />
            <div className="share-post-preview">
              <strong>{post.author_name}</strong>
              <p>{post.body}</p>
              <div className="quote-media">
                {post.media_ids.slice(0, 2).map((id, index) => (
                  <MediaItem key={id} id={id} index={index} admin={false} />
                ))}
              </div>
            </div>
            <p className="share-privacy">
              Bài đăng lại hiển thị ngay theo đối tượng bạn chọn. Bài gốc vẫn
              tuân theo quyền riêng tư của tác giả.
            </p>
            <Status message={message} />
            <footer>
              <button
                type="button"
                disabled={busy}
                onClick={() => setQuote(false)}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="button button-primary"
                disabled={busy || !body.trim()}
              >
                {busy ? "Đang gửi…" : "Đăng lại"}
              </button>
            </footer>
          </form>
        </InteractionDialog>
      )}
    </span>
  );
}

export function PostMenu({ post }: { post: SocialPost }) {
  const current = usePost(post),
    router = useRouter(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function update(
    path: string,
    method: string,
    body: Record<string, unknown>,
  ) {
    setBusy(true);
    const error = await mutate(path, method, body);
    setMessage(error ?? "");
    if (!error) {
      await refreshPost(post.id);
      router.refresh();
    }
    setBusy(false);
  }
  return (
    <details className="post-owner-menu">
      <summary aria-label="Tùy chọn bài viết">
        <FeedIcon name="more" />
      </summary>
      <div className="post-action-menu">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void update(
              `/api/community/posts/${post.id}/comment-settings`,
              "PATCH",
              { closed: !current.comments_closed },
            )
          }
        >
          {current.comments_closed ? "Bật bình luận" : "Tắt bình luận"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Xóa bài viết này?"))
              void update(`/api/community/posts/${post.id}`, "DELETE", {});
          }}
        >
          Xóa bài viết
        </button>
        <Status message={message} />
      </div>
    </details>
  );
}
