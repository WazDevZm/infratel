// GET /api/notifications — recent activity on tickets that matter to me:
//   employee → tickets I raised · agent → tickets assigned to me
//   manager  → P1 incidents and changes waiting for approval
import { connection } from "next/server";
import { q, requireUser } from "@/lib/db";

export async function GET(req: Request) {
  await connection();
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const scope =
    user.role === "employee" ? "t.requester_id = $1"
    : user.role === "agent" ? "t.assignee_id = $1"
    : "(t.priority = 'P1' OR (t.type = 'change' AND t.status IN ('submitted','in_review')) OR t.assignee_id = $1)";
  const rows = await q(
    `SELECT e.id, e.action, e.created_at, t.id AS ticket_id, t.ref, t.title, u.name AS user_name
     FROM events e JOIN tickets t ON t.id = e.ticket_id LEFT JOIN users u ON u.id = e.user_id
     WHERE ${scope} AND (e.user_id IS NULL OR e.user_id <> $1) AND e.created_at > $2
     ORDER BY e.created_at DESC LIMIT 15`,
    [user.id, Date.now() - 14 * 24 * 3600_000],
  );
  return Response.json(rows);
}
