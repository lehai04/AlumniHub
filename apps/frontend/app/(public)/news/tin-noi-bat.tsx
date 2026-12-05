import Image from "next/image";
import Link from "next/link";
import { type NewsItem, newsImage } from "../../../lib/tin-tuc";

function NewsMeta({ article }: { article: NewsItem }) {
  return (
    <p className="news-editorial-meta">
      {article.author_name && <span>{article.author_name} · </span>}
      <time dateTime={article.published_at}>
        {new Date(article.published_at).toLocaleDateString("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
        })}
      </time>
    </p>
  );
}

export function NewsCard({ article }: { article: NewsItem }) {
  return (
    <article className="news-editorial-card">
      <Link href={`/news/${article.slug}`}>
        <div className="news-editorial-image">
          <Image
            src={newsImage(article)}
            alt={article.image_alt ?? ""}
            width={720}
            height={480}
            sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 33vw"
            unoptimized
          />
          {article.tags?.[0] && <span>{article.tags[0]}</span>}
        </div>
        <div className="news-editorial-copy">
          <h2>{article.title}</h2>
          <NewsMeta article={article} />
          <p className="news-editorial-summary">{article.summary}</p>
          <span className="news-editorial-action">
            Đọc bài viết <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </article>
  );
}

export function NewsHighlight({ articles }: { articles: NewsItem[] }) {
  const [lead, ...rest] = articles;
  if (!lead) return <p className="public-empty">Chưa có tin được công bố.</p>;
  return (
    <div className="news-editorial-feature">
      <article className="news-editorial-lead">
        <Link href={`/news/${lead.slug}`}>
          <Image
            src={newsImage(lead)}
            alt={lead.image_alt ?? ""}
            fill
            sizes="(max-width: 960px) 100vw, (max-width: 1520px) 55vw, 760px"
            preload
            unoptimized
          />
          <div className="news-editorial-lead-copy">
            <h2>{lead.title}</h2>
            <p>{lead.summary}</p>
            <span className="news-editorial-action">
              Đọc bài viết <span aria-hidden="true">→</span>
            </span>
          </div>
        </Link>
      </article>
      <section
        className="news-editorial-latest"
        aria-labelledby="news-latest-title"
      >
        <h2 id="news-latest-title">Tin mới nhất</h2>
        <div className="news-editorial-latest-list">
          {rest.slice(0, 3).map((article) => (
            <article className="news-editorial-compact" key={article.slug}>
              <Link href={`/news/${article.slug}`}>
                <Image
                  src={newsImage(article)}
                  alt={article.image_alt ?? ""}
                  width={320}
                  height={320}
                  sizes="(max-width: 600px) 104px, (max-width: 960px) 30vw, 144px"
                  unoptimized
                />
                <div>
                  <h3>{article.title}</h3>
                  <NewsMeta article={article} />
                </div>
              </Link>
            </article>
          ))}
          {!rest.length && <p>Các bài viết mới sẽ được cập nhật tại đây.</p>}
        </div>
        <Link className="news-editorial-all" href="/news?view=all">
          Xem tất cả tin tức <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}
