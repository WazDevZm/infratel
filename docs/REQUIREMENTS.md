# Thandiza: Software Requirements Specification

**AI-First IT Service Management Platform (Web and Mobile)**

| | |
|---|---|
| **Event** | INFRATEL × UNZA iHub Hackathon 2026 |
| **Challenge** | Challenge 4: Information Technology Service Management (ITSM) |
| **Product** | Thandiza ("help" in Nyanja), with AI agent **Nzeru** ("wisdom") |
| **Document** | Software Requirements Specification (SRS), v1.0 |
| **Date** | 8 December 2026 |
| **Live system** | https://thandiza.vercel.app |
| **Source code** | https://github.com/WazDevZm/infratel |
| **Status** | Prototype: all "Must" requirements implemented and verified |

---

## 1. Introduction

### 1.1 Purpose
This document specifies the requirements for **Thandiza**, an IT service desk tool that runs on the web and on mobile devices, built in response to Challenge 4 of the INFRATEL × UNZA iHub Hackathon 2026. It defines what the system must do (functional requirements), how well it must do it (non-functional requirements), the data it manages, its interfaces, its AI behaviour, its deployment and how each requirement is verified. It is written for hackathon judges, Infratel IT and business stakeholders, and future developers.

### 1.2 Problem statement (from the challenge brief)
> IT service management (ITSM) is the practice of designing, delivering, supporting, and improving IT services for employees and customers. With the increase of mobile accessibility, ITSM services should be provided on web and mobile devices. … The solution is intended to cover IT services but also have general applicability for other business unit requests defined as categories.

### 1.3 Scope
**In scope:** service request management; incident management; change management; problem management; SLA management; AI triage, diagnosis, root-cause analysis, change risk assessment, insights and prediction; self-help (knowledge base and AI chat); dashboards and reporting; role-based access; authentication; audit logging; web and mobile (PWA) delivery; cloud deployment.

**Out of scope for the prototype (see roadmap, §13):** email and SMS ingestion, Microsoft Entra ID / SSO, ERP and asset-management (CMDB) integration, native app-store builds, multi-tenant customer portals.

### 1.4 Definitions
| Term | Definition |
|---|---|
| Incident | An unplanned interruption or degradation of a service |
| Service request | A formal request from a user for something to be provided (access, hardware, information) |
| Problem | The underlying cause of one or more incidents |
| Change / RFC | A request for change: a planned addition, modification or removal of something that could affect services |
| CAB | Change Advisory Board: the body that approves changes (the Manager role in Thandiza) |
| SLA | Service Level Agreement: the target resolution time per priority |
| Breach | A ticket not resolved before its SLA deadline |
| Deflection | An issue solved through self-help without raising a ticket |
| CSAT | Customer satisfaction rating (1–5) |
| Triage | Classifying type, category and priority |
| Nzeru | Thandiza's AI agent |
| RBAC | Role-based access control |
| PWA | Progressive Web App (a website installable on a phone home screen) |

### 1.5 References
1. INFRATEL-UNZA-iHub-Hackathon-2026.pdf: Challenge 4 brief
2. ITIL 4 practice guides: Incident, Service Request, Change Enablement, Problem Management
3. Zambia Data Protection Act No. 3 of 2021
4. `docs/ARCHITECTURE.md`: non-technical end-to-end architecture guide
5. `docs/AUTH.md`: authentication design and demo credentials

---

## 2. Overall description

### 2.1 Product perspective
Thandiza is a standalone cloud application made up of four parts:

```
Browser (web / mobile PWA)
   │ HTTPS
   ▼
Next.js 16 application on Vercel
   ├── Frontend: React screens (landing, login, dashboard, tickets, changes, problems, help, reports)
   └── Backend: API route handlers (auth, tickets, triage, AI co-pilot, stats, insights, KB, reports)
         ├──▶ Neon Postgres (system of record), provisioned through the Vercel CLI
         ├──▶ Google Gemini (primary LLM for Nzeru)
         └──▶ OpenRouter free LLMs (backup), then a deterministic rules fallback
```

### 2.2 User classes
| Role | Description | Typical users |
|---|---|---|
| **Employee** (requester) | Raises and tracks their own tickets, uses self-help | Finance analyst, HR officer, customer-care lead |
| **Agent** (fulfiller) | Works tickets from any department queue, raises changes and problems | Service-desk engineer, network engineer, HR business partner |
| **Manager** | Oversees performance, approves changes (CAB), administers demo data | Head of IT Operations |

