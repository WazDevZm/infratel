// Reusable database reads shared by several API routes.
import { q, q1 } from "./db";

export type TicketRow = {
  id: number;
  ref: string;
  type: string;
  title: string;
  description: string;
  category: string;
  department: string;
  priority: string;
  status: string;
  requester_id: number | null;
  requester_name: string | null;
  assignee_id: number | null;
  assignee_name: string | null;
  approver_name: string | null;
  problem_id: number | null;
  problem_ref: string | null;
  channel: string;
  created_at: number;
  updated_at: number;
  due_at: number | null;
  resolved_at: number | null;
  ai_summary: string | null;
  ai_source: string | null;
  root_cause: string | null;
  workaround: string | null;
  change_type: string | null;
  risk: string | null;
  impl_plan: string | null;
  backout_plan: string | null;
  scheduled_at: number | null;
  csat: number | null;
  linked_count?: number;
};

const SELECT = `
  SELECT t.*, r.name AS requester_name, a.name AS assignee_name, ap.name AS approver_name,
         p.ref AS problem_ref,
         (SELECT COUNT(*)::int FROM tickets x WHERE x.problem_id = t.id) AS linked_count
  FROM tickets t
  LEFT JOIN users r ON r.id = t.requester_id
  LEFT JOIN users a ON a.id = t.assignee_id
  LEFT JOIN users ap ON ap.id = t.approver_id
  LEFT JOIN tickets p ON p.id = t.problem_id`;

export function getTicket(id: number) {
  return q1<TicketRow>(`${SELECT} WHERE t.id = $1`, [id]);
}

export function listTickets(filters: { type?: string; status?: string; requesterId?: number; assigneeId?: number; q?: string; problemId?: number }) {
  const where: string[] = [];
  const args: (string | number)[] = [];
  const p = (v: string | number) => (args.push(v), `$${args.length}`);
  if (filters.type) {
    const types = filters.type.split(",");
    where.push(`t.type IN (${types.map(p).join(",")})`);
  }
  if (filters.status === "open") where.push("t.status NOT IN ('resolved','closed','completed','rejected')");
  else if (filters.status === "done") where.push("t.status IN ('resolved','closed','completed','rejected')");
  else if (filters.status) where.push(`t.status = ${p(filters.status)}`);
  if (filters.requesterId) where.push(`t.requester_id = ${p(filters.requesterId)}`);
  if (filters.assigneeId) where.push(`t.assignee_id = ${p(filters.assigneeId)}`);
  if (filters.problemId) where.push(`t.problem_id = ${p(filters.problemId)}`);
  if (filters.q) {
    const like = p(`%${filters.q}%`);
    where.push(`(t.title ILIKE ${like} OR t.ref ILIKE ${like} OR t.description ILIKE ${like})`);
  }
  const sql = `${SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY t.created_at DESC LIMIT 300`;
  return q<TicketRow>(sql, args);
}

export type KbArticle = { id: number; title: string; category: string; body: string; keywords: string; views: number; deflections: number };

const STOP = new Set(["the", "and", "for", "with", "not", "but", "are", "was", "has", "have", "this", "that", "from", "since", "all", "can", "cannot", "when", "my", "our", "please", "need", "keeps", "after", "update", "updated", "error", "issue", "problem", "working", "broken", "help", "today", "morning", "again", "very"]);

// Very simple search: score each article by how many whole words overlap.
export async function searchKb(text: string, limit = 3): Promise<KbArticle[]> {
  const words = new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)));
  if (!words.size) return [];
  const all = await q<KbArticle>("SELECT * FROM kb_articles");
  return all
    .map((a) => {
      const hay = new Set(`${a.title} ${a.keywords}`.toLowerCase().split(/[^a-z0-9]+/));
      return { a, score: [...words].filter((w) => hay.has(w)).length };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map((x) => x.a);
}

// Duplicate detection: open incidents from the last 3 days that share at
// least two meaningful words with what the user is typing.
export async function findSimilarOpen(text: string, limit = 3) {
  const words = new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)));
  if (words.size < 2) return [];
  const open = await q<{ id: number; ref: string; title: string; status: string; category: string; created_at: number }>(
    `SELECT id, ref, title, status, category, created_at FROM tickets
     WHERE type = 'incident' AND status NOT IN ('resolved','closed') AND created_at > $1`,
    [Date.now() - 3 * 24 * 3600_000],
  );
  return open
    .map((t) => {
      const hay = new Set(t.title.toLowerCase().split(/[^a-z0-9]+/));
      return { t, score: [...words].filter((w) => hay.has(w)).length };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.t);
}
