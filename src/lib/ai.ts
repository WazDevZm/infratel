// Nzeru — Thandiza's AI agent ("nzeru" means wisdom/intelligence in Nyanja).
//
// All AI calls go through OpenRouter (https://openrouter.ai), using its FREE
// models. If no key is set, or every free model is busy, Nzeru falls back to
// a simple keyword-based brain so the app never breaks during a demo.

import { CATEGORIES, PRIORITY_META, type Priority } from "./constants";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

// Tried two at a time, in order. "openrouter/free" lets OpenRouter pick any free model that is up.
const FREE_MODELS = [
  process.env.OPENROUTER_MODEL,
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "nvidia/nemotron-3.5-super-vl:free",
].filter(Boolean) as string[];

type Msg = { role: "system" | "user" | "assistant"; content: string };
export type AiResult = { text: string; model: string };

export function hasAiKey() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

// Ask OpenRouter for the current list of free models (used if our list fails).
async function discoverFreeModels(): Promise<string[]> {
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(8000) });
    const json = (await res.json()) as { data: { id: string }[] };
    return json.data.map((m) => m.id).filter((id) => id.endsWith(":free") && !id.includes("toolcall")).slice(0, 4);
  } catch {
    return [];
  }
}

async function callModel(model: string, messages: Msg[], maxTokens: number, timeoutMs: number): Promise<AiResult> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "Thandiza Service Desk",
    },
    // Many free models "think" before answering. Keep thinking short and
    // hidden, and leave room in the token budget for the real answer.
    body: JSON.stringify({
      model, messages, temperature: 0.2,
      max_tokens: maxTokens + 3000,
      reasoning: { effort: "low", exclude: true },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${model}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const text: string | undefined = json.choices?.[0]?.message?.content;
  if (!text?.trim()) throw new Error(`${model}: empty response`);
  return { text: text.trim(), model: json.model ?? model };
}

// When OpenRouter says the account's daily free quota is used up, every
// model will refuse — so stop calling for a while and use offline mode.
let quotaBlockedUntil = 0;
export const aiQuotaBlocked = () => Date.now() < quotaBlockedUntil;

// Send a conversation to free models, one at a time, and return the first
// usable answer (`accept`). Each request counts against the daily free
// quota, so we never fire several in parallel.
export async function chat(
  messages: Msg[],
  maxTokens = 700,
  budgetMs = 30_000,
  accept: (text: string) => boolean = () => true,
): Promise<AiResult> {
  if (!hasAiKey()) throw new Error("OPENROUTER_API_KEY is not set");
  if (aiQuotaBlocked()) throw new Error("OpenRouter daily free quota used up — offline mode");
  const deadline = Date.now() + budgetMs;
  const errors: string[] = [];
  const tried = new Set<string>();
  for (const list of [FREE_MODELS, null]) {
    const models = (list ?? (await discoverFreeModels())).filter((m) => !tried.has(m));
    for (const model of models) {
      const left = deadline - Date.now();
      if (left < 3000) throw new Error(`Out of time. ${errors.join(" | ")}`);
      tried.add(model);
      try {
        const r = await callModel(model, messages, maxTokens, Math.min(left, Math.max(15_000, budgetMs / 2)));
        if (!accept(r.text)) throw new Error(`${model}: unusable answer`);
        return r;
      } catch (e) {
        const msg = String((e as Error).message);
        errors.push(msg);
        // 401 = bad key: no point trying other models.
        if (msg.includes("HTTP 401")) throw new Error(errors.join(" | "));
        if (msg.includes("free-models-per-day")) {
          quotaBlockedUntil = Date.now() + 15 * 60_000;
          throw new Error("OpenRouter daily free quota used up — offline mode for 15 min");
        }
      }
    }
  }
  throw new Error(errors.join(" | "));
}

// Shorthand for "answer must contain a JSON object".
export const hasJson = (text: string) => extractJson(text) !== null;

// Models sometimes wrap JSON in ```json fences or add chatter — dig it out.
export function extractJson<T>(text: string): T | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as T;
  } catch {
    return null;
  }
}

/* ───────────────────────── Triage ───────────────────────── */

export type Triage = {
  type: "incident" | "request";
  category: string;
  priority: Priority;
  summary: string;
  reasoning: string;
  steps: string[];
  confidence: number;
  source: string; // model name, or "rules"
};

