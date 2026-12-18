import { useRef, useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Send, X, Bot, Loader2 } from "lucide-react";
import { askChatbot } from "@/lib/ai.functions";
import { buildDocs, useStore } from "@/lib/store";

type Msg = { role: "user" | "assistant"; content: string };

export function Chatbot() {
  const store = useStore();
  const ask = useServerFn(askChatbot);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: "Halo! Saya asisten StokGuard. Tanyakan stok, pengajuan, atau hash ledger." }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);

  const send = async () => {
    const q = input.trim();
    if (!q || busy) return;
    setInput("");
    const history = msgs.slice(1).slice(-10);
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setBusy(true);
    try {
      const r = await ask({ data: { question: q, history, docs: buildDocs(store) } });
      setMsgs((m) => [...m, { role: "assistant", content: r.error ?? r.answer.replace(/\*\*/g, "") }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: "Maaf, terjadi kesalahan. Coba lagi." }]);
    } finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen((o) => !o)} aria-label="Buka chatbot" className="fixed bottom-5 right-5 z-20 grid size-14 place-items-center rounded-full bg-[image:var(--gradient-primary)] text-primary-foreground shadow-[var(--shadow-glow)]">
        {open ? <X /> : <MessageCircle />}
      </button>
      {open && (
        <div className="fixed bottom-24 right-5 z-20 flex h-[480px] max-h-[calc(100dvh-16rem)] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-2xl">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Bot className="size-5 text-primary" /><div><div className="text-sm font-semibold">Asisten StokGuard</div><div className="text-[11px] text-muted-foreground">RAG · Groq AI</div></div>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-8 rounded-lg bg-primary px-3 py-2 text-primary-foreground" : "mr-8 whitespace-pre-wrap rounded-lg bg-muted px-3 py-2"}>{m.content}</div>
            ))}
            {busy && <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Mencari di data…</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex gap-2 border-t border-border p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Contoh: barang apa yang stoknya rendah?" className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
            <button type="submit" disabled={busy} aria-label="Kirim" className="rounded-md bg-primary px-3 text-primary-foreground disabled:opacity-50"><Send className="size-4" /></button>
          </form>
        </div>
      )}
    </>
  );
}
