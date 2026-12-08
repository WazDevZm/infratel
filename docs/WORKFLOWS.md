# How Thandiza Works: Roles and Workflows, End to End

> This guide explains, in plain language, **who uses Thandiza, what each person can do, and how every kind of ticket moves from start to finish**. It is written for managers, judges and new staff. No programming knowledge is needed.
>
> Live app: <https://thandiza.vercel.app> · Demo password for every account: `Thandiza@2026` (see the Auth document).

---

## 1. Thandiza in one page

Thandiza is **one help desk for the whole organisation**. Instead of sending requests by email, WhatsApp or phone, staff raise a **ticket** in Thandiza from a phone or laptop. **Nzeru**, the built-in AI assistant, reads the ticket, works out what it is about and how urgent it is, and the system hands it to the right person automatically.

```
 Employee describes the problem in their own words
        │
        ▼
 Nzeru suggests a self-help fix  ──► fixed? ──► done, no ticket needed
        │ not fixed
        ▼
 Nzeru sets category + priority  ──►  SLA deadline starts
        │
        ▼
 Auto-assigned to the least-busy agent in the right department
        │
        ▼
 Agent diagnoses (with Nzeru co-pilot), replies, resolves
        │
        ▼
 Employee rates the help (1–5 ★) and closes ── or re-opens if not fixed
        │
        ▼
 Manager sees it all: SLA %, workload, patterns, satisfaction, reports
```

**Four kinds of ticket**

| Kind | Reference | What it is | Example |
|---|---|---|---|
| **Incident** | `INC-…` | Something is broken or not working | "VPN keeps disconnecting" |
| **Service request** | `REQ-…` | Someone needs something new | "New laptop for a new starter", "Payslip query" |
| **Problem** | `PRB-…` | The hidden cause behind several repeated incidents | "Why does email sync keep failing?" |
| **Change** | `CHG-…` | A planned change to systems that needs approval first | "Update the firewall rules on Saturday night" |

**Departments served:** IT, HR, Finance, Facilities and Customer Service. The category picked for a ticket decides which department owns it:

| Category | Department |
|---|---|
| Hardware, Software, Network & VPN, Email & Collaboration, Access & Accounts, Servers & Data Centre | IT |
| HR & Payroll | HR |
| Finance & Procurement | Finance |
| Facilities | Facilities |
| Customer Service | Customer Service |

---

## 2. The three roles

| | **Employee** | **Agent** (support staff) | **Manager** (Head of IT) |
|---|---|---|---|
| Who | Anyone in the organisation | IT engineers, HR partners, other support staff | Head of IT Operations / service owner |
| Demo login | Mwila Banda, Chanda Mulenga, Bwalya Mwansa, Kondwani Lungu, Musonda Kapata | Natasha Phiri, Joseph Tembo (IT), Thandiwe Sakala (HR) | Grace Zulu |
| Main goal | Get help quickly | Fix tickets within the deadline | Keep service healthy and on time |

### What each role can see and do

| Action | Employee | Agent | Manager |
|---|:-:|:-:|:-:|
| Raise an incident or service request | ✅ | ✅ | ✅ |
| Ask Nzeru in the Help centre (self-help chat) | ✅ | ✅ | ✅ |
| Click "Me too" on an existing outage | ✅ | ✅ | ✅ |
| See the public Service status page | ✅ | ✅ | ✅ |
| See tickets | **Only their own** | All | All |
| Reply on a ticket | ✅ (own tickets) | ✅ | ✅ |
| See and write **internal notes** (hidden from employees) | ❌ | ✅ | ✅ |
| Rate a resolved ticket (1–5 ★), close it or re-open it | ✅ (own tickets) | ✅ | ✅ |
| Assign, re-prioritise, re-categorise, change status | ❌ | ✅ | ✅ |
| Use the Nzeru co-pilot (diagnosis + suggested reply) | ❌ | ✅ | ✅ |
| Turn a solved ticket into a Help-centre article | ❌ | ✅ | ✅ |
| Raise and work **problems** (root cause, workaround) | ❌ | ✅ | ✅ |
| Raise **change** requests | ❌ | ✅ | ✅ |
| **Approve or reject** changes (the CAB step) | ❌ | ❌ | ✅ |
| Dashboard with charts, Nzeru briefing, pattern alerts | Simple personal view | ✅ | ✅ |
| Reports and CSV export | ❌ | ✅ | ✅ |
| Reset the demo data | ❌ | ❌ | ✅ |

