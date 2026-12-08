# Thandiza: the AI service desk

**INFRATEL × UNZA iHub Hackathon 2026 · Challenge 4 · Information Technology Service Management**

Thandiza (*"help"* in Nyanja) is an AI-first IT service desk for web and mobile. **Nzeru** (*"wisdom"*), its AI agent, triages every ticket, helps agents diagnose and reply, spots recurring problems, assesses change risk and writes management briefings.

- **Live app:** https://thandiza.vercel.app
- **Demo logins:** see [`docs/AUTH.md`](docs/AUTH.md). All passwords are `Thandiza@2026`.
- **How it works (non-technical guide):** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Technical architecture (engineers):** [`docs/TECHNICAL-ARCHITECTURE.md`](docs/TECHNICAL-ARCHITECTURE.md) · [PDF](docs/Thandiza-Technical-Architecture.pdf)
- **Roles & workflows, end to end:** [`docs/WORKFLOWS.md`](docs/WORKFLOWS.md) · [PDF](docs/Thandiza-Roles-and-Workflows.pdf)
- **Requirements specification (PDF):** [`docs/Thandiza-Requirements.pdf`](docs/Thandiza-Requirements.pdf)

## Features

| ITSM area | What Thandiza does |
|-----------|--------------------|
| Service requests | Log, categorise, prioritise and route requests to IT, HR, Finance, Facilities and Customer Service |
| Incidents | Role-based queue, live SLA timers, escalation, internal notes, resolution, CSAT rating, full audit trail |
| Changes | Request → CAB review → manager approval/rejection → implement → close, with risk and back-out plans |
| Problems | Link repeat incidents, record root cause and workaround |
| AI (Nzeru) | Auto-triage while you type · agent co-pilot (diagnosis + reply draft) · root-cause analysis · change risk assessment · pattern detection · executive briefing and prediction · self-help chat |
| Self-help | Knowledge base and "Ask Nzeru" chat; tickets avoided are counted |
| Reporting | Executive dashboard, SLA report by priority and department, CSV export, print to PDF |
| Mobile | Responsive design, bottom tab bar, installable PWA, voice dictation |
| Productivity | ⌘K command palette, notifications bell, live-refreshing tabbed dashboard |
| Beyond the brief | Smart auto-assignment, "Me too" duplicate detection, public status page (`/status`), AI-written help articles from resolved tickets, light & dark mode |

## Tech stack

- **Next.js 16** (App Router): one project for both the screens and the API
- **Neon Postgres**, created and connected through the **Vercel CLI** (`vercel integration add neon`)
- **Google Gemini** for AI (primary), **OpenRouter** free models as backup, rules engine as last resort
- **Tailwind CSS 4**, Recharts, lucide icons
- Hosted on **Vercel**

## Run it locally

```bash
npm install
vercel link                     # link to the Vercel project
vercel env pull .env.local      # downloads DATABASE_URL, GEMINI_API_KEY, OPENROUTER_API_KEY, AUTH_SECRET
npm run dev                     # http://localhost:3000
```

The first request creates the tables and loads realistic demo data automatically.
To start over, sign in as Grace Zulu (Head of IT) and press **Reset demo** on the dashboard.

## Deploy

```bash
vercel deploy --prod
```

## Environment variables

| Name | Purpose |
|------|---------|
| `DATABASE_URL` | Neon Postgres connection (set by the Neon integration) |
| `GEMINI_API_KEY` | Nzeru's primary AI (Google Gemini) |
| `GEMINI_MODEL` | *(optional)* Gemini model to try first |
| `OPENROUTER_API_KEY` | Backup AI through OpenRouter free models |
| `OPENROUTER_MODEL` | *(optional)* preferred model id to try first |
| `AUTH_SECRET` | Signs login session cookies |

## Project layout

```
src/
  app/
    page.tsx              landing page
    login/                sign-in
    app/                  the service desk (dashboard, tickets, changes, problems, help, reports)
    api/                  backend endpoints (tickets, triage, AI co-pilot, stats, insights, auth…)
  components/             UI building blocks (shell, charts, command palette, logo…)
  lib/
    db.ts                 Neon connection + schema
    seed.ts               demo data
    ai.ts                 Nzeru: OpenRouter calls + offline rules
    auth.ts               password hashing + signed sessions
    stats.ts              SLA and dashboard maths
docs/                     requirements, architecture guide, auth credentials
```
