// GET /api/reports/export — download every ticket as a CSV (opens in Excel).
import { connection } from "next/server";
import { listTickets } from "@/lib/queries";
import { requireUser } from "@/lib/db";

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req, ["agent", "manager"]);
  if (user instanceof Response) return user;
  const rows = await listTickets({});
  const cols = ["ref", "type", "title", "category", "department", "priority", "status", "requester_name", "assignee_name", "channel", "created_at", "due_at", "resolved_at", "sla_met", "csat"] as const;
  const iso = (ms: number | null) => (ms ? new Date(ms).toISOString() : "");
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((t) =>
    cols.map((c) => {
      if (c === "created_at" || c === "due_at" || c === "resolved_at") return esc(iso(t[c]));
      if (c === "sla_met") return esc(t.resolved_at && t.due_at ? (t.resolved_at <= t.due_at ? "yes" : "no") : "");
      return esc(t[c]);
    }).join(","),
  );
  return new Response([cols.join(","), ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="thandiza-tickets-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
