/**
 * VAI TRÒ: Nghiệp vụ bài viết, kết nối và tương tác thành viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";

type Db = Pool | PoolClient;

import {
  careerAudit,
  liveJobSql,
  careerText as text,
  careerTransaction as tx,
} from "./nghe-nghiep-dung-chung.ts";

import {
  composerInput,
  postVisibility,
  uuid,
} from "./noi-dung-bo-sung-bai-viet.ts";
import {
  activeMemberSql,
  communityNotify,
  readablePost,
  requireActiveMember,
} from "./quyen-tuong-tac.ts";
import { ApiError } from "./su-kien.ts";
import {
  interactionFields,
  interactionNotify,
  originalPreview,
  postInteractionStore,
} from "./tuong-tac-bai-viet.ts";

export {
  activeMemberSql,
  communityNotify,
  readablePost,
  requireActiveMember,
} from "./quyen-tuong-tac.ts";
export function communityPage(params: URLSearchParams) {
  const page = Number(params.get("page") ?? 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
    throw new ApiError(400, "invalid_page");
  return { page, limit: 20, offset: (page - 1) * 20 };
}
export function postInput(input: Record<string, unknown>) {
  const extra = composerInput(input);
  const body = text(input.body, 10000, false);
  const topic = input.topic ?? "intro";
  const links = input.links ?? [];
  const media = input.media_ids ?? [];
  if (
    !Array.isArray(links) ||
    links.length > 10 ||
    !Array.isArray(media) ||
    media.length > 11 ||
    new Set(media).size !== media.length ||
    media.some(
      (id) =>
        typeof id !== "string" ||
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id),
    ) ||
    !["intro", "career"].includes(String(topic))
  )
    throw new ApiError(400, "invalid_community_fields");
  const urls = links.map((link) => {
    try {
      const url = new URL(text(link, 2000));
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      )
        throw new Error();
      return url.href;
    } catch {
      throw new ApiError(400, "invalid_link");
    }
  });
  if (
    !body &&
    !media.length &&
    !urls.length &&
    !extra.extras.poll &&
    !extra.extras.event &&
    !extra.extras.job &&
    !extra.extras.milestone
  )
    throw new ApiError(400, "empty_post");
  return { body, topic, links: urls, media_ids: media as string[], ...extra };
}
const visible = postVisibility("$1");
const selectPost = `${interactionFields},p.id,p.author_id,a.full_name AS author_name,v.body,v.topic,v.links,v.media_ids,v.audience,v.scheduled_at,v.extras,
 p.published_at,p.created_at,p.status,p.revision,p.published_revision,p.decision_note,
 (SELECT count(*)::int FROM public.community_likes l WHERE l.post_id=p.id) AS likes,
 (SELECT count(*)::int FROM public.community_comments c WHERE c.post_id=p.id AND c.deleted_at IS NULL AND c.hidden_at IS NULL AND ${activeMemberSql("c.author_id")}) AS comments,
 EXISTS(SELECT 1 FROM public.community_likes l WHERE l.post_id=p.id AND l.account_id=$1) AS liked,
 EXISTS(SELECT 1 FROM public.community_reposts r WHERE r.post_id=p.id AND r.account_id=$1) AS reposted`;
const postFrom = `FROM public.alumni_community_posts p JOIN public.alumni_accounts a ON a.id=p.author_id
 JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.published_revision`;

async function mediaCheck(db: Db, account: string, ids: string[]) {
  const { rows } = await db.query(
    "SELECT id,mime FROM public.community_media WHERE account_id=$1 AND id=ANY($2::uuid[])",
    [account, ids],
  );
  if (
    rows.length !== ids.length ||
    rows.filter((row) => row.mime.startsWith("image/")).length > 10 ||
    rows.filter((row) => row.mime.startsWith("video/")).length > 1
  )
    throw new ApiError(400, "invalid_post_media");
}

async function validateReferences(
  db: Db,
  account: string,
  extras: Record<string, unknown>,
) {
  const tags = extras.tags as string[];
  const people = await db.query(
    `SELECT a.id,a.full_name FROM public.alumni_accounts a WHERE a.id=ANY($1::uuid[]) AND ${activeMemberSql("a.id")}`,
    [tags],
  );
  if (people.rowCount !== tags.length || tags.includes(account))
    throw new ApiError(400, "invalid_tags");
  extras.tagged_people = people.rows;
  if (extras.event) {
    const result = await db.query(
      "SELECT slug,title,starts_at,location FROM public.events WHERE slug=$1 AND published_at IS NOT NULL",
      [extras.event],
    );
    if (!result.rows[0]) throw new ApiError(400, "event_unavailable");
    extras.event_preview = result.rows[0];
  }
  if (extras.job) {
    const result = await db.query(
      `SELECT j.id,j.title,j.company,j.location FROM public.career_jobs j WHERE j.id=$1 AND ${liveJobSql}`,
      [extras.job],
    );
    if (!result.rows[0]) throw new ApiError(400, "job_unavailable");
    extras.job_preview = result.rows[0];
  }
}

export function communitySocialStore(pool: Pool) {
  return {
    async draft(account: string, input?: Record<string, unknown> | null) {
      await requireActiveMember(pool, account);
      if (input === null) {
        await pool.query(
          "DELETE FROM public.community_post_drafts WHERE account_id=$1",
          [account],
        );
        return { deleted: true };
      }
      if (input) {
        if (Buffer.byteLength(JSON.stringify(input)) > 64000)
          throw new ApiError(400, "invalid_draft");
        const ids = input.media_ids ?? [];
        if (
          !Array.isArray(ids) ||
          ids.length > 11 ||
          ids.some((id) => typeof id !== "string" || !uuid.test(id))
        )
          throw new ApiError(400, "invalid_post_media");
        await mediaCheck(pool, account, ids);
        const normalized = composerInput(input, true);
        const body = text(input.body ?? "", 10000, false);
        const links = input.links ?? [];
        if (!Array.isArray(links) || links.length > 10)
          throw new ApiError(400, "invalid_link");
        for (const link of links) {
          try {
            const url = new URL(text(link, 2000));
            if (
              !["http:", "https:"].includes(url.protocol) ||
              url.username ||
              url.password
            )
              throw new Error();
          } catch {
            throw new ApiError(400, "invalid_link");
          }
        }
        const key = input.submission_key;
        if (typeof key !== "string" || !uuid.test(key))
          throw new ApiError(400, "invalid_submission_key");
        // Rebuild display metadata from trusted records; drafts never persist arbitrary preview HTML/URLs.
        await validateReferences(pool, account, normalized.extras);
        await pool.query(
          "INSERT INTO public.community_post_drafts(account_id,content) VALUES($1,$2) ON CONFLICT(account_id) DO UPDATE SET content=EXCLUDED.content,updated_at=now()",
          [
            account,
            JSON.stringify({
              body,
              links,
              media_ids: ids,
              ...normalized,
              submission_key: key,
            }),
          ],
        );
      }
      return (
        (
          await pool.query(
            "SELECT content,updated_at FROM public.community_post_drafts WHERE account_id=$1",
            [account],
          )
        ).rows[0] ?? { content: null }
      );
    },
    async attachments(account: string, params: URLSearchParams) {
      await requireActiveMember(pool, account);
      const q = text(params.get("q") ?? "", 120, false);
      if (params.get("kind") === "events")
        return (
          await pool.query(
            "SELECT slug AS id,title,location,starts_at, published ? 'hero' AS uploaded_cover FROM public.events WHERE published_at IS NOT NULL AND strpos(lower(title),lower($1))>0 ORDER BY starts_at DESC LIMIT 30",
            [q],
          )
        ).rows;
      if (params.get("kind") === "jobs")
        return (
          await pool.query(
            `SELECT j.id,j.title,j.company,j.location,c.logo FROM public.career_jobs j LEFT JOIN public.career_companies c ON c.id=j.company_id AND c.status='verified' WHERE ${liveJobSql} AND strpos(lower(j.title||' '||j.company),lower($1))>0 ORDER BY j.published_at DESC LIMIT 30`,
            [q],
          )
        ).rows;
      throw new ApiError(400, "invalid_attachment_kind");
    },
    async poll(account: string, id: string, input?: Record<string, unknown>) {
      return tx(pool, async (db) => {
        if (input) await requireActiveMember(db, account);
        const post = await readablePost(db, id, account);
        const version = (
          await db.query(
            "SELECT extras FROM public.community_post_versions WHERE post_id=$1 AND revision=$2",
            [id, post.published_revision],
          )
        ).rows[0];
        const poll = version.extras.poll;
        if (!poll) throw new ApiError(404, "poll_not_found");
        const ends =
          new Date(post.published_at).getTime() + poll.days * 86400000;
        if (input) {
          const choices = input.choices;
          if (Date.now() >= ends) throw new ApiError(409, "poll_closed");
          if (
            !Array.isArray(choices) ||
            !choices.length ||
            choices.length > poll.options.length ||
            (!poll.multiple && choices.length !== 1) ||
            new Set(choices).size !== choices.length ||
            choices.some(
              (n) => !Number.isInteger(n) || n < 0 || n >= poll.options.length,
            )
          )
            throw new ApiError(400, "invalid_vote");
          // One ballot per member and published revision. Retries never add a second ballot.
          const vote = await db.query(
            "INSERT INTO public.community_poll_votes(post_id,revision,account_id,choices) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING account_id",
            [id, post.published_revision, account, choices],
          );
          if (!vote.rowCount) throw new ApiError(409, "already_voted");
        }
        const votes = (
          await db.query(
            "SELECT choices,account_id=$3 AS mine FROM public.community_poll_votes WHERE post_id=$1 AND revision=$2",
            [id, post.published_revision, account],
          )
        ).rows;
        return {
          counts: poll.options.map(
            (_: string, index: number) =>
              votes.filter((v) => v.choices.includes(index)).length,
          ),
          total: votes.length,
          mine: votes.find((v) => v.mine)?.choices ?? [],
          ends_at: new Date(ends).toISOString(),
        };
      });
    },
    async member(account: string) {
      return Boolean(
        (
          await pool.query(
            "SELECT 1 FROM public.alumni_cards WHERE account_id=$1 AND revoked_at IS NULL",
            [account],
          )
        ).rowCount,
      );
    },
    async feed(account: string, params: URLSearchParams) {
      const { page, limit, offset } = communityPage(params);
      const tab = params.get("filter") ?? "all";
      if (!["all", "connections", "following"].includes(tab))
        throw new ApiError(400, "invalid_filter");
      const relation = (author: string) =>
        tab === "all"
          ? "true"
          : tab === "following"
            ? `EXISTS(SELECT 1 FROM public.community_follows f WHERE f.account_id=$1 AND f.target_id=${author})`
            : `EXISTS(SELECT 1 FROM public.community_connections n WHERE n.status='accepted' AND ((n.requester_id=$1 AND n.recipient_id=${author}) OR (n.recipient_id=$1 AND n.requester_id=${author})))`;
      const { rows } = await pool.query(
        `SELECT * FROM (
        SELECT p.id,p.published_at,'post' AS kind,to_jsonb(q) AS content FROM (SELECT ${selectPost} ${postFrom} WHERE ${visible} AND ${relation("p.author_id")}) q
          JOIN public.alumni_community_posts p ON p.id=q.id
        UNION ALL
        SELECT r.post_id,r.created_at,'post' AS kind,to_jsonb(q) || jsonb_build_object('reposted_by',ra.full_name,'reposted_by_id',r.account_id) AS content
        FROM public.community_reposts r JOIN public.alumni_accounts ra ON ra.id=r.account_id
        JOIN LATERAL (SELECT ${selectPost} ${postFrom} WHERE p.id=r.post_id AND ${visible}) q ON true
        WHERE ${activeMemberSql("r.account_id")} AND ${relation("r.account_id")}
      ) items ORDER BY published_at DESC,id DESC LIMIT $2 OFFSET $3`,
        [account, limit + 1, offset],
      );
      return {
        items: await Promise.all(
          rows.slice(0, limit).map(async (row) => ({
            ...row,
            content: await originalPreview(pool, row.content, account),
          })),
        ),
        page,
        hasMore: rows.length > limit,
      };
    },
    async post(account: string, id: string) {
      const {
        rows: [post],
      } = await pool.query(
        `SELECT ${selectPost} ${postFrom} WHERE p.id=$2 AND ${visible}`,
        [account, id],
      );
      if (!post) throw new ApiError(404, "post_not_found");
      return originalPreview(pool, post, account);
    },
    async myPosts(account: string, params: URLSearchParams) {
      const { limit, offset } = communityPage(params);
      const { rows } = await pool.query(
        `SELECT p.*,${selectPost},v.status AS review_status,v.note AS review_note
        FROM public.alumni_community_posts p JOIN public.alumni_accounts a ON a.id=p.author_id
        JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.revision
        WHERE p.author_id=$1 AND p.deleted_at IS NULL ORDER BY p.created_at DESC,p.id LIMIT $2 OFFSET $3`,
        [account, limit, offset],
      );
      return Promise.all(
        rows.map((post) => originalPreview(pool, post, account)),
      );
    },
    async savePost(
      account: string,
      id: string | null,
      input: Record<string, unknown>,
    ) {
      const data = postInput(input);
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const key = input.submission_key;
        if (key !== undefined && (typeof key !== "string" || !uuid.test(key)))
          throw new ApiError(400, "invalid_submission_key");
        if (!id && key) {
          await db.query(
            "SELECT pg_advisory_xact_lock(hashtextextended($1,0))",
            [account + ":" + key],
          );
          const existing = await db.query(
            "SELECT id,revision,status FROM public.alumni_community_posts WHERE author_id=$1 AND submission_key=$2",
            [account, key],
          );
          if (existing.rows[0]) return existing.rows[0];
        }
        await mediaCheck(db, account, data.media_ids);
        await validateReferences(db, account, data.extras);
        let revision = 1;
        let postId = id;
        if (id) {
          const {
            rows: [current],
          } = await db.query(
            "SELECT * FROM public.alumni_community_posts WHERE id=$1 AND author_id=$2 AND deleted_at IS NULL FOR UPDATE",
            [id, account],
          );
          if (!current) throw new ApiError(404, "post_not_found");
          revision = current.revision + 1;
          await db.query(
            "UPDATE public.alumni_community_posts SET revision=$2,decision_note='' WHERE id=$1",
            [id, revision],
          );
        } else {
          postId = (
            await db.query(
              "INSERT INTO public.alumni_community_posts(author_id,body,topic,submission_key) VALUES($1,$2,$3,$4) RETURNING id",
              [account, data.body, data.topic, key ?? null],
            )
          ).rows[0].id;
        }
        await db.query(
          "INSERT INTO public.community_post_versions(post_id,revision,body,topic,links,media_ids,audience,scheduled_at,extras) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
          [
            postId,
            revision,
            data.body,
            data.topic,
            JSON.stringify(data.links),
            data.media_ids,
            data.audience,
            data.scheduled_at,
            JSON.stringify(data.extras),
          ],
        );
        await careerAudit(
          db,
          account,
          "submit_post",
          "post",
          postId as string,
          { revision },
        );
        return { id: postId, revision, status: "pending" };
      });
    },
    async deletePost(account: string, id: string) {
      const { rowCount } = await pool.query(
        "UPDATE public.alumni_community_posts SET deleted_at=now() WHERE id=$1 AND author_id=$2 AND deleted_at IS NULL",
        [id, account],
      );
      if (!rowCount) throw new ApiError(404, "post_not_found");
      return { deleted: true };
    },
    async reviewPosts(params: URLSearchParams) {
      const { limit, offset } = communityPage(params);
      return (
        await pool.query(
          `SELECT p.id,p.author_id,a.full_name AS author_name,p.status,p.revision,p.published_revision,p.published_at,
        v.body,v.topic,v.links,v.media_ids,v.audience,v.scheduled_at,v.extras,v.status AS review_status,v.note,v.created_at FROM public.alumni_community_posts p
        JOIN public.alumni_accounts a ON a.id=p.author_id JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.revision
        WHERE p.deleted_at IS NULL ORDER BY (v.status<>'pending'),v.created_at DESC,p.id LIMIT $1 OFFSET $2`,
          [limit, offset],
        )
      ).rows;
    },
    async reviewPost(
      admin: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const action = text(input.action, 20);
      const note = text(
        input.note,
        1500,
        action === "reject" || action === "hide",
      );
      if (
        !["approve", "reject", "hide", "show"].includes(action) ||
        !Number.isInteger(input.revision)
      )
        throw new ApiError(400, "invalid_review");
      return tx(pool, async (db) => {
        const {
          rows: [p],
        } = await db.query(
          "SELECT * FROM public.alumni_community_posts WHERE id=$1 AND deleted_at IS NULL FOR UPDATE",
          [id],
        );
        if (!p) throw new ApiError(404, "post_not_found");
        if (p.revision !== input.revision)
          throw new ApiError(409, "revision_changed");
        if (action === "approve" || action === "reject") {
          if (action === "approve") await requireActiveMember(db, p.author_id);
          const {
            rows: [version],
          } = await db.query(
            "UPDATE public.community_post_versions SET status=$3,note=$4,reviewed_by=$5,reviewed_at=now() WHERE post_id=$1 AND revision=$2 AND status='pending' RETURNING *",
            [
              id,
              p.revision,
              action === "approve" ? "approved" : "rejected",
              note,
              admin,
            ],
          );
          if (!version) throw new ApiError(409, "review_already_processed");
          await db.query(
            `UPDATE public.alumni_community_posts SET
            status=CASE WHEN $2 THEN 'visible' WHEN published_revision IS NULL THEN 'rejected' ELSE status END,
            published_revision=CASE WHEN $2 THEN revision ELSE published_revision END,
            published_at=CASE WHEN $2 THEN GREATEST(COALESCE(published_at,now()),COALESCE($7::timestamptz,now())) ELSE published_at END,
            body=CASE WHEN $2 THEN $3 ELSE body END,topic=CASE WHEN $2 THEN $4 ELSE topic END,
            decision_note=$5,moderated_by=$6,moderated_at=now() WHERE id=$1`,
            [
              id,
              action === "approve",
              version.body,
              version.topic,
              note,
              admin,
              version.scheduled_at,
            ],
          );
          await communityNotify(
            db,
            p.author_id,
            `review-post:${id}:${p.revision}`,
            "Kết quả duyệt bài viết",
            "/community?tab=mine",
            true,
            note ||
              (action === "approve"
                ? "Bài viết đã được duyệt."
                : "Bài viết chưa được duyệt."),
          );
        } else {
          if (action === "show") {
            await requireActiveMember(db, p.author_id);
            if (!p.published_revision)
              throw new ApiError(409, "post_not_approved");
          }
          await db.query(
            "UPDATE public.alumni_community_posts SET status=$2,moderated_by=$3,moderated_at=now(),decision_note=$4 WHERE id=$1",
            [id, action === "show" ? "visible" : "hidden", admin, note],
          );
        }
        await careerAudit(db, admin, action, "post", id, {
          revision: p.revision,
          note,
        });
        return { updated: true };
      });
    },
    async toggle(
      account: string,
      id: string,
      kind: "like" | "repost",
      enabled: boolean,
    ) {
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const post = enabled ? await readablePost(db, id, account) : null;
        if (enabled && kind === "repost" && post?.author_id === account)
          throw new ApiError(400, "self_repost");
        const table = kind === "like" ? "community_likes" : "community_reposts";
        if (enabled) {
          const result = await db.query(
            `INSERT INTO public.${table}(account_id,post_id) VALUES($1,$2) ON CONFLICT DO NOTHING`,
            [account, id],
          );
          if (result.rowCount && post && post.author_id !== account)
            await interactionNotify(
              db,
              account,
              post.author_id,
              `${kind}:${id}:${account}`,
              kind === "like"
                ? "đã thích bài viết của bạn."
                : "đã đăng lại bài viết của bạn.",
              `/community/posts/${id}`,
            );
        } else
          await db.query(
            `DELETE FROM public.${table} WHERE account_id=$1 AND post_id=$2`,
            [account, id],
          );
        return { enabled };
      });
    },
    async people(account: string, params: URLSearchParams) {
      await requireActiveMember(pool, account);
      const { limit, offset } = communityPage(params);
      const q = text(params.get("q") ?? "", 120, false);
      return (
        await pool.query(
          `SELECT a.id,a.full_name,a.faculty,a.cohort,
        COALESCE(p.profile->>'jobTitle','') AS job_title,
        COALESCE(p.profile->>'location','') AS location,
        COALESCE(p.profile->>'avatar','') AS avatar,
        EXISTS(SELECT 1 FROM public.community_follows f WHERE f.account_id=$1 AND f.target_id=a.id) AS followed,
        (SELECT jsonb_build_object('id',n.id,'status',n.status,'requester_id',n.requester_id,'recipient_id',n.recipient_id)
          FROM public.community_connections n WHERE (n.requester_id=$1 AND n.recipient_id=a.id) OR (n.recipient_id=$1 AND n.requester_id=a.id)) AS connection
        FROM public.alumni_accounts a LEFT JOIN public.career_profiles p ON p.account_id=a.id
        WHERE a.id<>$1 AND ${activeMemberSql("a.id")} AND strpos(lower(a.full_name||' '||COALESCE((SELECT code FROM public.alumni_cards ac WHERE ac.account_id=a.id),'')||' '||a.faculty||' '||COALESCE(a.cohort,'')||' '||COALESCE(p.profile->>'jobTitle','')),lower($2))>0
        ORDER BY a.full_name,a.id LIMIT $3 OFFSET $4`,
          [account, q, limit, offset],
        )
      ).rows;
    },
    async connections(account: string, params: URLSearchParams) {
      await requireActiveMember(pool, account);
      const { limit, offset } = communityPage(params);
      return (
        await pool.query(
          `SELECT n.*,a.full_name,a.id AS person_id FROM public.community_connections n
        JOIN public.alumni_accounts a ON a.id=CASE WHEN n.requester_id=$1 THEN n.recipient_id ELSE n.requester_id END
        WHERE (n.requester_id=$1 OR n.recipient_id=$1) AND n.status IN ('pending','accepted') AND ${activeMemberSql("a.id")}
        ORDER BY n.updated_at DESC,n.id LIMIT $2 OFFSET $3`,
          [account, limit, offset],
        )
      ).rows;
    },
    async connect(account: string, target: string) {
      if (account === target) throw new ApiError(400, "self_connection");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        await requireActiveMember(db, target);
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          [account, target].sort().join(":"),
        ]);
        const {
          rows: [old],
        } = await db.query(
          "SELECT * FROM public.community_connections WHERE (requester_id=$1 AND recipient_id=$2) OR (requester_id=$2 AND recipient_id=$1) FOR UPDATE",
          [account, target],
        );
        if (old && ["pending", "accepted"].includes(old.status))
          throw new ApiError(409, "connection_exists");
        const {
          rows: [row],
        } = old
          ? await db.query(
              "UPDATE public.community_connections SET requester_id=$2,recipient_id=$3,status='pending',updated_at=now() WHERE id=$1 RETURNING *",
              [old.id, account, target],
            )
          : await db.query(
              "INSERT INTO public.community_connections(requester_id,recipient_id) VALUES($1,$2) RETURNING *",
              [account, target],
            );
        await communityNotify(
          db,
          target,
          `invitation:${row.id}:${randomUUID()}`,
          "Bạn có lời mời kết nối mới",
          "/community?tab=connections",
          true,
        );
        return row;
      });
    },
    async connectionAction(account: string, id: string, action: string) {
      if (!["accept", "reject", "cancel", "disconnect"].includes(action))
        throw new ApiError(400, "invalid_action");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const {
          rows: [row],
        } = await db.query(
          "SELECT * FROM public.community_connections WHERE id=$1 AND (requester_id=$2 OR recipient_id=$2) FOR UPDATE",
          [id, account],
        );
        if (!row) throw new ApiError(404, "connection_not_found");
        if (
          action === "disconnect"
            ? row.status !== "accepted"
            : row.status !== "pending" ||
              (action === "cancel"
                ? row.requester_id !== account
                : row.recipient_id !== account)
        )
          throw new ApiError(409, "invalid_connection_transition");
        if (action === "accept") {
          await requireActiveMember(db, row.requester_id);
          await requireActiveMember(db, row.recipient_id);
        }
        await db.query(
          "UPDATE public.community_connections SET status=$2,updated_at=now() WHERE id=$1",
          [
            id,
            action === "accept"
              ? "accepted"
              : action === "reject"
                ? "rejected"
                : "cancelled",
          ],
        );
        if (action === "accept") {
          await db.query(
            "INSERT INTO public.community_follows(account_id,target_id) VALUES($1,$2),($2,$1) ON CONFLICT DO NOTHING",
            [row.requester_id, row.recipient_id],
          );
          await communityNotify(
            db,
            row.requester_id,
            `accepted:${id}:${randomUUID()}`,
            "Lời mời kết nối đã được chấp nhận",
            "/community?tab=connections",
            true,
          );
        }
        if (action === "disconnect")
          await db.query(
            "DELETE FROM public.community_follows WHERE (account_id=$1 AND target_id=$2) OR (account_id=$2 AND target_id=$1)",
            [row.requester_id, row.recipient_id],
          );
        return { updated: true };
      });
    },
    async follow(account: string, target: string, enabled: boolean) {
      if (account === target) throw new ApiError(400, "self_follow");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        await requireActiveMember(db, target);
        await db.query(
          enabled
            ? "INSERT INTO public.community_follows(account_id,target_id) VALUES($1,$2) ON CONFLICT DO NOTHING"
            : "DELETE FROM public.community_follows WHERE account_id=$1 AND target_id=$2",
          [account, target],
        );
        return { followed: enabled };
      });
    },
    async profile(account: string, target: string, params: URLSearchParams) {
      await requireActiveMember(pool, account);
      await requireActiveMember(pool, target);
      const { limit, offset } = communityPage(params);
      const {
        rows: [person],
      } = await pool.query(
        `SELECT a.id,a.full_name,a.faculty,a.cohort,a.email,a.phone,
        COALESCE(p.profile->>'intro','') AS intro,COALESCE(p.profile->>'experience','') AS experience,
        COALESCE(p.profile->>'skills','') AS skills,COALESCE(p.profile->>'education','') AS education,
        COALESCE(p.profile->>'jobTitle','') AS job_title,COALESCE(p.profile->>'location','') AS location,
        COALESCE(p.profile->>'linkedin','') AS linkedin,COALESCE(p.profile->>'avatar','') AS avatar,
        COALESCE(p.profile->>'cover','') AS cover,COALESCE(p.profile->>'projects','') AS projects,
        COALESCE(p.profile->>'activities','') AS activities,COALESCE(p.profile->>'certificates','') AS certificates,
        (SELECT count(*)::int FROM public.community_follows f WHERE f.target_id=a.id AND ${activeMemberSql("f.account_id")}) AS follower_count,
        (SELECT count(*)::int FROM public.community_connections n WHERE n.status='accepted' AND
          ((n.requester_id=a.id AND ${activeMemberSql("n.recipient_id")}) OR (n.recipient_id=a.id AND ${activeMemberSql("n.requester_id")}))) AS connection_count,
        (SELECT jsonb_build_object('id',n.id,'status',n.status,'requester_id',n.requester_id,'recipient_id',n.recipient_id)
          FROM public.community_connections n WHERE (n.requester_id=$1 AND n.recipient_id=a.id) OR (n.recipient_id=$1 AND n.requester_id=a.id)) AS connection,
        EXISTS(SELECT 1 FROM public.community_follows f WHERE f.account_id=$1 AND f.target_id=a.id) AS followed
        FROM public.alumni_accounts a LEFT JOIN public.career_profiles p ON p.account_id=a.id WHERE a.id=$2`,
        [account, target],
      );
      const posts = (
        await pool.query(
          `SELECT ${selectPost} ${postFrom} WHERE p.author_id=$2 AND ${visible} ORDER BY p.published_at DESC,p.id LIMIT $3 OFFSET $4`,
          [account, target, limit, offset],
        )
      ).rows;
      const hydratedPosts = await Promise.all(
        posts.map((post) => originalPreview(pool, post, account)),
      );
      const reposts = (
        await pool.query(
          `SELECT r.post_id,r.created_at,
        CASE WHEN ${postVisibility("$1")} THEN (SELECT to_jsonb(q) FROM (SELECT ${selectPost} ${postFrom} WHERE p.id=r.post_id AND ${visible}) q) ELSE NULL END AS post
        FROM public.community_reposts r JOIN public.alumni_community_posts p ON p.id=r.post_id
        LEFT JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.published_revision
        WHERE r.account_id=$2 ORDER BY r.created_at DESC,r.post_id LIMIT $3 OFFSET $4`,
          [account, target, limit, offset],
        )
      ).rows;
      return { person, posts: hydratedPosts, reposts };
    },
    async report(account: string, input: Record<string, unknown>) {
      const kind = input.kind,
        id = text(input.id, 36),
        reason = text(input.reason, 2000);
      if (
        !["post", "comment"].includes(String(kind)) ||
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)
      )
        throw new ApiError(400, "invalid_report");
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        if (kind === "post") await readablePost(db, id, account);
        else {
          const {
            rows: [c],
          } = await db.query(
            "SELECT post_id FROM public.community_comments WHERE id=$1 AND deleted_at IS NULL AND hidden_at IS NULL",
            [id],
          );
          if (!c) throw new ApiError(404, "comment_not_found");
          await readablePost(db, c.post_id, account);
        }
        const {
          rows: [row],
        } = await db.query(
          `INSERT INTO public.community_reports(reporter_id,post_id,comment_id,reason) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id`,
          [
            account,
            kind === "post" ? id : null,
            kind === "comment" ? id : null,
            reason,
          ],
        );
        if (!row) throw new ApiError(409, "report_already_pending");
        return row;
      });
    },
    async reports(params: URLSearchParams) {
      const { limit, offset } = communityPage(params);
      return (
        await pool.query(
          `SELECT r.*,COALESCE(c.body,p.body) AS body FROM public.community_reports r LEFT JOIN public.community_comments c ON c.id=r.comment_id LEFT JOIN public.alumni_community_posts p ON p.id=r.post_id ORDER BY (r.status<>'pending'),r.created_at DESC LIMIT $1 OFFSET $2`,
          [limit, offset],
        )
      ).rows;
    },
    async reviewReport(
      admin: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const note = text(input.note, 1500);
      const action = text(input.action, 20);
      if (!["hide", "dismiss"].includes(action))
        throw new ApiError(400, "invalid_action");
      return tx(pool, async (db) => {
        const {
          rows: [r],
        } = await db.query(
          "UPDATE public.community_reports SET status=$2,note=$3,reviewed_by=$4,reviewed_at=now() WHERE id=$1 AND status='pending' RETURNING *",
          [id, action === "hide" ? "resolved" : "dismissed", note, admin],
        );
        if (!r) throw new ApiError(409, "report_already_processed");
        if (action === "hide")
          await db.query(
            r.post_id
              ? "UPDATE public.alumni_community_posts SET status='hidden',decision_note=$2 WHERE id=$1"
              : "UPDATE public.community_comments SET hidden_at=now() WHERE id=$1",
            r.post_id ? [r.post_id, note] : [r.comment_id],
          );
        await careerAudit(db, admin, action, "community_report", id, { note });
        return { updated: true };
      });
    },
    async members(params: URLSearchParams) {
      const { limit, offset } = communityPage(params);
      return (
        await pool.query(
          `SELECT a.id,a.full_name,c.code,c.revoked_at FROM public.alumni_accounts a
        JOIN public.alumni_cards c ON c.account_id=a.id ORDER BY a.full_name,a.id LIMIT $1 OFFSET $2`,
          [limit, offset],
        )
      ).rows;
    },
    async membership(
      admin: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const note = text(input.note, 1500),
        action = text(input.action, 20);
      if (!["revoke", "restore"].includes(action))
        throw new ApiError(400, "invalid_action");
      return tx(pool, async (db) => {
        const {
          rows: [card],
        } = await db.query(
          "UPDATE public.alumni_cards SET revoked_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE account_id=$1 RETURNING code,revoked_at",
          [id, action === "revoke"],
        );
        if (!card) throw new ApiError(404, "member_not_found");
        await careerAudit(db, admin, action, "alumni_membership", id, { note });
        return card;
      });
    },
    async media(account: string, id: string, admin = false) {
      const {
        rows: [media],
      } = await pool.query(
        `SELECT m.* FROM public.community_media m WHERE m.id=$1 AND ($3 OR
        (m.account_id=$2 AND ${activeMemberSql("m.account_id")}) OR EXISTS(SELECT 1 FROM public.alumni_community_posts p JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.published_revision WHERE m.id=ANY(v.media_ids) AND ${postVisibility("$2")})
        OR EXISTS(SELECT 1 FROM public.community_comments c JOIN public.alumni_community_posts p ON p.id=c.post_id WHERE m.id=ANY(c.media_ids) AND c.deleted_at IS NULL AND c.hidden_at IS NULL AND ${activeMemberSql("c.author_id")} AND ${postVisibility("$2")}))`,
        // Tài khoản staff dùng mã text (local:admin / staff:admin), không phải UUID thành viên.
        // Quyền admin đã được kiểm tra tại router; nhánh thành viên vẫn dùng UUID và điều kiện hiển thị.
        [id, admin ? null : account, admin],
      );
      if (!media) throw new ApiError(404, "media_not_found");
      return media;
    },
    ...postInteractionStore(pool),
  };
}
