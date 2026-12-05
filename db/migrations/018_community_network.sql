-- Retain legacy data and application snapshots. Company tables are archived,
-- not dropped: no application route may depend on company membership anymore.
ALTER TABLE public.alumni_cards ADD COLUMN revoked_at timestamptz;
ALTER TABLE public.career_jobs ADD COLUMN pending_content jsonb,
 ADD COLUMN pending_status text CHECK(pending_status IN ('draft','pending','rejected')),
 ADD COLUMN pending_note text NOT NULL DEFAULT '';
UPDATE public.career_jobs j SET company=COALESCE(NULLIF(j.company,''),c.legal_name)
 FROM public.career_companies c WHERE j.company_id=c.id;
ALTER TABLE public.alumni_community_posts DROP CONSTRAINT alumni_community_posts_status_check;
ALTER TABLE public.alumni_community_posts ADD CONSTRAINT alumni_community_posts_status_check
 CHECK(status IN ('pending','visible','hidden','rejected'));
ALTER TABLE public.alumni_community_posts ADD COLUMN deleted_at timestamptz,
 ADD COLUMN published_at timestamptz, ADD COLUMN revision integer NOT NULL DEFAULT 1,
 ADD COLUMN published_revision integer, ADD COLUMN decision_note text NOT NULL DEFAULT '';
CREATE TABLE public.community_post_versions (
 post_id uuid NOT NULL REFERENCES public.alumni_community_posts(id), revision integer NOT NULL,
 body text NOT NULL, topic text NOT NULL CHECK(topic IN ('intro','career')),
 links jsonb NOT NULL DEFAULT '[]', media_ids uuid[] NOT NULL DEFAULT '{}',
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz, reviewed_by text, PRIMARY KEY(post_id,revision)
);
INSERT INTO public.community_post_versions(post_id,revision,body,topic,status)
 SELECT id,1,body,topic,CASE WHEN status='visible' THEN 'approved' ELSE 'pending' END
 FROM public.alumni_community_posts;
UPDATE public.alumni_community_posts SET published_at=COALESCE(moderated_at,created_at),published_revision=1 WHERE status='visible';
CREATE INDEX community_posts_feed_idx ON public.alumni_community_posts(published_at DESC,id) WHERE status='visible' AND deleted_at IS NULL;
CREATE TABLE public.community_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 object_key text NOT NULL UNIQUE, mime text NOT NULL, bytes bigint NOT NULL CHECK(bytes>0),
 duration numeric, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((mime IN ('image/jpeg','image/png','image/webp') AND bytes<=10485760 AND duration IS NULL)
 OR (mime IN ('video/mp4','video/webm') AND bytes<=524288000 AND duration>0 AND duration<=600))
);
CREATE TABLE public.community_connections (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), requester_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 recipient_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(requester_id<>recipient_id)
);
CREATE UNIQUE INDEX community_connection_pair_idx ON public.community_connections
 (LEAST(requester_id,recipient_id),GREATEST(requester_id,recipient_id));
CREATE INDEX community_connection_recipient_idx ON public.community_connections(recipient_id,status);
CREATE TABLE public.community_follows (
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id), target_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id,target_id),CHECK(account_id<>target_id)
);
CREATE TABLE public.community_likes (
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id), post_id uuid NOT NULL REFERENCES public.alumni_community_posts(id),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id,post_id)
);
CREATE TABLE public.community_reposts (
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id), post_id uuid NOT NULL REFERENCES public.alumni_community_posts(id),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id,post_id)
);
CREATE TABLE public.community_comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), post_id uuid NOT NULL REFERENCES public.alumni_community_posts(id),
 author_id uuid NOT NULL REFERENCES public.alumni_accounts(id), parent_id uuid REFERENCES public.community_comments(id),
 body text NOT NULL, edited_at timestamptz, deleted_at timestamptz, hidden_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_comments_post_idx ON public.community_comments(post_id,created_at,id);
CREATE TABLE public.community_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), reporter_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 post_id uuid REFERENCES public.alumni_community_posts(id), comment_id uuid REFERENCES public.community_comments(id),
 reason text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','resolved','dismissed')),
 note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), reviewed_by text, reviewed_at timestamptz,
 CHECK((post_id IS NULL)<>(comment_id IS NULL))
);
CREATE UNIQUE INDEX community_report_post_idx ON public.community_reports(reporter_id,post_id) WHERE status='pending';
CREATE UNIQUE INDEX community_report_comment_idx ON public.community_reports(reporter_id,comment_id) WHERE status='pending';
ALTER TABLE public.career_email_outbox ADD COLUMN attempts integer NOT NULL DEFAULT 0,
 ADD COLUMN next_attempt_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN sent_at timestamptz;
CREATE INDEX career_email_due_idx ON public.career_email_outbox(next_attempt_at) WHERE status='pending';
