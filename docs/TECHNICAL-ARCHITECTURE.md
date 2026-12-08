# Thandiza: Technical Architecture

*AI-first IT Service Management platform · INFRATEL × UNZA iHub Hackathon 2026 · Challenge 4 (ITSM)*

| | |
|---|---|
| **Audience** | Engineers, technical judges, future maintainers |
| **Scope** | End to end: browser → Next.js on Vercel → Neon Postgres → AI providers, plus security, data, algorithms, testing and operations |
| **Source** | https://github.com/WazDevZm/infratel (`master`) |
| **Production** | https://thandiza.vercel.app · local demo: http://localhost:3000 |
| **Companion docs** | `REQUIREMENTS.md` (what it must do), `ARCHITECTURE.md` (plain-language guide), `AUTH.md` (credentials) |

---

## 1. System overview

Thandiza is a single **Next.js 16 (App Router)** application. One codebase provides the marketing site, the authenticated service-desk UI, and a JSON API implemented as **Route Handlers**. State lives in **Neon serverless Postgres**. AI features ("Nzeru") call **Google Gemini** first and **OpenRouter free models** second through the same OpenAI-compatible chat-completions protocol, with a deterministic **rules engine** as the final fallback.

### 1.1 System context

```
                ┌──────────────────────────────────────────────────────────┐
                │                 Clients (any modern browser)             │
                │  Desktop web · Mobile web · Installed PWA (standalone)   │
                └───────────────┬──────────────────────────────────────────┘
                                │ HTTPS  (static assets, RSC payloads, JSON API)
                                │ Cookie: th_session=<id>.<exp>.<hmac>
                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ Vercel (production) · `next start` on localhost (demo)                       │
│                                                                              │
│  ┌───────────────────────────┐      ┌──────────────────────────────────────┐ │
│  │ Static shells (prerender) │      │ Route Handlers  /api/**  (Node.js)    │ │
│  │ /, /login, /status, /app/*│      │ auth · tickets · triage · assist ·    │ │
│  │ client components fetch   │◀────▶│ kb · stats · insights · notifications │ │
│  │ data from /api            │ JSON │ reports · service-status · reset      │ │
│  └───────────────────────────┘      └────────┬─────────────────┬────────────┘ │
│                                              │                 │              │
│              src/lib/db.ts (q/q1, retry)     │   src/lib/ai.ts │ (chat chain) │
└──────────────────────────────────────────────┼─────────────────┼──────────────┘
                                               │ HTTPS (SQL over │ HTTPS
                                               │ HTTP, pooled)   │
                                               ▼                 ▼
                         ┌──────────────────────────┐  ┌────────────────────────────┐
                         │ Neon Postgres            │  │ 1. Gemini API (OpenAI-compat)│
                         │ (provisioned via Vercel  │  │ 2. OpenRouter free models    │
                         │  Marketplace integration)│  │ 3. Local rules (no network)  │
                         └──────────────────────────┘  └────────────────────────────┘
```

### 1.2 Design principles

| Principle | How it shows up |
|---|---|
| **One deployable** | UI + API in one Next.js project; no separate backend service to run |
| **Stateless compute** | Every request authenticates from its cookie; no server session store; any instance can serve any request |
| **AI is an enhancement, never a dependency** | Every AI feature has a rules-based fallback; the desk works with zero AI keys |
| **Validate model output** | JSON is extracted and checked against enums before it touches the database |
| **Server-side authority** | Roles and data scoping are enforced in route handlers, never only in the UI |
| **Readable by beginners** | Plain TypeScript, comments explain *why*, no ORM or state library |

---

## 2. Technology stack

| Layer | Technology | Version | Notes |
|---|---|---|---|
| Runtime | Node.js | 24.13 (local), Vercel Node runtime | Built-in `fetch`, `crypto.scrypt`, `AbortSignal.timeout` |
| Framework | Next.js (App Router, Turbopack) | 16.5.0 | `cacheComponents: true`, `partialPrefetching: true` |
| UI | React | 19.3.1 | Client components, `useSyncExternalStore`, Suspense |
| Language | TypeScript | 5.x | `strict`; generated route types (`RouteContext`, `LayoutProps`) |
| Styling | Tailwind CSS | 4.3.3 | `@theme inline` tokens mapped to CSS variables for light/dark |
| Charts | Recharts | 3.11 | Area + bar charts, theme-aware palette |
| Icons | lucide-react | 1.88 | |
| Database driver | `@neondatabase/serverless` | 1.2.2 | `neon()` HTTP query function + `transaction()` |
| Database | Neon Postgres | managed | Created with `vercel integration add neon` |
| AI (primary) | Google Gemini API | `gemini-3.5-flash-lite`, `gemini-3.5-flash` | OpenAI-compatible endpoint |
| AI (backup) | OpenRouter | free models (`:free`) | Nemotron, Gemma, `openrouter/free` router |
| Hosting | Vercel | CLI 68.x | Production at `thandiza.vercel.app` |
| Lint / types | ESLint 10 + `eslint-config-next`, `tsc --noEmit` | | Both clean |

