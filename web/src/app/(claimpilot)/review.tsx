"use client";

import { useEffect, useState } from "react";
import { btn, btn2, card, Pill, type Tone } from "./ui";

// Real (API-backed) review loop for CLM-1042: ClaimPilot drafts, the adjuster edits and approves,
// and only approved items reach the insured.
const API = process.env.NEXT_PUBLIC_API_URL;
const CLAIM = "CLM-1042";

type Content = { title: string; text: string; amount_cents?: number; sources?: { title: string; url: string }[] };
type Sug = { id: string; kind: string; status: string; ai_content: Content; content: Content | null; review_reason?: string; reviewed_by?: string };

const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
const STATUS: Record<string, [string, Tone]> = { pending: ["Awaiting approval", "amber"], approved: ["Approved", "green"], rejected: ["Rejected", "red"] };
const INSURED_SEES = ["settlement", "info_request"];

async function call(path: string, init?: RequestInit) {
  const r = await fetch(`${API}${path}`, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Request failed. Try again.");
  return j;
}

export function AdjusterReview() {
  const [list, setList] = useState<Sug[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = () => call(`/claims/${CLAIM}/suggestions`).then((j) => setList(j.suggestions)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function draft() {
    setBusy(true);
    setErr("");
    try { setList((await call(`/claims/${CLAIM}/suggestions/generate`, { method: "POST" })).suggestions); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  return (
    <div className="px-8 pt-6">
      <div className={`${card} flex max-w-[860px] flex-col gap-3 p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-base font-semibold">AI suggestions · live</div>
            <div className="text-sm text-muted">Nothing reaches the insured until you approve it. Edit first if needed.</div>
          </div>
          <button className={btn} onClick={draft} disabled={busy}>{busy ? "Drafting…" : "Draft suggestions"}</button>
        </div>
        {err && <div role="alert" className="text-sm text-danger">{err}</div>}
        {list.length === 0 && !err && <div className="text-sm text-muted">No suggestions yet.</div>}
        {list.map((s) => <Item key={s.id} s={s} onDone={load} />)}
      </div>
    </div>
  );
}

function Item({ s, onDone }: { s: Sug; onDone: () => void }) {
  const c = s.content ?? s.ai_content;
  const [text, setText] = useState(c.text);
  const [amount, setAmount] = useState(c.amount_cents != null ? (c.amount_cents / 100).toFixed(2) : "");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const pending = s.status === "pending";
  const [label, tone] = STATUS[s.status];

  async function review(action: "approve" | "reject") {
    if (action === "approve" && !confirm(`Approve "${c.title}"?${INSURED_SEES.includes(s.kind) ? " The insured will see it." : ""}`)) return;
    setErr("");
    try {
      await call(`/suggestions/${s.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason, reviewer: "J. Rivera", text, amount_cents: c.amount_cents != null ? Math.round(Number(amount) * 100) : null }),
      });
      onDone();
    } catch (e) { setErr((e as Error).message); }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-line2 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">{c.title}</span>
        <Pill tone={tone}>{label}</Pill>
        <Pill tone="indigo">AI draft</Pill>
        <span className="text-xs text-muted">{INSURED_SEES.includes(s.kind) ? "Shown to insured once approved" : "Internal only"}</span>
      </div>
      {pending ? (
        <>
          {c.amount_cents != null && (
            <label className="flex items-center gap-2 text-sm">Amount $
              <input className="w-32 rounded-md border border-input px-2 py-1" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
              <span className="text-xs text-muted">AI proposed {money(s.ai_content.amount_cents!)}</span>
            </label>
          )}
          <textarea aria-label={`${c.title} text`} className="min-h-[72px] rounded-md border border-input p-2 text-sm" value={text} onChange={(e) => setText(e.target.value)} />
        </>
      ) : (
        <div className="text-sm text-soft">
          {c.amount_cents != null && <b>{money(c.amount_cents)} · </b>}{c.text}
          {s.review_reason && <div className="mt-1 text-xs text-muted">{s.reviewed_by}: {s.review_reason}</div>}
        </div>
      )}
      {!!c.sources?.length && (
        <ul className="text-xs text-muted">
          {c.sources.map((src) => <li key={src.url}>Tavily, unreviewed: <a className="text-brand underline" href={src.url} target="_blank" rel="noreferrer">{src.title}</a></li>)}
        </ul>
      )}
      {pending && (
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Reason" className="min-w-[240px] flex-1 rounded-md border border-input px-2 py-1.5 text-sm" placeholder="Reason (required if you edit or reject)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className={btn2} onClick={() => review("reject")}>Reject</button>
          <button className={btn} onClick={() => review("approve")}>Approve</button>
        </div>
      )}
      {err && <div role="alert" className="text-sm text-danger">{err}</div>}
    </div>
  );
}

export function InsuredUpdates() {
  const [d, setD] = useState<{ claim_status: string; suggestions: { id: string; content: Content }[] } | null>(null);
  useEffect(() => {
    const f = () => call(`/claims/${CLAIM}/suggestions?audience=insured`).then(setD).catch(() => {});
    f();
    const t = setInterval(f, 5000);
    return () => clearInterval(t);
  }, []);
  if (!d) return null;
  return (
    <div className={`${card} flex flex-col gap-2 p-5`}>
      <div className="flex items-center gap-2">
        <span className="text-base font-semibold">Updates from your adjuster</span>
        <Pill tone={d.claim_status === "approved" ? "green" : "amber"}>{d.claim_status.replace("_", " ")}</Pill>
      </div>
      {d.suggestions.length === 0 ? (
        <div className="text-sm text-soft">Your claim is under review. We will post anything we need from you here.</div>
      ) : (
        d.suggestions.map((s) => (
          <div key={s.id} className="border-t border-line2 pt-2 text-sm">
            <div className="font-semibold">{s.content.title}{s.content.amount_cents != null && ` · ${money(s.content.amount_cents)}`}</div>
            <div className="text-soft">{s.content.text}</div>
          </div>
        ))
      )}
    </div>
  );
}
