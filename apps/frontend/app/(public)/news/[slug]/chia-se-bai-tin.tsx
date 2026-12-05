/**
 * VAI TRÒ: Các thao tác chia sẻ đường dẫn bài tin.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useState } from "react";

export function ArticleShare({
  title,
  canonicalUrl,
}: {
  title: string;
  canonicalUrl?: string;
}) {
  const [message, setMessage] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const articleUrl = () =>
    canonicalUrl || `${window.location.origin}${window.location.pathname}`;

  function share(network: "facebook" | "x" | "linkedin") {
    const url = articleUrl();
    const destinations = {
      facebook: `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}`,
      x: `https://twitter.com/intent/tweet?${new URLSearchParams({ url, text: title })}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`,
    };
    window.open(destinations[network], "_blank", "noopener,noreferrer");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(articleUrl());
      setManualUrl("");
      setMessage("Đã sao chép liên kết.");
    } catch {
      setManualUrl(articleUrl());
      setMessage("Chọn và sao chép liên kết bên dưới.");
    }
  }

  return (
    <div className="article-share">
      <span className="article-share-label">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m9 10 6-4M9 14l6 4" />
        </svg>
        Chia sẻ qua
      </span>
      <div className="article-share-buttons">
        <button
          type="button"
          aria-label="Chia sẻ lên Facebook"
          onClick={() => share("facebook")}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M14 22v-9h3l.5-4H14V6.5c0-1.2.4-2 2-2H18V1.2A24 24 0 0 0 15 1c-3 0-5 1.8-5 5v3H7v4h3v9Z" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Chia sẻ lên X"
          onClick={() => share("x")}
        >
          <span aria-hidden="true">X</span>
        </button>
        <button
          type="button"
          aria-label="Chia sẻ lên LinkedIn"
          onClick={() => share("linkedin")}
        >
          <span className="article-linkedin" aria-hidden="true">
            in
          </span>
        </button>
        <button
          type="button"
          aria-label="Sao chép liên kết bài viết"
          onClick={copyLink}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="m10 13 4-4M8 15l-1 1a3.5 3.5 0 0 0 5 5l4-4a3.5 3.5 0 0 0 0-5M16 9l1-1a3.5 3.5 0 0 0-5-5L8 7a3.5 3.5 0 0 0 0 5" />
          </svg>
        </button>
      </div>
      <output className="article-share-status" aria-live="polite">
        {message}
      </output>
      {manualUrl && (
        <input
          className="article-share-manual"
          aria-label="Liên kết bài viết để sao chép"
          readOnly
          value={manualUrl}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
