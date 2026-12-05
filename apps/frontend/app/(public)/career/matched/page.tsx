/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/career/matched.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { careerListing } from "../../../../lib/du-lieu-xem-thu-viec-lam";
import { readCareer, readSession } from "../../../../lib/ket-noi-may-chu";
import type { Job, Profile } from "../../../../lib/viec-lam";
import { JobSaveAction } from "../thao-tac-luu-viec";
import { CareerActionForm } from "../thao-tac-viec-lam";
import { JobTitle } from "../tieu-de-cong-viec";
export default async function MatchedJobs() {
  const session = await readSession();
  if (
    session.account?.role !== "alumni" ||
    session.account.id.startsWith("local:")
  )
    redirect("/account");
  const [data, jobs] = await Promise.all([
    readCareer<Profile>("profile"),
    readCareer<(Job & { match_reasons: string[] })[]>("matched"),
  ]);
  return (
    <section className="career-platform">
      <header>
        <h1>Việc làm phù hợp với bạn</h1>
        <p>
          Gợi ý dựa trên thông tin nghề nghiệp bạn đã cung cấp và các cơ hội bạn
          quan tâm.
        </p>
      </header>
      <details className="career-platform-card">
        <summary>Điều chỉnh mong muốn tìm việc</summary>
        <CareerActionForm
          endpoint="/api/career/preferences"
          method="PATCH"
          booleans={["looking"]}
          label="Lưu mong muốn"
        >
          {(
            [
              ["desiredTitle", "Vị trí công việc mong muốn", 120],
              ["desiredLocation", "Địa điểm mong muốn", 160],
              ["desiredSalary", "Mức lương mong muốn (VNĐ/tháng)", 80],
            ] as const
          ).map(([name, label, max]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                defaultValue={data.profile[name]}
                maxLength={max}
                type={name === "desiredSalary" ? "number" : "text"}
                min={name === "desiredSalary" ? 0 : undefined}
              />
            </label>
          ))}
          <label>
            <input
              type="checkbox"
              name="looking"
              defaultChecked={data.looking}
            />
            Tôi đang tìm việc và đồng ý hiển thị hồ sơ nghề nghiệp rút gọn với
            người tuyển dụng hợp lệ
          </label>
        </CareerActionForm>
        <Link href="/career?tab=profile">
          Cập nhật kỹ năng, học vấn và kinh nghiệm
        </Link>
      </details>
      <div className="career-search-results">
        {jobs.map((source) => {
          const job = careerListing(source);
          return (
            <article className="career-search-result" key={job.id}>
              <h2>
                <JobTitle job={job} />
              </h2>
              <p>{job.company}</p>
              <strong>{job.salary ?? "Chưa cập nhật mức lương"}</strong>
              <ul>
                {source.match_reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <div className="career-platform-actions">
                <Link href={`/career/jobs/${job.id}`}>Xem chi tiết</Link>
                <JobSaveAction id={job.id} accountId={session.account?.id} />
              </div>
            </article>
          );
        })}
      </div>
      {!jobs.length && (
        <div className="career-platform-card">
          <h2>Chưa có gợi ý phù hợp</h2>
          <p>
            Bổ sung thông tin nghề nghiệp hoặc khám phá các công việc đang
            tuyển.
          </p>
          <Link href="/career">Khám phá việc làm</Link>
        </div>
      )}
    </section>
  );
}
