"use client";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type Ref,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { SocialPost } from "../../../lib/cong-dong";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import {
  backgroundColors,
  type ComposerScreen,
  composerTools,
  documentMime,
  emptyDraft,
  fileMime,
  type PostDraft,
  type PostExtras,
  type PostMedia,
  validLink,
} from "../../../lib/soan-bai";
import { MediaItem } from "./anh-video-bai-viet";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { PostExtrasPreview } from "./noi-dung-bo-sung";
import { ComposerPanel, screenTitles } from "./tuy-chon-bai-viet";
import { LinkPreview } from "./xem-truoc-lien-ket";
import "./soan-bai-cong-dong.css";

export type PostEditorHandle = { requestClose: () => void };
const mediaAccept = "image/jpeg,image/png,image/webp,video/mp4,video/webm";
const documentAccept = ".pdf,.docx,.xlsx,.pptx,.txt";
const pendingKey = (file: File) =>
  `pending:${file.name}:${file.size}:${file.lastModified}`;
const initialExtras = {
  tags: [],
  feeling: "",
  location: "",
  background: "white",
};
function upload(
  file: File,
  onProgress: (percent: number) => void,
): Promise<PostMedia> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/community/media");
    request.timeout = 600000;
    request.setRequestHeader("Content-Type", fileMime(file));
    request.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
    request.upload.onprogress = (event) => {
      if (event.lengthComputable)
        onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () =>
      reject(new Error("Mất kết nối khi tải tệp. Vui lòng thử lại."));
    request.ontimeout = () =>
      reject(new Error("Tải tệp quá thời gian chờ. Vui lòng thử lại."));
    request.onload = () => {
      try {
        const data = JSON.parse(request.responseText);
        if (request.status >= 200 && request.status < 300) resolve(data);
        else
          reject(
            new Error(
              data.error === "media_storage_unconfigured"
                ? "Kho tệp chưa được cấu hình. Vui lòng liên hệ quản trị viên."
                : data.error === "career_rate_limited"
                  ? "Bạn đã tải nhiều tệp trong một phút. Vui lòng chờ rồi thử lại."
                  : data.error === "media_upload_busy"
                    ? "Một tệp khác đang được tải lên. Vui lòng thử lại sau."
                    : data.error === "invalid_document"
                      ? "Tài liệu không hợp lệ hoặc có nội dung chủ động không được hỗ trợ."
                      : data.error === "invalid_video"
                        ? "Video không hợp lệ hoặc dài quá 10 phút."
                        : "Không tải được tệp. Kiểm tra định dạng, dung lượng và thử lại.",
            ),
          );
      } catch {
        reject(new Error("Không nhận được phản hồi tải tệp."));
      }
    };
    request.send(file);
  });
}

