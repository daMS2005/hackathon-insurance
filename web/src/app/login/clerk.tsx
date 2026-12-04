"use client";

import { ClerkProvider, SignedIn, SignedOut, SignIn, useClerk, useUser } from "@clerk/clerk-react";
import { useRouter } from "next/navigation";

const KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// Real sign-in through Clerk, scoped to /login so the rest of the site never depends on it.
// Without a publishable key it renders nothing and the demo accounts still work.
export default function ClerkSignIn() {
  if (!KEY) return null;
  return (
    <ClerkProvider publishableKey={KEY}>
      <SignedOut>
        <SignIn routing="hash" fallbackRedirectUrl="/login" />
      </SignedOut>
      <SignedIn>
        <Continue />
      </SignedIn>
    </ClerkProvider>
  );
}

function Continue() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const name = user?.fullName || user?.primaryEmailAddress?.emailAddress || "Signed-in user";
  const open = (role: string, to: string) => {
    sessionStorage.setItem("claimpilot-user", JSON.stringify({ role, name }));
    router.push(to);
  };
  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm">Signed in as <b>{name}</b>. Open ClaimPilot as:</p>
      <div className="flex gap-2">
        <button onClick={() => open("Policyholder", "/insured")} className="flex-1 rounded bg-blue-700 py-2 font-medium text-white hover:bg-blue-800">Policyholder</button>
        <button onClick={() => open("Adjuster", "/adjuster")} className="flex-1 rounded border border-blue-700 py-2 font-medium text-blue-700 hover:bg-blue-50 dark:hover:bg-zinc-900">Adjuster</button>
      </div>
      <button onClick={() => signOut()} className="text-xs text-zinc-500 hover:underline">Sign out of Clerk</button>
    </div>
  );
}
