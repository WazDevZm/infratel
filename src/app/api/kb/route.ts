// GET /api/kb — knowledge-base articles (self-help)
import { connection } from "next/server";
import { q, requireUser } from "@/lib/db";
import { searchKb } from "@/lib/queries";

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const term = new URL(req.url).searchParams.get("q");
  if (term) return Response.json(await searchKb(term, 10));
  return Response.json(await q("SELECT * FROM kb_articles ORDER BY views DESC"));
}
