"use client";
// One ticket: conversation, workflow buttons, AI co-pilot and audit trail.
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { ArrowLeft, BookPlus, Check, Copy, Loader2, Lock, Send, ShieldAlert, Smartphone, Sparkles, Star, X } from "lucide-react";
import { api, fmtDate, timeAgo, useApi, useNow, useUser, type SessionUser } from "@/lib/client";
import type { TicketRow } from "@/lib/queries";
import type { Assist } from "@/app/api/tickets/[id]/assist/route";
import { CATEGORIES, PRIORITY_META, STATUS_FLOW, STATUS_LABEL, TYPE_META, type Priority, type TicketType } from "@/lib/constants";
import { AiTag, Avatar, Button, Card, PriorityBadge, SectionTitle, SlaPill, StatusBadge, Skeleton } from "@/components/ui";
import { TicketList } from "@/components/TicketList";
import { NzeruMark } from "@/components/Logo";

type Comment = { id: number; user_id: number | null; user_name: string | null; user_role: string | null; body: string; internal: boolean; created_at: number };
type Event = { id: number; user_name: string | null; action: string; created_at: number };
type Detail = { ticket: TicketRow; comments: Comment[]; events: Event[]; linked: TicketRow[] };

export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const user = useUser();
  const now = useNow();
  const { data, loading, error, reload, mutate } = useApi<Detail>(`/api/tickets/${id}`);
  const { data: users } = useApi<SessionUser[]>("/api/users");
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(""); // reply box text (the co-pilot can fill it)

  if (error) return <p className="text-rose-brand">{error}</p>;
  if (loading && !data) return <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>;
  if (!data || !user) return null;
  const { ticket: t, comments, events, linked } = data;
  const staff = user.role !== "employee";
  const agents = users?.filter((u) => u.role !== "employee") ?? [];

  async function update(patch: Record<string, unknown>) {
    setSaving(true);
    try {
      const r = await api<{ ticket: TicketRow }>(`/api/tickets/${id}`, { method: "PATCH", json: patch });
      mutate((d) => ({ ...d, ticket: r.ticket })); // show the change now…
      reload(); // …then refresh comments and the audit trail
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const flow = STATUS_FLOW[t.type as TicketType];
  const isService = t.type === "incident" || t.type === "request";

  return (
    <>
      <Link href={t.type === "change" ? "/app/changes" : t.type === "problem" ? "/app/problems" : "/app/tickets"} className="inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft size={14} /> Back
      </Link>

      {/* Header */}
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-white/45">
          <span className="font-mono text-white/70">{t.ref}</span>·<span>{TYPE_META[t.type as TicketType].label}</span>·<span>{t.category}</span>·<span>{t.department}</span>
          {t.channel === "mobile" && <span className="inline-flex items-center gap-1"><Smartphone size={11} /> mobile</span>}
          <AiTag source={t.ai_source} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{t.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge p={t.priority} />
          <StatusBadge s={t.status} />
          {isService && <SlaPill due={t.due_at} status={t.status} resolvedAt={t.resolved_at} now={now} />}
          {t.problem_ref && <Link href={`/app/tickets/${t.problem_id}`} className="rounded-full bg-copper/15 px-2 py-0.5 text-[11px] text-copper">Linked to {t.problem_ref}</Link>}
        </div>
      </div>

      {/* Workflow bar */}
      {staff && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {t.type === "change" && ["submitted", "in_review"].includes(t.status) && user.role === "manager" ? (
            <>
              <Button variant="good" disabled={saving} onClick={() => update({ action: "approve" })}><Check size={15} /> Approve change</Button>
              <Button variant="danger" disabled={saving} onClick={() => update({ action: "reject" })}><X size={15} /> Reject</Button>
            </>
          ) : null}
          {flow.filter((s) => s !== t.status && !(t.type === "change" && ["approved", "rejected"].includes(s))).map((s) => (
            <button key={s} disabled={saving} onClick={() => update({ status: s })}
              className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/65 transition hover:border-violet-brand/50 hover:text-white disabled:opacity-40">
              → {STATUS_LABEL[s]}
            </button>
          ))}
          {isService && t.priority !== "P1" && (
            <button disabled={saving} onClick={() => update({ priority: `P${Number(t.priority[1]) - 1}` })}
              className="inline-flex items-center gap-1 rounded-full border border-rose-brand/30 px-3 py-1.5 text-xs text-rose-brand hover:bg-rose-brand/10">
              <ShieldAlert size={12} /> Escalate
            </button>
          )}
          {saving && <Loader2 size={14} className="animate-spin text-white/40" />}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <SectionTitle title="Description" />
            <p className="whitespace-pre-line text-sm leading-relaxed text-white/75">{t.description || "No details given."}</p>
            {t.ai_summary && (
              <div className="mt-4 flex gap-2 rounded-xl bg-violet-brand/10 p-3 text-xs text-violet-soft">
                <Sparkles size={14} className="mt-0.5 shrink-0" /> {t.ai_summary}
              </div>
            )}
          </Card>

          {t.type === "change" && <ChangePlan t={t} />}
          {t.type === "problem" && <ProblemPanel key={`${t.root_cause}|${t.workaround}`} t={t} linked={linked} staff={staff} onSave={update} />}

          {/* Conversation */}
          <Card>
            <SectionTitle title="Conversation" sub={staff ? "Internal notes are only visible to staff" : undefined} />
            <div className="space-y-4">
              {comments.length === 0 && <p className="text-sm text-white/40">No messages yet.</p>}
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar name={c.user_name} size={30} />
                  <div className={clsx("min-w-0 flex-1 rounded-2xl rounded-tl-sm p-3", c.internal ? "border border-copper/25 bg-copper/10" : "bg-white/[0.04]")}>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-white">{c.user_name ?? "Nzeru"}</span>
                      <span className="capitalize text-white/35">{c.user_role ?? "AI"}</span>
                      {c.internal && <span className="inline-flex items-center gap-1 text-copper"><Lock size={10} /> internal</span>}
                      <span className="ml-auto text-white/30">{now ? timeAgo(c.created_at, now) : ""}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-sm text-white/80">{c.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <Composer ticketId={t.id} staff={staff} onSent={reload} body={draft} setBody={setDraft} />
          </Card>

          {staff && ["resolved", "closed"].includes(t.status) && isService && <KbFromTicket ticketId={t.id} />}

          {/* Employee: rate & close */}
          {!staff && t.status === "resolved" && (
            <Card className="border-mint/30">
              <div className="text-sm font-medium text-white">Is everything working now?</div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => update({ csat: n, status: "closed" })} className="rounded-lg p-1.5 text-white/30 hover:text-copper" title={`${n} stars`}>
                    <Star size={22} fill={n <= (t.csat ?? 0) ? "#ff8a3d" : "none"} className={n <= (t.csat ?? 0) ? "text-copper" : ""} />
                  </button>
                ))}
                <span className="text-xs text-white/40">Rate and close</span>
                <Button variant="ghost" className="ml-auto" onClick={() => update({ status: "in_progress" })}>No, re-open it</Button>
              </div>
            </Card>
          )}
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          {staff && <CoPilot ticketId={t.id} type={t.type} onUseReply={setDraft} onUseAnalysis={(rootCause, workaround) => update({ rootCause, workaround })} />}

          <Card className="space-y-3 text-sm">
            <Row label="Requester"><span className="flex items-center gap-2"><Avatar name={t.requester_name} size={20} />{t.requester_name ?? "Nzeru"}</span></Row>
            <Row label="Assignee">
              {staff ? (
                <select className="input py-1.5 text-xs" value={t.assignee_id ?? ""} onChange={(e) => update({ assigneeId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Unassigned</option>
                  {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              ) : (t.assignee_name ?? "Waiting for an agent")}
            </Row>
            {staff && (
              <>
                <Row label="Priority">
                  <select className="input py-1.5 text-xs" value={t.priority} onChange={(e) => update({ priority: e.target.value })}>
                    {(Object.keys(PRIORITY_META) as Priority[]).map((p) => <option key={p} value={p}>{p} · {PRIORITY_META[p].label}</option>)}
                  </select>
                </Row>
                <Row label="Category">
                  <select className="input py-1.5 text-xs" value={t.category} onChange={(e) => update({ category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c.name}>{c.name}</option>)}
                  </select>
                </Row>
              </>
            )}
            <Row label="Created">{fmtDate(t.created_at)}</Row>
            {t.due_at && isService && <Row label="SLA due">{fmtDate(t.due_at)}</Row>}
            {t.resolved_at && <Row label="Resolved">{fmtDate(t.resolved_at)}</Row>}
            {t.approver_name && <Row label="Approved by">{t.approver_name}</Row>}
            {t.csat && <Row label="Rating">{"★".repeat(t.csat)}</Row>}
          </Card>

          <Card>
            <SectionTitle title="Activity" sub="Full audit trail" />
            <ol className="relative space-y-3 border-l border-white/10 pl-4">
              {events.map((e) => (
                <li key={e.id} className="relative text-xs">
                  <span className={clsx("absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-ink-900", e.user_name ? "bg-white/40" : "bg-violet-brand")} />
                  <div className="text-white/75">{e.action}</div>
                  <div className="text-white/35">{e.user_name ?? "Nzeru"} · {fmtDate(e.created_at)}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-xs text-white/40">{label}</span>
      <span className="min-w-0 text-right text-white/85">{children}</span>
    </div>
  );
}

function Composer({ ticketId, staff, onSent, body, setBody }: { ticketId: number; staff: boolean; onSent: () => void; body: string; setBody: (s: string) => void }) {
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState(false);
  async function send() {
    if (!body.trim()) return;
    setSending(true);
    await api(`/api/tickets/${ticketId}/comments`, { json: { body, internal } }).catch((e) => alert(e.message));
    setBody("");
    setSending(false);
    onSent();
  }
  return (
    <div className="mt-5 space-y-2">
      <textarea className="input min-h-24" placeholder={internal ? "Internal note for the team…" : "Write a reply…"} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="flex items-center justify-between">
        {staff ? (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-white/55">
            <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="accent-orange-400" /> Internal note
          </label>
        ) : <span />}
        <Button onClick={send} disabled={sending || !body.trim()}>{sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send</Button>
      </div>
    </div>
  );
}

const COPILOT_LABEL = {
  incident: ["Diagnose with Nzeru", "Likely cause"],
  request: ["Diagnose with Nzeru", "Likely cause"],
  problem: ["Run root-cause analysis", "Root cause"],
  change: ["Assess change risk", "Recommendation"],
} as const;

function CoPilot({ ticketId, type, onUseReply, onUseAnalysis }: {
  ticketId: number;
  type: string;
  onUseReply: (reply: string) => void;
  onUseAnalysis: (rootCause: string, workaround: string) => Promise<void>;
}) {
  const [saved, setSaved] = useState<"no" | "saving" | "yes">("no");
  const [res, setRes] = useState<Assist | null>(null);
  const [busy, setBusy] = useState(false);
  const [label, heading] = COPILOT_LABEL[type as keyof typeof COPILOT_LABEL] ?? COPILOT_LABEL.incident;
  async function run() {
    setBusy(true);
    try {
      setRes(await api<Assist>(`/api/tickets/${ticketId}/assist`, { method: "POST" }));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="relative overflow-hidden border-violet-brand/25">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-brand/30 blur-3xl" />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><NzeruMark size={22} /> Co-pilot</div>
          <AiTag source={res?.source} />
        </div>
        {!res && (
          <Button className="mt-4 w-full" onClick={run} disabled={busy}>
            {busy ? <><Loader2 size={14} className="animate-spin" /> Nzeru is thinking…</> : <><Sparkles size={14} /> {label}</>}
          </Button>
        )}
        {res && (
          <div className="mt-3 space-y-3 text-sm">
            {res.riskLevel && (
              <div className={clsx("rounded-lg px-3 py-2 text-xs font-medium", res.riskLevel === "High" ? "bg-rose-brand/15 text-rose-brand" : res.riskLevel === "Medium" ? "bg-copper/15 text-copper" : "bg-mint/15 text-mint")}>
                Assessed risk: {res.riskLevel}
              </div>
            )}
            <div>
              <div className="text-[11px] uppercase tracking-wider text-white/35">{heading}</div>
              <p className="mt-1 text-white/85">{res.diagnosis}</p>
            </div>
            {res.workaround && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-white/35">Workaround</div>
                <p className="mt-1 text-white/75">{res.workaround}</p>
              </div>
            )}
            {res.steps.length > 0 && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-white/35">{res.mode === "assist" ? "Next steps" : res.mode === "rca" ? "Preventive actions" : "Conditions"}</div>
                <ol className="mt-1 list-decimal space-y-1 pl-4 text-xs text-white/70">{res.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              </div>
            )}
            {res.escalate && <div className="rounded-lg bg-rose-brand/10 px-3 py-2 text-xs text-rose-brand">Recommend escalating to a specialist team</div>}
            {res.reply && (
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[11px] uppercase tracking-wider text-white/35">Suggested reply</div>
                <p className="mt-1 text-xs text-white/75">{res.reply}</p>
                <button onClick={() => onUseReply(res.reply!)} className="mt-2 inline-flex items-center gap-1 text-xs text-violet-soft hover:text-white">
                  <Copy size={12} /> Use this reply
                </button>
              </div>
            )}
            {res.mode === "rca" && (
              <Button
                variant="good"
                className="w-full text-xs"
                disabled={saved !== "no"}
                onClick={async () => {
                  setSaved("saving");
                  await onUseAnalysis(res.diagnosis, res.workaround ?? "");
                  setSaved("yes");
                }}
              >
                {saved === "saving" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                {saved === "yes" ? "Saved to the problem record" : saved === "saving" ? "Saving…" : "Save as root cause & workaround"}
              </Button>
            )}
            <button onClick={() => { setSaved("no"); run(); }} disabled={busy} className="text-xs text-white/40 hover:text-white">{busy ? "Thinking…" : "↻ Ask again"}</button>
          </div>
        )}
      </div>
    </Card>
  );
}

function ChangePlan({ t }: { t: TicketRow }) {
  return (
    <Card className="grid gap-4 sm:grid-cols-2">
      <div><div className="text-xs text-white/40">Change type</div><div className="mt-1 text-sm text-white">{t.change_type ?? "Normal"}</div></div>
      <div><div className="text-xs text-white/40">Stated risk</div><div className="mt-1 text-sm text-white">{t.risk ?? "—"}</div></div>
      <div><div className="text-xs text-white/40">Scheduled for</div><div className="mt-1 text-sm text-white">{t.scheduled_at ? fmtDate(t.scheduled_at) : "Not scheduled"}</div></div>
      <div><div className="text-xs text-white/40">Approver</div><div className="mt-1 text-sm text-white">{t.approver_name ?? "Awaiting CAB"}</div></div>
      <div className="sm:col-span-2"><div className="text-xs text-white/40">Implementation plan</div><p className="mt-1 text-sm text-white/80">{t.impl_plan ?? "—"}</p></div>
      <div className="sm:col-span-2"><div className="text-xs text-white/40">Back-out plan</div><p className="mt-1 text-sm text-white/80">{t.backout_plan ?? "—"}</p></div>
    </Card>
  );
}

function ProblemPanel({ t, linked, staff, onSave }: { t: TicketRow; linked: TicketRow[]; staff: boolean; onSave: (p: Record<string, unknown>) => void }) {
  const [rc, setRc] = useState(t.root_cause ?? "");
  const [wa, setWa] = useState(t.workaround ?? "");
  return (
    <>
      <Card className="space-y-3">
        <SectionTitle title="Root cause analysis" />
        <div>
          <label className="text-xs text-white/40">Root cause</label>
          <textarea className="input mt-1 min-h-20" value={rc} onChange={(e) => setRc(e.target.value)} disabled={!staff} />
        </div>
        <div>
          <label className="text-xs text-white/40">Workaround</label>
          <textarea className="input mt-1 min-h-16" value={wa} onChange={(e) => setWa(e.target.value)} disabled={!staff} />
        </div>
        {staff && <div className="flex justify-end"><Button variant="ghost" onClick={() => onSave({ rootCause: rc, workaround: wa })}>Save analysis</Button></div>}
      </Card>
      <div>
        <SectionTitle title={`Linked incidents (${linked.length})`} />
        <TicketList tickets={linked} emptyText="No incidents linked yet" />
      </div>
    </>
  );
}

// Close the learning loop: Nzeru writes a help article from this fix.
function KbFromTicket({ ticketId }: { ticketId: number }) {
  const [busy, setBusy] = useState(false);
  const [article, setArticle] = useState<{ title: string; body: string; source: string } | null>(null);
  return (
    <Card className="border-violet-brand/25">
      <div className="flex flex-wrap items-center gap-3">
        <BookPlus size={18} className="text-violet-soft" />
        <div className="flex-1 text-sm">
          <div className="font-medium text-white">Turn this fix into a help article</div>
          <div className="text-xs text-white/45">Nzeru writes a self-help guide so the next person can fix it themselves.</div>
        </div>
        {!article && (
          <Button variant="ghost" disabled={busy} onClick={async () => {
            setBusy(true);
            try { setArticle(await api(`/api/tickets/${ticketId}/kb`, { method: "POST" })); } finally { setBusy(false); }
          }}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Write article
          </Button>
        )}
      </div>
      {article && (
        <div className="mt-4 rounded-xl bg-white/[0.04] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-medium text-white">{article.title}</div>
            <AiTag source={article.source} />
          </div>
          <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/65">{article.body}</p>
          <div className="mt-3 text-xs text-mint">✓ Published to the Help centre</div>
        </div>
      )}
    </Card>
  );
}
