-- Extend the existing career tables; retain CV/application snapshots and legacy rows.
CREATE TABLE public.career_companies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tax_code text NOT NULL UNIQUE,
 legal_name text NOT NULL, brand_name text NOT NULL DEFAULT '', industry text NOT NULL,
 size text NOT NULL DEFAULT '', address text NOT NULL, website text NOT NULL DEFAULT '',
 description text NOT NULL DEFAULT '', logo text NOT NULL DEFAULT '', cover text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('unverified','pending','needs_changes','verified','rejected','suspended')),
 review_note text NOT NULL DEFAULT '', created_by uuid NOT NULL REFERENCES public.alumni_accounts(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_company_members (
 company_id uuid NOT NULL REFERENCES public.career_companies(id), account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 representative jsonb NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','suspended')),
 review_note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(company_id,account_id)
);
CREATE TABLE public.career_company_followers (
 company_id uuid NOT NULL REFERENCES public.career_companies(id), account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 notify boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(company_id,account_id)
);
ALTER TABLE public.career_jobs ADD COLUMN company_id uuid REFERENCES public.career_companies(id),
 ADD COLUMN moderation_status text NOT NULL DEFAULT 'draft' CHECK(moderation_status IN ('draft','pending','needs_changes','published','hidden','rejected','suspended')),
 ADD COLUMN review_note text NOT NULL DEFAULT '', ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
 ADD COLUMN deleted_at timestamptz;
-- Published legacy records need review, rather than pretending they have been verified.
UPDATE public.career_jobs SET moderation_status=CASE WHEN published_at IS NULL THEN 'draft' ELSE 'pending' END;
CREATE INDEX career_jobs_search_idx ON public.career_jobs(company_id,moderation_status,published_at DESC) WHERE deleted_at IS NULL;
CREATE TABLE public.career_catalogs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK(kind IN ('category','location','education','industry')),
 name text NOT NULL, parent_id uuid REFERENCES public.career_catalogs(id), active boolean NOT NULL DEFAULT true,
 UNIQUE(kind,name)
);
CREATE TABLE public.career_saved_jobs (
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id), job_id uuid NOT NULL REFERENCES public.career_jobs(id),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id,job_id)
);
CREATE TABLE public.career_saved_searches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 filters jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX career_saved_searches_account_idx ON public.career_saved_searches(account_id,created_at DESC);
CREATE TABLE public.career_job_views (
 job_id uuid NOT NULL REFERENCES public.career_jobs(id), account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 viewed_on date NOT NULL DEFAULT CURRENT_DATE, PRIMARY KEY(job_id,account_id,viewed_on)
);
ALTER TABLE public.career_cvs ADD COLUMN mime_type text NOT NULL DEFAULT 'application/pdf', ADD COLUMN is_default boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX career_default_cv_idx ON public.career_cvs(account_id) WHERE is_default;
ALTER TABLE public.career_applications DROP CONSTRAINT career_applications_status_check;
ALTER TABLE public.career_applications ADD CONSTRAINT career_applications_status_check CHECK(status IN ('pending','viewed','reviewing','screened','interview','interviewed','offered','accepted','rejected','withdrawn'));
ALTER TABLE public.career_applications ADD COLUMN cover_letter text NOT NULL DEFAULT '',
 ADD COLUMN answers jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN consent_at timestamptz,
 ADD COLUMN cv_mime text NOT NULL DEFAULT 'application/pdf';
CREATE TABLE public.career_application_histories (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, application_id uuid NOT NULL REFERENCES public.career_applications(id),
 actor_id text NOT NULL, previous_status text, status text NOT NULL, note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX career_application_history_idx ON public.career_application_histories(application_id,created_at);
CREATE TABLE public.career_application_notes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), application_id uuid NOT NULL REFERENCES public.career_applications(id),
 author_id uuid NOT NULL REFERENCES public.alumni_accounts(id), body text NOT NULL, starred boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_interviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), application_id uuid NOT NULL REFERENCES public.career_applications(id),
 starts_at timestamptz NOT NULL, mode text NOT NULL CHECK(mode IN ('online','onsite')), location text NOT NULL,
 contact text NOT NULL, message text NOT NULL, preparation text NOT NULL DEFAULT '',
 response text NOT NULL DEFAULT 'pending' CHECK(response IN ('pending','accepted','declined','reschedule','cancelled')),
 response_note text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL REFERENCES public.career_jobs(id),
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id), reason text NOT NULL, description text NOT NULL,
 evidence text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','investigating','resolved','dismissed')),
 result text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX career_report_pending_idx ON public.career_reports(job_id,account_id) WHERE status IN ('pending','investigating');
CREATE TABLE public.career_notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 event_key text NOT NULL, title text NOT NULL, body text NOT NULL, href text NOT NULL,
 read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(account_id,event_key)
);
CREATE INDEX career_notifications_account_idx ON public.career_notifications(account_id,created_at DESC);
CREATE TABLE public.career_email_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), notification_id uuid NOT NULL UNIQUE REFERENCES public.career_notifications(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','failed')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_audit_logs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor_id text NOT NULL, action text NOT NULL,
 entity_type text NOT NULL, entity_id text NOT NULL, detail jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_private_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES public.career_companies(id),
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id), name text NOT NULL,
 data bytea NOT NULL CHECK(octet_length(data) BETWEEN 1 AND 5242880), created_at timestamptz NOT NULL DEFAULT now()
);
