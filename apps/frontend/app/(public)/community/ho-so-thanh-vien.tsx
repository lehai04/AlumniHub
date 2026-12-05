/**
 * VAI TRÒ: Trình bày thông tin hồ sơ thành viên.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type {
  CommunityPerson,
  CommunityProfile,
  SocialPost,
} from "../../../lib/cong-dong";
import { eventDate, readBackend } from "../../../lib/ket-noi-may-chu";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { CommunityNavigation } from "./dieu-huong-cong-dong";
import { cohortLabel, MemberIdentity } from "./nhan-dien-thanh-vien";
import { MemberActions } from "./thao-tac-thanh-vien";
import { CommunityAction } from "./thao-tac-tuong-tac";
import { PostCard } from "./the-bai-viet";

export type MemberProfileData = {
  person: CommunityProfile;
  posts: SocialPost[];
  reposts: {
    post_id: string;
    created_at: string;
    post: SocialPost | null;
  }[];
};

function ProfileSection({
  id,
  title,
  icon,
  children,
}: {
  id: string;
  title: string;
  icon: Parameters<typeof FeedIcon>[0]["name"];
  children: ReactNode;
}) {
  return (
    <section id={id} className="community-panel member-profile-section">
      <h2>
        <span>
          <FeedIcon name={icon} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

async function RelatedMembers({
  targetId,
  accountId,
}: {
  targetId: string;
  accountId: string;
}) {
  let people: CommunityPerson[] = [];
  try {
    const response = await readBackend("/api/community/people?page=1", true);
    if (response.ok) people = await response.json();
  } catch {
    /* The profile stays available if the discovery sidebar is unavailable. */
  }
  return (
    <section className="community-panel member-related">
      <h2>Khám phá thêm cựu sinh viên</h2>
      {people
        .filter((item) => item.id !== targetId && item.id !== accountId)
        .slice(0, 3)
        .map((item) => (
          <Link
            className="member-related-person"
            href={`/community/profiles/${item.id}`}
            key={item.id}
          >
            <MemberIdentity name={item.full_name} avatar={item.avatar} />
            <span>
              <strong>{item.full_name}</strong>
              <span>
                {item.job_title || item.faculty || "Cựu sinh viên Văn Lang"}
              </span>
              <small>Xem hồ sơ →</small>
            </span>
          </Link>
        ))}
      <Link className="member-related-all" href="/community?tab=people">
        Tìm cựu sinh viên
        <FeedIcon name="arrow" />
      </Link>
    </section>
  );
}

