// POST /api/auth/logout — remove the session cookie.
import { clearedCookie } from "@/lib/auth";

export async function POST() {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": clearedCookie } });
}
