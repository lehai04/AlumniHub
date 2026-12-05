-- Bổ sung tiến độ; giữ nguyên CV và thông tin đã chụp tại thời điểm ứng tuyển.
ALTER TABLE public.career_applications
  ADD COLUMN status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','viewed','interview','accepted','rejected')),
  ADD COLUMN status_updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN interview_at timestamptz,
  ADD COLUMN recruiter_note text NOT NULL DEFAULT '',
  ADD COLUMN contact_url text NOT NULL DEFAULT '';

CREATE TABLE public.career_alerts (
  account_id uuid PRIMARY KEY REFERENCES public.alumni_accounts(id),
  preferences jsonb NOT NULL DEFAULT '{"keyword":"","location":"","mode":"","frequency":"daily"}',
  read_ids text[] NOT NULL DEFAULT '{}'
);
