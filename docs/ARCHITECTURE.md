# How Thandiza Works: An End-to-End Guide for Non-Technical Readers

*INFRATEL × UNZA iHub Hackathon 2026 · Challenge 4: Information Technology Service Management*

This guide explains, in plain language, what happens inside Thandiza from the moment someone reports a problem until it is fixed and reported on. You do not need to know how to program to follow it.

---

## 1. The one-minute summary

Thandiza is a **website that also works like a phone app**. Staff use it to ask for help: "my laptop won't start", "I need access to the finance drive", "my payslip is wrong". The IT, HR, Finance and Facilities teams use it to track and fix those requests.

An AI assistant called **Nzeru** (Nyanja for *wisdom*) reads every request. It works out what kind of problem it is and how urgent it is, suggests quick fixes, helps the support team write replies, spots problems that keep coming back, and writes short summaries for managers.

Everything is stored safely in an online database, so every person sees the same up-to-date information on any device.

---

## 2. The big picture: a restaurant analogy

Think of Thandiza as a restaurant:

| Restaurant | Thandiza | What it really is |
|---|---|---|
| **Dining room and menu**: what guests see and touch | **The screens** (landing page, dashboard, ticket forms) | The *frontend*: pages that run in your web browser |
| **Waiters**: take orders to the kitchen and bring food back | **The API** | The *backend*: small programs on Vercel's servers that receive requests from the screens |
| **The kitchen's recipe book and pantry**: where everything is kept | **The database** | **Neon Postgres**, an online database that stores every user, ticket, comment and log entry |
| **A consulting head chef** who gives expert advice | **Nzeru, the AI** | **Google Gemini** (main) with free **OpenRouter** models as backup |
| **The building and its utilities** | **Hosting** | **Vercel** runs the website and backend 24/7 on the internet |
| **The doorman checking reservations** | **Login and security** | Passwords, signed session cookies and role checks |

---

## 3. The architecture diagram

```
   ┌─────────────────────────────────────────────────────────────┐
   │                 PEOPLE (on a phone or laptop)               │
   │   Employee  ·  Service-desk agent  ·  Head of IT (manager)  │
   └──────────────────────────────┬──────────────────────────────┘
                                  │  opens https://thandiza.vercel.app
                                  ▼
   ┌─────────────────────────────────────────────────────────────┐
   │  1. FRONTEND (the screens): runs inside the web browser     │
   │     Landing page · Login · Dashboard · Tickets · Changes ·  │
   │     Problems · Help centre (Ask Nzeru) · Reports            │
   └──────────────────────────────┬──────────────────────────────┘
                                  │  "please save this ticket"  (HTTPS)
                                  ▼
   ┌─────────────────────────────────────────────────────────────┐
   │  2. BACKEND / API: runs on VERCEL's servers                 │
   │     • checks who you are (login cookie) and your role       │
   │     • applies the business rules (SLA deadlines, approvals) │
   │     • talks to the database and to the AI                   │
   └───────────────┬───────────────────────────────┬─────────────┘
                   │                               │
                   ▼                               ▼
   ┌───────────────────────────┐   ┌─────────────────────────────┐
   │ 3. DATABASE: NEON         │   │ 4. AI: NZERU                │
   │    Postgres (online)      │   │    Gemini first, OpenRouter │
   │    users, tickets,        │   │    as backup, plus a built- │
   │    comments, audit log,   │   │    in "offline brain"       │
   │    knowledge base         │   │    (rules) as a last resort │
   └───────────────────────────┘   └─────────────────────────────┘
```

All four parts are cloud services. Nothing needs to be installed on a server in an office, and the system is reachable from anywhere with internet.

---

## 4. Meet the people (roles)

Thandiza shows each person a different view depending on their **role**:

| Role | Example demo user | What they see and can do |
|---|---|---|
| **Employee** | Mwila Banda (Finance) | Raise tickets, chat with Nzeru for self-help, see **only their own** tickets, reply, rate the service and close the ticket |
| **Service-desk agent** | Natasha Phiri (IT) | See **all** tickets, assign and work them, use Nzeru's co-pilot, write internal notes, raise changes and problems, view dashboards and reports |
| **Manager (Head of IT)** | Grace Zulu | Everything agents can do, **plus** approve or reject changes and reset the demo data |

