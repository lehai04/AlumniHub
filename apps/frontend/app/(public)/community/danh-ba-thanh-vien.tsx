/**
 * VAI TRÒ: Tìm thành viên theo tên, khoa, khóa hoặc công việc.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import type { CommunityPerson } from "../../../lib/cong-dong";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { NetworkHeading, NetworkPagination } from "./mang-luoi-ket-noi";
import { cohortLabel, MemberIdentity } from "./nhan-dien-thanh-vien";
import { MemberActions } from "./thao-tac-thanh-vien";

export function PeopleDirectory({
  people,
  q,
  page,
  accountId,
}: {
  people: CommunityPerson[];
  q: string;
  page: number;
  accountId: string;
}) {
  const pageLink = (value: number) =>
    `/community?tab=people&q=${encodeURIComponent(q)}&page=${value}`;
  return (
    <div className="connections-main connections-directory">
      <NetworkHeading tab="people" />
      <section className="community-panel network-search-panel">
        <div>
          <h2>Tìm lại người quen. Gặp thêm bạn mới.</h2>
          <p>
            Một cái tên, một khoa, một khóa học — bắt đầu kết nối từ những điều
            chung.
          </p>
        </div>
        <form method="GET" className="network-search">
          <input type="hidden" name="tab" value="people" />
          <label htmlFor="network-search">
            Họ tên, khoa, khóa hoặc công việc
          </label>
          <div>
            <FeedIcon name="search" />
            <input
              id="network-search"
              name="q"
              defaultValue={q}
              maxLength={120}
              placeholder="Ví dụ: Nguyễn Minh Anh, Công nghệ thông tin…"
            />
            <button className="button button-primary" type="submit">
              Tìm kiếm
            </button>
          </div>
        </form>
        {q && (
          <p className="network-query">
            Kết quả cho “{q}”{" "}
            <Link href="/community?tab=people">Xóa tìm kiếm</Link>
          </p>
        )}
      </section>
      <section aria-labelledby="network-results-title">
        <header className="network-results-heading">
          <h2 id="network-results-title">
            {q ? "Thành viên phù hợp" : "Khám phá cựu sinh viên"}
          </h2>
          <span>{people.length} thành viên trên trang</span>
        </header>
        {people.length ? (
          <div className="network-member-grid">
            {people.map((person) => (
              <article className="network-member-card" key={person.id}>
                <div className="network-member-cover" />
                <Link
                  className="network-member-avatar-link"
                  href={`/community/profiles/${person.id}`}
                  aria-label={`Xem hồ sơ ${person.full_name}`}
                >
                  <MemberIdentity
                    name={person.full_name}
                    avatar={person.avatar}
                  />
                </Link>
                <div className="network-member-info">
                  <h3>
                    <Link href={`/community/profiles/${person.id}`}>
                      {person.full_name}
                    </Link>
                  </h3>
                  <p className="network-member-headline">
                    {person.job_title ||
                      person.faculty ||
                      "Cựu sinh viên Văn Lang"}
                  </p>
                  <p className="network-member-school">
                    <FeedIcon name="cap" />
                    {[person.faculty, cohortLabel(person.cohort)]
                      .filter(Boolean)
                      .join(" · ") || "Đại học Văn Lang"}
                  </p>
                  {person.location && (
                    <p className="network-member-location">{person.location}</p>
                  )}
                </div>
                <MemberActions person={person} accountId={accountId} />
              </article>
            ))}
          </div>
        ) : (
          <div className="community-panel network-no-results">
            <FeedIcon name="search" />
            <h3>Chưa tìm thấy thành viên phù hợp</h3>
            <p>
              Thử một tên ngắn hơn, tên khoa hoặc công việc khác để tìm lại.
            </p>
            <Link href="/community?tab=people">
              Xem tất cả cựu sinh viên
              <FeedIcon name="arrow" />
            </Link>
          </div>
        )}
      </section>
      <NetworkPagination
        page={page}
        hasMore={people.length === 20}
        href={pageLink}
      />
    </div>
  );
}
