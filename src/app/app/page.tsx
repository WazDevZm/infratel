"use client";
// Dashboard. Employees see "my tickets"; agents and managers see the
// operational picture (SLA, trends, workload) plus Nzeru's AI briefing.
import Link from "next/link";
import clsx from "clsx";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Clock, Gauge, Inbox, LifeBuoy, PlusCircle, Radar, RefreshCw, Smile, Timer, Zap } from "lucide-react";
import { api, useApi, useUser, type SessionUser } from "@/lib/client";
import type { Stats } from "@/lib/stats";
import type { TicketRow } from "@/lib/queries";
import { Button, Card, SectionTitle, Skeleton, Stat, AiTag } from "@/components/ui";
import { TicketList } from "@/components/TicketList";
import { HBars, TrendChart } from "@/components/Charts";
import { NzeruMark } from "@/components/Logo";

export default function Dashboard() {
  const user = useUser();
  if (!user) return null;
  return user.role === "employee" ? <EmployeeHome user={user} /> : <OpsDashboard user={user} />;
}

function Greeting({ user, sub }: { user: SessionUser; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Welcome back, {user.name.split(" ")[0]} 👋</h1>
      <p className="mt-1 text-sm text-white/50">{sub}</p>
    </div>
  );
}

function EmployeeHome({ user }: { user: SessionUser }) {
  const { data: open, loading } = useApi<TicketRow[]>("/api/tickets?status=open");
  const { data: done } = useApi<TicketRow[]>("/api/tickets?status=done");
  return (
    <>
      <Greeting user={user} sub="What can we help you with today?" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/app/help" className="card group flex items-center gap-4 p-5 transition hover:border-violet-brand/40">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-brand to-copper"><LifeBuoy className="text-white" size={22} /></span>
          <div className="flex-1">
            <div className="font-medium text-white">Ask Nzeru</div>
            <div className="text-xs text-white/50">Get an instant fix from our AI assistant</div>
          </div>
          <ArrowRight size={16} className="text-white/30 transition group-hover:translate-x-1" />
        </Link>
        <Link href="/app/tickets/new" className="card group flex items-center gap-4 p-5 transition hover:border-violet-brand/40">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/5"><PlusCircle className="text-violet-soft" size={22} /></span>
          <div className="flex-1">
            <div className="font-medium text-white">Raise a ticket</div>
            <div className="text-xs text-white/50">IT, HR, Finance or Facilities</div>
          </div>
          <ArrowRight size={16} className="text-white/30 transition group-hover:translate-x-1" />
        </Link>
      </div>
      <div className="mt-8">
        <SectionTitle title="My open tickets" sub="Live SLA timers show when you can expect a fix" />
        <TicketList tickets={open} loading={loading} emptyText="Nothing open. Everything is working 🎉" />
      </div>
      <div className="mt-8">
        <SectionTitle title="Recently resolved" />
        <TicketList tickets={done?.slice(0, 5) ?? null} emptyText="No resolved tickets yet" />
      </div>
    </>
  );
}

type Insights = { headline: string; insights: { title: string; detail: string; tone: "good" | "warn" | "bad" }[]; prediction: string; source: string; refreshing?: boolean };

