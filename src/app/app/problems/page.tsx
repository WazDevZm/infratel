"use client";
// Problem management: find the root cause behind repeat incidents.
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Radar, Plus } from "lucide-react";
import { api, useApi } from "@/lib/client";
import type { TicketRow } from "@/lib/queries";
import type { Stats } from "@/lib/stats";
import { CATEGORIES } from "@/lib/constants";
import { Button, Card, PriorityBadge, SectionTitle, Skeleton, StatusBadge, Empty } from "@/components/ui";
import { NzeruMark } from "@/components/Logo";

export default function Problems() {
  const router = useRouter();
  const { data: problems, loading } = useApi<TicketRow[]>("/api/tickets?type=problem");
  const { data: stats } = useApi<Stats>("/api/stats");
  const [busy, setBusy] = useState<string | null>(null);
  const [manual, setManual] = useState({ title: "", category: "Network & VPN" });

  async function create(title: string, category: string, linkIds: number[] = []) {
    setBusy(title);
    try {
      const r = await api<{ id: number }>("/api/tickets", {
        json: { type: "problem", title, category, priority: linkIds.length >= 5 ? "P2" : "P3", description: linkIds.length ? `Opened from a Nzeru pattern alert: ${linkIds.length} related incidents.` : "", linkIds },
      });
      router.push(`/app/tickets/${r.id}`);
    } catch (e) {
      alert((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Problem management</h1>
        <p className="mt-1 text-sm text-white/50">Stop fixing the same incident twice. Group repeat incidents, find the root cause, prevent it.</p>
      </div>

      <Card className="relative mb-6 overflow-hidden border-copper/25">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-copper/20 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><NzeruMark size={22} /> Pattern detection</div>
          <p className="mt-1 text-xs text-white/50">Nzeru watches the last 7 days for 3+ similar incidents that are not yet linked to a problem.</p>
          <div className="mt-4 space-y-2">
            {!stats && <Skeleton className="h-14" />}
            {stats?.patterns.length === 0 && <p className="text-sm text-white/45">No new patterns right now. 👍</p>}
            {stats?.patterns.map((p) => (
              <div key={p.category} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/[0.04] p-3">
                <Radar size={18} className="text-copper" />
                <div className="flex-1 text-sm text-white/85"><b className="text-white">{p.count} {p.category}</b> incidents this week</div>
                <Button variant="ghost" disabled={!!busy} onClick={() => create(`Recurring ${p.category} incidents`, p.category, p.ids)}>
                  {busy === `Recurring ${p.category} incidents` ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Open problem & link {p.count}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <SectionTitle title="Problem records" />
      {loading && !problems ? <Skeleton className="h-40" /> : problems?.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {problems.map((p) => (
            <Link key={p.id} href={`/app/tickets/${p.id}`} className="card block p-5 transition hover:border-violet-brand/40">
              <div className="flex items-center gap-2 text-[11px] text-white/45">
                <span className="font-mono">{p.ref}</span> · {p.category}
                <span className="ml-auto rounded-full bg-copper/15 px-2 py-0.5 text-copper">{p.linked_count} incidents</span>
              </div>
              <div className="mt-2 font-medium text-white">{p.title}</div>
              <div className="mt-2 flex gap-2"><PriorityBadge p={p.priority} /><StatusBadge s={p.status} /></div>
              {p.root_cause && <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-white/50"><span className="text-white/70">Root cause:</span> {p.root_cause}</p>}
            </Link>
          ))}
        </div>
      ) : <Empty title="No problems recorded" />}

      <Card className="mt-6">
        <SectionTitle title="Log a problem manually" />
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => { e.preventDefault(); if (manual.title.trim().length >= 4) create(manual.title, manual.category); }}
        >
          <input className="input flex-1" placeholder="e.g. Email delays every Monday morning" value={manual.title} onChange={(e) => setManual({ ...manual, title: e.target.value })} />
          <select className="input sm:w-56" value={manual.category} onChange={(e) => setManual({ ...manual, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c.name}>{c.name}</option>)}
          </select>
          <Button disabled={!!busy}>Create</Button>
        </form>
      </Card>
    </>
  );
}
