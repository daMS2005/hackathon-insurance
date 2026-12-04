import { createElement, Suspense } from "react";
import Script from "next/script";
import Chat from "./chat";
import Tour from "./tour";

const API = process.env.NEXT_PUBLIC_API_URL;

type Claim = {
  id: string;
  claim_number: string;
  customer_name: string;
  product: string;
  description: string;
  amount_claimed: string | null;
  status: string;
};

async function Claims() {
  const claims: Claim[] = await fetch(`${API}/claims`).then((r) => r.json());
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-zinc-500">
        <tr>
          <th className="py-2">Claim</th>
          <th>Customer</th>
          <th>Product</th>
          <th>Description</th>
          <th className="text-right">Amount</th>
          <th className="text-right">Status</th>
        </tr>
      </thead>
      <tbody>
        {claims.map((c) => (
          <tr key={c.id} className="border-t border-zinc-200 dark:border-zinc-800 align-top">
            <td className="py-2 font-mono">{c.claim_number}</td>
            <td>{c.customer_name}</td>
            <td className="capitalize">{c.product}</td>
            <td className="max-w-xs text-zinc-600 dark:text-zinc-400">{c.description}</td>
            <td className="text-right">{c.amount_claimed ? `$${Number(c.amount_claimed).toLocaleString()}` : "—"}</td>
            <td className="text-right">{c.status.replace("_", " ")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const CRITERIA = [
  { k: "Insurance problem", v: "First notice of loss is slow and manual", d: "Adjusters re-key phone calls, chase missing police reports and photos, and answer the same coverage questions. Each claim waits days." },
  { k: "Working agent", v: "Voice call → claim → adjuster queue", d: "ElevenLabs voice intake creates a real claim. The chat agent answers coverage and payout questions from the policy, with section citations." },
  { k: "Proven reliability", v: "PRISM: 23 → 49 of 50 tests", d: "Same 50 PRISM tests on every version, every reply traced. We found the gaps, fixed them and re-tested." },
  { k: "Path to buyers", v: "Carriers, MGAs and TPAs", d: "Sold per claim to auto claims teams. It plugs in as a voice line and a chat endpoint; next come carrier policy imports and SSO." },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-12 p-8 font-sans">
      <Tour />
      <header id="hero" className="space-y-3 pt-6">
        <p className="text-sm font-medium text-blue-700">Agents of Risk hackathon · synthetic demo data</p>
        <h1 className="text-4xl font-semibold tracking-tight">ClaimPilot</h1>
        <p className="max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
          The AI claims assistant for auto insurers. Policyholders report a collision by voice or chat, get answers grounded in their own policy, and adjusters get a complete claim in their queue.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <a href="/login" className="rounded-lg bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">Sign in as policyholder</a>
          <a href="/login" className="rounded-lg border border-blue-700 px-4 py-2 font-medium text-blue-700">Sign in as adjuster</a>
        </div>
      </header>

      <section id="criteria" className="grid gap-4 sm:grid-cols-2">
        {CRITERIA.map((c) => (
          <div key={c.k} className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{c.k}</p>
            <p className="mt-1 font-semibold">{c.v}</p>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{c.d}</p>
          </div>
        ))}
      </section>

      <section id="voice">
        <h2 className="mb-2 text-lg font-medium">1 · Report an accident by voice</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Click the call button in the bottom-right corner. Demo caller: <span className="font-mono">Ana Torres</span>, policy <span className="font-mono">AUTO-1001</span>.
        </p>
        {createElement("elevenlabs-convai", { "agent-id": process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID })}
        <Script src="https://unpkg.com/@elevenlabs/convai-widget-embed" />
      </section>

      <section id="claims">
        <h2 className="mb-3 text-lg font-medium">2 · Adjuster claims queue</h2>
        <Suspense fallback={<p className="text-zinc-500">Loading claims…</p>}>
          <Claims />
        </Suspense>
      </section>

      <section id="chat">
        <h2 className="mb-2 text-lg font-medium">3 · Ask the claims assistant</h2>
        <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
          Try: “My repair estimate is $4,850. What would I get?” · “Does collision cover Uber Eats deliveries?” · “What is my deductible?”
        </p>
        <Chat api={API!} />
      </section>

      <section id="prism" className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="text-lg font-medium">4 · Proven with PRISM</h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Same 50 tests, generated by PRISM from the policy, run on every deployed version. Every reply is traced with a session id and a versioned agent id.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          {[["v1", "23/50", "baseline"], ["v3", "45/50", "fixed request parsing"], ["v4", "49/50", "declines off-scope"]].map(([v, s, n]) => (
            <div key={v} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
              <p className="text-xs text-zinc-500">{v}</p>
              <p className="text-2xl font-semibold">{s}</p>
              <p className="text-xs text-zinc-500">{n}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="pb-16 text-xs text-zinc-500">
        Built with Block Convey models + PRISM, ElevenLabs, Supabase, Railway and the Merget merge queue. Policies, people and claims are fictional.
      </footer>
    </main>
  );
}
