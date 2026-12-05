/**
 * VAI TRÒ: Thẻ tóm tắt sự kiện trong danh sách.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";
import Link from "next/link";
import { type Event, registrationStatus } from "../../../lib/ket-noi-may-chu";
import { EventIcon } from "./bieu-tuong-su-kien";
import {
  eventCategory,
  eventDay,
  eventImage,
  eventTime,
} from "./trinh-bay-su-kien";

export function EventCard({ event }: { event: Event }) {
  const date = new Date(event.starts_at);
  return (
    <article className="event-card">
      <Link href={`/events/${event.slug}`}>
        <div className="event-card-photo">
          <Image
            src={eventImage(event)}
            alt={
              event.uploaded_cover
                ? (event.image_alt ?? "")
                : "Ảnh minh họa hoạt động Alumni"
            }
            width={640}
            height={280}
            unoptimized
          />
          <span className="event-category">
            <EventIcon name="users" />
            {eventCategory(event.title)}
          </span>
        </div>
        <div className="event-card-body">
          <h3>{event.title}</h3>
          <div className="event-card-meta">
            <time dateTime={event.starts_at}>
              <EventIcon name="calendar" />
              {eventTime.format(date)} – {eventDay.format(date)}
            </time>
            <span>
              <EventIcon name="pin" />
              {event.location}
            </span>
          </div>
          <p>{event.description.split("\n").find((line) => line.trim())}</p>
          <span className="event-card-status">{registrationStatus(event)}</span>
          <span className="event-card-arrow">
            <EventIcon name="arrow" />
          </span>
        </div>
      </Link>
    </article>
  );
}