Login details for every demo user are in **`docs/AUTH.md`**.

---

## 5. A ticket's journey, end to end

Here is exactly what happens, step by step, when Mwila's VPN stops working.

### Step 1: Mwila opens Thandiza and signs in
1. Mwila visits the website on her phone. Vercel sends the screens to her browser.
2. She types her email and password. The browser sends them securely (encrypted HTTPS) to the backend.
3. The backend looks up Mwila in the **Neon database**. It does not compare her password as plain text: it scrambles what she typed in the same way it was scrambled when stored (a *hash*) and checks that the two scrambles match.
4. If they match, the backend gives the browser a **session cookie**, like a wristband at an event. The cookie carries a tamper-proof signature, so faking one is impossible. From now on, every click carries this wristband and the backend knows it's Mwila.

### Step 2: Self-help first (often no ticket is needed)
5. Mwila opens **Help centre → Ask Nzeru** and types "my VPN keeps dropping".
6. The backend finds the most relevant how-to guides in the **knowledge base** (stored in Neon) and sends them, with her question, to **Nzeru**.
7. Nzeru answers in plain steps using only the official guides. If that fixes it, the issue is solved without a ticket (a *deflection*, which the dashboard counts).

### Step 3: Raising a ticket, with AI triage
8. The fix didn't work, so she taps **Raise ticket** and types: "VPN keeps disconnecting when I work from home". On a phone she can also tap **Dictate** and speak.
9. About two seconds after she stops typing, the screen asks the backend for a **triage** (an assessment of what the problem is and how urgent it is). The backend sends her words to Nzeru, which replies with:
   - **Type:** Incident (something broke) or Request (I need something)
   - **Category:** e.g. *Network & VPN*, which also decides the **department** (IT)
   - **Priority:** P1 Critical, P2 High, P3 Medium or P4 Low, with its reason
   - **Quick fixes** to try right now, plus matching knowledge-base guides
10. Mwila can accept Nzeru's suggestions or change them, then press **Submit**.
11. The backend saves the ticket in Neon, gives it a reference number (e.g. **INC-1108**) and calculates the **SLA deadline** (the promised fix-by time) from the priority:

