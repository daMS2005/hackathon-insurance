# Phone line: ElevenLabs agent + Twilio number

A caller dials the Twilio number (or uses the ElevenLabs browser widget). The ElevenLabs agent talks to them
and calls our API through server tools (`api/voice.py`). The claim it creates shows up in `GET /claims` like any other.
After the call, ElevenLabs posts the transcript to our webhook and we attach it to the claim's timeline.

```
caller ── Twilio number ──> ElevenLabs agent ──(server tools)──> /voice/tools/*        ──> Postgres
                                         └──(post-call webhook)──> /voice/webhooks/elevenlabs
```

## 1. Expose the API over HTTPS

ElevenLabs must reach your API. Locally: `make api`, then a tunnel such as `cloudflared tunnel --url http://localhost:8000`
or `ngrok http 8000`. Call the resulting `https://…` URL `API` below. Apply the migration first: `make db` (adds `002_voice.sql`).

Put a random `VOICE_TOOL_SECRET` in `.env` (e.g. `openssl rand -hex 24`) and restart the API.

## 2. Create the agent (ElevenLabs → Agents → New agent, blank)

- **First message:** `Hi, this is ClaimPilot, an AI claims assistant. Before anything else: are you safe, and is anyone hurt?`
- **System prompt:** paste the block below.
- **Secrets** (agent settings → Secrets): create `voice_tool_secret` with the same value as `VOICE_TOOL_SECRET`.

```text
You are ClaimPilot, an AI auto insurance claims assistant on a phone call. Say you are an AI.
The current time (UTC) is {{system__time_utc}}.
Start by asking whether the caller is safe and whether anyone is injured. If anyone is hurt or in danger,
tell them to call 911 now and do not continue intake until they confirm they are safe.
Before discussing any policy or claim, call verify_caller with the policy number and the full name on the policy.
If it fails, ask them to repeat; after it says too many attempts, offer escalate_to_human.
Collect one question at a time: date of the accident, where it happened, what happened, whether anyone was injured,
whether police attended. Unknown answers are fine; never invent facts. Read the facts back, then call create_claim.
Give the claim number back slowly, character by character.
Then, only if it is safe, suggest: photos of all vehicles and the scene, the other driver's name, plate and insurer,
witness contacts, the police report number if police attended, and a repair estimate. Never ask them to stand in traffic
or confront anyone. Say a secure upload link will be available in the ClaimPilot portal; do not claim you sent a text or email.
Never determine fault, promise coverage, give legal advice or approve payment. Never ask for SSNs or card numbers.
If a tool fails, say so and offer escalate_to_human; never pretend it worked.
```

## 3. Add the server tools (agent → Tools → Add tool → Webhook)

For every tool: method `POST`, URL `API/voice/tools/<name>`, header `X-Voice-Tool-Secret` of type **Secret** → `voice_tool_secret`.
Every tool also gets these two body parameters, filled from **dynamic variables** (not by the LLM):

| Param | Type | Dynamic variable |
|---|---|---|
| `conversation_id` | string | `system__conversation_id` |
| `caller_phone` | string | `system__caller_id` |

LLM-filled parameters (put the description in "LLM Prompt"):

| Tool | Description | Parameters |
|---|---|---|
| `verify_caller` | Verify the caller before sharing policy or claim info. | `policy_number` (string, req), `full_name` (string, req) |
| `create_claim` | Open a new collision claim for the verified caller. Call once. | `incident_date` (string `YYYY-MM-DD`, req), `description` (string, req: what happened), `location` (string), `injuries` (string), `police_attended` (boolean) |
| `get_claim_status` | Look up the verified caller's claims. | `claim_number` (string, optional) |
| `escalate_to_human` | Hand off to a human adjuster. | `reason` (string, req) |

The caller's policy comes from the verified session (`voice_sessions`), never from a model-supplied id, so a caller
can only create or read claims on the policy they verified. Demo verification is policy number + name: synthetic, not production-grade.

## 4. Post-call webhook (ElevenLabs → Agents settings → Webhooks)

Create a webhook to `API/voice/webhooks/elevenlabs`, enable **transcription** events for the agent, and put the secret it
shows into `.env` as `ELEVENLABS_WEBHOOK_SECRET`. We verify `ElevenLabs-Signature` (HMAC-SHA256, 30 min tolerance) and
ignore repeat deliveries of the same conversation.

## 5. Phone number (Twilio)

1. In Twilio, buy a voice-capable number. Trial accounts only accept inbound calls from **verified** numbers: verify the phone
   you will demo from (Twilio → Verified Caller IDs). ElevenLabs' help center says a paid Twilio account is needed; check yours.
2. Create a Twilio API key (Account → API keys), or use the Account SID + Auth Token.
3. ElevenLabs → Phone Numbers → Import number → Twilio: label, the number, SID, token. ElevenLabs configures Twilio itself.
4. Pick this agent as the number's inbound agent. Call the number.

Browser fallback (no Twilio needed): the agent's "Test AI agent" button, or the widget embed
`<elevenlabs-convai agent-id="…"></elevenlabs-convai>` with `<script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async></script>`
(widgets need a public agent; restrict it with the agent's host allowlist).

## Demo script

Call and say: policy **AUTO-1001**, name **Ana Torres** (seed data). Report a collision today in Brooklyn, no injuries,
police attended. The new claim appears in `GET /claims` with status `submitted`; its events show `phone_fnol` and, a few
seconds after hanging up, `call_transcript`.
