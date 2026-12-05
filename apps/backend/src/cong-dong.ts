/**
 * VAI TRÒ: Dữ liệu và chức năng cộng đồng cựu sinh viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import { ApiError } from "./su-kien.ts";

export const communitySections = ["roles", "posts", "collaborations"] as const;
export type CommunitySection = (typeof communitySections)[number];
export function isCommunitySection(value: string): value is CommunitySection {
  return communitySections.some((section) => section === value);
}

function field(input: unknown, max: number, optional = false) {
  if (optional && input === undefined) return "";
  if (
    typeof input !== "string" ||
    input.trim().length > max ||
    (!optional && !input.trim())
  )
    throw new ApiError(400, "invalid_community_fields");
  return input.trim();
}

function evidence(input: unknown) {
  const value = field(input, 1000);
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch {}
  throw new ApiError(400, "invalid_evidence");
}

const roleRows = `SELECT r.id,r.role,r.reason,r.evidence_url,r.status,r.created_at,
  r.reviewed_by,r.reviewed_at,r.decision_note,r.ended_at,r.ended_by,r.end_note,
  r.confirmed_by,r.confirmed_at,r.confirming_unit,r.confirmation_note,
  r.university_reference,r.review_due_at,r.revision,
  COALESCE((SELECT jsonb_agg(to_jsonb(h) ORDER BY h.id DESC)
    FROM public.alumni_role_history h WHERE h.request_id=r.id),'[]'::jsonb) AS history,
  a.full_name AS target_name, c.code AS target_code, sender.full_name AS requester_name
  FROM public.alumni_role_requests r JOIN public.alumni_accounts a ON a.id=r.target_id
  JOIN public.alumni_cards c ON c.account_id=r.target_id
  JOIN public.alumni_accounts sender ON sender.id=r.requester_id`;
const postRows = `SELECT p.id,p.body,p.topic,p.status,p.created_at,a.full_name AS author_name
  FROM public.alumni_community_posts p JOIN public.alumni_accounts a ON a.id=p.author_id`;
const collaborationRows = `SELECT s.id,s.need,s.contact_email,s.requested_unit,s.assigned_unit,s.status,
  s.created_at,s.updated_at,s.handling_note,a.full_name AS sender_name
  FROM public.alumni_collaborations s JOIN public.alumni_accounts a ON a.id=s.account_id`;

export function communityStore(pool: Pool) {
  return {
    async cardTiers(params: URLSearchParams) {
      const q = (params.get("q") ?? "").trim().slice(0, 120);
      const tier = params.get("tier") ?? "";
      if (!["", "member", "engagement", "ambassador"].includes(tier))
        throw new ApiError(400, "invalid_community_fields");
      const page = Math.min(
        100000,
        Math.max(1, Number(params.get("page")) || 1),
      );
      if (!Number.isInteger(page))
        throw new ApiError(400, "invalid_community_fields");
      const query = `WITH holders AS (
        SELECT a.id,a.full_name,a.faculty,a.cohort,c.code,c.issued_at,
          CASE WHEN EXISTS (SELECT 1 FROM public.alumni_role_requests r WHERE r.target_id=a.id
            AND r.role='ambassador' AND r.status='approved' AND r.ended_at IS NULL) THEN 'ambassador'
          WHEN EXISTS (SELECT 1 FROM public.alumni_role_requests r WHERE r.target_id=a.id
            AND r.role='engagement' AND r.status='approved' AND r.ended_at IS NULL) THEN 'engagement'
          ELSE 'member' END AS tier
        FROM public.alumni_cards c JOIN public.alumni_accounts a ON a.id=c.account_id
      ) SELECT * FROM holders WHERE ($1='' OR strpos(lower(full_name),lower($1))>0
        OR strpos(lower(code),lower($1))>0) AND ($2='' OR tier=$2)`;
      const values = [q, tier];
      const [items, count] = await Promise.all([
        pool.query(`${query} ORDER BY full_name,id LIMIT 25 OFFSET $3`, [
          ...values,
          (page - 1) * 25,
        ]),
        pool.query(
          `SELECT count(*)::integer AS total FROM (${query}) filtered`,
          values,
        ),
      ]);
      return { items: items.rows, total: count.rows[0].total, page };
    },
    async board() {
      const { rows } = await pool.query(
        `${postRows} WHERE p.status='visible' ORDER BY p.created_at DESC,p.id`,
      );
      return rows;
    },
    async mine(section: CommunitySection, account: string) {
      const query =
        section === "roles"
          ? `${roleRows} WHERE r.requester_id=$1 OR r.target_id=$1 ORDER BY r.created_at DESC,r.id`
          : section === "posts"
            ? `${postRows} WHERE p.author_id=$1 ORDER BY p.created_at DESC,p.id`
            : `${collaborationRows} WHERE s.account_id=$1 ORDER BY s.created_at DESC,s.id`;
      return (await pool.query(query, [account])).rows;
    },
    async list(section: CommunitySection) {
      const query =
        section === "roles"
          ? `${roleRows} ORDER BY (r.status<>'pending'),r.created_at DESC,r.id`
          : section === "posts"
            ? `${postRows} ORDER BY (p.status<>'pending'),p.created_at DESC,p.id`
            : `${collaborationRows} ORDER BY (s.status='closed'),s.created_at DESC,s.id`;
      return (await pool.query(query)).rows;
    },
    async submit(
      section: CommunitySection,
      account: string,
      input: Record<string, unknown>,
    ) {
      if (section === "roles") {
        const role = input.role;
        if (role !== "engagement" && role !== "ambassador")
          throw new ApiError(400, "invalid_community_fields");
        const reason = field(input.reason, 2000);
        const link = evidence(input.evidence);
        let target = account;
        if (role === "ambassador") {
          const code = field(input.targetCode, 32)
            .replace(/\s+/g, " ")
            .toUpperCase();
          const {
            rows: [card],
          } = await pool.query<{ account_id: string }>(
            "SELECT account_id FROM public.alumni_cards WHERE code=$1",
            [code],
          );
          if (!card || card.account_id === account)
            throw new ApiError(400, "invalid_nominee");
          target = card.account_id;
        }
        const {
          rows: [result],
        } = await pool.query(
          `INSERT INTO public.alumni_role_requests (requester_id,target_id,role,reason,evidence_url)
           VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id,status`,
          [account, target, role, reason, link],
        );
        if (!result) throw new ApiError(409, "active_role_request");
        return result;
      }
      if (section === "posts") {
        if (input.topic !== "intro" && input.topic !== "career")
          throw new ApiError(400, "invalid_community_fields");
        const {
          rows: [result],
        } = await pool.query(
          "INSERT INTO public.alumni_community_posts(author_id,topic,body) VALUES($1,$2,$3) RETURNING id,status",
          [account, input.topic, field(input.body, 2000)],
        );
        return result;
      }
      const email = field(input.email, 254).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new ApiError(400, "invalid_community_fields");
      const {
        rows: [result],
      } = await pool.query(
        `INSERT INTO public.alumni_collaborations(account_id,need,contact_email,requested_unit)
         VALUES($1,$2,$3,$4) RETURNING id,status`,
        [account, field(input.need, 3000), email, field(input.unit, 160, true)],
      );
      return result;
    },
    async process(
      section: CommunitySection,
      id: string,
      admin: string,
      input: Record<string, unknown>,
    ) {
      const action = input.action;
      const note = field(input.note, 1500, true);
      if (section === "roles") {
        if (
          !["confirm", "approve", "reject", "renew", "end"].includes(
            String(action),
          )
        )
          throw new ApiError(400, "invalid_community_fields");
        const decision = field(input.note, 1500);
        const revision = Number(input.revision);
        if (!Number.isSafeInteger(revision) || revision < 1)
          throw new ApiError(400, "invalid_community_fields");
        const unit = action === "confirm" ? field(input.unit, 160) : null;
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const {
            rows: [current],
          } = await client.query(
            "SELECT * FROM public.alumni_role_requests WHERE id=$1 FOR UPDATE",
            [id],
          );
          if (!current || current.revision !== revision || current.ended_at)
            throw new ApiError(409, "community_transition");
          const pending = current.status === "pending";
          if (
            (["confirm", "approve", "reject"].includes(String(action)) &&
              !pending) ||
            (["renew", "end"].includes(String(action)) &&
              current.status !== "approved") ||
            (action === "confirm" && current.confirmed_at)
          )
            throw new ApiError(409, "community_transition");
          if (action === "approve" && !current.confirmed_at)
            throw new ApiError(400, "tier_confirmation_required");
          const reference =
            current.role === "ambassador" &&
            (action === "approve" || action === "renew")
              ? field(input.universityReference, 500)
              : null;
          const values: unknown[] = [id];
          function parameter(value: unknown) {
            values.push(value);
            return `$${values.length}`;
          }
          const actorParam = action === "renew" ? "" : parameter(admin);
          const noteParam = action === "renew" ? "" : parameter(decision);
          const updates =
            action === "confirm"
              ? `confirmed_by=${actorParam},confirmed_at=now(),confirming_unit=${parameter(unit)},confirmation_note=${noteParam}`
              : action === "end"
                ? `ended_by=${actorParam},ended_at=now(),end_note=${noteParam}`
                : action === "renew"
                  ? `review_due_at=now()+interval '12 months',university_reference=COALESCE(${parameter(reference)}::text,university_reference)`
                  : `reviewed_by=${actorParam},reviewed_at=now(),decision_note=${noteParam},status='${action === "approve" ? "approved" : "rejected"}',
                   review_due_at=${action === "approve" ? "now()+interval '12 months'" : "NULL"},university_reference=${parameter(reference)}`;
          const {
            rows: [result],
          } = await client.query(
            `UPDATE public.alumni_role_requests SET ${updates},revision=revision+1
             WHERE id=$1 RETURNING id,status,ended_at,review_due_at,revision`,
            values,
          );
          await client.query(
            `INSERT INTO public.alumni_role_history
            (request_id,action,actor,note,unit,university_reference,review_due_at)
            VALUES($1,$2,$3,$4,$5,$6,$7)`,
            [
              id,
              action,
              admin,
              decision,
              unit,
              reference,
              result.review_due_at,
            ],
          );
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      }
      if (section === "posts") {
        if (action !== "show" && action !== "hide")
          throw new ApiError(400, "invalid_community_fields");
        const {
          rows: [result],
        } = await pool.query(
          `UPDATE public.alumni_community_posts SET status=$2,moderated_by=$3,moderated_at=now()
           WHERE id=$1 RETURNING id,status`,
          [id, action === "show" ? "visible" : "hidden", admin],
        );
        if (!result) throw new ApiError(404, "not_found");
        return result;
      }
      if (action !== "forward" && action !== "close")
        throw new ApiError(400, "invalid_community_fields");
      const forwarding = action === "forward";
      const {
        rows: [result],
      } = await pool.query(
        `UPDATE public.alumni_collaborations SET assigned_unit=COALESCE($2,assigned_unit),
         handled_by=$3,updated_at=now(),handling_note=$4,status=$5
         WHERE id=$1 AND status=$6 RETURNING id,status,assigned_unit`,
        [
          id,
          forwarding ? field(input.unit, 160) : null,
          admin,
          note,
          forwarding ? "forwarded" : "closed",
          forwarding ? "pending" : "forwarded",
        ],
      );
      if (!result) throw new ApiError(409, "community_transition");
      return result;
    },
  };
}
