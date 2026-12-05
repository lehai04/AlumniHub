/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/news.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import {
  filterNews,
  newsCatalogUrl,
  newsTopics,
} from "../../../lib/danh-muc-tin-tuc";
import { readNews } from "../../../lib/nguon-tin-cong-khai";
import { readPageIntro } from "../../../lib/noi-dung-cong-khai";
import { sectionMetadata } from "../../../lib/toi-uu-tim-kiem";
import { NewsCard, NewsHighlight } from "./tin-noi-bat";
import "../trang-danh-muc.css";
import "./danh-sach-tin.css";
import "./trinh-bay-tin.css";

type Props = {
  searchParams: Promise<{
    view?: string | string[];
    page?: string | string[];
    q?: string | string[];
    tag?: string | string[];
  }>;
};
const pageSize = 6;
const firstParam = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

export async function generateMetadata({ searchParams }: Props) {
  const params = await searchParams;
  return sectionMetadata(
    "news",
    params.view !== undefined ||
      params.page !== undefined ||
      params.q !== undefined ||
      params.tag !== undefined,
  );
}

export default async function NewsPage({ searchParams }: Props) {
  const [articles, params, intro] = await Promise.all([
    readNews(),
    searchParams,
    readPageIntro("news"),
  ]);
  const all =
    firstParam(params.view) === "all" ||
    params.q !== undefined ||
    params.tag !== undefined;
  const query = firstParam(params.q).trim().slice(0, 160);
  const tag = firstParam(params.tag).trim().slice(0, 48);
  const tags = [
    ...new Set([
      ...newsTopics,
      ...articles.flatMap((article) => article.tags ?? []),
      ...(tag ? [tag] : []),
    ]),
  ];
  const filtered = all ? filterNews(articles, query, tag) : articles;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const requested = Number(firstParam(params.page));
  const page = Number.isSafeInteger(requested)
    ? Math.min(pages, Math.max(1, requested))
    : 1;
  const pageUrl = (number: number) => newsCatalogUrl(query, tag, number);
  return (
    <div
      className={`collection-page news-collection news-editorial${all ? " news-catalog" : ""}`}
    >
      <section className="collection-content" aria-labelledby="news-title">
        {all ? (
          <>
            <search aria-label="Tìm kiếm tin tức">
              <form action="/news" method="get" className="news-search">
                <input type="hidden" name="view" value="all" />
                {tag && <input type="hidden" name="tag" value={tag} />}
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <circle cx="10.5" cy="10.5" r="7" />
                  <path d="m16 16 5 5" />
                </svg>
                <label htmlFor="news-query" className="visually-hidden">
                  Tìm kiếm theo tiêu đề bài viết
                </label>
                <input
                  id="news-query"
                  key={query}
                  type="search"
                  name="q"
                  defaultValue={query}
                  maxLength={160}
                  placeholder="Tìm kiếm theo tiêu đề bài viết…"
                />
                <button className="button button-primary" type="submit">
                  Tìm kiếm
                </button>
              </form>
            </search>
            <nav className="news-tags" aria-label="Lọc tin tức theo tag">
              <Link
                href={newsCatalogUrl(query)}
                aria-current={!tag ? "page" : undefined}
              >
                Tất cả
              </Link>
              {tags.map((label) => (
                <Link
                  key={label}
                  href={newsCatalogUrl(query, label)}
                  aria-current={tag === label ? "page" : undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="news-results-heading">
              <div>
                <p className="news-editorial-eyebrow">Tất cả bài viết</p>
                <h1 id="news-title">{tag || "Tất cả tin tức"}</h1>
              </div>
              <p>{filtered.length} bài viết</p>
            </div>
            {(query || tag) && (
              <div className="news-filter-summary">
                <p>{query ? `Kết quả cho “${query}”` : `Chủ đề: ${tag}`}</p>
                <Link href={newsCatalogUrl()}>Xóa bộ lọc</Link>
              </div>
            )}
          </>
        ) : (
          <header className="news-editorial-heading">
            <Link className="news-editorial-eyebrow" href={pageUrl(1)}>
              Tất cả bài viết
            </Link>
            <h1 id="news-title">Bài viết mới nhất</h1>
          </header>
        )}
        {intro.linkUrl && intro.linkLabel && (
          <Link className="button button-outline" href={intro.linkUrl}>
            {intro.linkLabel}
          </Link>
        )}
        {all ? (
          filtered.length ? (
            <div className="news-editorial-grid">
              {filtered
                .slice((page - 1) * pageSize, page * pageSize)
                .map((article) => (
                  <NewsCard article={article} key={article.slug} />
                ))}
            </div>
          ) : (
            <p className="public-empty">
              {query || tag
                ? "Không tìm thấy bài viết phù hợp. Hãy thử từ khóa khác hoặc xóa bộ lọc."
                : "Chưa có tin được công bố."}
            </p>
          )
        ) : (
          <NewsHighlight articles={articles} />
        )}
        {all && pages > 1 ? (
          <nav className="pagination" aria-label="Phân trang tin tức">
            {page > 1 ? (
              <Link href={pageUrl(page - 1)}>← Trước</Link>
            ) : (
              <span aria-disabled="true">← Trước</span>
            )}
            {Array.from(
              { length: Math.min(5, pages) },
              (_, index) => Math.max(1, Math.min(page - 2, pages - 4)) + index,
            ).map((number) => (
              <Link
                key={number}
                href={pageUrl(number)}
                aria-current={number === page ? "page" : undefined}
              >
                {number}
              </Link>
            ))}
            {page < pages ? (
              <Link href={pageUrl(page + 1)}>Sau →</Link>
            ) : (
              <span aria-disabled="true">Sau →</span>
            )}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
