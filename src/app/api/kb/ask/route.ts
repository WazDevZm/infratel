// POST /api/kb/ask — "Ask Nzeru": a self-help chat that answers from the
// knowledge base, so many issues get solved without a ticket.
import { q, requireUser } from "@/lib/db";
import { chat, hasAiKey } from "@/lib/ai";
import { searchKb, type KbArticle } from "@/lib/queries";

type Msg = { role: "user" | "assistant"; content: string };

// Offline answer: the best-matching guide, word for word.
function rulesReply(matches: KbArticle[]) {
  const a = matches[0];
  return {
    reply: a
      ? `Here's what usually fixes that: **${a.title}**\n\n${a.body}\n\nStill stuck? Raise a ticket and the team will help.`
      : "I couldn't find a guide for that. Please raise a ticket and an agent will help you.",
    articles: matches.map(({ id, title }) => ({ id, title })),
    source: "rules",
  };
}

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const { messages } = (await req.json()) as { messages: Msg[] };
  const userText = messages.filter((m) => m.role === "user").slice(-2).map((m) => m.content).join(" ");
  const matches = await searchKb(userText, 3);
  if (!hasAiKey()) return Response.json(rulesReply(matches));

  const all = await q<KbArticle>("SELECT * FROM kb_articles");
  try {
    const { text, model } = await chat([
      {
        role: "system",
        content:
          "You are Nzeru, the friendly self-service assistant of the Thandiza service desk. Answer using ONLY the knowledge base below. " +
          "Be brief (max 120 words), use numbered steps when helpful. If the KB doesn't cover it, or the issue sounds urgent or affects many people, " +
          "tell the user to raise a ticket with the 'Raise a ticket' button.\n\nKNOWLEDGE BASE:\n" +
          all.map((a) => `## ${a.title} [${a.category}]\n${a.body}`).join("\n\n"),
      },
      ...messages.slice(-8),
    ], 500, 30_000);
    return Response.json({ reply: text, articles: matches.map(({ id, title }) => ({ id, title })), source: model });
  } catch (e) {
    console.warn("[nzeru] chat fell back to rules:", (e as Error).message);
    return Response.json(rulesReply(matches));
  }
}