const KEYWORDS: Record<string, string[]> = {
  "Network & VPN": ["vpn", "wifi", "wi-fi", "network", "internet", "forticlient", "connect", "lan", "slow internet"],
  "Email & Collaboration": ["outlook", "email", "mail", "teams", "zoom", "calendar", "distribution list"],
  "Access & Accounts": ["password", "locked", "login", "log in", "mfa", "access", "account", "permission", "authenticator"],
  Hardware: ["laptop", "printer", "monitor", "keyboard", "mouse", "screen", "battery", "power on", "desktop"],
  Software: ["install", "excel", "erp", "sage", "crash", "software", "licence", "license", "power bi", "update"],
  "Servers & Data Centre": ["server", "data centre", "datacenter", "rack", "database", "502", "outage", "down", "billing"],
  "HR & Payroll": ["payslip", "salary", "leave", "hr", "payroll", "contract", "onboarding", "overtime"],
  "Finance & Procurement": ["invoice", "purchase", "po ", "expense", "claim", "reimburse", "budget", "procurement"],
  Facilities: ["aircon", "air conditioning", "ac ", "door", "access card", "office", "chair", "light", "cleaning"],
  "Customer Service": ["customer", "client", "portal", "complaint", "tour", "demo"],
};

export function ruleTriage(title: string, description: string): Triage {
  const text = ` ${title} ${description} `.toLowerCase();
  let category = "Software";
  let best = 0;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    const score = words.filter((w) => text.includes(w)).length;
    if (score > best) [best, category] = [score, cat];
  }
  const isRequest = /\b(request|need|please|install|new|access to|grant|book|create|order|purchase)\b/.test(text)
    && !/\b(broken|error|fail|down|crash|not working|can't|cannot|won't)\b/.test(text);
  let priority: Priority = isRequest ? "P4" : "P3";
  if (/\b(down|outage|all users|everyone|customers?|production|billing|alarm|fire|security|breach)\b/.test(text)) priority = "P1";
  else if (/\b(urgent|asap|locked|can't work|cannot work|month-end|won't|deadline|slow)\b/.test(text)) priority = "P2";
  return {
    type: isRequest ? "request" : "incident",
    category,
    priority,
    summary: `${isRequest ? "Service request" : "Incident"} about ${category.toLowerCase()}.`,
    reasoning: best ? `Matched ${best} ${category} keyword(s).` : "No strong keywords — defaulted.",
    steps: [],
    confidence: best ? Math.min(0.55 + best * 0.1, 0.8) : 0.35,
    source: "rules",
  };
}

export async function aiTriage(title: string, description: string): Promise<Triage> {
  const fallback = ruleTriage(title, description);
  if (!hasAiKey()) return fallback;
  const categories = CATEGORIES.map((c) => c.name).join(", ");
  const priorities = Object.entries(PRIORITY_META)
    .map(([p, m]) => `${p}=${m.label} (fix within ${m.slaHours}h)`)
    .join("; ");
  try {
    const { text, model } = await chat([
      {
        role: "system",
        content:
          "You are Nzeru, the triage agent of an enterprise IT service desk at a Zambian telecom infrastructure company. " +
          "Classify the user's ticket. Reply with ONLY a JSON object, no prose.",
      },
      {
        role: "user",
        content: `Ticket title: ${title}\nTicket description: ${description || "(none)"}\n\n` +
          `Allowed categories: ${categories}\nPriorities: ${priorities}\n` +
          `P1 only for outages affecting many users, customers, revenue or safety.\n\n` +
          `Return JSON: {"type":"incident"|"request","category":"<one allowed category>","priority":"P1"|"P2"|"P3"|"P4",` +
          `"summary":"<one sentence, max 20 words>","reasoning":"<why this priority, max 25 words>",` +
          `"steps":["<up to 3 short self-help steps the user can try right now>"],"confidence":<0..1>}`,
      },
    ], 500, 20_000, hasJson);
    const j = extractJson<Partial<Triage>>(text);
    if (!j) return fallback;
    return {
      type: j.type === "request" ? "request" : "incident",
      category: CATEGORIES.some((c) => c.name === j.category) ? j.category! : fallback.category,
      priority: (["P1", "P2", "P3", "P4"] as const).includes(j.priority as Priority) ? (j.priority as Priority) : fallback.priority,
      summary: j.summary ?? fallback.summary,
      reasoning: j.reasoning ?? "",
      steps: Array.isArray(j.steps) ? j.steps.slice(0, 3).map(String) : [],
      confidence: typeof j.confidence === "number" ? Math.max(0, Math.min(1, j.confidence)) : 0.8,
      source: model,
    };
  } catch (e) {
    console.warn("[nzeru] triage fell back to rules:", (e as Error).message);
    return fallback;
  }
}
