ALTER TABLE public.community_post_versions
 ADD COLUMN audience text NOT NULL DEFAULT 'community' CHECK(audience IN ('community','connections','private')),
 ADD COLUMN scheduled_at timestamptz,
 ADD COLUMN extras jsonb NOT NULL DEFAULT '{}';
ALTER TABLE public.alumni_community_posts ADD COLUMN submission_key uuid;
CREATE UNIQUE INDEX community_submission_key ON public.alumni_community_posts(author_id,submission_key) WHERE submission_key IS NOT NULL;
ALTER TABLE public.community_media ADD COLUMN name text NOT NULL DEFAULT '';
ALTER TABLE public.community_media DROP CONSTRAINT community_media_check;
ALTER TABLE public.community_media ADD CONSTRAINT community_media_check CHECK (
 (mime IN ('image/jpeg','image/png','image/webp','image/gif') AND bytes<=10485760 AND duration IS NULL)
 OR (mime IN ('video/mp4','video/webm') AND bytes<=524288000 AND duration>0 AND duration<=600)
 OR (mime IN ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','text/plain') AND bytes<=10485760 AND duration IS NULL));
CREATE TABLE public.community_poll_votes (
 post_id uuid NOT NULL, revision integer NOT NULL, account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 choices integer[] NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(post_id,revision,account_id),
 FOREIGN KEY(post_id,revision) REFERENCES public.community_post_versions(post_id,revision)
);
CREATE TABLE public.community_post_drafts (
 account_id uuid PRIMARY KEY REFERENCES public.alumni_accounts(id),
 content jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.community_tag_deliveries (
 post_id uuid NOT NULL, revision integer NOT NULL, account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 PRIMARY KEY(post_id,revision,account_id),
 FOREIGN KEY(post_id,revision) REFERENCES public.community_post_versions(post_id,revision)
);
