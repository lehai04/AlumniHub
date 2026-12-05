"use client";
import { useEffect, useState } from "react";
import { validLink } from "../../../lib/soan-bai";
export function LinkPreview({ url }: { url: string }) {
  const [preview, setPreview] = useState<{
    title?: string;
    description?: string;
    image?: string;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    if (validLink(url))
      void fetch(`/api/community/link-preview?url=${encodeURIComponent(url)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (response.ok) setPreview(await response.json());
        })
        .catch(() => {});
    return () => controller.abort();
  }, [url]);
  if (!validLink(url)) return null;
  return (
    <a
      className="community-link-card"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {preview?.image && (
        <img
          src={preview.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
      <span>
        <small>{new URL(url).hostname}</small>
        <strong>{preview?.title || url}</strong>
        {preview?.description && <p>{preview.description}</p>}
      </span>
    </a>
  );
}
