import Link from "next/link";
import { type RoleRequest, roleNames } from "../../../lib/cong-dong";
import { eventDate, readBackend } from "../../../lib/ket-noi-may-chu";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import { DetailSection } from "../chi-tiet-ban-ghi";
import { CmsActionPanel } from "../khung-thao-tac";
import { staffActor } from "../ngon-ngu-quan-tri";
import { tierActions } from "./hanh-dong-hang-the";
import { TierReview } from "./tier-review";
import "./tiers.css";

const names: Record<string, string> = {
  member: "Member — Thành viên",
  engagement: "Connector — Gắn kết",
  ambassador: "Ambassador — Đại sứ",
};
type Holder = {
  id: string;
  full_name: string;
  faculty: string;
  cohort: string;
  code: string;
  tier: string;
};
export default async function CardTiers({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    tier?: string;
    page?: string;
    status?: string;
  }>;
}) {
  const params = await searchParams;
  const tier =
    params.tier && Object.hasOwn(names, params.tier) ? params.tier : "";
  const requestedPage = Number(params.page);
  const currentPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(100000, requestedPage)
      : 1;
  const query = new URLSearchParams({
    q: params.q ?? "",
    tier,
    page: String(currentPage),
  });
  const [membersResponse, rolesResponse] = await Promise.all([
    readBackend(`/api/admin/card-tiers?${query}`, true),
    readBackend("/api/admin/community/roles", true),
  ]);
  if (
    [membersResponse.status, rolesResponse.status].some(
      (status) => status === 401 || status === 403,
    )
  )
    return (
      <section className="page-section">
        <h1>Quản lý hạng thẻ</h1>
        <p>Chức năng yêu cầu quyền Admin Alumni.</p>
        <Link href="/admin/login">Đăng nhập quản trị</Link>
      </section>
    );
  if (!membersResponse.ok || !rolesResponse.ok)
    throw new Error("Card tier endpoint unavailable");
  const members: { items: Holder[]; total: number; page: number } =
    await membersResponse.json();
  const requests: RoleRequest[] = await rolesResponse.json();
  const now = Date.now();
  function statusOf(row: RoleRequest) {
    return row.ended_at
      ? "ended"
      : row.status === "approved" &&
          row.review_due_at &&
          Date.parse(row.review_due_at) <= now
        ? "due"
        : row.status === "pending" && row.confirmed_at
          ? "confirmed"
          : row.status;
  }
  const statuses: Record<string, string> = {
    pending: "Chờ xác nhận",
    confirmed: "Chờ duyệt hạng",
    approved: "Đang hiệu lực",
    due: "Đến hạn rà soát",
    rejected: "Đã từ chối",
    ended: "Đã kết thúc",
  };
  const selected =
    params.status === "all" ||
    (params.status && Object.hasOwn(statuses, params.status))
      ? params.status
      : "pending";
  const shown = requests.filter(
    (row) => selected === "all" || statusOf(row) === selected,
  );
  function pageLink(page: number) {
    const next = new URLSearchParams(query);
    next.set("page", String(page));
    next.set("status", selected);
    return `/admin/card-tiers?${next}`;
  }
  return (
    <section className="cms-manage tier-admin">
      <h1>Quản lý hạng thẻ Alumni</h1>
      <p>
        Xác nhận đóng góp, xét duyệt hạng và rà soát mỗi 12 tháng. Mã Alumni
        không đổi khi nâng hoặc kết thúc hạng.
      </p>
      <CmsActionPanel
        title="Tiêu chí và quy trình phân hạng"
        triggerLabel="Tiêu chí và quy trình phân hạng"
      >
        <p>
          <strong>Thành viên:</strong> cựu sinh viên đã đối chiếu tốt nghiệp và
          được cấp thẻ tại{" "}
          <Link href="/admin/applications">Hồ sơ và thẻ Alumni</Link>.
        </p>
        <p>
          <strong>Gắn kết:</strong> tự đề nghị, có đóng góp được xác nhận như
          mentoring, kết nối tuyển dụng hoặc hỗ trợ sự kiện. Đơn vị Alumni xác
          nhận minh chứng → Admin duyệt.
        </p>
        <p>
          <strong>Đại sứ:</strong> được một cựu sinh viên khác đề cử, có đóng
          góp nổi bật và vai trò đồng hành cộng đồng. Đơn vị Alumni xác nhận →
          Trường chấp thuận → Admin ghi căn cứ và duyệt.
        </p>
        <p>
          Đến hạn rà soát không tự hạ hạng. Admin xác nhận duy trì hoặc kết thúc
          với lý do. Hiển thị hạng cao nhất còn hiệu lực; chức vụ CLB được quản
          lý riêng.
        </p>
      </CmsActionPanel>
      <h2>Hồ sơ xét duyệt và rà soát</h2>
      <nav className="section-tabs" aria-label="Lọc hồ sơ hạng thẻ">
        {Object.entries({ ...statuses, all: "Tất cả" }).map(([key, label]) => (
          <Link
            key={key}
            className={`button ${selected === key ? "button-primary" : "button-outline"}`}
            href={`/admin/card-tiers?${new URLSearchParams({ q: params.q ?? "", tier: params.tier ?? "", status: key })}`}
            aria-current={selected === key ? "page" : undefined}
          >
            {label} (
            {
              requests.filter((row) => key === "all" || statusOf(row) === key)
                .length
            }
            )
          </Link>
        ))}
      </nav>
      <CmsDataTable
        label="Đề nghị phân hạng"
        columns={["Thành viên", "Vai trò", "Trạng thái"]}
        rows={shown.map((row) => ({
          id: row.id,
          title: row.target_name,
          subtitle: row.target_code,
          search: row.requester_name,
          status: statusOf(row),
          cells: [
            roleNames[row.role],
            <CmsStatus
              key="status"
              tone={statusOf(row) === "pending" ? "warning" : "neutral"}
            >
              {statuses[statusOf(row)]}
            </CmsStatus>,
          ],
          detail: (
            <>
              <DetailSection title="Minh chứng & Thông tin xét duyệt">
                <p>
                  Mã Alumni: <strong>{row.target_code}</strong> · Người gửi:{" "}
                  {row.requester_name} · {eventDate(row.created_at)}
                </p>
                <p className="community-copy">{row.reason}</p>
                <a
                  href={row.evidence_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Mở minh chứng
                </a>
                {row.confirmed_at && (
                  <p>
                    Xác nhận: {row.confirming_unit} ·{" "}
                    {staffActor(row.confirmed_by)} ·{" "}
                    {eventDate(row.confirmed_at)} · {row.confirmation_note}
                  </p>
                )}
                {row.reviewed_at && (
                  <p>
                    Xét duyệt: {staffActor(row.reviewed_by)} ·{" "}
                    {eventDate(row.reviewed_at)} · {row.decision_note}
                  </p>
                )}
                {row.university_reference && (
                  <p>Căn cứ của Trường: {row.university_reference}</p>
                )}
                {row.review_due_at && !row.ended_at && (
                  <p>Hạn rà soát: {eventDate(row.review_due_at)}</p>
                )}
                {row.ended_at && (
                  <p>
                    Kết thúc: {eventDate(row.ended_at)} ·{" "}
                    {staffActor(row.ended_by)} · {row.end_note}
                  </p>
                )}
              </DetailSection>
              <DetailSection
                title="Xét duyệt hạng thẻ"
                description="Chọn hành động và ghi rõ căn cứ xử lý"
                action
              >
                <TierReview request={row} />
              </DetailSection>
              <section className="cms-history">
                <h3>Lịch sử xử lý ({row.history.length})</h3>
                {row.history.length === 0 && (
                  <p>
                    Hồ sơ trước khi bổ sung nhật ký: xem thông tin xét duyệt ở
                    trên.
                  </p>
                )}
                <ol>
                  {row.history.map((entry) => (
                    <li key={entry.id}>
                      <strong>
                        {tierActions[entry.action] ?? "Cập nhật hạng thẻ"}
                      </strong>{" "}
                      · {staffActor(entry.actor)} ·{" "}
                      {eventDate(entry.created_at)}
                      <p>{entry.note}</p>
                      {entry.unit && <p>Đơn vị: {entry.unit}</p>}
                      {entry.university_reference && (
                        <p>Căn cứ Trường: {entry.university_reference}</p>
                      )}
                      {entry.review_due_at && (
                        <p>Mốc rà soát: {eventDate(entry.review_due_at)}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          ),
        }))}
      />
      <h2>Danh sách chủ thẻ</h2>
      <form className="tier-filters" action="/admin/card-tiers">
        <input type="hidden" name="status" value={selected} />
        <label>
          Tên hoặc mã Alumni
          <input name="q" defaultValue={params.q} maxLength={120} />
        </label>
        <label>
          Hạng hiện tại
          <select name="tier" defaultValue={params.tier ?? ""}>
            <option value="">Tất cả hạng</option>
            {Object.entries(names).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-primary" type="submit">
          Tìm chủ thẻ
        </button>
      </form>
      <p>
        {members.total} chủ thẻ · Trang {members.page}
      </p>
      <CmsDataTable
        label="Chủ thẻ Alumni"
        partial
        columns={["Chủ thẻ", "Mã Alumni", "Khoa / Khóa", "Hạng hiện tại"]}
        rows={members.items.map((member) => ({
          id: member.id,
          title: member.full_name,
          search: member.code,
          cells: [
            member.code,
            member.faculty + (member.cohort ? ` · ${member.cohort}` : ""),
            names[member.tier],
          ],
        }))}
      />
      {members.items.length === 0 && <p>Không tìm thấy chủ thẻ phù hợp.</p>}
      <nav className="section-tabs" aria-label="Trang chủ thẻ">
        {members.page > 1 && (
          <Link href={pageLink(members.page - 1)}>Trang trước</Link>
        )}
        {members.page * 25 < members.total && (
          <Link href={pageLink(members.page + 1)}>Trang sau</Link>
        )}
      </nav>
    </section>
  );
}

export const metadata = { title: "Quản lý hạng thẻ" };
