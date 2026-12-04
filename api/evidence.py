"""Claim evidence: upload photos / dashcam video / documents to Supabase Storage and list them with signed URLs.

POST /claims/{ref}/evidence?filename=crash.mp4   raw file body, Content-Type = the file's MIME type
GET  /claims/{ref}/evidence                       documents with 1-hour signed URLs
{ref} is a claim UUID or a claim number such as CLM-0001.
"""
import os
import re
import uuid

import httpx
from fastapi import APIRouter, HTTPException, Request
from psycopg.types.json import Jsonb

from analyst import analyze
from main import db

router = APIRouter()
BUCKET = "claim-documents"
MAX_BYTES = 50 * 1024 * 1024
KINDS = {"image/": "photo", "video/": "dashcam_video", "application/pdf": "document", "audio/": "audio_statement"}


def storage(path: str) -> tuple[str, dict]:
    url, key = os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    return f"{url}/storage/v1/{path}", {"Authorization": f"Bearer {key}", "apikey": key}


def find_claim(conn, ref: str) -> dict:
    col = "c.id::text" if re.fullmatch(r"[0-9a-f-]{36}", ref) else "c.claim_number"
    claim = conn.execute(
        "select c.id, c.claim_number, c.description, c.incident_date, c.amount_claimed, p.policy_number, p.product, "
        f"p.deductible, p.coverage_limit from claims c join policies p on p.id = c.policy_id where {col} = %s", (ref,)).fetchone()
    if not claim:
        raise HTTPException(404, "claim not found")
    return claim


def signed(paths: list[str]) -> dict:
    if not paths:
        return {}
    url, h = storage(f"object/sign/{BUCKET}")
    r = httpx.post(url, headers=h, json={"expiresIn": 3600, "paths": paths}, timeout=20)
    r.raise_for_status()
    base = os.environ["SUPABASE_URL"] + "/storage/v1"
    return {s["path"]: base + s["signedURL"] for s in r.json() if s.get("signedURL")}


@router.get("/claims/{ref}/evidence")
def list_evidence(ref: str):
    with db() as conn:
        claim = find_claim(conn, ref)
        docs = conn.execute(
            "select id, kind, storage_path, extracted, created_at from claim_documents where claim_id = %s order by created_at",
            (claim["id"],),
        ).fetchall()
    urls = signed([d["storage_path"] for d in docs])
    return [{**d, "url": urls.get(d["storage_path"])} for d in docs]


@router.post("/claims/{ref}/evidence")
async def upload_evidence(ref: str, request: Request, filename: str = "evidence"):
    mime = request.headers.get("content-type", "application/octet-stream").split(";")[0]
    kind = next((k for prefix, k in KINDS.items() if mime.startswith(prefix)), None)
    if not kind:
        raise HTTPException(415, "upload a photo, video, audio file or PDF")
    body = await request.body()
    if not body or len(body) > MAX_BYTES:
        raise HTTPException(413, "file must be between 1 byte and 50 MB")

    with db() as conn:
        claim = find_claim(conn, ref)
        doc_id = uuid.uuid4()
        safe = re.sub(r"[^A-Za-z0-9._-]", "_", filename)[-80:]
        path = f"{claim['id']}/{doc_id}/{safe}"
        url, h = storage(f"object/{BUCKET}/{path}")
        r = httpx.post(url, headers={**h, "Content-Type": mime}, content=body, timeout=120)
        if r.status_code >= 300:
            raise HTTPException(502, "storage upload failed")
        doc = conn.execute(
            "insert into claim_documents (id, claim_id, storage_path, kind, extracted) values (%s, %s, %s, %s, %s) "
            "returning id, kind, storage_path, extracted, created_at",
            (doc_id, claim["id"], path, kind, Jsonb({"filename": filename, "mime": mime, "bytes": len(body)})),
        ).fetchone()
        conn.commit()
        doc = save_analysis(conn, claim, doc, body, mime, filename)
        conn.execute(
            "insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'customer', 'document_added', %s)",
            (claim["id"], Jsonb({"document_id": str(doc_id), "kind": kind})),
        )
    return {**doc, "url": signed([path]).get(path)}


def save_analysis(conn, claim: dict, doc: dict, data: bytes, mime: str, filename: str) -> dict:
    try:
        analysis = analyze(data, mime, filename, claim, session_id=f"evidence-{claim['claim_number']}")
    except Exception as e:  # analysis must never lose the upload
        analysis = {"error": f"analysis failed: {type(e).__name__}"}
    extracted = {**(doc.get("extracted") or {}), "analysis": analysis}
    conn.execute("update claim_documents set extracted = %s where id = %s", (Jsonb(extracted), doc["id"]))
    conn.execute(
        "insert into claim_events (claim_id, actor, event_type, payload) values (%s, 'ai', 'evidence_analyzed', %s)",
        (claim["id"], Jsonb({"document_id": str(doc["id"]), "category": analysis.get("category"), "red_flags": analysis.get("red_flags", [])})),
    )
    return {**doc, "extracted": extracted}


@router.post("/claims/{ref}/evidence/{doc_id}/analyze")
def reanalyze(ref: str, doc_id: str):
    with db() as conn:
        claim = find_claim(conn, ref)
        doc = conn.execute("select id, kind, storage_path, extracted, created_at from claim_documents where id = %s and claim_id = %s",
                           (doc_id, claim["id"])).fetchone()
        if not doc:
            raise HTTPException(404, "document not found")
        url, h = storage(f"object/{BUCKET}/{doc['storage_path']}")
        r = httpx.get(url, headers=h, timeout=120)
        if r.status_code >= 300:
            raise HTTPException(502, "storage download failed")
        mime = r.headers.get("content-type", "application/octet-stream").split(";")[0]
        name = (doc.get("extracted") or {}).get("filename") or doc["storage_path"].rsplit("/", 1)[-1]
        doc = save_analysis(conn, claim, doc, r.content, mime, name)
    return {**doc, "url": signed([doc["storage_path"]]).get(doc["storage_path"])}
