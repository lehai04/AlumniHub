CREATE TABLE public.giving_units (
  account_id text PRIMARY KEY,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE public.giving_campaigns (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL REFERENCES public.giving_units(account_id),
  unit_name text NOT NULL,
  content jsonb NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending','changes','published','closed')),
  revision integer NOT NULL DEFAULT 1,
  review_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX giving_campaign_status_idx ON public.giving_campaigns(status,created_at);
CREATE INDEX giving_campaign_owner_idx ON public.giving_campaigns(owner_id,created_at);
CREATE TABLE public.giving_documents (
  id uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.giving_campaigns(id),
  name text NOT NULL,
  data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 10485760)
);
CREATE INDEX giving_documents_campaign_idx ON public.giving_documents(campaign_id);

CREATE TABLE public.giving_registrations (
  id uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.giving_campaigns(id),
  account_id text NOT NULL,
  details jsonb NOT NULL,
  status text NOT NULL DEFAULT 'registered' CHECK (status IN ('registered','reported','received','cancelled')),
  received_amount bigint NOT NULL DEFAULT 0 CHECK (received_amount >= 0),
  receipt_note text NOT NULL DEFAULT '',
  received_by text,
  received_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(campaign_id,account_id)
);
CREATE TABLE public.alumni_engagement_points (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id text NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.giving_campaigns(id),
  registration_id uuid NOT NULL UNIQUE REFERENCES public.giving_registrations(id),
  points integer NOT NULL CHECK (points = 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_id,campaign_id)
);
CREATE INDEX giving_registrations_account_idx ON public.giving_registrations(account_id,created_at);
CREATE TABLE public.giving_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.giving_campaigns(id),
  actor text NOT NULL,
  action text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
