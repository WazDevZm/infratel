"use client";
// Public service status page: anyone can check if a service is down
// before raising a ticket. Refreshes every 30 seconds.
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { fmtDate } from "@/lib/client";

type Service = { name: string; state: "operational" | "degraded" | "outage"; openIncidents: number; days: number[] };
type Status = { overall: Service["state"]; services: Service[]; checkedAt: number };

const META = {
  operational: { label: "Operational", color: "text-mint", bg: "bg-mint", icon: CheckCircle2 },
  degraded: { label: "Degraded performance", color: "text-copper", bg: "bg-copper", icon: AlertTriangle },
  outage: { label: "Major outage", color: "text-rose-brand", bg: "bg-rose-brand", icon: XCircle },
} as const;

const HEADLINE = {
  operational: "All systems operational",
  degraded: "Some services are degraded",
  outage: "We're dealing with an outage",
};

export default function StatusPage() {
  const [data, setData] = useState<Status | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/service-status").then((r) => r.json()).then(setData).catch(() => {});
    const first = setTimeout(load, 0);
    const id = setInterval(load, 30_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);

  const overall = data ? META[data.overall] : null;
  return (
    <main className="relative min-h-screen px-4 py-10">
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <Link href="/"><Logo size={28} /></Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-white/55 hover:text-white"><ArrowLeft size={14} /> Service desk</Link>
          </div>
        </div>

        <div className={clsx("card mt-10 flex items-center gap-4 p-6", data?.overall === "outage" && "border-rose-brand/40", data?.overall === "degraded" && "border-copper/40")}>
          {overall ? <overall.icon size={34} className={overall.color} /> : <div className="shimmer h-9 w-9 rounded-full" />}
          <div>
            <h1 className="text-xl font-semibold text-white sm:text-2xl">{data ? HEADLINE[data.overall] : "Checking services…"}</h1>
            <p className="mt-0.5 text-xs text-white/45">{data ? `Updated ${fmtDate(data.checkedAt)} · refreshes every 30 seconds` : " "}</p>
          </div>
        </div>

        <div className="card mt-4 divide-y divide-white/5 p-0">
          {data?.services.map((s) => {
            const m = META[s.state];
            const max = Math.max(1, ...s.days);
            return (
              <div key={s.name} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <div className="text-sm font-medium text-white">{s.name}</div>
                  <div className={clsx("mt-0.5 text-xs", m.color)}>{m.label}{s.openIncidents ? ` · ${s.openIncidents} open incident${s.openIncidents > 1 ? "s" : ""}` : ""}</div>
                </div>
                <div className="flex items-end gap-1" title="Incidents per day, last 7 days">
                  {s.days.map((n, i) => (
                    <span key={i} className={clsx("w-3 rounded-sm", n === 0 ? "bg-mint/50" : n >= 3 ? "bg-rose-brand/80" : "bg-copper/70")} style={{ height: 8 + (n / max) * 20 }} />
                  ))}
                </div>
                <span className={clsx("hidden h-2.5 w-2.5 rounded-full sm:block", m.bg, s.state === "operational" && "pulse-dot")} />
              </div>
            );
          })}
          {!data && Array.from({ length: 6 }, (_, i) => <div key={i} className="px-5 py-4"><div className="shimmer h-8 rounded-lg" /></div>)}
        </div>
        <p className="mt-6 text-center text-xs text-white/35">
          Something not listed here? <Link href="/login" className="text-violet-soft hover:text-white">Sign in and raise a ticket</Link>.
        </p>
      </div>
    </main>
  );
}
