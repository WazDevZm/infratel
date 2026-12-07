// GET /api/users — staff directory (never includes password hashes)
import { connection } from "next/server";
import { q, requireUser, USER_COLUMNS } from "@/lib/db";

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  return Response.json(await q(`SELECT ${USER_COLUMNS} FROM users ORDER BY id`));
}
