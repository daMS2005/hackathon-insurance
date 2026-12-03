-- Core claims-processing schema. Idempotent: safe to re-run against the shared DB.

create table if not exists customers (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null,
  email       text unique not null,
  phone       text,
  created_at  timestamptz not null default now()
);

create table if not exists policies (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references customers(id) on delete cascade,
  policy_number  text unique not null,
  product        text not null check (product in ('auto', 'home', 'health', 'travel')),
  coverage_limit numeric(12,2) not null,
  deductible     numeric(12,2) not null default 0,
  premium        numeric(12,2) not null,
  starts_on      date not null,
  ends_on        date not null,
  status         text not null default 'active' check (status in ('active', 'lapsed', 'cancelled')),
  created_at     timestamptz not null default now()
);

create table if not exists claims (
  id               uuid primary key default gen_random_uuid(),
  policy_id        uuid not null references policies(id) on delete cascade,
  claim_number     text unique not null,
  incident_date    date not null,
  description      text not null,
  amount_claimed   numeric(12,2) not null,
  amount_approved  numeric(12,2),
  status           text not null default 'submitted'
                   check (status in ('submitted', 'under_review', 'needs_info', 'approved', 'denied', 'paid')),
  fraud_score      real check (fraud_score between 0 and 1),
  ai_summary       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists claim_documents (
  id            uuid primary key default gen_random_uuid(),
  claim_id      uuid not null references claims(id) on delete cascade,
  storage_path  text not null,           -- path in the Supabase "claim-documents" bucket
  kind          text not null,           -- e.g. photo, invoice, police_report, medical_record
  extracted     jsonb,                   -- fields pulled out by the AI pipeline
  created_at    timestamptz not null default now()
);

-- Timeline / audit log for a claim: status changes, notes, AI decisions.
create table if not exists claim_events (
  id          uuid primary key default gen_random_uuid(),
  claim_id    uuid not null references claims(id) on delete cascade,
  actor       text not null,             -- 'customer', 'adjuster', 'ai', 'system'
  event_type  text not null,             -- e.g. status_change, note, document_added
  payload     jsonb not null default '{}',
  created_at  timestamptz not null default now()
);

create index if not exists claims_policy_id_idx on claims(policy_id);
create index if not exists claims_status_idx on claims(status);
create index if not exists claim_documents_claim_id_idx on claim_documents(claim_id);
create index if not exists claim_events_claim_id_idx on claim_events(claim_id, created_at);

-- Supabase exposes the public schema to the browser anon key. RLS with no policies
-- blocks that; the API connects with DATABASE_URL and is unaffected.
alter table customers       enable row level security;
alter table policies        enable row level security;
alter table claims          enable row level security;
alter table claim_documents enable row level security;
alter table claim_events    enable row level security;
