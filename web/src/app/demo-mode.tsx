"use client";

import { useState } from "react";

function startCall() {
  const root = document.querySelector("elevenlabs-convai")?.shadowRoot;
  Array.from(root?.querySelectorAll("button") ?? []).find((b) => /call|start/i.test(b.textContent ?? ""))?.click();
}

const Creds = ({ who }: { who: string }) => (
  <p className="mt-3 rounded-lg bg-white/5 p-3 text-sm">
    Log in → sign in or create an account (Clerk, any email) → choose <b>{who} demo</b>.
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
    title: "2 · See the claim land with the insurer",
    body: (
      <>
        <p>Open the login in a new tab, sign in and pick <b>Adjuster demo</b>. Your call's claim appears at the top of the queue within about 10 seconds, with no manual entry.</p>
        <Creds who="Adjuster" />
      </>
    ),
    action: { label: "Open adjuster login", href: "/login" },
  },
  {
    title: "3 · Send any evidence as the policyholder",
    body: (
      <>
        <p>Switch to <b>Policyholder demo</b> (top bar or login), open claim <b>CLM-1042</b> and upload anything: a photo, dashcam video, PDF or voice note. Use the demo kit's sample files if you have none. The AI sorts and reads each file and tells you what it was sorted as.</p>
        <Creds who="Policyholder" />
      </>
    ),
    action: { label: "Open policyholder login", href: "/login" },
  },
  {
    title: "4 · Review AI-annotated evidence as the adjuster",
    body: (
      <p>As the adjuster, open <b>CLM-1042 → Evidence</b>. Files are grouped by type with the dashcam playing, a one-line annotation, findings with timestamps, a consistency badge and red flags, for example a dashcam clock reading <b>2024-09-14</b> on a <b>2026-12-03</b> crash. These are AI findings, not verified facts. A human decides.</p>
    ),
  },
  {
    title: "5 · Proven reliability",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li><b>PRISM</b> (Block Convey) traced every reply and ran the same 50 tests on each version: <b>23 → 45 → 49 of 50</b>.</li>
        <li>The evidence analyst is traced as a second agent.</li>
        <li><b>Merget</b> merged parallel agents' pull requests through one queue.</li>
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
        ▶ Judges: start demo mode
      </button>
      {s && step !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm" onClick={() => setStep(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 text-left text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex gap-1">
              {STEPS.map((_, i) => <span key={i} className={`h-1 flex-1 rounded ${i <= step ? "bg-blue-500" : "bg-white/15"}`} />)}
            </div>
            <p className="text-xs uppercase tracking-wide text-blue-300">Demo mode · step {step + 1} of {STEPS.length}</p>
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
