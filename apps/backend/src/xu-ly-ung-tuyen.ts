/**
 * VAI TRÒ: Xử lý dữ liệu ứng tuyển và trạng thái hồ sơ.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import {
  applicationTransitions,
  assertApplicationTransition,
  careerAudit,
  careerHistory,
  careerNotify,
  requireApplicationOwner,
  requireJobOwner,
  careerText as text,
  careerTransaction as tx,
} from "./nghe-nghiep-dung-chung.ts";
import { ApiError } from "./su-kien.ts";
import { requireActiveMember } from "./tuong-tac-cong-dong.ts";
import { careerId } from "./viec-lam.ts";

export function applicationInput(
  input: Record<string, unknown>,
  questions: unknown = [],
) {
  if (input.consent !== true)
    throw new ApiError(400, "application_consent_required");
  const coverLetter = text(input.coverLetter, 4000, false);
  const answers = input.answers ?? {};
  if (
    !answers ||
    typeof answers !== "object" ||
    Array.isArray(answers) ||
    JSON.stringify(answers).length > 12000
  )
    throw new ApiError(400, "invalid_application");
  const allowed = Array.isArray(questions) ? questions : [];
  const result: Record<string, string> = {};
  for (const question of allowed)
    result[question.id] = text(
      (answers as Record<string, unknown>)[question.id],
      1000,
      Boolean(question.required),
    );
  if (
    Object.keys(answers).some(
      (key) => !allowed.some((question) => question.id === key),
    )
  )
    throw new ApiError(400, "invalid_application");
  return { coverLetter, answers: result };
}
export function careerApplicationStore(pool: Pool) {
  return {
    async applicationCv(account: string, id: string) {
      return tx(pool, async (client) => {
        const {
          rows: [a],
        } = await client.query(
          `SELECT a.*,j.owner_id,j.company_id,j.title FROM public.career_applications a JOIN public.career_jobs j ON j.id=a.job_id WHERE a.id=$1 AND (a.account_id=$2 OR j.owner_id=$2) FOR UPDATE OF a`,
          [id, account],
        );
        if (!a) throw new ApiError(404, "cv_not_found");
        if (a.account_id !== account) {
          await requireActiveMember(client, account);
        }
        await careerAudit(
          client,
          account,
          "download_application_cv",
          "application",
          id,
        );
        return {
          name: a.cv_name as string,
          data: a.cv_data as Buffer,
          mime_type: a.cv_mime as string,
        };
      });
    },
    async apply(
      account: string,
      id: string,
      cvId: unknown,
      input: Record<string, unknown> = {},
    ) {
      if (typeof cvId !== "string" || !careerId.test(cvId))
        throw new ApiError(400, "cv_required");
      return tx(pool, async (client) => {
        const {
          rows: [job],
        } = await client.query(
          `SELECT * FROM public.career_jobs WHERE id=$1 AND deleted_at IS NULL FOR UPDATE`,
          [id],
        );
        if (!job) throw new ApiError(404, "job_not_found");
        if (job.owner_id === account) throw new ApiError(403, "own_job");
        if (
          job.moderation_status !== "published" ||
          job.closed_at ||
          !job.published_at ||
          (job.details.deadline &&
            job.details.deadline <
              new Date().toLocaleDateString("en-CA", {
                timeZone: "Asia/Ho_Chi_Minh",
              }))
        )
          throw new ApiError(409, "job_closed");
        await requireActiveMember(client, job.owner_id);
        await requireActiveMember(client, account);
        const values = applicationInput(input, job.details.screeningQuestions);
        const {
          rows: [candidate],
        } = await client.query(
          `SELECT a.id,a.full_name,a.email,a.phone,p.profile FROM public.alumni_accounts a JOIN public.alumni_cards c ON c.account_id=a.id
     LEFT JOIN public.career_profiles p ON p.account_id=a.id WHERE a.id=$1`,
          [account],
        );
        if (!candidate) throw new ApiError(403, "forbidden");
        const profile = candidate.profile ?? {};
        const snapshot = {
          fullName: text(
            input.fullName ?? profile.fullName ?? candidate.full_name,
            120,
          ),
          email: text(input.email ?? profile.email ?? candidate.email, 254),
          phone: text(input.phone ?? profile.phone ?? candidate.phone, 20),
          specialty: profile.specialty,
          experience: profile.experience,
          education: profile.education,
          skills: profile.skills,
          cohort: profile.cohort,
        };
        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(snapshot.email) ||
          !/^\+?[\d ()-]{9,20}$/.test(snapshot.phone)
        )
          throw new ApiError(400, "invalid_application");
        const {
          rows: [application],
        } = await client.query(
          `INSERT INTO public.career_applications(job_id,account_id,candidate,cv_name,cv_data,cv_mime,cover_letter,answers,consent_at)
     SELECT $1,$2,$3,name,data,mime_type,$5,$6,now() FROM public.career_cvs WHERE id=$4 AND account_id=$2 RETURNING id,submitted_at`,
          [id, account, snapshot, cvId, values.coverLetter, values.answers],
        );
        if (!application) throw new ApiError(404, "cv_not_found");
        await careerHistory(client, application.id, account, null, "pending");
        await careerAudit(
          client,
          account,
          "apply",
          "application",
          application.id,
        );
        await careerNotify(
          client,
          account,
          `applied:${application.id}`,
          "Ứng tuyển thành công",
          job.title,
          "/career?tab=history",
        );
        await careerNotify(
          client,
          job.owner_id,
          `candidate:${application.id}`,
          "Có hồ sơ ứng tuyển mới",
          job.title,
          `/career/received/${id}`,
        );
        return application;
      }).catch((error) => {
        if (error?.code === "23505") throw new ApiError(409, "already_applied");
        throw error;
      });
    },
    async history(account: string) {
      return (
        await pool.query(
          `SELECT a.id,a.job_id,j.title,j.company,a.cv_name,a.submitted_at,a.status,a.status_updated_at,a.interview_at,a.contact_url,'' AS recruiter_note,
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id',h.id,'status',h.status,'previous_status',h.previous_status,'created_at',h.created_at,'note',h.note) ORDER BY h.id)
      FROM public.career_application_histories h WHERE h.application_id=a.id),'[]') AS history,
    COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.starts_at) FROM public.career_interviews i WHERE i.application_id=a.id),'[]') AS interviews
    FROM public.career_applications a JOIN public.career_jobs j ON j.id=a.job_id WHERE a.account_id=$1 ORDER BY a.submitted_at DESC,a.id`,
          [account],
        )
      ).rows;
    },
    async jobApplications(account: string, id: string) {
      return tx(pool, async (client) => {
        const job = await requireJobOwner(client, account, id);
        const { rows } = await client.query(
          `SELECT a.id,a.candidate,a.cv_name,a.submitted_at,a.status,a.status_updated_at,a.interview_at,a.recruiter_note,a.contact_url,a.cover_letter,a.answers,
     (SELECT COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]') FROM public.career_application_histories h WHERE h.application_id=a.id) AS history,
     (SELECT COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.created_at),'[]') FROM public.career_application_notes n WHERE n.application_id=a.id) AS notes
     ,(SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.starts_at),'[]') FROM public.career_interviews i WHERE i.application_id=a.id) AS interviews
     FROM public.career_applications a WHERE a.job_id=$1 ORDER BY a.submitted_at DESC,a.id`,
          [id],
        );
        return {
          title: job.title,
          applications: rows.map((row) => ({
            ...row,
            allowed_statuses: (applicationTransitions[row.status] ?? []).filter(
              (status) => status !== "withdrawn",
            ),
          })),
        };
      });
    },
    async updateApplication(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const status = text(input.status, 20),
        internal = text(input.recruiter_note, 1500, false),
        publicMessage = text(input.public_message, 1500, false),
        contact = text(input.contact_url, 300, false);
      if (
        contact &&
        !/^https:\/\/[^\s]+$|^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
      )
        throw new ApiError(400, "invalid_application");
      return tx(pool, async (client) => {
        const application = await requireApplicationOwner(client, account, id);
        assertApplicationTransition(application.status, status);
        const date = text(input.interview_at, 40, false);
        if (
          status === "interview" &&
          (!date || !Number.isFinite(Date.parse(date)))
        )
          throw new ApiError(400, "invalid_application");
        await client.query(
          "UPDATE public.career_applications SET status=$2,status_updated_at=now(),interview_at=$3,recruiter_note=$4,contact_url=$5 WHERE id=$1",
          [
            id,
            status,
            status === "interview"
              ? new Date(date).toISOString()
              : application.interview_at,
            internal,
            contact,
          ],
        );
        await careerHistory(
          client,
          id,
          account,
          application.status,
          status,
          publicMessage,
        );
        await careerAudit(
          client,
          account,
          "application_status",
          "application",
          id,
          { previous: application.status, status },
        );
        await careerNotify(
          client,
          application.account_id,
          `status:${id}:${status}:${Date.now()}`,
          "Tiến độ ứng tuyển đã cập nhật",
          `${application.title}${publicMessage ? ` · ${publicMessage}` : ""}`,
          "/career?tab=history",
        );
        return { id, status };
      });
    },
    async applicationNote(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const body = text(input.body, 2000);
      return tx(pool, async (client) => {
        await requireApplicationOwner(client, account, id);
        const {
          rows: [note],
        } = await client.query(
          "INSERT INTO public.career_application_notes(application_id,author_id,body,starred) VALUES($1,$2,$3,$4) RETURNING id,created_at",
          [id, account, body, input.starred === true],
        );
        await careerAudit(client, account, "internal_note", "application", id);
        return note;
      });
    },
    async scheduleInterview(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const starts = text(input.starts_at, 40),
        mode = text(input.mode, 10),
        location = text(input.location, 500),
        contact = text(input.contact, 300),
        message = text(input.message, 2000),
        preparation = text(input.preparation, 1500, false);
      if (
        !["onsite", "online"].includes(mode) ||
        !Number.isFinite(Date.parse(starts)) ||
        Date.parse(starts) <= Date.now() ||
        (mode === "online" && !/^https:\/\/[^\s]+$/.test(location))
      )
        throw new ApiError(400, "invalid_interview");
      return tx(pool, async (client) => {
        const a = await requireApplicationOwner(client, account, id);
        if (
          !["viewed", "reviewing", "screened", "interview"].includes(a.status)
        )
          throw new ApiError(409, "invalid_application_transition");
        const interviewId = input.id;
        const {
          rows: [interview],
        } = interviewId
          ? await client.query(
              `UPDATE public.career_interviews SET starts_at=$3,mode=$4,location=$5,contact=$6,message=$7,preparation=$8,response='pending',response_note='',updated_at=now() WHERE id=$1 AND application_id=$2 RETURNING *`,
              [
                text(interviewId, 36),
                id,
                new Date(starts).toISOString(),
                mode,
                location,
                contact,
                message,
                preparation,
              ],
            )
          : await client.query(
              `INSERT INTO public.career_interviews(application_id,starts_at,mode,location,contact,message,preparation) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
              [
                id,
                new Date(starts).toISOString(),
                mode,
                location,
                contact,
                message,
                preparation,
              ],
            );
        if (!interview) throw new ApiError(404, "interview_not_found");
        await client.query(
          "UPDATE public.career_applications SET status='interview',status_updated_at=now(),interview_at=$2 WHERE id=$1",
          [id, starts],
        );
        await careerHistory(
          client,
          id,
          account,
          a.status,
          "interview",
          interviewId
            ? "Lịch phỏng vấn được cập nhật"
            : "Nhà tuyển dụng mời phỏng vấn",
        );
        await careerNotify(
          client,
          a.account_id,
          `interview:${interview.id}:${interview.updated_at.toISOString()}`,
          interviewId ? "Lịch phỏng vấn thay đổi" : "Lời mời phỏng vấn",
          message,
          "/career?tab=history",
        );
        await careerAudit(
          client,
          account,
          "schedule_interview",
          "application",
          id,
        );
        return interview;
      });
    },
    async respondInterview(
      account: string,
      id: string,
      input: Record<string, unknown>,
    ) {
      const response = text(input.response, 20),
        note = text(input.note, 1500, response === "reschedule");
      if (
        !["accepted", "declined", "reschedule", "cancelled"].includes(response)
      )
        throw new ApiError(400, "invalid_interview");
      const responseLabel = (
        {
          accepted: "Đã xác nhận tham gia phỏng vấn",
          declined: "Đã từ chối lịch phỏng vấn",
          reschedule: "Đề nghị đổi lịch phỏng vấn",
          cancelled: "Đã hủy lịch phỏng vấn",
        } as Record<string, string>
      )[response];
      return tx(pool, async (client) => {
        const {
          rows: [i],
        } = await client.query(
          `SELECT i.*,a.account_id,j.owner_id,j.id AS job_id FROM public.career_interviews i JOIN public.career_applications a ON a.id=i.application_id JOIN public.career_jobs j ON j.id=a.job_id WHERE i.id=$1 AND (a.account_id=$2 OR j.owner_id=$2) FOR UPDATE OF i`,
          [id, account],
        );
        if (
          !i ||
          (response === "cancelled"
            ? i.owner_id !== account
            : i.account_id !== account)
        )
          throw new ApiError(404, "interview_not_found");
        if (i.response === "cancelled" || i.starts_at.getTime() <= Date.now())
          throw new ApiError(409, "interview_closed");
        if (i.owner_id === account) {
          const a = await requireApplicationOwner(
            client,
            account,
            i.application_id,
          );
          if (a.status === "withdrawn")
            throw new ApiError(409, "invalid_application_transition");
        }
        if (i.response === response && i.response_note === note) return i;
        await client.query(
          "UPDATE public.career_interviews SET response=$2,response_note=$3,updated_at=now() WHERE id=$1",
          [id, response, note],
        );
        await careerHistory(
          client,
          i.application_id,
          account,
          null,
          "interview",
          `${responseLabel}${note ? ` · ${note}` : ""}`,
        );
        await careerNotify(
          client,
          account === i.account_id ? i.owner_id : i.account_id,
          `interview-response:${id}:${response}:${Date.now()}`,
          "Phản hồi lịch phỏng vấn",
          `${responseLabel}${note ? `. ${note}` : "."}`,
          account === i.account_id
            ? `/career/received/${i.job_id}`
            : "/career?tab=history",
        );
        await careerAudit(
          client,
          account,
          "interview_response",
          "interview",
          id,
          { response },
        );
        return { id, response };
      });
    },
  };
}
