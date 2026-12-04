"use client";

import { useState } from "react";

function startCall() {
  const root = document.querySelector("elevenlabs-convai")?.shadowRoot;
  Array.from(root?.querySelectorAll("button") ?? []).find((b) => /call|start/i.test(b.textContent ?? ""))?.click();
}

const Creds = ({ who }: { who: string }) => (
  <p className="mt-3 rounded-lg bg-white/5 p-3 text-sm">
    Log in → click <b>{who} demo</b> (no account needed), or create your own account with Clerk.
  </p>
);

const STEPS = [
  {
    title: "1 · Report an accident by voice",
    body: (
      <>
        <p>Press <b>Start the call</b>, allow the microphone, and read this script. The agent is an AI and will ask one question at a time.</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-300">
          <li>“Hi, I was in a car accident and want to report it.”</li>
          <li>When asked if you're safe: “Yes, everyone is safe, nobody is hurt.”</li>
          <li>When asked who you are: “I'm <b>Ana Torres</b>, policy <b>AUTO-1001</b>.”</li>
          <li>“I was stopped at a red light on Atlantic Avenue in Brooklyn today and got rear-ended. The police came.”</li>
          <li>Answer its follow-ups, then wait until it reads back a <b>claim number</b> (CLM-…).</li>
        </ol>
      </>
    ),
    action: { label: "Start the call", onClick: startCall },
  },
  {
    title: "1b · Or make your own case online",
    body: <p>No microphone? Press <b>File a claim online</b>: pick a policy, describe your crash, add any photos or dashcam video, and watch the AI read them. Your claim appears in the insurer's queue within seconds, prioritized automatically (injury = urgent).</p>,
    action: { label: "File a claim", href: "/report" },
  },
  {
    title: "2 · Watch it land in the insurer's queue",
    body: (
      <>
        <p>Open the login and pick <b>Adjuster demo</b>. Your call's claim appears in the live queue within about 10 seconds. Claims are sorted by <b>priority</b>, so urgent ones like an injury come first, and blocking issues such as a missing police report are flagged.</p>
        <Creds who="Adjuster" />
      </>
    ),
    action: { label: "Open login", href: "/login" },
  },
  {
    title: "3 · Become a customer: buy a policy (mock)",
    body: (
      <p>On the login page click <b>Create an account</b> (Clerk). Then choose an auto plan (Basic, Standard or Premium, each with its own coverage limit and deductible) and press <b>Buy (mock)</b>. No payment is taken. You get a policy number, and you appear on the adjuster's <b>Policyholders</b> screen.</p>
    ),
    action: { label: "Open login", href: "/login" },
  },
  {
    title: "4 · Send any evidence as the policyholder",
    body: (
      <>
        <p>Pick <b>Policyholder demo</b>, open claim <b>CLM-1042</b> and upload anything: a photo, dashcam video, PDF or voice note. You can use the demo kit's sample files. The AI sorts and reads each file and tells you what it is.</p>
        <Creds who="Policyholder" />
      </>
    ),
    action: { label: "Open login", href: "/login" },
  },
  {
    title: "5 · AI-annotated evidence for the adjuster",
    body: (
      <p>As the adjuster, open <b>CLM-1042 → Evidence</b>. Files are grouped by type with the dashcam playing. Each has an annotation, findings with timestamps, a consistency badge and red flags, for example a dashcam clock reading <b>2024-09-14</b> on a <b>2026-12-03</b> crash. These are AI findings, not verified facts.</p>
    ),
  },
  {
    title: "6 · AI suggests, a human approves",
    body: (
      <p>On CLM-1042, ClaimPilot drafts next steps, NY rule citations (researched with <b>Tavily</b>) and a payout proposal ($4,850 − $500 = <b>$4,350</b>). The adjuster edits and approves; the policyholder only ever sees approved items. Nothing is paid or denied automatically.</p>
    ),
  },
  {
    title: "7 · Proven reliability and how it's built",
    body: (
      <ul className="list-disc space-y-1 pl-5 text-sm">
        <li><b>PRISM</b> (Block Convey) traces every reply and ran the same 50 tests per version: <b>23 → 45 → 49 of 50</b>. The evidence analyst is traced as a second agent.</li>
        <li><b>Block Convey</b> research model powers the claims chat, with an OpenAI fallback.</li>
        <li><b>ElevenLabs</b> runs the voice agent, and Scribe transcribes voice evidence.</li>
        <li><b>Clerk</b> handles accounts; <b>Tavily</b> sources the NY rules.</li>
        <li><b>Merget</b> merged 20+ pull requests from parallel AI agents through one queue.</li>
        <li>All people, policies and claims are fictional.</li>
      </ul>
    ),
  },
];

type Action = { label: string; href?: string; onClick?: () => void };

export default function DemoMode() {
  const [step, setStep] = useState<number | null>(null);
  const s = step === null ? null : STEPS[step];
  const action = s && "action" in s ? (s.action as Action) : null;

  return (
    <>
      <button onClick={() => setStep(0)}
        className="rounded-xl bg-blue-600 px-6 py-3 font-medium text-white shadow-lg shadow-blue-600/30 ring-2 ring-blue-400/60 hover:bg-blue-500">
        ▶ Judge mode: walk me through everything
      </button>
      {s && step !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm" onClick={() => setStep(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 text-left text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex gap-1">
              {STEPS.map((_, i) => <span key={i} className={`h-1 flex-1 rounded ${i <= step ? "bg-blue-500" : "bg-white/15"}`} />)}
            </div>
            <p className="text-xs uppercase tracking-wide text-blue-300">Judge mode · step {step + 1} of {STEPS.length}</p>
            <h2 className="mt-1 text-xl font-semibold">{s.title}</h2>
            <div className="mt-3 space-y-2 text-slate-200">{s.body}</div>
            <div className="mt-6 flex items-center justify-between gap-3">
              <button onClick={() => setStep(null)} className="text-sm text-slate-400 hover:text-white">Close</button>
              <div className="flex gap-2">
                {action && (action.href
                  ? <a href={action.href} target="_blank" className="rounded-lg border border-white/25 px-4 py-2 text-sm hover:bg-white/10">{action.label} ↗</a>
                  : <button onClick={action.onClick} className="rounded-lg border border-white/25 px-4 py-2 text-sm hover:bg-white/10">{action.label}</button>)}
                {step > 0 && <button onClick={() => setStep(step - 1)} className="rounded-lg border border-white/15 px-4 py-2 text-sm">Back</button>}
                <button onClick={() => (step === STEPS.length - 1 ? setStep(null) : setStep(step + 1))} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500">
                  {step === STEPS.length - 1 ? "Done" : "Next"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
