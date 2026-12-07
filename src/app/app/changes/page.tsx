"use client";
// Change management board: Submitted → In review → Approved → Implementing → Done.
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2, Plus, X } from "lucide-react";
import { api, fmtDate, useApi } from "@/lib/client";
import type { TicketRow } from "@/lib/queries";
import { CATEGORIES, CHANGE_TYPES, RISK_LEVELS } from "@/lib/constants";
import { Button, Card, Skeleton } from "@/components/ui";

const COLUMNS = [
  { key: ["submitted"], label: "Submitted", dot: "bg-sky-400" },
  { key: ["in_review"], label: "In review (CAB)", dot: "bg-amber-400" },
  { key: ["approved"], label: "Approved", dot: "bg-mint" },
  { key: ["implementing"], label: "Implementing", dot: "bg-violet-soft" },
  { key: ["completed", "closed", "rejected"], label: "Done", dot: "bg-white/40" },
];

const RISK_STYLE: Record<string, string> = { High: "text-rose-brand bg-rose-brand/10", Medium: "text-copper bg-copper/10", Low: "text-mint bg-mint/10" };

export default function Changes() {
  const { data, loading, reload } = useApi<TicketRow[]>("/api/tickets?type=change");
  const [showForm, setShowForm] = useState(false);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Change management</h1>
          <p className="mt-1 text-sm text-white/50">Plan, review, approve and implement changes safely. Managers approve as the CAB.</p>
        </div>
        <Button onClick={() => setShowForm(true)}><Plus size={15} /> Request change</Button>
      </div>

      {showForm && <NewChange onClose={() => setShowForm(false)} onCreated={reload} />}

      <div className="-mx-4 overflow-x-auto px-4 pb-4">
        <div className="grid min-w-[1000px] grid-cols-5 gap-3">
          {COLUMNS.map((col) => {
            const items = data?.filter((t) => col.key.includes(t.status)) ?? [];
            return (
              <div key={col.label} className="rounded-2xl border border-white/5 bg-ink-900/40 p-2.5">
                <div className="flex items-center gap-2 px-1.5 pb-2.5 text-xs font-medium text-white/70">
                  <span className={`h-2 w-2 rounded-full ${col.dot}`} /> {col.label}
                  <span className="ml-auto text-white/35">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {loading && !data && <Skeleton className="h-28" />}
                  {items.map((t) => (
                    <Link key={t.id} href={`/app/tickets/${t.id}`} className="card block p-3 transition hover:border-violet-brand/40">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-white/45">{t.ref}</span>
                        {t.risk && <span className={`rounded-full px-1.5 py-0.5 ${RISK_STYLE[t.risk]}`}>{t.risk}</span>}
                      </div>
                      <div className="mt-1.5 text-sm font-medium leading-snug text-white">{t.title}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/40">
                        <span>{t.change_type}</span>
                        {t.scheduled_at && <span className="inline-flex items-center gap-1"><CalendarClock size={11} /> {fmtDate(t.scheduled_at)}</span>}
                      </div>
                      {t.status === "rejected" && <div className="mt-2 text-[11px] text-rose-brand">Rejected</div>}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function NewChange({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ title: "", category: "Servers & Data Centre", changeType: "Normal", risk: "Medium", scheduledAt: "", implPlan: "", backoutPlan: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ id: number }>("/api/tickets", {
        json: {
          type: "change", title: f.title, description: f.implPlan, category: f.category,
          priority: f.risk === "High" ? "P2" : f.risk === "Medium" ? "P3" : "P4",
          changeType: f.changeType, risk: f.risk, implPlan: f.implPlan, backoutPlan: f.backoutPlan,
          scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).getTime() : null,
        },
      });
      onCreated();
      router.push(`/app/tickets/${r.id}`);
    } catch (err) {
      alert((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card className="mb-6 border-violet-brand/30">
      <form onSubmit={submit} className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-white">New request for change</div>
          <button type="button" onClick={onClose} className="text-white/40 hover:text-white"><X size={16} /></button>
        </div>
        <input className="input" placeholder="What are you changing? e.g. Upgrade core switch firmware" value={f.title} onChange={set("title")} required minLength={4} />
        <div className="grid gap-3 sm:grid-cols-4">
          <select className="input" value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c.name}>{c.name}</option>)}</select>
          <select className="input" value={f.changeType} onChange={set("changeType")}>{CHANGE_TYPES.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" value={f.risk} onChange={set("risk")}>{RISK_LEVELS.map((c) => <option key={c} value={c}>{c} risk</option>)}</select>
          <input className="input" type="datetime-local" value={f.scheduledAt} onChange={set("scheduledAt")} />
        </div>
        <textarea className="input min-h-20" placeholder="Implementation plan: steps, systems affected, downtime" value={f.implPlan} onChange={set("implPlan")} required />
        <textarea className="input min-h-16" placeholder="Back-out plan: how to undo it if something goes wrong" value={f.backoutPlan} onChange={set("backoutPlan")} />
        <div className="flex justify-end"><Button disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Submit for review</Button></div>
      </form>
    </Card>
  );
}
