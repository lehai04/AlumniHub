import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  type GivingOwn,
  givingDate,
  givingMoney,
  givingStatuses,
} from "../../../../lib/dong-hanh-tai-tro";
import { readBackend, readSession } from "../../../../lib/ket-noi-may-chu";
import { GivingOwnAction } from "../tai-tro";
import "./tai-tro-cua-toi.css";
export const metadata: Metadata = {
  title: "Tài trợ của tôi",
  robots: { index: false, follow: false },
};
export default async function MyGivingPage() {
  const { account } = await readSession();
  if (account?.role !== "alumni")
    return (
      <section className="giving-empty">
        <h1>Tài trợ của tôi</h1>
        <p>
          Đăng nhập bằng tài khoản cựu sinh viên đã xác minh để xem đăng ký và
          điểm gắn kết.
        </p>
        <Link className="giving-button" href="/account">
          Đăng nhập
        </Link>
      </section>
    );
  const response = await readBackend("/api/giving/mine", true);
  if (!response.ok) throw new Error("Không tải được tài trợ của bạn.");
  const own: GivingOwn = await response.json();
  return (
    <div className="giving-mine">
      <nav className="giving-mine-breadcrumb" aria-label="Đường dẫn">
        <Link href="/giving">
          <span aria-hidden="true">←</span> Đồng hành &amp; Tài trợ
        </Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Tài trợ của tôi</span>
      </nav>
      <header className="giving-mine-heading">
        <div>
          <p className="giving-mine-eyebrow">
            <GiftIcon /> HÀNH TRÌNH ĐỒNG HÀNH
          </p>
          <h1>
            Tài trợ <span>của tôi</span>
          </h1>
          <p className="giving-mine-description">
            Đăng ký và theo dõi các hoạt động tài trợ của bạn.
            <br />
            Điểm đóng góp được ghi nhận khi đơn vị xác nhận thực nhận.
          </p>
        </div>
        <div className="giving-mine-points">
          <span className="giving-mine-points-icon">
            <GiftIcon />
          </span>
          <div>
            <strong>{own.totalPoints.toLocaleString("vi-VN")}</strong>
            <span>Điểm từ tài trợ</span>
          </div>
        </div>
      </header>
      {!own.registrations.length && (
        <section
          className="giving-mine-empty"
          aria-labelledby="giving-mine-empty-heading"
        >
          <Image
            src="/images/tai-tro/dong-gop-y-nghia.svg"
            alt=""
            width={540}
            height={220}
            className="giving-mine-illustration"
          />
          <h2 id="giving-mine-empty-heading">Bắt đầu một đóng góp ý nghĩa</h2>
          <p>Các đăng ký tài trợ của bạn sẽ xuất hiện tại đây.</p>
          <Link className="giving-mine-explore" href="/giving">
            Khám phá chương trình <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}
      {own.registrations.map((r) => (
        <article className="giving-panel" key={r.id}>
          <span className="giving-badge">{givingStatuses[r.status]}</span>
          <h2>
            <Link href={`/giving/${r.campaign_id}`}>{r.title}</Link>
          </h2>
          <p>
            {r.details.kind === "money"
              ? `Dự kiến: ${givingMoney(r.details.amount)}`
              : r.details.description}
          </p>
          <p>
            Mã tài trợ: <strong className="giving-code">{r.id}</strong>
          </p>
          {["registered", "reported"].includes(r.status) && (
            <>
              <dl className="giving-bank">
                <dt>Ngân hàng</dt>
                <dd>{r.bank_name}</dd>
                <dt>Số tài khoản</dt>
                <dd>{r.bank_account}</dd>
                <dt>Chủ tài khoản</dt>
                <dd>{r.bank_holder}</dd>
                <dt>Nội dung chuyển khoản</dt>
                <dd className="giving-code">VLU {r.id}</dd>
              </dl>
              <p>
                Với hiện vật, vui lòng liên hệ đơn vị để thống nhất bàn giao.
              </p>
            </>
          )}
          {r.status === "registered" && <GivingOwnAction id={r.id} />}{" "}
          {r.status === "reported" && (
            <p>Đơn vị đang đối soát đóng góp của bạn.</p>
          )}
          {r.status === "received" && (
            <p>
              Đã tiếp nhận{" "}
              {r.details.kind === "money"
                ? givingMoney(r.received_amount)
                : "hiện vật"}{" "}
              · <strong>+50 điểm</strong>
              <br />
              {r.receipt_note}
            </p>
          )}
        </article>
      ))}
      {own.points.length > 0 && (
        <section className="giving-panel">
          <h2>Lịch sử điểm tài trợ</h2>
          <ul className="giving-documents">
            {own.points.map((p) => (
              <li key={p.registration_id}>
                <span>
                  {p.title} · {givingDate(p.created_at)}
                </span>
                <strong>+{p.points}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function GiftIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 21h34v8H7zM11 29v15h26V29M24 21v23M24 21H15a6 6 0 1 1 6-6l3 6Zm0 0h9a6 6 0 1 0-6-6l-3 6Z" />
      <path d="m19 35 5 5 5-5" />
    </svg>
  );
}
