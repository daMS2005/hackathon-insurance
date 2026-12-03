"""Phone/voice intake: server tools and post-call webhook for the ElevenLabs agent (see docs/voice-agent.md)."""
import hashlib
import hmac
import json
import os
import secrets
import time
from datetime import date

from fastapi import APIRouter, Header, HTTPException, Request
from psycopg.types.json import Jsonb
from pydantic import BaseModel

from main import db

router = APIRouter(prefix="/voice")
MAX_ATTEMPTS = 3


class Call(BaseModel):
    conversation_id: str  # injected by ElevenLabs from a system dynamic variable, not chosen by the model
    caller_phone: str | None = None


class Verify(Call):
    policy_number: str
    full_name: str


class NewClaim(Call):
    incident_date: date
    description: str
    location: str | None = None
    injuries: str | None = None
    police_attended: bool | None = None


class Status(Call):
    claim_number: str | None = None


class Escalate(Call):
    reason: str


def check_secret(secret: str | None):
    expected = os.getenv("VOICE_TOOL_SECRET")
    if not expected or not secret or not hmac.compare_digest(secret, expected):
        raise HTTPException(401, "bad tool secret")


def verified_session(conn, conversation_id: str):
    s = conn.execute(
        "select * from voice_sessions where conversation_id = %s and verified_at is not null", (conversation_id,)
    ).fetchone()
    if not s:
        raise HTTPException(403, "caller not verified; call verify_caller first")
    return s


@router.post("/tools/verify_caller")
def verify_caller(body: Verify, x_voice_tool_secret: str | None = Header(None)):
    """Demo verification: policy number + name on the policy. Synthetic, not production-grade."""
    check_secret(x_voice_tool_secret)
    with db() as conn:
        s = conn.execute(
            """insert into voice_sessions (conversation_id, caller_phone) values (%s, %s)
               on conflict (conversation_id) do update set caller_phone = coalesce(excluded.caller_phone, voice_sessions.caller_phone)
               returning *""",
            (body.conversation_id, body.caller_phone),
        ).fetchone()
        if s["failed_attempts"] >= MAX_ATTEMPTS:
            return {"verified": False, "message": "Too many attempts. Offer to transfer to a human (escalate_to_human)."}
        p = conn.execute(
            """select p.*, cu.full_name from policies p join customers cu on cu.id = p.customer_id
               where upper(p.policy_number) = upper(%s) and lower(cu.full_name) = lower(%s)""",
            (body.policy_number.strip().replace(" ", ""), " ".join(body.full_name.split())),
        ).fetchone()
        if not p:
            conn.execute("update voice_sessions set failed_attempts = failed_attempts + 1 where conversation_id = %s",
                         (body.conversation_id,))
            return {"verified": False, "message": "Policy number and name did not match. Ask the caller to repeat them."}
        conn.execute("update voice_sessions set policy_id = %s, verified_at = now() where conversation_id = %s",
                     (p["id"], body.conversation_id))
        return {
            "verified": True,
            "verification": "synthetic demo check (policy number + name)",
            "policy": {
                "policy_number": "****" + p["policy_number"][-4:],
                "product": p["product"],
                "status": p["status"],
                "active_from": str(p["starts_on"]),
                "active_to": str(p["ends_on"]),
            },
        }


@router.post("/tools/create_claim")
def create_claim(body: NewClaim, x_voice_tool_secret: str | None = Header(None)):
    check_secret(x_voice_tool_secret)
    with db() as conn:
        s = verified_session(conn, body.conversation_id)
        if s["claim_id"]:  # the model retried; one call creates one claim
            c = conn.execute("select claim_number, status from claims where id = %s", (s["claim_id"],)).fetchone()
            return {"claim_number": c["claim_number"], "status": c["status"], "already_created": True}
        c = conn.execute(
            """insert into claims (policy_id, claim_number, incident_date, description, status)
               values (%s, %s, %s, %s, 'submitted') returning id, claim_number, status""",
            (s["policy_id"], f"CLM-{secrets.token_hex(3).upper()}", body.incident_date, body.description),
        ).fetchone()
        facts = body.model_dump(exclude={"conversation_id", "caller_phone", "incident_date", "description"})
        conn.execute(
            "insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'customer', 'phone_fnol', %s)",
            (c["id"], Jsonb({**facts, "conversation_id": body.conversation_id})),
        )
        conn.execute("update voice_sessions set claim_id = %s where conversation_id = %s", (c["id"], body.conversation_id))
        return {"claim_number": c["claim_number"], "status": c["status"]}


