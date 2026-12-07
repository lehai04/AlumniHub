/**
 * VAI TRÒ: Trang chủ: banner, sự kiện sắp tới, câu chuyện cựu sinh viên, tìm kết nối và tin tức.
 * CHỖ SỬA: Bố cục ở return bên dưới; màu/khoảng cách ở giao-dien-trang-chu.css.
 * NỘI DUNG: Các trường do Admin biên tập nằm trong lib/noi-dung-trang-chu.ts.
 */
import Image from "next/image";
import Link from "next/link";
import { cache } from "react";
import { filterNews, newsCatalogUrl } from "../../lib/danh-muc-tin-tuc";
import { readBackend, registrationStatus } from "../../lib/ket-noi-may-chu";
import { readEvents, readNews } from "../../lib/nguon-tin-cong-khai";
import { itemImagePath } from "../../lib/noi-dung-chi-tiet";
import {
  careerSlots,
  type Homepage,
  homepageFields,
  homepageImage,
} from "../../lib/noi-dung-trang-chu";
import { newsImage } from "../../lib/tin-tuc";
import { publicMetadata, siteName } from "../../lib/toi-uu-tim-kiem";
import { SectionBanner } from "./banner-gioi-thieu";
import { HomeIcon, HomeStories } from "./the-noi-dung-trang-chu";
import "./trang-danh-muc.css";
import "./giao-dien-trang-chu.css";

const readHome = cache(async (): Promise<Homepage> => {
  const response = await readBackend("/api/homepage");
  if (!response.ok) throw new Error("Homepage content unavailable");
  return response.json();
});
const shortcuts = [
  [
    "/community",
    "Kết nối",
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  ],
  [
    "/career",
    "Cơ hội",
    "M16 21H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M8 5V3h8v2M2 10l10 5 10-5M12 12v5",
  ],
  [
    "/events",
    "Sự kiện",
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M8 14h2M14 14h2M8 18h2",
  ],
  [
    "/services#benefits",
    "Đặc quyền",
    "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z",
  ],
] as const;

export async function generateMetadata() {
  const home = await readHome();
  return publicMetadata({
    path: "/",
    title: siteName,
    description:
      home.content.heroDescription ?? homepageFields.heroDescription[1],
    image: homepageImage(home, "hero"),
  });
}