Total application code: **≈ 4,900 lines** across 52 source files.

---

## 3. Codebase structure

```
src/
├─ app/
│  ├─ layout.tsx                 Root HTML, fonts, theme no-flash script, brand SVG defs, PWA manifest
│  ├─ globals.css                Tailwind v4 + design tokens (dark default, [data-theme=light] overrides)
│  ├─ page.tsx                   Landing page (static)
│  ├─ login/page.tsx             Email/password sign-in + demo accounts
│  ├─ status/page.tsx            Public service-status page (polls every 30 s)
│  ├─ app/                       Authenticated service desk
│  │  ├─ layout.tsx              Server layout: <Suspense> around the client AppShell
│  │  ├─ page.tsx                Role-aware dashboard (employee home | ops tabs)
│  │  ├─ tickets/page.tsx        Queue: type/status tabs, "assigned to me", debounced search
│  │  ├─ tickets/new/page.tsx    Raise ticket: live triage, duplicates, KB, voice
│  │  ├─ tickets/[id]/page.tsx   Workflow, conversation, co-pilot, RCA, audit trail
│  │  ├─ changes/page.tsx        Change Kanban + RFC form
│  │  ├─ problems/page.tsx       Pattern alerts + problem records
│  │  ├─ help/page.tsx           "Ask Nzeru" chat + knowledge base
│  │  └─ reports/page.tsx        SLA report, CSV export, print
│  └─ api/                       Route Handlers (see §6)
├─ components/                   AppShell, FloatingNav, CommandPalette, NotificationBell,
│                                ThemeToggle, VoiceButton, TicketList, Charts, ui primitives, Logo
└─ lib/
   ├─ db.ts         Neon client, schema bootstrap, q/q1 with retry, logEvent, currentUser/requireUser
   ├─ auth.ts       scrypt hashing, HMAC session tokens, cookie helpers
   ├─ ai.ts         Provider chain, circuit breakers, JSON extraction, triage + rules fallback
   ├─ queries.ts    Ticket SELECT with joins, list filters, KB search, duplicate detection
   ├─ stats.ts      SLA / KPI / trend / pattern computation
   ├─ seed.ts       Deterministic demo data, bulk insert in one transaction
   ├─ constants.ts  Types, priorities + SLA hours, categories → departments, workflows, demo users
   └─ client.ts     Browser helpers: session cache, api(), useApi (reload/mutate), useNow, formatting
docs/               Requirements, architecture guides, auth, pitch deck (MD + PDF)
public/             manifest.webmanifest, icon.svg, brand/ihub-logo.png
```

---

## 4. Deployment topology and environments

### 4.1 Environments

| Environment | URL | Process | Database | Secrets source |
|---|---|---|---|---|
| Local demo | http://localhost:3000 | `npm run build && npm run start` | Neon (same project) | `.env.local` (git-ignored, from `vercel env pull`) |
| Local dev | http://localhost:3000 | `npm run dev` (Turbopack HMR) | Neon (same project) | `.env.local` |
| Production | https://thandiza.vercel.app | Vercel serverless functions + CDN | Neon `thandiza-db` | Vercel encrypted env vars |

> Local and production share one Neon database (one integration, all environments). This keeps the demo identical everywhere; "Reset demo" therefore resets both. Separate Neon branches per environment are a one-command change (§15).

### 4.2 Provisioning (as executed)

```bash
vercel link --yes --project thandiza                 # create/link the Vercel project
vercel integration add neon --name thandiza-db       # create Neon Postgres, inject DATABASE_URL etc.
vercel env add GEMINI_API_KEY      production|preview|development
vercel env add OPENROUTER_API_KEY  production|preview|development
vercel env add AUTH_SECRET         production|preview|development   # openssl rand -hex 32
vercel env pull .env.local                            # local copy (git-ignored)
vercel deploy --prod                                  # build + publish
```

### 4.3 Configuration

| Variable | Required | Used by | Purpose |
|---|---|---|---|
| `DATABASE_URL` | Yes | `lib/db.ts` | Neon connection string (pooled). The module throws at import if missing |
| `AUTH_SECRET` | Recommended | `lib/auth.ts` | HMAC key for session tokens. Fallback: HMAC of `DATABASE_URL` (dev convenience) |
| `GEMINI_API_KEY` | Optional | `lib/ai.ts` | Primary AI provider |
| `GEMINI_MODEL` | Optional | `lib/ai.ts` | Model tried first on Gemini |
| `OPENROUTER_API_KEY` | Optional | `lib/ai.ts` | Backup AI provider |
| `OPENROUTER_MODEL` | Optional | `lib/ai.ts` | Model tried first on OpenRouter |
| `VERCEL` | Set by Vercel | `lib/auth.ts` | Adds `Secure` to the session cookie |

With no AI keys, every AI feature runs in rules mode.

---

## 5. Frontend architecture

### 5.1 Rendering model

