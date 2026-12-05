/**
 * VAI TRÒ: Bố cục chi tiết bài tin, ảnh và thông tin bài viết.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";
import Link from "next/link";
import { newsCatalogUrl } from "../../../../lib/danh-muc-tin-tuc";
import {
  type Article,
  type NewsItem,
  newsImage,
} from "../../../../lib/tin-tuc";
import { ArticleShare } from "./chia-se-bai-tin";
import { ArticleBody } from "./noi-dung-bai-tin";
import "../../trang-danh-muc.css";
import "../../trang-chi-tiet.css";
import "./bai-tin.css";
export function NewsArticleView({
  article,
  recent,
  origin,
  coverOverride,
}: {
  article: Article;
  recent: NewsItem[];
  origin?: string | null;
  coverOverride?: string;
}) {
  const slug = article.slug;
  const cover = coverOverride ?? newsImage(article);
  const category = article.tags?.[0];
  const recentArticles = recent
    .filter((item) => item.slug !== slug)
    .slice(0, 3);
  return (
    <article className="page-section article-detail news-detail">
      <header className="article-heading">
        <Link
          className="eyebrow article-category"
          href={newsCatalogUrl("", category)}
        >
          {category || "Tin tức"}
        </Link>
        <h1>{article.title}</h1>
        <div className="article-meta-row">
          <dl className="article-byline">
            <div>
              <dt>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="7" r="4" />
                  <path d="M3 22v-2a9 9 0 0 1 18 0v2" />
                </svg>
                {article.author_name?.trim() ? "Tác giả" : "Đơn vị đăng"}
              </dt>
              <dd>
                {article.author_name?.trim() || "Alumni Hub – Đại học Văn Lang"}
              </dd>
            </div>
            {article.published_at && (
              <div>
                <dt>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M8 2v6m8-6v6M3 11h18m-14 4h2m3 0h2m3 0h1M7 18h2m3 0h2" />
                  </svg>
                  Ngày đăng
                </dt>
                <dd>
                  <time dateTime={article.published_at}>
                    {new Intl.DateTimeFormat("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    }).format(new Date(article.published_at))}
                  </time>
                </dd>
              </div>
            )}
          </dl>
          <ArticleShare
            title={article.title}
            canonicalUrl={origin ? `${origin}/news/${slug}` : undefined}
          />
        </div>
      </header>
      {cover && (
        <Image
          src={cover}
          alt={article.uploaded_cover ? (article.image_alt ?? "") : ""}
          width={1200}
          height={675}
          sizes="(max-width: 1520px) 100vw, 1360px"
          className="article-cover"
          preload
          unoptimized
        />
      )}
      <div className="article-columns">
        <div className="article-body">
          {article.summary && <p className="article-lead">{article.summary}</p>}
          <ArticleBody body={article.body} format={article.body_format} />
          {article.link_url && article.link_label && (
            <p className="public-banner-action">
              <a className="button button-outline" href={article.link_url}>
                {article.link_label}
              </a>
            </p>
          )}
          {Boolean(article.tags?.length) && (
            <nav className="article-topic-links" aria-label="Chủ đề bài viết">
              {article.tags?.map((tag) => (
                <Link key={tag} href={newsCatalogUrl("", tag)}>
                  {tag}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <aside className="recent-news" aria-labelledby="recent-title">
          <h2 id="recent-title">Tin tức gần đây</h2>
          <div className="article-recent-list">
            {recentArticles.map((item) => (
              <article className="article-recent-card" key={item.slug}>
                <Link href={`/news/${item.slug}`}>
                  <Image
                    src={newsImage(item)}
                    alt=""
                    width={240}
                    height={240}
                    sizes="(max-width: 600px) 96px, (max-width: 960px) 30vw, 96px"
                    unoptimized
                  />
                  <div className="article-recent-copy">
                    <span className="article-recent-category">
                      {item.tags?.[0] || "Tin tức"}
                    </span>
                    <h3>{item.title}</h3>
                    <time dateTime={item.published_at}>
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        aria-hidden="true"
                      >
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M8 2v6m8-6v6M3 11h18" />
                      </svg>
                      {new Intl.DateTimeFormat("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                      }).format(new Date(item.published_at))}
                    </time>
                  </div>
                </Link>
              </article>
            ))}
            {!recentArticles.length && <p>Chưa có bài viết khác.</p>}
          </div>
          <Link className="button button-outline" href="/news?view=all">
            Khám phá tất cả <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </div>
    </article>
  );
}
