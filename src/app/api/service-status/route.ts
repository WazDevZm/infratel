// GET /api/service-status — public health of each IT service, worked out
// from open incidents. Only category-level information is shown publicly.
import { connection } from "next/server";
import { q } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";

const SERVICES = CATEGORIES.filter((c) => c.department === "IT" || c.name === "Customer Service").map((c) => c.name);

export async function GET() {
  await connection();
  const open = await q<{ category: string; priority: string; created_at: number }>(
    `SELECT category, priority, created_at FROM tickets
     WHERE type = 'incident' AND status NOT IN ('resolved','closed')`,
  );
  const now = Date.now();
  const weekAgo = now - 7 * 24 * 3600_000;
  const recent = await q<{ category: string; day: number; n: number }>(
    `SELECT category, FLOOR((created_at - $1) / 86400000)::int AS day, COUNT(*)::int AS n
     FROM tickets WHERE type = 'incident' AND created_at > $1 GROUP BY 1, 2`,
    [weekAgo],
  );
  const services = SERVICES.map((name) => {
    const mine = open.filter((t) => t.category === name);
    const state = mine.some((t) => t.priority === "P1") ? "outage" : mine.some((t) => t.priority === "P2") ? "degraded" : "operational";
    const days = Array.from({ length: 7 }, (_, d) => recent.find((r) => r.category === name && r.day === d)?.n ?? 0);
    return { name, state, openIncidents: mine.length, days };
  });
  const overall = services.some((s) => s.state === "outage") ? "outage" : services.some((s) => s.state === "degraded") ? "degraded" : "operational";
  return Response.json({ overall, services, checkedAt: now });
}
