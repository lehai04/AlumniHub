/**
 * VAI TRÒ: Các tiện ích dùng chung của nghiệp vụ nghề nghiệp.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool, PoolClient } from "pg";
import { ApiError } from "./su-kien.ts";

export type Db = Pool | PoolClient;
export function careerText(value: unknown, max: number, required = true) {
  if (!required && (value === undefined || value === null)) return "";
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim()) ||
    value.includes(String.fromCharCode(0))
  )
    throw new ApiError(400, "invalid_career_fields");
  return value.trim();
}
export function careerUrl(value: unknown) {
  const text = careerText(value, 500, false);
  if (!text) return "";
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.username || url.password)
      throw new Error();
    return url.href;
  } catch {
    throw new ApiError(400, "invalid_career_fields");
  }
}
export async function careerTransaction<T>(
  pool: Pool,
  action: (client: PoolClient) => Promise<T>,
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await action(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
export async function careerAudit(
  db: Db,
  actor: string,
  action: string,
  type: string,
  id: string,
  detail: Record<string, unknown> = {},
) {
  await db.query(
    "INSERT INTO public.career_audit_logs(actor_id,action,entity_type,entity_id,detail) VALUES($1,$2,$3,$4,$5)",
    [actor, action, type, id, detail],
  );
}
export async function careerNotify(
  db: Db,
  account: string,
  key: string,
  title: string,
  body: string,
  href: string,
) {
  await db.query(
    `WITH n AS (INSERT INTO public.career_notifications(account_id,event_key,title,body,href) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(account_id,event_key) DO NOTHING RETURNING id)
    INSERT INTO public.career_email_outbox(notification_id) SELECT id FROM n ON CONFLICT DO NOTHING`,
    [account, key, title, body, href],
  );
}
export async function requireJobOwner(db: Db, account: string, id: string) {
  const {
    rows: [job],
  } = await db.query(
    "SELECT * FROM public.career_jobs WHERE id=$1 AND owner_id=$2 AND EXISTS(SELECT 1 FROM public.alumni_cards WHERE account_id=$2 AND revoked_at IS NULL) FOR UPDATE",
    [id, account],
  );
  if (!job) throw new ApiError(404, "job_not_found");

  return job;
}
export async function requireApplicationOwner(
  db: Db,
  account: string,
  id: string,
) {
  const {
    rows: [row],
  } = await db.query(
    `SELECT a.*,j.owner_id,j.company_id,j.title,j.company FROM public.career_applications a
    JOIN public.career_jobs j ON j.id=a.job_id WHERE a.id=$1 AND j.owner_id=$2 AND EXISTS(SELECT 1 FROM public.alumni_cards WHERE account_id=$2 AND revoked_at IS NULL) FOR UPDATE OF a`,
    [id, account],
  );
  if (!row) throw new ApiError(404, "application_not_found");

  return row;
}
export const careerStatuses = [
  "pending",
  "viewed",
  "reviewing",
  "screened",
  "interview",
  "interviewed",
  "offered",
  "accepted",
  "rejected",
  "withdrawn",
] as const;
export const applicationTransitions: Record<string, readonly string[]> = {
  pending: ["reviewing", "rejected"],
  viewed: ["reviewing", "rejected"],
  reviewing: ["interview", "rejected"],
  screened: ["interview", "rejected"],
  interview: ["accepted", "rejected"],
  interviewed: ["accepted", "rejected"],
  offered: ["accepted", "rejected"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};
export function assertApplicationTransition(
  previous: string,
  next: string,
  candidate = false,
) {
  if (candidate || !applicationTransitions[previous]?.includes(next))
    throw new ApiError(409, "invalid_application_transition");
}
export async function careerHistory(
  db: Db,
  id: string,
  actor: string,
  previous: string | null,
  status: string,
  note = "",
) {
  await db.query(
    "INSERT INTO public.career_application_histories(application_id,actor_id,previous_status,status,note) VALUES($1,$2,$3,$4,$5)",
    [id, actor, previous, status, note],
  );
}
export const liveJobSql = `j.deleted_at IS NULL AND j.moderation_status='published' AND j.published_at IS NOT NULL AND j.closed_at IS NULL
 AND COALESCE(NULLIF(j.details->>'deadline','')::date >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,true)
 AND EXISTS(SELECT 1 FROM public.alumni_cards ac WHERE ac.account_id=j.owner_id AND ac.revoked_at IS NULL)`;
export const jobSelectSql = `j.id,j.title,j.company,j.location,j.mode,j.description,j.details,j.moderation_status,j.created_at,j.updated_at,j.published_at,j.closed_at,
 (SELECT jsonb_build_object('company_id',c.id,'company_verified',true,'company_logo',c.logo,'company_cover',c.cover,
   'company_industry',c.industry,'company_size',c.size,'company_address',c.address,'company_website',c.website,'company_description',c.description)
  FROM public.career_companies c WHERE c.id=j.company_id AND c.status='verified') AS company_profile,
 (SELECT jsonb_build_object('id',a.id,'full_name',a.full_name,'faculty',a.faculty,'cohort',a.cohort,
   'job_title',COALESCE(p.profile->>'jobTitle',''),'avatar',COALESCE(p.profile->>'avatar',''))
  FROM public.alumni_accounts a LEFT JOIN public.career_profiles p ON p.account_id=a.id
  WHERE a.id=j.owner_id) AS poster,
 COALESCE(NULLIF(j.details->>'deadline','')::date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,false) AS expired`;
