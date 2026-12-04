"""Human-in-the-loop review: ClaimPilot drafts, an adjuster edits and approves, only then the insured sees it.

POST /claims/{ref}/suggestions/generate         draft settlement, compliance research, police request, info request
GET  /claims/{ref}/suggestions?audience=insured  insured sees approved settlement / info requests only
POST /suggestions/{id}/review                    {action, reason, reviewer, text?, amount_cents?}
"""
import json
import os
import time
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException
from psycopg.types.json import Jsonb
from pydantic import BaseModel, Field

from chat import trace
from evidence import find_claim
from main import db

router = APIRouter()
NY_SOURCES = ["dfs.ny.gov", "dmv.ny.gov", "nyc.gov", "ny.gov", "nysenate.gov"]
INSURED_KINDS = ("settlement", "info_request")
POLICE_DRAFT = (
    "Requesting a copy of the collision report for an incident on {date} in Brooklyn, NY involving a vehicle insured "
    "under our policy. The insured has authorized this request. Please advise of any fee or additional identification required."
)


def tavily(query: str) -> dict:
    """Live research from official NY sources. Results are candidates, never approved law."""
    key = os.getenv("TAVILY_API_KEY")
    if not key:
        return {"status": "unavailable", "reason": "Tavily is not configured", "results": []}
    try:
        r = httpx.post("https://api.tavily.com/search", headers={"Authorization": f"Bearer {key}"},
                       json={"query": query, "include_domains": NY_SOURCES, "max_results": 3}, timeout=20)
        r.raise_for_status()
    except httpx.HTTPError as e:
        return {"status": "unavailable", "reason": f"Tavily failed ({type(e).__name__})", "results": []}
    results = [{"title": x["title"], "url": x["url"], "excerpt": x.get("content", "")[:400]} for x in r.json().get("results", [])]
    return {"status": "candidate", "results": results}


def drafts(conn, claim: dict) -> list[tuple[str, dict]]:
    docs = conn.execute("select kind, extracted from claim_documents where claim_id = %s", (claim["id"],)).fetchall()
    cats = {d["kind"] for d in docs} | {((d["extracted"] or {}).get("analysis") or {}).get("category") for d in docs}
    police_missing = "police_report" not in cats

    # Deterministic arithmetic, integer cents. The model never computes the payout.
    estimate = round(float(claim["amount_claimed"]) * 100)
    limit, deductible = round(float(claim["coverage_limit"]) * 100), round(float(claim["deductible"]) * 100)
    payout = max(0, min(estimate, limit) - deductible)
    out = [("settlement", {
        "title": "Your settlement",
        "amount_cents": payout,
        "text": f"Your repair estimate of ${estimate / 100:,.2f}, within the ${limit / 100:,.0f} collision limit, less your "
                f"${deductible / 100:,.0f} deductible (policy {claim['policy_number']}) gives a payout of ${payout / 100:,.2f}. "
                "Payment is simulated in this demo.",
    })]

    rules = tavily("New York Regulation 64 section 216.6 standards for prompt settlement of first-party physical damage claims automobile")
    out.append(("compliance", {
        "title": "NY claim-handling deadlines (Regulation 64)",
        "text": "Candidate rules found on official NY sources. They are research, not reviewed law, until you approve them."
                if rules["results"] else f"Research unavailable: {rules.get('reason', 'no official sources found')}. "
                "Use the reviewed NY law pack (demo-data/ny-law).",
        "sources": rules["results"],
    }))
    if police_missing:
        procedure = tavily("NYPD how to request a copy of a motor vehicle collision report")
        out.append(("police_request", {
            "title": "Request the police collision report (draft, nothing is sent)",
            "text": POLICE_DRAFT.format(date=claim["incident_date"]),
            "sources": procedure["results"],
        }))
        out.append(("info_request", {
            "title": "We need your police report details",
            "text": "Police attended your accident. If you have the report or incident number, please upload it or tell us the "
                    "number so we can request a copy.",
        }))
    return out