`next.config.ts` enables **Cache Components** (`cacheComponents: true`) and **Partial Prefetching**. Under this model, pages prerender to a static shell, and anything that reads runtime data must sit inside `<Suspense>` or opt into request time.

| Route | Build output | Why |
|---|---|---|
| `/`, `/login`, `/status`, `/app`, `/app/tickets`, `/app/changes`, … | **○ Static** | Client components; data is fetched in the browser from `/api` |
| `/app/tickets/[id]` | **◐ Partial prerender** | Static shell + dynamic param |
| `/api/**` | **ƒ Dynamic** | Every GET handler calls `await connection()` so it never prerenders |

`/app/layout.tsx` is a **server** layout that wraps the client `AppShell` in `<Suspense>`, because `usePathname()` is request-time data under Cache Components. (Without it, the build fails with *"usePathname() in a Client Component outside of Suspense"*.)

The result: the HTML shell is served instantly from the CDN, and data streams in via small JSON requests. No user data is ever baked into cached HTML.

### 5.2 Client state

| Concern | Mechanism (`lib/client.ts`, components) |
|---|---|
| Who am I (UI hint) | `localStorage["thandiza_user"]` read through `useSyncExternalStore`; returns `undefined` on the server, `null` when signed out. **Authority is always the cookie**: any `401` clears this cache and `AppShell` redirects to `/login` |
| Data fetching | `useApi<T>(path)`: keyed by `path#tick`; keeps previous data while refreshing (`loading = key ≠ lastKey`); `reload()` bumps the tick; `mutate(fn)` applies a server response immediately |
| Mutations | `api()` wrapper: JSON body, same-origin cookie, throws `Error(data.error)` on non-2xx |
| Optimistic-ish updates | Ticket page applies the `PATCH` response via `mutate`, then `reload()`s comments and audit trail |
| Clock | `useNow(30 s)` drives SLA countdowns without re-fetching |
| Theme | `<html data-theme>`, set before paint by an inline head script from `localStorage["thandiza_theme"]`; `useTheme()` subscribes via `MutationObserver` |

### 5.3 Polling cadence (no WebSockets needed at this scale)

| Feature | Interval |
|---|---|
| Notifications bell | 30 s |
| Ops dashboard (stats + insights) | 60 s |
| Insights while AI is regenerating | 12 s until `refreshing=false` |
| Public status page | 30 s |
| SLA countdown re-render | 30 s (no network) |

### 5.4 Styling and theming

- Tailwind v4 `@theme inline` maps every colour token to a CSS variable (`--color-white: var(--th-fg)`, `--color-ink-950: var(--th-ink-950)`, …). Switching `data-theme="light"` re-colours the whole UI without per-component changes.
- `snow` is the only literal white, used for text on violet/copper fills.
- A custom `light:` variant (`@custom-variant light (...)`) handles the few status badges that need darker text on light backgrounds.
- Component classes (`.card`, `.glass`, `.input`, `.btn-primary`) live in `@layer components`, so utilities such as `pl-9` can override them.
- Charts get explicit colours per theme (SVG attributes can't read CSS variables).

### 5.5 Notable UI components

| Component | Responsibility |
|---|---|
| `AppShell` | Role-filtered navigation (sidebar on desktop, floating tab bar on mobile), AI status pill (cached per tab in `sessionStorage`), ⌘K palette, bell, theme toggle, sign-out |
| `CommandPalette` | Global ⌘K / Ctrl+K; debounced (200 ms) ticket search across all types; keyboard navigation |
| `VoiceButton` | Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `en-GB`); first utterance → title, later → details; hidden where unsupported |
| `TicketList` | Shared list row: ref, category, channel, problem link, priority, status, live SLA pill, assignee |
| `FloatingNav` | Landing navbar; never wraps labels; section links ≥ 1024 px, menu below |

### 5.6 PWA

`manifest.webmanifest` (`start_url: /app`, `display: standalone`, SVG icon) and Apple web-app meta tags make it installable. There is **no service worker**, so it needs a connection (§15).

---

## 6. API layer

### 6.1 Request lifecycle

```
Browser ──fetch(JSON, cookie)──▶ Route Handler
   1. await connection()                       (GET handlers: force request-time)
   2. requireUser(req, roles?) / currentUser(req)
        └─ tokenFromRequest → readSessionToken (HMAC verify, expiry)
        └─ SELECT id,name,email,role,department,title FROM users WHERE id=$1
        └─ 401 if no/invalid session · 403 if role not allowed
   3. Validate body (trim, min lengths, enum checks)
   4. Business logic → q()/q1()  (parameterised SQL, retry on network errors)
        └─ optional AI call via chat() (time-budgeted, validated)
   5. logEvent(...) for every state change (audit trail)
   6. Response.json(...)   (errors: { error: "human message" } + 4xx)
```

### 6.2 Endpoint reference

