/**
 * VAI TRÒ: Bố cục bảng tin và nội dung hai bên.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { readBackend } from "../../../lib/ket-noi-may-chu";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { PostComposer } from "./hop-thoai-dang-bai";
import { CommunityAction } from "./thao-tac-tuong-tac";

type Person = {
  id: string;
  full_name: string;
  faculty: string;
  cohort: string;
  followed?: boolean;
  connection?: { status: string } | null;
};

async function optionalData<T>(path: string): Promise<T | null> {
  try {
    const response = await readBackend(`/api/community/${path}`, true);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export function MemberAvatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join("");
  return (
    <span className="community-avatar" aria-hidden="true">
      {initials}
    </span>
  );
}

export async function FeedShell({
  account,
  member,
  children,
  view = "feed",
}: {
  account: string;
  member: boolean;
  children: ReactNode;
  view?: "feed" | "network";
}) {
  const [profile, people] = member
    ? await Promise.all([
        optionalData<{ person: Person }>(`profiles/${account}`),
        view === "feed"
          ? optionalData<Person[]>("people?page=1")
          : Promise.resolve(null),
      ])
    : [null, null];
  const person = profile?.person;
  const suggestions =
    people?.filter((item) => !item.followed && !item.connection).slice(0, 3) ??
    [];
  return (
    <div
      className={`community-board${view === "network" ? " community-network-board" : ""}`}
    >
      <aside className="community-left" aria-label="Hồ sơ và mạng lưới">
        <section className="community-panel community-profile-card">
          <div className="community-profile-cover" />
          <div className="community-profile-content">
            <MemberAvatar name={person?.full_name ?? "Alumni"} />
            <h2>{person?.full_name ?? "Cộng đồng Văn Lang"}</h2>
            <p>
              {[person?.faculty, person?.cohort].filter(Boolean).join(" · ") ||
                "Cùng kết nối, cùng phát triển."}
            </p>
            {member && (
              <Link
                className="community-profile-link"
                href="/career?tab=profile"
              >
                Hồ sơ nghề nghiệp <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </section>
        <section className="community-panel community-side-note">
          <h2>Một kết nối, nhiều cơ hội</h2>
          <p>
            Gặp lại bạn học, tìm người đồng hành và chia sẻ hành trình sau giảng
            đường.
          </p>
          <Link href={member ? "/community?tab=people" : "/alumni-card"}>
            {member ? "Khám phá mạng lưới" : "Khám phá thẻ Alumni"}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        </section>
      </aside>
      <div className="community-board-main">
        {view === "feed" && (
          <>
            <header className="community-feed-heading">
              <h1>Cộng đồng Alumni VLU</h1>
              <p>
                Chia sẻ, kết nối và cùng phát triển trong mạng lưới cựu sinh
                viên Văn Lang.
              </p>
            </header>
            {member && (
              <PostComposer
                accountId={account}
                authorName={person?.full_name ?? "Thành viên Alumni"}
              />
            )}
          </>
        )}
        {children}
      </div>
      {view === "feed" && (
        <aside className="community-right" aria-label="Khám phá cộng đồng">
          {member && (
            <section className="community-panel community-suggestions">
              <div className="community-panel-heading">
                <h2>
                  <FeedIcon name="people" /> Gợi ý kết nối
                </h2>
                <Link href="/community?tab=people">Xem tất cả →</Link>
              </div>
              {suggestions.map((item) => (
                <div className="community-suggestion" key={item.id}>
                  <MemberAvatar name={item.full_name} />
                  <div>
                    <Link
                      className="community-author"
                      href={`/community/profiles/${item.id}`}
                    >
                      {item.full_name}
                    </Link>
                    <p className="community-muted">
                      {[item.faculty, item.cohort].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <CommunityAction
                    endpoint="/api/community/connections"
                    body={{ target_id: item.id }}
                  >
                    + Kết nối
                  </CommunityAction>
                </div>
              ))}
              {!suggestions.length && (
                <p className="community-muted">
                  Tìm bạn học và những người cùng lĩnh vực trong mạng lưới
                  Alumni.
                </p>
              )}
            </section>
          )}
          <section className="community-panel community-discover">
            <div className="community-discover-intro">
              <FeedIcon name="compass" />
              <div>
                <h2>Khám phá cùng Alumni</h2>
                <p>
                  Khám phá thêm hoạt động, cơ hội và câu chuyện từ cộng đồng cựu
                  sinh viên.
                </p>
              </div>
            </div>
            <Link href="/events">
              <i className="community-discover-icon">
                <FeedIcon name="calendar" />
              </i>
              <strong>Hẹn gặp tại sự kiện</strong>
              <span>Giao lưu, hội thảo và hoạt động cộng đồng</span>
              <span aria-hidden="true">›</span>
            </Link>
            <Link href="/career">
              <i className="community-discover-icon">
                <FeedIcon name="briefcase" />
              </i>
              <strong>Bước tiếp trong sự nghiệp</strong>
              <span>Việc làm và cơ hội từ mạng lưới Alumni</span>
              <span aria-hidden="true">›</span>
            </Link>
            <Link href="/news">
              <i className="community-discover-icon">
                <FeedIcon name="book" />
              </i>
              <strong>Câu chuyện Văn Lang</strong>
              <span>Tin tức từ Nhà trường và cựu sinh viên</span>
              <span aria-hidden="true">›</span>
            </Link>
          </section>
        </aside>
      )}
    </div>
  );
}