export function MemberProfile({
  data,
  accountId,
  page,
}: {
  data: MemberProfileData;
  accountId: string;
  page: number;
}) {
  const { person, posts, reposts } = data;
  const own = person.id === accountId;
  const skills = [
    ...new Set(
      person.skills
        ?.split(/[,;\n]+/)
        .map((value) => value.trim())
        .filter(Boolean) ?? [],
    ),
  ];
  return (
    <section className="community-space community-hub member-profile-page">
      <CommunityNavigation tab="people" member />
      <div className="member-profile-layout">
        <div className="member-profile-main">
          <header className="community-panel member-profile-hero">
            <div className="member-profile-cover">
              <Image
                src={
                  person.cover || "/images/cong-dong/anh-bia-trang-ho-so.jpg"
                }
                alt=""
                fill
                sizes="(max-width: 760px) 100vw, 75vw"
                priority
                unoptimized={!!person.cover}
              />
            </div>
            <div className="member-profile-intro">
              <MemberIdentity name={person.full_name} avatar={person.avatar} />
              <p className="member-profile-label">
                Hồ sơ nghề nghiệp · Văn Lang Alumni
              </p>
              <h1>{person.full_name}</h1>
              {person.job_title && (
                <p className="member-profile-headline">{person.job_title}</p>
              )}
              <p className="member-profile-school">
                <FeedIcon name="cap" />
                {[person.faculty, cohortLabel(person.cohort)]
                  .filter(Boolean)
                  .join(" · ") || "Trường Đại học Văn Lang"}
              </p>
              {person.location && (
                <p className="member-profile-location">
                  <FeedIcon name="pin" />
                  {person.location}
                </p>
              )}
              <div className="member-profile-counts">
                {typeof person.connection_count === "number" && (
                  <span>
                    <strong>
                      {person.connection_count.toLocaleString("vi-VN")}
                    </strong>{" "}
                    kết nối
                  </span>
                )}
                {typeof person.follower_count === "number" && (
                  <span>
                    <strong>
                      {person.follower_count.toLocaleString("vi-VN")}
                    </strong>{" "}
                    người theo dõi
                  </span>
                )}
              </div>
              <div className="member-profile-controls">
                <MemberActions person={person} accountId={accountId} />
                <details className="member-contact">
                  <summary>
                    <FeedIcon name="mail" />
                    Thông tin liên hệ
                  </summary>
                  <div>
                    <h2>Liên hệ với {person.full_name}</h2>
                    {person.email && (
                      <a href={`mailto:${person.email}`}>{person.email}</a>
                    )}
                    {person.phone && (
                      <a href={`tel:${person.phone}`}>{person.phone}</a>
                    )}
                    {person.linkedin && (
                      <a
                        href={person.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Hồ sơ LinkedIn ↗
                      </a>
                    )}
                    {!person.email && !person.phone && !person.linkedin && (
                      <p>Chưa cập nhật thông tin liên hệ.</p>
                    )}
                  </div>
                </details>
              </div>
            </div>
            <nav className="member-profile-jump" aria-label="Các phần hồ sơ">
              <a href="#member-about">Giới thiệu</a>
              <a href="#member-experience">Kinh nghiệm</a>
              <a href="#member-education">Học vấn</a>
              <a href="#member-activity">Hoạt động</a>
            </nav>
          </header>
          <ProfileSection id="member-about" title="Giới thiệu" icon="person">
            <p className="community-copy">
              {person.intro || "Thành viên chưa cập nhật phần giới thiệu."}
            </p>
          </ProfileSection>
          <ProfileSection
            id="member-experience"
            title="Kinh nghiệm"
            icon="briefcase"
          >
            <p className="community-copy">
              {person.experience ||
                "Thành viên chưa cập nhật kinh nghiệm làm việc."}
            </p>
          </ProfileSection>
          <ProfileSection id="member-education" title="Học vấn" icon="cap">
            <p className="community-copy">
              {person.education ||
                [
                  "Trường Đại học Văn Lang",
                  person.faculty,
                  cohortLabel(person.cohort),
                ]
                  .filter(Boolean)
                  .join("\n")}
            </p>
          </ProfileSection>
          <ProfileSection id="member-skills" title="Kỹ năng" icon="check">
            {skills.length ? (
              <ul className="member-skills">
                {skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            ) : (
              <p className="community-muted">
                Thành viên chưa cập nhật kỹ năng.
              </p>
            )}
          </ProfileSection>
          {person.projects && (
            <ProfileSection id="member-projects" title="Dự án" icon="briefcase">
              <p className="community-copy">{person.projects}</p>
            </ProfileSection>
          )}
          {person.certificates && (
            <ProfileSection
              id="member-certificates"
              title="Chứng chỉ"
              icon="cap"
            >
              <p className="community-copy">{person.certificates}</p>
            </ProfileSection>
          )}
          {person.activities && (
            <ProfileSection
              id="member-activities"
              title="Hoạt động cộng đồng"
              icon="people"
            >
              <p className="community-copy">{person.activities}</p>
            </ProfileSection>
          )}
          <section id="member-activity" className="member-activity">
            <header className="member-activity-heading">
              <div>
                <h2>Hoạt động</h2>
                <p>Những chia sẻ từ {person.full_name}</p>
              </div>
              {own && (
                <Link href="/community?tab=mine">
                  Quản lý bài viết
                  <FeedIcon name="arrow" />
                </Link>
              )}
            </header>
            <h3>Bài viết</h3>
            {!posts.length && (
              <p className="community-panel member-activity-empty">
                Chưa có bài viết được công bố.
              </p>
            )}
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                member
                accountId={accountId}
              />
            ))}
            <h3>Đã đăng lại</h3>
            {!reposts.length && (
              <p className="community-panel member-activity-empty">
                Chưa có bài đăng lại.
              </p>
            )}
            {reposts.map((item) => (
              <article className="community-post" key={item.post_id}>
                <p className="community-muted">
                  Đăng lại · {eventDate(item.created_at)}
                </p>
                {item.post ? (
                  <PostCard post={item.post} member accountId={accountId} />
                ) : (
                  <p>Bài viết không còn khả dụng</p>
                )}
                {own && (
                  <CommunityAction
                    endpoint={`/api/community/posts/${item.post_id}/repost`}
                    method="DELETE"
                  >
                    Bỏ đăng lại
                  </CommunityAction>
                )}
              </article>
            ))}
          </section>
          <nav className="community-pagination" aria-label="Phân trang hồ sơ">
            {page > 1 && (
              <Link href={`?page=${page - 1}#member-activity`}>
                Trang trước
              </Link>
            )}
            <span>Trang {page}</span>
            {(posts.length === 20 || reposts.length === 20) && (
              <Link href={`?page=${page + 1}#member-activity`}>Trang sau</Link>
            )}
          </nav>
        </div>
        <aside
          className="member-profile-sidebar"
          aria-label="Kết nối và khám phá"
        >
          <RelatedMembers targetId={person.id} accountId={accountId} />
          <section className="community-panel member-profile-community">
            <FeedIcon name="cap" />
            <h2>Cùng một mái trường</h2>
            <p>
              Mỗi cựu sinh viên là một hành trình. Kết nối để trao đổi kinh
              nghiệm và tìm cơ hội đồng hành.
            </p>
            <Link href="/community?tab=people">
              Khám phá mạng lưới
              <FeedIcon name="arrow" />
            </Link>
          </section>
        </aside>
      </div>
    </section>
  );
}
