import Link from "next/link";
import { notFound } from "next/navigation";
import {
  type GivingCampaign,
  type GivingOwn,
  givingCategories,
  givingDate,
  givingMoney,
  givingOpen,
  givingStatuses,
} from "../../../../lib/dong-hanh-tai-tro";
import { readBackend, readSession } from "../../../../lib/ket-noi-may-chu";
import { GivingRegistrationForm } from "../tai-tro";

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [response, session] = await Promise.all([
    readBackend(`/api/giving/${id}`),
    readSession(),
  ]);
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Không tải được chương trình.");
  const campaign: GivingCampaign = await response.json();
  let registration: GivingOwn["registrations"][number] | undefined;
  if (session.account?.role === "alumni") {
    const ownResponse = await readBackend("/api/giving/mine", true);
    if (!ownResponse.ok) throw new Error("Không tải được đăng ký tài trợ.");
    const own: GivingOwn = await ownResponse.json();
    registration = own.registrations.find((row) => row.campaign_id === id);
  }
  const c = campaign.content;
  return (
    <>
      <Link href="/giving">← Đồng hành & Tài trợ</Link>
      <header className="giving-detail-heading">
        <p className="giving-eyebrow">
          {campaign.unit_name} · {givingCategories[c.category]}
        </p>
        <h1>{c.title}</h1>
        <p>{c.summary}</p>
        <span className="giving-badge">
          {givingOpen(campaign)
            ? `Đang tiếp nhận đến ${givingDate(c.deadline)}`
            : "Đã kết thúc tiếp nhận"}
        </span>
      </header>
      <div className="giving-detail-grid">
        <div>
          <section className="giving-panel">
            <h2>Về chương trình</h2>
            <p className="giving-prose">{c.description}</p>
          </section>
          <section className="giving-panel">
            <h2>Hồ sơ kêu gọi tài trợ</h2>
            <p>Kế hoạch, công văn và đề xuất từ đơn vị tổ chức.</p>
            <ul className="giving-documents">
              {campaign.documents.map((d) => (
                <li key={d.id}>
                  <a href={`/api/giving/documents/${d.id}`}>PDF · {d.name} ↓</a>
                  <small>{(d.size / 1024 / 1024).toFixed(2)} MB</small>
                </li>
              ))}
            </ul>
          </section>
          <section className="giving-panel">
            <h2>Đơn vị tiếp nhận</h2>
            <strong>{campaign.unit_name}</strong>
            <p>{c.contactName}</p>
            <p>
              <a href={`mailto:${c.contactEmail}`}>{c.contactEmail}</a>
              <br />
              <a href={`tel:${c.contactPhone.replace(/[^+\d]/g, "")}`}>
                {c.contactPhone}
              </a>
            </p>
            <h3>Thông tin chuyển khoản</h3>
            <dl className="giving-bank">
              <dt>Ngân hàng</dt>
              <dd>{c.bankName}</dd>
              <dt>Số tài khoản</dt>
              <dd>{c.bankAccount}</dd>
              <dt>Chủ tài khoản</dt>
              <dd>{c.bankHolder}</dd>
            </dl>
            <p>
              Vui lòng đăng ký trước để nhận mã tài trợ và nội dung chuyển
              khoản.
            </p>
          </section>
        </div>
        <aside>
          <section className="giving-panel giving-support">
            <p className="giving-eyebrow">CÙNG NHAU ĐÓNG GÓP</p>
            <strong className="giving-total">
              {givingMoney(campaign.received_total)}
            </strong>
            <p>đã tiếp nhận từ {campaign.received_count} cựu sinh viên</p>
            {c.target > 0 && (
              <>
                <progress
                  max={c.target}
                  value={Number(campaign.received_total)}
                  aria-label="Tiến độ tài trợ"
                />
                <p>Mục tiêu: {givingMoney(c.target)}</p>
              </>
            )}
            <hr />
            <h2>{registration ? "Đăng ký của bạn" : "Đăng ký tài trợ"}</h2>
            <p>Tiền hoặc hiện vật đều có thể tạo nên giá trị.</p>
            {registration ? (
              <>
                <p className="giving-badge">
                  {givingStatuses[registration.status]}
                </p>
                <p>Bạn đã có đăng ký cho chương trình này.</p>
                <Link className="giving-button" href="/giving/mine">
                  Theo dõi tài trợ của tôi
                </Link>
              </>
            ) : !givingOpen(campaign) ? (
              <p>Chương trình đã kết thúc tiếp nhận đăng ký mới.</p>
            ) : session.account?.role === "alumni" ? (
              <GivingRegistrationForm campaignId={id} />
            ) : (
              <>
                <p>
                  Đăng nhập bằng tài khoản cựu sinh viên đã được xác minh để
                  đăng ký.
                </p>
                <Link className="giving-button" href="/account">
                  Đăng nhập cựu sinh viên
                </Link>
              </>
            )}
            <p className="giving-hint">
              +50 điểm gắn kết sau khi đơn vị xác nhận tiếp nhận. Mỗi chương
              trình được ghi nhận điểm một lần.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
