/** Quyền truy cập và thông báo dùng chung của các nghiệp vụ cộng đồng. */
import type { Pool, PoolClient } from "pg";
import { postVisibility } from "./noi-dung-bo-sung-bai-viet.ts";
import { ApiError } from "./su-kien.ts";

type Db = Pool | PoolClient;
export const activeMemberSql = (column: string) =>
  `EXISTS(SELECT 1 FROM public.alumni_cards ac WHERE ac.account_id=${column} AND ac.revoked_at IS NULL)`;
export async function requireActiveMember(db: Db, account: string) {
  if (
    !(
      await db.query(
        "SELECT 1 FROM public.alumni_cards WHERE account_id=$1 AND revoked_at IS NULL FOR SHARE",
        [account],
      )
    ).rowCount
  )
    throw new ApiError(403, "verified_alumni_required");
}
export async function communityNotify(
  db: Db,
  account: string,
  key: string,
  title: string,
  href: string,
  email = false,
  body = "",
) {
  const { rows } = await db.query(
    `INSERT INTO public.career_notifications(account_id,event_key,title,body,href)
    VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id`,
    [account, key, title, body, href],
  );
  if (email && rows[0])
    await db.query(
      "INSERT INTO public.career_email_outbox(notification_id) VALUES($1) ON CONFLICT DO NOTHING",
      [rows[0].id],
    );
}
export async function readablePost(db: Db, id: string, account: string) {
  const {
    rows: [post],
  } = await db.query(
    `SELECT p.* FROM public.alumni_community_posts p WHERE p.id=$1 AND ${postVisibility("$2")} FOR SHARE`,
    [id, account],
  );
  if (!post) throw new ApiError(404, "post_not_found");
  return post;
}
