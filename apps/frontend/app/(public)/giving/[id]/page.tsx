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
import "./chi-tiet-tai-tro.css";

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
  const open = givingOpen(campaign);
  const progress =
    c.target > 0
      ? Math.min(
          100,
          Math.max(0, (Number(campaign.received_total) / c.target) * 100),
        )
      : 0;
  return (
    <div className="giving-detail">
      <nav className="giving-detail-breadcrumb" aria-label="Đường dẫn">
        <Link href="/giving">← Đồng hành &amp; Tài trợ</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Chi tiết chương trình</span>
      </nav>
      <header className="giving-detail-heading">
        <div className="giving-detail-labels">
          <span className="giving-detail-category">
            <DetailIcon kind="program" />
            {givingCategories[c.category]}
          </span>
          <span className={`giving-detail-status${open ? " is-open" : ""}`}>
            <span aria-hidden="true" />
            {open ? "Đang tiếp nhận" : "Đã kết thúc"}
          </span>
        </div>
        <h1>{c.title}</h1>
        <p>{c.summary}</p>
        <div className="giving-detail-facts">
          <span>
            <DetailIcon kind="unit" />
            {campaign.unit_name}
          </span>
          <span>
            <DetailIcon kind="calendar" />
            Hạn tiếp nhận: <strong>{givingDate(c.deadline)}</strong>
          </span>
          <span>
            <DetailIcon kind="partner" />
            Tài trợ bằng tiền hoặc hiện vật
          </span>
        </div>
      </header>
      <div className="giving-detail-grid">
        <div className="giving-detail-content">
          <section className="giving-panel">
            <h2>
              <DetailIcon kind="program" />
              Thông tin chương trình
            </h2>
            <p className="giving-prose">{c.description}</p>
          </section>
          <section className="giving-panel">
            <h2>
              <DetailIcon kind="document" />
              Tài liệu chương trình
            </h2>
            <p className="giving-detail-muted">
              Kế hoạch, công văn và thông tin tài trợ do đơn vị tổ chức cung
              cấp.
            </p>
            {!campaign.documents.length && (
              <p className="giving-detail-document-empty">
                Chưa có tài liệu đính kèm.
              </p>
            )}
            <ul className="giving-documents">
              {campaign.documents.map((d) => (
                <li key={d.id}>
                  <a href={`/api/giving/documents/${d.id}`}>
                    <span className="giving-detail-pdf">PDF</span>
                    <span>{d.name}</span>
                    <span aria-hidden="true">↓</span>
                  </a>
                  <small>{(d.size / 1024 / 1024).toFixed(2)} MB</small>
                </li>
              ))}
            </ul>
          </section>
          <section className="giving-panel">
            <h2>
              <DetailIcon kind="unit" />
              Đơn vị tiếp nhận
            </h2>
            <div className="giving-detail-contact">
              <strong>{campaign.unit_name}</strong>
              <p>{c.contactName}</p>
              <p>
                <a href={`mailto:${c.contactEmail}`}>{c.contactEmail}</a>
                <br />
                <a href={`tel:${c.contactPhone.replace(/[^+\d]/g, "")}`}>
                  {c.contactPhone}
                </a>
              </p>
            </div>
            <h3 className="giving-detail-bank-title">Thông tin chuyển khoản</h3>
            <dl className="giving-bank">
              <dt>Ngân hàng</dt>
              <dd>{c.bankName}</dd>
              <dt>Số tài khoản</dt>
              <dd>{c.bankAccount}</dd>
              <dt>Chủ tài khoản</dt>
              <dd>{c.bankHolder}</dd>
            </dl>
            <p className="giving-detail-note">
              Vui lòng đăng ký trước để nhận mã tài trợ và nội dung chuyển
              khoản.
            </p>
          </section>
        </div>
        <aside
          className="giving-detail-sidebar"
          aria-label="Thông tin và đăng ký tài trợ"
        >
          <section className="giving-panel giving-support">
            <h2>
              <DetailIcon kind="chart" />
              Tình hình tài trợ
            </h2>
            <p className="giving-detail-muted">Tổng giá trị đã tiếp nhận</p>
            <strong className="giving-total">
              {givingMoney(campaign.received_total)}
            </strong>
            <p className="giving-detail-muted">
              {campaign.received_count} lượt tài trợ đã được xác nhận
            </p>
            {c.target > 0 && (
              <>
                <progress
                  max={c.target}
                  value={Number(campaign.received_total)}
                  aria-label="Tiến độ tài trợ"
                />
                <div className="giving-detail-target">
                  <span>
                    Mục tiêu <strong>{givingMoney(c.target)}</strong>
                  </span>
                  <strong>
                    {progress.toLocaleString("vi-VN", {
                      maximumFractionDigits: 1,
                    })}
                    %
                  </strong>
                </div>
              </>
            )}
          </section>
          <section
            className="giving-panel giving-detail-registration"
            id="register"
          >
            <h2>
              <DetailIcon kind="partner" />
              {registration ? "Đăng ký của bạn" : "Đăng ký tài trợ"}
            </h2>
            {registration ? (
              <>
                <p className="giving-badge">
                  {givingStatuses[registration.status]}
                </p>
                <p>
                  Bạn đã đăng ký tài trợ chương trình này. Xem thông tin và
                  trạng thái xử lý trong mục Tài trợ của tôi.
                </p>
                <Link className="giving-button" href="/giving/mine">
                  Theo dõi tài trợ của tôi
                </Link>
              </>
            ) : !open ? (
              <div className="giving-detail-state">
                <DetailIcon kind="calendar" />
                <h3>Đã kết thúc tiếp nhận</h3>
                <p>
                  Chương trình hiện không nhận đăng ký mới. Bạn có thể tìm các
                  chương trình khác đang tiếp nhận.
                </p>
                <Link className="giving-button giving-secondary" href="/giving">
                  Xem chương trình khác →
                </Link>
              </div>
            ) : session.account?.role === "alumni" ? (
              <>
                <p className="giving-detail-muted">
                  Điền thông tin liên hệ và hình thức tài trợ để đơn vị tiếp
                  nhận xử lý đăng ký.
                </p>
                <GivingRegistrationForm
                  campaignId={id}
                  instructions={{
                    title: c.title,
                    bankName: c.bankName,
                    bankAccount: c.bankAccount,
                    bankHolder: c.bankHolder,
                    contactName: c.contactName,
                    contactEmail: c.contactEmail,
                    contactPhone: c.contactPhone,
                  }}
                />
              </>
            ) : (
              <>
                <p>
                  Đăng nhập bằng tài khoản cựu sinh viên đã được xác minh để
                  đăng ký.
                </p>
                <Link
                  className="giving-button"
                  href={`/account?next=${encodeURIComponent(`/giving/${id}#register`)}`}
                >
                  Đăng nhập cựu sinh viên
                </Link>
              </>
            )}
            <p className="giving-detail-note">
              Đăng ký được đối soát theo thông tin thực nhận của đơn vị. Bạn có
              thể theo dõi kết quả tại mục Tài trợ của tôi.
            </p>
          </section>
          <section
            className="giving-panel giving-acknowledgements"
            aria-labelledby="giving-acknowledgements-title"
          >
            <h2 id="giving-acknowledgements-title">
              <DetailIcon kind="partner" />
              Ghi nhận tài trợ
            </h2>
            <p className="giving-detail-muted">
              Danh sách tài trợ đã được đơn vị xác nhận tiếp nhận. Tên được hiển
              thị theo lựa chọn công khai của người đăng ký.
            </p>
            {campaign.acknowledgements?.length ? (
              <>
                <div className="giving-acknowledgements-table">
                  <table>
                    <caption className="visually-hidden">
                      Những người đã tài trợ cho chương trình
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Người tài trợ</th>
                        <th scope="col">Hình thức</th>
                        <th scope="col">Ngày ghi nhận</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaign.acknowledgements.map((entry) => (
                        <tr key={entry.id}>
                          <th scope="row">{entry.name}</th>
                          <td>
                            {entry.kind === "in_kind" ? "Hiện vật" : "Kinh phí"}
                          </td>
                          <td>
                            {entry.received_at
                              ? givingDate(entry.received_at)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {campaign.received_count > campaign.acknowledgements.length && (
                  <p className="giving-detail-muted giving-acknowledgements-limit">
                    Hiển thị {campaign.acknowledgements.length} lượt tài trợ
                    được ghi nhận gần nhất.
                  </p>
                )}
              </>
            ) : (
              <p className="giving-acknowledgements-empty">
                Chưa có tài trợ được xác nhận tiếp nhận.
              </p>
            )}
          </section>
        </aside>
      </div>
      <Link className="giving-detail-back" href="/giving">
        ← Xem các chương trình tài trợ khác
      </Link>
    </div>
  );
}

function DetailIcon({ kind }: { kind: string }) {
  const paths: Record<string, string> = {
    program: "M5 3h10l4 4v14H5V3Zm10 0v5h4M9 12h6M9 16h6",
    document: "M6 3h9l4 4v14H6V3Zm9 0v5h4M10 12h5M10 16h5",
    unit: "M3 21h18M5 21V7l7-4 7 4v14M9 10h1M14 10h1M9 14h1M14 14h1M10 21v-4h4v4",
    calendar: "M4 5h16v16H4zM8 2v6M16 2v6M4 10h16M8 14h2M14 14h2M8 17h2",
    partner:
      "M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 21v-3a6 6 0 0 1 12 0v3M16 12a6 6 0 0 1 6 6v3",
    chart: "M4 3v18h17M8 16v-5M13 16V7M18 16v-7",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind] ?? paths.program} />
    </svg>
  );
}
