/** Tương tác bài viết dùng chung quyền truy cập và giao dịch với bảng tin. */
import type { Pool, PoolClient } from "pg";
import {
  careerText as text,
  careerTransaction as tx,
} from "./nghe-nghiep-dung-chung.ts";
import { postVisibility, uuid } from "./noi-dung-bo-sung-bai-viet.ts";
import {
  activeMemberSql,
  readablePost,
  requireActiveMember,
} from "./quyen-tuong-tac.ts";
import { ApiError } from "./su-kien.ts";

export const reactionKinds = [
  "like",
  "love",
  "care",
  "haha",
  "wow",
  "sad",
  "angry",
];
export const interactionFields = `p.comments_closed,p.original_post_id,
 (SELECT reaction FROM public.community_likes WHERE post_id=p.id AND account_id=$1) AS reaction,
 (SELECT COALESCE(jsonb_object_agg(reaction,n),'{}') FROM (SELECT reaction,count(*)::int n FROM public.community_likes WHERE post_id=p.id GROUP BY reaction) reactions) AS reactions,
 ((SELECT count(*) FROM public.community_reposts WHERE post_id=p.id) + (SELECT count(*) FROM public.alumni_community_posts WHERE original_post_id=p.id AND deleted_at IS NULL AND status='visible'))::int AS reposts`;

export async function originalPreview(
  db: Pool | PoolClient,
  post: Record<string, unknown>,
  viewer: string,
) {
  if (!post.original_post_id) return post;
  const { rows } = await db.query(
    `SELECT p.id,p.author_id,a.full_name AS author_name,v.body,v.media_ids,p.published_at,v.audience
    FROM public.alumni_community_posts p JOIN public.alumni_accounts a ON a.id=p.author_id
    JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.published_revision
    WHERE p.id=$1 AND ${postVisibility("$2")}`,
    [post.original_post_id, viewer],
  );
  return { ...post, original: rows[0] ?? null };
}

async function actorName(db: PoolClient, account: string) {
  return (
    (
      await db.query(
        "SELECT full_name FROM public.alumni_accounts WHERE id=$1",
        [account],
      )
    ).rows[0]?.full_name ?? "Một thành viên"
  );
}
export async function interactionNotify(
  db: PoolClient,
  actor: string,
  recipient: string,
  key: string,
  title: string,
  href: string,
) {
  if (actor === recipient) return;
  const postId = href.match(/posts\/([a-f0-9-]{36})/)?.[1];
  const groupKey = `interaction:${key.split(":")[0]}:${postId ?? key}`;
  const name = await actorName(db, actor);
  await db.query(
    `INSERT INTO public.career_notifications(account_id,event_key,title,body,href,actor_ids)
    VALUES($1,$2,$3 || ' ' || $4,'',$5,ARRAY[$6::uuid])
    ON CONFLICT(account_id,event_key) DO UPDATE SET
      actor_ids=ARRAY(SELECT DISTINCT unnest(career_notifications.actor_ids || EXCLUDED.actor_ids)),
      title=$3 || CASE WHEN cardinality(ARRAY(SELECT DISTINCT unnest(career_notifications.actor_ids || EXCLUDED.actor_ids)))>1 THEN ' và ' || (cardinality(ARRAY(SELECT DISTINCT unnest(career_notifications.actor_ids || EXCLUDED.actor_ids)))-1)::text || ' người khác' ELSE '' END || ' ' || $4,
      href=EXCLUDED.href,read_at=NULL,deleted_at=NULL,created_at=now()`,
    [recipient, groupKey, name, title, href, actor],
  );
}
async function commentMedia(
  db: PoolClient,
  account: string,
  input: Record<string, unknown>,
) {
  const ids = input.media_ids ?? [];
  if (
    !Array.isArray(ids) ||
    ids.length > 4 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => typeof id !== "string" || !uuid.test(id))
  )
    throw new ApiError(400, "invalid_comment_media");
  const result = await db.query(
    "SELECT id FROM public.community_media WHERE account_id=$1 AND id=ANY($2::uuid[]) AND mime IN ('image/jpeg','image/png','image/webp','image/gif') AND bytes<=10485760",
    [account, ids],
  );
  if (result.rowCount !== ids.length)
    throw new ApiError(400, "invalid_comment_media");
  return ids;
}
const available = `c.deleted_at IS NULL AND c.hidden_at IS NULL AND ${activeMemberSql("c.author_id")}`;
const commentFields = `c.id,c.post_id,c.parent_id,c.author_id,a.full_name AS author_name,c.created_at,c.edited_at,
 CASE WHEN c.hidden_at IS NOT NULL THEN 'Bình luận đã bị ẩn' WHEN ${available} THEN c.body ELSE 'Bình luận đã bị xóa' END AS body,
 CASE WHEN ${available} THEN c.media_ids ELSE '{}'::uuid[] END AS media_ids,
 NOT (${available}) AS unavailable,c.hidden_at IS NOT NULL AS hidden,
 (SELECT count(*)::int FROM public.community_comment_likes WHERE comment_id=c.id) AS likes,
 EXISTS(SELECT 1 FROM public.community_comment_likes WHERE comment_id=c.id AND account_id=$2) AS liked,
 (SELECT count(*)::int FROM public.community_comments WHERE parent_id=c.id) AS reply_count`;

