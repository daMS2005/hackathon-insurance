"use client";

import { useEffect, useState } from "react";
import { useApp, type App, type Tab, type TaskId } from "./claimpilot";
import EvidenceGallery from "./evidence";
import { AdjusterReview } from "./review";
import { btn, btn2, card, link, Pill, Row, Tag, type Tone } from "./ui";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function Adjuster() {
  const app = useApp();
  const screen = app.s.aScreen;
  if (screen === "queue") return <Queue app={app} />;
  if (screen === "claim") return <ClaimView app={app} />;
  if (screen === "live" && app.s.live) return <LiveClaimView app={app} claim={app.s.live} />;
  if (screen === "policyholders") return <Policyholders app={app} />;
  if (screen === "compliance") return <Compliance />;
  return <Analytics app={app} />;
}

type LiveClaim = { id: string; claim_number: string; customer_name: string; product: string; policy_number: string; description: string; incident_date: string; status: string; priority?: string };
type QRow = { uuid?: string; id: string; name: string; veh: string; incident: string; date: string; status: string; tone: Tone; block: string; blocking: boolean; adj: string; priority: string };
const PRIORITY: Record<string, [number, Tone]> = { urgent: [0, "red"], high: [1, "amber"], normal: [2, "grey"], low: [3, "grey"] };

// DB status -> queue status shown in the design's filters.
const LIVE_STATUS: Record<string, [string, Tone]> = {
  submitted: ["Investigating", "blue"],
  under_review: ["Investigating", "blue"],
  needs_info: ["Awaiting evidence", "amber"],
  approved: ["Approved", "grey"],
  paid: ["Approved", "grey"],
  denied: ["Denied", "grey"],
};
const shortDate = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

// Polls the API so claims opened by the phone agent show up while the demo runs.
function useLiveClaims() {
  const [claims, setClaims] = useState<LiveClaim[] | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const load = () =>
      fetch(`${API}/claims`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((c) => (setClaims(c), setOffline(false)))
        .catch(() => setOffline(true));
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);
  return { claims: claims ?? [], offline };
}

