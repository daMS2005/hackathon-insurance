"use client";

import { useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

export default function Chat({ api }: { api: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: input }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const r = await fetch(`${api}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, session_id: sessionId }),
      });
      const data = await r.json();
      setSessionId(data.session_id);
      setMessages([...next, { role: "assistant", content: data.reply ?? "Something went wrong." }]);
    } catch {
      setMessages([...next, { role: "assistant", content: "Could not reach the assistant." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {messages.map((m, i) => (
          <p key={i} className={m.role === "user" ? "font-medium" : "whitespace-pre-wrap text-zinc-700 dark:text-zinc-300"}>
            {m.role === "user" ? "You: " : "Assistant: "}
            {m.content}
          </p>
        ))}
        {busy && <p className="text-zinc-500">Thinking… (this can take a minute)</p>}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Am I covered for a rear-end collision on policy AUTO-DEMO-001?"
          className="flex-1 rounded border border-zinc-300 bg-transparent px-3 dark:border-zinc-700 py-2"
        />
        <button disabled={busy} className="rounded bg-black px-4 py-2 text-white dark:bg-white dark:text-black disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}
