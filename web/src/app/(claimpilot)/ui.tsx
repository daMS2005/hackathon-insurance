import type { ReactNode } from "react";

export type Tone = "green" | "amber" | "red" | "blue" | "grey" | "indigo";

const TONES: Record<Tone, string> = {
  green: "bg-[#E6F4EC] text-ok",
  amber: "bg-[#FDF3E1] text-[#8A5A0B]",
  red: "bg-[#FDECEA] text-danger",
  blue: "bg-[#E8EFFC] text-[#1A4FB0]",
  grey: "bg-line2 text-soft",
  indigo: "bg-[#EEF0FA] text-[#3B3F9E]",
};

export const card = "rounded-xl border border-line bg-white";
export const btn = "cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover";
export const btn2 = "cursor-pointer rounded-lg border border-input bg-white px-4 py-2.5 text-sm font-medium hover:bg-paper2";
export const link = "cursor-pointer text-brand hover:underline";

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`rounded-full px-[9px] py-[3px] text-xs font-medium whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`h-fit rounded px-[7px] py-[3px] font-mono text-[11px] font-semibold tracking-[.06em] ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Row({ k, children }: { k: ReactNode; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line2 py-[9px] text-sm">
      <span className="text-muted">{k}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}
