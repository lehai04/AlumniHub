/**
 * VAI TRÒ: Nhận nội dung xem trước từ màn biên tập.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useEffect, useState } from "react";
import { cleanNewsHtmlClient } from "../../../lib/noi-dung-html-trinh-duyet";
import type { Article, NewsItem } from "../../../lib/tin-tuc";
import { NewsArticleView } from "../news/[slug]/hien-thi-bai-tin";
export function NewsPreviewReceiver({ recent }: { recent: NewsItem[] }) {
  const [preview, setPreview] = useState<{
    article: Article;
    image: string;
  } | null>(null);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.origin !== location.origin ||
        event.source !== parent ||
        event.data?.type !== "news-preview-content"
      )
        return;
      const { article, image } = event.data;
      if (
        !article ||
        typeof article.body !== "string" ||
        article.body.length > 1000000 ||
        typeof article.title !== "string" ||
        typeof image !== "string"
      )
        return;
      setPreview({
        article: {
          ...article,
          body:
            article.body_format === "html"
              ? cleanNewsHtmlClient(article.body)
              : article.body,
        },
        image,
      });
    }
    addEventListener("message", receive);
    parent.postMessage({ type: "news-preview-ready" }, location.origin);
    return () => removeEventListener("message", receive);
  }, []);
  if (!preview) return <p style={{ padding: 32 }}>Đang tải bản xem trước…</p>;
  return (
    <NewsArticleView
      article={preview.article}
      recent={recent}
      coverOverride={preview.image}
    />
  );
}
