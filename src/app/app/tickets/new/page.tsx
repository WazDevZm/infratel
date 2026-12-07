"use client";
// Raise a ticket. As you type, Nzeru suggests the category, priority and
// self-help articles. You can accept or override its suggestions.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { BookOpen, CheckCircle2, Copy, Loader2, Send, Sparkles, Users } from "lucide-react";
import { api } from "@/lib/client";
import { CATEGORIES, PRIORITY_META, type Priority } from "@/lib/constants";
import { AiTag, Button, Card } from "@/components/ui";
import { NzeruMark } from "@/components/Logo";
import { VoiceButton } from "@/components/VoiceButton";

type Triage = { type: "incident" | "request"; category: string; priority: Priority; summary: string; reasoning: string; steps: string[]; confidence: number; source: string };
type Article = { id: number; title: string; body: string; category: string };
type Similar = { id: number; ref: string; title: string; status: string; category: string };

export default function NewTicket() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [triage, setTriage] = useState<Triage | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [similar, setSimilar] = useState<Similar[]>([]);
  const [joined, setJoined] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [type, setType] = useState<"incident" | "request">("incident");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [submitting, setSubmitting] = useState(false);
  const [deflected, setDeflected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastAsked = useRef("");
  const touched = useRef({ category: false, priority: false, type: false });
  // Spoken words: the first sentence becomes the title, the rest the details.
  const titleRef = useRef(title);
  useEffect(() => { titleRef.current = title; }, [title]);
  const onVoice = useCallback((text: string) => {
    if (!titleRef.current) {
      titleRef.current = text;
      setTitle(text.charAt(0).toUpperCase() + text.slice(1));
    } else {
      setDescription((d) => (d ? `${d} ${text}` : text));
    }
  }, []);

  async function runTriage() {
    const key = `${title}|${description}`;
    if (title.trim().length < 10 || key === lastAsked.current) return;
    lastAsked.current = key;
    setThinking(true);
    try {
      const r = await api<{ triage: Triage; articles: Article[]; similar: Similar[] }>("/api/triage", { json: { title, description } });
      if (lastAsked.current !== key) return; // user kept typing — ignore old answer
      setTriage(r.triage);
      setArticles(r.articles);
      setSimilar(r.similar ?? []);
      if (!touched.current.type) setType(r.triage.type);
      if (!touched.current.category) setCategory(r.triage.category);
      if (!touched.current.priority) setPriority(r.triage.priority);
    } catch {
      /* triage is optional */
    } finally {
      if (lastAsked.current === key) setThinking(false);
    }
  }

  // Ask Nzeru automatically ~2s after the user stops typing.
  useEffect(() => {
    const id = setTimeout(runTriage, 2000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const r = await api<{ id: number }>("/api/tickets", {
        json: {
          type, title, description,
          category: category || undefined,
          priority: priority || undefined,
          aiSummary: triage?.summary,
          aiSource: triage?.source,
          channel: window.matchMedia("(max-width: 768px)").matches ? "mobile" : "web",
        },
      });
      router.push(`/app/tickets/${r.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  async function solvedBy(a: Article) {
    await api("/api/triage", { method: "PUT", json: { articleId: a.id } }).catch(() => {});
    setDeflected(a.title);
  }

  async function meToo(t: Similar) {
    await api(`/api/tickets/${t.id}/affected`, { method: "POST" }).catch(() => {});
    setJoined(`${t.ref} · ${t.title}`);
  }

  if (joined) {
    return (
      <div className="mx-auto mt-16 max-w-md text-center">
        <Users size={48} className="mx-auto text-violet-soft" />
        <h1 className="mt-4 text-2xl font-semibold text-white">You&apos;re on the list</h1>
        <p className="mt-2 text-sm text-white/55">The team is already working on <b className="text-white/80">{joined}</b>. We&apos;ve recorded that it affects you too, so there&apos;s no need for a duplicate ticket.</p>
        <Button className="mt-6" onClick={() => router.push("/app")}>Back to dashboard</Button>
      </div>
    );
  }

  if (deflected) {
    return (
      <div className="mx-auto mt-16 max-w-md text-center">
        <CheckCircle2 size={48} className="mx-auto text-mint" />
        <h1 className="mt-4 text-2xl font-semibold text-white">Glad that fixed it!</h1>
        <p className="mt-2 text-sm text-white/55">“{deflected}” solved your issue, so no ticket was needed. That&apos;s one less ticket in the queue.</p>
        <Button className="mt-6" onClick={() => router.push("/app")}>Back to dashboard</Button>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-white">Raise a ticket</h1>
      <p className="mt-1 text-sm text-white/50">Describe the problem in your own words. Nzeru will work out the details.</p>

      <form onSubmit={submit} className="mt-6 grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-white/60">What&apos;s going on?</label>
              <VoiceButton onText={onVoice} />
            </div>
            <input className="input" placeholder="e.g. VPN keeps disconnecting when I work from home" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus required minLength={4} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/60">Details <span className="text-white/30">(optional)</span></label>
            <textarea className="input min-h-32" placeholder="When did it start? Any error message? How many people are affected?" value={description} onChange={(e) => setDescription(e.target.value)} onBlur={runTriage} />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/60">Type</label>
              <select className="input" value={type} onChange={(e) => { touched.current.type = true; setType(e.target.value as "incident" | "request"); }}>
                <option value="incident">Incident (something broke)</option>
                <option value="request">Request (I need something)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/60">Category</label>
              <select className="input" value={category} onChange={(e) => { touched.current.category = true; setCategory(e.target.value); }}>
                <option value="">Let Nzeru decide</option>
                {CATEGORIES.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.department})</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/60">Priority</label>
              <select className="input" value={priority} onChange={(e) => { touched.current.priority = true; setPriority(e.target.value as Priority); }}>
                <option value="">Let Nzeru decide</option>
                {(Object.keys(PRIORITY_META) as Priority[]).map((p) => <option key={p} value={p}>{p} · {PRIORITY_META[p].label} (fix in {PRIORITY_META[p].slaHours}h)</option>)}
              </select>
            </div>
          </div>
          {error && <p className="text-sm text-rose-brand">{error}</p>}
          <div className="flex justify-end">
            <Button type="submit" disabled={submitting || title.trim().length < 4}>
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Submit ticket
            </Button>
          </div>
        </Card>

        {/* Nzeru side panel */}
        <div className="space-y-4">
          <Card className="relative overflow-hidden">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-violet-brand/25 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white"><NzeruMark size={22} /> Nzeru triage</div>
                {thinking ? <span className="flex items-center gap-1.5 text-xs text-violet-soft"><Loader2 size={12} className="animate-spin" /> thinking…</span> : <AiTag source={triage?.source} />}
              </div>
              {!triage && !thinking && (
                <p className="mt-3 text-sm text-white/45">Start typing and I&apos;ll suggest the category, priority and team, plus any quick fixes you can try first.</p>
              )}
              {thinking && !triage && <div className="shimmer mt-4 h-28 rounded-xl" />}
              {triage && (
                <div className={clsx("mt-4 space-y-2 transition", thinking && "opacity-50")}>
                  <p className="text-sm text-white/85">{triage.summary}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white/[0.04] p-2.5"><div className="text-white/40">Category</div><div className="mt-0.5 text-white">{triage.category}</div></div>
                    <div className="rounded-lg p-2.5" style={{ background: `${PRIORITY_META[triage.priority].color}1a` }}>
                      <div className="text-white/40">Priority</div>
                      <div className="mt-0.5 font-medium" style={{ color: PRIORITY_META[triage.priority].color }}>{triage.priority} · {PRIORITY_META[triage.priority].label}</div>
                    </div>
                  </div>
                  {triage.reasoning && <p className="text-xs leading-relaxed text-white/45"><Sparkles size={11} className="mr-1 inline text-violet-soft" />{triage.reasoning}</p>}
                  <div className="flex items-center gap-2 text-[11px] text-white/40">
                    Confidence
                    <div className="h-1 flex-1 rounded-full bg-white/5"><div className="h-full rounded-full bg-violet-soft" style={{ width: `${Math.round(triage.confidence * 100)}%` }} /></div>
                    {Math.round(triage.confidence * 100)}%
                  </div>
                  {triage.steps.length > 0 && (
                    <div className="rounded-xl border border-violet-brand/25 bg-violet-brand/10 p-3">
                      <div className="text-xs font-medium text-violet-soft">Try this first</div>
                      <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs text-white/70">
                        {triage.steps.map((s, i) => <li key={i}>{s}</li>)}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {similar.length > 0 && (
            <Card className="border-copper/30">
              <div className="flex items-center gap-2 text-sm font-semibold text-white"><Copy size={16} className="text-copper" /> Already reported?</div>
              <p className="mt-1 text-xs text-white/45">Nzeru found open incidents that look the same. Join one instead of filing a duplicate.</p>
              <div className="mt-3 space-y-2">
                {similar.map((t) => (
                  <div key={t.id} className="rounded-xl bg-white/[0.03] p-3">
                    <div className="text-[11px] text-white/40"><span className="font-mono">{t.ref}</span> · {t.category}</div>
                    <div className="mt-0.5 text-sm text-white/85">{t.title}</div>
                    <Button type="button" variant="ghost" className="mt-2 w-full text-xs" onClick={() => meToo(t)}>
                      <Users size={13} /> This affects me too
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {articles.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 text-sm font-semibold text-white"><BookOpen size={16} className="text-copper" /> These guides might fix it</div>
              <div className="mt-3 space-y-2">
                {articles.map((a) => (
                  <details key={a.id} className="group rounded-xl bg-white/[0.03] p-3">
                    <summary className="cursor-pointer list-none text-sm text-white/85">{a.title}</summary>
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/55">{a.body}</p>
                    <Button type="button" variant="good" className="mt-3 w-full text-xs" onClick={() => solvedBy(a)}>
                      <CheckCircle2 size={14} /> This solved it, no ticket needed
                    </Button>
                  </details>
                ))}
              </div>
            </Card>
          )}
        </div>
      </form>
    </>
  );
}
