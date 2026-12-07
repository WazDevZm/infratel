"use client";
// Automated SLA report: per priority and per department, printable and exportable.
import { Download, Printer } from "lucide-react";
import { useApi, fmtDate } from "@/lib/client";
import type { Stats } from "@/lib/stats";
import { PRIORITY_META, type Priority } from "@/lib/constants";
import { Button, Card, SectionTitle, Skeleton, Stat } from "@/components/ui";
import { HBars } from "@/components/Charts";

export default function Reports() {
  const { data: s } = useApi<Stats>("/api/stats");
  if (!s) return <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-72" /></div>;
  const k = s.kpis;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">SLA report</h1>
          <p className="mt-1 text-sm text-white/50">Rolling 30 days · generated {fmtDate(s.generatedAt)}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="ghost" onClick={() => window.print()}><Printer size={14} /> Print / PDF</Button>
          <a href="/api/reports/export"><Button><Download size={14} /> Export CSV</Button></a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Overall compliance" value={`${k.slaCompliance}%`} tone={k.slaCompliance >= 90 ? "good" : "warn"} hint="Target 90%" />
        <Stat label="Mean time to resolve" value={`${k.mttrHours}h`} />
        <Stat label="Currently breached" value={k.breached} tone={k.breached ? "bad" : "good"} />
        <Stat label="Customer satisfaction" value={k.csat ? `${k.csat}/5` : "—"} tone="good" />
      </div>

      <Card className="mt-4 overflow-x-auto">
        <SectionTitle title="Compliance by priority" sub="Met = resolved before the SLA deadline" />
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-white/40">
            <tr>{["Priority", "Target", "Tickets", "Resolved", "Met", "Missed", "Open & breached", "Avg. time", "Compliance"].map((h) => <th key={h} className="pb-3 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {s.slaReport.map((r) => (
              <tr key={r.priority}>
                <td className="py-3"><span style={{ color: PRIORITY_META[r.priority as Priority].color }}>{r.priority} · {PRIORITY_META[r.priority as Priority].label}</span></td>
                <td className="text-white/60">{r.target}h</td>
                <td>{r.total}</td><td>{r.resolved}</td>
                <td className="text-mint">{r.met}</td><td className="text-rose-brand">{r.missed}</td><td className="text-copper">{r.breachedOpen}</td>
                <td className="text-white/60">{r.avgHours}h</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 rounded-full bg-white/5"><div className="h-full rounded-full" style={{ width: `${r.compliance}%`, background: r.compliance >= 90 ? "#34d399" : "#ff8a3d" }} /></div>
                    {r.compliance}%
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card>
          <SectionTitle title="Compliance by department" />
          <table className="w-full text-sm">
            <tbody className="divide-y divide-white/5">
              {s.departments.map((d) => (
                <tr key={d.name}><td className="py-2.5 text-white/75">{d.name}</td><td className="text-white/45">{d.tickets} tickets</td><td className={`text-right ${d.sla >= 90 ? "text-mint" : "text-copper"}`}>{d.sla}%</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <SectionTitle title="Volume by category" />
          <HBars data={s.byCategory} height={280} color="#ff8a3d" />
        </Card>
      </div>
    </>
  );
}
