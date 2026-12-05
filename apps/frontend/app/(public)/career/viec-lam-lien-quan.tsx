"use client";

import Link from "next/link";
import { useState } from "react";
import type { CareerListing } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { workModes } from "../../../lib/viec-lam";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";
import { JobSaveAction } from "./thao-tac-luu-viec";

export function RelatedJobs({
  jobs,
  accountId,
}: {
  jobs: CareerListing[];
  accountId?: string;
}) {
  const [index, setIndex] = useState(0);
  const pages = Math.ceil(jobs.length / 3);
  const page = Math.min(index, Math.max(0, pages - 1));
  return (
    <section className="job-related" aria-labelledby="job-related-title">
      <header>
        <h2 id="job-related-title">
          <CareerIcon name="briefcase" />
          Việc làm tương tự
        </h2>
        <Link href="/career">
          Xem tất cả việc làm <CareerIcon name="arrow" />
        </Link>
      </header>
      {jobs.length ? (
        <>
          <div className="job-related-carousel">
            <button
              className="job-carousel-previous"
              type="button"
              aria-label="Nhóm việc làm trước"
              disabled={pages < 2}
              onClick={() => setIndex((page + pages - 1) % pages)}
            >
              ←
            </button>
            <div className="job-related-grid" aria-live="polite">
              {jobs.slice(page * 3, page * 3 + 3).map((job) => (
                <article
                  className="job-detail-card job-related-card"
                  key={job.id}
                >
                  <header>
                    <CompanyMark
                      company={job.company}
                      brand={job.brand}
                      logo={job.company_logo}
                    />
                    <p>{job.company}</p>
                    <JobSaveAction id={job.id} accountId={accountId} iconOnly />
                  </header>
                  <h3>
                    <Link href={`/career/jobs/${job.id}`}>{job.title}</Link>
                  </h3>
                  <strong>
                    <CareerIcon name="coins" />
                    {job.salary ?? "Chưa cập nhật mức lương"}
                  </strong>
                  <p className="job-related-location">
                    <CareerIcon name="pin" />
                    {job.location}
                    <span className="job-related-dot" aria-hidden="true">
                      ·
                    </span>
                    <span>{workModes[job.mode]}</span>
                  </p>
                </article>
              ))}
            </div>
            <button
              className="job-carousel-next"
              type="button"
              aria-label="Nhóm việc làm tiếp theo"
              disabled={pages < 2}
              onClick={() => setIndex((page + 1) % pages)}
            >
              →
            </button>
          </div>
          <fieldset
            className="job-carousel-dots"
            aria-label="Chọn nhóm việc làm"
          >
            {Array.from(
              { length: pages },
              (_, number) => `group-${number + 1}`,
            ).map((key) => {
              const number = Number(key.split("-")[1]) - 1;
              return (
                <button
                  type="button"
                  key={key}
                  aria-label={`Nhóm việc làm ${number + 1}`}
                  aria-pressed={number === page}
                  onClick={() => setIndex(number)}
                />
              );
            })}
          </fieldset>
        </>
      ) : (
        <p className="job-detail-card">Chưa có việc làm tương tự đang tuyển.</p>
      )}
    </section>
  );
}
