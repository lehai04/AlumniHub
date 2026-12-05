/** Chỉ đọc hồ sơ của chủ phiên; thẻ chưa duyệt không hiển thị mẫu thẻ hoặc mã. */
import Link from "next/link";
import { roleNames } from "../../../lib/cong-dong";
import { eventDate, readSession } from "../../../lib/ket-noi-may-chu";
import {
  alumniCardType,
  readMyAlumniProfile,
} from "../../../lib/the-alumni-ca-nhan";
import { CareerIcon } from "../career/bieu-tuong-viec-lam";
import { ApprovalSync } from "./dong-bo-xet-duyet";
import { PersonalCardPreview } from "./phong-to-the";
import "./cum-the-ca-nhan.css";

function PanelIcon({ name }: { name: "card" | "id" | "gift" }) {
  const paths = {
    card: "M3 4h18v16H3Z M3 9h18 M6 13h4v3H6Z M16 16h2",
    id: "M3 5h18v14H3Z M7 9a2 2 0 1 0 4 0 2 2 0 0 0-4 0 M6 16c0-4 6-4 6 0 M15 9h3 M15 13h3 M15 16h3",
    gift: "M3 8h18v4H3Z M5 12v10h14V12 M12 8v14 M12 8C2 8 4 0 8 3c3 2 4 5 4 5Zm0 0c10 0 8-8 4-5-3 2-4 5-4 5Z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export async function MyAlumniCard() {
  const [{ account, registrationEnabled }, profile] = await Promise.all([
    readSession(),
    readMyAlumniProfile(),
  ]);
  if (!account)
    return (
      <section className="hub-section" id="my-card">
        <h2>Thẻ của tôi</h2>
        <div className="hub-panel hub-guest">
          <span className="hub-icon">
            <CareerIcon name="user" />
          </span>
          <div>
            <h3>Một tài khoản, tiếp nối hành trình Văn Lang</h3>
            <p>
              Đăng nhập để xem trạng thái hồ sơ và quản lý thẻ Alumni của bạn.
            </p>
          </div>
          <div className="hub-actions">
            <Link
              className="button button-primary"
              href="/account?next=/alumni-card"
            >
              Đăng nhập
            </Link>
            {registrationEnabled && (
              <Link
                className="button button-outline"
                href="/account?view=register&next=/alumni-card"
              >
                Đăng ký tài khoản
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  if (!profile)
    return (
      <section className="hub-section" id="my-card">
        <h2>Thẻ của tôi</h2>
        <div className="hub-panel">
          <h3>Chưa có hồ sơ cấp thẻ</h3>
          <p>
            {account.id.startsWith("local:")
              ? "Tài khoản thử nghiệm không được cấp thẻ cá nhân. Sử dụng tài khoản cựu sinh viên đã đăng ký để xem hồ sơ thật."
              : "Hồ sơ thẻ của bạn chưa được tìm thấy. Vui lòng liên hệ kênh hỗ trợ của Nhà trường để được hướng dẫn bổ sung thông tin."}
          </p>
          <Link href="https://vhub.vlu.edu.vn/">Liên hệ hỗ trợ qua VHub →</Link>
        </div>
      </section>
    );
  const approved = Boolean(
    profile.code && profile.issued_at && !profile.revoked_at,
  );
  const type = alumniCardType(profile);
  const tierName = type === "member" ? "Thành viên" : roleNames[type];
  if (approved)
    return (
      <section className="hub-section member-card-showcase" id="my-card">
        <svg
          className="member-card-waves"
          viewBox="0 0 1200 560"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="#fceaf0" d="M480 560C850 540 900 390 1200 310V560Z" />
          <path fill="#f3bfce" d="M650 560C920 525 1005 390 1200 365V560Z" />
          <path fill="#c91747" d="M850 560C1010 460 1095 440 1200 420V560Z" />
        </svg>
        <svg
          className="member-card-watermark"
          viewBox="0 0 200 150"
          aria-hidden="true"
        >
          <path d="M6 8h40c20 0 26 8 36 26l24 46 28-49c10-18 18-23 37-23h24l-67 125c-9 17-34 17-43 0Z" />
        </svg>
        <h2 className="member-card-title">
          <PanelIcon name="card" />
          Thẻ của tôi
        </h2>
        <article
          className={`hub-panel hub-my-card member-card-layout hub-card-${type}`}
        >
          <PersonalCardPreview
            tier={type}
            fullName={profile.full_name}
            code={profile.code as string}
          />
          <div className="member-card-profile">
            <div className="member-card-badges">
              <span className="member-card-status">
                <CareerIcon name="check" />
                Đã duyệt
              </span>
              <span className="member-card-tier">{tierName}</span>
            </div>
            <h3>{profile.full_name}</h3>
            <p className="member-card-faculty">
              {profile.faculty}
              {profile.cohort && ` · ${profile.cohort}`}
            </p>
            <dl className="member-card-facts">
              <div>
                <PanelIcon name="id" />
                <dt>Mã Alumni</dt>
                <dd>{profile.code}</dd>
              </div>
              <div>
                <CareerIcon name="calendar" />
                <dt>Ngày cấp thẻ</dt>
                <dd>
                  {new Intl.DateTimeFormat("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    timeZone: "Asia/Ho_Chi_Minh",
                  }).format(new Date(profile.issued_at as string))}
                </dd>
              </div>
            </dl>
            <details id="card-details" className="member-card-details">
              <summary>
                Xem chi tiết thẻ{" "}
                <span aria-hidden="true">
                  <CareerIcon name="arrow" />
                </span>
              </summary>
              <dl>
                <dt>Chủ thẻ</dt>
                <dd>{profile.full_name}</dd>
                <dt>Mã Alumni</dt>
                <dd>{profile.code}</dd>
                <dt>Khoa</dt>
                <dd>{profile.faculty}</dd>
                {profile.cohort && (
                  <>
                    <dt>Khóa theo học</dt>
                    <dd>{profile.cohort}</dd>
                  </>
                )}
                {profile.email && (
                  <>
                    <dt>Email đăng ký</dt>
                    <dd>{profile.email}</dd>
                  </>
                )}
                {profile.phone && (
                  <>
                    <dt>Số điện thoại</dt>
                    <dd>{profile.phone}</dd>
                  </>
                )}
                {profile.identifier && (
                  <>
                    <dt>
                      {profile.identifier_type === "cccd"
                        ? "CCCD"
                        : "Mã số sinh viên"}
                    </dt>
                    <dd>{profile.identifier}</dd>
                  </>
                )}
                {profile.occupation && (
                  <>
                    <dt>Nghề nghiệp</dt>
                    <dd>{profile.occupation}</dd>
                  </>
                )}
                {profile.workplace && (
                  <>
                    <dt>Đơn vị làm việc</dt>
                    <dd>{profile.workplace}</dd>
                  </>
                )}
                <dt>Hạng thẻ</dt>
                <dd>{tierName}</dd>
                <dt>Vai trò còn hiệu lực</dt>
                <dd>
                  {profile.roles.map((role) => roleNames[role]).join(", ") ||
                    "Thành viên"}
                </dd>
              </dl>
              <Link
                className="member-card-role-link"
                href="/community?tab=roles"
              >
                Đề nghị / đề cử vai trò →
              </Link>
            </details>
          </div>
          <nav
            className="member-card-shortcuts"
            aria-label="Tiện ích dành cho chủ thẻ"
          >
            <Link href="/events">
              <CareerIcon name="calendar" />
              <span>Xem sự kiện</span>
              <CareerIcon name="arrow" />
            </Link>
            <Link href="/career">
              <CareerIcon name="briefcase" />
              <span>Tìm cơ hội nghề nghiệp</span>
              <CareerIcon name="arrow" />
            </Link>
            <Link href="/alumni-card#benefits">
              <PanelIcon name="gift" />
              <span>Ưu đãi dành cho Alumni</span>
              <CareerIcon name="arrow" />
            </Link>
          </nav>
        </article>
      </section>
    );
  return (
    <section className="hub-section" id="my-card">
      <h2>Thẻ của tôi</h2>
      <article className="hub-panel member-card-pending">
        <h3>{profile.full_name}</h3>
        <p>
          {profile.faculty}
          {profile.cohort && ` · ${profile.cohort}`}
        </p>
        <span className="member-card-pending-status">
          {profile.revoked_at ? "Thẻ đã thu hồi" : "Đang chờ xét duyệt"}
        </span>
        {profile.revoked_at ? (
          <p>
            Thẻ đã được thu hồi. Vui lòng liên hệ Nhà trường để được hỗ trợ.
          </p>
        ) : (
          <>
            <p>
              Hồ sơ được gửi ngày {eventDate(profile.created_at)}. Nhà trường
              đang đối chiếu thông tin của bạn.
            </p>
            <ApprovalSync accountId={account.id} />
          </>
        )}
      </article>
    </section>
  );
}
