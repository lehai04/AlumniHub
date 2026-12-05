/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/homepage.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { readBackend, readStaffSession } from "../../../lib/ket-noi-may-chu";
import { DetailPageHeader } from "../chi-tiet-ban-ghi";
import { HomepageEditor } from "./bien-tap-trang-chu";

export default async function AdminHomepage() {
  const session = await readStaffSession();
  if (session.account?.role !== "admin")
    return (
      <section className="cms-manage">
        <h1>Nội dung trang chủ</h1>
        <Link href="/admin/login">Đăng nhập Admin Alumni</Link>
      </section>
    );
  const response = await readBackend("/api/admin/homepage", true);
  if (!response.ok) throw new Error("Cannot load homepage draft");
  return (
    <section className="cms-manage">
      <DetailPageHeader
        title="Nội dung trang chủ"
        description="Chỉnh nội dung và hình ảnh, lưu bản nháp rồi công bố để cập nhật website"
        backHref="/admin"
        backLabel="Tổng quan"
      />
      <HomepageEditor initial={await response.json()} />
    </section>
  );
}

export const metadata = { title: "Biên tập trang chủ" };
