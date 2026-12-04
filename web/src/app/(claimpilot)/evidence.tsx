"use client";

import { useCallback, useEffect, useState } from "react";
import { SAMPLES } from "../samples";
import { card, Pill, type Tone } from "./ui";

type Analysis = {
  category?: string; title?: string; annotation?: string; error?: string;
  findings?: { text: string; where?: string }[]; red_flags?: string[];
  consistency?: "consistent" | "inconsistent" | "unclear"; model?: string;
};
type Item = { id: string; kind: string; extracted?: { filename?: string; analysis?: Analysis }; created_at: string; url: string };

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replaceAll("_", " ");
const CONSISTENCY: Record<string, [string, Tone]> = {
  consistent: ["Consistent with the claim", "green"],
  inconsistent: ["Inconsistent with the claim", "red"],
  unclear: ["Unclear", "amber"],
};

// Evidence for CLM-1042 from the API, with the AI analyst's reading of each file.
// The insured sees what each file was sorted as; the adjuster sees the full analysis.
export default function EvidenceGallery({ canUpload, claim = "CLM-1042" }: { canUpload?: boolean; claim?: string }) {
  const URL_ = `${process.env.NEXT_PUBLIC_API_URL}/claims/${claim}/evidence`;
  const [items, setItems] = useState<Item[] | null>(null);
  const [status, setStatus] = useState("");
  const load = useCallback(
    () =>
      fetch(URL_)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setItems)
        .catch(() => setStatus("Couldn't load evidence from the API.")),
    [URL_],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function addSample(s: { file: string; url: string }) {
    const b = await fetch(s.url).then((r) => r.blob());
    upload([new File([b], s.file, { type: b.type })]);
  }

  function drop(e: React.DragEvent) {
    if (!canUpload) return;
    e.preventDefault();
    const sample = e.dataTransfer.getData("text/x-demo-sample");
    if (sample) addSample(JSON.parse(sample));
    else upload(e.dataTransfer.files);
  }

  async function upload(files: FileList | File[] | null) {
    for (const f of Array.from(files ?? [])) {
      setStatus(`Uploading ${f.name}… AI is sorting and reading your evidence.`);
      const r = await fetch(`${URL_}?filename=${encodeURIComponent(f.name)}`, { method: "POST", headers: { "Content-Type": f.type }, body: f }).catch(() => null);
      if (!r?.ok) return setStatus(`Upload of ${f.name} failed${r ? ` (${r.status})` : ""}. Try again or use a smaller file.`);
      const a: Analysis | undefined = (await r.json())?.extracted?.analysis;
      setStatus(a?.title ? `Added ${f.name}: sorted as ${label(a.category ?? "evidence").toLowerCase()}, "${a.title}".` : `Added ${f.name}.`);
    }
    load();
  }

  const media = (it: Item) =>
    it.kind === "dashcam_video" || /\.(mp4|mov|webm)$/i.test(it.extracted?.filename ?? "") ? (
      <video src={it.url} controls preload="metadata" className="aspect-video w-full rounded bg-black" />
    ) : it.kind === "photo" ? (
      // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL, not a static asset
      <img src={it.url} alt={it.extracted?.filename ?? "Evidence photo"} className="aspect-video w-full rounded object-cover" />
    ) : it.kind === "audio_statement" ? (
      <audio src={it.url} controls className="w-full" />
    ) : (
      <a href={it.url} target="_blank" rel="noreferrer" className="grid aspect-video place-items-center rounded bg-line2 text-sm text-brand hover:underline">
        Open document
      </a>
    );
  const meta = (it: Item) => (
    <div className="text-xs text-muted">
      {it.extracted?.filename ?? it.kind}, {new Date(it.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
    </div>
  );

  const groups = new Map<string, Item[]>();
  for (const it of items ?? []) {
    const c = it.extracted?.analysis?.category ?? "not sorted yet";
    groups.set(c, [...(groups.get(c) ?? []), it]);
  }

  return (
    <div className={`${card} flex flex-col gap-3.5 p-5`} onDragOver={(e) => canUpload && e.preventDefault()} onDrop={drop}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[15px] font-semibold">{canUpload ? "Photos and dashcam video" : "Evidence from the insured"}</div>
          <div className="text-[13px] text-muted">
            {canUpload
              ? "Add anything that shows what happened. Our AI sorts and reads each file for your adjuster."
              : "AI findings, not verified facts. Check each one against the file before relying on it."}
          </div>
        </div>
        {canUpload && (
          <label className="cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover">
            Add photos or video
            <input type="file" multiple accept="image/*,video/*,audio/*,application/pdf" className="hidden" onChange={(e) => upload(e.target.files)} />
          </label>
        )}
      </div>
      {canUpload && (
        <div className="flex flex-col gap-2 rounded-lg border-[1.5px] border-dashed border-brand-line bg-paper2 p-3">
          <div className="text-[13px] text-soft">Drop files anywhere on this card. Judges: drag a sample in, or click one, and see what the AI catches.</div>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button
                key={s.file}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/x-demo-sample", JSON.stringify(s))}
                onClick={() => addSample(s)}
                title={`${s.what}. AI should notice: ${s.catch}`}
                className="cursor-grab rounded-md border border-line bg-card px-2.5 py-1.5 text-left text-xs hover:border-brand"
              >
                <div className="font-medium">{s.file}</div>
                <div className="text-muted">{s.catch}</div>
              </button>
            ))}
          </div>
        </div>
      )}
      {status && <div className="text-[13px] text-muted" role="status">{status}</div>}
      {items?.length === 0 && <div className="text-sm text-muted">No evidence yet.</div>}

      {canUpload ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-3">
          {items?.map((it) => (
            <div key={it.id} className="flex flex-col gap-1.5 rounded-lg border border-line2 bg-paper2 p-2">
              {media(it)}
              <div className="text-[13px] font-medium">{it.extracted?.analysis?.title ?? it.extracted?.filename}</div>
              {it.extracted?.analysis?.category && <div><Pill tone="blue">{label(it.extracted.analysis.category)}</Pill></div>}
              {meta(it)}
            </div>
          ))}
        </div>
      ) : (
        [...groups].map(([cat, list]) => (
          <section key={cat} className="flex flex-col gap-3">
            <h3 className="border-b border-line2 pb-1.5 text-sm font-semibold text-soft">{label(cat)} ({list.length})</h3>
            {list.map((it) => {
              const a = it.extracted?.analysis;
              const cons = a?.consistency && CONSISTENCY[a.consistency];
              return (
                <div key={it.id} className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-4 rounded-lg border border-line2 bg-paper2 p-3">
                  <div className="flex flex-col gap-1.5">{media(it)}{meta(it)}</div>
                  <div className="flex flex-col gap-2.5 text-sm/[1.5]">
                    {!a || a.error ? (
                      <div className="text-muted">{a?.error ? `AI couldn't read this file: ${a.error}` : "Not analysed yet."}</div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{a.title}</span>
                          {cons && <Pill tone={cons[1]}>{cons[0]}</Pill>}
                        </div>
                        {a.annotation && <p className="text-soft">{a.annotation}</p>}
                        {!!a.red_flags?.length && (
                          <ul className="flex flex-col gap-1 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-danger-strong">
                            {a.red_flags.map((f) => <li key={f}>{f}</li>)}
                          </ul>
                        )}
                        {!!a.findings?.length && (
                          <ul className="flex flex-col gap-1.5">
                            {a.findings.map((f) => (
                              <li key={f.text}>
                                {f.text} {f.where && <span className="text-xs text-brand">({f.where})</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                        {a.model && <div className="text-xs text-faint">Read by {a.model}</div>}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        ))
      )}
    </div>
  );
}