| Priority | Meaning | Must be resolved within |
|---|---|---|
| P1 | Critical (outage, customers or revenue affected) | 4 hours |
| P2 | High (someone can't work) | 8 hours |
| P3 | Medium | 24 hours |
| P4 | Low | 72 hours |

12. Every action is written to the **audit log** (who did what, when), which is never edited.

### Step 4: The agent works the ticket
13. Natasha (agent) sees INC-1108 appear in the **queue** with a live countdown, which turns copper when less than 2 hours are left and red when breached. The notifications bell also lights up.
14. She assigns it to herself. The status moves *New → Assigned*.
15. She presses **Diagnose with Nzeru**. The backend gathers the ticket, similar tickets resolved in the past and relevant guides, and asks Nzeru for:
    - the **likely cause**,
    - **step-by-step troubleshooting**,
    - a **ready-to-send reply** to Mwila.
16. Natasha clicks **Use this reply**, edits it if she wants, and sends it. She can also add **internal notes** that Mwila never sees.
17. If it's serious, she presses **Escalate**, which raises the priority and tightens the deadline.
18. Once it's fixed she sets the status to **Resolved**. The time is recorded and the system checks whether it met the SLA.

### Step 5: Mwila confirms and rates
19. Mwila sees "Is everything working now?" She gives ★★★★★, which closes the ticket and feeds the **customer-satisfaction (CSAT)** score. If it isn't fixed she can **re-open** it.

### Step 6: Learning from patterns (problem management)
20. Nzeru keeps watching. If **three or more similar incidents** arrive in a week (say, several VPN drops), the dashboard shows **"Nzeru spotted a pattern"**.
21. An agent clicks **Open problem & link**. A **Problem** record (e.g. PRB-1110) is created and the incidents are attached to it.
22. **Run root-cause analysis** asks Nzeru to read all the linked incidents and suggest the **root cause**, a **workaround**, and **preventive actions**. The agent records the final answer.

### Step 7: Fixing it permanently (change management)
23. The permanent fix ("update the VPN configuration") is risky, so the agent raises a **Change request** with a plan, a back-out plan, a risk level and a date.
24. **Assess change risk** asks Nzeru to review the plan like a change advisory board (CAB) member and flag missing safeguards.
25. Grace (manager) sees the change awaiting approval and presses **Approve** or **Reject**. Only managers can do this. It then moves through *Implementing → Completed*.

### Step 8: Managers see the whole picture
26. Grace's **dashboard** shows, refreshed every minute:
    - **SLA compliance %** (target 90%), open tickets, breaches, average fix time, satisfaction, tickets avoided through self-help
    - a 14-day volume chart, top categories, SLA by department, agent workload
    - the **Nzeru briefing**: a written summary of what matters right now, plus a prediction for next week
27. The **Reports** page produces a formal **SLA report** by priority and department, and can be **printed to PDF** or **exported to Excel (CSV)**.

---

## 6. Where the data lives (Neon database)

Neon is an online Postgres database: think of it as a set of very large, very safe spreadsheets. Thandiza uses six tables:

| Table | Like a spreadsheet of… | Examples of what's in it |
|---|---|---|
| `users` | Staff accounts | name, email, role, department, **password hash** (never the password itself) |
| `tickets` | Every incident, request, change and problem | reference, title, category, priority, status, SLA deadline, who raised it, who's fixing it, AI summary, root cause, change plan |
| `comments` | The conversation on each ticket | the message, who wrote it, whether it's an internal note |
| `events` | The audit trail | "Status → Resolved by Natasha at 14:02" |
| `kb_articles` | Self-help guides | title, steps, how often viewed, how many issues it solved |
| `ai_cache` | Nzeru's latest management briefing | so managers see it instantly |

The database was created and connected **through the Vercel command-line tool** (`vercel integration add neon`). Vercel automatically gives the app the secret connection address (`DATABASE_URL`), so the password to the database is never written in the code.

The first time the app starts on an empty database, it **creates the tables and fills them with realistic demo data**: 9 staff, about 100 tickets over 30 days, 2 problems, 6 changes and 9 guides. That's why the dashboards look alive immediately.

---

## 7. How the AI (Nzeru) works, and what happens when it can't

1. When Nzeru is needed, the backend writes a **careful set of instructions** (a *prompt*). For example: "You are the triage agent of an IT service desk at a Zambian telecom infrastructure company. Here are the allowed categories and priorities. Reply only in this exact format."
2. The prompt goes first to **Google Gemini** (Gemini 3.5 Flash-Lite), which usually answers in 2–5 seconds.
3. If Gemini is busy or unavailable, Nzeru automatically asks **OpenRouter**, a service that gives access to many **free models** such as NVIDIA Nemotron and Google Gemma, trying them one after another until one gives a usable answer, within a time limit.
4. The answer is **checked**: the category must be on the allowed list and the priority must be P1–P4. Anything odd is replaced with a safe value.
5. **If the AI is unavailable** (no internet, too busy, or the free daily allowance is used up), Nzeru switches to its **offline brain**: simple keyword rules ("VPN" → Network & VPN; "outage", "customers" → P1) and the best-matching guide. **The app never stops working.** The sidebar shows "Nzeru AI · Online" or "Offline mode (rules)", and every AI answer is labelled with which model (or "offline mode") produced it.
6. Management briefings take longer to write, so they are produced **in the background** and saved in the database. Managers see the latest briefing instantly, and a fresh one appears a few seconds later.

> **Good to know:** each AI provider has usage limits. Gemini's free tier allows a set number of requests per minute and per day. OpenRouter's free models have a small daily limit, which a US$10 credit raises to about 1,000 requests a day. Because Nzeru uses two providers plus the offline brain, a demo keeps working even if one provider hits its limit.

---

## 8. How Thandiza keeps things safe

| Risk | How it's handled |
|---|---|
| Someone steals the password list | Passwords are stored only as **salted scrypt hashes**, one-way scrambles that can't be turned back into passwords |
| Someone fakes being logged in | The session cookie is **signed** with a secret key only the server knows (`AUTH_SECRET`). Change one character and it's rejected. The cookie is **httpOnly**, so web-page scripts can't read it |
| An employee snoops on others | Every request is checked on the server: employees only get **their own** tickets and never internal notes |
| Unauthorised approvals | Only the **manager** role can approve or reject changes; dashboards and reports are staff-only |
| Secret keys leaking | The database address, AI key and signing secret live in **Vercel's encrypted environment variables** and in a local file excluded from GitHub, never in the code |
| Tampering with history | Every action is written to the **audit log** |
| Eavesdropping | All traffic is encrypted with **HTTPS**, provided automatically by Vercel |

---

## 9. How it gets onto the internet (deployment)

```
 Developer's laptop ──git push──▶  GitHub (WazDevZm/infratel)     ← the code's home
        │
        └──── vercel deploy --prod ──▶  Vercel builds the app and
                                         publishes https://thandiza.vercel.app
                                                │
                                                ├── reads secrets: DATABASE_URL, GEMINI_API_KEY, OPENROUTER_API_KEY, AUTH_SECRET
                                                ├── talks to ─▶ Neon Postgres
                                                └── talks to ─▶ Gemini / OpenRouter AI
```

1. The code is stored on **GitHub**.
2. The **Vercel CLI** command `vercel deploy --prod` uploads the code. Vercel builds it (turns it into fast, optimised files) and publishes it worldwide.
3. Vercel automatically hands the app its secrets and its connection to **Neon**.
4. If a deployment has a problem, Vercel can roll back to the previous version instantly.

---

## 10. Web and mobile

There is **one app** that rearranges itself for the screen size:
- On a **laptop**: a sidebar menu on the left and wide dashboards.
- On a **phone**: a floating tab bar at the bottom, large touch targets, voice dictation, and the option to **"Add to Home Screen"** so it opens like a native app (a *Progressive Web App*).

---

## 11. Extra conveniences

| Feature | What it does |
|---|---|
| **⌘K / Ctrl+K search** | Instantly jump to any page or find any ticket by number or words |
| **Notifications bell** | Shows recent activity on your tickets, checked every 30 seconds |
| **Live dashboard** | Numbers refresh every minute without reloading the page |
| **Voice dictation** | Speak your problem instead of typing it (Chrome, Edge, Safari) |
| **CSV export and print** | Take the SLA report into Excel or save it as a PDF |
| **Reset demo** | The manager can restore the original demo data before a presentation |
| **Smart auto-assignment** | New tickets go straight to the least-busy agent in the right department |
| **"Me too" duplicate detection** | While you type, Nzeru shows matching open incidents so you can join one instead of filing a duplicate |
| **Public status page** (`/status`) | Anyone can see whether VPN, email, servers and other services are working, before raising a ticket |
| **Self-writing help centre** | After a fix, one click asks Nzeru to write a help article so the next person can solve it alone |
| **Tabbed dashboard** | Overview, Performance and Queue/Approvals tabs keep each screen calm and focused |
| **Light & dark mode** | Tap the sun/moon button to switch themes. Your choice is remembered on that device |

---

## 12. Glossary

| Term | Plain meaning |
|---|---|
| **ITSM** | IT Service Management: the practice of running IT support as a reliable service |
| **Incident** | Something that broke and needs fixing |
| **Service request** | Asking for something (access, a laptop, a payslip correction) |
| **Problem** | The hidden cause behind several repeat incidents |
| **Change** | A planned modification to systems, which needs review and approval |
| **CAB** | Change Advisory Board: the people who approve risky changes (here, the manager) |
| **SLA** | Service Level Agreement: the promised time to fix something |
| **Triage** | Deciding what something is and how urgent it is |
| **CSAT** | Customer satisfaction score (1–5 stars) |
| **Frontend / backend** | The screens you see / the server-side logic you don't |
| **API** | The set of "doors" the screens use to talk to the backend |
| **Database** | Where all information is stored permanently |
| **Neon** | The online Postgres database service Thandiza uses |
| **Vercel** | The hosting service that runs Thandiza on the internet |
| **Gemini** | Google's AI models; Nzeru's main brain |
| **OpenRouter** | A gateway to many AI models; Thandiza uses its free models as a backup |
| **Prompt** | The instructions sent to the AI |
| **Hash** | A one-way scramble used to store passwords safely |
| **Cookie** | A small token your browser keeps to prove you're logged in |
| **PWA** | Progressive Web App: a website you can install on your phone like an app |
