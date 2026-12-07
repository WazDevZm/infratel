// POST /api/reset — wipe and re-seed the demo data (manager only).
import { currentUser, q, sql } from "@/lib/db";
import { seed } from "@/lib/seed";

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (user?.role !== "manager") return Response.json({ error: "Managers only" }, { status: 403 });
  await q("TRUNCATE events, comments, tickets, kb_articles, users RESTART IDENTITY CASCADE");
  await seed(sql);
  return Response.json({ ok: true });
}
