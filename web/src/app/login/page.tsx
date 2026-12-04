"use client";

import { Show, SignIn, SignUp, useUser } from "@clerk/nextjs";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BuyPolicy from "./buy-policy";

// Clerk handles sign-in. After that, judges pick which synthetic persona to view the demo as.
const PERSONAS = [
  { role: "Policyholder", name: "Alex Morgan", to: "/insured", blurb: "Report an accident, see your policy, track your claim." },
  { role: "Adjuster", name: "J. Rivera", to: "/adjuster", blurb: "Claims queue, evidence, compliance and settlement approval." },
];

export default function Login() {
  const router = useRouter();
  const { user } = useUser();
  const [signUp, setSignUp] = useState(false);

  return (
    <main className="mx-auto w-full max-w-md space-y-8 p-8 pt-16 font-sans">
      <div>
        <Link href="/" className="text-sm text-blue-700">← ClaimPilot</Link>
        <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
      </div>
      <BuyPolicy />
      <p className="text-sm text-zinc-500">
        {user?.primaryEmailAddress ? `Signed in as ${user.primaryEmailAddress.emailAddress}. ` : "Judges: no account needed. "}Choose a demo view (synthetic data).
      </p>
      <div className="grid gap-3">
          {PERSONAS.map((p) => (
            <button key={p.role}
              onClick={() => { sessionStorage.setItem("claimpilot-user", JSON.stringify({ role: p.role, name: p.name })); router.push(p.to); }}
              className="cursor-pointer rounded-xl border border-zinc-200 p-4 text-left hover:border-blue-600 dark:border-zinc-800">
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700">{p.role} demo</p>
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm text-zinc-500">{p.blurb}</p>
            </button>
          ))}
      </div>
      <Show when="signed-out">
        <div className="flex items-center justify-between pt-4">
          <p className="text-xs uppercase tracking-wide text-zinc-500">{signUp ? "Or create an account" : "Or sign in with your account"}</p>
          <button onClick={() => setSignUp(!signUp)} className="text-sm font-medium text-blue-600">
            {signUp ? "I have an account" : "Create an account"}
          </button>
        </div>
        {signUp ? <SignUp routing="hash" forceRedirectUrl="/login" /> : <SignIn routing="hash" forceRedirectUrl="/login" />}
      </Show>
    </main>
  );
}
