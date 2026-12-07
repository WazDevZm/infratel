// POST /api/tickets/:id/affected — "Me too": an employee says an existing
// incident affects them as well, instead of raising a duplicate ticket.
import { logEvent, q, q1, requireUser } from "@/lib/db";

export async function POST(req: Request, ctx: RouteContext<"/api/tickets/[id]/affected">) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const id = Number((await ctx.params).id);
  const t = await q1<{ id: number; ref: string; type: string }>("SELECT id, ref, type FROM tickets WHERE id = $1", [id]);
  if (!t || t.type !== "incident") return Response.json({ error: "Not found" }, { status: 404 });
  const now = Date.now();
  await q("INSERT INTO comments (ticket_id, user_id, body, internal, created_at) VALUES ($1, $2, $3, TRUE, $4)", [id, user.id, `Also affecting ${user.name} (${user.department}).`, now]);
  await q("UPDATE tickets SET updated_at = $1 WHERE id = $2", [now, id]);
  await logEvent(id, user.id, `Reported as also affected (${user.department})`, now);
  return Response.json({ ok: true, ref: t.ref });
}
