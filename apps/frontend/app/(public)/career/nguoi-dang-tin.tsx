import Image from "next/image";
import Link from "next/link";
import type { Job } from "../../../lib/viec-lam";

export function JobPoster({
  job,
  detailed = false,
}: {
  job: Job;
  detailed?: boolean;
}) {
  const person = job.poster;
  if (!person) return null;
  const href = `/community/profiles/${person.id}`;
  if (!detailed) {
    return (
      <p className="job-poster-byline">
        Người đăng: <Link href={href}>{person.full_name}</Link>
      </p>
    );
  }
  return (
    <section
      className="job-detail-card job-poster-card"
      aria-label="Thông tin người đăng tin"
    >
      <h2>Người đăng tin</h2>
      <div className="job-poster-avatar" aria-hidden="true">
        {person.avatar ? (
          <Image
            src={person.avatar}
            alt=""
            width={48}
            height={48}
            unoptimized
          />
        ) : (
          person.full_name.trim().slice(0, 1)
        )}
      </div>
      <Link className="job-poster-name" href={href}>
        {person.full_name}
      </Link>
      {person.job_title && <p>{person.job_title}</p>}
      {(person.faculty || person.cohort) && (
        <p>
          {[person.faculty, person.cohort ? `Khóa ${person.cohort}` : ""]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      <Link className="button button-outline" href={href}>
        Xem hồ sơ và liên hệ
      </Link>
    </section>
  );
}
