import Link from "next/link";
import { redirect } from "next/navigation";
import { readStaffSession } from "../../../../lib/ket-noi-may-chu";
import { ServiceEditor } from "../bien-tap-dich-vu";
export default async function CreateService() {
  const { account } = await readStaffSession();
  if (account?.role !== "admin") redirect("/admin/login");
  return (
    <section className="cms-manage">
      <Link href="/admin/services">← Ưu đãi & Thư viện</Link>
      <header>
        <div>
          <h1>Thêm nội dung</h1>
          <p>Tạo bản nháp trước khi gửi Trường xét duyệt</p>
        </div>
      </header>
      <div className="cms-form-panel">
        <ServiceEditor staffRole="admin" />
      </div>
    </section>
  );
}
