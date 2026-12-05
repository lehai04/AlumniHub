/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/community/posts/[id].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import type { SocialComment, SocialPost } from "../../../../../lib/cong-dong";
import { readBackend, readSession } from "../../../../../lib/ket-noi-may-chu";
import { CommentThread } from "../../luong-binh-luan";
import { PostCard } from "../../the-bai-viet";
import "../../binh-luan.css";

export const metadata = {
  title: "Bài viết Cộng đồng",
  robots: { index: false, follow: false },
};
export default async function CommunityPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; comment?: string }>;
}) {
  const [{ id }, session, query] = await Promise.all([
    params,
    readSession(),
    searchParams,
  ]);
  if (!session.account)
    return (
      <section className="page-section">
        <h1>Bài viết Cộng đồng</h1>
        <p>Đăng nhập để xem bài viết.</p>
        <Link
          href={`/account?next=${encodeURIComponent(`/community/posts/${id}${query.comment ? `?comment=${encodeURIComponent(query.comment)}` : ""}`)}`}
        >
          Đăng nhập
        </Link>
      </section>
    );
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  const page = Math.max(1, Number(query.page) || 1);
  const [response, commentsResponse] = await Promise.all([
    readBackend(`/api/community/posts/${id}`, true),
    readBackend(`/api/community/posts/${id}/comments?page=${page}`, true),
  ]);
  if (response.status === 404 || response.status === 403)
    return (
      <section className="page-section">
        <h1>Bài viết không khả dụng</h1>
        <p>Bài viết đã được gỡ hoặc bạn không có quyền truy cập.</p>
        <Link href="/community">Quay lại bảng tin</Link>
      </section>
    );
  if (!response.ok || !commentsResponse.ok) throw new Error("Post unavailable");
  const post: SocialPost = await response.json(),
    comments: SocialComment[] = await commentsResponse.json();
  const member = session.account.role === "alumni",
    account = session.account.id;
  return (
    <section className="community-space community-comment-page">
      <Link className="comment-back-link" href="/community">
        ← Bảng tin Cộng đồng
      </Link>
      <div className="community-comment-surface">
        <header className="community-comment-dialog-heading">
          <h1>Bài viết của {post.author_name}</h1>
        </header>
        <CommentThread
          postId={id}
          member={member}
          accountId={account}
          initialComments={comments}
          initialPage={page}
          post={post}
        >
          <PostCard post={post} member={member} accountId={account} detail />
        </CommentThread>
      </div>
    </section>
  );
}
