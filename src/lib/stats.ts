// Turns raw tickets into dashboard numbers (SLA %, workload, trends…).
// Done in plain JavaScript so it is easy to read and change.
import { q } from "./db";
import { DONE_STATUSES, PRIORITY_META } from "./constants";

type T = {
  id: number; ref: string; type: string; title: string; category: string; department: string; priority: string;
  status: string; assignee_id: number | null; assignee_name: string | null; problem_id: number | null;
  channel: string; created_at: number; due_at: number | null; resolved_at: number | null; csat: number | null;
};

const DAY = 24 * 3600_000;

export async function computeStats() {
  const now = Date.now();
  const [tickets, kb] = await Promise.all([
    q<T>(`SELECT t.*, a.name AS assignee_name FROM tickets t LEFT JOIN users a ON a.id = t.assignee_id`),
    q<{ deflections: number }>("SELECT deflections FROM kb_articles"),
  ]);
  const isDone = (t: T) => DONE_STATUSES.includes(t.status);
  const service = tickets.filter((t) => t.type === "incident" || t.type === "request");
  const open = service.filter((t) => !isDone(t));
  const recent = service.filter((t) => t.created_at > now - 30 * DAY);

  // SLA: a ticket "met" its SLA if it was resolved before its deadline.
  const finished = recent.filter((t) => t.resolved_at);
  const met = finished.filter((t) => t.resolved_at! <= t.due_at!).length;
  const breachedOpen = open.filter((t) => t.due_at && t.due_at < now);
  const slaTotal = finished.length + breachedOpen.length;
  const slaCompliance = slaTotal ? Math.round((met / slaTotal) * 1000) / 10 : 100;
  const atRisk = open.filter((t) => t.due_at && t.due_at >= now && t.due_at - now < 2 * 3600_000);

  const mttrHours = finished.length
    ? Math.round((finished.reduce((s, t) => s + (t.resolved_at! - t.created_at), 0) / finished.length / 3600_000) * 10) / 10
    : 0;
  const rated = recent.filter((t) => t.csat);
  const csat = rated.length ? Math.round((rated.reduce((s, t) => s + t.csat!, 0) / rated.length) * 10) / 10 : null;

  // Daily trend for the last 14 days.
  const trend = Array.from({ length: 14 }, (_, i) => {
    const start = new Date(now - (13 - i) * DAY);
    start.setHours(0, 0, 0, 0);
    const s = start.getTime();
    const e = s + DAY;
    return {
      day: start.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      created: service.filter((t) => t.created_at >= s && t.created_at < e).length,
      resolved: service.filter((t) => t.resolved_at && t.resolved_at >= s && t.resolved_at < e).length,
    };
  });

  const countBy = (list: T[], key: (t: T) => string) => {
    const m = new Map<string, number>();
    for (const t of list) m.set(key(t), (m.get(key(t)) ?? 0) + 1);
    return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };

  // Per-department SLA, so each business unit can see its own performance.
  const departments = countBy(recent, (t) => t.department).map(({ name, value }) => {
    const f = finished.filter((t) => t.department === name);
    const b = breachedOpen.filter((t) => t.department === name).length;
    const m = f.filter((t) => t.resolved_at! <= t.due_at!).length;
    return { name, tickets: value, sla: f.length + b ? Math.round((m / (f.length + b)) * 100) : 100 };
  });

  const workload = countBy(open.filter((t) => t.assignee_name), (t) => t.assignee_name!);

  // Pattern detection: 3+ recent incidents in one category that are not
  // yet linked to a Problem → Nzeru suggests opening a Problem record.
  const weekIncidents = service.filter((t) => t.type === "incident" && t.created_at > now - 7 * DAY && !t.problem_id);
  const patterns = countBy(weekIncidents, (t) => t.category)
    .filter((c) => c.value >= 3)
    .map((c) => ({ category: c.name, count: c.value, ids: weekIncidents.filter((t) => t.category === c.name).map((t) => t.id) }));

  // Formal SLA report rows, one per priority level.
  const slaReport = (["P1", "P2", "P3", "P4"] as const).map((p) => {
    const f = finished.filter((t) => t.priority === p);
    const m = f.filter((t) => t.resolved_at! <= t.due_at!).length;
    const b = breachedOpen.filter((t) => t.priority === p).length;
    const avg = f.length ? f.reduce((s2, t) => s2 + (t.resolved_at! - t.created_at), 0) / f.length / 3600_000 : 0;
    return {
      priority: p, target: PRIORITY_META[p].slaHours, total: recent.filter((t) => t.priority === p).length,
      resolved: f.length, met: m, missed: f.length - m, breachedOpen: b,
      compliance: f.length + b ? Math.round((m / (f.length + b)) * 1000) / 10 : 100,
      avgHours: Math.round(avg * 10) / 10,
    };
  });

  const changes = tickets.filter((t) => t.type === "change");
  const problems = tickets.filter((t) => t.type === "problem");

  return {
    generatedAt: now,
    kpis: {
      open: open.length,
      p1Open: open.filter((t) => t.priority === "P1").length,
      breached: breachedOpen.length,
      atRisk: atRisk.length,
      slaCompliance,
      mttrHours,
      csat,
      createdThisWeek: service.filter((t) => t.created_at > now - 7 * DAY).length,
      createdLastWeek: service.filter((t) => t.created_at > now - 14 * DAY && t.created_at <= now - 7 * DAY).length,
      deflections: kb.reduce((s, a) => s + a.deflections, 0),
      mobileShare: recent.length ? Math.round((recent.filter((t) => t.channel === "mobile").length / recent.length) * 100) : 0,
      changesPending: changes.filter((t) => ["submitted", "in_review"].includes(t.status)).length,
      problemsOpen: problems.filter((t) => !isDone(t)).length,
    },
    trend,
    byCategory: countBy(recent, (t) => t.category),
    byPriority: ["P1", "P2", "P3", "P4"].map((p) => ({ name: p, value: open.filter((t) => t.priority === p).length })),
    byStatus: countBy(open, (t) => t.status),
    departments,
    slaReport,
    workload,
    patterns,
    breachedList: breachedOpen.slice(0, 6).map((t) => ({ id: t.id, ref: t.ref, title: t.title, priority: t.priority, due_at: t.due_at })),
  };
}

export type Stats = Awaited<ReturnType<typeof computeStats>>;
