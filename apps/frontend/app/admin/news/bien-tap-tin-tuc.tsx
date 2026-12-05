/**
 * VAI TRÒ: Giao diện biên tập nội dung tin tức.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { newsTopics } from "../../../lib/danh-muc-tin-tuc";
import type { Homepage } from "../../../lib/noi-dung-trang-chu";
import { type Article, newsImage } from "../../../lib/tin-tuc";
import { cmsMessage } from "../ngon-ngu-quan-tri";
import { NewsRichEditor } from "./trinh-soan-thao";
import { NewsPreview } from "./xem-truoc-bai-tin";
import "./bien-tap-tin-tuc.css";

export function NewsEditor({
  initial,
  article,
}: {
  initial: Homepage;
  article: Article;
}) {
  const router = useRouter();
  const endpoint = `/api/admin/news-content/${article.slug}`;
  const [draft, setDraft] = useState(initial);
  const [content, setContent] = useState(initial.content);
  const [file, setFile] = useState<File | null>(null);
  const [localImage, setLocalImage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [richBusy, setRichBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const tags = (content.tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const image =
    localImage ||
    (draft.hero
      ? `${endpoint}/image?r=${draft.revision}`
      : newsImage({ ...article, uploaded_cover: false }));

  useEffect(() => {
    if (!file) {
      setLocalImage("");
      return;
    }
    const url = URL.createObjectURL(file);
    setLocalImage(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function change(key: string, value: string) {
    setContent((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
    setMessage("");
  }

  async function request(
    path: string,
    method: string,
    type?: string,
    body?: BodyInit,
  ) {
    const response = await fetch(path, {
      method,
      headers: type ? { "content-type": type } : undefined,
      body,
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      if (result.error === "invalid_item_content")
        throw new Error("Thêm nội dung bài viết trước khi lưu hoặc công bố.");
      if (response.status === 409)
        throw new Error(
          "Bản nháp đã thay đổi. Tải lại trang trước khi chỉnh tiếp.",
        );
      if (result.error === "invalid_article_tags")
        throw new Error("Mỗi bài tối đa 8 tag, mỗi tag tối đa 48 ký tự.");
      if (result.error === "invalid_page_link")
        throw new Error(
          "Nhập cả chữ hiển thị và địa chỉ link hợp lệ, hoặc để trống cả hai.",
        );
      if (response.status === 413 || response.status === 415)
        throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 2 MB.");
      throw new Error(
        "Chưa lưu được bài tin. Kiểm tra dữ liệu và quyền đăng nhập.",
      );
    }
    const updated: Homepage = await response.json();
    setDraft(updated);
    return updated;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const { bodyText: _bodyText, ...savedContent } = content;
      let latest = await request(
        endpoint,
        "PATCH",
        "application/json",
        JSON.stringify({ content: savedContent, revision: draft.revision }),
      );
      if (file) {
        latest = await request(
          `${endpoint}/image?revision=${latest.revision}`,
          "PUT",
          file.type,
          file,
        );
        setFile(null);
        if (fileInput.current) fileInput.current.value = "";
      }
      setContent(latest.content);
      setDirty(false);
      setMessage("Đã lưu bản nháp. Website chỉ thay đổi sau khi công bố.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? cmsMessage(error.message)
          : "Chưa lưu được bản nháp.",
      );
    } finally {
      setPending(false);
    }
  }

  async function publish() {
    setPending(true);
    setMessage("");
    try {
      await request(
        `${endpoint}/publish`,
        "POST",
        "application/json",
        JSON.stringify({ revision: draft.revision }),
      );
      setMessage("Đã công bố nội dung, ảnh, tác giả và tag lên website.");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? cmsMessage(error.message)
          : "Chưa công bố được bài tin.",
      );
    } finally {
      setPending(false);
    }
  }

  async function removeImage() {
    setPending(true);
    setMessage("");
    try {
      await request(`${endpoint}/image?revision=${draft.revision}`, "DELETE");
      setMessage(
        "Đã gỡ ảnh tải lên khỏi bản nháp. Công bố để dùng ảnh thay thế trên website.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? cmsMessage(error.message)
          : "Chưa gỡ được ảnh.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="news-publisher">
      <form className="news-edit-form" onSubmit={save}>
        <fieldset disabled={pending}>
          <legend>Nội dung bài viết</legend>
          <label>
            Tiêu đề
            <input
              name="title"
              value={content.title ?? ""}
              onChange={(event) => change("title", event.target.value)}
              maxLength={160}
              required
            />
          </label>
          <label>
            Tác giả / đơn vị biên soạn
            <input
              name="author"
              value={content.author ?? ""}
              onChange={(event) => change("author", event.target.value)}
              maxLength={120}
              placeholder="Để trống để hiển thị đơn vị đăng Alumni Hub"
            />
          </label>
          <label>
            Tóm tắt
            <textarea
              name="summary"
              value={content.summary ?? ""}
              onChange={(event) => change("summary", event.target.value)}
              maxLength={280}
              rows={3}
            />
          </label>
          <div>
            <p className="news-body-label">Nội dung bài viết</p>
            <NewsRichEditor
              value={content.body ?? ""}
              format={content.bodyFormat}
              slug={article.slug}
              disabled={pending}
              onBusy={setRichBusy}
              onChange={(html) => {
                setContent((previous) => ({
                  ...previous,
                  body: html,
                  bodyFormat: "html",
                }));
                setDirty(true);
                setMessage("");
              }}
            />
          </div>
        </fieldset>
        <fieldset disabled={pending}>
          <legend>Chủ đề và tag</legend>
          <label>
            Tag bài viết
            <input
              name="tags"
              value={content.tags ?? ""}
              onChange={(event) => change("tags", event.target.value)}
              maxLength={390}
              aria-describedby="news-tag-help"
              placeholder="Cộng đồng Alumni, Câu chuyện Alumni"
            />
          </label>
          <small id="news-tag-help">
            Tối đa 8 tag, phân cách bằng dấu phẩy; mỗi tag tối đa 48 ký tự.
          </small>
          <div className="news-tag-options">
            {newsTopics.map((tag) => (
              <label key={tag}>
                <input
                  type="checkbox"
                  checked={tags.includes(tag)}
                  onChange={(event) =>
                    change(
                      "tags",
                      (event.target.checked
                        ? [...tags, tag]
                        : tags.filter((item) => item !== tag)
                      ).join(", "),
                    )
                  }
                />
                {tag}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={pending}>
          <legend>Ảnh đại diện</legend>
          <label>
            Ảnh JPG, PNG hoặc WebP, tối đa 2 MB
            <input
              ref={fileInput}
              type="file"
              name="hero"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const selected = event.target.files?.[0] ?? null;
                if (
                  selected &&
                  (selected.size > 2 * 1024 * 1024 ||
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      selected.type,
                    ))
                ) {
                  setMessage("Chọn ảnh JPG, PNG hoặc WebP tối đa 2 MB.");
                  event.target.value = "";
                  return;
                }
                setFile(selected);
                setDirty(true);
                setMessage("");
              }}
            />
          </label>
          <label>
            Mô tả ảnh
            <input
              name="imageAlt"
              value={content.imageAlt ?? ""}
              onChange={(event) => change("imageAlt", event.target.value)}
              maxLength={500}
            />
          </label>
          {draft.hero && !file && (
            <button
              type="button"
              className="button button-outline"
              onClick={removeImage}
            >
              Gỡ ảnh tải lên
            </button>
          )}
        </fieldset>
        <fieldset disabled={pending}>
          <legend>Liên kết bổ sung</legend>
          <label>
            Chữ hiển thị của liên kết
            <input
              name="linkLabel"
              value={content.linkLabel ?? ""}
              onChange={(event) => change("linkLabel", event.target.value)}
              maxLength={500}
            />
          </label>
          <label>
            Địa chỉ liên kết
            <input
              name="linkUrl"
              value={content.linkUrl ?? ""}
              onChange={(event) => change("linkUrl", event.target.value)}
              maxLength={500}
              placeholder="/news hoặc https://…"
            />
          </label>
        </fieldset>
        <div className="news-publish-actions">
          <span>{dirty ? "Có thay đổi chưa lưu" : "Bản nháp đã lưu"}</span>
          <div className="form-actions">
            <button
              className="button button-outline"
              type="submit"
              disabled={pending || richBusy || !dirty}
            >
              Lưu bản nháp
            </button>
            <button
              className="button button-primary"
              type="button"
              onClick={publish}
              disabled={pending || richBusy || dirty}
            >
              Công bố
            </button>
          </div>
          {article.published_at && !article.withdrawn_at && (
            <Link
              href={`/news/${article.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Xem bài công khai ↗
            </Link>
          )}
          <output aria-live="polite">{message}</output>
        </div>
      </form>
      <NewsPreview article={article} content={content} image={image} />
    </div>
  );
}
