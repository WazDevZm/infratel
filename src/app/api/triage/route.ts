// POST /api/triage — Nzeru reads what the user is typing and suggests
// type, category, priority, plus matching self-help articles.
import { aiTriage } from "@/lib/ai";
import { findSimilarOpen, searchKb } from "@/lib/queries";
import { q, requireUser } from "@/lib/db";

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const { title = "", description = "" } = await req.json();
  if (title.trim().length < 4) return Response.json({ error: "Title too short" }, { status: 400 });
  const triage = await aiTriage(title, description);
  const [articles, similar] = await Promise.all([searchKb(`${title} ${description}`), findSimilarOpen(`${title} ${description}`)]);
  return Response.json({ triage, articles, similar });
}

// PUT /api/triage — user said "this article solved it" (a deflected ticket).
export async function PUT(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const { articleId } = await req.json();
  await q("UPDATE kb_articles SET deflections = deflections + 1, views = views + 1 WHERE id = $1", [articleId]);
  return Response.json({ ok: true });
}
