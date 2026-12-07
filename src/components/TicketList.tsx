"use client";
import Link from "next/link";
import { Smartphone } from "lucide-react";
import type { TicketRow } from "@/lib/queries";
import { timeAgo, useNow } from "@/lib/client";
import { Avatar, PriorityBadge, SlaPill, StatusBadge, Skeleton, Empty } from "./ui";

export function TicketList({ tickets, loading, emptyText = "No tickets here" }: { tickets: TicketRow[] | null; loading?: boolean; emptyText?: string }) {
  const now = useNow();
  if (loading && !tickets) return <div className="space-y-2">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>;
  if (!tickets?.length) return <Empty title={emptyText} />;
  return (
    <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-ink-900/40">
      {tickets.map((t) => (
        <Link key={t.id} href={`/app/tickets/${t.id}`} className="flex flex-col gap-2 px-4 py-3.5 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] text-white/40">
              <span className="font-mono text-white/55">{t.ref}</span>
              <span>·</span>
              <span className="truncate">{t.category}</span>
              {t.channel === "mobile" && <Smartphone size={11} className="text-white/35" />}
              {t.problem_ref && <span className="rounded bg-copper/15 px-1.5 text-copper">{t.problem_ref}</span>}
            </div>
            <div className="mt-0.5 truncate text-sm font-medium text-white">{t.title}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <PriorityBadge p={t.priority} />
            <StatusBadge s={t.status} />
            {(t.type === "incident" || t.type === "request") && <SlaPill due={t.due_at} status={t.status} resolvedAt={t.resolved_at} now={now} />}
            <span className="hidden w-16 text-right text-[11px] text-white/35 md:block">{now ? timeAgo(t.created_at, now) : ""}</span>
            <span className="hidden sm:block" title={t.assignee_name ?? "Unassigned"}>
              {t.assignee_name ? <Avatar name={t.assignee_name} size={24} /> : <span className="grid h-6 w-6 place-items-center rounded-full border border-dashed border-white/20 text-[10px] text-white/30">?</span>}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
