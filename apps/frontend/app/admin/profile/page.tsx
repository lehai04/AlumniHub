import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readStaffSession } from "../../../lib/ket-noi-may-chu";
import { CmsStatus } from "../bang-quan-tri";
import { CmsIcon } from "../bieu-tuong-quan-tri";
import { DetailFields, DetailSection } from "../chi-tiet-ban-ghi";

export const metadata: Metadata = { title: "Hồ sơ quản trị viên" };

export default async function StaffProfile() {
  const { account } = await readStaffSession();
  if (!account) redirect("/admin/login");
  const admin = account.role === "admin";
  const role = admin ? "Quản trị viên" : "Người duyệt nội dung";
  return (
    <section className="cms-manage cms-profile">
      <header>
        <div>
          <h1>Hồ sơ của tôi</h1>
          <p>Thông tin tài khoản và quyền truy cập của bạn trong Alumni Hub.</p>
        </div>
      </header>
      <div className="cms-profile-banner">
        <span className="cms-profile-avatar">
          <CmsIcon name="profile" />
        </span>
        <div>
          <h2>{role}</h2>
          <p>Đại học Văn Lang · Alumni Hub</p>
        </div>
        <CmsStatus tone="success">Đang đăng nhập</CmsStatus>
      </div>
      <DetailSection
        title="Thông tin tài khoản"
        description="Thông tin được lấy từ phiên đăng nhập hiện tại."
      >
        <DetailFields
          fields={[
            { label: "Mã tài khoản", value: account.id },
            { label: "Vai trò", value: role },
            { label: "Khu vực làm việc", value: "Quản trị Alumni Hub" },
            { label: "Múi giờ hiển thị", value: "Việt Nam (UTC+7)" },
          ]}
        />
      </DetailSection>
      <DetailSection
        title="Quyền truy cập"
        description="Các chức năng được cấp theo vai trò của tài khoản."
      >
        <ul className="cms-profile-permissions">
          <li>
            <CmsIcon name="check" />
            {admin
              ? "Quản lý tin tức, sự kiện và nội dung website"
              : "Xét duyệt, công bố và gỡ nội dung Ưu đãi & Thư viện"}
          </li>
          {admin && (
            <>
              <li>
                <CmsIcon name="check" />
                Xét duyệt hồ sơ, cấp thẻ và quản lý hạng thẻ Alumni
              </li>
              <li>
                <CmsIcon name="check" />
                Kiểm duyệt cộng đồng, tuyển dụng và xem nhật ký hoạt động
              </li>
            </>
          )}
          <li>
            <CmsIcon name="download" />
            Xuất Excel từ các danh sách được phép truy cập
          </li>
        </ul>
      </DetailSection>
      <DetailSection title="Truy cập tài khoản">
        <p>
          Liên hệ người phụ trách hệ thống khi cần cập nhật thông tin hoặc đặt
          lại mật khẩu.
        </p>
        <Link className="cms-primary-link" href="/admin">
          Về trang tổng quan <CmsIcon name="arrow" />
        </Link>
      </DetailSection>
    </section>
  );
}
