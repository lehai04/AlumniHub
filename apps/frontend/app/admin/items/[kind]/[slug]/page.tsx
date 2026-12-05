/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/items/[kind]/[slug].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  readBackend,
  readStaffSession,
} from "../../../../../lib/ket-noi-may-chu";
import type { Article } from "../../../../../lib/tin-tuc";
import { DetailPageHeader } from "../../../chi-tiet-ban-ghi";
import { HomepageEditor } from "../../../homepage/bien-tap-trang-chu";
import { NewsEditor } from "../../../news/bien-tap-tin-tuc";

export default async function ManageItem({
  params,
}: {
  params: Promise<{ kind: string; slug: string }>;
}) {
  const { kind, slug } = await params;
  if ((kind !== "news" && kind !== "events") || !/^[a-z0-9-]{1,80}$/.test(slug))
    notFound();
  const { account } = await readStaffSession();
  if (account?.role !== "admin")
    return (
      <section className="cms-manage">
        <h1>Biên tập nội dung</h1>
        <Link href="/admin/login">Đăng nhập Admin Alumni</Link>
      </section>
    );

  const endpoint = `/api/admin/${kind}-content/${slug}`;
  const response = await readBackend(endpoint, true);
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Item draft unavailable");
  if (kind === "news") {
    const articleResponse = await readBackend("/api/admin/news", true);
    if (!articleResponse.ok) throw new Error("News metadata unavailable");
    const articles: Article[] = await articleResponse.json();
    const article = articles.find((item) => item.slug === slug);
    if (!article) notFound();
    return (
      <section className="cms-manage news-admin-page">
        <DetailPageHeader
          title="Biên tập bài tin"
          description="Soạn nội dung, đối chiếu bản xem trước và quản lý công bố bài viết"
          backHref="/admin/news"
          backLabel="Tin tức"
        />
        <NewsEditor initial={await response.json()} article={article} />
      </section>
    );
  }
  const fields = {
    title: ["Tiêu đề", "", 160],
    body: ["Nội dung sự kiện", "", 4000],
    imageAlt: ["Mô tả ảnh", ""],
    linkLabel: ["Chữ hiển thị của link", ""],
    linkUrl: ["Địa chỉ link nội bộ hoặc HTTP/HTTPS", ""],
  } as const;
  return (
    <section className="cms-manage">
      <DetailPageHeader
        title="Biên tập sự kiện"
        description="Chỉnh nội dung, ảnh và liên kết. Lưu bản nháp trước khi công bố."
        backHref="/admin/events"
        backLabel="Sự kiện"
      />
      <div className="cms-detail-actionbar">
        <Link
          className="button button-outline"
          href={`/admin/events/${slug}/registrations`}
        >
          Xem danh sách đăng ký
        </Link>
      </div>
      <HomepageEditor
        initial={await response.json()}
        endpoint={endpoint}
        publicPath={`/${kind}/${slug}`}
        fields={fields}
        images={[["hero", "Ảnh tải lên", null, "image"]]}
      />
    </section>
  );
}
