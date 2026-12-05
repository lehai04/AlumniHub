/**
 * VAI TRÒ: Trình bày chi tiết công việc và thông tin tuyển dụng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CareerListing } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { workModes } from "../../../lib/viec-lam";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";
import { JobSectionNav } from "./dieu-huong-chi-tiet";
import { JobText } from "./noi-dung-tuyen-dung";
import { ShareJob } from "./thao-tac-viec-lam";
import "./chi-tiet-tuyen-dung.css";

export function jobDeadline(value?: string) {
  if (!value) return "Chưa cập nhật";
  const date = new Date(`${value}T00:00:00+07:00`);
  return Number.isNaN(date.getTime())
    ? "Chưa cập nhật"
    : new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(
        date,
      );
}

export function JobDetailView({
  job: sourceJob,
  actions,
  application,
  titleId,
  compact = false,
}: {
  job: CareerListing;
  actions: ReactNode;
  application?: ReactNode;
  titleId?: string;
  compact?: boolean;
}) {
  const job = { ...sourceJob, ...sourceJob.company_profile };
  const d = job.details;
  const prefix = `detail-${job.id}`;
  const Heading = compact ? "h2" : "h1";
  const Extra = compact ? "section" : "details";
  const ExtraHeading = compact ? "h3" : "summary";
  const employment = d?.employment ?? job.employment;
  const sections = (
    [
      ["description", "Mô tả công việc", job.description],
      ["requirements", "Yêu cầu ứng viên", d?.requirements],
      ["benefits", "Quyền lợi", d?.benefits],
      [
        "location",
        "Địa điểm làm việc",
        [d?.address, d?.wardName, job.location].filter(Boolean).join(", "),
      ],
      ["schedule", "Thời gian làm việc", d?.schedule],
      ["process", "Quy trình tuyển dụng", d?.process],
    ] as [string, string, string | undefined][]
  ).filter(([, , body]) => Boolean(body));
  const closed = Boolean(job.closed_at || job.expired);
  const status = job.demo
    ? "Tin minh họa"
    : job.closed_at
      ? "Đã đóng tuyển dụng"
      : job.expired
        ? "Đã hết hạn"
        : job.moderation_status && job.moderation_status !== "published"
          ? "Chưa công bố"
          : "Tuyển dụng";
  const employmentLabel = employment
    ? {
        "full-time": "Toàn thời gian",
        "part-time": "Bán thời gian",
        intern: "Thực tập",
        freelance: "Freelance",
      }[employment]
    : undefined;
  const date = job.published_at
    ? new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(
        new Date(job.published_at),
      )
    : undefined;
  const website = job.company_website || d?.website;
  const sectionIcons = {
    description: "file",
    requirements: "user",
    benefits: "star",
    location: "pin",
    skills: "layers",
    schedule: "calendar",
    address: "pin",
    process: "briefcase",
  } as const;
  const facts = [
    ["Ngày đăng", date, "calendar"],
    [
      "Hạn nộp hồ sơ",
      d?.deadline ? jobDeadline(d.deadline) : undefined,
      "calendar",
    ],
    ["Cấp bậc", d?.level, "chart"],
    ["Kinh nghiệm", d?.experience ?? job.experience, "briefcase"],
    [
      "Số lượng tuyển",
      d?.vacancies ? `${d.vacancies} người` : undefined,
      "user",
    ],
    [
      "Loại công việc",
      employment
        ? {
            "full-time": "Toàn thời gian",
            freelance: "Freelance",
            "part-time": "Bán thời gian",
            intern: "Thực tập",
          }[employment]
        : undefined,
      "file",
    ],
    ["Hình thức làm việc", workModes[job.mode], "monitor"],
    ["Ngành nghề", d?.category ?? job.category, "layers"],
    ["Kỹ năng", d?.skills, "pen"],
  ] as const;
  return (
    <div className="job-detail-layout" data-compact={compact || undefined}>
      <section
        className="job-detail-card job-detail-summary"
        aria-label="Tóm tắt vị trí tuyển dụng"
      >
        <div className="job-detail-summary-copy">
          <span className="job-detail-status" data-closed={closed || undefined}>
            {status}
          </span>
          <Heading id={titleId}>{job.title}</Heading>
          <p className="job-detail-company-name">{job.company}</p>
          <p className="job-detail-salary">
            <CareerIcon name="money" />
            {job.salary ?? "Chưa cập nhật mức lương"}
          </p>
          <dl className="job-detail-facts">
            {(
              [
                ["Địa điểm", job.location, "pin"],
                [
                  "Hình thức",
                  employmentLabel || workModes[job.mode],
                  "briefcase",
                ],
                [
                  "Kinh nghiệm",
                  d?.experience ?? job.experience ?? "Chưa cập nhật",
                  "chart",
                ],
                ...(d?.vacancies
                  ? [
                      [
                        "Số lượng tuyển",
                        `${d.vacancies} người`,
                        "user",
                      ] as const,
                    ]
                  : []),
              ] as const
            ).map(([label, value, icon]) => (
              <div key={label}>
                <span>
                  <CareerIcon name={icon} />
                </span>
                <div>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <p className="job-detail-deadline">
            {workModes[job.mode]}
            {d?.deadline && (
              <>
                {" "}
                · Hạn nộp hồ sơ: <strong>{jobDeadline(d.deadline)}</strong>
              </>
            )}
          </p>
          <div className="job-detail-actions">
            {actions}
            {!compact && <ShareJob />}
          </div>
        </div>
        <figure className="job-detail-banner-image">
          <Image
            src={
              job.company_cover || "/images/viec-lam/banner-chi-tiet-vlu.png"
            }
            alt={
              job.company_cover
                ? `Hình ảnh ${job.company}`
                : "Ảnh minh họa kết nối nghề nghiệp Văn Lang"
            }
            fill
            sizes="(max-width: 760px) 100vw, 35vw"
            unoptimized
          />
          {!job.company_cover && <figcaption>VLU Career Connect</figcaption>}
        </figure>
      </section>
      <div className="job-detail-main">
        {job.demo && (
          <p className="job-detail-demo">
            <CareerIcon name="info" />
            Tin minh họa giao diện, không nhận hồ sơ ứng tuyển.
          </p>
        )}
        {application && (
          <section
            id={`${prefix}-apply`}
            className="job-detail-card job-detail-section job-detail-application"
          >
            <h2>Ứng tuyển công việc này</h2>
            {application}
          </section>
        )}
        <section
          className="job-detail-card job-detail-content"
          aria-label="Chi tiết tuyển dụng"
        >
          <JobSectionNav
            sections={sections
              .filter(([id]) =>
                ["description", "requirements", "benefits", "process"].includes(
                  id,
                ),
              )
              .map(([id, title]) => ({ id: `${prefix}-${id}`, title }))}
          />
          {(d?.category || job.category) && (
            <div className="job-detail-tags">
              <span>{d?.category ?? job.category}</span>
              {employment && (
                <span>
                  {employment === "intern"
                    ? "Thực tập"
                    : employment === "part-time"
                      ? "Bán thời gian"
                      : "Toàn thời gian"}
                </span>
              )}
              <span>{workModes[job.mode]}</span>
            </div>
          )}
          {sections.map(([id, title, body]) => (
            <section
              id={`${prefix}-${id}`}
              className="job-detail-section"
              key={id}
            >
              <h2>
                <span className="job-detail-section-icon">
                  <CareerIcon
                    name={sectionIcons[id as keyof typeof sectionIcons]}
                  />
                </span>
                {title}
              </h2>
              {id === "process" && body?.includes("→") ? (
                <ol className="job-process-timeline">
                  {body.split(/\s*→\s*/).map((step, order) => (
                    <li key={step}>
                      <span className="job-process-number" aria-hidden="true">
                        {order + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <JobText
                  value={
                    id === "benefits" && !/<[a-z]/i.test(body || "")
                      ? (body || "").split(/(?<=[,.])\s+|\r?\n/).join("\n")
                      : body || ""
                  }
                  presentation={
                    id === "requirements" || id === "benefits"
                      ? "checks"
                      : id === "description"
                        ? "bullets"
                        : undefined
                  }
                />
              )}
            </section>
          ))}
          <p className="job-detail-notice">
            <CareerIcon name="info" />
            <span>
              <strong>Lưu ý:</strong> Nhà tuyển dụng chỉ liên hệ với ứng viên
              phù hợp. VLU Alumni Hub không thu bất kỳ khoản phí nào trong quá
              trình ứng tuyển.
            </span>
          </p>
        </section>
      </div>
      <aside
        className="job-detail-aside"
        aria-label="Thông tin doanh nghiệp và vị trí"
      >
        {Boolean(job.company) && (
          <section className="job-detail-card job-detail-employer">
            <h2 className="job-detail-aside-title">
              <CareerIcon name="briefcase" />
              Về nhà tuyển dụng
            </h2>
            <header>
              <CompanyMark
                brand={job.brand}
                company={job.company}
                logo={job.company_logo}
              />
              <h3>
                {job.company}
                {job.company_verified && (
                  <span
                    className="job-company-verified"
                    title="Doanh nghiệp đã xác minh"
                  >
                    <CareerIcon name="check" />
                    <span className="visually-hidden">Đã xác minh</span>
                  </span>
                )}
              </h3>
            </header>
            {(job.company_description || d?.companyIntro) && (
              <p className="job-detail-company-intro">
                {job.company_description || d?.companyIntro}
              </p>
            )}
            <p>
              <CareerIcon name="pin" />
              {job.location}
            </p>
            {(d?.category || job.category) && (
              <p>
                <CareerIcon name="layers" />
                {d?.category ?? job.category}
              </p>
            )}
            {job.company_size && (
              <p>
                <CareerIcon name="user" />
                Quy mô: {job.company_size}
              </p>
            )}
            {job.company_address && (
              <p>
                <CareerIcon name="pin" />
                {job.company_address}
              </p>
            )}
            <figure className="job-company-figure">
              <Image
                className="job-company-cover"
                src={
                  job.company_cover || "/images/viec-lam/van-phong-minh-hoa.png"
                }
                alt={
                  job.company_cover
                    ? `Hình ảnh ${job.company}`
                    : "Ảnh minh họa không gian làm việc"
                }
                width={480}
                height={160}
                unoptimized
              />
              {!job.company_cover && <figcaption>Ảnh minh họa</figcaption>}
            </figure>
            {website && (
              <a
                className="button button-outline"
                href={website}
                target="_blank"
                rel="noreferrer"
              >
                Xem trang doanh nghiệp <CareerIcon name="link" />
              </a>
            )}
            {!website && job.poster && (
              <Link
                className="button button-outline"
                href={`/community/profiles/${job.poster.id}`}
              >
                Xem hồ sơ người đăng <CareerIcon name="arrow" />
              </Link>
            )}
          </section>
        )}
        <section className="job-detail-card job-detail-general">
          <h2 className="job-detail-aside-title">
            <CareerIcon name="file" />
            Thông tin chung
          </h2>
          <dl>
            {facts
              .filter(
                ([label, value]) =>
                  Boolean(value) &&
                  [
                    "Ngày đăng",
                    "Hạn nộp hồ sơ",
                    "Cấp bậc",
                    "Ngành nghề",
                    "Kỹ năng",
                  ].includes(label),
              )
              .map(([label, value, icon]) => (
                <div key={label}>
                  <span>
                    <CareerIcon name={icon} />
                  </span>
                  <div>
                    <dt>{label}</dt>
                    <dd>{value || "Chưa cập nhật"}</dd>
                  </div>
                </div>
              ))}
          </dl>
          <Extra className="job-detail-general-extra">
            <ExtraHeading>Thông tin bổ sung</ExtraHeading>
            <dl>
              {facts
                .filter(
                  ([label, value]) =>
                    Boolean(value) &&
                    ![
                      "Ngày đăng",
                      "Hạn nộp hồ sơ",
                      "Cấp bậc",
                      "Ngành nghề",
                      "Kỹ năng",
                    ].includes(label),
                )
                .map(([label, value, icon]) => (
                  <div key={label}>
                    <span>
                      <CareerIcon name={icon} />
                    </span>
                    <div>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  </div>
                ))}
            </dl>
          </Extra>
        </section>
        {(d?.contactName || d?.contactEmail || d?.contactPhone || website) && (
          <section className="job-detail-card job-detail-contact">
            <h2 className="job-detail-aside-title">
              <CareerIcon name="briefcase" />
              Liên hệ tuyển dụng
            </h2>
            {d?.contactName && (
              <p>
                <CareerIcon name="user" />
                {d.contactName}
              </p>
            )}
            {d?.contactEmail && (
              <a href={`mailto:${d.contactEmail}`}>
                <CareerIcon name="mail" />
                {d.contactEmail}
              </a>
            )}
            {d?.contactPhone && (
              <a href={`tel:${d.contactPhone}`}>
                <CareerIcon name="phone" />
                {d.contactPhone}
              </a>
            )}
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer">
                <CareerIcon name="link" />
                {website}
              </a>
            )}
            {job.poster && (
              <Link
                className="job-contact-poster"
                href={`/community/profiles/${job.poster.id}`}
              >
                <CareerIcon name="user" />
                Xem hồ sơ {job.poster.full_name}
              </Link>
            )}
          </section>
        )}
        {job.poster &&
          !(
            d?.contactName ||
            d?.contactEmail ||
            d?.contactPhone ||
            website
          ) && (
            <section className="job-detail-card job-detail-contact">
              <h2 className="job-detail-aside-title">Người đăng tin</h2>
              <Link href={`/community/profiles/${job.poster.id}`}>
                {job.poster.full_name}
              </Link>
              {job.poster.job_title && <p>{job.poster.job_title}</p>}
            </section>
          )}
      </aside>
    </div>
  );
}
