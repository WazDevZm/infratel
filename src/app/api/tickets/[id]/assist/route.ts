// POST /api/tickets/:id/assist — Nzeru co-pilot for staff. What it does
// depends on the ticket type:
//   incident / request → likely cause, next steps and a reply to send
//   problem            → root-cause analysis across the linked incidents
//   change             → risk assessment of the change plan
import { currentUser, q } from "@/lib/db";
import { chat, extractJson, hasAiKey, hasJson } from "@/lib/ai";
import { getTicket, listTickets, searchKb, type TicketRow } from "@/lib/queries";

export type Assist = {
  mode: "assist" | "rca" | "risk";
  diagnosis: string;          // assist: likely cause · rca: root cause · risk: verdict
  steps: string[];            // troubleshooting steps / preventive actions / risks to mitigate
  reply?: string;             // assist: message for the requester
  workaround?: string;        // rca
  riskLevel?: "Low" | "Medium" | "High";
  escalate?: boolean;
  source: string;
};

export async function POST(req: Request, ctx: RouteContext<"/api/tickets/[id]/assist">) {
  const user = await currentUser(req);
  if (!user || user.role === "employee") return Response.json({ error: "Staff only" }, { status: 403 });
  const id = Number((await ctx.params).id);
  const t = await getTicket(id);
  if (!t) return Response.json({ error: "Not found" }, { status: 404 });

  if (t.type === "problem") return Response.json(await rootCause(t));
  if (t.type === "change") return Response.json(await riskAssessment(t));
  return Response.json(await assist(t));
}

async function ask<T>(system: string, user: string, fallback: T & { source: string }): Promise<T & { source: string }> {
  if (!hasAiKey()) return fallback;
  try {
    const { text, model } = await chat([{ role: "system", content: system + " Reply ONLY with a JSON object." }, { role: "user", content: user }], 800, 30_000, hasJson);
    const j = extractJson<Partial<T>>(text);
    if (!j) return fallback;
    return { ...fallback, ...j, source: model };
  } catch (e) {
    console.warn("[nzeru] assist fell back to rules:", (e as Error).message);
    return fallback;
  }
}

const clean = (a: Assist): Assist => ({ ...a, steps: Array.isArray(a.steps) ? a.steps.map(String).slice(0, 5) : [] });

async function assist(t: TicketRow): Promise<Assist> {
  const [kb, similar] = await Promise.all([
    searchKb(`${t.title} ${t.description}`, 2),
    q<{ ref: string; title: string; root_cause: string | null }>(
      `SELECT t.ref, t.title, p.root_cause FROM tickets t LEFT JOIN tickets p ON p.id = t.problem_id
       WHERE t.category = $1 AND t.id <> $2 AND t.status IN ('resolved','closed') ORDER BY t.resolved_at DESC LIMIT 5`,
      [t.category, t.id],
    ),
  ]);
  const fallback: Assist = {
    mode: "assist",
    diagnosis: kb[0] ? `Matches known issue: "${kb[0].title}".` : `Common ${t.category} issue. ${similar.length} similar tickets were resolved recently.`,
    steps: kb[0] ? kb[0].body.split("\n").filter(Boolean).slice(0, 4) : ["Confirm the exact error with the user", "Check recent changes in this area", "Escalate if more than one user is affected"],
    reply: `Hi ${t.requester_name?.split(" ")[0] ?? "there"}, thanks for reporting this. We're looking into "${t.title}" now and will update you shortly.`,
    escalate: t.priority === "P1",
    source: "rules",
  };
  return clean(await ask<Assist>(
    "You are Nzeru, an expert IT service desk co-pilot at a Zambian telecom infrastructure company.",
    `Ticket ${t.ref} (${t.type}, ${t.priority}, ${t.category}): ${t.title}\nDetails: ${t.description}\nRequester: ${t.requester_name}\n\n` +
      `Relevant knowledge base:\n${kb.map((a) => `- ${a.title}: ${a.body}`).join("\n") || "none"}\n\n` +
      `Similar resolved tickets:\n${similar.map((s) => `- ${s.ref} ${s.title}${s.root_cause ? ` (root cause: ${s.root_cause})` : ""}`).join("\n") || "none"}\n\n` +
      `Return JSON: {"diagnosis":"<likely cause, max 30 words>","steps":["<3-5 concrete troubleshooting steps>"],` +
      `"reply":"<friendly, professional reply to the requester, max 70 words>","escalate":<true if it needs a specialist team>}`,
    fallback,
  ));
}

async function rootCause(t: TicketRow): Promise<Assist> {
  const linked = await listTickets({ problemId: t.id });
  const fallback: Assist = {
    mode: "rca",
    diagnosis: t.root_cause ?? `${linked.length} linked ${t.category} incidents share symptoms. Check changes made in the days before the first incident.`,
    workaround: t.workaround ?? "Apply the knowledge-base fix for this category while the root cause is investigated.",
    steps: ["Correlate incident start times with the change calendar", "Collect logs from affected users", "Raise a change request for the permanent fix"],
    source: "rules",
  };
  return clean(await ask<Assist>(
    "You are Nzeru, a problem-management analyst (ITIL) for an IT service desk.",
    `Problem ${t.ref}: ${t.title}\nCategory: ${t.category}\nCurrent notes: ${t.root_cause ?? "none"}\n\n` +
      `Linked incidents (${linked.length}):\n${linked.map((i) => `- ${i.ref} [${i.channel}] ${i.title}: ${i.description}`).join("\n") || "none"}\n\n` +
      `Return JSON: {"diagnosis":"<most likely root cause, max 35 words>","workaround":"<temporary workaround for users, max 25 words>",` +
      `"steps":["<3-4 preventive actions / permanent fixes>"]}`,
    fallback,
  ));
}

async function riskAssessment(t: TicketRow): Promise<Assist> {
  const fallback: Assist = {
    mode: "risk",
    riskLevel: (t.risk as Assist["riskLevel"]) ?? "Medium",
    diagnosis: t.backout_plan ? "Plan includes a back-out path. Schedule outside business hours." : "No back-out plan. Add one before approval.",
    steps: ["Notify affected users 48h before", "Confirm a tested back-out plan", "Schedule in the maintenance window (Sat 22:00–02:00)"],
    source: "rules",
  };
  return clean(await ask<Assist>(
    "You are Nzeru, a change advisory board (CAB) reviewer for a telecom infrastructure company's IT department.",
    `Change ${t.ref} (${t.change_type ?? "Normal"}, stated risk ${t.risk ?? "unknown"}): ${t.title}\nCategory: ${t.category}\n` +
      `Implementation plan: ${t.impl_plan ?? t.description}\nBack-out plan: ${t.backout_plan ?? "none"}\n` +
      `Scheduled: ${t.scheduled_at ? new Date(t.scheduled_at).toUTCString() : "not set"}\n\n` +
      `Return JSON: {"riskLevel":"Low"|"Medium"|"High","diagnosis":"<recommendation for the approver, max 35 words>",` +
      `"steps":["<3-4 risks to mitigate or conditions for approval>"]}`,
    fallback,
  ));
}
