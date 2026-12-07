"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type HubContent,
  type HubEntry,
  hubIcons,
  hubSections,
  safeHubLink,
} from "../../../lib/noi-dung-the-alumni";
import { HorizontalDraggableCarousel } from "../../components/horizontal-draggable-carousel";
import { CareerIcon } from "../career/bieu-tuong-viec-lam";
import { HubImageFrame, HubLightbox } from "./anh-va-thu-vien";
import { ReferenceAlumniCard } from "./the-do-van-lang";

export function HubIcon({ name }: { name: string }) {
  return (
    <CareerIcon
      name={
        hubIcons.includes(name as (typeof hubIcons)[number])
          ? (name as (typeof hubIcons)[number])
          : "file"
      }
    />
  );
}
const visible = (items: HubEntry[]) => items.filter((item) => item.visible);
function OverviewIcon({
  kind,
}: {
  kind: "card" | "people" | "crown" | "link" | "award";
}) {
  const paths = {
    card: "M4 6h16a2 2 0 0 1 2 2v12H2V8a2 2 0 0 1 2-2Z M9 6V3h6v3 M5 16v-1a3 3 0 0 1 6 0v1 M10 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M14 10h5 M14 13h5 M14 16h3",
    people:
      "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M5 21v-3a7 7 0 0 1 14 0v3Z M4 5a3 3 0 0 0 0 6 M20 5a3 3 0 0 1 0 6 M4 13a5 5 0 0 0-3 5v2h2 M20 13a5 5 0 0 1 3 5v2h-2",
    crown: "m3 7 5 4 4-8 4 8 5-4-3 13H6Z M6 17h12",
    link: "m10 13 4-4 M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0",
    award: "M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z m-9 4-2 9 6-3 6 3-2-9",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

function People({
  items,
  label,
  description,
}: {
  items: HubEntry[];
  label: string;
  description?: string;
}) {
  const [first, ...rest] = visible(items);
  return (
    <section className="hub-section">
      <h2>{label}</h2>
      {description && <p className="hub-people-introduction">{description}</p>}
      {first ? (
        <HorizontalDraggableCarousel label={label}>
          {[first, ...rest].map((person) => (
            <article className="hub-person" key={person.id}>
              <HubImageFrame
                image={person.images[0]}
                className="hub-person-photo"
              />
              <div>
                <h3>{person.title}</h3>
                <p className="hub-person-role">{person.subtitle}</p>
                {[
                  person.faculty,
                  person.cohort,
                  person.unit,
                  person.term,
                ].filter(Boolean).length > 0 && (
                  <p className="hub-person-meta">
                    {[person.faculty, person.cohort, person.unit, person.term]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                {person.body && (
                  <p className="hub-person-meta">{person.body}</p>
                )}
                {safeHubLink(person.href) && (
                  <a
                    className="hub-person-profile"
                    href={person.href}
                    draggable={false}
                  >
                    <span className="hub-sr-only">
                      {person.label || "Xem hồ sơ"}: {person.title}
                    </span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </HorizontalDraggableCarousel>
      ) : (
        <p className="hub-empty">
          Thông tin sẽ được cập nhật khi có danh sách được công bố.
        </p>
      )}
    </section>
  );
}

export function HubIntroduction({ data }: { data: HubContent }) {
  const { sections } = data;
  const introductions = visible(sections.introductions);
  return (
    <div className="alumni-overview">
      <section
        className="overview-intro"
        id="about-card"
        aria-labelledby="overview-heading"
      >
        <header className="overview-heading">
          <h2 id="overview-heading">Giới thiệu về Alumni</h2>
        </header>
        <div className="overview-feature">
          <div className="overview-definition overview-panel">
            <div className="overview-panel-heading">
              <span className="overview-heading-icon">
                <OverviewIcon kind="card" />
              </span>
              <h3>{introductions[0]?.title || "Thẻ Alumni là gì?"}</h3>
            </div>
            <p>
              {introductions
                .map((item) => item.body)
                .filter(Boolean)
                .join(" ")}
            </p>
          </div>
          <figure
            className="overview-card-stage"
            aria-label="Bộ ba thẻ Alumni: Member, Connector và Ambassador"
          >
            <Image
              src="/images/the-alumni/bo-ba-the-alumni.png"
              alt="Ba hạng thẻ Văn Lang Alumni: Member xanh, Connector đỏ và Ambassador đen"
              width={1254}
              height={1254}
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          </figure>
        </div>
      </section>
      <div className="overview-details">
        <section
          className="overview-eligibility overview-panel"
          id="card-eligibility"
          aria-labelledby="eligibility-heading"
        >
          <div className="overview-panel-heading">
            <span className="overview-heading-icon">
              <OverviewIcon kind="people" />
            </span>
            <h2 id="eligibility-heading">{hubSections.eligibility}</h2>
          </div>
          <p>
            Thẻ Alumni được cấp cho các cựu sinh viên Trường Đại học Văn Lang
            đáp ứng đầy đủ điều kiện xác minh và tham gia hệ thống VLU Alumni
            Hub. Việc sở hữu thẻ giúp cựu sinh viên chính thức trở thành một
            phần của mạng lưới Alumni, dễ dàng kết nối, cập nhật thông tin và sử
            dụng các tiện ích, quyền lợi dành riêng cho cộng đồng.
          </p>
        </section>
        <section
          className="overview-tiers overview-panel"
          id="card-tiers"
          aria-labelledby="tiers-heading"
        >
          <div className="overview-panel-heading">
            <span className="overview-heading-icon">
              <OverviewIcon kind="crown" />
            </span>
            <h2 id="tiers-heading">{hubSections.tiers}</h2>
          </div>
          <div className="overview-tier-list">
            {visible(sections.tiers).map((item) => (
              <article
                className="overview-tier"
                key={item.id}
                data-tier={item.id}
              >
                <span className="overview-tier-symbol">
                  <OverviewIcon
                    kind={
                      item.id === "ambassador"
                        ? "award"
                        : item.id === "engagement"
                          ? "link"
                          : "card"
                    }
                  />
                </span>
                <div className="overview-tier-copy">
                  <h3>
                    {item.title}
                    {item.subtitle && <span> · {item.subtitle}</span>}
                  </h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function HubServiceLinks({ data }: { data: HubContent }) {
  return (
    <section className="hub-section" id="services">
      <h2>{hubSections.services}</h2>
      <div className="hub-services-grid">
        {visible(data.sections.services).map((item) => (
          <article className="hub-panel hub-service" key={item.id}>
            <span className="hub-icon">
              <HubIcon name={item.icon} />
            </span>
            <h3>
              {safeHubLink(item.href) ? (
                <Link href={item.href}>
                  {item.title}
                  <span aria-hidden="true">↗</span>
                </Link>
              ) : (
                item.title
              )}
            </h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function HubCommunity({
  data,
  organizationsOnly = false,
}: {
  data: HubContent;
  organizationsOnly?: boolean;
}) {
  const { sections } = data;
  const albums = visible(sections.activities);
  const faqs = visible(sections.faqs);
  return (
    <>
      <section className="hub-section" id="alumni-club">
        <h2>{hubSections.club}</h2>
        {visible(sections.club).map((item) => (
          <div className="hub-club" key={item.id}>
            <div>
              {item.title !== hubSections.club && <h3>{item.title}</h3>}
              <p>{item.body}</p>
              {item.subtitle && <p>{item.subtitle}</p>}
              {(item.mission || item.goal || item.highlights) && (
                <dl className="hub-club-details">
                  {item.mission && (
                    <>
                      <dt>Sứ mệnh</dt>
                      <dd>{item.mission}</dd>
                    </>
                  )}
                  {item.highlights && (
                    <>
                      <dt>Hoạt động tiêu biểu</dt>
                      <dd>{item.highlights}</dd>
                    </>
                  )}
                  {item.goal && (
                    <>
                      <dt>Mục tiêu phát triển</dt>
                      <dd>{item.goal}</dd>
                    </>
                  )}
                </dl>
              )}
              {safeHubLink(item.href) && (
                <Link className="button button-primary" href={item.href}>
                  {item.label || "Tìm hiểu về CLB"}{" "}
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
            <div className="hub-club-slideshow">
              {item.images.length ? (
                <HorizontalDraggableCarousel
                  label="Hình ảnh Câu lạc bộ"
                  className="hub-club-carousel"
                >
                  {item.images.map((image) => (
                    <HubLightbox
                      key={image.src}
                      images={[image]}
                      label={item.title}
                      className="hub-club-gallery"
                    />
                  ))}
                </HorizontalDraggableCarousel>
              ) : (
                <HubImageFrame className="hub-club-placeholder" />
              )}
            </div>
          </div>
        ))}
      </section>
      {(!organizationsOnly || visible(sections.leaders).length > 0) && (
        <People items={sections.leaders} label={hubSections.leaders} />
      )}
      <People
        items={sections.liaisons}
        label={hubSections.liaisons}
        description={data.liaisonsDescription}
      />
      {!organizationsOnly && (
        <>
          <section className="hub-section" id="alumni-activities">
            <div className="hub-section-heading">
              <h2>{hubSections.activities}</h2>
              <Link href="/events">
                Xem thêm hoạt động <span aria-hidden="true">→</span>
              </Link>
            </div>
            {albums.length ? (
              <div className="hub-activity-grid">
                {albums.map((item) => (
                  <article className="hub-activity" key={item.id}>
                    <HubLightbox
                      images={item.images}
                      label={item.title}
                      date={item.date}
                      previewLimit={1}
                    />
                    <div>
                      <h3>{item.title}</h3>
                      {item.date && (
                        <time dateTime={item.date}>
                          {new Intl.DateTimeFormat("vi-VN", {
                            dateStyle: "long",
                            timeZone: "Asia/Ho_Chi_Minh",
                          }).format(new Date(`${item.date}T00:00:00+07:00`))}
                        </time>
                      )}
                      <p>{item.body}</p>
                      {safeHubLink(item.href) && (
                        <Link href={item.href}>
                          {item.label || "Xem bài viết"} →
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="hub-empty">
                Các album hoạt động sẽ xuất hiện tại đây sau khi được công bố.
              </p>
            )}
          </section>
          <section className="hub-section" id="faq">
            <h2>{hubSections.faqs}</h2>
            <div className="hub-faq-grid">
              {faqs.map((item) => (
                <details key={item.id} className="hub-faq">
                  <summary>
                    <CareerIcon name="info" />
                    {item.title}
                    <span aria-hidden="true">⌄</span>
                  </summary>
                  <div>
                    {item.subtitle && <small>{item.subtitle}</small>}
                    <p>{item.body}</p>
                    {safeHubLink(item.href) && (
                      <Link href={item.href}>
                        {item.label || "Tìm hiểu thêm"} →
                      </Link>
                    )}
                  </div>
                </details>
              ))}
            </div>
            {!faqs.length && (
              <p className="hub-empty">
                Câu hỏi thường gặp đang được cập nhật.
              </p>
            )}
          </section>
        </>
      )}
    </>
  );
}

export function HubCardSamples({ data }: { data: HubContent }) {
  const samples = visible(data.sections.cardSamples);
  if (!samples.length) return null;
  return (
    <details className="hub-card-samples">
      <summary>Xem các mẫu thiết kế thẻ Alumni</summary>
      <p>
        Các mẫu thiết kế thẻ theo từng hạng. Thông tin cá nhân được hiển thị tại
        mục Thẻ của tôi.
      </p>
      <div>
        {samples.map((item) => (
          <article key={item.id}>
            <h3>{item.title}</h3>
            {item.id === "member" ||
            item.id === "engagement" ||
            item.id === "ambassador" ? (
              <ReferenceAlumniCard tier={item.id} />
            ) : (
              <HubLightbox images={item.images} label={item.title} />
            )}
          </article>
        ))}
      </div>
    </details>
  );
}
