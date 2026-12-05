import Link from "next/link";
import { readBackend } from "../../../lib/ket-noi-may-chu";
import type { Article } from "../../../lib/tin-tuc";
import { NewsList } from "./danh-sach-tin";

export default async function AdminNewsPage() {
  const response = await readBackend("/api/admin/news", true);
  if (response.status === 401 || response.status === 403)
    return (
      <section className="page-section">
        <h1>Quản trị tin tức</h1>
        <Link href="/admin/login">Đăng nhập quản trị</Link>
      </section>
    );
  if (!response.ok) throw new Error("Admin news endpoint unavailable");
  const articles: Article[] = await response.json();
  return (
    <NewsList
      articles={articles.map(
        ({ slug, title, author_name, published_at, withdrawn_at }) => ({
          slug,
          title,
          author_name,
          published_at,
          withdrawn_at,
        }),
      )}
    />
  );
}

export const metadata = { title: "Quản lý tin tức" };
