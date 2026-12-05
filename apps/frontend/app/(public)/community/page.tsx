/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/community.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import "./giao-dien-cong-dong.css";
import "./giao-dien-thanh-vien.css";
import {
  type Collaboration,
  type CommunityPerson,
  communityStatus,
  type FeedItem,
  type RoleRequest,
  roleNames,
  type SocialPost,
  socialTabs,
} from "../../../lib/cong-dong";
import {
  eventDate,
  readBackend,
  readSession,
} from "../../../lib/ket-noi-may-chu";
import { sectionMetadata } from "../../../lib/toi-uu-tim-kiem";
import { SectionBanner } from "../banner-gioi-thieu";
import { CommunityBanner } from "./banner-cong-dong";
import { CollaborationForm, RoleForm } from "./bieu-mau-cong-dong";
import { PeopleDirectory } from "./danh-ba-thanh-vien";
import { CommunityNavigation } from "./dieu-huong-cong-dong";
import { FeedShell } from "./khung-bang-tin";
import { type ConnectionRow, ConnectionsDirectory } from "./mang-luoi-ket-noi";
import { PostEditor } from "./soan-bai-cong-dong";
import { CommunityAction } from "./thao-tac-tuong-tac";
import { PostCard } from "./the-bai-viet";

async function load<T>(resource: string): Promise<T> {
  const response = await readBackend(`/api/community/${resource}`, true);
  if (!response.ok) throw new Error("Community endpoint unavailable");
  return response.json();
}
export async function generateMetadata() {
  return sectionMetadata("community", true);
}
export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    filter?: string;
    page?: string;
    q?: string;
  }>;
}) {
  const [session, params] = await Promise.all([readSession(), searchParams]);
  if (params.tab === "notifications") redirect("/community?notifications=1");
  if (!session.account || session.account.id.startsWith("local:"))
    return (
      <section className="community-space community-hub community-board-page">
        <CommunityBanner member={false} />
        <p>Đăng nhập để xem bảng tin Cộng đồng.</p>
        <Link
          className="button button-primary"
          href={`/account?next=${encodeURIComponent(`/community?tab=${encodeURIComponent(params.tab ?? "posts")}&q=${encodeURIComponent((params.q ?? "").slice(0, 120))}`)}`}
        >
          Đăng nhập
        </Link>
      </section>
    );
  const member = session.account.role === "alumni",
    account = session.account.id;
  const tab = socialTabs.find(([id]) => id === params.tab)?.[0] ?? "posts";
  const page = Math.max(1, Number(params.page) || 1);
  const filter = ["all", "connections", "following"].includes(
    params.filter ?? "",
  )
    ? (params.filter ?? "all")
    : "all";
  const next = (n: number) =>
    `/community?tab=${tab}&filter=${filter}&page=${n}&q=${encodeURIComponent(params.q ?? "")}`;
  return (
    <section
      className={`community-space community-hub${["posts", "people", "connections"].includes(tab) ? " community-board-page" : ""}`}
    >
      {tab === "people" ? (
        <SectionBanner
          eyebrow="Văn Lang Alumni · Mạng lưới"
          title="Kết nối những hành trình"
          description="Tìm bạn học, gặp đồng nghiệp và mở rộng mạng lưới Alumni."
          image="/images/cong-dong/banner-tim-cuu-sinh-vien.jpg"
          alt="Khuôn viên Trường Đại học Văn Lang"
          actions={
            <Link className="button" href="/community?tab=connections">
              Lời mời và kết nối →
            </Link>
          }
        />
      ) : (
        <CommunityBanner member={member} />
      )}
      <CommunityNavigation tab={tab} member={member} />
      {!member && (
        <p className="community-notice">
          Bạn được xem bảng tin. Hoàn tất xác minh và cấp thẻ Alumni để đăng
          bài, tương tác và kết nối.
        </p>
      )}
      {!member && tab !== "posts" ? (
        <p>
          Chức năng này dành cho cựu sinh viên đã xác minh và được cấp thẻ
          Alumni.
        </p>
      ) : (
        <>
          {tab === "posts" && (
            <FeedShell account={account} member={member}>
              <nav className="community-filters" aria-label="Nguồn bài viết">
                <span className="community-filter-label">Bảng tin của bạn</span>
                {(
                  [
                    ["all", "Tất cả"],
                    ["connections", "Đã kết nối"],
                    ["following", "Đang theo dõi"],
                  ] as const
                ).map(([id, label]) => (
                  <Link
                    key={id}
                    href={`/community?filter=${id}`}
                    aria-current={filter === id ? "page" : undefined}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
              <Feed
                account={account}
                member={member}
                filter={filter}
                page={page}
              />
            </FeedShell>
          )}
          {tab === "mine" && (
            <>
              <h2>Bài viết của tôi</h2>
              <PostEditor />
              <MyPosts page={page} />
            </>
          )}
          {tab === "people" && (
            <FeedShell account={account} member={member} view="network">
              <People q={params.q ?? ""} page={page} accountId={account} />
            </FeedShell>
          )}
          {tab === "connections" && (
            <FeedShell account={account} member={member} view="network">
              <Connections account={account} page={page} />
            </FeedShell>
          )}
          {tab === "roles" && <Roles />}
          {tab === "collaborations" && <Collaborations />}
          {tab !== "posts" &&
            tab !== "people" &&
            tab !== "connections" &&
            tab !== "roles" &&
            tab !== "collaborations" && (
              <nav className="community-pagination" aria-label="Phân trang">
                {page > 1 && <Link href={next(page - 1)}>Trang trước</Link>}
                <span>Trang {page}</span>
                <Link href={next(page + 1)}>Trang sau</Link>
              </nav>
            )}
        </>
      )}
    </section>
  );
}
async function Feed({
  account,
  member,
  filter,
  page,
}: {
  account: string;
  member: boolean;
  filter: string;
  page: number;
}) {
  const data = await load<{ items: FeedItem[]; hasMore: boolean }>(
    `board?filter=${filter}&page=${page}`,
  );
  return (
    <div className="community-feed">
      {!data.items.length && (
        <div className="community-empty">
          <h2>Những câu chuyện bắt đầu từ bạn</h2>
          <p>
            Chưa có bài viết trong nguồn tin này. Hãy chia sẻ một trải nghiệm
            hoặc tìm thêm cựu sinh viên để kết nối.
          </p>
          {member && (
            <Link href="/community?tab=people">
              Khám phá mạng lưới Alumni →
            </Link>
          )}
        </div>
      )}
      {data.items.map((item) => (
        <PostCard
          key={`${item.id}:${item.content.reposted_by_id ?? "original"}`}
          post={item.content}
          member={member}
          accountId={account}
        />
      ))}
      <nav className="community-pagination" aria-label="Phân trang bảng tin">
        {page > 1 && (
          <Link href={`/community?filter=${filter}&page=${page - 1}`}>
            Trang trước
          </Link>
        )}
        <span>Trang {page}</span>
        {data.hasMore && (
          <Link href={`/community?filter=${filter}&page=${page + 1}`}>
            Trang sau
          </Link>
        )}
      </nav>
    </div>
  );
}
async function MyPosts({ page }: { page: number }) {
  const posts = await load<SocialPost[]>(`posts?page=${page}`);
  return (
    <div className="community-feed">
      {!posts.length && <p>Chưa có bài viết.</p>}
      {posts.map((post) => (
        <article className="community-post" key={post.id}>
          <p>
            {post.review_status === "pending"
              ? "Chờ duyệt"
              : post.review_status === "rejected"
                ? "Bản gửi bị từ chối"
                : "Đã duyệt"}
            {post.published_revision
              ? post.published_at && Date.parse(post.published_at) > Date.now()
                ? " · Bản đã duyệt đang chờ giờ đăng"
                : " · Có bản đã công bố"
              : ""}
          </p>
          {post.scheduled_at && (
            <p className="community-muted">
              Lịch dự kiến: {eventDate(post.scheduled_at)}
            </p>
          )}
          {post.review_note && <p>Lý do: {post.review_note}</p>}
          <p className="community-copy">{post.body}</p>
          <details>
            <summary>Chỉnh sửa và gửi duyệt lại</summary>
            <PostEditor post={post} />
          </details>
          <CommunityAction
            endpoint={`/api/community/posts/${post.id}`}
            method="DELETE"
            confirm="Xóa bài viết này?"
          >
            Xóa bài
          </CommunityAction>
        </article>
      ))}
    </div>
  );
}
async function People({
  q,
  page,
  accountId,
}: {
  q: string;
  page: number;
  accountId: string;
}) {
  const people = await load<CommunityPerson[]>(
    `people?q=${encodeURIComponent(q)}&page=${page}`,
  );
  return (
    <PeopleDirectory people={people} q={q} page={page} accountId={accountId} />
  );
}
async function Connections({
  account,
  page,
}: {
  account: string;
  page: number;
}) {
  const rows = await load<ConnectionRow[]>(`connections?page=${page}`);
  return <ConnectionsDirectory rows={rows} account={account} page={page} />;
}

async function Roles() {
  const requests = await load<RoleRequest[]>("roles");
  return (
    <>
      <h2>Đề nghị Gắn kết</h2>
      <RoleForm requestedRole="engagement" />
      <h2>Đề cử Đại sứ</h2>
      <RoleForm requestedRole="ambassador" />
      <h2>Đề nghị của tôi</h2>
      <div className="event-list">
        {requests.length === 0 && <p>Bạn chưa gửi đề nghị hoặc đề cử.</p>}
        {requests.map((request) => (
          <article key={request.id} className="info-card">
            <h3>
              {roleNames[request.role]} · {request.target_name}
            </h3>
            <p>
              {request.ended_at
                ? "Đã kết thúc vai trò"
                : request.status === "pending"
                  ? "Chờ xét duyệt"
                  : communityStatus[request.status]}
            </p>
            <p className="community-copy">{request.reason}</p>
            {request.confirmed_at && request.status === "pending" && (
              <p>Đã xác nhận đóng góp, đang chờ quyết định hạng thẻ.</p>
            )}
            {request.review_due_at && !request.ended_at && (
              <p>
                Hạn rà soát hạng: {eventDate(request.review_due_at)}. Hạng tiếp
                tục có hiệu lực đến khi có quyết định mới.
              </p>
            )}
            {request.decision_note && <p>Kết quả: {request.decision_note}</p>}
            {request.end_note && <p>Ghi chú kết thúc: {request.end_note}</p>}
          </article>
        ))}
      </div>
    </>
  );
}

async function Collaborations() {
  const items = await load<Collaboration[]>("collaborations");
  return (
    <>
      <h2>Gửi đề xuất hợp tác</h2>
      <p>
        Admin Alumni tiếp nhận và ghi nhận khoa hoặc trường được chuyển xử lý.
      </p>
      <CollaborationForm />
      <h2>Đề xuất của tôi</h2>
      <div className="event-list">
        {items.length === 0 && <p>Bạn chưa gửi đề xuất.</p>}
        {items.map((item) => (
          <article key={item.id} className="info-card">
            <h3>
              {item.status === "pending"
                ? "Chờ tiếp nhận"
                : communityStatus[item.status]}
            </h3>
            <p className="community-copy">{item.need}</p>
            {item.requested_unit && (
              <p>Đơn vị mong muốn: {item.requested_unit}</p>
            )}
            {item.assigned_unit && (
              <p>Đơn vị tiếp nhận: {item.assigned_unit}</p>
            )}
            {item.handling_note && <p>Ghi chú: {item.handling_note}</p>}
          </article>
        ))}
      </div>
    </>
  );
}
