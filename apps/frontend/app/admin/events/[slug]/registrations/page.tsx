import Link from "next/link";
import { notFound } from "next/navigation";
import { readBackend } from "../../../../../lib/ket-noi-may-chu";
import { CmsDataTable } from "../../../bang-quan-tri";
import { CmsIcon } from "../../../bieu-tuong-quan-tri";
import { RegistrationRefresh } from "../../cap-nhat-dang-ky";
import "./danh-sach-dang-ky.css";

type Report = {
  title: string;
  registration_count: number;
  expected_attendees: number;
  registrations: {
    account_id: string;
    full_name: string | null;
    alumni_code: string | null;
    email: string | null;
    phone: string | null;
    registered_at: string;
    guests: number;
    guest_details?: { fullName: string; phone: string; email: string }[] | null;
    total: number;
  }[];
};
const date = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
const time = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
const number = new Intl.NumberFormat("vi-VN");

export default async function Registrations({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const response = await readBackend(
    `/api/admin/events/${slug}/registrations`,
    true,
  );
  if (response.status === 404) notFound();
  if (response.status === 401 || response.status === 403)
    return (
      <section className="cms-manage">
        <h1>Danh sách đăng ký</h1>
        <p>Khu vực này yêu cầu quyền quản trị viên.</p>
        <Link href="/admin/login">Đăng nhập quản trị</Link>
      </section>
    );
  if (!response.ok) throw new Error("Event registration report unavailable");
  const report: Report = await response.json();
  const guests = report.registrations.reduce((sum, row) => sum + row.guests, 0);
  return (
    <section className="cms-manage registration-manager">
      <header className="registration-page-heading">
        <div className="registration-page-title">
          <span className="registration-page-icon">
            <CmsIcon name="events" />
          </span>
          <div>
            <h1>Sự kiện</h1>
            <p>Đăng ký tham dự · {report.title}</p>
          </div>
        </div>
        <Link
          className="button button-outline"
          href={`/events/${slug}`}
          target="_blank"
          rel="noreferrer"
        >
          Xem sự kiện <CmsIcon name="external" />
        </Link>
      </header>
      <div className="registration-report">
        <CmsDataTable
          label="Người đăng ký"
          searchOnSubmit
          searchPlaceholder="Họ tên, email, điện thoại"
          heading={
            <header className="registration-table-heading">
              <h2>
                Danh sách đăng ký{" "}
                <span>{number.format(report.registration_count)}</span>
              </h2>
              <div className="registration-table-actions">
                <RegistrationRefresh />
                <a
                  className="registration-export"
                  href={`/api/admin/events/${slug}/registrations-export`}
                >
                  <CmsIcon name="download" /> Xuất Excel
                </a>
              </div>
            </header>
          }
          filters={[
            {
              key: "guests",
              label: "Người đi cùng",
              options: [
                { value: "", label: "Tất cả đăng ký" },
                { value: "with", label: "Có người đi cùng" },
                { value: "without", label: "Không có người đi cùng" },
              ],
            },
            {
              key: "date",
              label: "Ngày đăng ký",
              options: [
                { value: "", label: "Tất cả ngày" },
                ...Array.from(
                  new Set(
                    report.registrations.map((row) =>
                      date.format(new Date(row.registered_at)),
                    ),
                  ),
                )
                  .sort((a, b) =>
                    a
                      .split("/")
                      .reverse()
                      .join("")
                      .localeCompare(b.split("/").reverse().join("")),
                  )
                  .map((value) => ({ value, label: value })),
              ],
            },
          ]}
          itemLabel="đăng ký"
          columns={[
            "Cựu sinh viên",
            "Liên hệ",
            "Thời gian đăng ký",
            "Đi cùng",
            "Tổng người",
          ]}
          emptyState={
            <>
              <div className="registration-empty-icon">
                <CmsIcon name="members" />
              </div>
              <strong>Chưa có lượt đăng ký</strong>
              <p>
                Khi có người đăng ký tham dự, thông tin sẽ xuất hiện tại đây.
                <br />
                Danh sách tự cập nhật khi bạn đang mở trang.
              </p>
              <Link
                className="registration-empty-link"
                href={`/events/${slug}`}
                target="_blank"
                rel="noreferrer"
              >
                Xem trang sự kiện
                <CmsIcon name="external" />
              </Link>
            </>
          }
          rows={report.registrations.map((row) => ({
            id: row.account_id,
            filterValues: {
              guests: row.guests > 0 ? "with" : "without",
              date: date.format(new Date(row.registered_at)),
            },
            title: row.full_name ?? "Cựu sinh viên",
            subtitle: row.alumni_code ?? row.account_id,
            search: [
              row.email,
              row.phone,
              ...(row.guest_details ?? []).flatMap((guest) => [
                guest.fullName,
                guest.phone,
                guest.email,
              ]),
            ]
              .filter(Boolean)
              .join(" "),
            cells: [
              <div className="registration-contact" key="contact">
                <span>{row.email ?? "Chưa có email"}</span>
                <small>{row.phone ?? "Chưa có số điện thoại"}</small>
              </div>,
              <time key="date" dateTime={row.registered_at}>
                {date.format(new Date(row.registered_at))}
                <small className="registration-time">
                  {time.format(new Date(row.registered_at))}
                </small>
              </time>,
              `${row.guests} người`,
              <strong className="registration-total" key="total">
                {row.total}
              </strong>,
            ],
            detail: (
              <>
                <div className="registration-person">
                  <h3>Người đăng ký</h3>
                  <dl>
                    <div>
                      <dt>Họ tên</dt>
                      <dd>{row.full_name ?? "Chưa cập nhật"}</dd>
                    </div>
                    <div>
                      <dt>Mã Alumni</dt>
                      <dd>{row.alumni_code ?? "Chưa cập nhật"}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{row.email ?? "Chưa cập nhật"}</dd>
                    </div>
                    <div>
                      <dt>Số điện thoại</dt>
                      <dd>{row.phone ?? "Chưa cập nhật"}</dd>
                    </div>
                    <div>
                      <dt>Đăng ký lúc</dt>
                      <dd>
                        {time.format(new Date(row.registered_at))} ·{" "}
                        {date.format(new Date(row.registered_at))}
                      </dd>
                    </div>
                    <div>
                      <dt>Tổng tham dự</dt>
                      <dd>{row.total} người</dd>
                    </div>
                  </dl>
                </div>
                <section className="registration-guests">
                  <h3>
                    Người đi cùng <span>{row.guests}</span>
                  </h3>
                  {row.guest_details?.length ? (
                    <ol>
                      {row.guest_details.map((guest, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: Khách chỉ đọc, giữ nguyên thứ tự trong hồ sơ đăng ký.
                        <li key={`${row.account_id}-${index}`}>
                          <strong>{guest.fullName}</strong>
                          <p>SĐT: {guest.phone}</p>
                          <p>Email: {guest.email || "Không cung cấp"}</p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p>
                      {row.guests > 0
                        ? "Chưa có thông tin người đi cùng (đăng ký cũ)."
                        : "Không đăng ký người đi cùng."}
                    </p>
                  )}
                </section>
              </>
            ),
          }))}
        />
      </div>
      <aside className="registration-note">
        <CmsIcon name="news" />
        <p>
          <strong>Chuẩn bị danh sách phát vé</strong>
          <span>
            Xuất Excel để gửi bộ phận tạo vé và gửi mã QR đến email đăng ký.
            File gồm thông tin cựu sinh viên và người đi cùng.
          </span>
        </p>
      </aside>
      <p className="registration-summary">
        {number.format(report.registration_count)} lượt đăng ký ·{" "}
        {number.format(report.expected_attendees)} người tham dự dự kiến ·{" "}
        {number.format(guests)} người đi cùng
      </p>
    </section>
  );
}
