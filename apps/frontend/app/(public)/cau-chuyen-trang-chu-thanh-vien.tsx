import Image from "next/image";
import Link from "next/link";
import { filterNews, newsCatalogUrl } from "../../lib/danh-muc-tin-tuc";
import { newsImage } from "../../lib/tin-tuc";
import { HomeIcon } from "./the-noi-dung-trang-chu";

export function MemberHomeStories({
  articles,
}: {
  articles: Parameters<typeof filterNews>[0];
}) {
  const stories = filterNews(articles, "", "Câu chuyện Alumni").slice(0, 3);
  return (
    <section className="home-alumni" aria-labelledby="alumni-stories-title">
      <div className="collection-content">
        <div className="home-section-heading">
          <div>
            <h2 id="alumni-stories-title">Người Văn Lang</h2>
            <p>Những hành trình từ giảng đường đến cuộc sống.</p>
          </div>
          <Link href={newsCatalogUrl("", "Câu chuyện Alumni")}>
            Khám phá câu chuyện →
          </Link>
        </div>
        {stories.length ? (
          <div className="home-alumni-grid">
            {stories.map((article) => (
              <article key={article.slug}>
                <Link href={`/news/${article.slug}`}>
                  <Image
                    src={newsImage(article)}
                    alt={article.image_alt ?? ""}
                    width={720}
                    height={480}
                    unoptimized
                  />
                  <div className="home-alumni-copy">
                    <h3>{article.title}</h3>
                    <p>{article.summary}</p>
                    <span>
                      Đọc câu chuyện <HomeIcon name="arrow" />
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="home-alumni-invitation">
            <HomeIcon name="book" />
            <div>
              <h3>Mỗi hành trình đều có điều để sẻ chia</h3>
              <p>
                Từ công việc đầu tiên đến một lần trở về trường, câu chuyện của
                bạn có thể là lời động viên cho một thế hệ tiếp nối. Những câu
                chuyện Alumni sẽ được giới thiệu tại đây.
              </p>
            </div>
          </div>
        )}
        <Link className="home-story-contribute" href="/community?tab=mine">
          Chia sẻ hành trình của bạn với cộng đồng <HomeIcon name="arrow" />
        </Link>
      </div>
    </section>
  );
}
