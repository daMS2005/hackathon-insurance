-- Phone/voice intake (ElevenLabs agent, optionally on a Twilio number). Idempotent.

-- The amount is rarely known on the first call; it arrives later with the repair estimate.
alter table claims alter column amount_claimed drop not null;

-- One row per ElevenLabs conversation. policy_id is set only after the caller is verified,
-- so tools act on the verified policy, never on an id the model supplies.
create table if not exists voice_sessions (
  conversation_id   text primary key,
  caller_phone      text,
  policy_id         uuid references policies(id),
  claim_id          uuid references claims(id),
  verified_at       timestamptz,
  failed_attempts   int not null default 0,
  escalation_reason text,
  created_at        timestamptz not null default now()
);

create table if not exists webhook_receipts (
  provider    text not null,
  event_id    text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

alter table voice_sessions   enable row level security;
alter table webhook_receipts enable row level security;
