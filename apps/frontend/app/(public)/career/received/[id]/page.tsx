/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/career/received/[id].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { readBackend } from "../../../../../lib/ket-noi-may-chu";
import { privateRobots } from "../../../../../lib/toi-uu-tim-kiem";
import type { Application } from "../../../../../lib/viec-lam";
import { CandidateManager } from "../../quan-ly-ung-vien";

export const metadata = { title: "Hồ sơ ứng tuyển", robots: privateRobots };

export default async function Received({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  const response = await readBackend(
    `/api/career/own-jobs/${id}/applications`,
    true,
  );
  if (response.status === 401 || response.status === 403) redirect("/career");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Applications endpoint unavailable");
  const {
    title,
    applications,
  }: { title: string; applications: Application[] } = await response.json();
  return (
    <section className="page-section career-copy">
      <Link href="/career?tab=recruit">← Tuyển dụng</Link>
      <h1>Hồ sơ ứng tuyển</h1>
      <p>{title}</p>
      <CandidateManager jobId={id} applications={applications} />
    </section>
  );
}
