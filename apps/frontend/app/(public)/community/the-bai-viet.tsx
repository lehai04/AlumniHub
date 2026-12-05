/**
 * VAI TRÒ: Trình bày một bài viết trong bảng tin cộng đồng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import type { SocialPost } from "../../../lib/cong-dong";
import { eventDate } from "../../../lib/ket-noi-may-chu";
import { backgroundColors } from "../../../lib/soan-bai";
import { MediaItem } from "./anh-video-bai-viet";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { CommentDialog } from "./hop-thoai-binh-luan";
import { MemberAvatar } from "./khung-bang-tin";
import { PostExtrasPreview } from "./noi-dung-bo-sung";
import { LinkPreview } from "./xem-truoc-lien-ket";
import "./soan-bai-cong-dong.css";
import {
  FocusComment,
  PostMenu,
  PostStats,
  ReactionAction,
  RepostAction,
  SharePostDialog,
} from "./tuong-tac-bai-viet";
export function PostMedia({
  ids,
  admin = false,
}: {
  ids: string[];
  admin?: boolean;
}) {
  // Media metadata is served separately to keep storage URLs short-lived and private.
  return (
    <div className="community-media" data-count={Math.min(ids.length, 5)}>
      {ids.map((id, index) => (
        <MediaItem key={id} id={id} index={index} admin={admin} />
      ))}
    </div>
  );
}

export function PostCard({
  post,
  member,
  accountId,
  detail = false,
  interactive = true,
}: {
  post: SocialPost;
  member: boolean;
  accountId?: string;
  detail?: boolean;
  interactive?: boolean;
}) {
  return (
    <article className="community-post community-feed-post">
      {post.reposted_by && (
        <p className="post-reposted-by">
          <FeedIcon name="repost" />
          {post.reposted_by} đã đăng lại
        </p>
      )}
      <header>
        <MemberAvatar name={post.author_name} />
        <div>
          {member ? (
            <Link
              className="community-author"
              href={`/community/profiles/${post.author_id}`}
            >
              {post.author_name}
            </Link>
          ) : (
            <strong>{post.author_name}</strong>
          )}
          {post.extras?.feeling && (
            <span className="community-author-status">
              {" "}
              · {post.extras.feeling}
            </span>
          )}
          <p className="community-muted">
            {eventDate(post.published_at || post.created_at)}
            {" · "}
            {post.audience === "private"
              ? "Chỉ mình tôi"
              : post.audience === "connections"
                ? "Người đã kết nối"
                : "Cộng đồng Alumni"}
            {post.extras?.location && ` · ${post.extras.location}`}
          </p>
        </div>
        {interactive && accountId === post.author_id && (
          <PostMenu post={post} />
        )}
      </header>
      <p
        className="community-copy"
        data-background={post.extras?.background ?? "white"}
        style={
          post.extras?.background && post.extras.background !== "white"
            ? backgroundColors[post.extras.background]
            : undefined
        }
      >
        {post.body}
      </p>
      {post.extras && (
        <PostExtrasPreview
          extras={post.extras}
          postId={interactive ? post.id : undefined}
        />
      )}
      {post.links?.map((link) => (
        <LinkPreview key={link} url={link} />
      ))}
      <PostMedia ids={post.media_ids ?? []} />
      {post.original_post_id &&
        (post.original ? (
          <div className="post-original-preview">
            <Link href={`/community/posts/${post.original.id}`}>
              <strong>{post.original.author_name}</strong>
              <p>{post.original.body}</p>
            </Link>
            <PostMedia ids={post.original.media_ids ?? []} />
          </div>
        ) : (
          <p className="post-original-unavailable">
            Bài viết gốc không khả dụng hoặc bạn không có quyền xem.
          </p>
        ))}
      {interactive && (
        <div className="post-engagement">
          <PostStats post={post} />
          <div className="community-post-actions">
            {member && <ReactionAction post={post} />}
            {detail ? (
              <FocusComment postId={post.id} />
            ) : (
              <CommentDialog
                postId={post.id}
                authorName={post.author_name}
                member={member}
                accountId={accountId}
                post={post}
              >
                <PostCard
                  post={post}
                  member={member}
                  accountId={accountId}
                  detail
                />
              </CommentDialog>
            )}
            {member && <RepostAction post={post} accountId={accountId} />}
            <SharePostDialog post={post} />
          </div>
        </div>
      )}
    </article>
  );
}
