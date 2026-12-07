"use client";
// ⌘K / Ctrl+K command palette: jump anywhere or find any ticket instantly.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CornerDownLeft, FileBarChart, GitPullRequestArrow, Inbox, LayoutDashboard, LifeBuoy, PlusCircle, Radar, Search, Ticket } from "lucide-react";
import { api, type SessionUser } from "@/lib/client";
import type { TicketRow } from "@/lib/queries";
import { PriorityBadge, StatusBadge } from "./ui";

type Item = { id: string; label: string; hint?: string; icon: typeof Search; href: string; ticket?: TicketRow };

const ACTIONS: (Item & { roles: string[] })[] = [
  { id: "new", label: "Raise a ticket", icon: PlusCircle, href: "/app/tickets/new", roles: ["employee", "agent", "manager"] },
  { id: "ask", label: "Ask Nzeru (self-help)", icon: LifeBuoy, href: "/app/help", roles: ["employee", "agent", "manager"] },
  { id: "dash", label: "Dashboard", icon: LayoutDashboard, href: "/app", roles: ["employee", "agent", "manager"] },
  { id: "queue", label: "Ticket queue", icon: Inbox, href: "/app/tickets", roles: ["employee", "agent", "manager"] },
  { id: "changes", label: "Change board", icon: GitPullRequestArrow, href: "/app/changes", roles: ["agent", "manager"] },
  { id: "problems", label: "Problems", icon: Radar, href: "/app/problems", roles: ["agent", "manager"] },
  { id: "reports", label: "SLA report", icon: FileBarChart, href: "/app/reports", roles: ["agent", "manager"] },
];

export function CommandPalette({ user, open, setOpen }: { user: SessionUser; open: boolean; setOpen: (o: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  // Global shortcut.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 10);
  }, [open]);

  // Search tickets as you type (debounced).
  useEffect(() => {
    if (!open || query.trim().length < 2) return;
    const id = setTimeout(() => {
      api<TicketRow[]>(`/api/tickets?type=incident,request,change,problem&q=${encodeURIComponent(query.trim())}`)
        .then((r) => setTickets(r.slice(0, 6)))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(id);
  }, [query, open]);

  const items = useMemo<Item[]>(() => {
    const term = query.toLowerCase();
    const actions = ACTIONS.filter((a) => a.roles.includes(user.role) && a.label.toLowerCase().includes(term));
    const found = query.trim().length >= 2
      ? tickets.map((t) => ({ id: `t${t.id}`, label: t.title, hint: t.ref, icon: Ticket, href: `/app/tickets/${t.id}`, ticket: t }))
      : [];
    return [...found, ...actions];
  }, [query, tickets, user.role]);

  function go(item: Item | undefined) {
    if (!item) return;
    setOpen(false);
    setQuery("");
    router.push(item.href);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="glass w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/5 px-4">
          <Search size={17} className="text-white/40" />
          <input
            ref={input}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === "Enter") go(items[active]);
            }}
            placeholder="Search tickets (INC-1042, VPN…) or jump to…"
            className="h-14 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
          />
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/50">ESC</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && <div className="px-3 py-8 text-center text-sm text-white/40">No results</div>}
          {items.map((it, i) => (
            <button
              key={it.id}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(it)}
              className={clsx("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm", i === active ? "bg-violet-brand/20 text-white" : "text-white/70")}
            >
              <it.icon size={16} className="shrink-0 text-white/45" />
              {it.hint && <span className="font-mono text-[11px] text-white/45">{it.hint}</span>}
              <span className="min-w-0 flex-1 truncate">{it.label}</span>
              {it.ticket && <><PriorityBadge p={it.ticket.priority} /><StatusBadge s={it.ticket.status} /></>}
              {i === active && <CornerDownLeft size={13} className="text-white/40" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
