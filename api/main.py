import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

app = FastAPI(title="Claims API")

from chat import router as chat_router  # noqa: E402  (after load_dotenv: chat reads env at import)

app.include_router(chat_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


def db():
    return psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row)


@app.get("/health")
def health():
    with db() as conn:
        conn.execute("select 1")
    return {"ok": True}


@app.get("/claims")
def list_claims():
    with db() as conn:
        return conn.execute(
            """select c.*, p.policy_number, p.product, cu.full_name as customer_name
               from claims c
               join policies p on p.id = c.policy_id
               join customers cu on cu.id = p.customer_id
               where p.product = 'auto'
               order by c.created_at desc"""
        ).fetchall()


@app.get("/claims/{claim_id}")
def get_claim(claim_id: str):
    with db() as conn:
        claim = conn.execute("select * from claims where id = %s", (claim_id,)).fetchone()
        if not claim:
            raise HTTPException(404, "claim not found")
        claim["documents"] = conn.execute(
            "select * from claim_documents where claim_id = %s order by created_at", (claim_id,)
        ).fetchall()
        claim["events"] = conn.execute(
            "select * from claim_events where claim_id = %s order by created_at", (claim_id,)
        ).fetchall()
        return claim


from voice import router as voice_router  # noqa: E402  (after db(): voice imports it)

app.include_router(voice_router)

from evidence import router as evidence_router  # noqa: E402

app.include_router(evidence_router)

from review import router as review_router  # noqa: E402

app.include_router(review_router)

from accounts import router as accounts_router  # noqa: E402

app.include_router(accounts_router)
