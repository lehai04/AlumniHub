/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/account/reset.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { readSession } from "../../../../lib/ket-noi-may-chu";
import { privateRobots } from "../../../../lib/toi-uu-tim-kiem";
import { PasswordResetForm } from "./bieu-mau-dat-lai-mat-khau";
import "../tai-khoan.css";

export const metadata = { title: "Quên mật khẩu", robots: privateRobots };

export default async function PasswordResetPage() {
  const session = await readSession();
  if (!session.passwordResetEnabled) notFound();
  return (
    <section className="page-section account-recovery">
      <div className="account-recovery-card">
        <p className="account-recovery-label">Tài khoản Alumni</p>
        <h1>Quên mật khẩu</h1>
        <p>Nhập email đã đăng ký để nhận mã khôi phục tài khoản.</p>
        <PasswordResetForm />
        <Link href="/account">← Về trang đăng nhập</Link>
      </div>
    </section>
  );
}
