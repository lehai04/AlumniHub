import Link from "next/link";
import { redirect } from "next/navigation";
import { readStaffSession } from "../../../../lib/ket-noi-may-chu";
import { ArticleForm } from "../bieu-mau-bai-tin";
import "../danh-sach-tin.css";

export default async function CreateNewsPage() {
  const { account } = await readStaffSession();
  if (account?.role !== "admin") redirect("/admin/login");
  return (
    <section className="news-create-page">
      <Link href="/admin/news">← Danh sách tin tức</Link>
      <header>
        <h1>Tạo tin mới</h1>
        <p>Nhập thông tin cơ bản, sau đó tiếp tục soạn nội dung bài viết</p>
      </header>
      <ArticleForm />
    </section>
  );
}
