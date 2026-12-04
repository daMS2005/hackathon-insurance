"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { btn, btn2, type Tone } from "./ui";

// Scripted demo of CLM-1042, ported from the ClaimPilot desktop prototype.
// Everything here is simulated; the adjuster queue also lists live claims from the API.

export const DRAFT =
  "Requesting a copy of the collision report for an incident on December 3, 2026 in Brooklyn, NY involving a 2022 sedan insured under our policy. The insured has authorized this request. Please advise of any fee or additional identification required.";

export const LINES = [
  { ai: true, text: "Thank you for calling ClaimPilot. I'm your AI claims assistant. Before we begin, are you somewhere safe? Has anyone been injured?" },
  { ai: false, text: "I'm fine. Someone hit my car in Brooklyn. The front bumper is damaged." },
  {
    ai: true,
    text: "I'll help you open a claim. When it's safe to do so, please collect the following:",
    items: ["Photos of the damaged areas.", "Photos of both vehicles and license plates.", "The other driver's insurance information.", "Witness contact information, if available.", "Dashcam footage, if your car has a dashcam."],
  },
  { ai: true, text: "Your claim number is CLM-1042. I've prepared a secure link to upload everything. Is there anything else I can help with?" },
];

type Ev = { t: string; who: string; what: string };
export type Tab = "overview" | "evidence" | "investigation" | "settlement" | "activity";
export type TaskId = "police" | "est" | "dmg";

const initial = () => ({
  iScreen: "home" as "home" | "call" | "claim",
  aScreen: "queue" as "queue" | "claim" | "live" | "policyholders" | "compliance" | "analytics",
  live: null as null | { id: string; number: string },
  tab: "overview" as Tab,
  invTask: "police" as TaskId,
  callStep: 0,
  muted: false,
  estimate: "missing" as "missing" | "uploading" | "review" | "verified",
  uploadPct: 0,
  police: "open" as "open" | "sent" | "done",
  estTask: "open" as "open" | "done",
  damage: "open" as "open" | "done",
  approved: false,
  reason: "",
  draft: DRAFT,
  modal: null as null | "draft" | "settle",
  docSel: 0,
  filter: "All",
  q: "",
  analyzing: false,
  lastRun: "14:06",
  events: [
    { t: "14:06", who: "ClaimPilot AI", what: "Analysis run: summary, 3 tasks and 1 conflict flagged" },
    { t: "14:04", who: "ClaimPilot AI", what: "Evidence checklist generated (6 items)" },
    { t: "14:03", who: "ClaimPilot AI", what: "Claim CLM-1042 created from voice intake" },
    { t: "14:02", who: "Alex Morgan", what: "Consented to call transcript storage" },
  ] as Ev[],
});
export type State = ReturnType<typeof initial>;

const onTheme = (cb: () => void) => (addEventListener("cp-theme", cb), () => removeEventListener("cp-theme", cb));
const now = () => new Date().toTimeString().slice(0, 5);

function useClaimPilot() {
  const [s, setS] = useState(initial);
  const [toast, setToast] = useState("");
  const set = (p: Partial<State> | ((s: State) => Partial<State>)) =>
    setS((prev) => ({ ...prev, ...(typeof p === "function" ? p(prev) : p) }));
  const log = (who: string, what: string) => set((p) => ({ events: [{ t: now(), who, what }, ...p.events] }));
  const say = setToast;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // The scripted call reveals one transcript line every 1.8 s.
  useEffect(() => {
    if (s.iScreen !== "call" || s.callStep >= LINES.length) return;
    const t = setTimeout(() => set((p) => ({ callStep: p.callStep + 1 })), 1800);
    return () => clearTimeout(t);
  }, [s.iScreen, s.callStep]);

  useEffect(() => {
    if (s.estimate !== "uploading") return;
    const t = setTimeout(() => {
      if (s.uploadPct + 9 < 100) return set({ uploadPct: s.uploadPct + 9 });
      set({ estimate: "review", uploadPct: 100 });
      log("Alex Morgan", "Uploaded repair_estimate.pdf");
      log("ClaimPilot AI", "Extracted fields from repair estimate (total $4,850, p.2)");
      say("Repair estimate uploaded. Your adjuster will review it.");
    }, 120);
    return () => clearTimeout(t);
  }, [s.estimate, s.uploadPct]);

  const uploaded = s.estimate === "review" || s.estimate === "verified";
  const policeDone = s.police === "done";
  const received = 4 + Number(uploaded) + Number(policeDone);
  const tasks = [
    {
      id: "police" as TaskId, name: "Obtain police report", due: "Due Dec 10", blocking: !policeDone,
      st: policeDone ? "Completed" : s.police === "sent" ? "Awaiting response" : "Awaiting approval",
      tone: (policeDone ? "green" : "red") as Tone,
    },
    {
      id: "est" as TaskId, name: "Verify repair estimate", due: "Due Dec 12", blocking: s.estTask !== "done",
      st: s.estTask === "done" ? "Completed" : uploaded ? "Ready to verify" : "Waiting on insured",
      tone: (s.estTask === "done" ? "green" : uploaded ? "amber" : "red") as Tone,
    },
    {
      id: "dmg" as TaskId, name: "Confirm damage location", due: "Due Dec 8", blocking: false,
      st: s.damage === "done" ? "Completed" : "Needs review",
      tone: (s.damage === "done" ? "green" : "amber") as Tone,
    },
  ];
  const blocking = tasks.filter((t) => t.blocking);
  const ready = blocking.length === 0;

  return {
    s, set, log, say, toast,
    uploaded, policeDone, ready, tasks, blocking,
    evidence: `${received}/6`,
    evidencePct: Math.round((received / 6) * 100),
    openTasks: tasks.filter((t) => t.st !== "Completed").length,
    status: s.approved ? "Approved" : ready ? "Ready for review" : "Investigating",
    statusTone: (s.approved ? "grey" : ready ? "green" : "blue") as Tone,
    canApprove: ready && s.reason.trim().length > 0 && !s.approved,
    startCall: () => set({ iScreen: "call", callStep: 1 }),
    endCall: () => {
      set({ iScreen: "claim" });
      say("Call ended. Your claim CLM-1042 is open.");
    },
    upload: () => s.estimate === "missing" && set({ estimate: "uploading", uploadPct: 0 }),
    runAnalysis: () => {
      if (s.analyzing) return;
      set({ analyzing: true });
      setTimeout(() => {
        set({ analyzing: false, lastRun: now() });
        log("ClaimPilot AI", "Analysis re-run with current evidence");
        say("Analysis updated.");
      }, 1400);
    },
  };
}
export type App = ReturnType<typeof useClaimPilot>;
const Ctx = createContext<App | null>(null);
export const useApp = () => useContext(Ctx)!;