@router.post("/claims/{ref}/suggestions/generate")
def generate(ref: str):
    t0 = time.time()
    with db() as conn:
        claim = find_claim(conn, ref)
        items = drafts(conn, claim)
        conn.execute("update ai_suggestions set status = 'superseded' where claim_id = %s and status = 'pending'", (claim["id"],))
        for kind, content in items:
            conn.execute("insert into ai_suggestions (claim_id, kind, ai_content) values (%s, %s, %s)", (claim["id"], kind, Jsonb(content)))
        conn.execute("insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'ai', 'suggestions_drafted', %s)",
                     (claim["id"], Jsonb({"kinds": [k for k, _ in items]})))
    trace(f"review-{claim['claim_number']}", "claimpilot-review", [{"role": "user", "content": f"draft suggestions for {claim['claim_number']}"}],
          json.dumps(items), int((time.time() - t0) * 1000), {}, agent=("claimpilot-review-v1", "ClaimPilot review"))
    return list_suggestions(ref)


@router.get("/claims/{ref}/suggestions")
def list_suggestions(ref: str, audience: Literal["adjuster", "insured"] = "adjuster"):
    with db() as conn:
        claim = find_claim(conn, ref)
        status = conn.execute("select status from claims where id = %s", (claim["id"],)).fetchone()["status"]
        rows = conn.execute("select * from ai_suggestions where claim_id = %s and status <> 'superseded' order by created_at",
                            (claim["id"],)).fetchall()
    if audience == "insured":
        rows = [{"id": r["id"], "kind": r["kind"], "content": r["content"], "reviewed_at": r["reviewed_at"]}
                for r in rows if r["status"] == "approved" and r["kind"] in INSURED_KINDS]
    return {"claim_status": status, "suggestions": rows}


class Review(BaseModel):
    action: Literal["approve", "reject"]
    reason: str = ""
    reviewer: str = "adjuster"
    text: str | None = None
    amount_cents: int | None = Field(None, ge=0)


@router.post("/suggestions/{sid}/review")
def review(sid: str, body: Review):
    with db() as conn:
        s = conn.execute("select * from ai_suggestions where id::text = %s for update", (sid,)).fetchone()
        if not s:
            raise HTTPException(404, "suggestion not found")
        if s["status"] != "pending":
            raise HTTPException(409, f"already {s['status']}")
        content = {**s["ai_content"]}
        if body.text is not None:
            content["text"] = body.text
        if body.amount_cents is not None and "amount_cents" in content:
            content["amount_cents"] = body.amount_cents
        edited = content != s["ai_content"]
        if (edited or body.action == "reject") and not body.reason.strip():
            raise HTTPException(422, "Give a reason when you edit or reject a suggestion")
        approve = body.action == "approve"
        if approve and s["kind"] == "settlement" and conn.execute(
                "select 1 from ai_suggestions where claim_id = %s and kind = 'police_request' and status = 'pending'",
                (s["claim_id"],)).fetchone():
            raise HTTPException(409, "Resolve the police report request before approving the settlement")

        conn.execute("update ai_suggestions set status = %s, content = %s, reviewed_by = %s, review_reason = %s, reviewed_at = now() "
                     "where id = %s", ("approved" if approve else "rejected", Jsonb(content) if approve else None,
                                       body.reviewer, body.reason or None, s["id"]))
        if approve and s["kind"] == "settlement":
            conn.execute("update claims set status = 'approved', amount_approved = %s, updated_at = now() where id = %s",
                         (content["amount_cents"] / 100, s["claim_id"]))
        elif approve and s["kind"] == "info_request":
            conn.execute("update claims set status = 'needs_info', updated_at = now() where id = %s", (s["claim_id"],))
        conn.execute("insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'adjuster', %s, %s)",
                     (s["claim_id"], f"suggestion_{'approved' if approve else 'rejected'}",
                      Jsonb({"suggestion_id": str(s["id"]), "kind": s["kind"], "edited": edited,
                             "reason": body.reason, "reviewer": body.reviewer})))
    return {"id": s["id"], "status": "approved" if approve else "rejected", "content": content if approve else None}
