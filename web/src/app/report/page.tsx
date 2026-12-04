"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL;
type Holder = { full_name: string; email: string; policy_number: string; deductible: string; coverage_limit: string };
type Analysis = { category?: string; title?: string; annotation?: string; red_flags?: string[]; consistency?: string; error?: string };
type Doc = { id: string; kind: string; url?: string; extracted?: { filename?: string; analysis?: Analysis } };
const input = "mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700";

// Judges (or any policyholder) file their own auto claim, add evidence, and see it in the insurer's queue.
export default function Report() {
  const { user } = useUser();
  const [holders, setHolders] = useState<Holder[]>([]);
  const [policy, setPolicy] = useState("");
  const [f, setF] = useState({ incident_date: "2026-12-03", location: "", description: "", amount_claimed: "", injuries: false, police_attended: false });
  const [claim, setClaim] = useState<{ claim_number: string; priority: string } | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/customers`).then((r) => r.json()).then((list: Holder[]) => {
      setHolders(list);
      const mine = list.find((h) => h.email === user?.primaryEmailAddress?.emailAddress?.toLowerCase());
      setPolicy((p) => p || mine?.policy_number || list.find((h) => h.policy_number === "AUTO-1001")?.policy_number || list[0]?.policy_number || "");
    }).catch(() => setError("API not reachable"));
  }, [user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy("Filing your claim…"); setError("");
    const r = await fetch(`${API}/claims`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, policy_number: policy }) });
    const j = await r.json();
    if (!r.ok) setError(j.detail ?? "Could not file the claim"); else setClaim(j);
    setBusy("");
  }

  async function upload(files: FileList | null) {
    if (!files || !claim) return;
    for (const file of Array.from(files)) {
      setBusy(`Uploading ${file.name}… AI is sorting and reading it`);
      const r = await fetch(`${API}/claims/${claim.claim_number}/evidence?filename=${encodeURIComponent(file.name)}`,
        { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
      const j = await r.json();
      if (r.ok) setDocs((d) => [...d, j]); else setError(j.detail ?? `Could not upload ${file.name}`);
    }
    setBusy("");
  }

  return (
    <main className="mx-auto w-full max-w-xl space-y-6 p-8 pt-12 font-sans">
      <div>
        <Link href="/" className="text-sm text-blue-600">← ClaimPilot</Link>
        <h1 className="mt-2 text-2xl font-semibold">File an auto claim</h1>
        <p className="text-sm text-zinc-500">Make your own case. It goes straight to the insurer's queue. Synthetic demo data only; don't enter real personal details.</p>
      </div>

      {!claim ? (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">Policy
            <select value={policy} onChange={(e) => setPolicy(e.target.value)} className={input} required>
              {holders.map((h) => (
                <option key={h.policy_number} value={h.policy_number}>
                  {h.full_name} · {h.policy_number} · ${Number(h.coverage_limit).toLocaleString()} limit / ${Number(h.deductible).toLocaleString()} deductible
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">Date of the accident
              <input type="date" value={f.incident_date} onChange={(e) => setF({ ...f, incident_date: e.target.value })} className={input} required />
            </label>
            <label className="block text-sm">Estimated damage ($)
              <input type="number" min="0" value={f.amount_claimed} onChange={(e) => setF({ ...f, amount_claimed: e.target.value })} className={input} placeholder="4850" />
            </label>
          </div>
          <label className="block text-sm">Where
            <input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} className={input} placeholder="Atlantic Ave & 4th Ave, Brooklyn" />
          </label>
          <label className="block text-sm">What happened
            <textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={input} rows={3} required
              placeholder="Stopped at a red light and was rear-ended by an SUV. Rear bumper and trunk damaged." />
          </label>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.injuries} onChange={(e) => setF({ ...f, injuries: e.target.checked })} /> Someone was injured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.police_attended} onChange={(e) => setF({ ...f, police_attended: e.target.checked })} /> Police came</label>
          </div>
          {f.injuries && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600">If anyone is hurt or in danger, call 911 first.</p>}
          <button disabled={!!busy || !policy} className="w-full rounded-lg bg-blue-600 py-2.5 font-medium text-white disabled:opacity-50">File claim</button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-600/40 bg-emerald-500/10 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-600">Claim filed</p>
            <p className="font-mono text-xl font-semibold">{claim.claim_number}</p>
            <p className="text-sm text-zinc-500">Status: submitted · priority: {claim.priority}. It's already in the insurer's queue.</p>
            {(() => {
              const h = holders.find((x) => x.policy_number === policy);
              const amt = Number(f.amount_claimed);
              if (!h || !amt) return null;
              const limit = Number(h.coverage_limit), ded = Number(h.deductible);
              const pay = Math.max(0, Math.min(amt, limit) - ded);
              return (
                <p className="mt-2 text-sm">
                  Under <b>{h.policy_number}</b> (limit ${limit.toLocaleString()}, deductible ${ded.toLocaleString()}): ${Math.min(amt, limit).toLocaleString()} − ${ded.toLocaleString()} = <b>${pay.toLocaleString()}</b> proposed. A different policy gives a different result. A human adjuster must approve it.
                </p>
              );
            })()}
          </div>
          <label className="block rounded-xl border border-dashed border-zinc-400 p-5 text-center text-sm">
            <span className="font-medium">Add evidence</span>: photos, dashcam video, PDFs, voice notes. The AI sorts and reads each file.
            <input type="file" multiple accept="image/*,video/*,audio/*,application/pdf" onChange={(e) => upload(e.target.files)} className="mt-3 block w-full text-xs" />
          </label>
          {docs.map((d) => {
            const a = d.extracted?.analysis ?? {};
            return (
              <div key={d.id} className="rounded-xl border border-zinc-200 p-4 text-sm dark:border-zinc-800">
                <p className="font-medium">{d.extracted?.filename} <span className="text-zinc-500">· sorted as {a.category ?? d.kind}</span></p>
                {a.title && <p className="mt-1 font-semibold">{a.title}</p>}
                {a.annotation && <p className="text-zinc-500">{a.annotation}</p>}
                {a.error && <p className="text-amber-600">{a.error}</p>}
              </div>
            );
          })}
          <div className="flex gap-3">
            <Link href="/login" className="flex-1 rounded-lg bg-blue-600 py-2.5 text-center font-medium text-white">See it as the insurer →</Link>
            <button onClick={() => { setClaim(null); setDocs([]); }} className="rounded-lg border border-zinc-300 px-4 py-2.5 dark:border-zinc-700">File another</button>
          </div>
          <p className="text-xs text-zinc-500">Log in → Adjuster demo. Your claim appears in the queue within about 10 seconds, sorted by priority.</p>
        </div>
      )}
      {busy && <p className="text-sm text-blue-600">{busy}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </main>
  );
}
