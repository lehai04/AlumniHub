/**
 * VAI TRÒ: Nghiệp vụ và giao diện việc làm của cựu sinh viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool, PoolClient } from "pg";
import { profileExtras } from "./ho-so-nghe-nghiep.ts";
import { careerPlatformStore } from "./nen-tang-nghe-nghiep.ts";
import { ApiError } from "./su-kien.ts";
import { jobValues } from "./tin-tuyen-dung.ts";

export const careerId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const modes = ["onsite", "hybrid", "remote"];
const jobFields =
  "id,title,company,location,mode,description,details,published_at,closed_at,COALESCE(NULLIF(details->>'deadline','')::date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,false) AS expired";
const publicProfile = `jsonb_build_object(
  'fullName', coalesce(p.profile->>'fullName', a.full_name), 'specialty', p.profile->>'specialty',
  'cohort', p.profile->>'cohort', 'intro', p.profile->>'intro',
  'experience', p.profile->>'experience', 'certificates', p.profile->>'certificates'
)`;

function field(value: unknown, max: number, required = true) {
  if (!required && value === undefined) return "";
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  )
    throw new ApiError(400, "invalid_career_fields");
  return value.trim();
}

async function transaction<T>(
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

type Pdf = { data: Buffer; name: string; mime_type?: string };

function baseCareerStore(pool: Pool) {
  return {
    async profile(account: string) {
      const {
        rows: [row],
      } = await pool.query(
        `SELECT jsonb_build_object('fullName', a.full_name, 'email', a.email, 'phone', a.phone,
                 'specialty', a.faculty, 'cohort', a.cohort) || COALESCE(p.profile, '{}'::jsonb) AS profile,
                COALESCE(p.looking, false) AS looking
         FROM public.alumni_accounts a LEFT JOIN public.career_profiles p ON a.id=p.account_id WHERE a.id=$1`,
        [account],
      );
      return row;
    },
    async saveProfile(account: string, input: Record<string, unknown>) {
      const profile = {
        ...profileExtras(input),
        fullName: field(input.fullName, 120),
        specialty: field(input.specialty, 120, false),
        cohort: field(input.cohort, 30, false),
        birthDate: field(input.birthDate, 10, false),
        email: field(input.email, 254),
        phone: field(input.phone, 15),
        intro: field(input.intro, 1500, false),
        experience: field(input.experience, 2500, false),
        certificates: field(input.certificates, 1500, false),
      };
      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ||
        !/^\d{9,15}$/.test(profile.phone) ||
        (profile.birthDate &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(profile.birthDate) ||
            !Number.isFinite(Date.parse(profile.birthDate)) ||
            new Date(profile.birthDate).toISOString().slice(0, 10) !==
              profile.birthDate)) ||
        typeof input.looking !== "boolean"
      )
        throw new ApiError(400, "invalid_career_fields");
      const {
        rows: [saved],
      } = await pool.query(
        `INSERT INTO public.career_profiles (account_id,profile,looking) VALUES ($1,$2,$3)
         ON CONFLICT (account_id) DO UPDATE SET profile=career_profiles.profile || excluded.profile, looking=excluded.looking
         RETURNING profile, looking`,
        [account, profile, input.looking],
      );
      return saved;
    },
    async candidates(account: string, candidateId: string | null = null) {
      return (
        await pool.query(
          `SELECT DISTINCT ON (ca.account_id) ca.account_id AS id,ca.candidate AS profile
       FROM public.career_applications ca JOIN public.career_jobs j ON j.id=ca.job_id
       WHERE j.owner_id=$1 AND ($2::uuid IS NULL OR ca.account_id=$2)
       ORDER BY ca.account_id,ca.submitted_at DESC LIMIT 50`,
          [account, candidateId],
        )
      ).rows;
    },
    async jobs(search: URLSearchParams) {
      const q = (search.get("q") ?? "").trim().slice(0, 160);
      const location = (search.get("location") ?? "").trim().slice(0, 160);
      const mode = search.get("mode") ?? "";
      if (mode && !modes.includes(mode))
        throw new ApiError(400, "invalid_career_fields");
      const { rows } = await pool.query(
        `SELECT ${jobFields} FROM public.career_jobs WHERE published_at IS NOT NULL
         AND strpos(lower(title || ' ' || company || ' ' || description), lower($1)) > 0
         AND strpos(lower(location), lower($2)) > 0 AND ($3='' OR mode=$3)
         ORDER BY (closed_at IS NOT NULL), published_at DESC, id`,
        [q, location, mode],
      );
      return rows;
    },
    async job(id: string, account: string) {
      const {
        rows: [row],
      } = await pool.query(
        `SELECT ${jobFields}, owner_id=$2 AS is_owner,
         EXISTS(SELECT 1 FROM public.career_applications WHERE job_id=$1 AND account_id=$2) AS has_applied
         FROM public.career_jobs WHERE id=$1 AND published_at IS NOT NULL`,
        [id, account],
      );
      if (!row) throw new ApiError(404, "job_not_found");
      return row;
    },
    async ownJobs(account: string) {
      const { rows } = await pool.query(
        `SELECT ${jobFields},created_at,
         (SELECT count(*)::int FROM public.career_applications a WHERE a.job_id=j.id) AS application_count
         FROM public.career_jobs j WHERE owner_id=$1 ORDER BY created_at DESC,id`,
        [account],
      );
      return rows;
    },
    async createJob(account: string, input: Record<string, unknown>) {
      const {
        rows: [row],
      } = await pool.query(
        `INSERT INTO public.career_jobs (owner_id,title,company,location,mode,description,details,published_at)
         SELECT account_id,$2,$3,$4,$5,$6,COALESCE($7::jsonb,'{}'::jsonb),CASE WHEN $8 THEN now() END FROM public.alumni_cards WHERE account_id=$1
         RETURNING ${jobFields}`,
        [
          account,
          ...jobValues(input, input.publish === true),
          input.publish === true,
        ],
      );
      if (!row) throw new ApiError(403, "forbidden");
      return row;
    },
    async updateJob(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      // Khóa tin trong lúc lưu và đăng để tránh công bố bản thiếu dữ liệu do hai tab sửa đồng thời.
      return transaction(pool, async (client) => {
        const {
          rows: [current],
        } = await client.query(
          "SELECT published_at,closed_at,details FROM public.career_jobs WHERE id=$1 AND owner_id=$2 FOR UPDATE",
          [id, account],
        );
        if (!current) throw new ApiError(404, "job_not_found");
        if (input.publish && current.closed_at)
          throw new ApiError(409, "job_closed");
        const values = jobValues(
          {
            ...input,
            ...(input.details === undefined && current.details?.version
              ? { details: current.details }
              : {}),
          },
          Boolean(input.publish || current.published_at),
        );
        const {
          rows: [row],
        } = await client.query(
          `UPDATE public.career_jobs SET title=$3, company=$4, location=$5, mode=$6, description=$7,details=COALESCE($8::jsonb,details),published_at=CASE WHEN $9 THEN COALESCE(published_at,now()) ELSE published_at END
         WHERE id=$1 AND owner_id=$2 RETURNING ${jobFields}`,
          [id, account, ...values, input.publish === true],
        );
        if (!row) throw new ApiError(404, "job_not_found");
        return row;
      });
    },
    async changeJob(account: string, id: string, action: "publish" | "close") {
      return transaction(pool, async (client) => {
        const {
          rows: [current],
        } = await client.query(
          "SELECT * FROM public.career_jobs WHERE id=$1 AND owner_id=$2 FOR UPDATE",
          [id, account],
        );
        if (!current) throw new ApiError(404, "job_not_found");
        if (action === "publish")
          jobValues(
            {
              ...current,
              ...(current.details?.version ? {} : { details: undefined }),
            },
            true,
          );
        const timestamp = action === "publish" ? "published_at" : "closed_at";
        const {
          rows: [row],
        } = await client.query(
          `UPDATE public.career_jobs SET ${timestamp}=COALESCE(${timestamp},now())
         WHERE id=$1 AND owner_id=$2 AND ${action === "publish" ? "closed_at IS NULL" : "published_at IS NOT NULL"}
         RETURNING ${jobFields}`,
          [id, account],
        );
        if (!row) throw new ApiError(404, "job_not_found");
        return row;
      });
    },
    async cvs(account: string) {
      const { rows } = await pool.query(
        "SELECT id,name FROM public.career_cvs WHERE account_id=$1 ORDER BY created_at DESC,id",
        [account],
      );
      return rows;
    },
    async addCv(account: string, cv: Pdf) {
      return transaction(pool, async (client) => {
        // Chặn hai lượt tải lên đồng thời vượt giới hạn của cùng tài khoản.
        await client.query(
          "SELECT id FROM public.alumni_accounts WHERE id=$1 FOR UPDATE",
          [account],
        );
        const {
          rows: [row],
        } = await client.query(
          `INSERT INTO public.career_cvs (account_id,name,data,mime_type)
           SELECT $1,$2,$3,$4 WHERE (SELECT count(*) FROM public.career_cvs WHERE account_id=$1)<5
           RETURNING id,name`,
          [account, cv.name, cv.data, cv.mime_type ?? "application/pdf"],
        );
        if (!row) throw new ApiError(409, "cv_limit");
        return row;
      });
    },
    async updateCv(
      account: string,
      id: string,
      name: unknown,
      data?: Buffer,
      mime?: string,
    ) {
      const {
        rows: [row],
      } = await pool.query(
        "UPDATE public.career_cvs SET name=$3,data=COALESCE($4,data),mime_type=COALESCE($5,mime_type) WHERE id=$1 AND account_id=$2 RETURNING id,name",
        [id, account, field(name, 120), data ?? null, mime ?? null],
      );
      if (!row) throw new ApiError(404, "cv_not_found");
      return row;
    },
    async ownCv(account: string, id: string) {
      const {
        rows: [row],
      } = await pool.query<Pdf>(
        "SELECT name,data,mime_type FROM public.career_cvs WHERE id=$1 AND account_id=$2",
        [id, account],
      );
      if (!row) throw new ApiError(404, "cv_not_found");
      return row;
    },
    async deleteCv(account: string, id: string) {
      const { rowCount } = await pool.query(
        "DELETE FROM public.career_cvs WHERE id=$1 AND account_id=$2",
        [id, account],
      );
      if (!rowCount) throw new ApiError(404, "cv_not_found");
      return { deleted: true };
    },
    async apply(account: string, id: string, cvId: unknown) {
      if (typeof cvId !== "string" || !careerId.test(cvId))
        throw new ApiError(400, "cv_required");
      return transaction(pool, async (client) => {
        const {
          rows: [job],
        } = await client.query(
          "SELECT owner_id,closed_at, NULLIF(details->>'deadline','')::date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS expired FROM public.career_jobs WHERE id=$1 AND published_at IS NOT NULL FOR UPDATE",
          [id],
        );
        if (!job) throw new ApiError(404, "job_not_found");
        if (job.closed_at || job.expired) throw new ApiError(409, "job_closed");
        if (job.owner_id === account) throw new ApiError(403, "own_job");
        const result = await client.query(
          `INSERT INTO public.career_applications (job_id,account_id,candidate,cv_name,cv_data)
           SELECT $1,a.id,${publicProfile},v.name,v.data FROM public.career_cvs v
           JOIN public.alumni_accounts a ON a.id=v.account_id
           LEFT JOIN public.career_profiles p ON p.account_id=a.id
           WHERE v.id=$2 AND a.id=$3 RETURNING id,submitted_at`,
          [id, cvId, account],
        );
        if (!result.rows[0]) throw new ApiError(404, "cv_not_found");
        return result.rows[0];
      }).catch((error) => {
        if (error?.code === "23505") throw new ApiError(409, "already_applied");
        throw error;
      });
    },
    async history(account: string) {
      const { rows } = await pool.query(
        `SELECT a.id,a.job_id,j.title,j.company,a.cv_name,a.submitted_at,
         a.status,a.status_updated_at,a.interview_at,a.recruiter_note,a.contact_url
         FROM public.career_applications a JOIN public.career_jobs j ON j.id=a.job_id
         WHERE a.account_id=$1 ORDER BY a.submitted_at DESC,a.id`,
        [account],
      );
      return rows;
    },
    async jobApplications(account: string, id: string) {
      const {
        rows: [job],
      } = await pool.query(
        "SELECT title FROM public.career_jobs WHERE id=$1 AND owner_id=$2",
        [id, account],
      );
      if (!job) throw new ApiError(404, "job_not_found");
      const { rows } = await pool.query(
        `SELECT id,candidate,cv_name,submitted_at,status,status_updated_at,interview_at,recruiter_note,contact_url FROM public.career_applications
         WHERE job_id=$1 ORDER BY submitted_at DESC,id`,
        [id],
      );
      return { title: job.title, applications: rows };
    },
    async updateApplication(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const status = field(input.status, 20);
      const note = field(input.recruiter_note, 1500, false);
      const contact = field(input.contact_url, 300, false);
      const date = field(input.interview_at, 40, false);
      if (
        !["pending", "viewed", "interview", "accepted", "rejected"].includes(
          status,
        ) ||
        (status === "interview" &&
          (!date || !Number.isFinite(Date.parse(date)))) ||
        (contact &&
          !/^https:\/\/[^\s]+$|^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))
      )
        throw new ApiError(400, "invalid_career_fields");
      const {
        rows: [row],
      } = await pool.query(
        `UPDATE public.career_applications a SET status=$3,status_updated_at=now(),
         interview_at=$4,recruiter_note=$5,contact_url=$6 FROM public.career_jobs j
         WHERE a.id=$1 AND a.job_id=j.id AND j.owner_id=$2 RETURNING a.id,a.status`,
        [
          id,
          account,
          status,
          status === "interview" ? new Date(date).toISOString() : null,
          note,
          contact,
        ],
      );
      if (!row) throw new ApiError(404, "application_not_found");
      return row;
    },
    async alerts(account: string) {
      const {
        rows: [row],
      } = await pool.query(
        `SELECT preferences,read_ids FROM public.career_alerts WHERE account_id=$1`,
        [account],
      );
      return (
        row ?? {
          preferences: {
            keyword: "",
            location: "",
            mode: "",
            frequency: "daily",
          },
          read_ids: [],
        }
      );
    },
    async saveAlerts(account: string, input: Record<string, unknown>) {
      const prefs = input.preferences as Record<string, unknown> | undefined;
      let preferences = null;
      if (prefs) {
        preferences = {
          keyword: field(prefs.keyword, 120, false),
          location: field(prefs.location, 160, false),
          mode: field(prefs.mode, 10, false),
          frequency: field(prefs.frequency, 10),
        };
        if (
          (preferences.mode && !modes.includes(preferences.mode)) ||
          !["daily", "weekly", "off"].includes(preferences.frequency)
        )
          throw new ApiError(400, "invalid_career_fields");
      }
      const read = input.read_ids ?? [];
      if (
        !Array.isArray(read) ||
        read.length > 500 ||
        read.some((id) => typeof id !== "string" || id.length > 200)
      )
        throw new ApiError(400, "invalid_career_fields");
      // Gộp dấu đã đọc để hai tab không ghi đè trạng thái của nhau.
      const {
        rows: [row],
      } = await pool.query(
        `INSERT INTO public.career_alerts (account_id,preferences,read_ids)
         VALUES ($1,COALESCE($2::jsonb,'{"keyword":"","location":"","mode":"","frequency":"daily"}'::jsonb),$3)
         ON CONFLICT (account_id) DO UPDATE SET preferences=COALESCE($2::jsonb,career_alerts.preferences),
         read_ids=ARRAY(SELECT DISTINCT unnest(career_alerts.read_ids || $3::text[]) LIMIT 1000)
         RETURNING preferences,read_ids`,
        [account, preferences, read],
      );
      return row;
    },
    async applicationCv(account: string, id: string) {
      const {
        rows: [row],
      } = await pool.query<Pdf>(
        `SELECT a.cv_name AS name,a.cv_data AS data,a.cv_mime AS mime_type FROM public.career_applications a
         JOIN public.career_jobs j ON j.id=a.job_id WHERE a.id=$1 AND (a.account_id=$2 OR j.owner_id=$2)`,
        [id, account],
      );
      if (!row) throw new ApiError(404, "cv_not_found");
      return row;
    },
  };
}

export function careerStore(pool: Pool) {
  return { ...baseCareerStore(pool), ...careerPlatformStore(pool) };
}
