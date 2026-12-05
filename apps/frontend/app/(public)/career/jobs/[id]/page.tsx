/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/career/jobs/[id].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  careerListing,
  previewJobs,
} from "../../../../../lib/du-lieu-xem-thu-viec-lam";
import {
  readBackend,
  readCareer,
  readSession,
} from "../../../../../lib/ket-noi-may-chu";
import { privateRobots } from "../../../../../lib/toi-uu-tim-kiem";
import type { Cv, Job, Profile } from "../../../../../lib/viec-lam";
import { similarJobs } from "../../../../../lib/viec-lam-tuong-tu";
import { CareerIcon } from "../../bieu-tuong-viec-lam";
import { JobApplication } from "../../gui-ung-tuyen";
import { JobDetailView } from "../../hien-thi-tin-tuyen-dung";
import { JobSaveAction } from "../../thao-tac-luu-viec";
import { CareerActionForm, ShareJob } from "../../thao-tac-viec-lam";
import { RelatedJobs } from "../../viec-lam-lien-quan";

export const metadata = { title: "Chi tiết việc làm", robots: privateRobots };

export default async function CareerJob({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sample =
    process.env.APP_ENV === "dev"
      ? previewJobs.find((job) => job.id === id)
      : undefined;
  if (sample) {
    const session = await readSession();
    const accountId =
      session.account?.role === "alumni" &&
      !session.account.id.startsWith("local:")
        ? session.account.id
        : undefined;
    return (
      <section className="career-job-detail-page">
        <nav className="job-detail-breadcrumb" aria-label="Đường dẫn trang">
          <Link href="/">Trang chủ</Link>
          <span aria-hidden="true">›</span>
          <Link href="/career">Việc làm</Link>
          <span aria-hidden="true">›</span>
          <span>{sample.title}</span>
        </nav>
        <JobDetailView
          job={sample}
          actions={
            <>
              <a className="button button-primary" href={`#detail-${id}-apply`}>
                <CareerIcon name="send" />
                Ứng tuyển ngay
              </a>
              <JobSaveAction id={id} accountId={accountId} />
            </>
          }
          application={
            <>
              <p>
                Đây là tin minh họa, không phải thông báo tuyển dụng đang nhận
                hồ sơ của {sample.company}.
              </p>
              <p>
                Với tin đang tuyển, bạn có thể chọn CV đã lưu và nhấn “Nộp hồ
                sơ” ngay tại đây.
              </p>
              <Link className="button button-primary" href="/career">
                Tìm việc làm đang tuyển
              </Link>
            </>
          }
        />
        <RelatedJobs
          jobs={similarJobs(sample, previewJobs)}
          accountId={accountId}
        />
      </section>
    );
  }
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  const session = await readSession();
  const eligible =
    session.account?.role === "alumni" &&
    !session.account.id.startsWith("local:");
  const response = await readBackend(
    eligible ? `/api/career/jobs/${id}` : `/api/career-public/jobs/${id}`,
    eligible,
  );
  if (response.status === 401 || response.status === 403) redirect("/career");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Job endpoint unavailable");
  const job: Job & { is_owner: boolean; has_applied: boolean } =
    await response.json();
  const available =
    eligible &&
    !job.closed_at &&
    !job.expired &&
    !job.is_owner &&
    !job.has_applied;
  const [cvs, profile, candidates, query] = await Promise.all([
    available ? readCareer<Cv[]>("cvs") : Promise.resolve([]),
    available
      ? readCareer<Profile>("profile")
      : Promise.resolve({ profile: {}, looking: false } as Profile),
    readBackend(
      `/api/career-public/search?category=${encodeURIComponent(job.details?.category ?? "")}&pageSize=50`,
    )
      .then(async (result) =>
        result.ok ? ((await result.json()).jobs as Job[]) : [],
      )
      .catch(() => []),
    searchParams,
  ]);
  const primaryAction = job.is_owner ? (
    <Link className="button button-primary" href={`/career/received/${id}`}>
      Xem hồ sơ ứng tuyển
    </Link>
  ) : job.has_applied ? (
    <Link className="button button-primary" href="/career?tab=history">
      Đã ứng tuyển · Xem lịch sử
    </Link>
  ) : available ? (
    <JobApplication job={job} cvs={cvs} profile={profile.profile} />
  ) : !eligible && !job.closed_at && !job.expired ? (
    <Link
      className="button button-primary"
      href={`/account?next=${encodeURIComponent(`/career/jobs/${id}`)}`}
    >
      <CareerIcon name="send" />
      Ứng tuyển ngay
    </Link>
  ) : (
    <p role="status">
      {job.closed_at ? "Đã đóng nhận ứng tuyển." : "Đã hết hạn nhận hồ sơ."}
    </p>
  );
  return (
    <section className="career-job-detail-page">
      <nav className="job-detail-breadcrumb" aria-label="Đường dẫn trang">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">›</span>
        <Link href="/career">Việc làm</Link>
        <span aria-hidden="true">›</span>
        <span>{job.title}</span>
      </nav>
      {job.has_applied && query.applied === "1" && (
        <section className="career-platform-card">
          <h2>Ứng tuyển thành công</h2>
          <p>Hồ sơ của bạn đã được gửi đến {job.company}.</p>
          <div className="career-platform-actions">
            <Link className="button button-primary" href="/career?tab=history">
              Theo dõi hồ sơ
            </Link>
            <Link href="/career">Tiếp tục tìm việc</Link>
          </div>
        </section>
      )}
      <JobDetailView
        job={careerListing(job)}
        actions={
          <>
            {primaryAction}
            <JobSaveAction
              id={id}
              accountId={eligible ? session.account?.id : undefined}
            />
          </>
        }
      />
      <div className="career-platform-actions">
        <ShareJob />
        {eligible && (
          <details>
            <summary>Báo cáo tin tuyển dụng</summary>
            <CareerActionForm
              endpoint={`/api/career/jobs/${id}/report`}
              label="Gửi báo cáo"
            >
              <label>
                Lý do
                <select name="reason">
                  <option value="fake">Tin giả mạo</option>
                  <option value="misleading">Không đúng mô tả</option>
                  <option value="company">
                    Doanh nghiệp không đáng tin cậy
                  </option>
                  <option value="fees">Yêu cầu đóng phí</option>
                  <option value="inappropriate">Nội dung không phù hợp</option>
                  <option value="duplicate">Tin trùng lặp</option>
                  <option value="other">Lý do khác</option>
                </select>
              </label>
              <label>
                Mô tả
                <textarea
                  name="description"
                  required
                  maxLength={2500}
                  rows={4}
                />
              </label>
              <label>
                Liên kết bằng chứng HTTPS (tùy chọn)
                <input name="evidence" type="url" maxLength={500} />
              </label>
            </CareerActionForm>
          </details>
        )}
      </div>
      <section
        className="career-mobile-apply"
        aria-label="Thao tác ứng tuyển nhanh"
      >
        <JobSaveAction
          id={id}
          accountId={eligible ? session.account?.id : undefined}
        />
        {primaryAction}
      </section>
      <RelatedJobs
        accountId={eligible ? session.account?.id : undefined}
        jobs={similarJobs(careerListing(job), candidates.map(careerListing))}
      />
    </section>
  );
}
