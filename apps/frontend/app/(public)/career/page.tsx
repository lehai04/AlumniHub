/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/career.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import type { GivingOwn } from "../../../lib/dong-hanh-tai-tro";
import {
  careerListing,
  previewJobs,
} from "../../../lib/du-lieu-xem-thu-viec-lam";
import { previewProfile } from "../../../lib/ho-so-nghe-nghiep";
import {
  readBackend,
  readCareer,
  readSession,
} from "../../../lib/ket-noi-may-chu";
import { readPageIntro } from "../../../lib/noi-dung-cong-khai";
import { previewHistory } from "../../../lib/theo-doi-ung-tuyen";
import { sectionMetadata } from "../../../lib/toi-uu-tim-kiem";
import type {
  Candidate,
  Cv,
  History,
  Job,
  Profile,
} from "../../../lib/viec-lam";
import { PageIntro } from "../gioi-thieu-trang";
import { MyCommunityPosts } from "./bai-viet-cong-dong";
import { CvForm } from "./bieu-mau-viec-lam";
import { CareerLanding } from "./gioi-thieu-viec-lam";
import { CareerProfile } from "./ho-so-nghe-nghiep";
import { ApplicationHistory } from "./lich-su-ung-tuyen";
import { RecruitJobs } from "./quan-ly-tin-tuyen-dung";
import { SavedJobs } from "./viec-lam-da-luu";

const tabs = [
  ["jobs", "Tìm việc"],
  ["saved", "Việc làm đã lưu"],
  ["profile", "Hồ sơ nghề nghiệp"],
  ["cvs", "Kho CV"],
  ["recruit", "Tuyển dụng"],
  ["history", "Lịch sử ứng tuyển"],
] as const;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tab, topic } = await searchParams;
  return sectionMetadata("career", tab !== undefined || topic !== undefined);
}

