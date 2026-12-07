// GET  /api/tickets  — list tickets (employees only see their own)
// POST /api/tickets  — create a ticket (Nzeru triages it if needed)
import { connection } from "next/server";
import { currentUser, logEvent, q, q1, refFor, slaDueAt } from "@/lib/db";
import { aiTriage } from "@/lib/ai";
import { listTickets } from "@/lib/queries";
import { departmentFor, PRIORITY_META, type Priority, type TicketType } from "@/lib/constants";

export async function GET(req: Request) {
  await connection();
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  const p = new URL(req.url).searchParams;
  const tickets = await listTickets({
    type: p.get("type") ?? undefined,
    status: p.get("status") ?? undefined,
    q: p.get("q") ?? undefined,
    problemId: p.get("problem") ? Number(p.get("problem")) : undefined,
    assigneeId: p.get("mine") === "assigned" ? user.id : undefined,
    // Role-based access: employees can only see tickets they raised.
    requesterId: user.role === "employee" ? user.id : undefined,
  });
  return Response.json(tickets);
}

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  const body = await req.json();
  const title = String(body.title ?? "").trim();
  const description = String(body.description ?? "").trim();
  if (title.length < 4) return Response.json({ error: "Please give the ticket a title" }, { status: 400 });

  const type: TicketType = body.type ?? "incident";
  let category: string = body.category;
  let priority: Priority = body.priority;
  let aiSummary: string | null = body.aiSummary ?? null;
  let aiSource: string | null = body.aiSource ?? null;

  // If the user skipped the live suggestion, Nzeru triages now.
  if ((type === "incident" || type === "request") && (!category || !priority)) {
    const t = await aiTriage(title, description);
    category ||= t.category;
    priority ||= t.priority;
    aiSummary = t.summary;
    aiSource = t.source;
  }
  category ||= "Software";
  priority = (priority in PRIORITY_META ? priority : "P3") as Priority;

  const now = Date.now();
  const status = type === "change" ? "submitted" : type === "problem" ? "open" : "new";
  const row = await q1<{ id: number }>(
    `INSERT INTO tickets (type, title, description, category, department, priority, status, requester_id, channel,
      created_at, updated_at, due_at, ai_summary, ai_source, change_type, risk, impl_plan, backout_plan, scheduled_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19) RETURNING id`,
    [
      type, title, description, category, departmentFor(category), priority, status, user.id,
      body.channel === "mobile" ? "mobile" : "web", now, now,
      type === "change" ? null : slaDueAt(now, priority), aiSummary, aiSource,
      body.changeType ?? null, body.risk ?? null, body.implPlan ?? null, body.backoutPlan ?? null,
      body.scheduledAt ? Number(body.scheduledAt) : null,
    ],
  );
  const id = row!.id;
  await q("UPDATE tickets SET ref = $1 WHERE id = $2", [refFor(type, id), id]);
  await logEvent(id, user.id, type === "change" ? "Raised change request" : "Created ticket", now);
  if (aiSource) await logEvent(id, null, `Nzeru triaged as ${category} · ${priority} (${aiSource})`, now + 1);

  // Smart routing: give incidents and requests to the least-busy agent in
  // the department that owns the category (IT agents cover the rest).
  if (type === "incident" || type === "request") {
    const agent = await pickAgent(departmentFor(category));
    if (agent) {
      await q("UPDATE tickets SET assignee_id = $1, status = 'assigned' WHERE id = $2", [agent.id, id]);
      await logEvent(id, null, `Auto-assigned to ${agent.name} (lowest workload in ${agent.department})`, now + 2);
    }
  }

  // Problems can be raised from a group of incidents.
  if (type === "problem" && Array.isArray(body.linkIds)) {
    for (const inc of body.linkIds) await q("UPDATE tickets SET problem_id = $1 WHERE id = $2", [id, Number(inc)]);
    await logEvent(id, user.id, `Linked ${body.linkIds.length} incidents`, now + 2);
  }
  return Response.json({ id, ref: refFor(type, id) }, { status: 201 });
}

async function pickAgent(department: string) {
  const agents = await q<{ id: number; name: string; department: string; open: number }>(
    `SELECT u.id, u.name, u.department,
            (SELECT COUNT(*)::int FROM tickets t WHERE t.assignee_id = u.id
               AND t.status NOT IN ('resolved','closed','completed','rejected')) AS open
     FROM users u WHERE u.role = 'agent' ORDER BY open, u.id`,
  );
  return agents.find((a) => a.department === department) ?? agents.find((a) => a.department === "IT") ?? agents[0];
}