| Method | Path | Access | Purpose | AI |
|---|---|---|---|---|
| POST | `/api/auth/login` | public | Verify email + password; set `th_session` | |
| POST | `/api/auth/logout` | public | Clear cookie | |
| GET | `/api/auth/me` | signed in | Current user or 401 | |
| GET | `/api/users` | signed in | Directory (explicit columns, never `password_hash`) | |
| GET | `/api/tickets` | signed in | List with `type`, `status` (`open`/`done`/value), `q`, `mine=assigned`, `problem`; employees forced to `requester_id = me` | |
| POST | `/api/tickets` | signed in | Create incident / request / change / problem (`linkIds`); triage if category/priority missing; SLA deadline; auto-assign | ✓ triage |
| GET | `/api/tickets/:id` | scoped | Ticket + comments (internal hidden from employees) + events + linked incidents | |
| PATCH | `/api/tickets/:id` | role rules | status, assignee, priority (escalate → recompute SLA), category, RCA fields, problem link, CSAT, `action: approve/reject` (manager) | |
| POST | `/api/tickets/:id/comments` | scoped | Reply or internal note (staff only) | |
| POST | `/api/tickets/:id/assist` | agent, manager | Co-pilot by ticket type: diagnose, RCA or change risk | ✓ |
| POST | `/api/tickets/:id/kb` | agent, manager | Write and publish a KB article from a resolved ticket | ✓ |
| POST | `/api/tickets/:id/affected` | signed in | "Me too" on an incident (internal note + event) | |
| POST | `/api/triage` | signed in | Live triage + KB matches + open duplicates | ✓ |
| PUT | `/api/triage` | signed in | Record a KB deflection | |
| GET | `/api/kb?q=` | signed in | Articles (by views) or search | |
| POST | `/api/kb/ask` | signed in | Self-help chat grounded on KB | ✓ |
| GET | `/api/stats` | agent, manager | KPIs, trend, categories, departments, workload, patterns, SLA report | |
| GET | `/api/insights` | agent, manager | Briefing; instant cached/rules answer, background AI refresh | ✓ |
| GET | `/api/notifications` | signed in | Last 14 days of relevant events (excluding own) | |
| GET | `/api/reports/export` | agent, manager | CSV of all tickets with SLA outcome | |
| GET | `/api/service-status` | **public** | Per-service state + 7-day incident counts (category level only) | |
| GET | `/api/ai/status` | signed in | Provider health, cached 10 min per instance | ✓ |
| POST | `/api/reset` | manager | `TRUNCATE … RESTART IDENTITY CASCADE` + re-seed | |

### 6.3 Authorisation rules inside `PATCH /api/tickets/:id`

- **Employee:** may send only `csat` and `status ∈ {closed, in_progress}` on their own ticket (rate & close, or re-open). Anything else → 403.
- **Agent:** all fields except change approval.
- **Manager:** everything, including `action: "approve" | "reject"`, which sets `approver_id`.
- Assigning a `new` ticket moves it to `assigned`. Resolving sets `resolved_at`; re-opening clears it.
- Every changed field produces a human-readable audit event (e.g. `Priority P3 → P2 (escalated)`).

---

## 7. Data layer

### 7.1 Driver and connection strategy

- `neon(DATABASE_URL)` returns an **HTTP query function**: each query is one HTTPS request to Neon's SQL-over-HTTP endpoint (pooled connection string). This avoids TCP connection pooling problems in serverless functions.
- `q<T>(sql, params)` / `q1<T>()` are the only query entry points. Parameters are always positional (`$1…$n`); no string-built user input.
- **Retry:** connection-level failures (`fetch failed`, `Error connecting`, `ECONNRESET`, `ETIMEDOUT`, `UND_ERR*`) are retried up to 3 attempts with 400 ms / 800 ms back-off. Query errors are never retried. (Added after a real 10-second connect timeout on venue-style Wi-Fi during testing.)
- **Transactions:** the seed uses `sql.transaction([...])`, a non-interactive transaction sent as one HTTP request.

### 7.2 Lazy schema bootstrap

On the first query per server instance, `ready()` runs once (memoised promise, reset on failure so the next request retries):

1. `CREATE TABLE IF NOT EXISTS` for each table; `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash`; unique index on `lower(email)`.
2. If `users` is empty → seed demo data.
3. Give any user without a password hash the demo password (migration for databases seeded before auth existed).

`ai_cache` is created lazily by the insights route.

### 7.3 Schema

```
users ───────────────┐
 id SERIAL PK        │1
 name, email (uniq lower), role, department, title, password_hash
                     │
         ┌───────────┼──────────────────────────────┐
         │requester  │assignee        approver       │
         ▼*          ▼*               ▼*             │
tickets ◀──────────────────────────────┐             │
 id SERIAL PK, ref (INC|REQ|CHG|PRB-1000+id)          │
 type, title, description, category, department      │
 priority P1–P4, status, channel web|mobile           │
 requester_id, assignee_id, approver_id → users       │
 problem_id → tickets (self-reference, incident → problem)
 created_at, updated_at, due_at, resolved_at, scheduled_at  (DOUBLE PRECISION, epoch ms)
 ai_summary, ai_source
 root_cause, workaround                    (problems)
 change_type, risk, impl_plan, backout_plan (changes)
 csat 1–5
   │1                         │1
   ▼*                         ▼*
comments                     events  (append-only audit log)
 ticket_id, user_id (NULL = Nzeru), body,   ticket_id, user_id (NULL = Nzeru),
 internal BOOLEAN, created_at              action, created_at

kb_articles: id, title, category, body, keywords, views, deflections
ai_cache:    key PK, value JSONB, created_at, started_at (generation lock)
```

