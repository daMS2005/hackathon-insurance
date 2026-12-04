"use client";

import { useCallback, useEffect, useState } from "react";

const STEPS = [
  { target: "#hero", title: "Welcome to ClaimPilot", body: "An AI claims assistant for auto insurers. This 60-second tour shows the whole flow, from the first call to an adjuster-ready claim." },
  { target: "#criteria", title: "Why it matters", body: "The insurance problem, who buys it, and our measured reliability: PRISM tests went from 23/50 to 49/50 on the same suite." },
  { target: "#voice", title: "1. Report an accident by voice", body: "Click the ElevenLabs call button in the bottom-right corner. The agent checks you're safe, verifies the policy and opens a real claim." },
  { target: "#claims", title: "2. Claims land in the adjuster queue", body: "Claims created by voice show up here live from the database, with no manual entry. Try it: make a call, then refresh." },
  { target: "#chat", title: "3. Ask the claims assistant", body: "Ask about coverage or a payout, for example: “My repair estimate is $4,850. What would I get?” It answers from the policy, cites the section and shows the math ($4,350)." },
  { target: "#prism", title: "4. Proven with PRISM", body: "Every reply is traced in PRISM. We fixed the failures it found and re-ran the same 50 tests. Off-topic and identity-probe requests are declined." },
];

type Box = { top: number; left: number; width: number; height: number };

export default function Tour() {
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);

  const measure = useCallback(() => {
    if (step === null) return;
    const el = document.querySelector(STEPS[step].target);
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({ top: r.top + window.scrollY, left: r.left + window.scrollX, width: r.width, height: r.height });
  }, [step]);

  useEffect(() => {
    if (!localStorage.getItem("tour-done")) setStep(0);
  }, []);

  useEffect(() => {
    if (step === null) return;
    document.querySelector(STEPS[step].target)?.scrollIntoView({ behavior: "smooth", block: "center" });
    const t = setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); };
  }, [step, measure]);

  const close = () => { localStorage.setItem("tour-done", "1"); setStep(null); };
  const last = step === STEPS.length - 1;

  return (
    <>
      <button onClick={() => setStep(0)} className="fixed bottom-6 left-6 z-40 rounded-full bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-blue-800">
        Take the tour
      </button>
      {step !== null && box && (
        <>
          <div className="pointer-events-none absolute z-40 rounded-xl ring-4 ring-blue-500 transition-all duration-300"
            style={{ top: box.top - 8, left: box.left - 8, width: box.width + 16, height: box.height + 16, boxShadow: "0 0 0 9999px rgba(15,23,42,0.55)" }} />
          <div key={step} className="tour-pop absolute z-50 w-80 rounded-xl bg-white p-4 text-slate-900 shadow-2xl"
            style={{ top: box.top + box.height + 18, left: Math.max(16, Math.min(box.left, window.innerWidth - 336)) }}>
            <p className="text-xs font-medium text-blue-700">Step {step + 1} of {STEPS.length}</p>
            <h3 className="mt-1 font-semibold">{STEPS[step].title}</h3>
            <p className="mt-1 text-sm text-slate-600">{STEPS[step].body}</p>
            <div className="mt-4 flex items-center justify-between">
              <button onClick={close} className="text-sm text-slate-500 hover:text-slate-800">Skip</button>
              <div className="flex gap-2">
                {step > 0 && <button onClick={() => setStep(step - 1)} className="rounded-md border border-slate-300 px-3 py-1 text-sm">Back</button>}
                <button onClick={() => (last ? close() : setStep(step + 1))} className="rounded-md bg-blue-700 px-3 py-1 text-sm font-medium text-white">
                  {last ? "Start exploring" : "Next"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
