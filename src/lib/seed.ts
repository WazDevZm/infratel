// Fills a fresh database with realistic demo data (users, ~90 tickets over
// the last 30 days, problems, changes and knowledge-base articles) so the
// dashboards look alive during the pitch. Visit /api/reset to start over.
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { DEMO_USERS, departmentFor, PRIORITY_META, TYPE_META, type Priority, type TicketType } from "./constants";
import { DEMO_PASSWORD, hashPassword } from "./auth";

// Small deterministic random generator so the demo data is the same every time.
function rng(seedValue: number) {
  let a = seedValue;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


type Tpl = { type: TicketType; title: string; desc: string; category: string; priority: Priority };

const TEMPLATES: Tpl[] = [
  { type: "incident", title: "VPN keeps disconnecting", desc: "FortiClient drops every 10 minutes when working from home.", category: "Network & VPN", priority: "P2" },
  { type: "incident", title: "Cannot connect to VPN from Ndola office", desc: "Authentication timeout on VPN since this morning.", category: "Network & VPN", priority: "P2" },
  { type: "incident", title: "Wi-Fi very slow on 3rd floor", desc: "Pages take a minute to load, video calls freeze.", category: "Network & VPN", priority: "P3" },
  { type: "incident", title: "Outlook not syncing emails", desc: "Inbox stuck since yesterday, new emails not appearing.", category: "Email & Collaboration", priority: "P3" },
  { type: "incident", title: "Teams calls dropping", desc: "Microsoft Teams meetings disconnect after a few minutes.", category: "Email & Collaboration", priority: "P3" },
  { type: "incident", title: "Laptop won't power on", desc: "Dell Latitude shows no lights after charging overnight.", category: "Hardware", priority: "P2" },
  { type: "incident", title: "Printer on 2nd floor jammed", desc: "HP LaserJet shows paper jam error, cannot clear it.", category: "Hardware", priority: "P4" },
  { type: "incident", title: "Printer driver error after update", desc: "Print jobs fail with 'driver unavailable' after Windows update.", category: "Hardware", priority: "P3" },
  { type: "incident", title: "Account locked out", desc: "Too many failed password attempts, cannot log in.", category: "Access & Accounts", priority: "P2" },
  { type: "incident", title: "ERP system very slow", desc: "Sage ERP takes minutes to post journals, month-end at risk.", category: "Software", priority: "P2" },
  { type: "incident", title: "Billing server unreachable", desc: "Customer billing portal returning 502 errors.", category: "Servers & Data Centre", priority: "P1" },
  { type: "incident", title: "Data centre rack temperature alarm", desc: "Rack B4 temperature sensor reading 38°C.", category: "Servers & Data Centre", priority: "P1" },
  { type: "incident", title: "Excel crashes when opening macros", desc: "Finance report workbook crashes Excel on open.", category: "Software", priority: "P3" },
  { type: "incident", title: "Air conditioning broken in boardroom", desc: "Boardroom AC blowing warm air.", category: "Facilities", priority: "P4" },
  { type: "incident", title: "Customer portal login failing", desc: "Multiple enterprise customers report they cannot log in.", category: "Customer Service", priority: "P1" },
  { type: "request", title: "New laptop for new hire", desc: "New analyst starting Monday needs a laptop with Office.", category: "Hardware", priority: "P3" },
  { type: "request", title: "Access to shared Finance drive", desc: "Please grant read/write to \\\\fs01\\finance.", category: "Access & Accounts", priority: "P3" },
  { type: "request", title: "Install Power BI Desktop", desc: "Need Power BI for monthly reporting.", category: "Software", priority: "P4" },
  { type: "request", title: "Reset MFA device", desc: "Got a new phone, need to re-register authenticator.", category: "Access & Accounts", priority: "P3" },
  { type: "request", title: "Payslip query for November", desc: "Overtime not reflected on my November payslip.", category: "HR & Payroll", priority: "P3" },
  { type: "request", title: "Leave balance correction", desc: "System shows 4 days but I should have 9 days.", category: "HR & Payroll", priority: "P4" },
  { type: "request", title: "Purchase order approval", desc: "PO for 20 UPS units needs approval this week.", category: "Finance & Procurement", priority: "P3" },
  { type: "request", title: "Expense claim reimbursement", desc: "Travel claim to Kitwe not yet reimbursed.", category: "Finance & Procurement", priority: "P4" },
  { type: "request", title: "Book data centre tour for client", desc: "Enterprise client wants a tour of the Tier III facility.", category: "Customer Service", priority: "P3" },
  { type: "request", title: "Access card for new staff", desc: "New staff member needs building access card.", category: "Facilities", priority: "P4" },
  { type: "request", title: "New email distribution list", desc: "Create list for the Enterprise Sales team.", category: "Email & Collaboration", priority: "P4" },
];

const KB = [
  ["Fix VPN disconnects (FortiClient)", "Network & VPN", "1. Update FortiClient to the latest version from the Software Centre.\n2. Switch the VPN protocol from IPsec to SSL in settings.\n3. Disable Wi-Fi power saving: Device Manager → Network adapter → Power Management → untick 'Allow the computer to turn off this device'.\n4. If it still drops, raise an incident and attach the FortiClient log.", "vpn forticlient disconnect drop remote home tunnel"],
  ["Unlock your account / reset password", "Access & Accounts", "Accounts unlock automatically after 15 minutes. To reset now: go to https://passwordreset.local, verify with your phone, choose a new password (12+ chars). Your new password works on Wi-Fi, email and VPN within 5 minutes.", "password locked lockout reset login account sign in"],
  ["Outlook not syncing", "Email & Collaboration", "1. Check the status bar says 'Connected to Microsoft Exchange'.\n2. File → Account Settings → Repair.\n3. Close Outlook, delete the .ost file in %LOCALAPPDATA%\\Microsoft\\Outlook and reopen (it will rebuild).", "outlook email sync inbox mail stuck"],
  ["Clear a printer paper jam", "Hardware", "Open tray 2 and the rear door, pull paper gently in the direction of travel. Never use metal objects. Power-cycle the printer. If 'driver unavailable' shows, reinstall the driver from Software Centre → 'HP Universal Print Driver'.", "printer jam paper print driver hp"],
  ["Set up MFA on a new phone", "Access & Accounts", "Install Microsoft Authenticator, then visit https://aka.ms/mysecurityinfo from your laptop and choose 'Add sign-in method'. If you no longer have your old phone, raise a 'Reset MFA device' request.", "mfa authenticator phone 2fa two factor"],
  ["Slow Wi-Fi troubleshooting", "Network & VPN", "Forget the network and reconnect to 'Corp-5G' (not 'Corp-Guest'). Move closer to an access point. Run speedtest.local — under 20 Mbps, raise an incident with your floor and desk number.", "wifi wireless slow internet speed"],
  ["Check your leave balance and payslips", "HR & Payroll", "Log in to the HR self-service portal → My Leave. Payslips are under My Pay → Payslips. Corrections are processed by HR within 3 working days.", "leave payslip salary overtime hr balance"],
  ["Submit an expense claim", "Finance & Procurement", "Use the Finance portal → Expenses → New claim. Attach receipts as PDF. Claims approved by the 20th are paid in the same month.", "expense claim reimbursement travel receipt"],
  ["Request new software", "Software", "Most approved software (Power BI, Adobe Reader, Zoom) installs itself from Software Centre. For licensed software raise a Service Request with business justification.", "install software power bi licence application"],
];

const CHANGES = [
  { title: "Upgrade core firewall firmware to 7.4", category: "Network & VPN", ct: "Normal", risk: "High", status: "in_review", plan: "Fail over to secondary firewall, upgrade primary, verify, fail back.", backout: "Restore firmware snapshot 7.2.8.", days: 3 },
  { title: "Migrate billing database to new SAN", category: "Servers & Data Centre", ct: "Normal", risk: "High", status: "approved", plan: "Live storage vMotion during maintenance window Sat 22:00.", backout: "vMotion back to old datastore.", days: 5 },
  { title: "Patch Tuesday: Windows server updates", category: "Servers & Data Centre", ct: "Standard", risk: "Low", status: "completed", plan: "WSUS rollout to 42 servers in 3 waves.", backout: "Uninstall KB via WSUS.", days: -6 },
  { title: "Emergency: replace failed UPS in rack B4", category: "Servers & Data Centre", ct: "Emergency", risk: "Medium", status: "implementing", plan: "Hot-swap UPS module with spare.", backout: "Run rack on PDU bypass.", days: 0 },
  { title: "Roll out new VPN client configuration", category: "Network & VPN", ct: "Normal", risk: "Medium", status: "submitted", plan: "Push SSL-VPN profile via Intune to pilot group, then all staff.", backout: "Re-push previous IPsec profile.", days: 7 },
  { title: "Add 3 new HR onboarding forms to portal", category: "HR & Payroll", ct: "Standard", risk: "Low", status: "closed", plan: "Publish forms in HR portal CMS.", backout: "Unpublish forms.", days: -12 },
];

type Row = Record<string, unknown>;

// Builds one "INSERT … VALUES (…), (…)" statement for many rows.
// Rows use explicit ids + ON CONFLICT DO NOTHING so seeding twice is harmless.
function bulkInsert(sql: NeonQueryFunction<false, false>, table: string, rows: Row[]) {
  const cols = Object.keys(rows[0]);
  const params: unknown[] = [];
  const values = rows.map((r) => `(${cols.map((c) => { params.push(r[c] ?? null); return `$${params.length}`; }).join(", ")})`);
  return sql.query(`INSERT INTO ${table} (${cols.join(", ")}) VALUES ${values.join(", ")} ON CONFLICT (id) DO NOTHING`, params);
}

export async function seed(sql: NeonQueryFunction<false, false>) {
  const rand = rng(2026);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const now = Date.now();
  const H = 3600_000;

  const passwordHash = hashPassword(DEMO_PASSWORD);
  const users: Row[] = DEMO_USERS.map((u) => ({ ...u, password_hash: passwordHash }));

  const kb: Row[] = KB.map(([title, category, body, keywords], i) => ({
    id: i + 1, title, category, body, keywords, views: 40 + Math.floor(rand() * 400), deflections: Math.floor(rand() * 60),
  }));

  const tickets: Row[] = [];
  const events: Row[] = [];
  const comments: Row[] = [];
  const event = (ticket_id: number, user_id: number | null, action: string, created_at: number) =>
    events.push({ id: events.length + 1, ticket_id, user_id, action, created_at });

  const requesters = [1, 2, 6, 7, 9];
  const itAgents = [3, 4];
  const vpnIncidents: number[] = [];
  const printerIncidents: number[] = [];

  // ~90 incidents and requests spread across the last 30 days, more recent = more open.
  for (let i = 0; i < 90; i++) {
    const id = tickets.length + 1;
    const tpl = pick(TEMPLATES);
    const ageH = Math.pow(rand(), 1.4) * 30 * 24; // skew towards recent
    const created = now - ageH * H;
    const dept = departmentFor(tpl.category);
    const assignee = dept === "HR" ? 8 : dept === "IT" ? pick(itAgents) : pick([3, 8]);
    const sla = PRIORITY_META[tpl.priority].slaHours;

    let status: string;
    let resolved: number | null = null;
    if (ageH > 72 || (ageH > sla && rand() < 0.85)) {
      // resolved — most within SLA, some late
      const took = sla * (rand() < 0.86 ? 0.2 + rand() * 0.75 : 1.1 + rand() * 1.5);
      resolved = Math.min(created + took * H, now - 0.5 * H);
      status = rand() < 0.6 ? "closed" : "resolved";
    } else {
      status = pick(["new", "assigned", "in_progress", "in_progress", "pending"]);
    }
    tickets.push({
      id, ref: `${TYPE_META[tpl.type].prefix}-${1000 + id}`, type: tpl.type, title: tpl.title, description: tpl.desc,
      category: tpl.category, department: dept, priority: tpl.priority, status,
      requester_id: pick(requesters), assignee_id: status === "new" ? null : assignee,
      channel: rand() < 0.38 ? "mobile" : "web",
      created_at: created, updated_at: resolved ?? created + 0.3 * H, due_at: created + sla * H, resolved_at: resolved,
      ai_summary: `${tpl.type === "incident" ? "Incident" : "Request"} in ${tpl.category}; suggested ${tpl.priority} (${PRIORITY_META[tpl.priority].label}).`,
      ai_source: "Nzeru", csat: resolved ? 3 + Math.floor(rand() * 3) : null,
    });
    event(id, null, `Nzeru triaged as ${tpl.category} · ${tpl.priority}`, created + 2000);
    if (status !== "new") event(id, 5, "Assigned ticket", created + 0.2 * H);
    if (resolved) {
      comments.push({ id: comments.length + 1, ticket_id: id, user_id: assignee, body: "Issue resolved — please confirm everything works on your side.", internal: false, created_at: resolved });
      event(id, assignee, "Status → Resolved", resolved);
    }
    if (tpl.title.includes("VPN") && ageH < 10 * 24) vpnIncidents.push(id);
    if (tpl.title.toLowerCase().includes("printer")) printerIncidents.push(id);
  }

  // Problems: groups of related incidents with a root cause.
  const problems = [
    { title: "Recurring VPN disconnections for remote staff", cat: "Network & VPN", pr: "P2" as Priority, st: "investigating",
      rc: "Suspected: IPsec tunnels dropped by ISP NAT timeout after 600s of idle keep-alive.", wa: "Switch FortiClient to SSL-VPN mode (KB: Fix VPN disconnects).", inc: vpnIncidents, agent: 4 },
    { title: "Printer driver failures after Windows update", cat: "Hardware", pr: "P3" as Priority, st: "known_error",
      rc: "Windows KB5034 update replaced the HP Universal Print Driver with an incompatible version.", wa: "Reinstall HP UPD 7.1 from Software Centre.", inc: printerIncidents, agent: 3 },
  ];
  for (const p of problems) {
    const id = tickets.length + 1;
    const created = now - 6 * 24 * H;
    tickets.push({
      id, ref: `PRB-${1000 + id}`, type: "problem", title: p.title, description: `Detected by Nzeru: ${p.inc.length} related incidents.`,
      category: p.cat, department: "IT", priority: p.pr, status: p.st, requester_id: 5, assignee_id: p.agent,
      created_at: created, updated_at: now - 3 * H, due_at: created + 7 * 24 * H, root_cause: p.rc, workaround: p.wa, ai_source: "Nzeru",
    });
    for (const inc of p.inc) tickets[inc - 1].problem_id = id;
    event(id, null, `Nzeru detected a pattern across ${p.inc.length} incidents`, created);
  }

  // Changes moving through the approval workflow.
  for (const c of CHANGES) {
    const id = tickets.length + 1;
    const created = now - (Math.abs(c.days) + 4) * 24 * H;
    const done = ["completed", "closed"].includes(c.status);
    tickets.push({
      id, ref: `CHG-${1000 + id}`, type: "change", title: c.title, description: c.plan, category: c.category,
      department: departmentFor(c.category), priority: c.risk === "High" ? "P2" : c.risk === "Medium" ? "P3" : "P4",
      status: c.status, requester_id: 4, assignee_id: 4, created_at: created, updated_at: now - 5 * H,
      change_type: c.ct, risk: c.risk, impl_plan: c.plan, backout_plan: c.backout, scheduled_at: now + c.days * 24 * H,
      approver_id: ["approved", "implementing", "completed", "closed"].includes(c.status) ? 5 : null,
      resolved_at: done ? now + c.days * 24 * H : null,
    });
    event(id, 4, "Raised change request", created);
    if (c.status !== "submitted") event(id, 5, "Moved to review", created + 3 * H);
  }

  // Every row must have the same columns for a bulk insert.
  const allCols = [...new Set(tickets.flatMap(Object.keys))];
  const ticketRows = tickets.map((t) => Object.fromEntries(allCols.map((c) => [c, t[c] ?? (c === "channel" ? "web" : null)])));
  // Incidents point at problems inserted later in the list, so insert
  // everything first and set the problem links afterwards.
  const links = ticketRows.filter((t) => t.problem_id).map((t) => [t.id, t.problem_id]);
  for (const t of ticketRows) t.problem_id = null;

  await sql.transaction([
    bulkInsert(sql, "users", users),
    bulkInsert(sql, "kb_articles", kb),
    bulkInsert(sql, "tickets", ticketRows),
    bulkInsert(sql, "comments", comments),
    bulkInsert(sql, "events", events),
    ...links.map(([id, pid]) => sql.query("UPDATE tickets SET problem_id = $1 WHERE id = $2", [pid, id])),
    // Explicit ids were used, so move each table's id counter past them.
    ...["users", "kb_articles", "tickets", "comments", "events"].map((t) =>
      sql.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), (SELECT MAX(id) FROM ${t}))`),
    ),
  ]);
}