export default async function CareerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, session] = await Promise.all([searchParams, readSession()]);
  if (params.tab === "alerts" || params.tab === "notifications")
    redirect("/career?notifications=1");
  if (params.preview === "1" && process.env.APP_ENV !== "dev")
    redirect("/career");
  const member =
    session.account?.role === "alumni" &&
    !session.account.id.startsWith("local:");
  const tab = tabs.find(([id]) => id === params.tab)?.[0] ?? "jobs";
  if (tab === "recruit" && (member || params.preview === "1")) {
    const preview = params.preview === "1";
    const [jobs, candidates] = preview
      ? [[], []]
      : await Promise.all([
          readCareer<Job[]>("own-jobs"),
          Promise.resolve([] as { id: string; profile: Candidate }[]),
        ]);
    return (
      <RecruitJobs
        jobs={jobs.map(careerListing)}
        candidates={candidates}
        preview={preview}
        reference={new Date().toISOString()}
      />
    );
  }
  if (
    tab === "history" &&
    (member || session.account?.role === "applicant" || params.preview === "1")
  ) {
    if (!member && params.preview !== "1") {
      const response = await readBackend("/api/career/applications", true);
      if (response.status === 403)
        return (
          <section className="page-section">
            <h1>Lịch sử ứng tuyển</h1>
            <p>Cần hoàn tất xác minh và cấp thẻ Alumni trước khi ứng tuyển.</p>
          </section>
        );
      if (!response.ok) throw new Error("Application history unavailable");
      return (
        <ApplicationHistory
          history={await response.json()}
          accountId={session.account?.id}
        />
      );
    }
    const preview = params.preview === "1";
    const reference = new Date().toISOString();
    const history = preview
      ? previewHistory(reference)
      : await readCareer<History[]>("applications");
    return (
      <ApplicationHistory
        history={history}
        preview={preview}
        accountId={session.account?.id}
      />
    );
  }
  if (tab === "saved" || params.saved === "1") {
    const jobs =
      member && params.preview !== "1"
        ? await readCareer<Job[]>("saved-listings")
        : [];
    return (
      <SavedJobs
        jobs={params.preview === "1" ? previewJobs : jobs.map(careerListing)}
        accountId={member ? session.account?.id : undefined}
        preview={params.preview === "1"}
        reference={new Date().toISOString()}
      />
    );
  }
  if (tab === "jobs") {
    const [intro, listing, catalogs] = await Promise.all([
      readPageIntro("career"),
      readBackend("/api/career-public/search?pageSize=50").then(
        async (response) => {
          if (!response.ok) throw new Error("Jobs unavailable");
          return (await response.json()) as { jobs: Job[]; total: number };
        },
      ),
      readBackend("/api/career-public/catalogs").then(async (response) =>
        response.ok
          ? ((await response.json()) as { kind: string; name: string }[])
          : [],
      ),
    ]);
    return (
      <CareerLanding
        key={`${session.account?.id ?? "guest"}:${JSON.stringify(params)}`}
        intro={intro}
        jobs={listing.jobs.map(careerListing)}
        totalJobs={listing.total}
        categories={catalogs
          .filter((item) => item.kind === "category")
          .map((item) => item.name)}
        accountId={member ? session.account?.id : undefined}
        initialSearch={{
          category: typeof params.category === "string" ? params.category : "",
          employment:
            typeof params.employment === "string" ? params.employment : "",
          sort: typeof params.sort === "string" ? params.sort : "",
          alumni: typeof params.alumni === "string" ? params.alumni : "",
          q: typeof params.q === "string" ? params.q : "",
          location: typeof params.location === "string" ? params.location : "",
          mode: typeof params.mode === "string" ? params.mode : "",
          provinceCode:
            typeof params.provinceCode === "string" ? params.provinceCode : "",
          wardCode: typeof params.wardCode === "string" ? params.wardCode : "",
        }}
      />
    );
  }
  if (tab === "profile" && (member || params.preview === "1")) {
    const [data, cvs, givingResponse] = member
      ? await Promise.all([
          readCareer<Profile>("profile"),
          readCareer<Cv[]>("cvs"),
          readBackend("/api/giving/mine", true).catch(() => null),
        ])
      : [previewProfile, [], null];
    const giving: GivingOwn | null = givingResponse?.ok
      ? await givingResponse.json().catch(() => null)
      : null;
    const requestedPage = Number(params.postsPage ?? 1);
    const postsPage = Number.isSafeInteger(requestedPage)
      ? Math.min(10000, Math.max(1, requestedPage))
      : 1;
    return (
      <CareerProfile
        data={data}
        cvs={cvs}
        preview={!member}
        totalPoints={giving?.totalPoints ?? null}
        communityPosts={
          member && session.account ? (
            <MyCommunityPosts page={postsPage} accountId={session.account.id} />
          ) : undefined
        }
      />
    );
  }
  if (!member) {
    return (
      <section className="page-section">
        <PageIntro page="career" />
        <p>
          Đăng nhập bằng tài khoản cựu sinh viên đã được cấp thẻ Alumni để sử
          dụng Career Hub.
        </p>
        <Link className="button button-primary" href="/account">
          Mở trang tài khoản
        </Link>
        {tab === "profile" && (
          <p>
            <Link href="/career?tab=profile&preview=1">
              Xem giao diện hồ sơ mẫu →
            </Link>
          </p>
        )}
      </section>
    );
  }
  return (
    <section className="page-section">
      <PageIntro page="career" />
      <nav aria-label="Điều hướng Career Hub" className="section-tabs">
        {tabs.map(([id, label]) => (
          <Link
            className={`button ${id === tab ? "button-primary" : "button-outline"}`}
            aria-current={id === tab ? "page" : undefined}
            href={id === "jobs" ? "/career" : `/career?tab=${id}`}
            key={id}
          >
            {label}
          </Link>
        ))}
      </nav>
      {tab === "cvs" && <CvSection />}
    </section>
  );
}

async function CvSection() {
  const cvs = await readCareer<Cv[]>("cvs");
  return (
    <>
      <h2>Kho CV</h2>
      <p>
        {cvs.length}/5 tệp PDF, DOC hoặc DOCX · Tối đa 5 MB mỗi tệp theo cấu
        hình máy chủ.
      </p>
      <CvForm full={cvs.length >= 5} />
      <div className="event-list">
        {cvs.map((cv) => (
          <details className="info-card" key={cv.id}>
            <summary>{cv.name}</summary>
            <a href={`/api/career/cvs/${cv.id}`} download>
              Tải CV
            </a>
            <CvForm cv={cv} key={cv.name} />
          </details>
        ))}
      </div>
    </>
  );
}