**Why one `tickets` table for four record types:** all four share identity, people, priority, status, timestamps and the audit trail; type-specific columns are nullable. This keeps queries, lists, search and the audit log uniform. Timestamps are stored as `DOUBLE PRECISION` milliseconds so the driver returns plain JS numbers (no `bigint` strings, no time-zone conversion).

### 7.4 Workflows (state machines)

```
Incident / Request:  new → assigned → in_progress ⇄ pending → resolved → closed
                       (re-open: resolved|closed → in_progress)
Change:              submitted → in_review → approved ──→ implementing → completed → closed
                                         └→ rejected (manager only for approve/reject)
Problem:             open → investigating → known_error → resolved
```

### 7.5 SLA model

| Priority | Label | Resolution target |
|---|---|---|
| P1 | Critical | 4 h |
| P2 | High | 8 h |
| P3 | Medium | 24 h |
| P4 | Low | 72 h |

`due_at = created_at + target` (incidents and requests). Changing priority recomputes `due_at` from the original `created_at`.

### 7.6 Seed data

A deterministic PRNG (mulberry32, seed 2026) generates 9 users, 90 incidents and requests over 30 days (age skewed towards recent with `rand()^1.4`; about 86% resolved within SLA), 2 problems with linked incidents, 6 changes across all workflow stages, and 9 KB articles. Rows use explicit ids plus `ON CONFLICT (id) DO NOTHING`, and sequences are advanced with `setval`. Everything is sent in a single transaction.

---

## 8. Authentication and authorisation

### 8.1 Passwords

- `hashPassword`: 16-byte random salt, `scryptSync(password, salt, 32)` (Node defaults N=16384, r=8, p=1), stored as `scrypt:<saltHex>:<hashHex>`.
- `verifyPassword`: recompute and compare with `timingSafeEqual`.
- Login returns the same `401 "Wrong email or password"` for an unknown email and a wrong password.

### 8.2 Sessions

```
token  = "<userId>.<expiryMs>.<signature>"
signature = base64url( HMAC-SHA256( AUTH_SECRET, "<userId>.<expiryMs>" ) )

Set-Cookie: th_session=<token>; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800[; Secure]
```

- **Verification:** split, recompute the HMAC, constant-time compare (length-checked), reject if expired, then load the user from the database (so a deleted user is logged out immediately).
- **Stateless:** no session table; rotating `AUTH_SECRET` invalidates every session.
- **CSRF posture:** `SameSite=Lax` keeps the cookie off cross-site POST/PATCH; the API only accepts JSON bodies.

### 8.3 Role-based access and data scoping

| Rule | Enforced in |
|---|---|
| Employees list only `requester_id = me` | `GET /api/tickets` |
| Employees can't open others' tickets (404, not 403, to avoid confirming existence) | `GET/PATCH /api/tickets/:id`, comments |
| Internal notes hidden from employees | comments query `AND c.internal = FALSE` |
| Internal flag ignored when an employee posts | comments route |
| Ops data (stats, insights, reports, CSV) agent/manager only | `requireUser(req, ["agent","manager"])` |
| Change approval manager only | `PATCH` action branch |
| Demo reset manager only | `/api/reset` |
| Public status page exposes category-level counts only, never ticket text | `/api/service-status` |

---

## 9. AI subsystem ("Nzeru")

### 9.1 Provider chain (`lib/ai.ts`)

```
chat(messages, maxTokens, budgetMs, accept)
  deadline = now + budgetMs
  for provider in [Gemini, OpenRouter]:          (skip if no key or circuit open)
    for model in provider.models():              (sequential, de-duplicated)
      left = deadline − now;  if left < 3 s → fail "Out of time"
      timeout = min(left, max(15 s, budgetMs / 2))
      POST provider.url  { model, messages, temperature: 0.2, ...provider.extraBody }
      text = choices[0].message.content          (empty → next model)
      accept(text)?  → return { text, model }    (else "unusable answer" → next)
      on error:
        HTTP 401/403            → open circuit 60 min, next provider
        "free-models-per-day"   → open circuit 15 min, next provider   (OpenRouter)
        HTTP 429 on Gemini      → open circuit 60 s,  next provider
  throw (caller falls back to rules)
```

**1. Gemini (primary)**
- Endpoint: `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` (Bearer `GEMINI_API_KEY`)
- Models, in order: `$GEMINI_MODEL` (if set) → `gemini-3.5-flash-lite` → `gemini-3.5-flash`
- Extra body: `max_tokens: n + 1500`, `reasoning_effort: "low"`