export function postInteractionStore(pool: Pool) {
  return {
    async react(account: string, id: string, reaction: unknown) {
      if (reaction !== null && !reactionKinds.includes(String(reaction)))
        throw new ApiError(400, "invalid_reaction");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const post = await readablePost(db, id, account);
        if (reaction === null)
          await db.query(
            "DELETE FROM public.community_likes WHERE post_id=$1 AND account_id=$2",
            [id, account],
          );
        else {
          const result = await db.query(
            "INSERT INTO public.community_likes(post_id,account_id,reaction) VALUES($1,$2,$3) ON CONFLICT(post_id,account_id) DO UPDATE SET reaction=EXCLUDED.reaction WHERE community_likes.reaction<>EXCLUDED.reaction RETURNING reaction",
            [id, account, reaction],
          );
          if (result.rowCount)
            await interactionNotify(
              db,
              account,
              post.author_id,
              `reaction:${id}:${account}`,
              "đã bày tỏ cảm xúc về bài viết của bạn.",
              `/community/posts/${id}`,
            );
        }
        return { reaction };
      });
    },
    async reactors(account: string, id: string, params: URLSearchParams) {
      await readablePost(pool, id, account);
      const kind = params.get("reaction") || null;
      if (kind && !reactionKinds.includes(kind))
        throw new ApiError(400, "invalid_reaction");
      const page = Math.max(1, Number(params.get("page") ?? 1));
      if (!Number.isSafeInteger(page) || page > 10000)
        throw new ApiError(400, "invalid_page");
      return (
        await pool.query(
          `SELECT a.id,a.full_name,l.reaction FROM public.community_likes l JOIN public.alumni_accounts a ON a.id=l.account_id WHERE l.post_id=$1 AND ($2::text IS NULL OR l.reaction=$2) ORDER BY l.created_at DESC,a.id LIMIT 20 OFFSET $3`,
          [id, kind, (page - 1) * 20],
        )
      ).rows;
    },
    async commentSettings(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      if (typeof input.closed !== "boolean")
        throw new ApiError(400, "invalid_comment_settings");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        await readablePost(db, id, account);
        const result = await db.query(
          "UPDATE public.alumni_community_posts SET comments_closed=$3 WHERE id=$1 AND author_id=$2 RETURNING comments_closed",
          [id, account, input.closed],
        );
        if (!result.rowCount) throw new ApiError(403, "owner_required");
        return result.rows[0];
      });
    },
    async commentLike(account: string, id: string, enabled: boolean) {
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const c = (
          await db.query(
            `SELECT c.* FROM public.community_comments c WHERE c.id=$1 AND ${available} FOR SHARE`,
            [id],
          )
        ).rows[0];
        if (!c) throw new ApiError(404, "comment_not_found");
        await readablePost(db, c.post_id, account);
        if (enabled) {
          const result = await db.query(
            "INSERT INTO public.community_comment_likes(comment_id,account_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
            [id, account],
          );
          if (result.rowCount)
            await interactionNotify(
              db,
              account,
              c.author_id,
              `comment-like:${id}:${account}`,
              "đã thích bình luận của bạn.",
              `/community/posts/${c.post_id}?comment=${id}`,
            );
        } else
          await db.query(
            "DELETE FROM public.community_comment_likes WHERE comment_id=$1 AND account_id=$2",
            [id, account],
          );
        return { liked: enabled };
      });
    },
    async hideComment(
      account: string,
      id: string,
      hidden: boolean,
      admin = false,
    ) {
      return tx(pool, async (db) => {
        if (!admin) await requireActiveMember(db, account);
        const c = (
          await db.query(
            "SELECT post_id FROM public.community_comments WHERE id=$1",
            [id],
          )
        ).rows[0];
        if (!c) throw new ApiError(404, "comment_not_found");
        const p = (
          await db.query(
            "SELECT author_id FROM public.alumni_community_posts WHERE id=$1",
            [c.post_id],
          )
        ).rows[0];
        if (!admin && p.author_id !== account)
          throw new ApiError(403, "owner_required");
        await db.query(
          "UPDATE public.community_comments SET hidden_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1",
          [id, hidden],
        );
        return { hidden };
      });
    },
    async comments(account: string, id: string, params: URLSearchParams) {
      await readablePost(pool, id, account);
      const page = Number(params.get("page") ?? 1),
        parent = params.get("parent");
      const focus = params.get("focus");
      const sort = params.get("sort") ?? "newest";
      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > 10000 ||
        !["newest", "all", "relevant"].includes(sort) ||
        (parent && !uuid.test(parent)) ||
        (focus && !uuid.test(focus))
      )
        throw new ApiError(400, "invalid_page");
      const order =
        sort === "relevant"
          ? "likes DESC,c.created_at DESC,c.id DESC"
          : sort === "all"
            ? "c.created_at,c.id"
            : "c.created_at DESC,c.id DESC";
      if (parent)
        return (
          await pool.query(
            `SELECT ${commentFields} FROM public.community_comments c JOIN public.alumni_accounts a ON a.id=c.author_id WHERE c.post_id=$1 AND c.parent_id=$3 ORDER BY c.created_at,c.id LIMIT 10 OFFSET $4`,
            [id, account, parent, (page - 1) * 10],
          )
        ).rows;
      const focused = focus
        ? (
            await pool.query(
              "SELECT COALESCE(parent_id,id) AS root FROM public.community_comments WHERE id=$1 AND post_id=$2",
              [focus, id],
            )
          ).rows[0]?.root
        : null;
      const roots = (
        await pool.query(
          `SELECT ${commentFields} FROM public.community_comments c JOIN public.alumni_accounts a ON a.id=c.author_id WHERE c.post_id=$1 AND c.parent_id IS NULL AND ($4::uuid IS NULL OR c.id=$4) ORDER BY ${order} LIMIT 10 OFFSET $3`,
          [id, account, focused ? 0 : (page - 1) * 10, focused],
        )
      ).rows;
      const replies = (
        await pool.query(
          `SELECT picked.* FROM unnest($3::uuid[]) root_id CROSS JOIN LATERAL (SELECT ${commentFields} FROM public.community_comments c JOIN public.alumni_accounts a ON a.id=c.author_id WHERE c.post_id=$1 AND c.parent_id=root_id ORDER BY c.created_at,c.id LIMIT 3) picked`,
          [id, account, roots.map((c) => c.id)],
        )
      ).rows;
      if (
        focus &&
        !roots.some((c) => c.id === focus) &&
        !replies.some((c) => c.id === focus)
      ) {
        const extra = (
          await pool.query(
            `SELECT ${commentFields} FROM public.community_comments c JOIN public.alumni_accounts a ON a.id=c.author_id WHERE c.post_id=$1 AND c.id=$3`,
            [id, account, focus],
          )
        ).rows;
        replies.push(...extra);
      }
      return [...roots, ...replies];
    },
    async comment(
      account: string,
      postId: string,
      input: Record<string, unknown>,
    ) {
      const body = text(input.body ?? "", 2000, false),
        parent = input.parent_id ?? null;
      if (parent !== null && (typeof parent !== "string" || !uuid.test(parent)))
        throw new ApiError(400, "invalid_parent");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const post = await readablePost(db, postId, account);
        if (post.comments_closed) throw new ApiError(409, "comments_closed");
        const media = await commentMedia(db, account, input);
        if (!body && !media.length) throw new ApiError(400, "empty_comment");
        const mentions = input.mentioned_ids ?? [];
        if (
          !Array.isArray(mentions) ||
          mentions.length > 10 ||
          new Set(mentions).size !== mentions.length ||
          mentions.some((x) => typeof x !== "string" || !uuid.test(x))
        )
          throw new ApiError(400, "invalid_tags");
        for (const id of mentions) await requireActiveMember(db, id);
        let root: { author_id: string } | undefined;
        const replyRecipients = new Set<string>();
        if (parent) {
          root = (
            await db.query(
              `SELECT c.* FROM public.community_comments c WHERE c.id=$1 AND c.post_id=$2 AND c.parent_id IS NULL AND ${available} FOR SHARE`,
              [parent, postId],
            )
          ).rows[0];
          if (!root) throw new ApiError(400, "invalid_parent");
          replyRecipients.add(root.author_id);
          const target = input.reply_to_id ?? parent;
          if (typeof target !== "string" || !uuid.test(target))
            throw new ApiError(400, "invalid_parent");
          const addressed = (
            await db.query(
              `SELECT c.author_id FROM public.community_comments c WHERE c.id=$1 AND c.post_id=$2 AND (c.id=$3 OR c.parent_id=$3) AND ${available} FOR SHARE`,
              [target, postId, parent],
            )
          ).rows[0];
          if (!addressed) throw new ApiError(400, "invalid_parent");
          replyRecipients.add(addressed.author_id);
        }
        const row = (
          await db.query(
            "INSERT INTO public.community_comments(post_id,author_id,parent_id,body,media_ids,mentioned_ids) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",
            [postId, account, parent, body, media, mentions],
          )
        ).rows[0];
        const href = `/community/posts/${postId}?comment=${row.id}`;
        await interactionNotify(
          db,
          account,
          post.author_id,
          `comment:${row.id}`,
          "đã bình luận về bài viết của bạn.",
          href,
        );
        for (const recipient of replyRecipients)
          if (recipient !== post.author_id)
            await interactionNotify(
              db,
              account,
              recipient,
              `reply:${row.id}`,
              "đã trả lời bình luận của bạn.",
              href,
            );
        for (const id of mentions)
          if (id !== post.author_id && !replyRecipients.has(id))
            await interactionNotify(
              db,
              account,
              id,
              `mention:${row.id}:${id}`,
              "đã nhắc đến bạn trong một bình luận.",
              href,
            );
        return row;
      });
    },
    async editComment(
      account: string,
      id: string,
      input: Record<string, unknown> | null,
    ) {
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const c = (
          await db.query(
            "SELECT * FROM public.community_comments WHERE id=$1 AND author_id=$2 AND deleted_at IS NULL AND hidden_at IS NULL FOR UPDATE",
            [id, account],
          )
        ).rows[0];
        if (!c) throw new ApiError(404, "comment_not_found");
        await readablePost(db, c.post_id, account);
        if (input) {
          const body = text(input.body ?? "", 2000, false);
          if (!body && !c.media_ids.length)
            throw new ApiError(400, "empty_comment");
          await db.query(
            "UPDATE public.community_comments SET body=$2,edited_at=now() WHERE id=$1",
            [id, body],
          );
        } else
          await db.query(
            "UPDATE public.community_comments SET body='',deleted_at=now() WHERE id=$1",
            [id],
          );
        return { updated: true };
      });
    },
    async quote(account: string, id: string, input: Record<string, unknown>) {
      const body = text(input.body, 10000),
        audience = input.audience ?? "community",
        key = input.submission_key;
      if (
        !["community", "connections", "private"].includes(String(audience)) ||
        typeof key !== "string" ||
        !uuid.test(key)
      )
        throw new ApiError(400, "invalid_community_fields");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const original = await readablePost(db, id, account);
        if (original.author_id === account)
          throw new ApiError(400, "self_repost");
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          `${account}:${key}`,
        ]);
        const existing = (
          await db.query(
            "SELECT id,status FROM public.alumni_community_posts WHERE author_id=$1 AND submission_key=$2",
            [account, key],
          )
        ).rows[0];
        if (existing) return existing;
        // Xuất bản bản đăng lại và phiên bản nội dung trong cùng giao dịch.
        const row = (
          await db.query(
            "INSERT INTO public.alumni_community_posts(author_id,body,topic,original_post_id,submission_key) VALUES($1,$2,'intro',$3,$4) RETURNING id",
            [account, body, id, key],
          )
        ).rows[0];
        await db.query(
          "INSERT INTO public.community_post_versions(post_id,revision,body,topic,audience,status) VALUES($1,1,$2,'intro',$3,'approved')",
          [row.id, body, audience],
        );
        await db.query(
          "UPDATE public.alumni_community_posts SET status='visible',published_revision=1,published_at=now() WHERE id=$1",
          [row.id],
        );
        await interactionNotify(
          db,
          account,
          original.author_id,
          `quote:${row.id}`,
          "đã đăng lại bài viết của bạn kèm suy nghĩ.",
          `/community/posts/${id}`,
        );
        return { ...row, status: "visible" };
      });
    },
  };
}
