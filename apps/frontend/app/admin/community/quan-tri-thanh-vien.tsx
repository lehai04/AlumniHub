/**
 * VAI TRÒ: Quản trị thông tin và trạng thái thành viên.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { readBackend, readStaffSession } from "../../../lib/ket-noi-may-chu";
import { CommunityForm } from "../../(public)/community/thao-tac-tuong-tac";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import { DetailSection } from "../chi-tiet-ban-ghi";
import "../../(public)/community/cong-dong.css";

export async function MemberAdmin({ page }: { page: number }) {
  const session = await readStaffSession();
  if (session.account?.role !== "admin")
    return <Link href="/admin/login">Đăng nhập quản trị</Link>;
  const response = await readBackend(
    `/api/admin/community/members?page=${page}`,
    true,
  );
  if (!response.ok) throw new Error("Members unavailable");
  const rows: {
    id: string;
    full_name: string;
    code: string;
    revoked_at: string | null;
  }[] = await response.json();
  return (
    <section className="cms-manage">
      <Link href="/admin/community">← Quản trị cộng đồng</Link>
      <h1>Hiệu lực thành viên Alumni</h1>
      <p>
        Thu hồi sẽ tạm ẩn hồ sơ, bài viết, tin tuyển dụng và dừng quyền hoạt
        động. CV, hồ sơ ứng tuyển và lịch sử được giữ nguyên. Khôi phục sẽ áp
        dụng lại trạng thái nội dung trước đó.
      </p>
      <CmsDataTable
        label="Thành viên Alumni"
        columns={["Thành viên", "Mã Alumni", "Hiệu lực"]}
        partial
        statuses={{ active: "Còn hiệu lực", revoked: "Đã thu hồi" }}
        rows={rows.map((row) => ({
          id: row.id,
          title: row.full_name,
          status: row.revoked_at ? "revoked" : "active",
          search: row.code,
          cells: [
            row.code,
            <CmsStatus
              key="status"
              tone={row.revoked_at ? "neutral" : "success"}
            >
              {row.revoked_at ? "Đã thu hồi" : "Còn hiệu lực"}
            </CmsStatus>,
          ],
          detail: (
            <>
              <DetailSection title="Quản lý hiệu lực thành viên" action>
                <p className="cms-detail-notice">
                  Mã Alumni: <strong>{row.code}</strong>
                </p>
                <p>
                  Thu hồi sẽ tạm ẩn nội dung và dừng quyền hoạt động của thành
                  viên. Cần nhập lý do trước khi lưu.
                </p>
                <CommunityForm
                  endpoint={`/api/admin/community/members/${row.id}`}
                  method="PATCH"
                  fixed={{ action: row.revoked_at ? "restore" : "revoke" }}
                  label={
                    row.revoked_at ? "Khôi phục hiệu lực" : "Thu hồi hiệu lực"
                  }
                >
                  <label>
                    Lý do
                    <textarea name="note" maxLength={1500} required />
                  </label>
                </CommunityForm>
              </DetailSection>
            </>
          ),
        }))}
      />
      {!rows.length && <p>Chưa có thành viên trong trang này.</p>}
      <nav className="community-pagination" aria-label="Phân trang thành viên">
        {page > 1 && (
          <Link href={`?tab=members&page=${page - 1}`}>Trang trước</Link>
        )}
        <span>Trang {page}</span>
        {rows.length === 20 && (
          <Link href={`?tab=members&page=${page + 1}`}>Trang sau</Link>
        )}
      </nav>
    </section>
  );
}
