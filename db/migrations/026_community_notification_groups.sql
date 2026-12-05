ALTER TABLE public.career_notifications ADD COLUMN actor_ids uuid[] NOT NULL DEFAULT '{}';
