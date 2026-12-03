import { createElement, Suspense } from "react";
import Script from "next/script";
import Chat from "./chat";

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

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-10 p-8 font-sans">
      <h1 className="text-2xl font-semibold">ClaimPilot</h1>
      <section>
        <h2 className="mb-3 text-lg font-medium">Claims</h2>
        <Suspense fallback={<p className="text-zinc-500">Loading claims…</p>}>
          <Claims />
        </Suspense>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-medium">Report an accident</h2>
        <p className="text-zinc-600 dark:text-zinc-400">Call the ClaimPilot agent with the voice button in the corner.</p>
        {createElement("elevenlabs-convai", { "agent-id": process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID })}
        <Script src="https://unpkg.com/@elevenlabs/convai-widget-embed" />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-medium">Ask the claims assistant</h2>
        <Chat api={API!} />
      </section>
    </main>
  );
}
