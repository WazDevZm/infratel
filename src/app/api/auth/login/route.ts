// POST /api/auth/login — check email + password, then set the session cookie.
import { q1, USER_COLUMNS, type User } from "@/lib/db";
import { createSessionToken, sessionCookie, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return Response.json({ error: "Email and password are required" }, { status: 400 });
  const row = await q1<User & { password_hash: string | null }>(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE lower(email) = lower($1)`,
    [String(email).trim()],
  );
  if (!row || !verifyPassword(String(password), row.password_hash)) {
    return Response.json({ error: "Wrong email or password" }, { status: 401 });
  }
  const { password_hash: _hash, ...user } = row;
  void _hash;
  return Response.json(user, { headers: { "Set-Cookie": sessionCookie(createSessionToken(user.id)) } });
}
