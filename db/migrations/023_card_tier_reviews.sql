ALTER TABLE public.alumni_role_requests
  ADD COLUMN confirmed_by text,
  ADD COLUMN confirmed_at timestamptz,
  ADD COLUMN confirming_unit text,
  ADD COLUMN confirmation_note text,
  ADD COLUMN university_reference text,
  ADD COLUMN review_due_at timestamptz,
  ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK (revision > 0);

-- Hạng cũ tiếp tục có hiệu lực; mốc này chỉ nhắc rà soát, không tự hạ hạng.
UPDATE public.alumni_role_requests
SET review_due_at = COALESCE(reviewed_at, created_at) + interval '12 months'
WHERE status = 'approved' AND ended_at IS NULL;

CREATE INDEX alumni_role_review_due_idx ON public.alumni_role_requests(review_due_at)
WHERE status = 'approved' AND ended_at IS NULL;

CREATE TABLE public.alumni_role_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.alumni_role_requests(id),
  action text NOT NULL CHECK (action IN ('confirm','approve','reject','renew','end')),
  actor text NOT NULL,
  note text NOT NULL,
  unit text,
  university_reference text,
  review_due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX alumni_role_history_request_idx ON public.alumni_role_history(request_id,id);
