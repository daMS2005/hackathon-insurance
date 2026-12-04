"use client";

// Opens the ElevenLabs voice widget (bottom-right) by pressing its start button.
export default function CallButton() {
  function call() {
    const root = document.querySelector("elevenlabs-convai")?.shadowRoot;
    const start = Array.from(root?.querySelectorAll("button") ?? []).find((b) => /call|start/i.test(b.textContent ?? ""));
    start?.click();
  }
  return (
    <button onClick={call} className="rounded-xl border border-white/25 px-6 py-3 font-medium text-white hover:bg-white/10">
      Call to report an accident
    </button>
  );
}
