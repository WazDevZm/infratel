// The database layer. Data lives in a Neon Postgres database that was
// created through Vercel (`vercel integration add neon`). The connection
// string arrives as the DATABASE_URL environment variable — locally from
// .env.local (`vercel env pull`), and automatically on Vercel.
import { neon } from "@neondatabase/serverless";
import { TYPE_META, PRIORITY_META, type Priority, type TicketType } from "./constants";
import { seed } from "./seed";
import { DEMO_PASSWORD, hashPassword, readSessionToken, tokenFromRequest } from "./auth";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing — run `vercel env pull .env.local`");
}

// One HTTP-based connection to Neon. Each query is a single HTTPS request,
// which suits serverless functions on Vercel.
export const sql = neon(process.env.DATABASE_URL);

// Run a query with $1, $2… placeholders and get the rows back.
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  return (await withRetry(() => sql.query(text, params))) as T[];
}

// A shaky connection (e.g. café or venue Wi-Fi) can drop one request to the
// database. Retry connection failures twice before giving up. Errors from
// the query itself (bad SQL, constraint) are not retried.
async function withRetry<T>(run: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await run();
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      const network = /fetch failed|Error connecting|ECONNRESET|ETIMEDOUT|UND_ERR/i.test(msg);
      if (!network || i >= attempts) throw e;
      await new Promise((r) => setTimeout(r, 400 * i));
    }
  }
}

export async function q1<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(text, params))[0];
}

// Timestamps are stored as milliseconds since 1970 (DOUBLE PRECISION so
// they come back as plain JavaScript numbers).
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL,             -- employee | agent | manager
    department TEXT NOT NULL,
    title TEXT NOT NULL
  )`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (lower(email))`,
  `CREATE TABLE IF NOT EXISTS tickets (
    id SERIAL PRIMARY KEY,
    ref TEXT,                       -- e.g. INC-1042
    type TEXT NOT NULL,             -- incident | request | change | problem
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    department TEXT NOT NULL,
    priority TEXT NOT NULL,         -- P1..P4
    status TEXT NOT NULL,
    requester_id INTEGER REFERENCES users(id),
    assignee_id INTEGER REFERENCES users(id),
    problem_id INTEGER REFERENCES tickets(id),
    channel TEXT NOT NULL DEFAULT 'web',
    created_at DOUBLE PRECISION NOT NULL,
    updated_at DOUBLE PRECISION NOT NULL,
    due_at DOUBLE PRECISION,        -- SLA deadline
    resolved_at DOUBLE PRECISION,
    ai_summary TEXT,
    ai_source TEXT,                 -- which AI model triaged it
    root_cause TEXT,                -- problems
    workaround TEXT,                -- problems
    change_type TEXT,               -- changes
    risk TEXT,                      -- changes
    impl_plan TEXT,                 -- changes
    backout_plan TEXT,              -- changes
    scheduled_at DOUBLE PRECISION,  -- changes
    approver_id INTEGER REFERENCES users(id),
    csat INTEGER                    -- 1..5 rating after resolution
  )`,
  `CREATE TABLE IF NOT EXISTS comments (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id),
    user_id INTEGER REFERENCES users(id),   -- NULL = Nzeru (AI)
    body TEXT NOT NULL,
    internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DOUBLE PRECISION NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS events (       -- audit log: who did what, when
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id),
    user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL,
    created_at DOUBLE PRECISION NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kb_articles (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    body TEXT NOT NULL,
    keywords TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    deflections INTEGER NOT NULL DEFAULT 0  -- times it solved an issue without a ticket
  )`,
];

// Create the tables and demo data the first time the app talks to an
// empty database. Runs once per server instance.
let readyPromise: Promise<void> | null = null;
function ready() {
  readyPromise ??= (async () => {
    for (const stmt of SCHEMA) await sql.query(stmt);
    const [{ n }] = (await sql.query("SELECT COUNT(*)::int AS n FROM users")) as { n: number }[];
    if (n === 0) await seed(sql);
    // Give any account without a password the demo password.
    const missing = (await sql.query("SELECT id FROM users WHERE password_hash IS NULL")) as { id: number }[];
    for (const u of missing) await sql.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hashPassword(DEMO_PASSWORD), u.id]);
  })().catch((e) => {
    readyPromise = null;
    throw e;
  });
  return readyPromise;
}

export function slaDueAt(createdAt: number, priority: Priority) {
  return createdAt + PRIORITY_META[priority].slaHours * 3600_000;
}

export function refFor(type: TicketType, id: number) {
  return `${TYPE_META[type].prefix}-${1000 + id}`;
}

export async function logEvent(ticketId: number, userId: number | null, action: string, at = Date.now()) {
  await q("INSERT INTO events (ticket_id, user_id, action, created_at) VALUES ($1, $2, $3, $4)", [ticketId, userId, action, at]);
}

// Who is calling the API? Read the signed session cookie set at login.
export type User = { id: number; name: string; email: string; role: string; department: string; title: string };

export const USER_COLUMNS = "id, name, email, role, department, title";

export async function currentUser(req: Request): Promise<User | null> {
  const id = readSessionToken(tokenFromRequest(req));
  if (!id) return null;
  return (await q1<User>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id])) ?? null;
}

// Guard helper: returns the user, or a ready-made error response.
export async function requireUser(req: Request, roles?: string[]): Promise<User | Response> {
  const user = await currentUser(req);
  if (!user) return Response.json({ error: "Please sign in" }, { status: 401 });
  if (roles && !roles.includes(user.role)) return Response.json({ error: "You don't have access to this" }, { status: 403 });
  return user;
}