export default async function Home() {
  // Tải ba nguồn song song để không phải chờ lần lượt từng API.
  const [home, events, articles] = await Promise.all([
    readHome(),
    readEvents(),
    readNews(),
  ]);
  // Ưu tiên nội dung đã công bố từ CMS; chỉ dùng mặc định khi trường chưa được nhập.
  const text = (key: keyof typeof homepageFields) =>
    home.content[key] ?? homepageFields[key][1];
  // Luôn lấy những sự kiện sắp tới gần nhất, kể cả ngoài tuần hiện tại.
  const now = Date.now();
  const upcoming = events
    .filter((event) => Date.parse(event.starts_at) >= now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  // Muốn bài xuất hiện trong Câu chuyện cựu sinh viên: gắn đúng nhãn này trong Admin Tin tức.
  const stories = filterNews(articles, "", "Câu chuyện Alumni").slice(0, 3);
  const eventItems = upcoming.slice(0, 3).map((event, index) => ({
    href: `/events/${event.slug}`,
    title: event.title,
    summary: event.description,
    image: event.uploaded_cover
      ? itemImagePath("events", event.slug, event.content_revision)
      : index === 0
        ? homepageImage(home, "event")
        : "/images/trang-chu/anh-muc-su-kien.jpg",
    alt: event.image_alt ?? "Ảnh minh họa hoạt động Alumni",
    date: event.starts_at,
    location: event.location,
    status: registrationStatus(event),
  }));
  const heroImage = home.hero
    ? homepageImage(home, "hero")
    : "/images/trang-chu/anh-gioi-thieu-viec-lam.jpg";
  const heroTitle =
    text("heroTitle") === homepageFields.heroTitle[1]
      ? "CỘNG ĐỒNG ALUMNI VLU"
      : text("heroTitle");
  return (
    <div className="collection-page home-page">
      <SectionBanner
        eyebrow={text("heroEyebrow")}
        headingId="welcome"
        title={heroTitle}
        description={text("heroDescription")}
        image={heroImage}
        alt="Khuôn viên Trường Đại học Văn Lang"
        actions={
          <Link className="button" href="#events">
            {text("heroEvent")} <span aria-hidden="true">→</span>
          </Link>
        }
      />
      <nav className="home-shortcuts" aria-label="Khám phá Alumni">
        {shortcuts.map(([href, label, path], index) => (
          <Link key={href} href={href}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={path} />
            </svg>
            <span className="home-shortcut-copy">
              <strong>{label}</strong>
              <small>
                {
                  [
                    "Giao lưu, mở rộng mạng lưới",
                    "Việc làm, hợp tác và phát triển",
                    "Hội thảo, gặp gỡ, hoạt động cộng đồng",
                    "Ưu đãi và dịch vụ dành cho Alumni",
                  ][index]
                }
              </small>
            </span>
          </Link>
        ))}
      </nav>
      <section
        id="events"
        className="collection-content home-feed"
        aria-labelledby="events-title"
      >
        <div className="home-section-heading">
          <h2 id="events-title">
            {text("eventSection") === "Sự kiện trong tuần"
              ? "Hẹn gặp tại Văn Lang"
              : text("eventSection")}
          </h2>
          <Link href="/events">Xem tất cả sự kiện →</Link>
        </div>
        <HomeStories
          event
          items={eventItems}
          empty="Chưa có lịch hẹn sắp tới. Những hoạt động mới sẽ được cập nhật tại đây."
        />
      </section>
      <section className="home-alumni" aria-labelledby="alumni-stories-title">
        <div className="collection-content">
          <div className="home-section-heading">
            <div>
              <h2 id="alumni-stories-title">Câu chuyện cựu sinh viên</h2>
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
                  Từ công việc đầu tiên đến một lần trở về trường, câu chuyện
                  của bạn có thể là lời động viên cho một thế hệ tiếp nối. Những
                  câu chuyện Alumni sẽ được giới thiệu tại đây.
                </p>
              </div>
            </div>
          )}
          <Link className="home-story-contribute" href="/community?tab=mine">
            Chia sẻ hành trình của bạn với cộng đồng <HomeIcon name="arrow" />
          </Link>
        </div>
      </section>
      <section
        className="collection-content home-network"
        aria-labelledby="network-title"
      >
        <div className="home-network-copy">
          <h2 id="network-title">
            Tìm lại bạn học.
            <br />
            Mở thêm kết nối.
          </h2>
          <p>
            Tìm những người cùng khoa, cùng khóa hoặc cùng lĩnh vực. Một lời
            chào có thể mở ra một cơ hội mới.
          </p>
          <Link href="/community?tab=people">Khám phá mạng lưới Alumni →</Link>
        </div>
        <div className="home-network-search">
          <form action="/community" method="get">
            <input type="hidden" name="tab" value="people" />
            <label htmlFor="home-network-query">Bạn muốn kết nối với ai?</label>
            <p>Nhập họ tên, khoa, khóa hoặc công việc.</p>
            <input
              id="home-network-query"
              name="q"
              type="search"
              maxLength={120}
              placeholder="Ví dụ: Kiến trúc, K25…"
              required
            />
            <button className="button button-primary" type="submit">
              Tìm cựu sinh viên <HomeIcon name="arrow" />
            </button>
          </form>
          <p>Đăng nhập bằng tài khoản Alumni đã xác minh để xem và kết nối.</p>
        </div>
      </section>
      <section className="home-news" aria-labelledby="home-news-title">
        <div className="collection-content home-feed">
          <div className="home-section-heading">
            <h2 id="home-news-title">Tin tức nổi bật</h2>
            <Link href="/news?view=all">Xem tất cả tin tức →</Link>
          </div>
          <HomeStories
            items={articles.slice(0, 5).map((article) => ({
              href: `/news/${article.slug}`,
              title: article.title,
              summary: article.summary,
              image: newsImage(article),
              alt: article.image_alt ?? "",
              date: article.published_at,
            }))}
            empty="Chưa có tin được công bố."
          />
        </div>
      </section>
      <section className="home-careers" aria-labelledby="careers-title">
        <div className="collection-content">
          <div className="home-section-heading">
            <div>
              <h2 id="careers-title">{text("careersSection")}</h2>
              <p>{text("careersTitle")}</p>
            </div>
            <Link href="/career">Xem tất cả công việc →</Link>
          </div>
          <div className="career-card-track">
            {careerSlots.map((slot) => (
              <article className="career-preview" key={slot}>
                <Link href={text(`${slot}Url`)}>
                  <Image
                    src={homepageImage(home, slot)}
                    alt="Ảnh minh họa cơ hội nghề nghiệp"
                    width={404}
                    height={264}
                    unoptimized
                  />
                  <div className="home-career-copy">
                    <h3>{text(`${slot}Title`)}</h3>
                    <p>{text(`${slot}Description`)}</p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section
        className="collection-content home-community"
        aria-labelledby="community-title"
      >
        <div className="home-community-intro">
          <h2 id="community-title">{text("communitySection")}</h2>
        </div>
        <div className="community-links">
          {(
            [
              ["communityTitle", "communityDescription"],
              ["partnerTitle", "partnerDescription"],
              ["cardTitle", "cardDescription"],
              ["privilegesTitle", "privilegesDescription"],
            ] as const
          ).map(([title, description], index) => (
            <article key={title}>
              <span className="home-community-icon">
                <HomeIcon
                  name={["people", "handshake", "book", "gift"][index]}
                />
              </span>
              <div>
                <h3>{text(title)}</h3>
                <p>{text(description)}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
