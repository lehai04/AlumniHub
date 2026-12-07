import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  type GivingCampaign,
  givingCategories,
  givingDate,
  givingOpen,
} from "../../lib/dong-hanh-tai-tro";
import {
  type Event,
  readBackend,
  registrationStatus,
} from "../../lib/ket-noi-may-chu";
import { itemImagePath } from "../../lib/noi-dung-chi-tiet";
import type { HubContent } from "../../lib/noi-dung-the-alumni";
import {
  type Homepage,
  homepageFields,
  homepageImage,
} from "../../lib/noi-dung-trang-chu";
import { type NewsItem, newsImage } from "../../lib/tin-tuc";
import { type Job, workModes } from "../../lib/viec-lam";
import { SectionBanner } from "./banner-gioi-thieu";
import { HomeIcon, HomeStories } from "./the-noi-dung-trang-chu";
import "./trang-chu-theo-menu.css";

async function publicPreview<T>(path: string): Promise<T | null> {
  try {
    const response = await readBackend(path);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
export async function readHomeMenuPreviews() {
  const [jobs, giving] = await Promise.all([
    publicPreview<{ jobs: Job[] }>("/api/career-public/search?pageSize=3"),
    publicPreview<GivingCampaign[]>("/api/giving"),
  ]);
  return { jobs: jobs?.jobs ?? null, giving };
}

const sections = [
  ["news", "Tin tức", "/news?view=all"],
  ["events", "Sự kiện", "/events"],
  ["career", "Việc làm", "/career"],
  ["community", "Cộng đồng", "/community"],
  ["alumni-card", "Thẻ Alumni", "/alumni-card"],
  ["giving", "Đồng hành & Tài trợ", "/giving"],
] as const;

function PreviewSection({
  id,
  title,
  description,
  href,
  children,
}: {
  id: string;
  title: string;
  description: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <section
      id={`home-${id}`}
      className="menu-home-section"
      aria-labelledby={`home-${id}-title`}
    >
      <div className="collection-content">
        <header className="menu-home-heading">
          <div>
            <h2 id={`home-${id}-title`}>{title}</h2>
            <p>{description}</p>
          </div>
          <Link
            className="menu-home-all"
            href={href}
            aria-label={`Xem tất cả ${title.toLocaleLowerCase("vi-VN")}`}
          >
            Xem tất cả <HomeIcon name="arrow" />
          </Link>
        </header>
        {children}
      </div>
    </section>
  );
}

export function HomeMenuOverview({
  home,
  events,
  articles,
  organizations,
  previews,
  unit,
}: {
  home: Homepage;
  events: Event[];
  articles: NewsItem[];
  organizations: HubContent;
  previews: Awaited<ReturnType<typeof readHomeMenuPreviews>>;
  unit: boolean;
}) {
  const navigation = sections.filter(([id]) => !unit || id !== "alumni-card");
  const text = (key: keyof typeof homepageFields) =>
    home.content[key] ?? homepageFields[key][1];
  const upcoming = events
    .filter((event) => Date.parse(event.starts_at) >= Date.now())
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
    .slice(0, 3);
  const jobs =
    previews.jobs
      ?.filter((job) => !job.closed_at && !job.expired)
      .slice(0, 3) ?? null;
  const campaigns = previews.giving?.filter(givingOpen).slice(0, 3) ?? null;
  const club = organizations.sections.club.find((item) => item.visible);
  const liaisons = organizations.sections.liaisons.filter(
    (item) => item.visible,
  );
  return (
    <div className="collection-page home-page menu-home">
      <SectionBanner
        eyebrow={text("heroEyebrow")}
        headingId="welcome"
        title={text("heroTitle")}
        description={text("heroDescription")}
        image={
          home.hero
            ? homepageImage(home, "hero")
            : "/images/trang-chu/anh-gioi-thieu-viec-lam.jpg"
        }
        alt="Khuôn viên Trường Đại học Văn Lang"
        actions={
          <Link className="button" href="#home-news">
            Khám phá Alumni Hub <HomeIcon name="arrow" />
          </Link>
        }
      />
      <nav
        className="collection-content menu-home-jump"
        aria-label="Các nội dung trên trang chủ"
      >
        {navigation.map(([id, label]) => (
          <Link href={`#home-${id}`} key={id}>
            <span className="menu-home-jump-icon">
              <HomeIcon
                name={
                  {
                    news: "book",
                    events: "calendar",
                    career: "briefcase",
                    community: "people",
                    "alumni-card": "card",
                    giving: "handshake",
                  }[id]
                }
              />
            </span>
            <span className="menu-home-jump-copy">
              <strong>{label}</strong>
              <small>
                {
                  {
                    news: "Cập nhật mới",
                    events: "Lịch hẹn Alumni",
                    career: "Cơ hội nghề nghiệp",
                    community: "Gặp gỡ & kết nối",
                    "alumni-card": "Thẻ & quyền lợi",
                    giving: "Kết nối nguồn lực",
                  }[id]
                }
              </small>
            </span>
            <span className="menu-home-jump-arrow">
              <HomeIcon name="chevron" />
            </span>
          </Link>
        ))}
      </nav>
      <PreviewSection
        id="news"
        title="Tin tức"
        description="Những cập nhật mới từ Nhà trường và cộng đồng cựu sinh viên."
        href="/news?view=all"
      >
        <HomeStories
          items={articles.slice(0, 3).map((article) => ({
            href: `/news/${article.slug}`,
            title: article.title,
            summary: article.summary,
            image: newsImage(article),
            alt: article.image_alt ?? article.title,
            date: article.published_at,
          }))}
          empty="Tin tức sẽ xuất hiện tại đây khi được công bố."
        />
      </PreviewSection>
      <PreviewSection
        id="events"
        title="Sự kiện"
        description="Một vài cuộc hẹn sắp tới để gặp gỡ, học hỏi và kết nối."
        href="/events"
      >
        <HomeStories
          event
          items={upcoming.map((event) => ({
            href: `/events/${event.slug}`,
            title: event.title,
            summary: event.description,
            image: event.uploaded_cover
              ? itemImagePath("events", event.slug, event.content_revision)
              : "/images/trang-chu/anh-muc-su-kien.jpg",
            alt: event.image_alt ?? event.title,
            date: event.starts_at,
            location: event.location,
            status: registrationStatus(event),
          }))}
          empty="Chưa có sự kiện sắp tới. Bạn có thể xem các hoạt động đã công bố."
        />
      </PreviewSection>
      <PreviewSection
        id="career"
        title="Việc làm"
        description="Cơ hội nghề nghiệp đang mở trong mạng lưới Alumni."
        href="/career"
      >
        {jobs?.length ? (
          <div className="menu-home-grid">
            {jobs.map((job) => (
              <article className="menu-home-card menu-home-job" key={job.id}>
                <div className="menu-home-company">
                  <span className="menu-home-symbol">
                    <HomeIcon name="briefcase" />
                  </span>
                  <span>{job.company}</span>
                </div>
                <h3>
                  <Link href={`/career/jobs/${job.id}`}>{job.title}</Link>
                </h3>
                <p className="menu-home-meta">
                  <HomeIcon name="pin" />
                  {job.location}
                </p>
                <p className="menu-home-meta">
                  {workModes[job.mode] ?? "Thông tin tại bài tuyển dụng"}
                </p>
                <Link
                  className="menu-home-detail"
                  href={`/career/jobs/${job.id}`}
                >
                  Xem việc làm <HomeIcon name="arrow" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="home-empty">
            {jobs === null
              ? "Chưa tải được danh sách việc làm. Bạn có thể mở trang Việc làm để xem thêm."
              : "Chưa có tin tuyển dụng đang mở."}
          </p>
        )}
      </PreviewSection>
      <PreviewSection
        id="community"
        title="Cộng đồng"
        description="Câu lạc bộ, Ban liên lạc và những kết nối giữa các thế hệ Văn Lang."
        href="/community"
      >
        <div className="menu-home-grid menu-home-community">
          <article className="menu-home-card">
            <span className="menu-home-symbol">
              <HomeIcon name="people" />
            </span>
            <h3>Câu lạc bộ cựu sinh viên</h3>
            <p className="menu-home-excerpt">
              {club?.body ||
                "Kết nối, giao lưu và hợp tác giữa các thế hệ cựu sinh viên Văn Lang."}
            </p>
            <Link className="menu-home-detail" href="/community">
              Khám phá cộng đồng <HomeIcon name="arrow" />
            </Link>
          </article>
          <article className="menu-home-card">
            <span className="menu-home-symbol">
              <HomeIcon name="handshake" />
            </span>
            <h3>Ban liên lạc cựu sinh viên</h3>
            <p className="menu-home-excerpt">
              {organizations.liaisonsDescription}
            </p>
            {liaisons.length > 0 && (
              <ul className="menu-home-liaisons">
                {liaisons.slice(0, 3).map((person) => (
                  <li key={person.id}>
                    {person.title}
                    {person.subtitle && <small>{person.subtitle}</small>}
                  </li>
                ))}
              </ul>
            )}
            <Link className="menu-home-detail" href="/community?tab=people">
              Kết nối Alumni <HomeIcon name="arrow" />
            </Link>
          </article>
        </div>
      </PreviewSection>
      {!unit && (
        <PreviewSection
          id="alumni-card"
          title="Thẻ Alumni"
          description="Tìm hiểu các hạng thẻ và quyền lợi dành cho cựu sinh viên Văn Lang."
          href="/alumni-card"
        >
          <div className="menu-home-grid">
            {organizations.sections.tiers
              .filter((item) => item.visible)
              .slice(0, 3)
              .map((tier) => (
                <article
                  className="menu-home-card menu-home-tier"
                  key={tier.id}
                >
                  {["member", "engagement", "ambassador"].includes(tier.id) && (
                    <div className="menu-home-tier-art">
                      <Image
                        src={`/assets/alumni-cards/lac-bird/${tier.id}-background.png`}
                        alt={`Mẫu thẻ ${tier.title}`}
                        width={480}
                        height={280}
                      />
                      <span>
                        Văn Lang Alumni<strong>{tier.title}</strong>
                      </span>
                    </div>
                  )}
                  <div className="menu-home-tier-copy">
                    <h3>
                      {tier.title}
                      {tier.subtitle && <small>{tier.subtitle}</small>}
                    </h3>
                    <p className="menu-home-excerpt">{tier.body}</p>
                    <Link
                      className="menu-home-detail"
                      href="/alumni-card#card-tiers"
                    >
                      Tìm hiểu hạng thẻ <HomeIcon name="arrow" />
                    </Link>
                  </div>
                </article>
              ))}
          </div>
        </PreviewSection>
      )}
      <PreviewSection
        id="giving"
        title="Đồng hành & Tài trợ"
        description="Các chương trình kết nối cựu sinh viên, doanh nghiệp và Nhà trường."
        href="/giving"
      >
        {campaigns?.length ? (
          <div className="menu-home-grid">
            {campaigns.map((campaign) => (
              <article className="menu-home-card" key={campaign.id}>
                <span className="menu-home-category">
                  {givingCategories[campaign.content.category]}
                </span>
                <h3>
                  <Link href={`/giving/${campaign.id}`}>
                    {campaign.content.title}
                  </Link>
                </h3>
                <p className="menu-home-excerpt">{campaign.content.summary}</p>
                <p className="menu-home-meta">{campaign.unit_name}</p>
                <p className="menu-home-meta">
                  <HomeIcon name="calendar" />
                  Đến {givingDate(campaign.content.deadline)}
                </p>
                <Link
                  className="menu-home-detail"
                  href={`/giving/${campaign.id}`}
                >
                  Xem chương trình <HomeIcon name="arrow" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="home-empty">
            {campaigns === null
              ? "Chưa tải được danh sách chương trình. Bạn có thể mở trang Đồng hành & Tài trợ để xem thêm."
              : "Chưa có chương trình đang tiếp nhận đăng ký."}
          </p>
        )}
      </PreviewSection>
    </div>
  );
}

