ALTER TABLE public.community_likes ADD COLUMN reaction text NOT NULL DEFAULT 'like'
 CHECK (reaction IN ('like','love','care','haha','wow','sad','angry'));
ALTER TABLE public.alumni_community_posts ADD COLUMN comments_closed boolean NOT NULL DEFAULT false,
 ADD COLUMN original_post_id uuid REFERENCES public.alumni_community_posts(id);
ALTER TABLE public.community_comments ADD COLUMN media_ids uuid[] NOT NULL DEFAULT '{}',
 ADD COLUMN mentioned_ids uuid[] NOT NULL DEFAULT '{}';
CREATE TABLE public.community_comment_likes (
 comment_id uuid NOT NULL REFERENCES public.community_comments(id),
 account_id uuid NOT NULL REFERENCES public.alumni_accounts(id),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(comment_id,account_id)
);
CREATE INDEX community_comments_parent_idx ON public.community_comments(parent_id,created_at,id);
CREATE INDEX community_quotes_original_idx ON public.alumni_community_posts(original_post_id) WHERE deleted_at IS NULL;