export function PostEditor({
  post,
  authorName = post?.author_name ?? "Thành viên Alumni",
  accountId,
  onBusyChange,
  onClose,
  onSuccess,
  ref,
  titleId: externalTitleId,
}: {
  post?: SocialPost;
  authorName?: string;
  accountId?: string;
  onBusyChange?: (busy: boolean) => void;
  onClose?: () => void;
  onSuccess?: (message: string) => void;
  ref?: Ref<PostEditorHandle>;
  titleId?: string;
}) {
  const router = useRouter(),
    ownTitleId = useId(),
    bodyId = useId();
  const titleId = externalTitleId ?? ownTitleId;
  const [draft, setDraft] = useState<PostDraft>(() => ({
    body: post?.body ?? "",
    links: post?.links ?? [],
    media_ids: post?.media_ids ?? [],
    audience: post?.audience ?? "community",
    scheduled_at: post?.scheduled_at ?? null,
    extras: { ...initialExtras, ...post?.extras },
    submission_key: "",
  }));
  const [screen, setScreen] = useState<ComposerScreen>("compose"),
    [files, setFiles] = useState<File[]>([]),
    [media, setMedia] = useState<PostMedia[]>([]),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!post && Boolean(accountId)),
    [message, setMessage] = useState(""),
    [showEmoji, setShowEmoji] = useState(false),
    [progress, setProgress] = useState<{
      name: string;
      percent: number;
    } | null>(null);
  const [attachmentOrder, setAttachmentOrder] = useState<string[]>([]);
  const attachments: { key: string; id?: string; file?: File }[] = [
    ...draft.media_ids.map((id) => ({ key: id, id })),
    ...files.map((file) => ({ key: pendingKey(file), file })),
  ];
  const currentKeys = attachments.map((item) => item.key);
  const attachmentKeys = [
    ...attachmentOrder.filter((key) => currentKeys.includes(key)),
    ...currentKeys.filter((key) => !attachmentOrder.includes(key)),
  ];
  const orderedAttachments = attachmentKeys.map(
    (key) => attachments.find((item) => item.key === key)!,
  );
  const lock = useRef(false),
    fileInput = useRef<HTMLInputElement>(null),
    bodyInput = useRef<HTMLTextAreaElement>(null),
    panelRef = useRef<HTMLDivElement>(null),
    baseline = useRef(""),
    accept = useRef(mediaAccept),
    replace = useRef<{ kind: "pending" | "uploaded"; index: number } | null>(
      null,
    ),
    pendingChange = useRef<(() => void) | null>(null);
  const legacyKey =
    accountId && !post ? `alumni:community-draft:${accountId}` : null;
  const initialDraft = useRef(draft);
  const editing = Boolean(post);
  const dirty = JSON.stringify(draft) !== baseline.current || files.length > 0;
  const hasContent = Boolean(
    draft.body.trim() ||
      draft.links.length ||
      draft.media_ids.length ||
      files.length ||
      draft.extras.poll ||
      draft.extras.event ||
      draft.extras.job ||
      draft.extras.milestone,
  );
  useEffect(() => {
    let active = true;
    async function restore() {
      let next = {
        ...initialDraft.current,
        submission_key: crypto.randomUUID(),
      };
      if (!editing && accountId) {
        try {
          const response = await fetch("/api/community/draft");
          if (!response.ok) throw new Error();
          const saved = (await response.json()).content;
          if (
            saved &&
            typeof saved.body === "string" &&
            Array.isArray(saved.media_ids) &&
            saved.extras
          )
            next = {
              ...next,
              ...saved,
              submission_key: saved.submission_key || crypto.randomUUID(),
            };
          else if (legacyKey) {
            try {
              const old = JSON.parse(localStorage.getItem(legacyKey) ?? "null");
              if (old)
                next = {
                  ...next,
                  body: String(old.body ?? ""),
                  links: String(old.links ?? "")
                    .split(/\r?\n/)
                    .filter(Boolean),
                };
            } catch {}
          }
        } catch {
          if (active)
            setMessage(
              "Chưa tải được nháp đã lưu. Bạn có thể đóng và mở lại để thử lại.",
            );
        }
      }
      if (active) {
        setDraft(next);
        baseline.current = JSON.stringify(next);
        setLoading(false);
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [accountId, editing, legacyKey]);
  useEffect(() => {
    if (!draft.media_ids.length) {
      setMedia([]);
      return;
    }
    const controller = new AbortController();
    void Promise.all(
      draft.media_ids.map(async (id) => {
        try {
          const r = await fetch(`/api/community/media/${id}?metadata=1`, {
            signal: controller.signal,
          });
          if (r.ok) return { id, ...(await r.json()) };
        } catch {}
        return { id, mime: "" };
      }),
    ).then((items) => {
      if (!controller.signal.aborted) setMedia(items);
    });
    return () => controller.abort();
  }, [draft.media_ids]);
  useEffect(() => {
    if (screen !== "compose") {
      panelRef.current?.focus();
    } else bodyInput.current?.focus();
  }, [screen]);
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
  function requestClose() {
    if (lock.current || loading) return;
    if (dirty) setScreen("discard");
    else onClose?.();
  }
  useImperativeHandle(ref, () => ({ requestClose }));
  function setWorking(value: boolean) {
    lock.current = value;
    setBusy(value);
    onBusyChange?.(value);
  }
  function chooseFiles(kind: string) {
    accept.current =
      kind === "documents"
        ? documentAccept
        : kind === "gif"
          ? "image/gif"
          : mediaAccept;
    if (fileInput.current) {
      fileInput.current.accept = accept.current;
      fileInput.current.click();
    }
  }
  function addFiles(selected: File[]) {
    if (lock.current) return;
    setMessage("");
    const supported = [
      ...Object.values(documentMime),
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "video/mp4",
      "video/webm",
    ];
    if (
      selected.some(
        (file) =>
          !supported.includes(fileMime(file)) ||
          file.size < 1 ||
          file.size >
            (fileMime(file).startsWith("video/") ? 500 : 10) * 1024 * 1024,
      )
    ) {
      setMessage(
        "Ảnh/GIF/tài liệu tối đa 10 MB; video MP4/WebM tối đa 500 MB. Chỉ nhận JPG, PNG, WebP, GIF, PDF, DOCX, XLSX, PPTX và TXT.",
      );
      return;
    }
    const replacement = replace.current;
    replace.current = null;
    const pending =
      replacement?.kind === "pending"
        ? files.filter((_, i) => i !== replacement.index)
        : files;
    const uploaded =
      replacement?.kind === "uploaded"
        ? draft.media_ids.filter((_, i) => i !== replacement.index)
        : draft.media_ids;
    const next = [...pending, ...selected].filter(
      (f, i, a) =>
        a.findIndex(
          (o) =>
            o.name === f.name &&
            o.size === f.size &&
            o.lastModified === f.lastModified,
        ) === i,
    );
    const known = media
      .filter((m) => uploaded.includes(m.id))
      .map((m) => m.mime)
      .concat(next.map(fileMime));
    if (
      next.length + uploaded.length > 11 ||
      known.filter((m) => m.startsWith("image/")).length > 10 ||
      known.filter((m) => m.startsWith("video/")).length > 1
    ) {
      setMessage("Mỗi bài tối đa 11 tệp, gồm tối đa 10 ảnh/GIF và 1 video.");
      return;
    }
    const commit = () => {
      setFiles(next);
      setDraft((current) => ({
        ...current,
        media_ids: uploaded,
        extras: { ...current.extras, background: "white" },
      }));
      setScreen("compose");
    };
    if (draft.extras.background !== "white") {
      pendingChange.current = commit;
      setScreen("conflict");
      return;
    }
    commit();
  }
  function tool(name: string) {
    if (["media", "documents", "gif"].includes(name)) {
      chooseFiles(name);
      return;
    }
    setScreen(name as ComposerScreen);
  }
  function apply(patch: Partial<PostDraft>) {
    if (patch.extras) {
      const extras = patch.extras;
      if (
        extras.background !== "white" &&
        (draft.body.length > 300 ||
          draft.media_ids.length ||
          files.length ||
          extras.poll)
      ) {
        if (screen === "background") {
          setMessage(
            "Nền màu chỉ dùng cho văn bản tối đa 300 ký tự, không có tệp hoặc poll.",
          );
          return;
        }
        const nextPatch = {
          ...patch,
          extras: { ...extras, background: "white" },
        };
        pendingChange.current = () => {
          setDraft((current) => ({ ...current, ...nextPatch }));
          setScreen("compose");
        };
        setScreen("conflict");
        return;
      }
    }
    setDraft((current) => ({ ...current, ...patch }));
    setScreen("compose");
    setMessage("");
  }
  function removeExtra(key: keyof PostExtras) {
    setDraft((current) => {
      const extras = { ...current.extras };
      if (key === "tags") {
        extras.tags = [];
        extras.tagged_people = [];
      } else if (key === "feeling" || key === "location") extras[key] = "";
      else if (key === "background") extras.background = "white";
      else {
        delete extras[key];
        if (key === "event") delete extras.event_preview;
        if (key === "job") delete extras.job_preview;
      }
      return { ...current, extras };
    });
  }
  async function uploadFiles() {
    let ids = [...draft.media_ids];
    let order = [...attachmentKeys];
    // Keep each completed upload in state so failed submissions can be retried without duplicates.
    for (const file of files) {
      setProgress({ name: file.name, percent: 0 });
      const item = await upload(file, (percent) =>
        setProgress({ name: file.name, percent }),
      );
      order = order.map((key) => (key === pendingKey(file) ? item.id : key));
      ids = order.filter((key) => !key.startsWith("pending:"));
      setAttachmentOrder(order);
      setDraft((current) => ({ ...current, media_ids: ids }));
      setFiles((current) => current.filter((f) => f !== file));
    }
    setProgress(null);
    return ids;
  }
  async function saveDraft(close = false) {
    if (lock.current || loading) return;
    setWorking(true);
    setMessage("");
    try {
      const ids = await uploadFiles();
      const saved = { ...draft, media_ids: ids };
      const error = await mutate("/api/community/draft", "PUT", saved);
      if (error) throw new Error(error);
      baseline.current = JSON.stringify(saved);
      if (legacyKey) {
        try {
          localStorage.removeItem(legacyKey);
        } catch {
          /* The server draft has already been saved. */
        }
      }
      setMessage("Đã lưu nháp, gồm các tệp đính kèm.");
      if (close) onClose?.();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Chưa lưu được nháp.");
    } finally {
      setProgress(null);
      setWorking(false);
    }
  }
  async function discard() {
    if (lock.current) return;
    setWorking(true);
    const error = await mutate("/api/community/draft", "DELETE");
    setWorking(false);
    if (error) {
      setMessage(error);
      return;
    }
    if (legacyKey) {
      try {
        localStorage.removeItem(legacyKey);
      } catch {
        /* Server-side deletion already succeeded. */
      }
    }
    onClose?.();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || loading || !hasContent) return;
    if (draft.links.some((link) => !validLink(link))) {
      setMessage("Kiểm tra liên kết HTTP/HTTPS trước khi đăng.");
      return;
    }
    if (draft.scheduled_at && Date.parse(draft.scheduled_at) <= Date.now()) {
      setScreen("schedule");
      setMessage("Giờ hẹn đã qua. Vui lòng chọn lại hoặc hủy lịch đăng.");
      return;
    }
    setWorking(true);
    setMessage("");
    try {
      const ids = await uploadFiles();
      const error = await mutate(
        `/api/community/posts${post ? `/${post.id}` : ""}`,
        post ? "PATCH" : "POST",
        { ...draft, topic: post?.topic ?? "intro", media_ids: ids },
      );
      if (error) throw new Error(error);
      if (!post) await mutate("/api/community/draft", "DELETE");
      if (legacyKey) {
        try {
          localStorage.removeItem(legacyKey);
        } catch {}
      }
      baseline.current = JSON.stringify(draft);
      setFiles([]);
      const success = post
        ? "Đã gửi bản sửa để Admin duyệt."
        : "Đăng bài thành công. Bài viết đang chờ Admin duyệt.";
      setMessage(success);
      router.refresh();
      onSuccess?.(success);
      if (!post && !onSuccess) {
        const next = emptyDraft();
        setDraft(next);
        baseline.current = JSON.stringify(next);
      }
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Chưa đăng được bài. Nội dung của bạn được giữ lại.",
      );
    } finally {
      setProgress(null);
      setWorking(false);
    }
  }
  function moveFile(index: number, delta: number) {
    const order = [...attachmentKeys];
    [order[index], order[index + delta]] = [order[index + delta], order[index]];
    setAttachmentOrder(order);
    setDraft((current) => ({
      ...current,
      media_ids: order.filter((key) => !key.startsWith("pending:")),
    }));
  }
  function replaceAttachment(item: { id?: string; file?: File }) {
    const mime = item.file
      ? fileMime(item.file)
      : (media.find((m) => m.id === item.id)?.mime ?? "");
    replace.current = item.file
      ? { kind: "pending", index: files.indexOf(item.file) }
      : { kind: "uploaded", index: draft.media_ids.indexOf(item.id!) };
    chooseFiles(
      mime === "image/gif"
        ? "gif"
        : mime.startsWith("image/") || mime.startsWith("video/")
          ? "media"
          : "documents",
    );
  }
  const background =
    backgroundColors[draft.extras.background] ?? backgroundColors.white;
  return (
    <form
      className="community-form community-post-editor"
      onSubmit={submit}
      aria-busy={busy || loading}
    >
      <header
        className={`community-post-dialog-heading ${screen !== "compose" ? "community-subscreen-heading" : ""}`}
      >
        {screen !== "compose" && (
          <button
            type="button"
            aria-label="Quay lại tạo bài viết"
            disabled={busy}
            onClick={() => setScreen("compose")}
          >
            <FeedIcon name="back" />
          </button>
        )}
        <h2 id={titleId}>
          {post && screen === "compose"
            ? "Chỉnh sửa bài viết"
            : screenTitles[screen]}
        </h2>
        {onClose && (
          <button
            type="button"
            aria-label="Đóng khung tạo bài viết"
            disabled={busy || loading}
            onClick={requestClose}
          >
            <FeedIcon name="close" />
          </button>
        )}
      </header>
      <fieldset className="community-editor-fields" disabled={busy || loading}>
        <input
          ref={fileInput}
          type="file"
          multiple
          tabIndex={-1}
          hidden
          accept={mediaAccept}
          aria-label="Chọn tệp đính kèm"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <div ref={panelRef} className="community-screen-focus" tabIndex={-1} />
        {screen === "compose" ? (
          <>
            <div className="community-editor-author">
              <span className="community-editor-avatar" aria-hidden="true">
                {authorName
                  .trim()
                  .split(/\s+/)
                  .slice(-2)
                  .map((p) => p[0])
                  .join("")}
              </span>
              <div>
                <strong>
                  {authorName}
                  {draft.extras.feeling && (
                    <span className="community-author-status">
                      {" "}
                      · {draft.extras.feeling}
                    </span>
                  )}
                </strong>
                <label className="community-editor-audience">
                  <FeedIcon name="people" />
                  <select
                    aria-label="Đối tượng xem bài viết"
                    value={draft.audience}
                    onChange={(e) =>
                      setDraft((current) => ({
                        ...current,
                        audience: e.target.value,
                      }))
                    }
                  >
                    <option value="community">Cộng đồng Alumni</option>
                    <option value="connections">Người đã kết nối</option>
                    <option value="private">Chỉ mình tôi</option>
                  </select>
                </label>
                {draft.extras.location && (
                  <small className="community-author-location">
                    <FeedIcon name="pin" />
                    {draft.extras.location}
                  </small>
                )}
              </div>
            </div>
            <div
              className="community-editor-writing"
              data-colored={draft.extras.background !== "white"}
              style={{
                background: background.background,
                color: background.color,
              }}
            >
              <label className="community-editor-sr-only" htmlFor={bodyId}>
                Nội dung bài viết
              </label>
              <textarea
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(Array.from(e.dataTransfer.files));
                }}
                ref={bodyInput}
                id={bodyId}
                rows={5}
                maxLength={10000}
                value={draft.body}
                style={{ background: "transparent", color: "inherit" }}
                placeholder="Bạn đang nghĩ gì? Hãy chia sẻ cùng cộng đồng Alumni..."
                onChange={(e) => {
                  const body = e.target.value;
                  if (
                    body.length > 300 &&
                    draft.extras.background !== "white"
                  ) {
                    setMessage(
                      "Nền màu hỗ trợ tối đa 300 ký tự. Chọn nền mặc định để viết dài hơn.",
                    );
                    return;
                  }
                  setDraft((current) => ({ ...current, body }));
                }}
              />
              <div className="community-editor-writing-footer">
                <span>
                  {draft.body.length.toLocaleString("vi-VN")} / 10.000
                </span>
                <button
                  type="button"
                  aria-label="Thêm emoji"
                  aria-expanded={showEmoji}
                  onClick={() => setShowEmoji(!showEmoji)}
                >
                  <FeedIcon name="smile" />
                </button>
              </div>
            </div>
            {showEmoji && (
              <div className="community-editor-emojis">
                {[
                  "😊",
                  "❤️",
                  "🎉",
                  "👏",
                  "💡",
                  "🤝",
                  "🎓",
                  "✨",
                  "🙏",
                  "💼",
                  "📚",
                  "🏆",
                ].map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    aria-label={`Chèn ${emoji}`}
                    onClick={() => {
                      const start =
                          bodyInput.current?.selectionStart ??
                          draft.body.length,
                        end = bodyInput.current?.selectionEnd ?? start;
                      const body =
                        draft.body.slice(0, start) +
                        emoji +
                        draft.body.slice(end);
                      if (
                        body.length >
                        (draft.extras.background === "white" ? 10000 : 300)
                      )
                        return;
                      setDraft((current) => ({ ...current, body }));
                      setShowEmoji(false);
                      requestAnimationFrame(() => {
                        bodyInput.current?.focus();
                        bodyInput.current?.setSelectionRange(
                          start + emoji.length,
                          start + emoji.length,
                        );
                      });
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <PostExtrasPreview
              extras={draft.extras}
              onRemove={removeExtra}
              onEdit={(name) => setScreen(name as ComposerScreen)}
            />
            {draft.links.map((link, index) => (
              <div className="community-editor-link-preview" key={link}>
                <FeedIcon name="link" />
                <LinkPreview url={link} />
                <button
                  type="button"
                  aria-label="Chỉnh sửa liên kết"
                  onClick={() => setScreen("links")}
                >
                  <FeedIcon name="edit" />
                </button>
                <button
                  type="button"
                  aria-label="Gỡ liên kết"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      links: current.links.filter((_, i) => i !== index),
                    }))
                  }
                >
                  <FeedIcon name="close" />
                </button>
              </div>
            ))}
            {orderedAttachments.length > 0 && (
              <div className="community-file-previews">
                {orderedAttachments.map((item, index) => (
                  <div className="community-file-preview" key={item.key}>
                    {item.file ? (
                      <PendingFile file={item.file} />
                    ) : (
                      <>
                        <MediaItem id={item.id!} index={index} admin={false} />
                        <small>
                          {media.find((m) => m.id === item.id)?.name}
                        </small>
                      </>
                    )}
                    <div>
                      <button
                        type="button"
                        disabled={index === 0}
                        aria-label={
                          item.file
                            ? "Đưa " + item.file.name + " lên trước"
                            : "Đưa tệp lên trước"
                        }
                        onClick={() => moveFile(index, -1)}
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        disabled={index === orderedAttachments.length - 1}
                        aria-label={
                          item.file
                            ? "Đưa " + item.file.name + " ra sau"
                            : "Đưa tệp ra sau"
                        }
                        onClick={() => moveFile(index, 1)}
                      >
                        →
                      </button>
                      <button
                        type="button"
                        aria-label={
                          item.file ? "Thay " + item.file.name : "Thay tệp"
                        }
                        onClick={() => replaceAttachment(item)}
                      >
                        Thay
                      </button>
                      <button
                        type="button"
                        aria-label={
                          item.file ? "Gỡ " + item.file.name : "Gỡ tệp đã tải"
                        }
                        onClick={() => {
                          if (item.file)
                            setFiles((current) =>
                              current.filter((file) => file !== item.file),
                            );
                          else
                            setDraft((current) => ({
                              ...current,
                              media_ids: current.media_ids.filter(
                                (id) => id !== item.id,
                              ),
                            }));
                        }}
                      >
                        <FeedIcon name="close" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="community-editor-options">
              {composerTools.slice(0, 6).map((item) => (
                <button
                  type="button"
                  key={item.screen}
                  onClick={() => tool(item.screen)}
                >
                  <span data-color={item.color}>
                    <FeedIcon name={item.icon} />
                  </span>
                  {item.label}
                </button>
              ))}
              <button type="button" onClick={() => setScreen("more")}>
                <span data-color="slate">
                  <FeedIcon name="more" />
                </span>
                Khác
              </button>
            </div>
            {draft.scheduled_at && (
              <div className="community-extra-chip">
                <FeedIcon name="clock" />
                <button
                  type="button"
                  className="community-text-button"
                  onClick={() => setScreen("schedule")}
                >
                  Hẹn đăng:{" "}
                  {new Date(draft.scheduled_at).toLocaleString("vi-VN")}
                </button>
                <button
                  type="button"
                  aria-label="Hủy lịch đăng"
                  onClick={() =>
                    setDraft((current) => ({ ...current, scheduled_at: null }))
                  }
                >
                  <FeedIcon name="close" />
                </button>
              </div>
            )}
          </>
        ) : screen === "more" ? (
          <div className="community-more-grid">
            {composerTools.map((item) => (
              <button
                type="button"
                key={item.screen}
                onClick={() => tool(item.screen)}
              >
                <span data-color={item.color}>
                  <FeedIcon name={item.icon} />
                </span>
                {item.label}
              </button>
            ))}
          </div>
        ) : screen === "conflict" ? (
          <div className="community-composer-panel">
            <p>
              Ảnh, video, tài liệu và thăm dò ý kiến cần nền trắng. Chuyển nền
              để tiếp tục thêm nội dung?
            </p>
            <div className="community-panel-footer">
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  pendingChange.current = null;
                  setScreen("compose");
                }}
              >
                Hủy
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  pendingChange.current?.();
                  pendingChange.current = null;
                }}
              >
                Chuyển về nền trắng
              </button>
            </div>
          </div>
        ) : (
          <ComposerPanel
            key={screen}
            screen={screen}
            draft={draft}
            onApply={apply}
            onBack={() => setScreen("compose")}
            onSaveClose={() => void saveDraft(true)}
            onDiscard={() => void discard()}
          />
        )}
      </fieldset>
      {screen === "compose" && (
        <footer className="community-editor-footer">
          <div>
            <button
              type="button"
              className="button button-outline"
              disabled={busy || loading}
              onClick={() => setScreen("schedule")}
            >
              <FeedIcon name="clock" />
              Lên lịch đăng
            </button>
          </div>
          <div>
            {accountId && !post && (
              <button
                type="button"
                className="button button-outline"
                disabled={busy || loading || !hasContent}
                onClick={() => void saveDraft()}
              >
                Lưu nháp
              </button>
            )}
            <button
              type="submit"
              className="button button-primary"
              disabled={busy || loading || !hasContent}
            >
              <FeedIcon name="send" />
              {busy ? "Đang xử lý…" : post ? "Gửi bản sửa" : "Đăng bài"}
            </button>
          </div>
        </footer>
      )}
      {screen === "compose" && (
        <p className="community-composer-policy">
          Bài viết hiển thị sau khi Admin duyệt
          {draft.scheduled_at ? " và tới giờ hẹn" : ""}.
        </p>
      )}
      {progress && (
        <div className="community-upload-progress" role="status">
          <span>
            Đang tải {progress.name}: {progress.percent}%
            {progress.percent === 100 ? " · Đang kiểm tra tệp…" : ""}
          </span>
          <progress max={100} value={progress.percent} />
        </div>
      )}
      <output className="community-editor-message" aria-live="polite">
        {loading ? "Đang khôi phục bản nháp…" : message}
      </output>
    </form>
  );
}
function PendingFile({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const source = URL.createObjectURL(file);
    setUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [file]);
  const mime = fileMime(file);
  return (
    <>
      {mime.startsWith("image/") ? (
        <img src={url} alt={file.name} />
      ) : mime.startsWith("video/") ? (
        <video src={url} controls preload="metadata">
          <track kind="captions" />
        </video>
      ) : (
        <FeedIcon name="board" />
      )}
      <span>{file.name}</span>
      <small>
        {(file.size / 1024 / 1024).toFixed(2)} MB ·{" "}
        {file.name.split(".").pop()?.toUpperCase()}
      </small>
    </>
  );
}
