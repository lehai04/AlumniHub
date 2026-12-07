import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readBackend, type UnitSession } from "../../../../lib/ket-noi-may-chu";
import { SessionForm } from "../../../components/bieu-mau-dang-nhap";
import { BrandMark } from "../../../components/nhan-dien-thuong-hieu";
import "../../account/tai-khoan.css";

export const metadata: Metadata = {
  title: "Đăng nhập Khoa/Trường",
  robots: { index: false, follow: false },
};
export default async function UnitLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const expired = (await searchParams).reason === "session-expired";
  const response = await readBackend("/api/unit/session", true);
  if (!response.ok) throw new Error("Không tải được cổng đăng nhập đơn vị.");
  const session: UnitSession = await response.json();
  if (session.account) redirect("/giving/manage");
  return (
    <section className="auth-entry">
      <div className="auth-stage" data-register={false}>
        <aside className="auth-welcome" aria-label="Chào mừng đơn vị">
          <p className="auth-greeting auth-greeting-login">
            Khoa / Trường<span>Cùng Văn Lang kết nối</span>
          </p>
        </aside>
        <div className="auth-panel auth-login">
          <Link href="/" aria-label="Về trang chủ Alumni">
            <BrandMark />
          </Link>
          <h1>Đăng nhập Khoa/Trường</h1>
          {expired && (
            <p role="status">
              Phiên đăng nhập đơn vị đã hết hiệu lực. Vui lòng đăng nhập lại để
              tiếp tục quản lý tài trợ.
            </p>
          )}
          <nav className="auth-personas" aria-label="Chọn loại tài khoản">
            <Link href="/account">Cựu sinh viên</Link>
            <Link href="/unit/login" aria-current="page">
              Đơn vị Khoa/Trường
            </Link>
          </nav>
          <p>
            Đăng chương trình kêu gọi và quản lý tài trợ của đơn vị trên Alumni
            Hub.
          </p>
          {session.loginEnabled ? (
            <SessionForm signedIn={false} portal="unit" />
          ) : (
            <p>
              Cổng đăng nhập đơn vị chưa được kích hoạt. Vui lòng liên hệ Admin.
            </p>
          )}
          <p className="auth-help">
            Sử dụng tài khoản đại diện đã được Admin cấp quyền. Tài khoản
            Trường/Khoa không cần đăng ký hoặc được cấp thẻ Alumni.
          </p>
        </div>
      </div>
    </section>
  );
}
