// GET /api/stats — numbers for the dashboard
import { connection } from "next/server";
import { computeStats } from "@/lib/stats";
import { requireUser } from "@/lib/db";

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req, ["agent", "manager"]);
  if (user instanceof Response) return user;
  return Response.json(await computeStats());
}
