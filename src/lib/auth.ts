// Login & sessions.
//
// • Passwords are never stored — only a salted scrypt hash.
// • After login the browser gets an httpOnly cookie "th_session" holding
//   "<userId>.<expiry>.<signature>". The signature is an HMAC made with
//   AUTH_SECRET, so nobody can forge a session by editing the cookie.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "th_session";
const SESSION_DAYS = 7;

// The password every seeded demo account starts with (see docs/AUTH.md).
export const DEMO_PASSWORD = "Thandiza@2026";

function secret() {
  // Fall back to a value derived from the database URL so local setups
  // work without extra config. Production sets AUTH_SECRET explicitly.
  return process.env.AUTH_SECRET ?? createHmac("sha256", "thandiza").update(process.env.DATABASE_URL ?? "dev").digest("hex");
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null) {
  if (!stored) return false;
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(password, salt, 32);
  return timingSafeEqual(test, Buffer.from(hash, "hex"));
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createSessionToken(userId: number) {
  const payload = `${userId}.${Date.now() + SESSION_DAYS * 24 * 3600_000}`;
  return `${payload}.${sign(payload)}`;
}

// Returns the user id inside a valid, unexpired token — or null.
export function readSessionToken(token: string | undefined | null): number | null {
  if (!token) return null;
  const [id, exp, sig] = token.split(".");
  if (!id || !exp || !sig) return null;
  const expected = sign(`${id}.${exp}`);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  return Number(id);
}

export function sessionCookie(token: string) {
  const secure = process.env.VERCEL ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}

export const clearedCookie = `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

export function tokenFromRequest(req: Request) {
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return match?.[1] ?? null;
}
