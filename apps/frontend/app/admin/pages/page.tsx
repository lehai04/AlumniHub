import Link from "next/link";
import { redirect } from "next/navigation";
import { publicPages } from "../../../lib/danh-muc-trang-cong-khai";
import { readStaffSession } from "../../../lib/ket-noi-may-chu";
import { CmsDataTable } from "../bang-quan-tri";

export default async function WebsitePages() {
  const { account } = await readStaffSession();
  if (account?.role !== "admin") redirect("/admin/login");
  return (
    <section className="cms-manage">
      <header>
        <div>
          <h1>Trang giới thiệu</h1>
          <p>
            Chọn trang để sửa phần giới thiệu, hình ảnh và nội dung hiển thị
          </p>
        </div>
      </header>
      <CmsDataTable
        label="Trang giới thiệu"
        columns={["Trang", "Đường dẫn công khai"]}
        rows={Object.entries(publicPages).map(([key, page]) => ({
          id: key,
          title: page.label,
          subtitle: page.description,
          cells: [`/${key}`],
          actions: <Link href={`/admin/pages/${key}`}>Biên tập →</Link>,
        }))}
      />
    </section>
  );
}

export const metadata = { title: "Trang giới thiệu" };