**2. OpenRouter (backup)**
- Endpoint: `https://openrouter.ai/api/v1/chat/completions` (Bearer `OPENROUTER_API_KEY`, plus `HTTP-Referer` and `X-Title` headers)
- Models, in order: `$OPENROUTER_MODEL` (if set) → `nvidia/nemotron-3.5-lightning:free` → `openrouter/free` → `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` → `google/gemma-4-31b-it:free` → up to 3 `:free` models discovered live from `/api/v1/models`
- Extra body: `max_tokens: n + 3000`, `reasoning: { effort: "low", exclude: true }`

**3. Rules engine (last resort)**: no network; see §9.5.

The large `max_tokens` headroom exists because free reasoning models spend tokens "thinking" before answering; without it they return empty content (observed during testing).

Calls are **sequential, never parallel**. An earlier version raced two models at once; it doubled quota usage and exhausted OpenRouter's free daily allowance, so it was removed.

### 9.2 Output handling

- `extractJson(text)` pulls the first `{…}` block (models often wrap JSON in fences or prose) and `JSON.parse`s it.
- `accept` validators (`hasJson`, or shape checks like `Array.isArray(insights)`) make the chain move to the next model when an answer is unusable.
- **Normalisation:** triage `category` must be one of `CATEGORIES`, `priority ∈ {P1…P4}`, `type ∈ {incident, request}`, `confidence` clamped to [0,1], at most 3 steps. Invalid values fall back to the rules result field by field.
- `ai_source` stores the model id with each ticket; the UI labels every AI output with it, or "offline mode".

### 9.3 Feature catalogue

| Feature | Endpoint | Budget / tokens | Grounding context | Fallback |
|---|---|---|---|---|
| Live triage | `POST /api/triage`, `POST /api/tickets` | 20 s / 500 | Allowed categories, SLA table, P1 definition | Keyword rules (below) |
| Agent co-pilot | `POST /api/tickets/:id/assist` (incident, request) | 30 s / 800 | Ticket, 2 KB articles, 5 similar resolved tickets (+ problem root causes) | Best KB article steps + template reply |
| Root-cause analysis | same (problem) | 30 s / 800 | Problem + all linked incidents (channel, text) | Generic RCA checklist |
| Change risk review | same (change) | 30 s / 800 | Type, stated risk, plan, back-out, schedule | Back-out-plan heuristic |
| Self-help chat | `POST /api/kb/ask` | 30 s / 500 | Entire KB in the system prompt (small); last 8 turns | Best-matching article verbatim |
| KB article writer | `POST /api/tickets/:id/kb` | 30 s / 600 | Ticket, root cause, full conversation | Title + last staff comment |
| Management briefing | `GET /api/insights` | 100 s / 800, background | KPIs, last 7 days, top categories, departments, workload, patterns | Statistics-based insights and prediction |
| Health check | `GET /api/ai/status` | 30 s / 20 | — | Reports offline mode |

### 9.4 Background briefing (non-blocking AI)

```
GET /api/insights
  stats = computeStats()
  row   = SELECT value, created_at, started_at FROM ai_cache WHERE key='insights'
  stale = !row.value || age > 10 min;   busy = started_at within 2 min
  if stale && !busy:
      upsert started_at = now                    (simple distributed lock)
      after(() => generate(stats))               (runs after the response; maxDuration 120 s)
  return row.value ?? ruleInsights(stats), refreshing: stale

generate(): chat(...) → UPDATE ai_cache SET value, created_at, started_at = NULL
            on failure  → clear started_at (next request may retry)
```

The dashboard renders instantly, shows "Nzeru is writing…", and re-polls every 12 s until the fresh briefing lands. Storing it in Postgres (not memory) lets every serverless instance serve the same briefing.

### 9.5 Rules engine (offline brain)

- **Category:** keyword lists per category; the most keyword hits wins (e.g. `vpn|wifi|network…` → Network & VPN).
- **Type:** request verbs (`need|install|access to|grant…`) without failure words → request; otherwise incident.
- **Priority:** `down|outage|customers|billing|alarm|security…` → P1; `urgent|locked|can't work|deadline|slow…` → P2; incident default P3; request default P4.
- **Confidence:** `min(0.55 + 0.1 × hits, 0.8)`, or 0.35 with no hits.

---

## 10. Algorithms: analytics and detection

### 10.1 Dashboard metrics (`lib/stats.ts`)

All computed in TypeScript over the ticket set (a deliberate choice for readability at hackathon scale; see §12 for the scaling path).

| Metric | Definition |
|---|---|
| Scope | Incidents + requests; "recent" = created in the last 30 days |
| **SLA compliance** | `met / (resolved_recent + open_and_breached)`, where met = `resolved_at ≤ due_at` |
| At risk | Open with `0 ≤ due_at − now < 2 h` |
| MTTR | Mean `resolved_at − created_at` of recent resolved tickets (hours, 1 dp) |
| CSAT | Mean rating of recent rated tickets |
| Trend | 14 calendar days of created vs resolved counts |
| Per-department SLA | Same formula grouped by `department` |
| Workload | Open tickets per assignee |
| Week-on-week | Created in the last 7 days vs the 7 days before |

