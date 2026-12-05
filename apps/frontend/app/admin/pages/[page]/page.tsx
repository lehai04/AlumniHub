/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/pages/[page].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  isPublicPage,
  publicPageFields,
  publicPages,
} from "../../../../lib/danh-muc-trang-cong-khai";
import { readBackend, readStaffSession } from "../../../../lib/ket-noi-may-chu";
import { DetailPageHeader } from "../../chi-tiet-ban-ghi";
import { HomepageEditor } from "../../homepage/bien-tap-trang-chu";
import { AlumniPageEditor } from "./bien-tap-the-alumni";

export default async function AdminPublicPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (!isPublicPage(page)) notFound();
  const { account } = await readStaffSession();
  if (account?.role !== "admin")
    return (
      <section className="cms-manage">
        <h1>{publicPages[page].title}</h1>
        <Link href="/admin/login">Đăng nhập Admin Alumni</Link>
      </section>
    );
  const endpoint = `/api/admin/pages/${page}`;
  const response = await readBackend(endpoint, true);
  if (!response.ok) throw new Error("Cannot load page draft");
  return (
    <section className="cms-manage">
      <DetailPageHeader
        title={publicPages[page].title}
        description="Chọn phần nội dung cần chỉnh sửa. Lưu bản nháp và xem trước trước khi công bố."
        backHref="/admin/pages"
        backLabel="Trang giới thiệu"
      />
      {page === "alumni-card" ? (
        <AlumniPageEditor initial={await response.json()} />
      ) : (
        <HomepageEditor
          initial={await response.json()}
          endpoint={endpoint}
          publicPath={`/${page}`}
          fields={publicPageFields(page)}
          images={[["hero", "Ảnh trang", null, "image"]]}
        />
      )}
    </section>
  );
}
