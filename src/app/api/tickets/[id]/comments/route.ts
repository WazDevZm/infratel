// POST /api/tickets/:id/comments — add a reply (or internal note for staff)
import { currentUser, logEvent, q } from "@/lib/db";
import { getTicket } from "@/lib/queries";

export async function POST(req: Request, ctx: RouteContext<"/api/tickets/[id]/comments">) {
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  const id = Number((await ctx.params).id);
  const t = await getTicket(id);
  if (!t || (user.role === "employee" && t.requester_id !== user.id)) return Response.json({ error: "Not found" }, { status: 404 });
  const { body, internal } = await req.json();
  if (!String(body ?? "").trim()) return Response.json({ error: "Empty comment" }, { status: 400 });
  const now = Date.now();
  const isInternal = Boolean(internal) && user.role !== "employee";
  await q("INSERT INTO comments (ticket_id, user_id, body, internal, created_at) VALUES ($1, $2, $3, $4, $5)", [id, user.id, String(body).trim(), isInternal, now]);
  await q("UPDATE tickets SET updated_at = $1 WHERE id = $2", [now, id]);
  await logEvent(id, user.id, isInternal ? "Added internal note" : "Replied", now);
  return Response.json({ ok: true }, { status: 201 });
}
