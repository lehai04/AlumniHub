/**
 * VAI TRÒ: Hiển thị ảnh và video đính kèm bài viết.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useEffect, useState } from "react";

export function MediaItem({
  id,
  index,
  admin,
}: {
  id: string;
  index: number;
  admin: boolean;
}) {
  const [mime, setMime] = useState("");
  const [name, setName] = useState("");
  const [bytes, setBytes] = useState(0);
  const base = `/api/${admin ? "admin/" : ""}community/media/${id}`;
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${base}?metadata=1`, { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) {
          const data = await response.json();
          setMime(data.mime);
          setName(data.name ?? "");
          setBytes(data.bytes ?? 0);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [base]);
  if (!mime)
    return (
      <a href={base} target="_blank" rel="noreferrer">
        Mở tệp đính kèm {index + 1}
      </a>
    );
  if (!mime.startsWith("video/") && !mime.startsWith("image/"))
    return (
      <a
        className="community-document-download"
        href={base}
        target="_blank"
        rel="noreferrer"
      >
        <span>{name || `Tài liệu ${index + 1}`}</span>
        <small>
          {(bytes / 1024 / 1024).toFixed(2)} MB ·{" "}
          {name.split(".").pop()?.toUpperCase() || mime}
        </small>
      </a>
    );
  return mime.startsWith("video/") ? (
    <video controls preload="metadata" src={base}>
      <track kind="captions" />
      Trình duyệt chưa hỗ trợ video. <a href={base}>Mở video</a>
    </video>
  ) : (
    // biome-ignore lint/performance/noImgElement: authenticated media must retain the session cookie; optimizer requests cannot access it.
    <img loading="lazy" src={base} alt={`Ảnh đính kèm ${index + 1}`} />
  );
}
