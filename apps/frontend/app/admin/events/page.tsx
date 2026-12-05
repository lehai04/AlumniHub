import Link from "next/link";
import {
  type Event,
  eventDate,
  readBackend,
  readStaffSession,
} from "../../../lib/ket-noi-may-chu";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import { DetailSection } from "../chi-tiet-ban-ghi";
import { EventForm } from "./bieu-mau-su-kien";

export default async function AdminEvents() {
  const { account } = await readStaffSession();
  if (account?.role !== "admin")
    return <Link href="/admin/login">Đăng nhập quản trị</Link>;
  const response = await readBackend("/api/admin/events", true);
  if (!response.ok) throw new Error("Admin events endpoint unavailable");
  const events: (Event & { registration_count: number })[] =
    await response.json();
  return (
    <section className="cms-manage">
      <header>
        <div>
          <h1>Sự kiện</h1>
          <p>Quản lý lịch hoạt động, nội dung và lượt đăng ký</p>
        </div>
        <Link href="/admin/events/new">+ Tạo sự kiện</Link>
      </header>
      <CmsDataTable
        label="Sự kiện"
        columns={["Sự kiện", "Thời gian", "Trạng thái", "Đăng ký"]}
        statuses={{ published: "Đã công bố", draft: "Bản nháp" }}
        rows={events.map((event) => ({
          id: event.slug,
          title: event.title,
          subtitle: event.location,
          status: event.published_at ? "published" : "draft",
          search: event.slug,
          cells: [
            eventDate(event.starts_at),
            <CmsStatus
              key="status"
              tone={event.published_at ? "success" : "neutral"}
            >
              {event.published_at ? "Đã công bố" : "Bản nháp"}
            </CmsStatus>,
            <span key="count">
              {event.registered_people}/{event.capacity} người
              <br />
              {event.registration_count} lượt đăng ký
            </span>,
          ],
          actions: (
            <Link href={`/admin/events/${event.slug}/registrations`}>
              Đăng ký ↗
            </Link>
          ),
          detail: (
            <>
              <DetailSection title="Nội dung sự kiện">
                <p className="cms-detail-prose">
                  {event.description || "Chưa có mô tả sự kiện."}
                </p>
              </DetailSection>
              <div className="cms-detail-actionbar">
                <Link
                  className="button button-primary"
                  href={`/admin/items/events/${event.slug}`}
                >
                  Biên tập nội dung
                </Link>
                <Link
                  className="button button-outline"
                  href={`/admin/events/${event.slug}/registrations`}
                >
                  Danh sách đăng ký
                </Link>
              </div>
              <DetailSection
                title="Thiết lập đăng ký"
                description="Cập nhật địa điểm, lịch diễn ra và sức chứa của sự kiện"
                action
              >
                <EventForm key={JSON.stringify(event)} event={event} />
              </DetailSection>
            </>
          ),
        }))}
      />
    </section>
  );
}

export const metadata = { title: "Quản lý sự kiện" };
