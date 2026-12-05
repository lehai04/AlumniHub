/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/news/[slug].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import { notFound } from "next/navigation";
import { cache } from "react";
import { readBackend } from "../../../../lib/ket-noi-may-chu";
import { readNews } from "../../../../lib/nguon-tin-cong-khai";
import { type Article, newsImage } from "../../../../lib/tin-tuc";
import {
  publicMetadata,
  publicSiteOrigin,
} from "../../../../lib/toi-uu-tim-kiem";
import { Breadcrumbs, JsonLd } from "../../duong-dan-phan-cap";
import { NewsArticleView } from "./hien-thi-bai-tin";
import "../../trang-danh-muc.css";
import "../../trang-chi-tiet.css";
import "./bai-tin.css";

type Props = { params: Promise<{ slug: string }> };

const readArticle = cache(async (slug: string): Promise<Article> => {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const response = await readBackend(`/api/news/${slug}`);
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Article endpoint unavailable");
  return response.json();
});

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = await readArticle(slug);
  return publicMetadata({
    path: `/news/${slug}`,
    title: article.title,
    description: article.summary,
    image: newsImage(article),
    articleDate: article.published_at,
  });
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const [article, recent] = await Promise.all([readArticle(slug), readNews()]);
  const cover = newsImage(article);
  const origin = publicSiteOrigin();
  return (
    <>
      <Breadcrumbs
        collection="/news"
        label="Tin tức"
        title={article.title}
        slug={slug}
      />
      {origin && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.summary,
            datePublished: article.published_at,
            mainEntityOfPage: `${origin}/news/${slug}`,
            ...(cover && { image: `${origin}${cover}` }),
            publisher: {
              "@type": "Organization",
              name: "Alumni Hub, Đại học Văn Lang",
            },
          }}
        />
      )}
      <NewsArticleView article={article} recent={recent} origin={origin} />
    </>
  );
}
