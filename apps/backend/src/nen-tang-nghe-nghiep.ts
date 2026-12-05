/**
 * VAI TRÒ: Các chức năng và dữ liệu của nền tảng nghề nghiệp.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import { matchCareerJobs } from "./goi-y-viec-lam.ts";
import {
  careerAudit,
  careerNotify,
  jobSelectSql,
  liveJobSql,
  careerText as text,
  careerTransaction as tx,
} from "./nghe-nghiep-dung-chung.ts";
import { careerJobWorkflow } from "./quy-trinh-tin-tuyen-dung.ts";
import { ApiError } from "./su-kien.ts";
import { notificationStore } from "./thong-bao.ts";
import { careerSearchQuery, careerSearchStore } from "./tim-kiem-viec-lam.ts";
import { careerApplicationStore } from "./xu-ly-ung-tuyen.ts";

export function careerPlatformStore(pool: Pool) {
  const search = careerSearchStore(pool);
  return {
    ...search,
    ...careerJobWorkflow(pool),
    ...careerApplicationStore(pool),
    ...notificationStore(pool),
    async auditExport(account: string, id: string) {
      await careerAudit(pool, account, "export_applications", "job", id);
    },
    async jobs(params: URLSearchParams) {
      const query = new URLSearchParams(params);
      query.set("pageSize", "50");
      return (await search.searchJobs(query)).jobs;
    },
    async recommendations(account: string) {
      const [jobs, profile, signals] = await Promise.all([
        pool.query(
          `SELECT ${jobSelectSql} FROM public.career_jobs j  WHERE ${liveJobSql}
     AND NOT EXISTS(SELECT 1 FROM public.career_applications a WHERE a.job_id=j.id AND a.account_id=$1) ORDER BY j.published_at DESC LIMIT 200`,
          [account],
        ),
        pool.query(
          "SELECT profile FROM public.career_profiles WHERE account_id=$1",
          [account],
        ),
        pool.query(
          `SELECT j.details->>'category' AS signal FROM public.career_saved_jobs s JOIN public.career_jobs j ON j.id=s.job_id WHERE s.account_id=$1
     UNION SELECT filters->>'q' FROM public.career_saved_searches WHERE account_id=$1 LIMIT 30`,
          [account],
        ),
      ]);
      return matchCareerJobs(
        jobs.rows,
        profile.rows[0]?.profile ?? {},
        signals.rows.map((row) => row.signal).filter(Boolean),
      );
    },
    async recordSearch(account: string, input: Record<string, unknown>) {
      const filters = input.filters;
      if (
        !filters ||
        typeof filters !== "object" ||
        Array.isArray(filters) ||
        JSON.stringify(filters).length > 3000
      )
        throw new ApiError(400, "invalid_career_fields");
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filters))
        if (typeof value === "string") params.set(key, text(value, 160, false));
        else throw new ApiError(400, "invalid_career_fields");
      careerSearchQuery(params);
      return tx(pool, async (client) => {
        await client.query(
          "SELECT id FROM public.alumni_accounts WHERE id=$1 FOR UPDATE",
          [account],
        );
        const latest = (
          await client.query(
            "SELECT filters FROM public.career_saved_searches WHERE account_id=$1 ORDER BY created_at DESC LIMIT 1",
            [account],
          )
        ).rows[0];
        if (JSON.stringify(latest?.filters) !== JSON.stringify(filters))
          await client.query(
            "INSERT INTO public.career_saved_searches(account_id,filters) VALUES($1,$2)",
            [account, filters],
          );
        await client.query(
          "DELETE FROM public.career_saved_searches WHERE account_id=$1 AND id NOT IN (SELECT id FROM public.career_saved_searches WHERE account_id=$1 ORDER BY created_at DESC LIMIT 30)",
          [account],
        );
        return { saved: true };
      });
    },
    async savedJobs(account: string) {
      return (
        await pool.query(
          "SELECT job_id AS id,created_at FROM public.career_saved_jobs WHERE account_id=$1 ORDER BY created_at DESC",
          [account],
        )
      ).rows;
    },
    async savePreferences(account: string, input: Record<string, unknown>) {
      const profile = {
        desiredTitle: text(input.desiredTitle, 120, false),
        desiredLocation: text(input.desiredLocation, 160, false),
        desiredSalary: text(input.desiredSalary, 80, false),
      };
      if (
        (profile.desiredSalary &&
          (!/^\d+$/.test(profile.desiredSalary) ||
            Number(profile.desiredSalary) > 1e9)) ||
        typeof input.looking !== "boolean"
      )
        throw new ApiError(400, "invalid_career_fields");
      return (
        await pool.query(
          "INSERT INTO public.career_profiles(account_id,profile,looking) VALUES($1,$2,$3) ON CONFLICT(account_id) DO UPDATE SET profile=career_profiles.profile||excluded.profile,looking=excluded.looking RETURNING profile,looking",
          [account, profile, input.looking],
        )
      ).rows[0];
    },
    async saveJob(account: string, id: string, save: boolean) {
      if (save) {
        const { rowCount } = await pool.query(
          `INSERT INTO public.career_saved_jobs(account_id,job_id) SELECT $1,j.id FROM public.career_jobs j
     WHERE j.id=$2 AND j.deleted_at IS NULL AND j.moderation_status IN ('published','hidden') AND EXISTS(SELECT 1 FROM public.alumni_cards ac WHERE ac.account_id=j.owner_id AND ac.revoked_at IS NULL) ON CONFLICT DO NOTHING`,
          [account, id],
        );
        if (
          !rowCount &&
          !(
            await pool.query(
              "SELECT 1 FROM public.career_saved_jobs WHERE account_id=$1 AND job_id=$2",
              [account, id],
            )
          ).rowCount
        )
          throw new ApiError(404, "job_not_found");
      } else
        await pool.query(
          "DELETE FROM public.career_saved_jobs WHERE account_id=$1 AND job_id=$2",
          [account, id],
        );
      return { saved: save };
    },
    async savedJobListings(account: string) {
      return (
        await pool.query(
          `SELECT j.id,j.title,j.company,j.location,j.mode,j.description,j.details,j.published_at,j.closed_at,j.moderation_status,j.deleted_at,s.created_at AS saved_at,COALESCE(NULLIF(j.details->>'deadline','')::date<CURRENT_DATE,false) AS expired
    FROM public.career_saved_jobs s JOIN public.career_jobs j ON j.id=s.job_id WHERE s.account_id=$1 ORDER BY s.created_at DESC`,
          [account],
        )
      ).rows;
    },
    async reportJob(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const reason = text(input.reason, 40),
        description = text(input.description, 2500),
        evidence = text(input.evidence, 500, false);
      if (
        ![
          "fake",
          "misleading",
          "company",
          "fees",
          "inappropriate",
          "duplicate",
          "other",
        ].includes(reason) ||
        (evidence && !/^https:\/\/[^\s]+$/.test(evidence))
      )
        throw new ApiError(400, "invalid_career_fields");
      if (
        !(
          await pool.query(
            "SELECT id FROM public.career_jobs WHERE id=$1 AND published_at IS NOT NULL AND deleted_at IS NULL",
            [id],
          )
        ).rowCount
      )
        throw new ApiError(404, "job_not_found");
      try {
        return (
          await pool.query(
            "INSERT INTO public.career_reports(job_id,account_id,reason,description,evidence) VALUES($1,$2,$3,$4,$5) RETURNING id,status",
            [id, account, reason, description, evidence],
          )
        ).rows[0];
      } catch (error) {
        if ((error as { code?: string }).code === "23505")
          throw new ApiError(409, "report_already_pending");
        throw error;
      }
    },
    async myReports(account: string) {
      return (
        await pool.query(
          "SELECT r.id,r.job_id,j.title,r.reason,r.status,r.result,r.created_at FROM public.career_reports r JOIN public.career_jobs j ON j.id=r.job_id WHERE r.account_id=$1 ORDER BY r.created_at DESC",
          [account],
        )
      ).rows;
    },
    async reviewReport(
      actor: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const status = text(input.status, 20),
        result = text(input.result, 1500);
      if (!["investigating", "resolved", "dismissed"].includes(status))
        throw new ApiError(400, "invalid_career_fields");
      return tx(pool, async (client) => {
        const {
          rows: [report],
        } = await client.query(
          "UPDATE public.career_reports SET status=$2,result=$3,updated_at=now() WHERE id=$1 RETURNING id,job_id,status,account_id",
          [id, status, result],
        );
        if (!report) throw new ApiError(404, "report_not_found");
        await careerNotify(
          client,
          report.account_id,
          `report:${id}:${status}:${result}`,
          "Kết quả xử lý báo cáo",
          result,
          "/career?notifications=1",
        );
        await careerAudit(client, actor, "review_report", "report", id, {
          status,
        });
        return report;
      });
    },
    async defaultCv(account: string, id: string) {
      return tx(pool, async (client) => {
        await client.query(
          "SELECT id FROM public.alumni_accounts WHERE id=$1 FOR UPDATE",
          [account],
        );
        if (
          !(
            await client.query(
              "SELECT id FROM public.career_cvs WHERE id=$1 AND account_id=$2",
              [id, account],
            )
          ).rowCount
        )
          throw new ApiError(404, "cv_not_found");
        await client.query(
          "UPDATE public.career_cvs SET is_default=false WHERE account_id=$1 AND is_default",
          [account],
        );
        await client.query(
          "UPDATE public.career_cvs SET is_default=true WHERE id=$1",
          [id],
        );
        return { id, is_default: true };
      });
    },
    async cvs(account: string) {
      return (
        await pool.query(
          "SELECT id,name,mime_type,is_default,created_at,octet_length(data) AS size FROM public.career_cvs WHERE account_id=$1 ORDER BY is_default DESC,created_at DESC,id",
          [account],
        )
      ).rows;
    },
    async adminCareer() {
      const [jobs, reports, audit, statistics, catalogs] = await Promise.all([
        pool.query(
          "SELECT j.id,j.title,j.company,j.company_id,j.owner_id,j.moderation_status,j.review_note,j.details,j.pending_content,j.pending_status,j.pending_note,j.description,j.location,j.mode,j.created_at,j.updated_at FROM public.career_jobs j WHERE j.deleted_at IS NULL ORDER BY j.updated_at DESC LIMIT 100",
        ),
        pool.query(
          "SELECT r.*,j.title FROM public.career_reports r JOIN public.career_jobs j ON j.id=r.job_id ORDER BY r.created_at DESC LIMIT 100",
        ),
        pool.query(
          `SELECT l.*,a.full_name AS actor_name,COALESCE(j.title,c.name) AS entity_title
           FROM public.career_audit_logs l
           LEFT JOIN public.alumni_accounts a ON a.id::text=l.actor_id
           LEFT JOIN public.career_jobs j ON l.entity_type='job' AND j.id::text=l.entity_id
           LEFT JOIN public.career_catalogs c ON l.entity_type='catalog' AND c.id::text=l.entity_id
           ORDER BY l.id DESC LIMIT 100`,
        ),
        pool.query(`SELECT (SELECT count(*)::int FROM public.career_jobs WHERE deleted_at IS NULL) AS jobs,
     (SELECT count(*)::int FROM public.career_jobs WHERE (moderation_status='pending' OR pending_status='pending') AND deleted_at IS NULL) AS pending_jobs,
     (SELECT count(*)::int FROM public.career_applications) AS applications,
     (SELECT count(*)::int FROM public.career_email_outbox WHERE status='pending') AS pending_emails`),
        pool.query("SELECT * FROM public.career_catalogs ORDER BY kind,name"),
      ]);
      return {
        jobs: jobs.rows,
        reports: reports.rows,
        audit: audit.rows,
        statistics: statistics.rows[0],
        catalogs: catalogs.rows,
      };
    },
    async saveCatalog(actor: string, input: Record<string, unknown>) {
      const kind = text(input.kind, 20),
        name = text(input.name, 160);
      if (!["category", "location", "education", "industry"].includes(kind))
        throw new ApiError(400, "invalid_career_fields");
      return tx(pool, async (client) => {
        const {
          rows: [item],
        } = input.id
          ? await client.query(
              "UPDATE public.career_catalogs SET name=$2,active=$3 WHERE id=$1 AND kind=$4 RETURNING *",
              [text(input.id, 36), name, input.active !== false, kind],
            )
          : await client.query(
              "INSERT INTO public.career_catalogs(kind,name,parent_id) VALUES($1,$2,$3) ON CONFLICT(kind,name) DO UPDATE SET active=true RETURNING *",
              [kind, name, input.parent_id || null],
            );
        if (!item) throw new ApiError(404, "catalog_not_found");
        await careerAudit(client, actor, "catalog", "catalog", item.id, {
          kind,
        });
        return item;
      });
    },
  };
}
