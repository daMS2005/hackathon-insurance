"""Mock policy purchase for signed-up users, and the insurer's view of policyholders. No payment is taken."""
import secrets

from fastapi import APIRouter, Body, HTTPException

from main import db

router = APIRouter()
PLANS = {  # synthetic auto plans: (collision limit, deductible, annual premium)
    "basic": (10000, 1000, 900),
    "standard": (25000, 500, 1400),
    "premium": (50000, 250, 2100),
}


@router.get("/accounts/plans")
def plans():
    return [{"plan": k, "coverage_limit": l, "deductible": d, "premium": p} for k, (l, d, p) in PLANS.items()]


@router.get("/accounts/policy")
def my_policy(email: str):
    with db() as conn:
        return conn.execute(
            "select p.* from policies p join customers c on c.id = p.customer_id where c.email = %s and p.product = 'auto' "
            "order by p.created_at desc limit 1", (email.lower(),)).fetchone()


@router.post("/accounts/policy")
def buy_policy(body: dict = Body(...)):
    email, name, plan = (body.get("email") or "").lower(), body.get("name") or "New policyholder", body.get("plan")
    if not email or plan not in PLANS:
        raise HTTPException(422, "email and a plan (basic, standard, premium) are required")
    limit, deductible, premium = PLANS[plan]
    with db() as conn:
        cust = conn.execute(
            "insert into customers (full_name, email) values (%s, %s) on conflict (email) do update set full_name = excluded.full_name returning id",
            (name, email)).fetchone()
        return conn.execute(
            "insert into policies (customer_id, policy_number, product, coverage_limit, deductible, premium, starts_on, ends_on) "
            "values (%s, %s, 'auto', %s, %s, %s, current_date, current_date + interval '1 year') returning *",
            (cust["id"], f"AUTO-{secrets.token_hex(3).upper()}", limit, deductible, premium)).fetchone()


@router.get("/customers")
def customers():
    with db() as conn:
        return conn.execute(
            """select cu.id, cu.full_name, cu.email, cu.created_at,
                      p.policy_number, p.coverage_limit, p.deductible, p.premium, p.starts_on, p.ends_on, p.status,
                      (select count(*) from claims c where c.policy_id = p.id) as claims
               from customers cu join policies p on p.customer_id = cu.id
               where p.product = 'auto' order by cu.created_at desc""").fetchall()
