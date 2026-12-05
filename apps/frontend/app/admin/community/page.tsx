/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/community.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  type Collaboration,
  type CommunityPost,
  communityStatus,
  communityTabs,
  type RoleRequest,
  roleNames,
  topicNames,
} from "../../../lib/cong-dong";
import { eventDate, readBackend } from "../../../lib/ket-noi-may-chu";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import { DetailSection } from "../chi-tiet-ban-ghi";
import { staffActor } from "../ngon-ngu-quan-tri";
import { ReviewForm } from "./bieu-mau-xet-duyet";
import { SocialAdmin } from "./kiem-duyet-cong-dong";
import { MemberAdmin } from "./quan-tri-thanh-vien";

export default async function AdminCommunity({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const { tab, page } = await searchParams;
  if (tab === "reports") redirect("/admin/community");
  if (tab === "roles") redirect("/admin/card-tiers");
  if (tab === "members")
    return <MemberAdmin page={Math.max(1, Number(page) || 1)} />;
  if (!tab || tab === "posts" || tab === "reports")
    return (
      <SocialAdmin
        tab={tab === "reports" ? "reports" : "posts"}
        page={Math.max(1, Number(page) || 1)}
      />
    );
  const section = communityTabs.find(([id]) => id === tab)?.[0] ?? "posts";
  const response = await readBackend(`/api/admin/community/${section}`, true);
  if (response.status === 401 || response.status === 403)
    return (
      <section className="cms-manage">
        <h1>Quản trị cộng đồng</h1>
        <p>Khu vực này yêu cầu quyền quản trị viên.</p>
        <Link href="/admin/login">Đăng nhập quản trị</Link>
      </section>
    );
  if (!response.ok) throw new Error("Community admin endpoint unavailable");
  const rows: RoleRequest[] | CommunityPost[] | Collaboration[] =
    await response.json();
  return (
    <section className="page-section">
      <Link href="/admin/events">← Quản trị Alumni Hub</Link>
      <h1>Quản trị cộng đồng</h1>
      <nav className="section-tabs" aria-label="Điều hướng quản trị cộng đồng">
        {communityTabs.map(([id, title]) => (
          <Link
            className={`button ${id === section ? "button-primary" : "button-outline"}`}
            href={`/admin/community?tab=${id}`}
            aria-current={id === section ? "page" : undefined}
            key={id}
          >
            {title}
          </Link>
        ))}
      </nav>
      {section === "collaborations" && (
        <p>Ghi nhận đơn vị đã được chuyển xử lý và cập nhật kết quả tại đây.</p>
      )}
      <CmsDataTable
        label="Yêu cầu hợp tác"
        columns={["Người gửi / Nội dung", "Ngày gửi", "Trạng thái"]}
        statuses={communityStatus}
        rows={rows.map((row) => {
          const ended = "ended_at" in row && row.ended_at;
          const title =
            "role" in row
              ? `${roleNames[row.role]} · ${row.target_name}`
              : "topic" in row
                ? `${topicNames[row.topic]} · ${row.author_name}`
                : row.sender_name;
          return {
            id: row.id,
            title,
            status: row.status,
            cells: [
              eventDate(row.created_at),
              <CmsStatus
                key="status"
                tone={row.status === "pending" ? "warning" : "neutral"}
              >
                {ended ? "Đã kết thúc" : communityStatus[row.status]}
              </CmsStatus>,
            ],
            detail: (
              <DetailSection title="Thông tin yêu cầu hợp tác">
                <p>Ngày gửi: {eventDate(row.created_at)}</p>
                {"role" in row && (
                  <>
                    <p>
                      Người gửi: {row.requester_name} · Mã người được đề nghị:{" "}
                      {row.target_code}
                    </p>
                    <p className="community-copy">{row.reason}</p>
                    <a
                      href={row.evidence_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Mở minh chứng
                    </a>
                    {row.reviewed_at && (
                      <p>
                        Xét bởi {staffActor(row.reviewed_by)} ·{" "}
                        {eventDate(row.reviewed_at)} · {row.decision_note}
                      </p>
                    )}
                    {row.ended_at && (
                      <p>
                        Kết thúc bởi {staffActor(row.ended_by)} ·{" "}
                        {eventDate(row.ended_at)} · {row.end_note}
                      </p>
                    )}
                  </>
                )}
                {"topic" in row && <p className="community-copy">{row.body}</p>}
                {"need" in row && (
                  <>
                    <p>Email liên hệ: {row.contact_email}</p>
                    <p className="community-copy">{row.need}</p>
                    {row.requested_unit && (
                      <p>Đơn vị mong muốn: {row.requested_unit}</p>
                    )}
                    {row.assigned_unit && (
                      <p>Đơn vị tiếp nhận: {row.assigned_unit}</p>
                    )}
                    {row.handling_note && <p>Ghi chú: {row.handling_note}</p>}
                  </>
                )}
                {!ended && (
                  <ReviewForm
                    section={section}
                    id={row.id}
                    status={row.status}
                  />
                )}
              </DetailSection>
            ),
          };
        })}
      />
    </section>
  );
}

export const metadata = { title: "Quản trị cộng đồng" };
