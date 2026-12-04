import { createElement } from "react";
import Script from "next/script";
import CallButton from "./call-button";
import DemoMode from "./demo-mode";
import { SAMPLES } from "./samples";

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-slate-950 font-sans text-white">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-blue-600/30 blur-3xl" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-sm">CP</span>
          ClaimPilot
        </div>
        <a href="/login" className="text-sm text-slate-300 hover:text-white">Log in</a>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <p className="mb-5 rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300">AI claims for auto insurance</p>
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">
          From crash to claim,<br />in one call.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-slate-300">
          Report an accident by voice, send any evidence, and ClaimPilot sorts, reads and checks it for your insurer.
        </p>
        <div className="mt-10"><DemoMode /></div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <a href="/login" className="rounded-xl bg-white px-6 py-3 font-medium text-slate-950 hover:bg-slate-200">Log in</a>
          <a href="/insured?autoplay" className="rounded-xl bg-[#2F6FE4] px-6 py-3 font-medium text-white hover:bg-[#2560CC]">▶ Watch the demo</a>
          <a href="/report" className="rounded-xl border border-white/25 px-6 py-3 font-medium text-white hover:bg-white/10">File a claim online</a>
          <CallButton />
        </div>
      </section>

      <section id="judge-kit" className="relative z-10 mx-auto grid w-full max-w-5xl gap-5 px-6 pb-20 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/5 p-6">
          <p className="text-xs uppercase tracking-wide text-blue-300">Judge kit · 1 · Make a real call</p>
          <p className="text-slate-300">Press the button, allow the microphone and talk to the AI agent. Say:</p>
          <ul className="flex flex-col gap-1.5 text-sm text-slate-200">
            <li>Name: <b>Ana Torres</b> · Policy: <b className="font-mono">AUTO-1001</b></li>
            <li>“Everyone is safe, nobody is hurt.”</li>
            <li>“I was stopped at a red light on Atlantic Avenue in Brooklyn today and got rear-ended. The police came.”</li>
            <li>Wait for the claim number (CLM-…), then open <a href="/login" className="text-blue-300 hover:underline">Adjuster demo</a> to see it in the queue.</li>
          </ul>
          <div><CallButton /></div>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/5 p-6">
          <p className="text-xs uppercase tracking-wide text-blue-300">Judge kit · 2 · Send evidence</p>
          <p className="text-slate-300">
            Open <a href="/login" className="text-blue-300 hover:underline">Policyholder demo</a> → View claim, then drag these into “Photos and dashcam video”, or download them first:
          </p>
          <ul className="flex flex-col gap-2 text-sm">
            {SAMPLES.map((s) => (
              <li key={s.file}>
                <a href={s.url} download={s.file} className="font-mono text-blue-300 hover:underline">{s.file}</a>
                <span className="text-slate-400"> · AI should notice: {s.catch}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {createElement("elevenlabs-convai", { "agent-id": process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID })}
      <Script src="https://unpkg.com/@elevenlabs/convai-widget-embed" />
    </main>
  );
}
