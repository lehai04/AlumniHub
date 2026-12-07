import Image from "next/image";
import Link from "next/link";
import { type HubContent, safeHubLink } from "../../lib/noi-dung-the-alumni";
import { HomeIcon } from "./the-noi-dung-trang-chu";
import "./to-chuc-cuu-sinh-vien.css";

export function HomeAlumniOrganizations({ data }: { data: HubContent }) {
  const clubs = data.sections.club.filter((item) => item.visible);
  const liaisons = data.sections.liaisons.filter((item) => item.visible);
  return (
    <section
      className="home-alumni home-organizations"
      aria-label="Câu lạc bộ và Ban liên lạc cựu sinh viên"
    >
      <div className="collection-content home-organizations-grid">
        <section id="alumni-club" aria-labelledby="home-club-title">
          <div className="home-section-heading">
            <h2 id="home-club-title">Câu lạc bộ cựu sinh viên</h2>
          </div>
          {clubs.map((club) => (
            <article className="home-club-content" key={club.id}>
              {club.images[0] && (
                <Image
                  src={club.images[0].src}
                  alt={club.images[0].alt || club.title}
                  width={720}
                  height={360}
                  unoptimized
                  style={{
                    objectPosition: `${club.images[0].x}% ${club.images[0].y}%`,
                    objectFit: club.images[0].fit,
                  }}
                />
              )}
              <h3>{club.title}</h3>
              {club.subtitle && (
                <p className="home-organization-subtitle">{club.subtitle}</p>
              )}
              <p>{club.body}</p>
              {(club.mission || club.goal || club.highlights) && (
                <dl>
                  {club.mission && (
                    <>
                      <dt>Sứ mệnh</dt>
                      <dd>{club.mission}</dd>
                    </>
                  )}
                  {club.highlights && (
                    <>
                      <dt>Hoạt động tiêu biểu</dt>
                      <dd>{club.highlights}</dd>
                    </>
                  )}
                  {club.goal && (
                    <>
                      <dt>Mục tiêu phát triển</dt>
                      <dd>{club.goal}</dd>
                    </>
                  )}
                </dl>
              )}
              {safeHubLink(club.href) && (
                <Link className="home-organization-link" href={club.href}>
                  {club.label || "Kết nối cùng câu lạc bộ"}
                  <HomeIcon name="arrow" />
                </Link>
              )}
            </article>
          ))}
          {!clubs.length && (
            <p className="home-organization-empty">
              Thông tin câu lạc bộ đang được cập nhật.
            </p>
          )}
        </section>
        <section id="alumni-liaisons" aria-labelledby="home-liaisons-title">
          <div className="home-section-heading">
            <h2 id="home-liaisons-title">Ban liên lạc cựu sinh viên</h2>
          </div>
          <p className="home-organization-intro">{data.liaisonsDescription}</p>
          {liaisons.length ? (
            <div className="home-liaison-list">
              {liaisons.map((person) => (
                <article className="home-liaison" key={person.id}>
                  {person.images[0] ? (
                    <Image
                      src={person.images[0].src}
                      alt={person.images[0].alt || person.title}
                      width={72}
                      height={88}
                      unoptimized
                      style={{
                        objectFit: person.images[0].fit,
                        objectPosition: `${person.images[0].x}% ${person.images[0].y}%`,
                      }}
                    />
                  ) : (
                    <span className="home-liaison-avatar">
                      <HomeIcon name="people" />
                    </span>
                  )}
                  <div>
                    <h3>{person.title}</h3>
                    {person.subtitle && (
                      <p className="home-organization-subtitle">
                        {person.subtitle}
                      </p>
                    )}
                    {(person.faculty ||
                      person.cohort ||
                      person.unit ||
                      person.term) && (
                      <p className="home-liaison-meta">
                        {[
                          person.faculty,
                          person.cohort && `Khóa ${person.cohort}`,
                          person.unit,
                          person.term && `Nhiệm kỳ ${person.term}`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {person.body && <p>{person.body}</p>}
                    {safeHubLink(person.href) && (
                      <Link
                        className="home-organization-link"
                        href={person.href}
                      >
                        {person.label || "Thông tin liên hệ"}
                        <HomeIcon name="arrow" />
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="home-organization-empty">
              <HomeIcon name="people" />
              <p>
                Danh sách Ban liên lạc sẽ được cập nhật tại đây khi Nhà trường
                công bố.
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
