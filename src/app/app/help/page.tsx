"use client";
// Self-help centre: chat with Nzeru (answers from the knowledge base)
// and browse the articles. Every fix found here is a ticket avoided.
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { BookOpen, Loader2, PlusCircle, Search, Send } from "lucide-react";
import { api, useApi } from "@/lib/client";
import type { KbArticle } from "@/lib/queries";
import { AiTag, Button, Card, SectionTitle } from "@/components/ui";
import { NzeruMark } from "@/components/Logo";

type Msg = { role: "user" | "assistant"; content: string; source?: string };

const STARTERS = ["My VPN keeps disconnecting", "I'm locked out of my account", "How do I check my leave balance?", "Outlook isn't receiving emails"];

// Minimal markdown: **bold** and line breaks.
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? <b key={i} className="text-white">{part.slice(2, -2)}</b> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

export default function Help() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm Nzeru, the Thandiza assistant. Tell me what's wrong and I'll try to fix it with you before we raise a ticket." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const { data: articles } = useApi<KbArticle[]>("/api/kb");
  const end = useRef<HTMLDivElement>(null);

  // Keep the newest message in view. (Braces matter: scrollIntoView() can
  // return a Promise in newer browsers, and React would treat a returned
  // value as a cleanup function and crash.)
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: "user" as const, content: text.trim() }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const r = await api<{ reply: string; source: string }>("/api/kb/ask", { json: { messages: next.slice(1).map(({ role, content }) => ({ role, content })) } });
      setMsgs([...next, { role: "assistant", content: r.reply, source: r.source }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "Sorry, something went wrong. Please raise a ticket." }]);
    } finally {
      setBusy(false);
    }
  }

  const shown = articles?.filter((a) => `${a.title} ${a.category} ${a.keywords}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Help centre</h1>
        <p className="mt-1 text-sm text-white/50">Most issues can be fixed in under two minutes. Ask Nzeru or browse the guides.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="flex h-[min(640px,calc(100vh-14rem))] flex-col p-0">
          <div className="flex items-center gap-2 border-b border-white/5 px-5 py-3.5 text-sm font-semibold text-white">
            <NzeruMark size={24} /> Ask Nzeru
            <span className="ml-auto text-[11px] font-normal text-white/40">Answers from the official knowledge base</span>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {msgs.map((m, i) => m.role === "user" ? (
              <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-violet-brand px-4 py-2.5 text-sm text-snow">{m.content}</div>
            ) : (
              <div key={i} className="flex gap-2.5">
                <NzeruMark size={26} />
                <div className="max-w-[85%] space-y-2">
                  <div className="whitespace-pre-line rounded-2xl rounded-tl-sm bg-white/[0.05] px-4 py-3 text-sm leading-relaxed text-white/80"><Rich text={m.content} /></div>
                  {m.source && <AiTag source={m.source} />}
                </div>
              </div>
            ))}
            {busy && <div className="flex items-center gap-2 text-xs text-violet-soft"><Loader2 size={13} className="animate-spin" /> Nzeru is looking through the guides…</div>}
            {msgs.length === 1 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {STARTERS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/65 hover:border-violet-brand/50 hover:text-white">{s}</button>)}
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="border-t border-white/5 p-3">
            {msgs.length > 2 && (
              <div className="mb-2 flex justify-end">
                <Link href="/app/tickets/new" className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white"><PlusCircle size={13} /> Still stuck? Raise a ticket</Link>
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
              <input className="input" placeholder="Describe your issue…" value={input} onChange={(e) => setInput(e.target.value)} />
              <Button disabled={busy || !input.trim()} aria-label="Send"><Send size={15} /></Button>
            </form>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Knowledge base" sub={articles ? `${articles.length} guides` : undefined} />
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
            <input className="input pl-9" placeholder="Search guides" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
          <div className="max-h-[520px] space-y-2 overflow-y-auto">
            {shown?.map((a) => (
              <details key={a.id} className="rounded-xl bg-white/[0.03] p-3">
                <summary className="flex cursor-pointer list-none items-start gap-2 text-sm text-white/85">
                  <BookOpen size={14} className="mt-0.5 shrink-0 text-copper" />
                  <span className="flex-1">{a.title}</span>
                </summary>
                <div className="mt-1 pl-6 text-[11px] text-white/35">{a.category} · {a.views} views · fixed {a.deflections} issues</div>
                <p className="mt-2 whitespace-pre-line pl-6 text-xs leading-relaxed text-white/60">{a.body}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
