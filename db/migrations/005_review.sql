-- AI drafts that an adjuster must approve (optionally edited) before the insured sees them. Idempotent.
create table if not exists ai_suggestions (
  id             uuid primary key default gen_random_uuid(),
  claim_id       uuid not null references claims(id) on delete cascade,
  kind           text not null check (kind in ('settlement', 'compliance', 'police_request', 'info_request')),
  status         text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'superseded')),
  ai_content     jsonb not null,  -- what ClaimPilot drafted
  content        jsonb,           -- what the adjuster published (may be edited)
  reviewed_by    text,
  review_reason  text,
  reviewed_at    timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists ai_suggestions_claim_idx on ai_suggestions(claim_id, status);
