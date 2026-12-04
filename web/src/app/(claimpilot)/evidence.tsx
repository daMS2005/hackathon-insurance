"use client";

import { useCallback, useEffect, useState } from "react";
import { card } from "./ui";

const URL_ = `${process.env.NEXT_PUBLIC_API_URL}/claims/CLM-1042/evidence`;
type Item = { id: string; kind: string; extracted?: { filename?: string }; created_at: string; url: string };
const LABEL: Record<string, string> = { dashcam_video: "Dashcam video", photo: "Photo", document: "Document", audio_statement: "Audio statement" };

// Real evidence for CLM-1042 from the API (signed URLs play directly). The insured side can upload.
export default function EvidenceGallery({ canUpload }: { canUpload?: boolean }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [status, setStatus] = useState("");
  const load = useCallback(
    () =>
      fetch(URL_)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setItems)
        .catch(() => setStatus("Couldn't load evidence from the API.")),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function upload(files: FileList | null) {
    for (const f of Array.from(files ?? [])) {
      setStatus(`Uploading ${f.name}…`);
      const r = await fetch(`${URL_}?filename=${encodeURIComponent(f.name)}`, { method: "POST", headers: { "Content-Type": f.type }, body: f }).catch(() => null);
      if (!r?.ok) return setStatus(`Upload of ${f.name} failed${r ? ` (${r.status})` : ""}.`);
    }
    setStatus("Uploaded. Your adjuster can see it now.");
    load();
  }

  return (
    <div className={`${card} flex flex-col gap-3.5 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[15px] font-semibold">{canUpload ? "Photos and dashcam video" : "Evidence from the insured"}</div>
          <div className="text-[13px] text-muted">Anything that shows what happened: dashcam footage, photos of the damage, documents.</div>
        </div>
        {canUpload && (
          <label className="cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover">
            Add photos or video
            <input type="file" multiple accept="image/*,video/*,audio/*,application/pdf" className="hidden" onChange={(e) => upload(e.target.files)} />
          </label>
        )}
      </div>
      {status && <div className="text-[13px] text-muted">{status}</div>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-3">
        {items?.map((it) => (
          <div key={it.id} className="flex flex-col gap-1.5 rounded-lg border border-line2 bg-paper2 p-2">
            {it.kind === "dashcam_video" || /\.(mp4|mov|webm)$/i.test(it.extracted?.filename ?? "") ? (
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
            )}
            <div className="truncate text-[13px] font-medium">{it.extracted?.filename ?? it.kind}</div>
            <div className="text-xs text-muted">
              {LABEL[it.kind] ?? it.kind} · {new Date(it.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </div>
          </div>
        ))}
        {items?.length === 0 && <div className="text-sm text-muted">No evidence yet.</div>}
      </div>
    </div>
  );
}