These rules are enforced **on the server**, not just hidden in the screens. Even if an employee typed a manager's link into the browser, the server would refuse.

### Menus each role sees

| Menu item | Employee | Agent | Manager |
|---|:-:|:-:|:-:|
| Dashboard | ✅ | ✅ | ✅ |
| Tickets | ✅ (mine) | ✅ | ✅ |
| Raise ticket | ✅ | ✅ | ✅ |
| Changes | | ✅ | ✅ |
| Problems | | ✅ | ✅ |
| Help centre | ✅ | ✅ | ✅ |
| Reports | | ✅ | ✅ |
| Service status | ✅ | ✅ | ✅ |

### What each role is notified about (the bell icon)

| Role | Notified about |
|---|---|
| Employee | Updates on **tickets they raised** |
| Agent | Updates on **tickets assigned to them** |
| Manager | Every **P1 (critical)** ticket, every **change waiting for approval**, and tickets assigned to them |

---

## 3. Priorities and deadlines (SLA)

Every incident and service request gets a **deadline** the moment it is created. The deadline depends on how urgent it is:

| Priority | Meaning | Must be resolved within | Example |
|---|---|---|---|
| **P1 · Critical** | Many people or customers affected, business stopped | **4 hours** | Billing system down for customers |
| **P2 · High** | A team is blocked or a key system is slow | **8 hours** | Shared drive unreachable for Finance |
| **P3 · Medium** | One person affected, a workaround exists | **24 hours** | Outlook keeps asking for a password |
| **P4 · Low** | Small request or question | **72 hours** | Request a second monitor |

- Nzeru suggests the priority; an agent or manager can change it. If they do, the deadline is **recalculated** and the audit trail records "P3 → P1 (escalated)".
- Tickets show a live countdown. Tickets close to or past their deadline are highlighted, and the manager dashboard shows the **SLA %** (how many tickets were fixed on time).
- Changes and problems are planned work, so they have no SLA countdown.

---

## 4. Workflow A: Incident or service request (the everyday flow)

**Status path:** `New → Assigned → In progress → Pending user → Resolved → Closed`

| Status | Meaning | Who moves it here |
|---|---|---|
| **New** | Just created, nobody owns it yet | System |
| **Assigned** | Given to an agent | System (auto-assign) or agent/manager |
| **In progress** | The agent is working on it | Agent |
| **Pending user** | Waiting for the employee to reply or test | Agent |
| **Resolved** | The agent believes it is fixed | Agent |
| **Closed** | The employee confirms, or it is finished | Employee or agent |

### Step by step

**Step 1: The employee describes the problem** (*Raise ticket*)
- Types a title and a description in their own words, on a phone or laptop. They can also **speak** using the microphone button.
- As soon as they finish typing, **Nzeru reads it** and shows, in about three seconds:
  - the **category** (e.g. Network & VPN) and therefore the department,
  - the **priority** (P1–P4) with a short reason,
  - a one-line **summary**,
  - **quick fixes** to try first,
  - matching **Help-centre articles**.
- The employee can accept Nzeru's suggestion or change it.

**Step 2: Self-help first (deflection)**
- If a suggested article solves it, the employee clicks **"This solved it"**. **No ticket is created**, and the article's "times it solved an issue" counter goes up. This saves agent time.

**Step 3: "Me too" (duplicate detection)**
- If other people have already reported the **same issue in the last 72 hours**, Thandiza shows those tickets. The employee can click **"Me too"** instead of raising a duplicate. The existing incident's history records "Reported as also affected (Finance)", so agents see how big the impact is.

**Step 4: The ticket is created**
- It gets a reference such as `INC-1042`, a **deadline** from its priority, and a full **audit trail** begins:
  - "Created ticket" (by the employee)
  - "Nzeru triaged as Network & VPN · P2 (gemini)"
- If the employee skipped the live suggestion, Nzeru triages the ticket at this moment instead.

**Step 5: Automatic assignment**
- Thandiza looks at all agents in the department that owns the category and picks the one with the **fewest open tickets**. The status becomes **Assigned** and the history records, for example, "Auto-assigned to Joseph Tembo (lowest workload in IT)".
- If a department has no agents yet (e.g. Facilities in the demo), the ticket goes to the least-busy **IT** agent so it is never left unowned.