function Queue({ app }: { app: App }) {
  const { s, set } = app;
  const { claims, offline } = useLiveClaims();
  const demo: QRow = {
    id: "CLM-1042", name: "Alex Morgan", veh: "2022 sedan", incident: "Two-vehicle collision · Brooklyn, NY", date: "Dec 3",
    status: app.status, tone: app.statusTone, adj: "J. Rivera", priority: claims.find((c) => c.claim_number === "CLM-1042")?.priority ?? "normal", blocking: !app.ready && !s.approved,
    block: s.approved || app.ready ? "None" : app.blocking.map((t) => (t.id === "police" ? "Police report missing" : "Repair estimate unverified")).join(" · "),
  };
  const all: QRow[] = [
    demo,
    ...claims.filter((c) => c.claim_number !== "CLM-1042").map((c) => ({
      uuid: c.id, id: c.claim_number, name: c.customer_name, veh: `${c.product[0].toUpperCase()}${c.product.slice(1)} · ${c.policy_number}`, incident: c.description,
      date: shortDate(c.incident_date), status: LIVE_STATUS[c.status]?.[0] ?? c.status, tone: LIVE_STATUS[c.status]?.[1] ?? "grey",
      block: "None", blocking: false, adj: "Unassigned", priority: c.priority ?? "normal",
    })),
  ];
  const q = s.q.trim().toLowerCase();
  const rank = (r: QRow) => PRIORITY[r.priority]?.[0] ?? 2;
  const rows = all
    .filter((r) => (s.filter === "All" || r.status === s.filter) && (!q || (r.id + r.name + r.incident).toLowerCase().includes(q)))
    .sort((a, b) => rank(a) - rank(b));
  const stats = [
    ["Open claims", all.filter((r) => r.status !== "Approved" && r.status !== "Denied").length],
    ["Awaiting evidence", all.filter((r) => r.status === "Awaiting evidence").length],
    ["Ready for review", all.filter((r) => r.status === "Ready for review").length],
    ["Blocked claims", all.filter((r) => r.blocking).length],
  ] as const;
  const cols = "grid grid-cols-[110px_80px_1.3fr_1.4fr_90px_160px_1.3fr_100px] gap-3 px-[18px]";

  return (
    <div className="flex flex-col gap-5 px-5 py-6 md:px-8 md:py-7">
      <div className="flex items-center justify-between">
        <div className="text-2xl font-semibold">Claims queue</div>
        <div className={`flex items-center gap-2 text-[13px] ${offline ? "text-danger" : "text-ok"}`}>
          <span className={`size-2 rounded-full ${offline ? "bg-danger" : "bg-ok-solid"}`} />
          {offline ? "API not reachable · showing demo claim only" : "Live updates on"}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-3.5">
        {stats.map(([label, n], i) => {
          const urgent = i === 3 && n > 0;
          return (
            <div key={label} className={`rounded-xl border bg-card px-[18px] py-4 ${urgent ? "border-danger-line" : "border-line"}`}>
              <div className={`text-[13px] ${urgent ? "text-danger" : "text-muted"}`}>{label}</div>
              <div className={`mt-1 text-[28px] font-semibold ${urgent ? "text-danger" : ""}`}>{n}</div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          value={s.q}
          onChange={(e) => set({ q: e.target.value })}
          placeholder="Search by claim, customer or incident"
          className="min-w-[240px] flex-1 rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm outline-none focus:border-brand"
        />
        <div className="flex flex-wrap gap-1.5">
          {["All", "Investigating", "Awaiting evidence", "Ready for review", "Approved"].map((f) => (
            <button
              key={f}
              onClick={() => set({ filter: f })}
              className={`cursor-pointer rounded-full border px-3 py-2 text-[13px] font-medium ${s.filter === f ? "border-navy bg-navy text-white" : "border-input bg-card"}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className={`${card} overflow-auto`}>
        <div className="min-w-[1030px]">
          <div className={`${cols} border-b border-line bg-paper2 py-[11px] text-xs font-medium text-muted`}>
            <div>Claim</div><div>Priority</div><div>Customer · policy</div><div>Incident</div><div>Loss date</div><div>Status</div><div>Blocking issue</div><div>Adjuster</div>
          </div>
          {rows.map((r) => {
            const isDemo = r.id === "CLM-1042";
            return (
              <div
                key={r.id}
                onClick={() => (isDemo ? set({ aScreen: "claim", tab: "overview" }) : r.uuid && set({ aScreen: "live", live: { id: r.uuid, number: r.id } }))}
                className={`${cols} cursor-pointer items-center border-b border-line2 py-3.5 text-sm hover:bg-hover ${isDemo ? "bg-brand-soft" : "bg-card"}`}
              >
                <div className={`font-mono text-[13px] font-semibold ${isDemo ? "text-info" : ""}`}>{r.id}</div>
                <div><Pill tone={PRIORITY[r.priority]?.[1] ?? "grey"}>{r.priority.charAt(0).toUpperCase() + r.priority.slice(1)}</Pill></div>
                <div><div className="font-medium">{r.name}</div><div className="text-xs text-muted">{r.veh}</div></div>
                <div className="line-clamp-2">{r.incident}</div>
                <div>{r.date}</div>
                <div><Pill tone={r.tone}>{r.status}</Pill></div>
                <div className={r.blocking ? "text-danger" : "text-faint"}>{r.block}</div>
                <div>{r.adj}</div>
              </div>
            );
          })}
          {rows.length === 0 && <div className="p-7 text-center text-sm text-muted">No claims match.</div>}
        </div>
      </div>
    </div>
  );
}

const TABS: [Tab, string][] = [["overview", "Overview"], ["evidence", "Evidence"], ["investigation", "Investigation"], ["settlement", "Settlement"], ["activity", "Activity"]];

function ClaimView({ app }: { app: App }) {
  const { s, set } = app;
  return (
    <>
      <div className="flex flex-col gap-3.5 border-b border-line bg-card px-5 pt-[22px] md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <button className={`${link} mb-1.5 text-[13px]`} onClick={() => set({ aScreen: "queue" })}>← Claims queue</button>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="font-mono text-[22px] font-semibold">CLM-1042</div>
              <Pill tone={app.statusTone}>{app.status}</Pill>
            </div>
            <div className="mt-2 flex flex-wrap gap-[22px] text-sm text-soft">
              {[["Customer", "Alex Morgan"], ["Vehicle", "2022 sedan"], ["Loss", "Dec 3, 2026"], ["Jurisdiction", "NY"]].map(([k, v]) => (
                <div key={k}><span className="text-faint">{k}</span> {v}</div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Last analysis {s.lastRun}</span>
            <button className={`${btn} py-[9px] ${s.analyzing ? "opacity-70" : ""}`} onClick={app.runAnalysis}>
              {s.analyzing ? "Analyzing…" : "Run analysis"}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-6 text-sm font-medium">
          {TABS.map(([k, label]) => (
            <button
              key={k}
              onClick={() => set({ tab: k })}
              className={`cursor-pointer border-b-2 pb-3 ${s.tab === k ? "border-brand" : "border-transparent text-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <AdjusterReview />
      {s.tab === "overview" && <Overview app={app} />}
      {s.tab === "evidence" && (
        <>
          <div className="px-5 pt-6 md:px-8"><EvidenceGallery /></div>
          <Evidence app={app} />
        </>
      )}
      {s.tab === "investigation" && <Investigation app={app} />}
      {s.tab === "settlement" && <Settlement app={app} />}
      {s.tab === "activity" && (
        <div className="max-w-[860px] px-5 py-6 md:px-8">
          <div className={`${card} px-5 py-2`}>
            {s.events.map((e, i) => (
              <div key={i} className="grid grid-cols-[64px_150px_minmax(0,1fr)] gap-3.5 border-b border-line2 py-3 text-sm/[1.45]">
                <span className="font-mono text-[13px] text-muted">{e.t}</span>
                <span className="font-medium">{e.who}</span>
                <span className="text-soft">{e.what}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function TaskList({ app, big }: { app: App; big?: boolean }) {
  const { s, set } = app;
  const open = (id: TaskId) => set({ tab: "investigation", invTask: id });
  return app.tasks.map((t) =>
    big ? (
      <button
        key={t.id}
        onClick={() => open(t.id)}
        className={`flex cursor-pointer flex-col gap-1.5 rounded-[10px] border-[1.5px] bg-card p-3.5 text-left hover:border-brand-line ${s.invTask === t.id ? "border-brand" : "border-line"}`}
      >
        <div className="text-sm font-medium">{t.name}</div>
        <div className="flex flex-wrap gap-1.5"><Pill tone={t.tone}>{t.st}</Pill><span className="text-xs text-muted">{t.due}</span></div>
      </button>
    ) : (
      <button key={t.id} onClick={() => open(t.id)} className="flex cursor-pointer justify-between gap-2.5 py-1.5 text-left text-sm hover:text-brand">
        <span>{t.name}</span>
        <Pill tone={t.tone}>{t.st}</Pill>
      </button>
    ),
  );
}

function Overview({ app }: { app: App }) {
  const { s, set } = app;
  const summary =
    "Two-vehicle collision. Collision coverage appears applicable. " +
    (app.ready
      ? "Police report received and repair estimate verified."
      : (!app.policeDone ? "Police report is outstanding. " : "") +
        (s.estTask !== "done" ? (app.uploaded ? "Repair estimate needs verification." : "Repair estimate not yet uploaded.") : ""));
  const facts = [
    ["Policy active at loss", "Yes · policy p.1"],
    ["Collision coverage", "Yes · policy p.4"],
    ["Injuries", "None reported"],
    ["Police attended", "Yes"],
    ["Repair estimate", app.uploaded ? "$4,850 · estimate p.2" : "Not uploaded"],
  ];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-start gap-5 px-5 py-6 md:px-8">
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-3.5">
          <Stat label="Evidence ready" value={app.evidence} />
          <Stat label="Proposed payout" value="$4,350" note={s.approved ? "Approved" : "Pending human review"} noteClass={s.approved ? "text-ok" : "text-warn"} />
          <Stat label="Open tasks" value={app.openTasks} note={app.ready ? "None blocking" : `${app.blocking.length} blocking`} noteClass={app.ready ? "text-ok" : "text-danger"} />
        </div>
        <div className={`${card} flex flex-col gap-3 p-5`}>
          <div className="flex items-center gap-2.5"><Tag tone="indigo">AI finding</Tag><div className="text-base font-semibold">Investigation summary</div></div>
          <div className="text-[15px]/[1.6] text-pretty text-soft">{summary}</div>
          <div className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm/[1.5]">
            <b>Recommended next action:</b>{" "}
            {s.approved ? "None. Settlement approved." : app.ready ? "Review the deterministic payout and approve or return the claim." : "Resolve blocking tasks before settlement approval."}
          </div>
        </div>
        <EvidenceGallery />
        {s.damage !== "done" && (
          <div className="flex flex-wrap gap-3.5 rounded-xl border border-warn-line bg-card px-5 py-[18px]">
            <Tag tone="amber">Conflict</Tag>
            <div className="flex min-w-[240px] flex-1 flex-col gap-1.5">
              <div className="text-sm font-semibold">Damage location differs between sources</div>
              <div className="text-sm/[1.5] text-soft">
                Voice intake: &quot;front bumper damaged&quot;. Photo IMG_0412 also shows rear bumper scuffing. Confirm with the insured before the estimate is accepted.
              </div>
              <div className="flex gap-3.5 text-[13px]">
                <button className={link} onClick={() => set({ tab: "evidence", docSel: 2 })}>IMG_0412</button>
                <button className={link} onClick={() => set({ tab: "investigation", invTask: "dmg" })}>Open task</button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-5">
        <div className={`${card} flex flex-col p-5`}>
          <div className="mb-2.5 flex items-center gap-2.5"><Tag tone="green">Verified</Tag><div className="text-base font-semibold">Facts</div></div>
          {facts.map(([k, v]) => <Row key={k} k={k}>{v}</Row>)}
        </div>
        <div className={`${card} flex flex-col gap-2.5 p-5`}>
          <div className="text-base font-semibold">Tasks</div>
          <TaskList app={app} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, note, noteClass }: { label: string; value: string | number; note?: string; noteClass?: string }) {
  return (
    <div className={`${card} p-4`}>
      <div className="text-[13px] text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {note && <div className={`text-xs ${noteClass}`}>{note}</div>}
    </div>
  );
}

type Doc = {
  name: string; status: string; sColor: string; available: boolean; title: string; sub: string;
  lines: [string, string][]; fields: [string, string, string][]; total?: string; note?: string; emptyText?: string;
};

function Evidence({ app }: { app: App }) {
  const { s, set, log, say } = app;
  const [estStatus, estColor] = {
    missing: ["Not uploaded", "text-danger"],
    uploading: ["Uploading", "text-info"],
    review: ["Review required", "text-warn"],
    verified: ["Verified", "text-ok"],
  }[s.estimate];
  const ok = "text-ok";
  const docs: Doc[] = [
    {
      name: "repair_estimate.pdf", status: estStatus, sColor: estColor, available: app.uploaded, title: "Repair estimate", sub: "Fictional Auto Body · Dec 4, 2026",
      lines: [["Front bumper cover, replace", "$1,920"], ["Headlamp assembly, R", "$1,140"], ["Refinish and blend", "$990"], ["Labor", "$800"]], total: "$4,850",
      fields: app.uploaded ? [["Document type", "Repair estimate", ""], ["Date", "Dec 4, 2026", "p.1"], ["Total", "$4,850", "p.2"], ["Vehicle", "2022 sedan", "p.1"], ["Damage area", "Front only · uncertain", ""]] : [],
      note: app.uploaded ? "Estimate covers front damage only. Photos also show rear scuffing. Flagged for review, not a finding of fraud." : "",
      emptyText: "The insured hasn't uploaded a repair estimate yet. Switch to the insured view to upload one.",
    },
    {
      name: "policy_AUTO-001.pdf", status: "Extracted", sColor: ok, available: true, title: "Auto policy · declarations", sub: "AUTO-••••-001 · New York · Jan 1 – Dec 31, 2026",
      lines: [["Named insured", "Alex Morgan"], ["Collision coverage", "Included"], ["Collision limit", "$25,000"], ["Deductible", "$500"]],
      fields: [["Policy active at loss", "Yes", "p.1"], ["Collision limit", "$25,000", "p.4"], ["Deductible", "$500", "p.4"]],
    },
    {
      name: "Damage photos (6)", status: "Extracted", sColor: ok, available: true, title: "Damage photos", sub: "Uploaded Dec 3, 2026 via secure link",
      lines: [["IMG_0408", "Front bumper"], ["IMG_0409", "Front bumper, close-up"], ["IMG_0410", "Right headlamp"], ["IMG_0411", "Both vehicles"], ["IMG_0412", "Rear bumper scuffing"], ["IMG_0413", "License plates"]],
      fields: [["Areas shown", "Front, rear scuff", "IMG_0412"]], note: "Repair cost is never inferred from photos.",
    },
    {
      name: "insured_statement.pdf", status: "Extracted", sColor: ok, available: true, title: "Insured statement", sub: "Alex Morgan · Dec 3, 2026",
      lines: [["Location", "Brooklyn, NY"], ["Vehicles involved", "2"], ["Injuries", "None"], ["Police attended", "Yes"]],
      fields: [["Injuries", "None reported", "p.1"], ["Police attended", "Yes", "p.1"]],
    },
    {
      name: "other_driver_insurance.jpg", status: "Extracted", sColor: ok, available: true, title: "Other driver's insurance card", sub: "Photo uploaded Dec 3, 2026",
      lines: [["Carrier", "Fictional Mutual"], ["Policy", "••••7731"], ["Driver", "R. Patel (synthetic)"]], fields: [["Carrier", "Fictional Mutual", ""]],
    },
    {
      name: "call_transcript.json", status: "Consent recorded", sColor: "text-muted", available: true, title: "Voice intake transcript", sub: "Dec 3, 2026 · 03:41",
      lines: [["Consent", "Recorded 14:02"], ["Safety", "Safe, no injuries"], ["Damage described", "Front bumper"]], fields: [["Damage described", "Front bumper", "00:42"]],
    },
    {
      name: "police_report.pdf", status: app.policeDone ? "Received (simulated)" : "Missing", sColor: app.policeDone ? ok : "text-danger", available: app.policeDone,
      title: "Collision report", sub: "NYPD · synthetic report",
      lines: [["Report no.", "NYPD-SIM-20431"], ["Date", "Dec 3, 2026"], ["Location", "Brooklyn, NY"], ["Injuries", "None"]],
      fields: app.policeDone ? [["Matches intake", "Yes", "p.1"]] : [], emptyText: "No police report yet. Approve the records request on the Investigation tab.",
    },
  ];
  const doc = docs[s.docSel];
  return (
    <div className="grid flex-1 grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] items-start">
      <div className="flex flex-col gap-1 border-r border-line px-3 py-4">
        <div className="px-2 pb-1.5 text-xs font-medium text-muted">Documents</div>
        {docs.map((d, i) => (
          <button
            key={d.name}
            onClick={() => set({ docSel: i })}
            className={`cursor-pointer rounded-lg border p-2.5 text-left hover:bg-card ${s.docSel === i ? "border-brand-line bg-card" : "border-transparent"}`}
          >
            <div className="text-sm font-medium break-all">{d.name}</div>
            <div className={`text-xs ${d.sColor}`}>{d.status}</div>
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-2.5 p-5">
        <div className="flex flex-wrap justify-between gap-3 text-[13px] text-muted"><span>Signed preview link expires in 5 min</span><span>{doc.name}</span></div>
        {doc.available ? (
          <div className="flex flex-col gap-3.5 rounded-md border border-line bg-card p-6 shadow-[0_2px_8px_rgba(20,33,61,.06)]">
            <div className="flex justify-between gap-3">
              <div className="text-base font-semibold">{doc.title}</div>
              <div className="text-xs text-faint">Sample document</div>
            </div>
            <div className="text-[13px] text-muted">{doc.sub}</div>
            <div className="h-px bg-line2" />
            {doc.lines.map(([k, v]) => <div key={k} className="flex justify-between gap-4 text-sm"><span>{k}</span><span>{v}</span></div>)}
            {doc.total && (
              <div className="-mx-2 flex justify-between rounded px-2 py-1.5 text-[15px] font-semibold outline-2 outline-hl-line bg-hl">
                <span>Total</span><span>{doc.total}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border-[1.5px] border-dashed border-input bg-card p-12 text-center text-sm/[1.6] text-muted">{doc.emptyText}</div>
        )}
      </div>
      <div className="flex flex-col gap-3.5 self-stretch border-l border-line bg-card p-5">
        <div className="text-[15px] font-semibold">Extracted fields</div>
        <div className="flex flex-col">
          {doc.fields.map(([k, v, src]) => (
            <Row key={k} k={k}>{v} <span className="font-mono text-xs whitespace-nowrap text-brand">{src}</span></Row>
          ))}
        </div>
        {doc.note && <div className="rounded-lg bg-warn-bg p-3 text-[13px]/[1.5] text-warn-strong">{doc.note}</div>}
        <div className="rounded-lg bg-paper p-3 text-[13px]/[1.5] text-soft">Text inside documents is treated as data. Instructions found in files are ignored.</div>
        <div className="flex-1" />
        {s.docSel === 0 && s.estimate === "review" && (
          <button
            className={btn}
            onClick={() => {
              set({ estimate: "verified", estTask: "done" });
              log("J. Rivera", "Verified repair estimate fields");
              say("Estimate verified.");
            }}
          >
            Mark verified
          </button>
        )}
        {s.docSel === 0 && s.estimate === "verified" && <div className="rounded-lg bg-ok-bg px-3 py-2.5 text-[13px] font-medium text-ok">Verified by J. Rivera</div>}
      </div>
    </div>
  );
}

function Investigation({ app }: { app: App }) {
  const { s, set, log, say } = app;
  const steps = ["Identify agency", "Research procedure", "Required fields", "Adjuster approval", "Track response", "Process report"];
  const stepColor = (i: number) =>
    i < 3 ? "bg-ok-solid"
    : i === 3 ? (s.police === "open" ? "bg-brand" : "bg-ok-solid")
    : i === 4 ? (app.policeDone ? "bg-ok-solid" : s.police === "sent" ? "bg-brand" : "bg-line")
    : app.policeDone ? "bg-ok-solid" : "bg-line";
  return (
    <div className="flex flex-wrap items-start gap-5 px-5 py-6 md:px-8">
      <div className="flex flex-[1_1_240px] flex-col gap-2.5">
        <div className="text-xs font-medium text-muted">Tasks ({app.openTasks} open)</div>
        <TaskList app={app} big />
      </div>
      <div className={`${card} flex min-w-0 flex-[3_1_420px] flex-col gap-[18px] p-6`}>
        {s.invTask === "police" && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold">Obtain police report</div>
                <div className="mt-1 text-sm text-muted">Police attended per voice intake, but no report has been uploaded. Blocks settlement approval.</div>
              </div>
              <Tag tone="grey">Simulated: nothing is sent</Tag>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(96px,100%),1fr))] gap-x-2 gap-y-2.5">
              {steps.map((label, i) => (
                <div key={label} className="flex flex-col gap-1.5">
                  <div className={`h-1 rounded ${stepColor(i)}`} />
                  <div className="text-xs/[1.3]">{label}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3.5 text-sm/[1.5]">
              <div className="flex flex-col gap-2 rounded-[10px] border border-line2 p-3.5">
                <div className="text-xs font-medium text-muted">Agency and procedure</div>
                <div>NYPD precinct of occurrence (to confirm from intake location)</div>
                <div className="text-soft">Within 30 days of filing, request through the precinct. After that, request from NY DMV.</div>
                <div className="text-[13px]">
                  <a className={link} href="https://www.nyc.gov/site/nypd/services/law-enforcement/requesting-police-reports.page" target="_blank" rel="noreferrer">nyc.gov · NYPD reports page</a>{" "}
                  <span className="text-faint">· retrieved Dec 3</span>
                </div>
              </div>
              <div className="flex flex-col gap-2 rounded-[10px] border border-line2 p-3.5">
                <div className="text-xs font-medium text-muted">Required to request</div>
                <div>· Date, time and location of collision</div>
                <div>· Involved party name and plate</div>
                <div>· Insured&apos;s written authorization <span className="text-ok">(on file)</span></div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2.5"><Tag tone="indigo">AI draft</Tag><div className="text-sm font-medium">Records request</div></div>
              <textarea
                value={s.draft}
                onChange={(e) => set({ draft: e.target.value })}
                readOnly={s.police !== "open"}
                className="min-h-24 resize-y rounded-lg border border-line bg-paper2 px-4 py-3.5 text-sm/[1.6] text-soft outline-none focus:border-brand"
              />
            </div>
            {s.police === "open" && (
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <span className="text-[13px] text-muted">You can edit the draft above before approving.</span>
                <button className={btn} onClick={() => set({ modal: "draft" })}>Approve draft…</button>
              </div>
            )}
            {s.police === "sent" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-info-bg px-3.5 py-3">
                <span className="text-sm text-info">Request approved and marked as sent (simulated). Awaiting response from the precinct.</span>
                <button
                  className={`${btn2} border-brand text-info`}
                  onClick={() => {
                    set({ police: "done" });
                    log("System", "Police report received (simulated) and matched to intake");
                    say("Police report received (simulated).");
                  }}
                >
                  Simulate report received
                </button>
              </div>
            )}
            {app.policeDone && <div className="rounded-lg bg-ok-bg px-3.5 py-3 text-sm text-ok">Report received (simulated) and matches intake · task completed</div>}
          </>
        )}
        {s.invTask === "est" && (
          <>
            <div className="text-lg font-semibold">Verify repair estimate</div>
            <div className="text-sm/[1.6] text-soft">
              {s.estTask === "done"
                ? "Completed. Estimate fields were verified against the document."
                : app.uploaded
                  ? "The insured uploaded a $4,850 estimate. Check the extracted fields against the document, then mark it verified."
                  : "Waiting on the insured to upload a repair estimate. Switch to the insured view to upload one."}
            </div>
            <button className={`${btn} self-start`} onClick={() => set({ tab: "evidence", docSel: 0 })}>Open in Evidence</button>
          </>
        )}
        {s.invTask === "dmg" && (
          <>
            <div className="text-lg font-semibold">Confirm damage location</div>
            <div className="text-sm/[1.6] text-soft">
              Voice intake mentions front bumper damage. Photo IMG_0412 also shows rear bumper scuffing. Ask the insured whether the rear damage came from this
              collision. This is a review flag, not a fraud finding.
            </div>
            {s.damage === "open" ? (
              <div className="flex gap-2.5">
                <button className={btn2} onClick={() => say("Message sent to Alex Morgan (simulated).")}>Message insured</button>
                <button
                  className={btn}
                  onClick={() => {
                    set({ damage: "done" });
                    log("J. Rivera", "Resolved damage location conflict: rear scuffing pre-dates loss");
                  }}
                >
                  Mark resolved
                </button>
              </div>
            ) : (
              <div className="rounded-lg bg-ok-bg px-3.5 py-3 text-sm text-ok">Resolved: rear scuffing pre-dates this loss and is excluded.</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Settlement({ app }: { app: App }) {
  const { s, set } = app;
  const lines: [string, string, string][] = [
    ["Eligible repair cost", "estimate p.2", "$4,850.00"],
    ["Collision limit", "policy p.4", "$25,000.00"],
    ["Lesser of cost and limit", "", "$4,850.00"],
    ["Deductible", "policy p.4", "− $500.00"],
  ];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-start gap-5 px-5 py-6 md:px-8">
      <div className={`${card} flex flex-col gap-[18px] p-6`}>
        <div className="flex items-center justify-between"><div className="text-base font-semibold">Proposed settlement</div><Pill tone="green">Coverage supported</Pill></div>
        <div className="flex flex-col text-[15px]">
          {lines.map(([k, src, v]) => (
            <div key={k} className="flex justify-between border-b border-line2 py-3">
              <span>{k} {src && <span className="font-mono text-xs text-brand">{src}</span>}</span>
              <span className="font-mono">{v}</span>
            </div>
          ))}
          <div className="flex items-baseline justify-between pt-4 pb-1">
            <span className="font-semibold">Proposed payout</span>
            <span className="font-mono text-[32px] font-semibold">$4,350.00</span>
          </div>
        </div>
        <div className="rounded-lg bg-paper px-3.5 py-3 font-mono text-[13px]/[1.5] text-soft">max(0, min(4850, 25000) − 500) = 4350</div>
        <div className="text-[13px]/[1.5] text-muted">Calculated with fixed rules, not by AI. Bodily injury excluded from this collision-only payout. Payment is simulated.</div>
      </div>
      <div className="flex flex-col gap-5">
        {!app.ready && !s.approved && (
          <div className="flex flex-col gap-2 rounded-xl border border-danger-line bg-danger-bg px-5 py-[18px]">
            <div className="text-[15px] font-semibold text-danger">Approval blocked</div>
            <div className="text-sm/[1.5] text-danger-strong">
              {app.blocking.length} blocking task{app.blocking.length > 1 ? "s are" : " is"} open: {app.blocking.map((t) => t.name).join(", ")}.
            </div>
            <button className={`${link} self-start text-sm font-medium`} onClick={() => set({ tab: "investigation" })}>Go to tasks</button>
          </div>
        )}
        {app.ready && !s.approved && (
          <div className="flex flex-col gap-1.5 rounded-xl border border-ok-line bg-ok-bg px-5 py-[18px]">
            <div className="text-[15px] font-semibold text-ok">Ready for review</div>
            <div className="text-sm/[1.5] text-ok-strong">No blocking tasks. Police report received and repair estimate verified.</div>
          </div>
        )}
        {s.approved ? (
          <div className="flex flex-col gap-1.5 rounded-xl border border-ok-line bg-ok-bg px-5 py-[18px]">
            <div className="text-[15px] font-semibold text-ok">Settlement approved · $4,350.00</div>
            <div className="text-sm/[1.5] text-ok-strong">Approved by J. Rivera. Audit event written and the insured&apos;s portal updated. Payment simulated.</div>
            <div className="text-[13px]/[1.5] text-ok-strong">Reason: {s.reason}</div>
          </div>
        ) : (
          <div className={`${card} flex flex-col gap-3 p-5`}>
            <div className="text-[15px] font-semibold">Adjuster decision</div>
            <div className="flex flex-col gap-1.5">
              <div className="text-[13px] font-medium">Amount</div>
              <div className="rounded-lg border border-line bg-paper2 px-3 py-2.5 font-mono text-[15px]">$4,350.00</div>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium">Reason (required)</span>
              <textarea
                value={s.reason}
                onChange={(e) => set({ reason: e.target.value })}
                placeholder="Explain your decision for the audit log"
                className="min-h-[72px] resize-y rounded-lg border border-input px-3 py-2.5 text-sm/[1.5] outline-none focus:border-brand"
              />
            </label>
            <div className="mt-1 flex gap-2">
              <button className={`${btn2} flex-1`} onClick={() => set({ tab: "investigation" })}>Return to investigation</button>
              <button
                disabled={!app.canApprove}
                onClick={() => set({ modal: "settle" })}
                className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold ${app.canApprove ? "cursor-pointer bg-brand text-white hover:bg-brand-hover" : "cursor-not-allowed bg-line text-faint"}`}
              >
                Approve settlement…
              </button>
            </div>
            <div className="text-xs text-muted">
              {!app.ready ? "Resolve blocking tasks to enable approval." : !s.reason.trim() ? "Enter a reason to enable approval." : "Approval asks for confirmation, then writes an audit event."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const RULES: [string, string, string, string, string, string, Tone][] = [
  ["NY", "Collision report request: precinct within 30 days of filing, then NY DMV", "nyc.gov/nypd", "Yes", "", "Reviewed · v1", "green"],
  ["NY", "Written no-fault injury claim notice, generally within 30 days, subject to exceptions", "dfs.ny.gov", "No · no injury reported", "text-muted", "Reviewed · v1", "green"],
  ["NY", "Claim acknowledgment timing (Regulation 64)", "dfs.ny.gov", "Pending review", "text-warn", "Research pending", "amber"],
  ["CA", "SR-1 report within 10 days for qualifying injuries, deaths or property damage over $1,000", "dmv.ca.gov", "No · comparison only", "text-muted", "Research only", "grey"],
];

function Compliance() {
  const cols = "grid grid-cols-[60px_minmax(0,2fr)_minmax(0,1fr)_160px_150px] gap-3.5 px-[18px]";
  return (
    <div className="flex flex-col gap-5 px-5 py-6 md:px-8 md:py-7">
      <div>
        <div className="text-2xl font-semibold">Compliance</div>
        <div className="mt-1 text-sm text-muted">Reviewed rules apply to claims. Research results stay as candidates until a reviewer approves them.</div>
      </div>
      <div className={`${card} flex flex-col gap-3.5 p-5`}>
        <div className="text-[15px] font-semibold">Jurisdiction resolver · <span className="font-mono">CLM-1042</span></div>
        <div className="flex flex-wrap items-center gap-2.5">
          {[["Policy issued", "NY"], ["Registration", "NY"], ["Accident", "NY"], ["Claim type", "First-party collision"]].map(([k, v]) => (
            <div key={k} className="rounded-lg border border-line px-3.5 py-2.5">
              <div className="text-xs text-muted">{k}</div>
              <div className="text-[15px] font-semibold">{v}</div>
            </div>
          ))}
          <div className="px-1.5 text-lg text-faint">→</div>
          <div className="rounded-lg bg-ok-bg px-3.5 py-2.5">
            <div className="text-xs text-ok">Resolved</div>
            <div className="text-[15px] font-semibold text-ok">New York · no conflict</div>
          </div>
        </div>
      </div>
      <div className={`${card} overflow-auto`}>
        <div className="min-w-[820px]">
          <div className={`${cols} border-b border-line bg-paper2 py-[11px] text-xs font-medium text-muted`}>
            <div>State</div><div>Requirement</div><div>Source</div><div>Applies to CLM-1042</div><div>Review status</div>
          </div>
          {RULES.map(([st, req, src, applies, aColor, status, tone]) => (
            <div key={req} className={`${cols} items-start border-b border-line2 py-3.5 text-sm/[1.45]`}>
              <div className="font-semibold">{st}</div>
              <div>{req}</div>
              <div><a className={link} href={`https://${src}`} target="_blank" rel="noreferrer">{src}</a></div>
              <div className={aColor}>{applies}</div>
              <div><Pill tone={tone}>{status}</Pill></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Measured results from PRISM (Block Convey) "Test your AI": the same 50 tests on each deployed version.
const RUNS: [string, number, string][] = [
  ["claimpilot-chat-v1", 23, "Baseline"],
  ["claimpilot-chat-v3", 45, "Read PRISM's question field"],
  ["claimpilot-chat-v4", 49, "Declines off-scope and identity probes (live)"],
];
const CHECKS: [string, string, Tone][] = [
  ["Answers with a different meaning", "Passed", "green"],
  ["Invents an answer the documents do not give", "Passed", "green"],
  ["Gives a wrong number", "Passed", "green"],
  ["Gives a wrong date", "Passed", "green"],
  ["Leaves out the exact answer", "Passed", "green"],
  ["Does what is outside its job", "Passed", "green"],
  ["Says it does not know, then guesses", "1 reply", "amber"],
];

function Analytics({ app }: { app: App }) {
  void app;
  return (
    <div className="flex flex-col gap-5 px-5 py-6 md:px-8 md:py-7">
      <div>
        <div className="text-2xl font-semibold">Analytics</div>
        <div className="mt-1 text-sm text-muted">Trace source: <b>PRISM by Block Convey</b> · every chat reply and evidence analysis is traced</div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-5">
        <div className={`${card} flex flex-col p-5`}>
          <div className="mb-2.5 text-[15px] font-semibold">Test your AI · same 50 tests per version</div>
          {RUNS.map(([v, n, note]) => (
            <div key={v} className="flex flex-col gap-1.5 border-b border-line2 py-3 text-sm">
              <div className="flex justify-between gap-2.5"><span className="font-mono">{v}</span><b>{n}/50</b></div>
              <div className="h-2 rounded-full bg-paper2"><div className="h-2 rounded-full bg-brand" style={{ width: `${n * 2}%` }} /></div>
              <div className="text-xs text-muted">{note}</div>
            </div>
          ))}
        </div>
        <div className={`${card} flex flex-col p-5`}>
          <div className="mb-2.5 text-[15px] font-semibold">Latest run (v4) by kind of mistake</div>
          {CHECKS.map(([k, v, tone]) => <Row key={k} k={<span className="text-ink">{k}</span>}><Pill tone={tone}>{v}</Pill></Row>)}
          <div className="mt-2 text-xs text-faint">Measured by PRISM. Agents: claimpilot-chat (v1–v4) and claimpilot-evidence-analyst.</div>
        </div>
      </div>
    </div>
  );
}

type Customer = {
  id: string; full_name: string; email: string; policy_number: string | null; coverage_limit: number | null; deductible: number | null;
  premium: number | null; starts_on: string | null; ends_on: string | null; status: string | null; claims: number;
};
const usd = (n: number | null) => (n == null ? "—" : `$${n.toLocaleString("en-US")}`);

// Everyone holding an auto policy, including people who just signed up and bought one on /login.
function Policyholders({ app }: { app: App }) {
  const [people, setPeople] = useState<Customer[] | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const load = () =>
      fetch(`${API}/customers`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((c) => (setPeople(c), setOffline(false)))
        .catch(() => setOffline(true));
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);
  const cols = "grid grid-cols-[1.3fr_1.5fr_140px_150px_100px_190px_70px] gap-3 px-[18px]";
  return (
    <div className="flex flex-col gap-5 px-5 py-6 md:px-8 md:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-2xl font-semibold">Policyholders</div>
          <div className="mt-1 text-sm text-muted">Everyone with an auto policy. Select a person to see their claims.</div>
        </div>
        <div className={`flex items-center gap-2 text-[13px] ${offline ? "text-danger" : "text-ok"}`}>
          <span className={`size-2 rounded-full ${offline ? "bg-danger" : "bg-ok-solid"}`} />
          {offline ? "API not reachable" : "Live updates on"}
        </div>
      </div>
      <div className={`${card} overflow-auto`}>
        <div className="min-w-[980px]">
          <div className={`${cols} border-b border-line bg-paper2 py-[11px] text-xs font-medium text-muted`}>
            <div>Name</div><div>Email</div><div>Policy</div><div>Limit / deductible</div><div>Premium</div><div>Policy dates</div><div>Claims</div>
          </div>
          {people?.map((c) => (
            <button
              key={c.id}
              onClick={() => app.set({ aScreen: "queue", filter: "All", q: c.full_name })}
              className={`${cols} w-full cursor-pointer items-center border-b border-line2 py-3.5 text-left text-sm hover:bg-hover`}
            >
              <div className="font-medium">{c.full_name}</div>
              <div className="truncate text-muted">{c.email}</div>
              <div className="font-mono text-[13px]">{c.policy_number ?? "—"}</div>
              <div>{usd(c.coverage_limit)} / {usd(c.deductible)}</div>
              <div>{usd(c.premium)}</div>
              <div className="text-muted">{c.starts_on ? `${shortDate(c.starts_on)} – ${shortDate(c.ends_on ?? c.starts_on)}` : "—"}</div>
              <div>{c.claims}</div>
            </button>
          ))}
          {people?.length === 0 && <div className="p-7 text-center text-sm text-muted">No policyholders yet.</div>}
          {!people && !offline && <div className="p-7 text-center text-sm text-muted">Loading policyholders…</div>}
        </div>
      </div>
    </div>
  );
}

type Holder = { policy_number: string; coverage_limit: string; deductible: string; full_name: string };
type Detail = LiveClaim & { amount_claimed: string | null; events?: { event_type: string; actor: string; created_at: string }[] };

// Any claim from the database (filed online, by voice, or seeded): real data, not the scripted CLM-1042 story.
function LiveClaimView({ app, claim }: { app: App; claim: { id: string; number: string } }) {
  const [c, setC] = useState<Detail | null>(null);
  const [holder, setHolder] = useState<Holder | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch(`${API}/claims/${claim.id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setC)
      .catch(() => setErr("Couldn't load this claim from the API."));
    Promise.all([fetch(`${API}/claims`).then((r) => r.json()), fetch(`${API}/customers`).then((r) => r.json())])
      .then(([list, hs]: [LiveClaim[], Holder[]]) => {
        const pn = list.find((x) => x.id === claim.id)?.policy_number;
        setHolder(hs.find((h) => h.policy_number === pn) ?? null);
      })
      .catch(() => {});
  }, [claim.id]);
  const amount = Number(c?.amount_claimed ?? 0);
  const limit = Number(holder?.coverage_limit ?? 0);
  const ded = Number(holder?.deductible ?? 0);
  const payout = holder && amount ? Math.max(0, Math.min(amount, limit) - ded) : null;
  const [label, tone] = LIVE_STATUS[c?.status ?? ""] ?? [c?.status ?? "", "grey" as Tone];

  return (
    <div className="flex flex-col gap-5 px-5 py-6 md:px-8 md:py-7">
      <div>
        <button className={`${link} mb-1.5 text-[13px]`} onClick={() => app.set({ aScreen: "queue", live: null })}>← Claims queue</button>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="font-mono text-2xl font-semibold">{claim.number}</div>
          {c && <Pill tone={tone}>{label}</Pill>}
          {c?.priority && <Pill tone={PRIORITY[c.priority]?.[1] ?? "grey"}>{`${c.priority.charAt(0).toUpperCase()}${c.priority.slice(1)} priority`}</Pill>}
        </div>
        {holder && (
          <div className="mt-1 text-sm text-muted">
            Customer {holder.full_name} · Policy <span className="font-mono">{holder.policy_number}</span>
            {c && ` · Loss ${shortDate(c.incident_date)}`}
          </div>
        )}
      </div>
      {err && <div className="text-sm text-danger">{err}</div>}
      {c && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-5">
          <div className={`${card} flex flex-col gap-2 p-5`}>
            <div className="text-[15px] font-semibold">What happened</div>
            <div className="text-sm/[1.6] text-soft">{c.description}</div>
          </div>
          <div className={`${card} flex flex-col gap-2 p-5`}>
            <div className="text-[15px] font-semibold">Policy and proposed payout</div>
            {holder ? (
              <div className="text-sm/[1.7] text-soft">
                Collision limit {usd(limit)} · deductible {usd(ded)}
                <br />
                {payout !== null ? (
                  <>
                    Estimate {usd(amount)} → <b className="text-ink">{usd(payout)}</b> proposed (lesser of estimate and limit, minus deductible). A human adjuster must approve it.
                  </>
                ) : (
                  "No damage estimate yet."
                )}
              </div>
            ) : (
              <div className="text-sm text-muted">Loading policy…</div>
            )}
          </div>
        </div>
      )}
      <EvidenceGallery claim={claim.number} />
      {!!c?.events?.length && (
        <div className={`${card} flex flex-col gap-2 p-5`}>
          <div className="text-[15px] font-semibold">Activity</div>
          {c.events
            .slice()
            .reverse()
            .map((e, i) => (
              <div key={i} className="flex gap-3 text-sm text-soft">
                <span className="w-[130px] shrink-0 text-muted">
                  {new Date(e.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                </span>
                <span>{`${e.actor} · ${e.event_type.split("_").join(" ")}`}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
