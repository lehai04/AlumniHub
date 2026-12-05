/**
 * VAI TRÒ: Hiển thị bản xem trước bài tin đang biên tập.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Article } from "../../../lib/tin-tuc";
export function NewsPreview({
  article,
  content,
  image,
}: {
  article: Article;
  content: Record<string, string>;
  image: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null),
    fullFrame = useRef<HTMLIFrameElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [device, setDevice] = useState("desktop");
  const send = useCallback(() => {
    const payload = {
      type: "news-preview-content",
      image,
      article: {
        ...article,
        title: content.title ?? article.title,
        summary: content.summary ?? "",
        body: content.body ?? "",
        body_format: content.bodyFormat ?? "text",
        author_name: content.author ?? "",
        image_alt: content.imageAlt ?? "",
        link_label: content.linkLabel ?? "",
        link_url: content.linkUrl ?? "",
        tags: (content.tags ?? "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      },
    };
    for (const ref of [frame, fullFrame])
      ref.current?.contentWindow?.postMessage(payload, location.origin);
  }, [article, content, image]);
  useEffect(() => {
    send();
    function ready(event: MessageEvent) {
      if (
        event.origin === location.origin &&
        event.data?.type === "news-preview-ready" &&
        [
          frame.current?.contentWindow,
          fullFrame.current?.contentWindow,
        ].includes(event.source as Window)
      )
        send();
    }
    addEventListener("message", ready);
    return () => removeEventListener("message", ready);
  }, [send]);
  return (
    <section
      className="news-draft-preview news-live-preview"
      aria-labelledby="news-preview-title"
    >
      <div className="news-preview-toolbar">
        <h2 id="news-preview-title">Xem trước bài viết</h2>
        <button
          className="button button-outline"
          type="button"
          onClick={() => dialog.current?.showModal()}
        >
          Mở bản xem trước
        </button>
      </div>
      <iframe
        ref={frame}
        title="Xem trước trực tiếp bài tin"
        src="/news-preview"
        onLoad={send}
      />
      <dialog ref={dialog} className="news-preview-dialog" data-device={device}>
        <header>
          <strong>Xem trước như trang công khai</strong>
          <div>
            <button
              type="button"
              className="button button-outline"
              aria-pressed={device === "desktop"}
              onClick={() => setDevice("desktop")}
            >
              Máy tính
            </button>
            <button
              type="button"
              className="button button-outline"
              aria-pressed={device === "mobile"}
              onClick={() => setDevice("mobile")}
            >
              Điện thoại
            </button>
            <button
              className="button"
              type="button"
              onClick={() => dialog.current?.close()}
            >
              Đóng
            </button>
          </div>
        </header>
        <iframe
          ref={fullFrame}
          title="Bản xem trước toàn trang"
          src="/news-preview"
          onLoad={send}
        />
      </dialog>
    </section>
  );
}
