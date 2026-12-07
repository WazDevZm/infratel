// GET /api/auth/me — who am I? (used to restore the session on page load)
import { connection } from "next/server";
import { currentUser } from "@/lib/db";

export async function GET(req: Request) {
  await connection();
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  return Response.json(user);
}
