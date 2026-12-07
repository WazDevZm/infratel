// GET   /api/tickets/:id — one ticket with its comments, audit trail and links
// PATCH /api/tickets/:id — update status, assignee, priority, approvals…
import { connection } from "next/server";
import { currentUser, logEvent, q, slaDueAt, type User } from "@/lib/db";
import { getTicket, listTickets, type TicketRow } from "@/lib/queries";
import { departmentFor, PRIORITY_META, STATUS_LABEL, type Priority } from "@/lib/constants";

function canSee(user: User, t: TicketRow) {
  return user.role !== "employee" || t.requester_id === user.id;
}

export async function GET(req: Request, ctx: RouteContext<"/api/tickets/[id]">) {
  await connection();
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  const id = Number((await ctx.params).id);
  const ticket = await getTicket(id);
  if (!ticket || !canSee(user, ticket)) return Response.json({ error: "Not found" }, { status: 404 });

  const internalFilter = user.role === "employee" ? "AND c.internal = FALSE" : "";
  const [comments, events, linked] = await Promise.all([
    q(`SELECT c.*, u.name AS user_name, u.role AS user_role FROM comments c
       LEFT JOIN users u ON u.id = c.user_id WHERE c.ticket_id = $1 ${internalFilter} ORDER BY c.created_at`, [id]),
    q(`SELECT e.*, u.name AS user_name FROM events e LEFT JOIN users u ON u.id = e.user_id
       WHERE e.ticket_id = $1 ORDER BY e.created_at`, [id]),
    ticket.type === "problem" ? listTickets({ problemId: id }) : Promise.resolve([]),
  ]);
  return Response.json({ ticket, comments, events, linked });
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/tickets/[id]">) {
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  const id = Number((await ctx.params).id);
  const t = await getTicket(id);
  if (!t || !canSee(user, t)) return Response.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const now = Date.now();
  const sets: string[] = [];
  const args: unknown[] = [];
  const set = (col: string, val: unknown) => {
    args.push(val);
    sets.push(`${col} = $${args.length}`);
  };
  const log: string[] = [];
  const staff = user.role !== "employee";

  // Employees may only rate, re-open or close their own resolved ticket.
  if (!staff) {
    const allowed = ["csat", "status"];
    if (Object.keys(body).some((k) => !allowed.includes(k))) return Response.json({ error: "Not allowed" }, { status: 403 });
    if (body.status && !["closed", "in_progress"].includes(body.status)) return Response.json({ error: "Not allowed" }, { status: 403 });
  }

  // Change approval is a manager-only step (the CAB / change advisory board).
  if (body.action === "approve" || body.action === "reject") {
    if (user.role !== "manager") return Response.json({ error: "Only managers can approve changes" }, { status: 403 });
    set("status", body.action === "approve" ? "approved" : "rejected");
    set("approver_id", user.id);
    log.push(body.action === "approve" ? "Approved change" : "Rejected change");
    if (body.action === "reject") set("resolved_at", now);
  }

  if (body.status && body.status !== t.status) {
    set("status", body.status);
    log.push(`Status → ${STATUS_LABEL[body.status] ?? body.status}`);
    if (["resolved", "completed", "closed"].includes(body.status) && !t.resolved_at) set("resolved_at", now);
    if (["in_progress", "new", "assigned", "investigating"].includes(body.status)) set("resolved_at", null);
    if (body.status === "assigned" && !t.assignee_id && body.assigneeId === undefined) {
      set("assignee_id", user.id);
    }
  }
  if (body.assigneeId !== undefined && body.assigneeId !== t.assignee_id) {
    set("assignee_id", body.assigneeId);
    const name = body.assigneeId ? (await q<{ name: string }>("SELECT name FROM users WHERE id = $1", [body.assigneeId]))[0]?.name : "nobody";
    log.push(`Assigned to ${name}`);
    if (t.status === "new" && !body.status) set("status", "assigned");
  }
  if (body.priority && body.priority !== t.priority && body.priority in PRIORITY_META) {
    set("priority", body.priority);
    if (t.type === "incident" || t.type === "request") set("due_at", slaDueAt(t.created_at, body.priority as Priority));
    log.push(`Priority ${t.priority} → ${body.priority}${t.priority > body.priority ? " (escalated)" : ""}`);
  }
  if (body.category && body.category !== t.category) {
    set("category", body.category);
    set("department", departmentFor(body.category));
    log.push(`Re-categorised to ${body.category}`);
  }
  if (body.rootCause !== undefined) { set("root_cause", body.rootCause); log.push("Updated root cause"); }
  if (body.workaround !== undefined) { set("workaround", body.workaround); log.push("Updated workaround"); }
  if (body.problemId !== undefined) {
    set("problem_id", body.problemId);
    log.push(body.problemId ? "Linked to problem" : "Unlinked from problem");
  }
  if (body.csat) { set("csat", Math.max(1, Math.min(5, Number(body.csat)))); log.push(`Rated ${body.csat}★`); }

  if (!sets.length) return Response.json({ ticket: t });
  set("updated_at", now);
  args.push(id);
  await q(`UPDATE tickets SET ${sets.join(", ")} WHERE id = $${args.length}`, args);
  for (const [i, a] of log.entries()) await logEvent(id, user.id, a, now + i);
  return Response.json({ ticket: await getTicket(id) });
}
