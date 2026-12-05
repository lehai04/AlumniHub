import type { Pool } from "pg";
import { ApiError } from "./su-kien.ts";

const interaction = `(n.event_key LIKE 'interaction:%' OR n.event_key LIKE 'post-tag:%' OR n.event_key LIKE 'connection:%' OR n.event_key LIKE 'invitation:%' OR n.event_key LIKE 'accepted:%' OR n.event_key LIKE 'follow:%')`;
const kind = `CASE
  WHEN n.event_key LIKE 'interaction:reaction:%' OR n.event_key LIKE 'interaction:like:%' OR n.event_key LIKE 'interaction:comment-like:%' THEN 'reaction'
  WHEN n.event_key LIKE 'interaction:reply:%' THEN 'reply'
  WHEN n.event_key LIKE 'interaction:comment:%' THEN 'comment'
  WHEN n.event_key LIKE 'interaction:repost:%' OR n.event_key LIKE 'interaction:quote:%' THEN 'repost'
  WHEN n.event_key LIKE 'interaction:share:%' THEN 'share'
  WHEN n.event_key LIKE 'post-tag:%' OR n.event_key LIKE 'interaction:mention:%' THEN 'tag'
  WHEN n.event_key LIKE 'review-post:%' THEN 'post'
  WHEN n.href LIKE '/alumni-card%' THEN 'card'
  WHEN n.href LIKE '/events/%' THEN 'event'
  WHEN n.href LIKE '/career%' THEN 'job'
  WHEN n.href LIKE '/community/posts/%' THEN 'post'
  ELSE 'system' END`;
const fields = `n.id,n.title,n.body,n.href,n.read_at,n.created_at,to_char(n.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_at,${kind} AS kind,
  CASE WHEN ${interaction} THEN 'interactions' ELSE 'system' END AS category,
  (SELECT jsonb_build_object('name',a.full_name,'avatar',p.profile->>'avatar')
   FROM public.alumni_accounts a LEFT JOIN public.career_profiles p ON p.account_id=a.id
   WHERE a.id=ANY(n.actor_ids) AND EXISTS(SELECT 1 FROM public.alumni_cards c WHERE c.account_id=a.id AND c.revoked_at IS NULL)
   ORDER BY (left(n.title,length(a.full_name))=a.full_name) DESC,a.id LIMIT 1) AS actor`;

export function notificationStore(pool: Pool) {
  return {
    async notifications(account: string, params = new URLSearchParams()) {
      if (params.get("view") !== "inbox")
        return (
          await pool.query(
            `SELECT ${fields} FROM public.career_notifications n WHERE n.account_id=$1 AND n.deleted_at IS NULL ORDER BY n.created_at DESC,n.id DESC LIMIT 100`,
            [account],
          )
        ).rows;
      const filter = params.get("filter") || "all";
      if (!["all", "unread", "read", "interactions", "system"].includes(filter))
        throw new ApiError(400, "invalid_notification_filter");
      let cursor: { at: string; id: string } | null = null;
      if (params.has("cursor")) {
        try {
          cursor = JSON.parse(
            Buffer.from(params.get("cursor") || "", "base64url").toString(),
          );
          if (
            !cursor ||
            typeof cursor.at !== "string" ||
            !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(cursor.at) ||
            !Number.isFinite(Date.parse(cursor.at)) ||
            !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(cursor.id)
          )
            throw new Error();
        } catch {
          throw new ApiError(400, "invalid_notification_cursor");
        }
      }
      const preferences = (
        await pool.query(
          "SELECT notification_preferences FROM public.alumni_accounts WHERE id=$1",
          [account],
        )
      ).rows[0]?.notification_preferences ?? {
        interactions: true,
        system: true,
      };
      const visible = `n.account_id=$1 AND n.deleted_at IS NULL AND (CASE WHEN ${interaction} THEN $2::boolean ELSE $3::boolean END)`;
      const [rows, count] = await Promise.all([
        pool.query(
          `SELECT ${fields} FROM public.career_notifications n WHERE ${visible}
          AND ($4='all' OR ($4='unread' AND n.read_at IS NULL) OR ($4='read' AND n.read_at IS NOT NULL)
            OR ($4='interactions' AND ${interaction}) OR ($4='system' AND NOT ${interaction}))
          AND ($5::timestamptz IS NULL OR (n.created_at,n.id)<($5::timestamptz,$6::uuid))
          ORDER BY n.created_at DESC,n.id DESC LIMIT 21`,
          [
            account,
            preferences.interactions,
            preferences.system,
            filter,
            cursor?.at ?? null,
            cursor?.id ?? null,
          ],
        ),
        pool.query(
          `SELECT count(*)::int AS unread FROM public.career_notifications n WHERE ${visible} AND n.read_at IS NULL`,
          [account, preferences.interactions, preferences.system],
        ),
      ]);
      const items = rows.rows.slice(0, 20);
      const last = items.at(-1);
      return {
        items,
        unreadCount: count.rows[0].unread,
        preferences,
        nextCursor:
          rows.rows.length > 20 && last
            ? Buffer.from(
                JSON.stringify({
                  at: last.cursor_at,
                  id: last.id,
                }),
              ).toString("base64url")
            : null,
      };
    },
    async readNotifications(account: string, id: string | null) {
      const result = await pool.query(
        "UPDATE public.career_notifications SET read_at=COALESCE(read_at,now()) WHERE account_id=$1 AND deleted_at IS NULL AND ($2::uuid IS NULL OR id=$2)",
        [account, id],
      );
      if (id && !result.rowCount)
        throw new ApiError(404, "notification_not_found");
      return { read: true };
    },
    async unreadNotification(account: string, id: string) {
      const result = await pool.query(
        "UPDATE public.career_notifications SET read_at=NULL WHERE account_id=$1 AND id=$2 AND deleted_at IS NULL",
        [account, id],
      );
      if (!result.rowCount) throw new ApiError(404, "notification_not_found");
      return { read: false };
    },
    async deleteNotification(account: string, id: string) {
      const result = await pool.query(
        "UPDATE public.career_notifications SET deleted_at=now() WHERE account_id=$1 AND id=$2 AND deleted_at IS NULL",
        [account, id],
      );
      if (!result.rowCount) throw new ApiError(404, "notification_not_found");
      return { deleted: true };
    },
    async saveNotificationPreferences(
      account: string,
      input: Record<string, unknown>,
    ) {
      if (
        typeof input.interactions !== "boolean" ||
        typeof input.system !== "boolean"
      )
        throw new ApiError(400, "invalid_notification_preferences");
      const preferences = {
        interactions: input.interactions,
        system: input.system,
      };
      await pool.query(
        "UPDATE public.alumni_accounts SET notification_preferences=$2 WHERE id=$1",
        [account, preferences],
      );
      return preferences;
    },
  };
}
