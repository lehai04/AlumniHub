import Link from "next/link";
import type { SocialPost } from "../../../lib/cong-dong";
import { readBackend } from "../../../lib/ket-noi-may-chu";
import { PostCard } from "../community/the-bai-viet";
import "../community/giao-dien-cong-dong.css";
import "./bai-viet-cong-dong.css";

export async function MyCommunityPosts({
  page,
  accountId,
}: {
  page: number;
  accountId: string;
}) {
  let posts: SocialPost[] | null = null;
  try {
    const response = await readBackend(
      `/api/community/posts?page=${page}`,
      true,
    );
    if (response.ok) posts = await response.json();
  } catch {
    // Lỗi bảng tin không ngăn người dùng xem và chỉnh sửa hồ sơ.
  }
  return (
    <section
      className="community-hub profile-community-posts"
      id="community-posts"
      aria-labelledby="profile-posts-title"
    >
      <header className="profile-posts-heading">
        <h3 id="profile-posts-title">Bài viết cộng đồng của tôi</h3>
        <Link href="/community?tab=mine">Quản lý bài viết →</Link>
      </header>
      {posts === null ? (
        <p role="status">Chưa tải được bài viết. Vui lòng thử lại sau.</p>
      ) : (
        <>
          {!posts.length && (
            <p>
              {page === 1
                ? "Bạn chưa đăng bài viết nào trên cộng đồng."
                : "Không còn bài viết ở trang này."}
            </p>
          )}
          {posts.map((post) => {
            const published =
              post.status === "visible" &&
              post.published_revision &&
              post.published_at &&
              Date.parse(post.published_at) <= Date.now();
            const status =
              post.review_status === "pending"
                ? "Chờ duyệt"
                : post.review_status === "rejected"
                  ? "Bản gửi bị từ chối"
                  : published
                    ? "Đã đăng"
                    : "Chưa công bố";
            return (
              <div className="profile-post-entry" key={post.id}>
                {(!published ||
                  post.review_status === "pending" ||
                  post.review_status === "rejected") && (
                  <div className="profile-post-review">
                    <span>{status}</span>
                    <Link href="/community?tab=mine">
                      Xem và quản lý bài viết →
                    </Link>
                  </div>
                )}
                <PostCard
                  post={post}
                  member
                  accountId={accountId}
                  interactive={
                    !!published && post.revision === post.published_revision
                  }
                />
              </div>
            );
          })}
          {(page > 1 || posts.length === 20) && (
            <nav
              className="profile-post-pagination"
              aria-label="Phân trang bài viết cá nhân"
            >
              {page > 1 && (
                <Link
                  href={`/career?tab=profile&postsPage=${page - 1}#community-posts`}
                >
                  Trang trước
                </Link>
              )}
              <span>Trang {page}</span>
              {posts.length === 20 && page < 10000 && (
                <Link
                  href={`/career?tab=profile&postsPage=${page + 1}#community-posts`}
                >
                  Trang sau
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
