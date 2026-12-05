/**
 * VAI TRÒ: Điều phối lưu nháp, gửi duyệt và công bố tin tuyển dụng.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import { resolveJobLocation } from "./danh-muc-dia-diem.ts";
import {
  careerAudit,
  careerNotify,
  jobSelectSql,
  requireJobOwner,
  careerText as text,
  careerTransaction as tx,
} from "./nghe-nghiep-dung-chung.ts";
import { ApiError } from "./su-kien.ts";
import { jobValues } from "./tin-tuyen-dung.ts";
import { activeMemberSql, requireActiveMember } from "./tuong-tac-cong-dong.ts";

function content(values: unknown[]) {
  const [title, company, location, mode, description, details] = values;
  return { title, company, location, mode, description, details };
}
export function careerJobWorkflow(pool: Pool) {
  return {
    async job(id: string, account: string | null) {
      const {
        rows: [job],
      } = await pool.query(
        `SELECT ${jobSelectSql},j.review_note,j.pending_note,j.pending_status,j.owner_id=$2 AS is_owner,
    EXISTS(SELECT 1 FROM public.career_applications WHERE job_id=j.id AND account_id=$2) AS has_applied
    FROM public.career_jobs j WHERE j.id=$1 AND j.deleted_at IS NULL AND ${activeMemberSql("j.owner_id")}
    AND ((j.moderation_status='published' AND j.published_at IS NOT NULL) OR j.owner_id=$2)`,
        [id, account],
      );
      if (!job) throw new ApiError(404, "job_not_found");
      if (!job.is_owner) {
        delete job.review_note;
        delete job.pending_note;
        delete job.pending_status;
      }
      if (account && !job.is_owner)
        await pool.query(
          "INSERT INTO public.career_job_views(job_id,account_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
          [id, account],
        );
      return job;
    },
    async ownJobs(account: string) {
      return (
        await pool.query(
          `SELECT ${jobSelectSql},j.review_note,j.pending_note,j.pending_status,j.pending_content,
    (SELECT count(*)::int FROM public.career_applications a WHERE a.job_id=j.id) AS application_count,
    (SELECT count(*)::int FROM public.career_applications a WHERE a.job_id=j.id AND a.status='pending') AS unread_count,
    (SELECT count(*)::int FROM public.career_saved_jobs s WHERE s.job_id=j.id) AS save_count,
    (SELECT count(*)::int FROM public.career_job_views v WHERE v.job_id=j.id) AS view_count
    FROM public.career_jobs j WHERE j.owner_id=$1 AND j.deleted_at IS NULL ORDER BY j.created_at DESC,j.id`,
          [account],
        )
      ).rows;
    },
    async createJob(account: string, input: Record<string, unknown>) {
      input = await resolveJobLocation(input);
      const values = jobValues(input, input.publish === true);
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const {
          rows: [job],
        } = await db.query(
          `INSERT INTO public.career_jobs(owner_id,title,company,location,mode,description,details,moderation_status)
     VALUES($1,$2,$3,$4,$5,$6,COALESCE($7::jsonb,'{}'::jsonb),$8) RETURNING *`,
          [account, ...values, input.publish === true ? "pending" : "draft"],
        );
        await careerAudit(db, account, "create_job", "job", job.id);
        return job;
      });
    },
    async updateJob(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      input = await resolveJobLocation(input);
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const current = await requireJobOwner(db, account, id);
        if (current.deleted_at) throw new ApiError(404, "job_not_found");
        const values = jobValues(
          {
            ...input,
            details:
              input.details ??
              current.pending_content?.details ??
              (current.details?.version ? current.details : undefined),
          },
          input.publish === true || Boolean(current.published_at),
        );
        const status = input.publish === true ? "pending" : "draft";
        const saved = current.published_at
          ? await db.query(
              `UPDATE public.career_jobs SET pending_content=$3,pending_status=$4,pending_note='',updated_at=now() WHERE id=$1 AND owner_id=$2 RETURNING *`,
              [id, account, content(values), status],
            )
          : await db.query(
              `UPDATE public.career_jobs SET title=$3,company=$4,location=$5,mode=$6,description=$7,details=COALESCE($8::jsonb,'{}'::jsonb),moderation_status=$9,review_note='',updated_at=now() WHERE id=$1 AND owner_id=$2 RETURNING *`,
              [id, account, ...values, status],
            );
        await careerAudit(db, account, "edit_job", "job", id);
        return saved.rows[0];
      });
    },
    async changeJob(account: string, id: string, action: string) {
      return tx(pool, async (db) => {
        await requireActiveMember(db, account);
        const job = await requireJobOwner(db, account, id);
        if (job.deleted_at) throw new ApiError(404, "job_not_found");
        if (action === "duplicate") {
          const {
            rows: [copy],
          } = await db.query(
            `INSERT INTO public.career_jobs(owner_id,title,company,location,mode,description,details) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
            [
              account,
              job.title,
              job.company,
              job.location,
              job.mode,
              job.description,
              job.details,
            ],
          );
          return copy;
        }
        if (!["publish", "close", "hide", "delete"].includes(action))
          throw new ApiError(400, "invalid_career_fields");
        if (action === "publish") {
          if (job.closed_at) throw new ApiError(409, "job_closed");
          jobValues(
            {
              ...(job.pending_content ?? job),
              details: (job.pending_content ?? job).details?.version
                ? (job.pending_content ?? job).details
                : undefined,
            },
            true,
          );
          if (job.pending_content)
            await db.query(
              "UPDATE public.career_jobs SET pending_status='pending',updated_at=now() WHERE id=$1",
              [id],
            );
          else if (!job.published_at)
            await db.query(
              "UPDATE public.career_jobs SET moderation_status='pending',updated_at=now() WHERE id=$1",
              [id],
            );
          else throw new ApiError(409, "job_already_published");
        } else if (action === "delete")
          await db.query(
            "UPDATE public.career_jobs SET deleted_at=now(),updated_at=now() WHERE id=$1",
            [id],
          );
        else if (action === "close")
          await db.query(
            "UPDATE public.career_jobs SET closed_at=COALESCE(closed_at,now()),updated_at=now() WHERE id=$1",
            [id],
          );
        else
          await db.query(
            "UPDATE public.career_jobs SET moderation_status='hidden',updated_at=now() WHERE id=$1",
            [id],
          );
        await careerAudit(db, account, action, "job", id);
        return (
          await db.query("SELECT * FROM public.career_jobs WHERE id=$1", [id])
        ).rows[0];
      });
    },
    async reviewJob(actor: string, id: string, input: Record<string, unknown>) {
      const status = text(input.status, 20),
        note = text(input.note, 1500, status !== "published");
      if (
        ![
          "published",
          "needs_changes",
          "rejected",
          "hidden",
          "suspended",
        ].includes(status)
      )
        throw new ApiError(400, "invalid_career_fields");
      return tx(pool, async (db) => {
        const {
          rows: [job],
        } = await db.query(
          "SELECT * FROM public.career_jobs WHERE id=$1 AND deleted_at IS NULL FOR UPDATE",
          [id],
        );
        if (!job) throw new ApiError(404, "job_not_found");
        if (
          input.updated_at &&
          new Date(String(input.updated_at)).getTime() !==
            job.updated_at.getTime()
        )
          throw new ApiError(409, "revision_changed");
        if (
          job.pending_content &&
          job.pending_status === "pending" &&
          ["published", "needs_changes", "rejected"].includes(status)
        ) {
          if (status === "published") {
            await requireActiveMember(db, job.owner_id);
            const values = jobValues(
              {
                ...job.pending_content,
                details: job.pending_content.details ?? undefined,
              },
              true,
            );
            await db.query(
              `UPDATE public.career_jobs SET title=$2,company=$3,location=$4,mode=$5,description=$6,details=COALESCE($7::jsonb,'{}'::jsonb),
       pending_content=NULL,pending_status=NULL,pending_note='',updated_at=now() WHERE id=$1`,
              [id, ...values],
            );
          } else
            await db.query(
              "UPDATE public.career_jobs SET pending_status='rejected',pending_note=$2,updated_at=now() WHERE id=$1",
              [id, note],
            );
        } else {
          if (status === "published") {
            await requireActiveMember(db, job.owner_id);
            jobValues(
              {
                ...job,
                details: job.details?.version ? job.details : undefined,
              },
              true,
            );
          }
          await db.query(
            `UPDATE public.career_jobs SET moderation_status=$2,review_note=$3,updated_at=now(),
      published_at=CASE WHEN $2='published' THEN COALESCE(published_at,now()) ELSE published_at END WHERE id=$1`,
            [id, status, note],
          );
        }
        await careerAudit(db, actor, "moderate_job", "job", id, {
          status,
          note,
        });
        await careerNotify(
          db,
          job.owner_id,
          `job:${id}:${Date.now()}`,
          "Kết quả kiểm duyệt tin tuyển dụng",
          note || "Tin tuyển dụng đã được duyệt.",
          "/career?tab=recruit",
        );
        return (
          await db.query("SELECT * FROM public.career_jobs WHERE id=$1", [id])
        ).rows[0];
      });
    },
  };
}