const MODALS = {
  draft: ["Approve records request?", "This marks the police report request as sent. In this demo nothing leaves ClaimPilot. An audit event will be written.", "Approve request"],
  settle: ["Approve $4,350.00 settlement?", "This writes an audit event, updates the insured's portal and records a simulated payment. It can't be undone in this demo.", "Approve settlement"],
};

export default function ClaimPilot({ children }: { children: ReactNode }) {
  const app = useClaimPilot();
  const { s, set, log, say } = app;
  const insured = !usePathname().startsWith("/adjuster");
  const router = useRouter();
  const clerk = useClerk();
  // /insured?autoplay plays the whole story: call, claim, sample evidence, then the insurer's view.
  const auto = useRef(false);
  useEffect(() => {
    if (!location.search.includes("autoplay")) return;
    auto.current = true;
    app.startCall();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!auto.current) return;
    const later = (f: () => void, ms: number) => {
      const t = setTimeout(f, ms);
      return () => clearTimeout(t);
    };
    if (s.iScreen === "call" && s.callStep >= LINES.length) return later(app.endCall, 2500);
    if (s.iScreen === "claim" && s.estimate === "missing") return later(app.upload, 2500);
    if (s.estimate === "review")
      return later(() => {
        auto.current = false;
        set({ aScreen: "claim", tab: "evidence", docSel: 0 });
        router.push("/adjuster");
      }, 3000);
  }, [s.iScreen, s.callStep, s.estimate]); // eslint-disable-line react-hooks/exhaustive-deps
  // Set by /login's demo accounts; sessionStorage is browser-only, so the server renders no name.
  const rawUser = useSyncExternalStore(() => () => {}, () => sessionStorage.getItem("claimpilot-user"), () => null);
  const user = rawUser ? (JSON.parse(rawUser) as { name: string }) : null;
  // Theme: saved choice, else the OS setting. The server always renders light.
  const dark = useSyncExternalStore(onTheme, () => localStorage.getItem("cp-theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"), () => "light") === "dark";

  function confirmModal() {
    if (s.modal === "draft") {
      set({ police: "sent", modal: null });
      log("J. Rivera", "Approved police report request (simulated, nothing sent)");
      say("Request approved. Nothing was actually sent.");
    } else if (s.modal === "settle") {
      set({ approved: true, modal: null });
      log("J. Rivera", "Approved settlement of $4,350.00 (simulated payment)");
      say("Settlement approved. The insured's portal is updated.");
    }
  }

  const nav = insured
    ? [
        { label: "Home", on: s.iScreen === "home", go: () => set({ iScreen: "home" }) },
        { label: "Claims", on: s.iScreen !== "home", go: () => set({ iScreen: "claim" }) },
      ]
    : [
        { label: "Claims queue", on: s.aScreen === "queue" || s.aScreen === "claim" || s.aScreen === "live", go: () => set({ aScreen: "queue" }) },
        { label: "Policyholders", on: s.aScreen === "policyholders", go: () => set({ aScreen: "policyholders" }) },
        { label: "Compliance", on: s.aScreen === "compliance", go: () => set({ aScreen: "compliance" }) },
        { label: "Analytics", on: s.aScreen === "analytics", go: () => set({ aScreen: "analytics" }) },
      ];
  const roleBtn = (on: boolean) => `cursor-pointer rounded-[5px] px-3 py-[5px] font-medium text-white ${on ? "bg-[#2F6FE4]" : ""}`;
  const modal = s.modal && MODALS[s.modal];

  return (
    <div className={`cp flex min-h-screen flex-col bg-paper text-ink ${dark ? "dark" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-4 bg-night px-5 py-2 text-[13px] text-[#C9D2E6]">
        <div className="flex items-center gap-2.5">
          <span className="hidden font-semibold text-[#9FB3DA] sm:inline">Demo</span>
          <span className="hidden sm:inline">Viewing as</span>
          <div className="flex rounded-[7px] bg-white/8 p-[3px]">
            <Link href="/insured" className={roleBtn(insured)}>Insured · Alex Morgan</Link>
            <Link href="/adjuster" className={roleBtn(!insured)} onClick={() => s.iScreen === "call" && set({ iScreen: "claim" })}>
              Adjuster · J. Rivera
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {user && <span>Signed in as <b className="font-medium text-white">{user.name}</b></span>}
          <button
            className="cursor-pointer hover:text-white"
            onClick={() => {
              localStorage.setItem("cp-theme", dark ? "light" : "dark");
              dispatchEvent(new Event("cp-theme"));
            }}
          >
            {dark ? "Light mode" : "Dark mode"}
          </button>
          <button
            className="cursor-pointer hover:text-white"
            onClick={async () => {
              // Works for both demo accounts (sessionStorage) and Clerk accounts.
              sessionStorage.removeItem("claimpilot-user");
              await clerk.signOut().catch(() => {});
              window.location.assign("/login");
            }}
          >
            Sign out
          </button>
          <button
            className="cursor-pointer rounded-md border border-white/18 px-2.5 py-[5px] hover:bg-white/8"
            onClick={() => {
              set(initial());
              say("Demo reset.");
            }}
          >
            Reset demo
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className={`flex flex-none items-center gap-1 overflow-x-auto px-3.5 py-3 md:w-[220px] md:flex-col md:items-stretch md:py-[22px] ${insured ? "border-r border-line bg-paper2" : "bg-navy"}`}>
          <div className="mr-2 flex items-center gap-2.5 px-2 md:mr-0 md:pb-[22px]">
            <div className={`grid size-[26px] place-items-center rounded-[7px] font-mono text-[11px] font-semibold text-white ${insured ? "bg-brand" : "bg-[#2F6FE4]"}`}>CP</div>
            <div className={`text-[15px] font-semibold ${insured ? "" : "text-white"}`}>ClaimPilot</div>
          </div>
          {nav.map((n) => (
            <button
              key={n.label}
              onClick={n.go}
              className={`cursor-pointer rounded-[7px] px-2.5 py-[9px] text-left text-sm font-medium whitespace-nowrap ${
                insured
                  ? n.on ? "bg-info-bg text-info" : "text-soft hover:bg-hover"
                  : n.on ? "bg-white/10 text-white" : "text-[#C9D2E6] hover:bg-white/14"
              }`}
            >
              {n.label}
            </button>
          ))}
          <div className="hidden flex-1 md:block" />
          {insured ? (
            <div className="hidden items-center gap-2.5 px-2 pt-3 md:flex">
              <div className="grid size-[30px] place-items-center rounded-full bg-info-bg text-xs font-semibold">AM</div>
              <div className="text-[13px] font-medium">Alex Morgan</div>
            </div>
          ) : (
            <div className="hidden px-2 pt-3 text-[13px] font-medium text-white md:block">J. Rivera · Adjuster</div>
          )}
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <Ctx.Provider value={app}>{children}</Ctx.Provider>
        </main>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(11,20,39,.45)] p-5" onClick={() => set({ modal: null })}>
          <div className="flex w-full max-w-[460px] flex-col gap-3.5 rounded-[14px] bg-card p-6 shadow-[0_20px_50px_rgba(11,20,39,.3)]" onClick={(e) => e.stopPropagation()}>
            <div className="text-lg font-semibold">{modal[0]}</div>
            <div className="text-sm/[1.6] text-soft">{modal[1]}</div>
            <div className="mt-1.5 flex justify-end gap-2.5">
              <button className={btn2} onClick={() => set({ modal: null })}>Cancel</button>
              <button className={btn} onClick={confirmModal}>{modal[2]}</button>
            </div>
          </div>
        </div>
      )}
      {app.toast && (
        <div className="fixed bottom-6 left-1/2 z-60 max-w-[90vw] -translate-x-1/2 rounded-[10px] bg-navy px-[18px] py-3 text-sm text-white shadow-[0_10px_30px_rgba(11,20,39,.3)]">
          {app.toast}
        </div>
      )}
    </div>
  );
}
