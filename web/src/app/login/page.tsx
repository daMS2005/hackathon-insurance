"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ClerkSignIn from "./clerk";

// Demo accounts for judges. Synthetic personas, no real authentication.
const ACCOUNTS = [
  { role: "Policyholder", name: "Alex Morgan", email: "insured@claimpilot.demo", password: "demo", to: "/insured", blurb: "Report an accident, see your policy, track your claim." },
  { role: "Adjuster", name: "J. Rivera", email: "adjuster@claimpilot.demo", password: "demo", to: "/adjuster", blurb: "Claims queue, evidence, compliance and settlement approval." },
];

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function signIn(e: React.FormEvent) {
    e.preventDefault();
    const a = ACCOUNTS.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
    if (!a) return setError("Use one of the demo accounts below.");
    sessionStorage.setItem("claimpilot-user", JSON.stringify({ role: a.role, name: a.name }));
    router.push(a.to);
  }

  return (
    <main className="mx-auto w-full max-w-md space-y-8 p-8 pt-16 font-sans">
      <div>
        <a href="/" className="text-sm text-blue-700">← ClaimPilot</a>
        <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
        <p className="text-sm text-zinc-500">Sign in with your own account, or pick a demo account below.</p>
      </div>
      <ClerkSignIn />
      <p className="text-sm font-medium text-zinc-500">Demo accounts</p>
      <div className="grid gap-3">
        {ACCOUNTS.map((a) => (
          <button key={a.role} onClick={() => { setEmail(a.email); setPassword(a.password); setError(""); }}
            className="rounded-xl border border-zinc-200 p-4 text-left hover:border-blue-600 dark:border-zinc-800">
            <p className="text-xs font-medium uppercase tracking-wide text-blue-700">{a.role} demo</p>
            <p className="font-semibold">{a.name} · <span className="font-mono text-sm">{a.email}</span></p>
            <p className="text-sm text-zinc-500">{a.blurb}</p>
          </button>
        ))}
      </div>
      <form onSubmit={signIn} className="space-y-3">
        <label className="block text-sm">Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required
            className="mt-1 w-full rounded border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" />
        </label>
        <label className="block text-sm">Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required
            className="mt-1 w-full rounded border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded bg-blue-700 py-2 font-medium text-white hover:bg-blue-800">Sign in</button>
        <p className="text-xs text-zinc-500">Demo accounts skip Clerk (password: demo).</p>
      </form>
    </main>
  );
}
