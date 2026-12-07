// GET /api/insights — Nzeru reads the dashboard numbers and writes
// plain-English insights + a short prediction for managers.
//
// Free AI models can take 30–60s to write a report, so this endpoint never
// makes the dashboard wait: it answers straight away (with the latest saved
// AI briefing, or a rules-based one) and refreshes the AI briefing in the
// background with after(). Briefings are saved in Neon (table ai_cache) so
// every server instance can serve them.
import { after, connection } from "next/server";
import { computeStats, type Stats } from "@/lib/stats";
import { q, q1, requireUser } from "@/lib/db";
import { chat, extractJson, hasAiKey } from "@/lib/ai";

export const maxDuration = 120;

type Insight = { headline: string; insights: { title: string; detail: string; tone: "good" | "warn" | "bad" }[]; prediction: string; source: string; generatedAt?: number };

const FRESH_MS = 10 * 60_000; // regenerate after 10 minutes
const LOCK_MS = 2 * 60_000;   // don't start two generations at once

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req, ["agent", "manager"]);
  if (user instanceof Response) return user;
  const s = await computeStats();

  await q("CREATE TABLE IF NOT EXISTS ai_cache (key TEXT PRIMARY KEY, value JSONB, created_at DOUBLE PRECISION NOT NULL, started_at DOUBLE PRECISION)");
  const row = await q1<{ value: Insight | null; created_at: number; started_at: number | null }>("SELECT value, created_at, started_at FROM ai_cache WHERE key = 'insights'");
  const now = Date.now();
  const stale = !row?.value || now - row.created_at > FRESH_MS;
  const busy = row?.started_at && now - row.started_at < LOCK_MS;

  if (hasAiKey() && stale && !busy) {
    await q(
      `INSERT INTO ai_cache (key, value, created_at, started_at) VALUES ('insights', NULL, 0, $1)
       ON CONFLICT (key) DO UPDATE SET started_at = $1`,
      [now],
    );
    after(() => generate(s));
  }

  if (row?.value) return Response.json({ ...row.value, refreshing: stale && hasAiKey() });
  return Response.json({ ...ruleInsights(s), refreshing: hasAiKey() });
}

function ruleInsights(s: Stats): Insight {
  const k = s.kpis;
  const top = s.byCategory[0];
  const growth = k.createdLastWeek ? Math.round(((k.createdThisWeek - k.createdLastWeek) / k.createdLastWeek) * 100) : 0;
  return {
    headline: k.breached ? `${k.breached} tickets have breached SLA — act on them first.` : "All open tickets are within SLA.",
    insights: [
      { title: `SLA compliance at ${k.slaCompliance}%`, detail: k.slaCompliance >= 90 ? "Above the 90% target." : "Below the 90% target — check P1/P2 queues.", tone: k.slaCompliance >= 90 ? "good" : "warn" },
      { title: `${top?.name ?? "—"} is the busiest category`, detail: `${top?.value ?? 0} tickets in the last 30 days.`, tone: "warn" },
      { title: `Volume ${growth >= 0 ? "up" : "down"} ${Math.abs(growth)}% week on week`, detail: `${k.createdThisWeek} tickets this week vs ${k.createdLastWeek} last week.`, tone: growth > 15 ? "bad" : "good" },
      ...s.patterns.slice(0, 1).map((p) => ({ title: `Possible problem: ${p.category}`, detail: `${p.count} related incidents this week not yet linked to a Problem.`, tone: "bad" as const })),
    ],
    prediction: `Expect around ${Math.round(k.createdThisWeek * (1 + growth / 200))} new tickets next week.`,
    source: "rules",
  };
}

async function generate(s: Stats) {
  try {
    const { text, model } = await chat([
      { role: "system", content: "You are Nzeru, an AI operations analyst for an IT service desk. Be specific, use the numbers. Reply ONLY with JSON." },
      {
        role: "user",
        content:
          `Service desk data (JSON):\n${JSON.stringify({ kpis: s.kpis, last7days: s.trend.slice(-7), topCategories: s.byCategory.slice(0, 5), departments: s.departments, workload: s.workload, patterns: s.patterns.map((p) => ({ category: p.category, count: p.count })) })}\n\n` +
          `Return JSON: {"headline":"<one sentence for the Head of IT, max 20 words>",` +
          `"insights":[{"title":"<max 8 words>","detail":"<max 25 words, actionable>","tone":"good"|"warn"|"bad"}] (exactly 4),` +
          `"prediction":"<incident prediction for next week, max 30 words>"}`,
      },
    ], 800, 100_000, (t) => Array.isArray(extractJson<Insight>(t)?.insights));
    const j = extractJson<Insight>(text)!;
    const fallback = ruleInsights(s);
    const value: Insight = {
      headline: j.headline ?? fallback.headline,
      insights: j.insights.slice(0, 4),
      prediction: j.prediction ?? fallback.prediction,
      source: model,
      generatedAt: Date.now(),
    };
    await q("UPDATE ai_cache SET value = $1, created_at = $2, started_at = NULL WHERE key = 'insights'", [JSON.stringify(value), Date.now()]);
  } catch (e) {
    console.warn("[nzeru] background insights failed:", (e as Error).message);
    await q("UPDATE ai_cache SET started_at = NULL WHERE key = 'insights'").catch(() => {});
  }
}
