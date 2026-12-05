/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/login.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { readStaffSession } from "../../../lib/ket-noi-may-chu";
import { SessionForm } from "../../components/bieu-mau-dang-nhap";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị",
};

export default async function AdminLoginPage() {
  const { account, loginEnabled } = await readStaffSession();
  if (account) redirect("/admin");

  return (
    <div className="cms-signin-layout">
      <figure className="cms-signin-campus">
        <Image
          src="/images/dung-chung/banner-van-lang.jpg"
          alt="Khuôn viên Trường Đại học Văn Lang"
          fill
          sizes="(max-width: 760px) 100vw, 600px"
          priority
        />
        <figcaption>
          <span>Trường Đại học Văn Lang</span>
          <strong>Alumni Hub</strong>
          <p>Không gian quản trị cộng đồng cựu sinh viên</p>
        </figcaption>
      </figure>
      <section className="cms-signin">
        <h1>Đăng nhập quản trị</h1>
        {loginEnabled ? (
          <>
            <p>
              Sử dụng tài khoản quản trị hoặc tài khoản người duyệt do Trường
              cấp.
            </p>
            <SessionForm signedIn={false} portal="staff" />
          </>
        ) : (
          <p>
            Cổng quản trị chưa được kích hoạt. Vui lòng liên hệ đơn vị vận hành.
          </p>
        )}
      </section>
    </div>
  );
}
