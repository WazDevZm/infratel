// POST /api/tickets/:id/kb — turn a resolved ticket into a help article,
// so the next person can fix it themselves. Nzeru writes the article.
import { logEvent, q, q1, requireUser } from "@/lib/db";
import { chat, extractJson, hasJson } from "@/lib/ai";
import { getTicket } from "@/lib/queries";

type Draft = { title: string; keywords: string; body: string };

export async function POST(req: Request, ctx: RouteContext<"/api/tickets/[id]/kb">) {
  const user = await requireUser(req, ["agent", "manager"]);
  if (user instanceof Response) return user;
  const id = Number((await ctx.params).id);
  const t = await getTicket(id);
  if (!t) return Response.json({ error: "Not found" }, { status: 404 });
  const comments = await q<{ body: string }>("SELECT body FROM comments WHERE ticket_id = $1 ORDER BY created_at", [id]);
  const thread = comments.map((c) => `- ${c.body}`).join("\n");

  let draft: Draft = {
    title: `How to fix: ${t.title}`,
    keywords: `${t.title} ${t.category}`.toLowerCase().replace(/[^a-z0-9 ]/g, ""),
    body: [t.root_cause && `Cause: ${t.root_cause}`, t.workaround && `Workaround: ${t.workaround}`, comments.at(-1)?.body ?? "Contact the service desk."]
      .filter(Boolean).join("\n"),
  };
  let source = "rules";
  try {
    const { text, model } = await chat([
      { role: "system", content: "You are Nzeru, writing short self-help articles for employees of an IT service desk. Plain language, no jargon. Reply ONLY with JSON." },
      {
        role: "user",
        content:
          `Resolved ticket ${t.ref} (${t.category}): ${t.title}\nDetails: ${t.description}\n` +
          `${t.root_cause ? `Root cause: ${t.root_cause}\n` : ""}Conversation:\n${thread || "none"}\n\n` +
          `Write a help article so employees can solve this themselves next time. Return JSON: ` +
          `{"title":"<'How to …' title, max 10 words>","keywords":"<8-12 lowercase search words separated by spaces>",` +
          `"body":"<3-6 numbered steps, one per line, then a final line saying when to raise a ticket>"}`,
      },
    ], 600, 30_000, hasJson);
    const j = extractJson<Partial<Draft>>(text);
    if (j?.title && j.body) {
      draft = { title: j.title, keywords: j.keywords ?? draft.keywords, body: j.body };
      source = model;
    }
  } catch {
    /* keep the rules draft */
  }
  const row = await q1<{ id: number }>(
    "INSERT INTO kb_articles (title, category, body, keywords) VALUES ($1, $2, $3, $4) RETURNING id",
    [draft.title, t.category, draft.body, draft.keywords],
  );
  await logEvent(id, user.id, `Published help article "${draft.title}"`);
  return Response.json({ id: row!.id, ...draft, source });
}