function OpsDashboard({ user }: { user: SessionUser }) {
  const { data: s, loading, reload } = useApi<Stats>("/api/stats");
  const insights = useApi<Insights>("/api/insights");
  const { data: mine } = useApi<TicketRow[]>(user.role === "agent" ? "/api/tickets?status=open&mine=assigned" : "/api/tickets?type=change&status=in_review");
  const [resetting, setResetting] = useState(false);
  const [tab, setTab] = useState<"overview" | "performance" | "queue">("overview");
  // Live dashboard: refresh the numbers every 60 seconds.
  useEffect(() => {
    const id = setInterval(() => { reload(); insights.reload(); }, 60_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // While Nzeru writes a fresh briefing in the background, check back soon.
  const refreshing = insights.data?.refreshing;
  useEffect(() => {
    if (!refreshing) return;
    const id = setTimeout(insights.reload, 12_000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshing, insights.data]);
  const k = s?.kpis;
  const growth = k && k.createdLastWeek ? Math.round(((k.createdThisWeek - k.createdLastWeek) / k.createdLastWeek) * 100) : 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Greeting user={user} sub={user.role === "manager" ? "Here's the health of the service desk right now." : "Here's your queue and the desk at a glance."} />
        <div className="mb-6 flex gap-2">
          {user.role === "manager" && (
            <Button
              variant="ghost"
              disabled={resetting}
              onClick={async () => {
                if (!confirm("Reset all demo data?")) return;
                setResetting(true);
                await api("/api/reset", { method: "POST" }).catch(() => {});
                setResetting(false);
                reload();
                insights.reload();
              }}
            >
              <RefreshCw size={14} className={resetting ? "animate-spin" : ""} /> Reset demo
            </Button>
          )}
          <Link href="/app/tickets"><Button>Open queue <ArrowRight size={14} /></Button></Link>
        </div>
      </div>

      {/* Tabs keep the dashboard calm: one story per view. */}
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1 sm:w-fit">
        {([
          ["overview", "Overview"],
          ["performance", "Performance"],
          ["queue", user.role === "agent" ? `My queue${mine ? ` (${mine.length})` : ""}` : `Approvals${mine ? ` (${mine.length})` : ""}`],
        ] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={clsx("whitespace-nowrap rounded-lg px-4 py-1.5 text-sm transition", tab === key ? "bg-ink-700 text-white" : "text-white/50 hover:text-white")}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {loading && !k ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[104px]" />) : k && (
              <>
                <Stat label="SLA compliance" value={`${k.slaCompliance}%`} hint="Last 30 days · target 90%" tone={k.slaCompliance >= 90 ? "good" : "warn"} icon={<Gauge size={15} />} />
                <Stat label="Open tickets" value={k.open} hint={`${k.p1Open} critical (P1)`} icon={<Inbox size={15} />} />
                <Stat label="SLA breached" value={k.breached} hint={`${k.atRisk} at risk in < 2h`} tone={k.breached ? "bad" : "good"} icon={<AlertTriangle size={15} />} />
                <Stat label="Avg. resolution" value={`${k.mttrHours}h`} hint="Mean time to resolve" icon={<Timer size={15} />} />
              </>
            )}
          </div>

          {s?.patterns.length ? (
            <Link href="/app/problems" className="mt-4 flex items-center gap-3 rounded-2xl border border-copper/30 bg-copper/10 px-4 py-3 text-sm text-white/85 transition hover:bg-copper/15">
              <Radar className="shrink-0 text-copper" size={17} />
              <span className="flex-1"><b className="text-white">Pattern spotted:</b> {s.patterns.map((p) => `${p.count} ${p.category}`).join(", ")} incidents this week</span>
              <ArrowRight size={15} className="text-white/40" />
            </Link>
          ) : null}

          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <Card className="relative overflow-hidden lg:col-span-2">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-brand/25 blur-3xl" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white"><NzeruMark size={22} /> Nzeru briefing</div>
                  {refreshing ? <span className="flex items-center gap-1.5 text-[10px] text-violet-soft"><RefreshCw size={11} className="animate-spin" /> Nzeru is writing…</span> : <AiTag source={insights.data?.source} />}
                </div>
                {insights.loading && !insights.data ? (
                  <div className="mt-4 space-y-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
                ) : insights.data && (
                  <>
                    <p className="mt-3 text-sm leading-relaxed text-white/85">{insights.data.headline}</p>
                    <ul className="mt-4 space-y-2.5">
                      {insights.data.insights.slice(0, 3).map((i, n) => (
                        <li key={n} className="flex gap-2.5 text-xs leading-relaxed">
                          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${i.tone === "good" ? "bg-mint" : i.tone === "bad" ? "bg-rose-brand" : "bg-copper"}`} />
                          <span><b className="font-medium text-white">{i.title}.</b> <span className="text-white/50">{i.detail}</span></span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 rounded-xl border border-violet-brand/25 bg-violet-brand/10 p-3 text-xs leading-relaxed text-violet-soft">
                      <span className="font-medium">Next week · </span>{insights.data.prediction}
                    </div>
                  </>
                )}
              </div>
            </Card>

            <Card className="lg:col-span-3">
              <SectionTitle
                title="Ticket volume"
                sub={k ? `Last 14 days · ${k.createdThisWeek} this week (${growth >= 0 ? "+" : ""}${growth}%)` : undefined}
                action={<div className="flex gap-3 text-[11px] text-white/50"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-violet-soft" />Created</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-mint" />Resolved</span></div>}
              />
              {s ? <TrendChart data={s.trend} /> : <Skeleton className="h-[220px]" />}
            </Card>
          </div>
        </>
      )}

      {tab === "performance" && (
        <>
          {k && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="CSAT" value={k.csat ? `${k.csat}/5` : "—"} hint="Requester satisfaction" tone="good" icon={<Smile size={15} />} />
              <Stat label="Self-help fixes" value={k.deflections} hint="Tickets avoided" tone="good" icon={<Zap size={15} />} />
              <Stat label="From mobile" value={`${k.mobileShare}%`} hint="Of tickets, last 30 days" icon={<Inbox size={15} />} />
              <Stat label="Changes pending" value={k.changesPending} hint={`${k.problemsOpen} problems open`} icon={<Clock size={15} />} />
            </div>
          )}
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card>
              <SectionTitle title="Top categories" sub="Last 30 days" />
              {s ? <HBars data={s.byCategory.slice(0, 6)} /> : <Skeleton className="h-60" />}
            </Card>
            <Card>
              <SectionTitle title="SLA by department" sub="Each business unit" />
              <div className="space-y-3.5">
                {s?.departments.map((d) => (
                  <div key={d.name}>
                    <div className="flex justify-between text-xs"><span className="text-white/70">{d.name}</span><span className={d.sla >= 90 ? "text-mint" : "text-copper"}>{d.sla}%</span></div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div className="h-full rounded-full" style={{ width: `${d.sla}%`, background: d.sla >= 90 ? "#34d399" : "#ff8a3d" }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <SectionTitle title="Agent workload" sub="Open tickets per person" />
              <div className="space-y-2">
                {s?.workload.map((w) => (
                  <div key={w.name} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-sm">
                    <span className="text-white/80">{w.name}</span>
                    <span className="font-mono text-white">{w.value}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      {tab === "queue" && (
        <>
          {s && s.breachedList.length > 0 && (
            <div className="mb-4 rounded-2xl border border-rose-brand/25 bg-rose-brand/5 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-rose-brand"><Clock size={13} /> Breached right now</div>
              <div className="grid gap-1 sm:grid-cols-2">
                {s.breachedList.map((b) => (
                  <Link key={b.id} href={`/app/tickets/${b.id}`} className="truncate rounded-lg px-2 py-1.5 text-xs text-white/75 hover:bg-white/5">
                    <span className="font-mono text-white/45">{b.ref}</span> {b.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <TicketList tickets={mine} emptyText={user.role === "agent" ? "Your queue is clear" : "No changes waiting for approval"} />
        </>
      )}
    </>
  );
}