### 10.2 Pattern detection → Problem

```
candidates = incidents created in last 7 days AND problem_id IS NULL
group by category; emit groups with count ≥ 3  → { category, count, ids[] }
```

"Open problem & link N" posts `type: problem` with `linkIds`, setting `problem_id` on each incident. Linked incidents leave the candidate set, so the alert clears.

### 10.3 Duplicate detection ("Me too")

```
tokens(text) = lowercase split on [^a-z0-9]+, length > 2, minus stop-words
               (generic words like "after", "update", "error", "working" are stop-words)
candidates   = open incidents created in the last 72 h
score        = |tokens(typed title + details) ∩ tokens(candidate title)|
return top 3 with score ≥ 2
```

"This affects me too" writes an internal comment ("Also affecting <name> (<dept>)") and an audit event on the original incident; no new ticket is created.

### 10.4 Knowledge-base search

Same tokeniser; score = overlap with the article's title + keyword tokens; whole-word matching (a substring bug that matched "for" inside "forticlient" was fixed during testing).

### 10.5 Smart auto-assignment

```
agents ordered by (open ticket count ASC, id ASC)
pick first agent whose department = ticket department,
  else first IT agent, else first agent
→ assignee_id, status 'assigned', audit "Auto-assigned to X (lowest workload in D)"
```

### 10.6 Service status

- Services = IT categories + Customer Service.
- Per service: an open **P1** incident → *Major outage*; open **P2** → *Degraded*; otherwise *Operational*.
- Overall = worst service state; sparkline = incidents per day for 7 days.

---

## 11. Key end-to-end sequences

### 11.1 Raise a ticket with live triage

```
Employee        Browser (tickets/new)         API                       AI / DB
   │ types title ──▶ debounce 2 s, ≥10 chars
   │                 POST /api/triage ───────▶ requireUser
   │                                          aiTriage ───────────────▶ Gemini (≤20 s) │ rules
   │                                          searchKb, findSimilarOpen ▶ Neon
   │                 ◀── {triage, articles, similar}
   │                 fills type/category/priority (unless user touched them),
   │                 shows "Try this first", guides, "Already reported?"
   │ Submit ───────▶ POST /api/tickets ──────▶ INSERT ticket (due_at) ─▶ Neon
   │                                          ref, events (created, triaged)
   │                                          pickAgent → assign + event
   │                 ◀── {id, ref}  → navigate /app/tickets/:id
```

### 11.2 Agent co-pilot → resolution → knowledge

```
Agent → POST /assist → context (KB + similar resolved) → AI → {diagnosis, steps, reply}
      → "Use this reply" fills the composer → POST /comments
      → PATCH status=resolved (resolved_at, SLA met/missed) → UI mutate(), reload()
      → POST /kb → AI writes article → INSERT kb_articles → event
Employee → PATCH {csat:5, status:closed} (allowed subset)
```

### 11.3 Pattern → Problem → root cause

```
Manager dashboard: stats.patterns → "Pattern spotted" banner
Problems page: POST /api/tickets {type:problem, linkIds} → UPDATE incidents SET problem_id
Problem page: POST /assist (mode rca) → "Save as root cause & workaround"
            → PATCH {rootCause, workaround} → events "Updated root cause/workaround"
```

### 11.4 Sign-in

```
POST /api/auth/login {email,password}
  → SELECT … password_hash WHERE lower(email)=lower($1)
  → scrypt verify (timing-safe) → token = id.exp.HMAC → Set-Cookie
Browser caches the profile for UI only; every later request is authorised from the cookie.
```

---

## 12. Non-functional characteristics

### 12.1 Measured performance

| Operation | Observed |
|---|---|
| Non-AI API calls (production, Vercel ↔ Neon) | ≈ 0.3 – 1.0 s |
| Gemini co-pilot / chat / RCA / risk (local, production build) | ≈ 2 – 4.5 s |
| Gemini triage on ticket creation (production) | typically 4 – 9 s; worst observed ≈ 17 s (inside the 20 s budget) |
| Background briefing served from cache | ≈ 0.6 – 2 s |
| OpenRouter free models (backup) | 5 – 60 s, often rate-limited |
| Ticket-page save → fields updated | ≈ 3 ms after response (via `mutate`) |

### 12.2 Scalability

- **Compute:** stateless functions; horizontal scale is Vercel's concern. In-memory state is limited to caches (AI status, circuit breakers), whose loss is harmless.
- **Database:** Neon autoscaling. Hot paths are single-row lookups by primary key.
- **Known scaling limits and fixes:**
  - `computeStats()` loads all tickets → move to SQL aggregates or materialised views beyond ~50k tickets.
  - `listTickets` is capped at 300 rows → add cursor pagination.
  - KB chat embeds the whole KB in the prompt → switch to retrieval (embeddings) past ~100 articles.
  - Indexes to add with volume: `tickets(type,status)`, `tickets(requester_id)`, `tickets(assignee_id)`, `tickets(problem_id)`, `events(ticket_id)`, `comments(ticket_id)`.