**Step 6: The agent works the ticket**
- The agent opens it from **Tickets** or from the bell notification.
- They click **"Diagnose with Nzeru"**. The co-pilot reads the ticket and similar solved tickets and returns: the **likely cause**, **steps to fix**, and a **suggested reply** to the employee.
- **"Use this reply"** puts the draft into the reply box; the agent edits it and sends.
- Agents can also add **internal notes** that the employee never sees (e.g. "Checked firewall logs, nothing blocked").
- They move the status to **In progress**, or **Pending user** while waiting for the employee.
- They can **re-assign**, **escalate the priority** or **re-categorise** (which also moves the ticket to the right department). Every change is recorded.

**Step 7: Resolve**
- When it is fixed, the agent sets **Resolved**. The resolve time is recorded and counts towards the SLA %.
- Optional: **"Turn this fix into a help article"**. Nzeru drafts a short self-help article from the ticket, and once published it appears in the Help centre so the next person can fix it themselves (closing the loop back to Step 2).

**Step 8: The employee confirms**
- The employee sees the reply and rates the help **1–5 ★** (customer satisfaction).
- Then they either **Close** it, or **re-open** it (back to *In progress*) if it is not really fixed. Re-opening clears the resolved time so the ticket counts as open again.

---

## 5. Workflow B: Problem management (stopping repeat faults)

**Status path:** `Open → Investigating → Known error → Resolved`

An **incident** is one person's broken thing. A **problem** is the *reason* the same thing keeps breaking.

| Status | Meaning |
|---|---|
| **Open** | A repeated pattern was spotted |
| **Investigating** | Agents are looking for the root cause |
| **Known error** | The root cause and a workaround are documented |
| **Resolved** | The cause has been fixed permanently |

### Step by step

1. **Nzeru spots the pattern.** When **3 or more incidents in the same category** arrive within **7 days** and are not yet linked to a problem, a **pattern alert** appears on the agent and manager dashboards and the Problems page.
2. **An agent raises a problem** from the alert on the **Problems** page with one click. The related incidents are **linked** to it automatically ("Linked 4 incidents").
3. **Investigate.** The agent opens the problem and clicks *Diagnose with Nzeru*. Nzeru looks at all the linked incidents together and proposes a **root cause** and a **workaround**. **"Save as root cause & workaround"** stores them on the problem.
4. **Known error.** With the cause and workaround recorded, agents handling new incidents of the same kind can apply the workaround straight away.
5. **Fix for good.** If the permanent fix needs a system change, the agent raises a **change request** (Workflow C).
6. **Resolve** the problem once the change is done and the incidents stop.

---

## 6. Workflow C: Change management (safe changes with approval)

**Status path:** `Submitted → In review → Approved / Rejected → Implementing → Completed → Closed`

Changes to live systems are the biggest cause of outages, so every change needs a plan and **manager approval** first. The manager acts as the **CAB** (Change Advisory Board).

| Status | Meaning | Who |
|---|---|---|
| **Submitted** | Change request raised | Agent or manager |
| **In review** | Being looked at | Agent or manager |
| **Approved** | Allowed to go ahead | **Manager only** |
| **Rejected** | Not allowed (counts as finished) | **Manager only** |
| **Implementing** | Being carried out | Agent |
| **Completed** | Done successfully | Agent |
| **Closed** | Reviewed and filed | Agent or manager |

### Step by step

1. **An agent raises the change** with:
   - **Type**: *Standard* (routine, low risk), *Normal* (needs review) or *Emergency* (urgent fix),
   - **Risk**: Low, Medium or High,
   - **Implementation plan** (what will be done),
   - **Back-out plan** (how to undo it if it goes wrong),
   - **Scheduled date and time**.
2. The manager is notified on the bell ("change waiting for approval").
3. **The manager reviews** the plan and the risk, and clicks **Approve** or **Reject**. Thandiza records **who approved it and when**. An agent who tries to approve is refused by the server.
4. **Implement.** On the scheduled date the agent moves it to *Implementing* and then *Completed*.
5. **Close.** The change is filed. If it fixed a problem, the problem is resolved too.

---

## 7. How the roles work together: one complete story

