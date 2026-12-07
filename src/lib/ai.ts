// Nzeru — Thandiza's AI agent ("nzeru" means wisdom/intelligence in Nyanja).
//
// Nzeru asks AI providers in this order and uses the first good answer:
//   1. Google Gemini (GEMINI_API_KEY) — fast, ~1–3 s
//   2. OpenRouter free models (OPENROUTER_API_KEY) — backup
//   3. A simple keyword-based "offline brain" — so the app never breaks
// Both providers speak the same OpenAI-style "chat completions" format.

import { CATEGORIES, PRIORITY_META, type Priority } from "./constants";

type Msg = { role: "system" | "user" | "assistant"; content: string };
export type AiResult = { text: string; model: string };

type Provider = {
  name: string;
  url: string;
  key: () => string | undefined;
  models: () => Promise<string[]>;
  extraBody: (maxTokens: number) => Record<string, unknown>;
  headers?: Record<string, string>;
};

const OPENROUTER_FREE_MODELS = [
  process.env.OPENROUTER_MODEL,
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "google/gemma-4-31b-it:free",
].filter(Boolean) as string[];

const PROVIDERS: Provider[] = [
  {
    name: "gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    key: () => process.env.GEMINI_API_KEY,
    models: async () => [process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash"].filter(Boolean) as string[],
    // Keep Gemini's "thinking" short so answers come back fast.
    extraBody: (maxTokens) => ({ max_tokens: maxTokens + 1500, reasoning_effort: "low" }),
  },
  {
    name: "openrouter",
    url: "https://openrouter.ai/api/v1/chat/completions",
    key: () => process.env.OPENROUTER_API_KEY,
    models: async () => [...OPENROUTER_FREE_MODELS, ...(await discoverFreeModels())],
    // Many free models "think" before answering. Keep thinking short and
    // hidden, and leave room in the token budget for the real answer.
    extraBody: (maxTokens) => ({ max_tokens: maxTokens + 3000, reasoning: { effort: "low", exclude: true } }),
    headers: { "HTTP-Referer": "https://thandiza.vercel.app", "X-Title": "Thandiza Service Desk" },
  },
];

export function hasAiKey() {
  return PROVIDERS.some((p) => p.key());
}

// Ask OpenRouter for the current list of free models (used if our list fails).
async function discoverFreeModels(): Promise<string[]> {
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(8000) });
    const json = (await res.json()) as { data: { id: string }[] };
    return json.data.map((m) => m.id).filter((id) => id.endsWith(":free") && !id.includes("toolcall")).slice(0, 3);
  } catch {
    return [];
  }
}

async function callModel(p: Provider, model: string, messages: Msg[], maxTokens: number, timeoutMs: number): Promise<AiResult> {
  const res = await fetch(p.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${p.key()}`, "Content-Type": "application/json", ...p.headers },
    body: JSON.stringify({ model, messages, temperature: 0.2, ...p.extraBody(maxTokens) }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${p.name}/${model}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const text: string | undefined = json.choices?.[0]?.message?.content;
  if (!text?.trim()) throw new Error(`${p.name}/${model}: empty response`);
  return { text: text.trim(), model: json.model ?? model };
}

// When a provider says we're out of quota (HTTP 429) or the key is wrong
// (401/403), skip it for a while instead of wasting time on every request.
const blockedUntil: Record<string, number> = {};
const isBlocked = (p: Provider) => Date.now() < (blockedUntil[p.name] ?? 0);
export const aiQuotaBlocked = () => PROVIDERS.every((p) => !p.key() || isBlocked(p));

// Send a conversation to the providers in order, one model at a time, and
// return the first usable answer (`accept`).
export async function chat(
  messages: Msg[],
  maxTokens = 700,
  budgetMs = 30_000,
  accept: (text: string) => boolean = () => true,
): Promise<AiResult> {
  if (!hasAiKey()) throw new Error("No AI key set (GEMINI_API_KEY or OPENROUTER_API_KEY)");
  const deadline = Date.now() + budgetMs;
  const errors: string[] = [];
  for (const p of PROVIDERS) {
    if (!p.key() || isBlocked(p)) continue;
    const tried = new Set<string>();
    for (const model of await p.models()) {
      if (tried.has(model)) continue;
      tried.add(model);
      const left = deadline - Date.now();
      if (left < 3000) throw new Error(`Out of time. ${errors.join(" | ")}`);
      try {
        const r = await callModel(p, model, messages, maxTokens, Math.min(left, Math.max(15_000, budgetMs / 2)));
        if (!accept(r.text)) throw new Error(`${p.name}/${model}: unusable answer`);
        return r;
      } catch (e) {
        const msg = String((e as Error).message);
        errors.push(msg);
        if (/HTTP (401|403)/.test(msg)) { blockedUntil[p.name] = Date.now() + 60 * 60_000; break; }
        if (msg.includes("free-models-per-day")) { blockedUntil[p.name] = Date.now() + 15 * 60_000; break; }
        if (p.name === "gemini" && msg.includes("HTTP 429")) { blockedUntil[p.name] = Date.now() + 60_000; break; }
      }
    }
  }
  throw new Error(errors.join(" | ") || "All AI providers are paused — offline mode");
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
