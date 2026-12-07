// GET /api/ai/status — is Nzeru's AI (OpenRouter) reachable?
// The answer is remembered for 10 minutes so the check itself doesn't use
// up the daily free-model quota.
import { connection } from "next/server";
import { aiQuotaBlocked, chat, hasAiKey } from "@/lib/ai";
import { requireUser } from "@/lib/db";

type Status = { ok: boolean; mode: "ai" | "rules"; model?: string; error?: string; checkedAt: number };
let last: Status | null = null;

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  if (!hasAiKey()) return Response.json({ ok: false, mode: "rules", error: "OPENROUTER_API_KEY not set", checkedAt: Date.now() });
  if (aiQuotaBlocked()) return Response.json({ ok: false, mode: "rules", error: "Daily free AI quota used up", checkedAt: Date.now() });
  if (last && Date.now() - last.checkedAt < 10 * 60_000) return Response.json(last);
  try {
    const { model } = await chat([{ role: "user", content: "Reply with exactly: Nzeru online" }], 20, 30_000);
    last = { ok: true, mode: "ai", model, checkedAt: Date.now() };
  } catch (e) {
    last = { ok: false, mode: "rules", error: (e as Error).message, checkedAt: Date.now() };
  }
  return Response.json(last);
}