> **Monday 08:10.** Mwila (Finance, **employee**) types on her phone: *"VPN keeps disconnecting when I work from home."*
> Nzeru: *Network & VPN · P3 · try reconnecting on another Wi-Fi, update FortiClient.* Neither works, so she submits **INC-1042**.
>
> **08:10.** Thandiza **auto-assigns** it to Joseph (IT **agent**, fewest open tickets). Deadline: 24 hours.
>
> **08:40.** Chanda (HR) and Bwalya (Customer Service) start to raise the same issue. Thandiza shows INC-1042 and they click **"Me too"**. Three departments are now affected.
>
> **09:00.** Joseph raises the priority to **P2**; the deadline is recalculated to 8 hours and the history shows "escalated". He clicks *Diagnose with Nzeru*, uses the suggested reply, and adds an internal note.
>
> **09:15.** By now 4 VPN incidents have arrived this week, so a **pattern alert** appears. Natasha (agent) raises **PRB-1050** with one click; the incidents are linked. Nzeru proposes the root cause: *an expired VPN gateway certificate*, plus a workaround. She saves it: **Known error**.
>
> **09:30.** Natasha raises **CHG-1051**: *Renew the VPN gateway certificate tonight*, type **Emergency**, risk **Medium**, with a back-out plan.
>
> **09:35.** Grace (**manager**) gets the bell alert, reads the plan and clicks **Approve**.
>
> **22:00.** The change is implemented and completed. Next morning Joseph resolves INC-1042 and turns it into a help article: *"VPN drops after a certificate update: what to do."*
>
> **Tuesday 08:05.** Mwila rates the fix **5 ★** and closes the ticket. Grace's dashboard shows the SLA met, the pattern closed and satisfaction up, and she exports the weekly report to CSV.

---

## 8. The manager's view: running the service

| Screen | What it tells the manager |
|---|---|
| **Dashboard** | Open tickets, **SLA %**, tickets breaching their deadline, average satisfaction, tickets by priority, category and department, and agent workload |
| **Nzeru briefing** | A short written summary: what is going wrong today, what is at risk, and what to do first. It refreshes automatically about every 10 minutes |
| **Pattern alerts** | Repeated incidents that should become problems |
| **Changes** | Changes waiting for approval, and upcoming scheduled changes |
| **Reports** | Trends over time, with a **CSV export** for Excel or Board packs |
| **Service status page** | What every employee sees: any **open P1 = outage**, any **open P2 = degraded**, otherwise operational |

---

## 9. What Nzeru (the AI) does in each workflow

| Where | What Nzeru does | Who benefits |
|---|---|---|
| Raise ticket | Suggests category, priority, summary and quick fixes | Employee |
| Help centre | Answers questions in a chat, using the help articles | Employee |
| Ticket co-pilot | Likely cause, fix steps, suggested reply | Agent |
| Help articles | Drafts a self-help article from a solved ticket | Agent → all employees |
| Problems | Proposes the root cause and workaround from linked incidents | Agent |
| Dashboard | Writes the daily briefing and flags patterns | Manager |

**If the AI is unavailable** (no internet, provider limits), Thandiza keeps working: a built-in rules engine still sorts tickets by keywords, and the rest of the help desk works normally. Staff are never blocked by the AI.

---

## 10. Every action is recorded (audit trail)

Each ticket keeps a timeline of **who did what, and when**. Nzeru's own actions are shown separately from people's. Typical entries:

| Entry | Recorded when |
|---|---|
| Created ticket / Raised change request | A ticket is created |
| Nzeru triaged as Network & VPN · P2 (gemini) | The AI sorts a ticket |
| Auto-assigned to Joseph Tembo (lowest workload in IT) | Automatic routing |
| Assigned to Natasha Phiri | Manual re-assignment |
| Status → In progress | Any status change |
| Priority P3 → P1 (escalated) | Priority change |
| Re-categorised to HR & Payroll | Category change (moves department) |
| Replied / Added internal note | Comments |
| Reported as also affected (Finance) | "Me too" |
| Linked 4 incidents / Linked to problem | Problem linking |
| Updated root cause / Updated workaround | Problem investigation |
| Approved change / Rejected change | Manager decision |
| Published help article "…" | Ticket turned into an article |
| Rated 5★ | Employee feedback |

This makes Thandiza ready for audits: every decision can be traced.

---

## 11. Try it yourself (5-minute demo)

| # | Log in as | Do this |
|---|---|---|
| 1 | **Mwila** (employee) `mwila.banda@infratel.co.zm` | *Raise ticket* → "VPN keeps disconnecting at home" → watch Nzeru → submit |
| 2 | **Natasha** (agent) `natasha.phiri@infratel.co.zm` | Open the ticket → *Diagnose with Nzeru* → *Use this reply* → send → *Resolved* |
| 3 | **Mwila** | Rate ★★★★★ → *Close* |
| 4 | **Natasha** | *Problems* → raise a problem from a pattern alert → *Diagnose* → save root cause |
| 5 | **Grace** (manager) `grace.zulu@infratel.co.zm` | Dashboard (SLA %, briefing) → *Changes* → **Approve** → *Reports* → export CSV |

Password for all accounts: `Thandiza@2026`.
