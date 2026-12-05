import type { Metadata } from "next";
import Link from "next/link";
import {
  type GivingOwn,
  givingDate,
  givingMoney,
  givingStatuses,
} from "../../../../lib/dong-hanh-tai-tro";
import { readBackend, readSession } from "../../../../lib/ket-noi-may-chu";
import { GivingOwnAction } from "../tai-tro";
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
    <>
      <Link href="/giving">← Khám phá chương trình</Link>
      <header className="giving-section-title">
        <div>
          <p className="giving-eyebrow">HÀNH TRÌNH ĐỒNG HÀNH</p>
          <h1>Tài trợ của tôi</h1>
        </div>
        <div className="giving-points">
          <strong>{own.totalPoints}</strong>
          <span>điểm từ tài trợ</span>
        </div>
      </header>
      <p>
        Đăng ký và báo đã đóng góp chưa phát sinh điểm. Điểm được cộng khi đơn
        vị xác nhận thực nhận.
      </p>
      {!own.registrations.length && (
        <div className="giving-empty">
          <h2>Bắt đầu một đóng góp ý nghĩa</h2>
          <p>Các đăng ký tài trợ của bạn sẽ xuất hiện tại đây.</p>
          <Link href="/giving">Khám phá chương trình →</Link>
        </div>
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
    </>
  );
}
