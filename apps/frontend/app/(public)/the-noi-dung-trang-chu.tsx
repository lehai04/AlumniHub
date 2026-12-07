/**
 * VAI TRÒ: Các thẻ sự kiện và bài tin trên trang chủ.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";
import Link from "next/link";

export function HomeIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    card: "M3 5h18v14H3zM3 9h18M7 14h3M14 14h3",
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    briefcase: "M4 7h16v14H4z M8 7V3h8v4 M4 11l8 4 8-4",
    calendar: "M8 2v4 M16 2v4 M3 10h18 M3 4h18v18H3z",
    star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z",
    handshake:
      "m2 12 5-7 5 1 5-1 5 7-4 5-6 4-7-6z M7 5l-5 7 M17 5l5 7 M12 6l-4 5 3 2 3-3 6 6 M8 16l3 3 M12 14l4 4",
    book: "M12 5C8 2 4 3 2 4v16c3-1 7-1 10 2 3-3 7-3 10-2V4c-2-1-6-2-10 1v17",
    gift: "M3 8h18v5H3z M5 13v9h14v-9 M12 8v14 M12 8C3 8 5 0 9 3l3 5 3-5c4-3 6 5-3 5",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    chevron: "m9 5 7 7-7 7",
    arrow: "M3 12h18 m-6-6 6 6-6 6",
  };
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.arrow} />
    </svg>
  );
}

export type HomeStory = {
  href: string;
  title: string;
  summary: string;
  image: string;
  alt: string;
  date?: string | null;
  location?: string;
  status?: string;
};

function Story({
  item,
  lead,
  event,
}: {
  item: HomeStory;
  lead: boolean;
  event: boolean;
}) {
  const summary = item.summary.trim().replace(/\s+/g, " ");
  const date = item.date ? new Date(item.date) : null;
  return (
    <article className={`home-story${lead ? " home-story-lead" : ""}`}>
      <Link href={item.href}>
        <div className="home-story-image">
          <Image
            src={item.image}
            alt={item.alt}
            width={800}
            height={520}
            unoptimized
          />
        </div>
        <div className="home-story-body">
          {lead && event && (
            <span className="home-story-tag">
              <HomeIcon name="calendar" />
              Sự kiện nổi bật
            </span>
          )}
          <div className="home-story-copy">
            <h3>{item.title}</h3>
            <p>
              {summary.length > 180 ? `${summary.slice(0, 177)}…` : summary}
            </p>
            <div className="home-story-meta">
              {date && Number.isFinite(date.getTime()) && (
                <time dateTime={item.date ?? undefined}>
                  <HomeIcon name="calendar" />
                  {new Intl.DateTimeFormat("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }).format(date)}
                </time>
              )}
              {item.location && (
                <span>
                  <HomeIcon name="pin" />
                  {item.location}
                </span>
              )}
            </div>
            {item.status && (
              <span className="home-event-status">{item.status}</span>
            )}
          </div>
          <span className="home-story-arrow">
            <HomeIcon name="chevron" />
          </span>
        </div>
      </Link>
    </article>
  );
}

export function HomeStories({
  items,
  empty,
  event = false,
}: {
  items: HomeStory[];
  empty: string;
  event?: boolean;
}) {
  const [lead, ...rest] = items;
  if (!lead) return <p className="home-empty">{empty}</p>;
  return (
    <div
      className={`home-stories${event ? " home-stories-events" : " home-stories-news"}`}
    >
      <Story item={lead} lead event={event} />
      {rest.length > 0 && (
        <div className="home-story-list">
          {rest.slice(0, 4).map((item) => (
            <Story key={item.href} item={item} lead={false} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