### 2.3 Operating environment
- Any modern browser (Chrome, Edge, Safari, Firefox) on Windows, macOS, Linux, Android and iOS
- Screen widths from 360 px (phone) to 1920 px+ (desktop)
- Server: Vercel (Node.js runtime); database: Neon Postgres (serverless)

### 2.4 Design and implementation constraints
- Must run on free or low-cost tiers (Vercel Hobby, Neon Free, Gemini API, OpenRouter free models)
- AI providers may be slow, rate-limited or unavailable; the system must degrade gracefully (§7)
- Secrets must never be committed to source control
- Built within a one-day hackathon window by a small team

### 2.5 Assumptions and dependencies
- Users have internet access
- Google Gemini API (primary) remains available within its quota; OpenRouter free models (backup) have a daily free quota (≈50 requests/day without credits, ≈1,000/day once US$10 credit is added)
- Neon and Vercel remain operational (managed SLAs)

---

## 3. Business goals and success metrics

| ID | Goal (from the brief's "Desired Impact") | Metric in Thandiza | Target |
|---|---|---|---|
| BG-1 | Develop and deliver an ICT Service Desk tool | Working end-to-end lifecycle in production | All Must FRs pass |
| BG-2 | Present a web and mobile version | Responsive UI + installable PWA | Usable at 360 px |
| BG-3 | Improve SLA management for each customer | SLA compliance % overall, per priority and per department | ≥ 90% |
| BG-4 | Enhance communication and collaboration with clients | Threaded replies, notifications, CSAT | CSAT ≥ 4.0 |
| BG-5 | Streamline workload management for staff | Workload per agent, AI triage, co-pilot | Triage < 30 s |
| BG-6 | Improve reporting efficiency | One-click SLA report, CSV export, AI briefing | Report in < 5 s |

---

## 4. Functional requirements

Priority uses **MoSCoW** (Must / Should / Could). Status reflects the delivered prototype.

### 4.1 Authentication and access control (AUTH)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| AUTH-01 | Users shall sign in with email and password | Must | ✅ |
| AUTH-02 | Passwords shall be stored only as salted, slow hashes (scrypt) | Must | ✅ |
| AUTH-03 | On successful login the system shall issue an httpOnly, SameSite=Lax session cookie, Secure in production, valid for 7 days | Must | ✅ |
| AUTH-04 | Session tokens shall be HMAC-signed with a server secret; tampered or expired tokens shall be rejected (401) | Must | ✅ |
| AUTH-05 | Wrong credentials shall return a generic error without revealing whether the email exists | Must | ✅ |
| AUTH-06 | Users shall be able to sign out (cookie cleared) | Must | ✅ |
| AUTH-07 | Every API endpoint except login/logout shall require a valid session | Must | ✅ |
| AUTH-08 | The system shall enforce roles server-side: Employee, Agent, Manager (see matrix §4.13) | Must | ✅ |
| AUTH-09 | APIs shall never return password hashes | Must | ✅ |
| AUTH-10 | The login page shall offer one-click demo accounts | Should | ✅ |

**Acceptance:** a wrong password returns 401; a forged cookie `th_session=5.<future>.forged` returns 401; `/api/users` contains no `password_hash`; an employee calling `/api/stats` receives 403.

### 4.2 Service request management (SRM)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| SRM-01 | Users shall log a request with title, optional description, type, category and priority | Must | ✅ |
| SRM-02 | Each ticket shall get a unique human-readable reference (`REQ-####`, `INC-####`, `CHG-####`, `PRB-####`) | Must | ✅ |
| SRM-03 | Categories shall map to fulfilling departments: IT (Hardware, Software, Network & VPN, Email & Collaboration, Access & Accounts, Servers & Data Centre), HR (HR & Payroll), Finance (Finance & Procurement), Facilities, Customer Service | Must | ✅ |
| SRM-04 | Requests shall follow the lifecycle New → Assigned → In progress → Pending user → Resolved → Closed | Must | ✅ |
| SRM-05 | Users shall track their requests with live status and SLA countdown | Must | ✅ |
| SRM-06 | The submitting channel (web or mobile) shall be recorded | Should | ✅ |
| SRM-07 | Users shall be able to dictate tickets by voice where the browser supports it | Could | ✅ |

### 4.3 Incident management (INC)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| INC-01 | The platform shall be role-based: employees see only their own incidents; staff see all | Must | ✅ |
| INC-02 | Incidents shall be logged with full identification data (who, when, channel, category, description) | Must | ✅ |
| INC-03 | Incidents shall be prioritised and categorised automatically by AI, with user override (see AI-01) | Must | ✅ |
| INC-04 | Agents shall assign or reassign incidents; assignment moves New → Assigned | Must | ✅ |
| INC-05 | Agents shall escalate with one action (priority raised one level, SLA deadline recalculated) | Must | ✅ |
| INC-06 | Agents shall diagnose with AI assistance (likely cause, steps, suggested reply) (AI-02) | Must | ✅ |
| INC-07 | Agents and requesters shall exchange threaded replies; agents may add internal notes hidden from employees | Must | ✅ |
| INC-08 | Agents shall resolve incidents; resolution time and SLA outcome shall be recorded | Must | ✅ |
| INC-09 | Requesters shall confirm the fix with a 1–5 rating (closes the ticket) or re-open | Must | ✅ |
| INC-10 | Incidents shall be linkable to a Problem for post-incident analysis | Must | ✅ |
| INC-11 | The queue shall support filtering by type and status, "assigned to me", and text search | Must | ✅ |

### 4.4 Change management (CHG)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| CHG-01 | Staff shall raise a request for change with title, category, change type (Standard / Normal / Emergency), risk (Low / Medium / High), schedule, implementation plan and back-out plan | Must | ✅ |
| CHG-02 | Changes shall follow Submitted → In review → Approved / Rejected → Implementing → Completed → Closed | Must | ✅ |
| CHG-03 | Only Managers (CAB) shall approve or reject; the approver shall be recorded | Must | ✅ |
| CHG-04 | Changes shall be visualised on a Kanban board by stage | Should | ✅ |
| CHG-05 | AI shall assess change risk and list conditions for approval (AI-04) | Should | ✅ |
| CHG-06 | Pending approvals shall appear on the manager's dashboard and notifications | Should | ✅ |
| CHG-07 | Change reporting: counts pending and completed, visible on the dashboard and in the CSV export | Must | ✅ |

### 4.5 Problem management (PRB)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| PRB-01 | Staff shall create Problem records manually | Must | ✅ |
| PRB-02 | The system shall detect patterns (≥ 3 unlinked incidents in one category within 7 days) and propose a Problem | Must | ✅ |
| PRB-03 | Creating a Problem from a pattern shall link all its incidents in one action | Must | ✅ |
| PRB-04 | Problems shall hold root cause and workaround, editable by staff | Must | ✅ |
| PRB-05 | AI shall propose root cause, workaround and preventive actions from the linked incidents (AI-03) | Should | ✅ |
| PRB-06 | Problems shall follow Open → Investigating → Known error → Resolved | Must | ✅ |

### 4.6 SLA management (SLA)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| SLA-01 | Each priority shall carry a resolution target: P1 = 4 h, P2 = 8 h, P3 = 24 h, P4 = 72 h | Must | ✅ |
| SLA-02 | The deadline shall be computed at creation and recomputed when priority changes | Must | ✅ |
| SLA-03 | Open tickets shall show a live countdown: green, copper when < 2 h remain, red when breached | Must | ✅ |
| SLA-04 | Resolved tickets shall show "SLA met" or "SLA missed" | Must | ✅ |
| SLA-05 | Compliance shall be calculated as met ÷ (resolved + open-and-breached) over a rolling 30 days | Must | ✅ |
| SLA-06 | Compliance shall be reported overall, per priority and per department (business unit) | Must | ✅ |
| SLA-07 | Breached and at-risk tickets shall be listed on the dashboard | Must | ✅ |

### 4.7 AI and intelligence: Nzeru (AI)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| AI-01 | **Auto-triage:** while the user types, suggest type, category, priority, reasoning, confidence and up to 3 self-help steps | Must | ✅ |
| AI-02 | **Agent co-pilot:** for incidents and requests, produce likely cause, 3–5 troubleshooting steps, escalation advice and a ready-to-send reply, using similar resolved tickets and KB articles as context | Must | ✅ |
| AI-03 | **Root-cause analysis** for problems | Should | ✅ |
| AI-04 | **Change risk assessment** for changes | Should | ✅ |
| AI-05 | **Automated insight generation:** a management briefing with 4 insights and a headline | Must | ✅ |
| AI-06 | **Incident prediction:** forecast next week's incident volume and themes | Must | ✅ |
| AI-07 | **Self-help chat** answering only from the knowledge base and escalating to a ticket when needed | Must | ✅ |
| AI-08 | **Pattern detection** feeding problem management (PRB-02) | Must | ✅ |
| AI-09 | All AI output shall be labelled with its source model, or "offline mode" | Must | ✅ |
| AI-10 | AI output shall be validated (allowed categories and priorities, JSON shape); invalid output falls back to rules | Must | ✅ |
| AI-11 | If AI is unavailable the system shall keep working using deterministic rules (§7.4) | Must | ✅ |
| AI-12 | Users shall always be able to override AI suggestions | Must | ✅ |

### 4.8 Self-help and knowledge (KB)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| KB-01 | A searchable knowledge base of how-to articles by category | Must | ✅ |
| KB-02 | Relevant articles shall be suggested while a ticket is being written | Must | ✅ |
| KB-03 | "This solved it" shall record a deflection instead of creating a ticket | Should | ✅ |
| KB-04 | Article views and deflections shall be tracked and shown | Should | ✅ |

### 4.9 Dashboards and reporting (RPT)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| RPT-01 | Role-aware dashboard: employees see their tickets; staff see operations KPIs | Must | ✅ |
| RPT-02 | KPIs: SLA compliance, open, critical, breached, at-risk, mean time to resolve, CSAT, deflections, mobile share, changes pending, problems open | Must | ✅ |
| RPT-03 | Charts: 14-day created vs resolved trend, top categories, SLA by department, agent workload | Must | ✅ |
| RPT-04 | SLA report page by priority and department, printable to PDF | Must | ✅ |
| RPT-05 | CSV export of all tickets with SLA outcome | Must | ✅ |
| RPT-06 | The dashboard shall refresh automatically every 60 s | Should | ✅ |
| RPT-07 | Manager may reset demo data | Could | ✅ |

### 4.10 Communication and collaboration (COM)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| COM-01 | Threaded conversation per ticket | Must | ✅ |
| COM-02 | Internal notes visible to staff only | Must | ✅ |
| COM-03 | In-app notifications of relevant activity (bell, polled every 30 s, unread badge) | Should | ✅ |
| COM-04 | Email and SMS notifications | Could | Roadmap |

### 4.11 Audit (AUD)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| AUD-01 | Every create, assign, status, priority, category, approval, comment and AI-triage action shall be written to an append-only event log with actor and timestamp | Must | ✅ |
| AUD-02 | The audit trail shall be visible on each ticket to staff | Must | ✅ |

### 4.12 Usability and navigation (UX)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| UX-01 | Marketing landing page with product story, AI explanation, challenge mapping and call to action | Must | ✅ |
| UX-02 | Floating navigation bar on the landing page | Must | ✅ |
| UX-03 | Global command palette (⌘K / Ctrl+K) to jump to pages or search tickets | Should | ✅ |
| UX-04 | Mobile bottom tab bar and responsive layouts | Must | ✅ |
| UX-05 | Installable PWA (manifest, icon, standalone display) | Should | ✅ |

### 4.13 Role permission matrix

| Capability | Employee | Agent | Manager |
|---|:-:|:-:|:-:|
| Raise ticket / Ask Nzeru | ✅ | ✅ | ✅ |
| View own tickets | ✅ | ✅ | ✅ |
| View all tickets | — | ✅ | ✅ |
| See internal notes | — | ✅ | ✅ |
| Assign, prioritise, categorise, change status, escalate | — | ✅ | ✅ |
| Rate and close own resolved ticket / re-open | ✅ | ✅ | ✅ |
| AI co-pilot / RCA / risk assessment | — | ✅ | ✅ |
| Raise change / problem | — | ✅ | ✅ |
| Approve or reject change | — | — | ✅ |
| Dashboards, insights, reports, CSV | — | ✅ | ✅ |
| Reset demo data | — | — | ✅ |

### 4.14 Enhancements beyond the challenge brief (EXT)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| EXT-01 | **Smart auto-assignment:** new incidents and requests are routed to the least-loaded agent in the owning department (IT agents cover other departments), recorded in the audit log | Should | ✅ |
| EXT-02 | **Duplicate detection / "Me too":** while typing, show open incidents from the last 3 days that share ≥ 2 meaningful words; the employee can join an existing incident instead of creating a duplicate | Should | ✅ |
| EXT-03 | **Public service status page** (`/status`): per-service state (Operational / Degraded / Major outage) derived from open P1/P2 incidents, a 7-day incident sparkline, auto-refresh every 30 s; no ticket details exposed | Should | ✅ |
| EXT-04 | **Self-writing knowledge base:** staff turn a resolved ticket into a published help article written by Nzeru (title, keywords, numbered steps) | Should | ✅ |
| EXT-05 | **Decluttered dashboard:** operations view split into Overview / Performance / Queue (or Approvals) tabs, with 4 headline KPIs per view | Should | ✅ |
| EXT-06 | **Dual AI providers:** Gemini primary, OpenRouter backup, rules last, with per-provider circuit breakers | Should | ✅ |
| EXT-08 | **Light and dark mode:** a sun/moon switch on every page (landing, login, app, status), remembered per browser and applied before first paint (no flash); charts re-colour with the theme | Should | ✅ |
| EXT-07 | **Voice dictation, ⌘K palette, live notifications, CSV/PDF reports** (see UX-03, SRM-07, COM-03, RPT-04/05) | Could | ✅ |

---

## 5. Non-functional requirements

| ID | Category | Requirement | How it's met |
|---|---|---|---|
| NFR-01 | Performance | Non-AI API calls respond in < 1.5 s at the 95th percentile | Serverless Neon over HTTP; measured 0.3–1.0 s in production |
| NFR-02 | Performance | AI triage returns within 20 s, or the rules fallback answers instantly | Time-budgeted model chain, 20 s cap |
| NFR-03 | Performance | Dashboard briefing never blocks page load | Generated in the background with `after()` and cached in `ai_cache` |
| NFR-04 | Availability | Core ticketing works when AI is down | Rules engine fallback, quota circuit-breaker (15 min) |
| NFR-05 | Availability | Hosting with global CDN, automatic HTTPS and instant rollback | Vercel |
| NFR-06 | Security | OWASP-aligned auth: hashed passwords, signed httpOnly cookies, server-side RBAC, no secrets in code | §4.1, `docs/AUTH.md` |
| NFR-07 | Security | All traffic over TLS | Vercel HTTPS |
| NFR-08 | Security | Parameterised SQL only (no string-built user input) | All queries use `$n` placeholders |
| NFR-09 | Privacy | Collect only the personal data needed (name, work email, department); align with the Zambia Data Protection Act 2021 (purpose limitation, security safeguards, access control) | Minimal schema, RBAC, audit log |
| NFR-10 | Usability | Works at 360 px width with touch targets ≥ 40 px | Responsive Tailwind layout, mobile tab bar |
| NFR-11 | Accessibility | Semantic HTML, keyboard navigation (command palette, forms), aria-labels on icon buttons, sufficient contrast on a dark theme | Implemented |
| NFR-12 | Maintainability | Single TypeScript codebase, typed end to end, lint-clean, plainly commented for beginners | `tsc` and `eslint` pass |
| NFR-13 | Scalability | Stateless serverless functions; database scales independently | Vercel Functions + Neon autoscaling |
| NFR-14 | Portability | Configuration via environment variables only | `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `AUTH_SECRET` |
| NFR-15 | Cost | Runs on free or low-cost tiers | Vercel Hobby, Neon Free, Gemini Flash-Lite, OpenRouter free models |

---

## 6. Data requirements

### 6.1 Entities

**users**: `id`, `name`, `email` (unique, case-insensitive), `role` (employee | agent | manager), `department`, `title`, `password_hash`

**tickets**: one table for all four record types:
| Field | Purpose |
|---|---|
| `id`, `ref` | Internal id and human reference (INC-1042) |
| `type` | incident, request, change or problem |
| `title`, `description` | What happened / what is needed |
| `category`, `department` | Classification and fulfilling business unit |
| `priority`, `status` | P1–P4; lifecycle state |
| `requester_id`, `assignee_id`, `approver_id` | People involved |
| `problem_id` | Link from an incident to its problem |
| `channel` | web or mobile |
| `created_at`, `updated_at`, `due_at`, `resolved_at` | Timestamps (ms) and SLA deadline |
| `ai_summary`, `ai_source` | Nzeru's summary and which model produced it |
| `root_cause`, `workaround` | Problem fields |
| `change_type`, `risk`, `impl_plan`, `backout_plan`, `scheduled_at` | Change fields |
| `csat` | 1–5 satisfaction rating |

**comments**: `ticket_id`, `user_id` (null = Nzeru), `body`, `internal`, `created_at`

**events** (audit log): `ticket_id`, `user_id`, `action`, `created_at`

**kb_articles**: `title`, `category`, `body`, `keywords`, `views`, `deflections`

**ai_cache**: `key`, `value` (JSONB), `created_at`, `started_at` (generation lock)

### 6.2 Data lifecycle
- Tables are created automatically on first connection (idempotent `CREATE TABLE IF NOT EXISTS`).
- Demo data (9 users, ~100 tickets over 30 days, 2 problems, 6 changes, 9 KB articles) is seeded when the users table is empty; a manager can re-seed from the dashboard.
- Audit events are append-only from the application's perspective.

---

## 7. External interface requirements

### 7.1 User interfaces
| Screen | Route | Roles |
|---|---|---|
| Landing page | `/` | Public |
| Sign in | `/login` | Public |
| Dashboard | `/app` | All (role-aware) |
| Ticket queue | `/app/tickets` | All (employees: own only) |
| Raise ticket (with live AI triage and voice) | `/app/tickets/new` | All |
| Ticket detail (workflow, conversation, co-pilot, audit) | `/app/tickets/[id]` | All (scoped) |
| Change board | `/app/changes` | Agent, Manager |
| Problems and pattern detection | `/app/problems` | Agent, Manager |
| Help centre (Ask Nzeru, KB) | `/app/help` | All |
| SLA report | `/app/reports` | Agent, Manager |
| Public service status | `/status` | Public |

### 7.2 Application programming interface (REST/JSON)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/login` | Sign in, set session cookie | Public |
| POST | `/api/auth/logout` | Sign out | Public |
| GET | `/api/auth/me` | Current user | Signed in |
| GET | `/api/users` | Staff directory (no hashes) | Signed in |
| GET | `/api/tickets?type=&status=&q=&mine=&problem=` | List tickets (scoped by role) | Signed in |
| POST | `/api/tickets` | Create incident, request, change or problem (with `linkIds`) | Signed in |
| GET | `/api/tickets/:id` | Ticket + comments + events + linked incidents | Scoped |
| PATCH | `/api/tickets/:id` | Status, assignee, priority, category, RCA fields, CSAT, approve/reject | Role rules |
| POST | `/api/tickets/:id/comments` | Reply or internal note | Scoped |
| POST | `/api/tickets/:id/assist` | AI co-pilot / RCA / risk (by ticket type) | Agent, Manager |
| POST | `/api/triage` | AI triage + KB matches | Signed in |
| PUT | `/api/triage` | Record a KB deflection | Signed in |
| GET | `/api/kb?q=` | Knowledge base | Signed in |
| POST | `/api/kb/ask` | Self-help chat | Signed in |
| GET | `/api/stats` | Dashboard metrics and SLA report | Agent, Manager |
| GET | `/api/insights` | AI briefing (cached, background refresh) | Agent, Manager |
| GET | `/api/notifications` | Recent relevant activity | Signed in |
| GET | `/api/reports/export` | CSV download | Agent, Manager |
| GET | `/api/ai/status` | AI health (cached 10 min) | Signed in |
| POST | `/api/tickets/:id/affected` | "Me too" on an existing incident | Signed in |
| POST | `/api/tickets/:id/kb` | Nzeru writes and publishes a help article from a resolved ticket | Agent, Manager |
| GET | `/api/service-status` | Public per-service health | Public |
| POST | `/api/reset` | Re-seed demo data | Manager |

### 7.3 Software interfaces
| System | Purpose | Integration |
|---|---|---|
| **Neon Postgres** | System of record | `@neondatabase/serverless` over HTTPS; connection string `DATABASE_URL` injected by the Vercel ↔ Neon integration (created with `vercel integration add neon`) |
| **Google Gemini** | Primary LLM | OpenAI-compatible endpoint `POST https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, bearer `GEMINI_API_KEY`, models `gemini-3.5-flash-lite` → `gemini-3.5-flash`, `reasoning_effort = low` |
| **OpenRouter** | Backup LLM gateway | `POST https://openrouter.ai/api/v1/chat/completions`, bearer `OPENROUTER_API_KEY`, free models, `reasoning.effort = low` |
| **Vercel** | Hosting, CDN, environment secrets, background work (`after`) | Vercel CLI `vercel deploy --prod` |
| **Browser Speech API** | Voice dictation | `SpeechRecognition` / `webkitSpeechRecognition` |

### 7.4 AI behaviour specification
1. **Provider and model chain:** **Gemini** (`GEMINI_MODEL` if set → `gemini-3.5-flash-lite` → `gemini-3.5-flash`), then **OpenRouter** (`OPENROUTER_MODEL` if set → `nvidia/nemotron-3.5-lightning:free` → `openrouter/free` → `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` → `google/gemma-4-31b-it:free` → models discovered live), then the **rules engine**.
2. **Sequential calls** (one at a time, to conserve the free quota) within a time budget: triage 20 s, co-pilot 30 s, chat 30 s, background briefing 100 s.
3. **Validation:** responses must contain JSON of the requested shape; enums are checked; anything else triggers the fallback.
4. **Circuit breaker (per provider):** HTTP 401/403 (bad key) → skip that provider for 1 hour; OpenRouter "free-models-per-day" 429 → skip for 15 minutes; Gemini 429 → skip for 1 minute. The next provider is tried automatically.
5. **Rules fallback:** keyword-to-category mapping; urgency words set priority (e.g. *outage, customers, billing* → P1; *urgent, locked, can't work* → P2); KB best match for chat; statistics-based insights and prediction.
6. **Grounding:** the self-help chat is instructed to answer only from the KB; the co-pilot is given similar resolved tickets and KB content.
7. **Transparency:** every AI result shows the model used, or "offline mode".

---

## 8. End-to-end workflows

### 8.1 Incident or request
```
Employee types issue ─▶ Nzeru triage (type, category, priority, steps) + KB suggestions
   ├─ "This solved it" ─▶ deflection recorded, no ticket
   └─ Submit ─▶ ticket INC/REQ created, SLA deadline set, audit event
        ─▶ Agent assigns (Assigned) ─▶ Co-pilot diagnosis + reply draft ─▶ reply / internal notes
        ─▶ optional Escalate (priority ↑, deadline recalculated)
        ─▶ Resolved (resolved_at, SLA met or missed)
        ─▶ Employee rates 1–5 ─▶ Closed  (or re-opens ─▶ In progress)
```

### 8.2 Problem
```
≥3 similar incidents in 7 days ─▶ Pattern alert ─▶ Open problem & link incidents
   ─▶ Investigating ─▶ Nzeru RCA (root cause, workaround, prevention) ─▶ Known error ─▶ Resolved
```

### 8.3 Change
```
Agent raises RFC (type, risk, plan, back-out, schedule) ─▶ Submitted ─▶ In review
   ─▶ Nzeru risk assessment ─▶ Manager Approve │ Reject
   ─▶ Implementing ─▶ Completed ─▶ Closed
```

---

## 9. Traceability to the Challenge 4 brief

| Brief capability | Thandiza feature | Requirement IDs |
|---|---|---|
| Systematic approach to handling formal requests | Service request lifecycle, references, routing | SRM-01–06 |
| Request logging and tracking | Ticket creation, queue, live status | SRM-01, SRM-05, INC-11 |
| Categorisation and prioritisation | AI triage with override, categories mapped to departments | SRM-03, INC-03, AI-01 |
| Track requests, manage expectations | SLA countdowns, notifications, CSAT | SLA-03, COM-03, INC-09 |
| Coordinate fulfilment across IT, HR, Finance, customer service | Department routing, HR agent role, per-department SLA | SRM-03, SLA-06 |
| Role-based platform | Employee / Agent / Manager RBAC | AUTH-08, §4.13 |
| Robust incident identification and logging | Channel, requester, audit trail | INC-02, AUD-01 |
| Intelligent incident prioritisation and categorisation | Nzeru triage | AI-01 |
| Rapid incident diagnosis and escalation | Co-pilot, Escalate button | INC-05, INC-06, AI-02 |
| Effective incident resolution and recovery | Resolve, reply drafts, CSAT, re-open | INC-08, INC-09 |
| Post-incident analysis and continuous learning | Problem linking, RCA, pattern detection | INC-10, PRB-02, AI-03 |
| Raise request for change | RFC form | CHG-01 |
| Change categorisation | Standard / Normal / Emergency, risk | CHG-01 |
| Define change procedure (review, approval) | Workflow with CAB approval | CHG-02, CHG-03 |
| Change execution and closure | Implementing → Completed → Closed | CHG-02 |
| Change reporting and analysis | Board, dashboard, CSV, AI risk | CHG-04–07 |
| Problem identification | Pattern detection, manual problems | PRB-01, PRB-02 |
| Root cause analysis | RCA fields + AI RCA | PRB-04, PRB-05 |
| Automated insight generation | Nzeru briefing | AI-05 |
| Incident prediction | Next-week forecast | AI-06 |
| Self-help services | KB, Ask Nzeru, deflections | KB-01–04, AI-07 |
| Web and mobile version | Responsive UI, PWA, mobile tab bar, voice | UX-04, UX-05, SRM-07 |
| Improve SLA management for each customer | SLA engine and reports per priority and department | SLA-01–07, RPT-04 |
| Enhance communication and collaboration | Threads, internal notes, notifications | COM-01–03 |
| Streamline workload management | Workload chart, assignment, "assigned to me", command palette | RPT-03, INC-04, UX-03 |
| Improve reporting efficiency | SLA report, CSV, print, live dashboard | RPT-04–06 |

---

## 10. Deployment and environments

| Environment | URL | Database | Secrets |
|---|---|---|---|
| Local development | http://localhost:3000 | Neon (same project) | `.env.local` via `vercel env pull` (git-ignored) |
| Production | https://thandiza.vercel.app | Neon `thandiza-db` | Vercel encrypted env vars |

**Provisioning steps (as executed):**
1. `vercel link`: created project `thandiza`
2. `vercel integration add neon`: created the Neon Postgres database and injected `DATABASE_URL` into all environments
3. `vercel env add GEMINI_API_KEY`, `vercel env add OPENROUTER_API_KEY` and `vercel env add AUTH_SECRET` for production, preview and development
4. `vercel env pull .env.local`
5. `vercel deploy --prod`
6. Code pushed to `github.com/WazDevZm/infratel` (`master`)

---

## 11. Verification and test results

An automated end-to-end suite (32 core checks, extended to 34) exercises the live API exactly as the screens do. It was run against local development and against **production on Vercel with the Neon database**. All 32 checks passed in both.

| # | Check | Result |
|---|---|---|
| 1 | Wrong password rejected (401) | PASS |
| 2–5 | Login for employee ×2, agent, manager | PASS |
| 6 | Forged session cookie rejected | PASS |
| 7 | Users API hides password hashes | PASS |
| 8 | Employee blocked from operations stats (403) | PASS |
| 9 | Notifications feed | PASS |
| 10–11 | Employee creates ticket; AI or rules triage sets category, priority and SLA deadline | PASS |
| 12 | Another employee cannot view it (RBAC) | PASS |
| 13 | Employee cannot change priority (403) | PASS |
| 14 | Agent assigns to self → Assigned | PASS |
| 15 | Nzeru co-pilot diagnosis | PASS |
| 16 | Agent reply | PASS |
| 17 | Internal note hidden from employee | PASS |
| 18 | Agent resolves (resolved_at recorded) | PASS |
| 19 | Employee rates 5★ and closes | PASS |
| 20 | Audit trail recorded (≥ 5 events) | PASS |
| 21 | Agent raises change | PASS |
| 22 | Nzeru change risk assessment | PASS |
| 23 | Agent cannot approve change (403) | PASS |
| 24 | Manager approves change; approver recorded | PASS |
| 25 | Stats and SLA computation | PASS |
| 26–28 | Problem opened from pattern, incidents linked, Nzeru RCA | PASS |
| 29 | Ask Nzeru self-help chat | PASS |
| 30 | AI insights and prediction | PASS |
| 31 | CSV export | PASS |
| 32 | Unauthenticated access rejected | PASS |

With Gemini as the primary provider, live AI answers came from `gemini-3.5-flash-lite` / `gemini-3.5-flash` in roughly 2–9 s (triage ≈ 4 s, co-pilot ≈ 5 s, briefing ≈ 3 s). The suite was extended to 34 checks covering the features beyond the brief (§4.14). Static checks: TypeScript (`tsc --noEmit`) and ESLint pass with zero errors; `next build` succeeds.

---

## 12. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| OpenRouter free daily quota exhausted | AI features drop to offline rules | Circuit breaker + rules fallback; cached AI status and briefings; add US$10 OpenRouter credit (≈1,000 free requests/day) before the demo |
| Free models slow (5–60 s) | Waiting users | Time budgets, background briefing, instant rules answer |
| AI gives a wrong category or priority | Mis-routing | Validation, confidence display, user and agent override, audit trail |
| Demo data altered during judging | Confusing dashboards | Manager "Reset demo" |
| Shared demo password | Weak for real use | Demo-only; change `DEMO_PASSWORD` and re-seed, or add SSO (roadmap) |
| Hackathon time constraints | Incomplete integrations | Clear roadmap (§13) |

---

## 13. Roadmap (post-hackathon)

1. **Email-to-ticket and SMS/WhatsApp** intake and notifications (e.g. Africa's Talking for Zambian SMS)
2. **Single sign-on** with Microsoft Entra ID; password reset flow
3. **Asset management / CMDB**: link tickets to laptops, servers and tower sites
4. **SLA calendars**: business hours, public holidays in Zambia, pause-on-pending
5. **Customer portal** for Infratel's enterprise clients, with per-customer SLAs
6. **Native mobile apps** (Expo / React Native) with push notifications
7. **Semantic search** (embeddings) for KB and similar-ticket matching
8. **Approval chains** with multiple CAB members and change calendar clash detection
9. **Integrations:** Jira, ServiceNow import, ERP, Teams/Slack bots

---

## 14. Appendix: demo accounts

All demo accounts use the password **`Thandiza@2026`**. The full list with roles is in `docs/AUTH.md`. Main accounts:
- Employee: `mwila.banda@infratel.co.zm`
- Agent: `natasha.phiri@infratel.co.zm`
- Manager / Head of IT: `grace.zulu@infratel.co.zm`
