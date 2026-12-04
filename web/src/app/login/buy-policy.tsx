"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL;
type Plan = { plan: string; coverage_limit: number; deductible: number; premium: number };
type Policy = { policy_number: string; coverage_limit: string; deductible: string; premium: string; ends_on: string };
const usd = (n: number | string) => `$${Number(n).toLocaleString()}`;

// After a Clerk sign-up: select an auto policy and get a policy number. The insurer side then uses its terms.
export default function BuyPolicy() {
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  const [plans, setPlans] = useState<Plan[]>([]);
  const [policy, setPolicy] = useState<Policy | null>();
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!email) return;
    fetch(`${API}/accounts/policy?email=${encodeURIComponent(email)}`).then((r) => r.json()).then(setPolicy).catch(() => setPolicy(null));
    fetch(`${API}/accounts/plans`).then((r) => r.json()).then(setPlans).catch(() => {});
  }, [email]);

  async function buy(plan: string) {
    setBusy(plan);
    const r = await fetch(`${API}/accounts/policy`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name: user?.fullName || email, plan }),
    });
    setPolicy(await r.json());
    setBusy("");
  }

  if (!email || policy === undefined) return null;
  if (policy)
    return (
      <div className="rounded-xl border border-emerald-600/40 bg-emerald-500/10 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-emerald-500">Your auto policy</p>
        <p className="mt-1 font-mono text-lg font-semibold">{policy.policy_number}</p>
        <p className="text-sm text-zinc-500">
          Collision limit {usd(policy.coverage_limit)} · deductible {usd(policy.deductible)} · {usd(policy.premium)}/yr · until {policy.ends_on}
        </p>
        <a href="/report" className="mt-3 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">File a claim on this policy →</a>
      </div>
    );
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">Select your auto policy. Its coverage and deductible drive your claims and payouts.</p>
      {plans.map((p) => (
        <div key={p.plan} className="flex items-center justify-between rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <div>
            <p className="font-semibold capitalize">{p.plan}</p>
            <p className="text-sm text-zinc-500">Collision {usd(p.coverage_limit)} · deductible {usd(p.deductible)} · {usd(p.premium)}/yr</p>
          </div>
          <button onClick={() => buy(p.plan)} disabled={!!busy} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
            {busy === p.plan ? "Setting up…" : "Select"}
          </button>
        </div>
      ))}
    </div>
  );
}
