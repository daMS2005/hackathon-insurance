"use client";

import { LINES, useApp, type App } from "./claimpilot";
import { btn, btn2, card, link, Pill, type Tone } from "./ui";

export default function Insured() {
  const app = useApp();
  const screen = app.s.iScreen;
  return screen === "home" ? <Home app={app} /> : screen === "call" ? <Call app={app} /> : <Claim app={app} />;
}

function Home({ app }: { app: App }) {
  const { s, set } = app;
  const nextStep = s.approved
    ? "Settlement approved: $4,350.00. Payment is simulated."
    : !app.uploaded
      ? "Upload your repair estimate. We're requesting the police report."
      : app.ready
        ? "Nothing needed right now. Your adjuster is reviewing."
        : "Nothing needed right now. We're waiting on the police report.";
  return (
    <div className="flex max-w-[1100px] flex-col gap-6 px-10 py-8">
      <div>
        <div className="text-sm text-muted">Wednesday, December 3, 2026</div>
        <div className="mt-1 text-[28px]/[1.2] font-semibold">Good afternoon, Alex</div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-5">
        <div className="flex flex-col gap-[18px] rounded-[14px] bg-ink p-7 text-white">
          <div className="font-mono text-xs font-semibold tracking-[.06em] text-[#9FB3DA]">REPORT AN ACCIDENT</div>
          <div className="text-[22px]/[1.3] font-semibold text-pretty">
            Talk to our AI claims assistant. It checks that you&apos;re safe, opens your claim and tells you what to collect.
          </div>
          <div className="text-sm/[1.5] text-[#C9D2E6]">If anyone is injured or in danger, call 911 first.</div>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={app.startCall} className="flex cursor-pointer items-center gap-2.5 rounded-[9px] bg-[#2F6FE4] px-5 py-[13px] text-[15px] font-semibold hover:bg-[#2560CC]">
              <span className="size-[9px] rounded-full bg-white" />
              Start call in browser
            </button>
            <div className="rounded-[9px] border border-white/25 px-[18px] py-3 text-[15px] font-medium">Or dial (555) 010-0142</div>
          </div>
        </div>
        <div className={`${card} flex flex-col gap-3.5 rounded-[14px] p-[22px]`}>
          <div className="flex items-center justify-between">
            <div className="text-[15px] font-semibold">My policy</div>
            <Pill tone="green">Active</Pill>
          </div>
          <div className="font-mono text-[13px] font-medium text-muted">AUTO-••••-001 · New York</div>
          <div className="text-lg font-semibold">2022 sedan</div>
          <div className="grid grid-cols-2 gap-3 border-t border-line2 pt-3.5">
            {[["Coverage", "Collision"], ["Deductible", "$500"], ["Limit", "$25,000"], ["Term", "Jan 1 – Dec 31, 2026"]].map(([k, v]) => (
              <div key={k}>
                <div className="text-xs text-muted">{k}</div>
                <div className="mt-0.5 text-sm font-medium">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="text-base font-semibold">Active claims</div>
      <div className={`${card} grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-center gap-6 rounded-[14px] px-6 py-[22px]`}>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <div className="font-mono text-[13px] font-semibold">CLM-1042</div>
            <Pill tone={app.statusTone}>{app.status}</Pill>
          </div>
          <div className="text-lg font-semibold">Two-vehicle collision · Brooklyn, NY</div>
          <div className="text-sm text-muted">Reported Dec 3, 2026 by voice call</div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-xs text-muted">Your next step</div>
          <div className="text-[15px]/[1.4] font-medium">{nextStep}</div>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <div className="h-1.5 w-[120px] overflow-hidden rounded-full bg-line2">
              <div className="h-full bg-brand transition-[width] duration-300" style={{ width: `${app.evidencePct}%` }} />
            </div>
            {app.evidence} items received
          </div>
        </div>
        <button className={btn} onClick={() => set({ iScreen: "claim" })}>View claim</button>
      </div>
    </div>
  );
}

const CALL_STEPS: [string, string, number][] = [
  ["Safety check", "Safe · no injuries reported", 2],
  ["Identity verified", "Signed-in session (demo)", 2],
  ["Policy retrieved", "AUTO-••••-001", 3],
  ["New York rules retrieved", "Reviewed rules only", 3],
  ["Claim created", "CLM-1042", 4],
  ["Evidence checklist ready", "6 items", 4],
];

function Call({ app }: { app: App }) {
  const { s, set } = app;
  const done = s.callStep >= LINES.length;
  return (
    <div className="flex flex-1 flex-wrap content-start">
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5 px-8 py-7">
        <div className={`${card} flex flex-wrap items-center gap-5 rounded-[14px] px-6 py-5`}>
          <div className="grid size-14 place-items-center rounded-full bg-ink">
            <div className="flex items-center gap-[3px]">
              {[10, 20, 14, 22, 9].map((h, i) => (
                <div key={i} className={`w-[3px] rounded-sm ${i % 2 ? "bg-white" : "bg-[#7FA6F0]"}`} style={{ height: h }} />
              ))}
            </div>
          </div>
          <div className="min-w-[220px] flex-1">
            <div className="text-[17px] font-semibold">{done ? "Call summary ready" : "ClaimPilot AI assistant is listening"}</div>
            <div className="mt-[3px] text-[13px] text-muted">You&apos;re speaking with an AI, not a person · Transcript stored with your consent</div>
          </div>
          <div className="flex gap-2.5">
            <button className={`${btn2} ${s.muted ? "bg-[#FDF3E1]!" : ""}`} onClick={() => set({ muted: !s.muted })}>
              {s.muted ? "Unmute" : "Mute"}
            </button>
            <button className="cursor-pointer rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#951D13]" onClick={app.endCall}>
              End call
            </button>
          </div>
        </div>
        <div className="font-mono text-xs font-semibold tracking-[.06em] text-muted">LIVE TRANSCRIPT</div>
        <div className="flex flex-col gap-3.5">
          {LINES.slice(0, s.callStep).map((l, i) => (
            <div
              key={i}
              className={`max-w-[620px] rounded-[14px] border px-4 py-3.5 text-[15px]/[1.55] ${l.ai ? "self-start border-line bg-white" : "self-end border-[#E8EFFC] bg-[#E8EFFC]"}`}
            >
              <div className={`mb-1 text-xs font-semibold ${l.ai ? "text-[#1A4FB0]" : "text-soft"}`}>{l.ai ? "AI assistant" : "You"}</div>
              {l.text}
              {l.items?.map((it) => <div key={it} className="pl-1.5 text-soft">· {it}</div>)}
            </div>
          ))}
          {!done && (
            <div className="flex items-center gap-1.5 pl-1 text-[13px] text-faint">
              {["#8A90A0", "#B9BDC8", "#D5D8DF"].map((c) => <span key={c} className="size-1.5 rounded-full" style={{ background: c }} />)}
              Listening
            </div>
          )}
        </div>
      </div>
      <div className="flex max-w-full flex-[1_1_260px] flex-col gap-[18px] border-l border-line bg-paper2 px-6 py-7">
        <div className="text-[15px] font-semibold">What&apos;s happening</div>
        <div className="flex flex-col">
          {CALL_STEPS.map(([label, sub, th], i) => {
            const ok = s.callStep >= th;
            const cur = !ok && (i === 0 || s.callStep >= CALL_STEPS[i - 1][2]);
            return (
              <div key={label} className="flex gap-3 border-b border-line2 py-2.5">
                <div
                  className={`grid size-5 flex-none place-items-center rounded-full border-2 text-[10px] font-semibold text-white ${
                    ok ? "border-[#1E7B4F] bg-[#1E7B4F]" : cur ? "border-brand" : "border-input"
                  }`}
                >
                  {ok && "✓"}
                </div>
                <div>
                  <div className={`text-sm font-medium ${ok || cur ? "" : "text-faint"}`}>{label}</div>
                  <div className="text-xs text-muted">{ok ? sub : cur ? "In progress" : "Waiting"}</div>
                </div>
              </div>
            );
          })}
        </div>
        {done && (
          <div className={`${card} flex flex-col gap-2.5 p-4`}>
            <div className="text-sm font-semibold">Your upload link</div>
            <div className="text-[13px]/[1.5] text-muted">Text messages aren&apos;t set up in this demo, so your secure link is here.</div>
            <button className={btn} onClick={app.endCall}>Open secure upload</button>
          </div>
        )}
      </div>
    </div>
  );
}

function Claim({ app }: { app: App }) {
  const { s, say } = app;
  const est = {
    missing: ["Needed", "red"],
    uploading: ["Uploading", "blue"],
    review: ["In review", "amber"],
    verified: ["Verified", "green"],
  }[s.estimate] as [string, Tone];
  const checklist: [string, string, string, Tone][] = [
    ["Damage photos", "· 6 files", "Received", "green"],
    ["Both vehicles and plates", "", "Received", "green"],
    ["Your statement", "", "Received", "green"],
    ["Other driver's insurance", "", "Received", "green"],
    ["Dashcam footage", s.dashcam ? "" : "· optional", s.dashcam ? "Received" : "Optional", s.dashcam ? "green" : "grey"],
    ["Repair estimate", "", ...est],
    ["Police report", app.policeDone ? "" : "· we're requesting this for you", app.policeDone ? "Received" : "Requested", app.policeDone ? "green" : "amber"],
  ];
  const stage = s.approved ? 4 : app.ready ? 2 : 1;
  return (
    <div className="flex max-w-[1160px] flex-col gap-5 px-9 py-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[13px] text-muted">Claims / <span className="font-mono">CLM-1042</span></div>
          <div className="mt-1.5 text-2xl font-semibold">Two-vehicle collision · Brooklyn, NY</div>
          <div className="mt-1 text-sm text-muted">Dec 3, 2026 · 2022 sedan · Adjuster: J. Rivera</div>
        </div>
        <Pill tone={app.statusTone}>{app.status}</Pill>
      </div>
      {s.approved && (
        <div className="rounded-xl border border-[#BFE0CC] bg-[#E6F4EC] px-5 py-4 text-[15px]/[1.5] text-[#14412A]">
          <b>Your settlement of $4,350.00 was approved.</b> Payment is simulated in this demo.
        </div>
      )}
      <div className={`${card} grid grid-cols-5 overflow-hidden`}>
        {["Reported", "Collecting evidence", "Adjuster review", "Decision", "Closed"].map((label, i) => {
          const past = i < stage || s.approved;
          const now = i === stage && !s.approved;
          return (
            <div key={label} className={`border-t-[3px] px-4 py-3.5 ${past ? "border-[#1E7B4F]" : now ? "border-brand bg-brand-soft" : "border-line"}`}>
              <div className={`text-[13px] font-medium ${past || now ? "" : "text-faint"}`}>{label}</div>
              <div className="text-xs text-muted">{past ? "Done" : now ? "Now" : " "}</div>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(360px,1fr))] gap-5">
        <div className={`${card} flex flex-col p-5`}>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-base font-semibold">Evidence checklist</div>
            <div className="text-[13px] text-muted">{app.evidence} received</div>
          </div>
          {checklist.map(([name, note, st, tone]) => (
            <div key={name} className="flex items-center gap-3 border-b border-line2 py-[11px]">
              <div className="flex-1 text-sm">{name} <span className="text-faint">{note}</span></div>
              <Pill tone={tone}>{st}</Pill>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 rounded-xl border border-[#E8C25A] bg-[#FFFBEB] p-5">
            <div className="text-[15px] font-semibold">Demo kit for judges</div>
            <div className="text-[13px]/[1.5] text-soft">
              Download the sample files and upload them below yourself, or fill everything in one click.
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
              <a className={link} href="/demo/repair_estimate.pdf" download>repair_estimate.pdf</a>
              <a className={link} href="/demo/dashcam-sample.mp4" download="dashcam_footage.mp4">dashcam_footage.mp4</a>
              <button
                className={`${btn} ml-auto`}
                onClick={() => {
                  app.upload();
                  if (!s.dashcam) app.sendDashcam();
                }}
              >
                Fill with sample data
              </button>
            </div>
          </div>
          <label className="flex cursor-pointer flex-col gap-3 rounded-xl border-[1.5px] border-dashed border-[#B9C6E2] bg-white p-5 text-left hover:border-brand hover:bg-[#FBFCFF]">
            <input type="file" accept=".pdf,image/*" hidden disabled={s.estimate !== "missing"} onChange={(e) => e.target.files?.[0] && app.upload()} />
            <div className="text-[15px] font-semibold">Upload evidence</div>
            <div className="text-[13px]/[1.5] text-muted">Drag files here or browse. PDF, JPEG, PNG or WebP, up to 20 MB each.</div>
            {s.estimate === "uploading" && (
              <div className="flex w-full flex-col gap-1.5 rounded-lg bg-paper p-3">
                <div className="flex justify-between text-[13px]"><span>repair_estimate.pdf</span><span className="text-muted">{s.uploadPct}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand" style={{ width: `${s.uploadPct}%` }} /></div>
              </div>
            )}
            <span className="self-start rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white">
              {s.estimate === "missing" ? "Upload repair estimate" : s.estimate === "uploading" ? "Uploading…" : "Estimate uploaded"}
            </span>
          </label>
          <div className={`${card} flex flex-col gap-3 p-5`}>
            <div className="text-[15px] font-semibold">Dashcam footage</div>
            {s.dashcam ? (
              <>
                <video src={s.dashcam.url} controls muted playsInline className="w-full rounded-lg bg-black" />
                <div className="text-[13px] text-muted">{s.dashcam.name} · sent to your adjuster</div>
              </>
            ) : (
              <>
                <div className="text-[13px]/[1.5] text-muted">
                  If your car has a dashcam, send the clip from a minute before to a minute after the crash. Video shows what happened better than a description.
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <label className={btn}>
                    Choose video
                    <input type="file" accept="video/*" hidden onChange={(e) => e.target.files?.[0] && app.sendDashcam(e.target.files[0])} />
                  </label>
                  <button className={btn2} onClick={() => app.sendDashcam()}>Use sample clip</button>
                </div>
              </>
            )}
          </div>
          <div className={`${card} flex flex-col gap-2.5 p-5`}>
            <div className="text-[15px] font-semibold">Deadlines</div>
            <div className="text-sm/[1.5]">Submit your repair estimate by <b>Dec 17, 2026</b></div>
            <div className="text-xs/[1.5] text-muted">Source: <span className="text-brand">ClaimPilot claim guidelines</span> · synthetic demo rule</div>
            <div className="flex items-center justify-between border-t border-line2 pt-3">
              <div className="text-sm">Questions about your claim?</div>
              <button className={`${link} text-sm font-medium`} onClick={() => say("Message sent to J. Rivera (simulated). Expect a reply within 1 business day.")}>
                Contact a person
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
