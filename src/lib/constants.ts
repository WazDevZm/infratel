// Shared constants used by both the browser (UI) and the server (API).

export type Role = "employee" | "agent" | "manager";
export type TicketType = "incident" | "request" | "change" | "problem";
export type Priority = "P1" | "P2" | "P3" | "P4";

export const TYPE_META: Record<TicketType, { label: string; prefix: string }> = {
  incident: { label: "Incident", prefix: "INC" },
  request: { label: "Service Request", prefix: "REQ" },
  change: { label: "Change", prefix: "CHG" },
  problem: { label: "Problem", prefix: "PRB" },
};

// SLA = how many hours the team has to resolve a ticket of this priority.
export const PRIORITY_META: Record<Priority, { label: string; slaHours: number; color: string }> = {
  P1: { label: "Critical", slaHours: 4, color: "#fb7185" },
  P2: { label: "High", slaHours: 8, color: "#ff8a3d" },
  P3: { label: "Medium", slaHours: 24, color: "#a594ff" },
  P4: { label: "Low", slaHours: 72, color: "#7dd3fc" },
};

// Categories are grouped by the department that fulfils them. This is what
// lets the desk handle HR / Finance / Facilities requests, not just IT.
export const CATEGORIES: { name: string; department: string }[] = [
  { name: "Hardware", department: "IT" },
  { name: "Software", department: "IT" },
  { name: "Network & VPN", department: "IT" },
  { name: "Email & Collaboration", department: "IT" },
  { name: "Access & Accounts", department: "IT" },
  { name: "Servers & Data Centre", department: "IT" },
  { name: "HR & Payroll", department: "HR" },
  { name: "Finance & Procurement", department: "Finance" },
  { name: "Facilities", department: "Facilities" },
  { name: "Customer Service", department: "Customer Service" },
];

export const DEPARTMENTS = ["IT", "HR", "Finance", "Facilities", "Customer Service"];

export function departmentFor(category: string) {
  return CATEGORIES.find((c) => c.name === category)?.department ?? "IT";
}

// Allowed statuses per ticket type (the workflow each one moves through).
export const STATUS_FLOW: Record<TicketType, string[]> = {
  incident: ["new", "assigned", "in_progress", "pending", "resolved", "closed"],
  request: ["new", "assigned", "in_progress", "pending", "resolved", "closed"],
  change: ["submitted", "in_review", "approved", "rejected", "implementing", "completed", "closed"],
  problem: ["open", "investigating", "known_error", "resolved"],
};

export const STATUS_LABEL: Record<string, string> = {
  new: "New",
  assigned: "Assigned",
  in_progress: "In progress",
  pending: "Pending user",
  resolved: "Resolved",
  closed: "Closed",
  submitted: "Submitted",
  in_review: "In review",
  approved: "Approved",
  rejected: "Rejected",
  implementing: "Implementing",
  completed: "Completed",
  open: "Open",
  investigating: "Investigating",
  known_error: "Known error",
};

export const DONE_STATUSES = ["resolved", "closed", "completed", "rejected"];

export const CHANGE_TYPES = ["Standard", "Normal", "Emergency"];
export const RISK_LEVELS = ["Low", "Medium", "High"];

export const AI_NAME = "Nzeru";
export const PRODUCT_NAME = "Thandiza";

// Seeded demo accounts. All start with the password in docs/AUTH.md.
export const DEMO_USERS = [
  { id: 1, name: "Mwila Banda", email: "mwila.banda@infratel.co.zm", role: "employee", department: "Finance", title: "Finance Analyst" },
  { id: 2, name: "Chanda Mulenga", email: "chanda.mulenga@infratel.co.zm", role: "employee", department: "HR", title: "HR Officer" },
  { id: 3, name: "Natasha Phiri", email: "natasha.phiri@infratel.co.zm", role: "agent", department: "IT", title: "Service Desk Engineer" },
  { id: 4, name: "Joseph Tembo", email: "joseph.tembo@infratel.co.zm", role: "agent", department: "IT", title: "Network Engineer" },
  { id: 5, name: "Grace Zulu", email: "grace.zulu@infratel.co.zm", role: "manager", department: "IT", title: "Head of IT Operations" },
  { id: 6, name: "Bwalya Mwansa", email: "bwalya.mwansa@infratel.co.zm", role: "employee", department: "Customer Service", title: "Customer Care Lead" },
  { id: 7, name: "Kondwani Lungu", email: "kondwani.lungu@infratel.co.zm", role: "employee", department: "Facilities", title: "Facilities Coordinator" },
  { id: 8, name: "Thandiwe Sakala", email: "thandiwe.sakala@infratel.co.zm", role: "agent", department: "HR", title: "HR Business Partner" },
  { id: 9, name: "Musonda Kapata", email: "musonda.kapata@infratel.co.zm", role: "employee", department: "Sales", title: "Account Manager" },
] as const;
