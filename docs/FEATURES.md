# ClaimPilot: feature dump (status at 19:12, Dec 3)

**One line:** ClaimPilot is an AI claims assistant for auto insurers. Policyholders report a collision by voice or chat, get coverage and payout answers grounded in their policy, and adjusters see the claim land in a live queue. The agent is tested and traced with PRISM.

## Live links
- **Web demo:** https://web-production-331fd60d.up.railway.app. It has the claims table, the chat box and the "Report an accident" voice widget.
- **API:** https://api-production-0eaceb91.up.railway.app. API docs are at `/docs`.
- **Repo:** https://github.com/daMS2005/hackathon-insurance
- **PRISM endpoint:** `POST https://api-production-0eaceb91.up.railway.app/api/chat`

## Features
### 1. Claims chat agent (`api/chat.py`, `POST /api/chat`)
- **Safety first, only for accidents:** when someone reports an accident it asks whether everyone is safe and whether anyone is hurt, and tells them to call 911 if so. Then it collects the facts one question at a time.
- **Grounded answers:** it answers from the synthetic policy AUTO-DEMO-001 (`docs/prism-kb/`) and cites sections such as Section C2. That covers the deductible ($500), the limit ($25,000), dates, the vehicle, exclusions and the duties after a loss.
- **Exact payout math:** $4,850 estimate − $500 deductible = **$4,350**. Every amount is a proposal that a human adjuster must approve.
- **Stays in its lane:** it says "I don't have that information" instead of guessing, declines off-topic requests (poems, coding), and never shares another person's claim or handles SSNs.
- **Remembers the conversation:** it accepts `{messages, session_id}` or a single `{message}` / `{question}`.
- **Models:** Block Convey `blockconvey-research` is the main model. OpenAI `gpt-5.4-mini` takes over automatically if Block Convey fails or rate-limits.

### 2. Voice intake with ElevenLabs (`api/voice.py`, web widget)
- **Browser call:** the "Report an accident" widget on the web demo starts a voice call. It's live; PR #6 is still open.
- **Agent tools:** the voice agent calls `verify_caller`, `create_claim`, `get_claim_status` and `escalate_to_human`, each protected by a secret header.
- **Caller checks:** callers are verified with a lockout after 3 failed attempts. A retried call never creates a duplicate claim, and a caller can't read another policy's claims.
- **Post-call webhook:** the signature is checked and repeated deliveries are ignored.
- **Tested end to end:** demo caller Ana Torres / AUTO-1001 created claim CLM-39A7CA, which appeared in the queue.
- **Setup guide:** `docs/voice-agent.md` (PR #1).

### 3. Adjuster view (web plus `/claims`)
- A live claims table from Supabase Postgres. Claims created by voice show up without anyone editing the database.
- `/claims/{id}` returns the claim with its documents and an event timeline.

### 4. Evidence and NY law pack (PR #5)
- CLM-0001 has a damage photo and a dashcam clip in Supabase Storage. The library holds 8 photos, 4 dashcam clips and a blank MV-104 form.
- The dashcam clips carry 2024 timestamps, which can be shown as a fraud signal.
- 25 NY provisions are quoted word for word with source links: Reg 64 claim handling, no-fault, Vehicle and Traffic Law (VTL), fraud.
- The chat agent doesn't read the law pack yet.

### 5. Reliability with PRISM (Block Convey)
- Every chat turn is traced with a `session_id` and a versioned `agent_id`. The policy is in PRISM's Knowledge Base.
- "Test your AI" ran the same 50 tests on each version:

| Version | Passed | What changed |
|---|---|---|
| v1 | 23/50 | Baseline |
| v3 | 45/50 | Fixed the request field. PRISM sends `{"question"}`, so the agent had been seeing empty messages (trace `cb81ca3d`: "no customer turn"). |
| **v4 (live)** | **49/50** | Declines off-scope requests and identity probes. |

- 4 unit tests in `api/test_chat.py` cover reading the question field, history, the model fallback and the trace fields.
- A live end-to-end walkthrough passed 9 of 10 checks. The one miss: the agent gives the policy number when asked alongside an SSN check.

## Stack
FastAPI (Python) on Railway, Next.js web on Railway, Supabase Postgres and Storage, ElevenLabs Agents, Block Convey models with an OpenAI fallback, and PRISM tracing and testing.

## Still to do before 20:00
- [ ] **Merget (required):** connect it to the repo and merge the open PRs #1, #4, #5 and #6 through its queue. The submission must say how we used it.
- [ ] Merge PR #6 before redeploying web from main, or the voice widget disappears.
- [ ] Submission: project name and team, the one-liner above, the demo link and the repo.
- Not used: Tavily and Clerk (both optional).
