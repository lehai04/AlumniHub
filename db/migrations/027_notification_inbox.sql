ALTER TABLE public.career_notifications ADD COLUMN deleted_at timestamptz;
ALTER TABLE public.alumni_accounts ADD COLUMN notification_preferences jsonb NOT NULL
  DEFAULT '{"interactions":true,"system":true}'::jsonb;
CREATE INDEX career_notifications_inbox_idx ON public.career_notifications(account_id,created_at DESC,id DESC)
  WHERE deleted_at IS NULL;