### 12.3 Reliability

| Failure | Behaviour |
|---|---|
| AI provider down, slow or out of quota | Next provider → rules; circuit breakers avoid repeated waits |
| Model returns malformed or invalid output | `accept()` rejects → next model → rules; field-level normalisation |
| Database connection blip | Up to 3 attempts with back-off |
| First-request schema bootstrap fails | Promise reset; next request retries |
| Two instances regenerate insights at once | `started_at` lock (2 min window) |
| Duplicate seed attempt | Explicit ids + `ON CONFLICT DO NOTHING` |

### 12.4 Observability

Server logs (`console.warn("[nzeru] … fell back to rules: <reason>")`, route errors) appear in Vercel function logs or the local terminal. The AI status pill and per-result model labels make AI health visible to users.

---

## 13. Testing and verification

| Layer | Tool | Result |
|---|---|---|
| Types | `tsc --noEmit` | 0 errors |
| Lint | ESLint (`eslint-config-next`, React 19 hooks rules) | 0 problems |
| Build | `next build` (Cache Components) | Succeeds; 29 static pages prerendered, 20 dynamic API route files |
| API end-to-end | Node script (`fetch` + cookies), 37 checks | **37/37 pass** on localhost; 34-check version passed on production |
| Browser end-to-end | Headless Chrome (puppeteer-core) | Full demo script as 3 roles, 0 page errors |
| Detection features | Headless Chrome, 15 checks | **15/15 pass** |
| Visual | Screenshots at 1440 / 1100 / 900 / 768 / 390 px, dark and light | Reviewed |

**API e2e coverage:** wrong password rejected; login for four users; forged cookie rejected; no password hashes leaked; employee blocked from ops data; notifications; create + AI triage + SLA; auto-assignment; duplicate detection; "Me too"; cross-employee isolation (404); employee cannot change priority; assignment; co-pilot; reply; internal-note isolation; resolve; rate & close; audit trail; KB article generation; public status; change creation; AI risk review; agent cannot approve; manager approves; stats; problem from pattern; RCA; linking; self-help chat; insights; CSV export; unauthenticated rejection.

**Bugs found and fixed by testing:** help chat crash (an effect returned a Promise from `scrollIntoView`, which React then called as a cleanup); KB substring false positives; empty answers from reasoning models (token headroom); parallel model racing exhausting quota; navbar wrapping; CSS layer precedence over Tailwind utilities; SVG gradient hidden by `display:none`; DB connect timeout (retry added).

---

## 14. Operations runbook

| Task | Command / action |
|---|---|
| First-time setup | `npm install` → `vercel link` → `vercel env pull .env.local` |
| Run for a demo | `npm run build && npm run start` → http://localhost:3000 |
| Develop | `npm run dev` |
| Deploy | `vercel deploy --prod` |
| Reset demo data | Sign in as `grace.zulu@infratel.co.zm` → Dashboard → **Reset demo** (or `POST /api/reset` as manager) |
| Rotate a key | `vercel env add GEMINI_API_KEY production --force` → `vercel env pull .env.local` → redeploy |
| Sign everyone out | Rotate `AUTH_SECRET` |
| Add a real user | Insert into `users` with a `scrypt:<salt>:<hash>` value (`AUTH.md`) |
| AI shows "offline mode" | Check `/api/ai/status` (error text); Gemini 429 → wait 1 min; OpenRouter daily quota → add credit or wait for reset |
| "Request failed (500)" | Check server logs; `Error connecting to database` → network; the retry covers brief drops |

---

## 15. Known limitations and roadmap

| Area | Current state | Next step |
|---|---|---|
| Environments | Local and production share one Neon database | Neon branch per environment (`vercel integration` + branch URLs) |
| Login hardening | No rate limiting or lockout; shared demo password | Rate-limit `/api/auth/login`, per-user passwords, reset flow, Microsoft Entra ID SSO |
| Real-time | Polling (30–60 s) | Server-sent events or WebSockets for queues and notifications |
| Analytics at scale | In-memory aggregation; 300-row list cap | SQL aggregates, pagination, the indexes in §12.2 |
| Offline | Installable, but no service worker | Offline shell + queued ticket submission |
| Retrieval | Keyword KB search, whole-KB prompt | Embedding search (pgvector on Neon) |
| Intake channels | Web and mobile web | Email-to-ticket, SMS / WhatsApp (e.g. Africa's Talking) |
| Multi-tenancy | Single organisation | Tenant id on every row, per-client portals, SLAs and status pages |
| Testing | Scripted e2e outside the repo | Commit Playwright tests + CI on every push |
| Observability | Logs only | Structured logs, Vercel tracing / metrics, AI latency and fallback-rate dashboards |