@router.post("/tools/get_claim_status")
def get_claim_status(body: Status, x_voice_tool_secret: str | None = Header(None)):
    check_secret(x_voice_tool_secret)
    with db() as conn:
        s = verified_session(conn, body.conversation_id)
        rows = conn.execute(
            """select claim_number, incident_date, status, amount_approved from claims
               where policy_id = %s and (%s::text is null or upper(claim_number) = upper(%s))
               order by created_at desc limit 5""",
            (s["policy_id"], body.claim_number, body.claim_number),
        ).fetchall()
        return {"claims": [{**r, "incident_date": str(r["incident_date"]),
                            "amount_approved": r["amount_approved"] and float(r["amount_approved"])} for r in rows]}


@router.post("/tools/escalate_to_human")
def escalate_to_human(body: Escalate, x_voice_tool_secret: str | None = Header(None)):
    check_secret(x_voice_tool_secret)
    with db() as conn:
        s = conn.execute(
            """insert into voice_sessions (conversation_id, caller_phone, escalation_reason) values (%s, %s, %s)
               on conflict (conversation_id) do update set escalation_reason = excluded.escalation_reason
               returning claim_id""",
            (body.conversation_id, body.caller_phone, body.reason),
        ).fetchone()
        if s["claim_id"]:
            conn.execute(
                "insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'ai', 'escalation', %s)",
                (s["claim_id"], Jsonb({"reason": body.reason})),
            )
    return {"escalated": True, "message": "Recorded for human follow-up. No live transfer is available in this demo."}


def check_signature(header: str | None, raw: bytes):
    secret = os.getenv("ELEVENLABS_WEBHOOK_SECRET")
    try:
        parts = dict(p.split("=", 1) for p in (header or "").split(","))
        ts, sig = parts["t"], parts["v0"]
    except (KeyError, ValueError):
        raise HTTPException(401, "missing signature")
    expected = hmac.new(secret.encode(), f"{ts}.{raw.decode()}".encode(), hashlib.sha256).hexdigest() if secret else ""
    if not secret or not hmac.compare_digest(sig, expected) or abs(time.time() - int(ts)) > 30 * 60:
        raise HTTPException(401, "bad signature")


@router.post("/webhooks/elevenlabs")
async def post_call(request: Request, elevenlabs_signature: str | None = Header(None)):
    raw = await request.body()
    check_signature(elevenlabs_signature, raw)
    event = json.loads(raw)
    data = event.get("data") or {}
    conversation_id = data.get("conversation_id")
    if event.get("type") != "post_call_transcription" or not conversation_id:
        return {"ok": True, "ignored": True}
    with db() as conn:
        new = conn.execute(
            "insert into webhook_receipts (provider, event_id) values ('elevenlabs', %s) on conflict do nothing returning 1",
            (f"{event['type']}:{conversation_id}",),
        ).fetchone()
        if not new:
            return {"ok": True, "duplicate": True}
        s = conn.execute("select claim_id from voice_sessions where conversation_id = %s", (conversation_id,)).fetchone()
        if s and s["claim_id"]:
            conn.execute(
                "insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'system', 'call_transcript', %s)",
                (s["claim_id"], Jsonb({
                    "conversation_id": conversation_id,
                    "summary": (data.get("analysis") or {}).get("transcript_summary"),
                    "transcript": [{"role": t.get("role"), "message": t.get("message")} for t in data.get("transcript") or []],
                })),
            )
    return {"ok": True}
