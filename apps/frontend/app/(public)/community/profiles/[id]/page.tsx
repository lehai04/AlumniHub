/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/community/profiles/[id].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { readBackend, readSession } from "../../../../../lib/ket-noi-may-chu";
import "../../giao-dien-cong-dong.css";
import "../../giao-dien-thanh-vien.css";
import { MemberProfile, type MemberProfileData } from "../../ho-so-thanh-vien";

export const metadata = {
  title: "Hồ sơ cựu sinh viên",
  robots: { index: false, follow: false },
};
export default async function CommunityProfile({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ id }, session, query] = await Promise.all([
    params,
    readSession(),
    searchParams,
  ]);
  if (session.account?.role !== "alumni")
    return (
      <section className="page-section">
        <h1>Hồ sơ cựu sinh viên</h1>
        <p>
          Chỉ cựu sinh viên đã xác minh và được cấp thẻ Alumni được xem hồ sơ cá
          nhân.
        </p>
        <Link
          href={`/account?next=${encodeURIComponent(`/community/profiles/${id}`)}`}
        >
          Đăng nhập để xem hồ sơ và liên hệ
        </Link>
      </section>
    );
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  const page = Math.max(1, Number(query.page) || 1);
  const response = await readBackend(
    `/api/community/profiles/${id}?page=${page}`,
    true,
  );
  if (response.status === 403 || response.status === 404) notFound();
  if (!response.ok) throw new Error("Profile unavailable");
  const data: MemberProfileData = await response.json();
  return (
    <MemberProfile data={data} accountId={session.account.id} page={page} />
  );
}
