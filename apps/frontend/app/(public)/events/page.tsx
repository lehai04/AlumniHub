/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/events.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import {
  type Event,
  readBackend,
  readSession,
} from "../../../lib/ket-noi-may-chu";
import { readPageIntro } from "../../../lib/noi-dung-cong-khai";
import { privateRobots, sectionMetadata } from "../../../lib/toi-uu-tim-kiem";
import { EventHero } from "./banner-su-kien";
import { EventIcon } from "./bieu-tuong-su-kien";
import { EventCard } from "./the-su-kien";
import {
  eventCategory,
  eventDay,
  eventImage,
  eventTime,
  normalizeEventText,
} from "./trinh-bay-su-kien";
import "./su-kien.css";

type Props = {
  searchParams: Promise<{
    q?: string | string[];
    view?: string | string[];
    catalog?: string;
  }>;
};
const views = {
  all: "Sự kiện",
  conferences: "Hội nghị",
  calendar: "Lịch sự kiện",
  mine: "Sự kiện của tôi",
} as const;
const icons = ["calendar", "users", "calendar", "bookmark"] as const;
const month = new Intl.DateTimeFormat("vi-VN", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
async function filters(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  return {
    view:
      typeof params.view === "string" && Object.hasOwn(views, params.view)
        ? (params.view as keyof typeof views)
        : "all",
    query: typeof params.q === "string" ? params.q.trim().slice(0, 160) : "",
    catalog: params.catalog === "1",
  };
}
export async function generateMetadata({ searchParams }: Props) {
  const { view, query } = await filters(searchParams);
  const metadata = await sectionMetadata("events");
  return view === "all" && !query
    ? metadata
    : { ...metadata, robots: privateRobots };
}
function EventSchedule({ events }: { events: Event[] }) {
  return (
    <div className="events-schedule">
      {events.map((event) => {
        const date = new Date(event.starts_at);
        const [day, monthNumber] = eventDay.format(date).split("/");
        return (
          <Link href={`/events/${event.slug}`} key={event.slug}>
            <span className="events-date">
              <strong>{day}</strong>THÁNG {monthNumber}
            </span>
            <strong>{event.title}</strong>
            <span>
              <EventIcon name="clock" />
              {eventTime.format(date)}
            </span>
            <span>
              <EventIcon name="pin" />
              {event.location}
            </span>
            <EventIcon name="arrow" />
          </Link>
        );
      })}
    </div>
  );
}
export default async function Events({ searchParams }: Props) {
  const { view, query, catalog } = await filters(searchParams);
  const [intro, session] = await Promise.all([
    readPageIntro("events"),
    view === "mine" ? readSession() : Promise.resolve(undefined),
  ]);
  const needsAccount = view === "mine" && session?.account?.role !== "alumni";
  let events: Event[] = [];
  if (!needsAccount) {
    const response = await readBackend(
      view === "mine" ? "/api/events?registered=true" : "/api/events",
      view === "mine",
    );
    if (!response.ok) throw new Error("Events endpoint unavailable");
    events = await response.json();
  }
  const visible = events.filter(
    (event) =>
      (view !== "conferences" || eventCategory(event.title) === "Hội nghị") &&
      normalizeEventText(
        `${event.title} ${event.description} ${event.location}`,
      ).includes(normalizeEventText(query)),
  );
  const upcoming = events
    .filter((event) => Date.parse(event.starts_at) > Date.now())
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const landing = view === "all" && !query && !catalog;
  const featured = landing ? visible.slice(0, 4) : visible;
  const suggested = upcoming
    .filter((event) => !featured.some((item) => item.slug === event.slug))
    .slice(0, 3);
  // Nội dung và ảnh quản trị luôn được ưu tiên; không ghi đè dữ liệu đang có.
  const slides = [
    {
      id: "page-intro",
      title: intro.title,
      description: intro.description,
      image: intro.image?.startsWith("/api/")
        ? intro.image
        : "/images/su-kien/banner-hoi-thao.jpg",
      alt: intro.alt,
      href:
        intro.linkUrl ||
        (upcoming[0] ? `/events/${upcoming[0].slug}` : "#events-results"),
      label:
        intro.linkLabel || (upcoming[0] ? "Khám phá ngay" : "Khám phá sự kiện"),
    },
    ...upcoming.slice(0, 3).map((event) => ({
      id: event.slug,
      title: event.title,
      description: `${eventDay.format(new Date(event.starts_at))} · ${event.location}`,
      image: eventImage(event),
      alt: event.image_alt ?? "",
      href: `/events/${event.slug}`,
      label: "Xem sự kiện",
    })),
  ];
  const groups =
    view === "calendar"
      ? Object.entries(
          Object.groupBy(
            [...visible].sort(
              (a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at),
            ),
            (event) => month.format(new Date(event.starts_at)),
          ),
        )
      : [
          [
            query
              ? "Kết quả tìm kiếm"
              : view === "all"
                ? catalog
                  ? "Tất cả sự kiện"
                  : "Sự kiện nổi bật"
                : views[view],
            featured,
          ] as const,
        ];
  return (
    <div className="events-landing">
      <EventHero slides={slides} />
      <div className="events-container">
        <nav className="events-tabs" aria-label="Khám phá sự kiện">
          {Object.entries(views).map(([key, label], index) => (
            <Link
              key={key}
              href={`/events?${new URLSearchParams({ view: key, ...(query ? { q: query } : {}) })}#events-results`}
              aria-current={view === key ? "page" : undefined}
            >
              <EventIcon name={icons[index]} />
              {label}
            </Link>
          ))}
        </nav>
        <search>
          <form className="events-search" action="/events">
            <input type="hidden" name="view" value={view} />
            <label htmlFor="event-query">
              <EventIcon name="search" />
              <span className="visually-hidden">Tìm kiếm sự kiện</span>
              <input
                id="event-query"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Tìm kiếm sự kiện (ví dụ: thể thao, workshop, networking, ...)"
                maxLength={160}
              />
            </label>
            <button className="events-primary" type="submit">
              Tìm kiếm
            </button>
          </form>
        </search>
        <div id="events-results">
          {needsAccount ? (
            <div className="events-empty">
              <h2>Sự kiện của tôi</h2>
              <p>
                {session?.account
                  ? "Cần được cấp thẻ Alumni để xem sự kiện đã đăng ký."
                  : "Đăng nhập để xem sự kiện bạn đã đăng ký."}
              </p>
              <Link className="events-primary" href="/account">
                Mở tài khoản Alumni
              </Link>
            </div>
          ) : visible.length === 0 ? (
            <div className="events-empty">
              <h2>
                {query
                  ? "Không tìm thấy sự kiện phù hợp"
                  : "Chưa có sự kiện nào trong mục này"}
              </h2>
              <p>
                {view === "mine"
                  ? "Những sự kiện bạn đăng ký sẽ xuất hiện tại đây."
                  : "Thử từ khóa khác hoặc khám phá các hoạt động của cộng đồng."}
              </p>
              <Link href="/events?catalog=1#events-results">
                Xem tất cả sự kiện →
              </Link>
            </div>
          ) : (
            groups.map(([title, items]) => (
              <section
                className="events-section"
                key={title}
                aria-label={title}
              >
                <div className="events-section-heading">
                  <h2>{title}</h2>
                  {landing && (
                    <Link href="/events?catalog=1#events-results">
                      Xem tất cả sự kiện <EventIcon name="arrow" />
                    </Link>
                  )}
                </div>
                {view === "calendar" ? (
                  <EventSchedule events={items ?? []} />
                ) : (
                  <div className="events-grid">
                    {items?.map((event) => (
                      <EventCard key={event.slug} event={event} />
                    ))}
                  </div>
                )}
              </section>
            ))
          )}
        </div>
      </div>
      {landing && suggested.length > 0 && (
        <section className="events-suggestions">
          <div className="events-container">
            <div className="events-section-heading">
              <h2>Sự kiện đề xuất</h2>
              <Link href="/events?catalog=1#events-results">
                Xem thêm gợi ý <EventIcon name="arrow" />
              </Link>
            </div>
            <div className="events-grid events-grid-small">
              {suggested.map((event) => (
                <EventCard key={event.slug} event={event} />
              ))}
            </div>
          </div>
        </section>
      )}
      {landing && upcoming.length > 0 && (
        <section className="events-container events-section">
          <div className="events-section-heading">
            <h2>Sắp diễn ra</h2>
            <Link href="/events?view=calendar#events-results">
              Xem lịch sự kiện <EventIcon name="arrow" />
            </Link>
          </div>
          <EventSchedule events={upcoming.slice(0, 3)} />
        </section>
      )}
    </div>
  );
}
