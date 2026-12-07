"use client";
// The app "shell": sidebar on desktop, bottom tab bar on mobile,
// and a header showing who you are and whether Nzeru (AI) is online.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { LayoutDashboard, Inbox, PlusCircle, GitPullRequestArrow, Radar, LifeBuoy, LogOut, FileBarChart, Search, Activity } from "lucide-react";
import { Logo, NzeruMark } from "@/components/Logo";
import { CommandPalette } from "@/components/CommandPalette";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar } from "@/components/ui";
import { api, signOut, useUser } from "@/lib/client";

const NAV = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, roles: ["employee", "agent", "manager"] },
  { href: "/app/tickets", label: "Tickets", icon: Inbox, roles: ["employee", "agent", "manager"] },
  { href: "/app/tickets/new", label: "Raise ticket", icon: PlusCircle, roles: ["employee", "agent", "manager"] },
  { href: "/app/changes", label: "Changes", icon: GitPullRequestArrow, roles: ["agent", "manager"] },
  { href: "/app/problems", label: "Problems", icon: Radar, roles: ["agent", "manager"] },
  { href: "/app/help", label: "Help centre", icon: LifeBuoy, roles: ["employee", "agent", "manager"] },
  { href: "/app/reports", label: "Reports", icon: FileBarChart, roles: ["agent", "manager"] },
  { href: "/status", label: "Service status", icon: Activity, roles: ["employee", "agent", "manager"] },
];

type AiStatus = { ok: boolean; model?: string; error?: string };

function useAiStatus() {
  // Check once per browser tab, then remember the answer.
  const [s, setS] = useState<AiStatus | null>(() => {
    try {
      const cached = typeof window !== "undefined" ? sessionStorage.getItem("nzeru_status") : null;
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (s) return;
    api<AiStatus>("/api/ai/status").then((r) => {
      setS(r);
      try { sessionStorage.setItem("nzeru_status", JSON.stringify(r)); } catch {}
    }).catch(() => setS({ ok: false }));
  }, [s]);
  return s;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useUser();
  const router = useRouter();
  const path = usePathname();
  const ai = useAiStatus();
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);

  if (!user) return <div className="grid min-h-screen place-items-center"><NzeruMark size={40} /></div>;

  const items = NAV.filter((n) => n.roles.includes(user.role));
  const active = (href: string) => (href === "/app" ? path === "/app" : path === href || (path.startsWith(href + "/") && !items.some((i) => i.href !== href && path.startsWith(i.href) && i.href.length > href.length)));

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/5 bg-ink-900/60 p-4 lg:flex">
        <Link href="/" className="px-2 py-1"><Logo size={28} /></Link>
        <button onClick={() => setPalette(true)} className="mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white/45 hover:text-white">
          <Search size={15} /> Search… <kbd className="ml-auto rounded bg-white/10 px-1.5 text-[10px]">⌘K</kbd>
        </button>
        <nav className="mt-4 space-y-1">
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
                active(href) ? "bg-gradient-to-r from-violet-brand/25 to-violet-brand/5 text-white" : "text-white/55 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon size={17} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="card p-3 text-xs">
            <div className="flex items-center gap-2 font-medium text-white"><NzeruMark size={18} /> Nzeru AI</div>
            <div className="mt-1.5 flex items-center gap-1.5 text-white/50">
              <span className={clsx("h-1.5 w-1.5 rounded-full", ai === null ? "bg-white/30" : ai.ok ? "pulse-dot bg-mint" : "bg-copper")} />
              {ai === null ? "Connecting…" : ai.ok ? `Online · ${ai.model?.split("/").pop()}` : "Offline mode (rules)"}
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl p-2">
            <Avatar name={user.name} size={32} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm text-white">{user.name}</div>
              <div className="truncate text-[11px] capitalize text-white/40">{user.role} · {user.department}</div>
            </div>
            <button
              onClick={async () => { await signOut(); router.push("/login"); }}
              className="grid h-8 w-8 place-items-center rounded-lg text-white/40 hover:bg-white/5 hover:text-white"
              title="Switch user"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="glass sticky top-0 z-30 flex items-center justify-between border-x-0 border-t-0 px-4 py-3 lg:hidden">
          <Link href="/"><Logo size={26} /></Link>
          <div className="flex items-center gap-1">
            <span className={clsx("mr-1 h-2 w-2 rounded-full", ai?.ok ? "pulse-dot bg-mint" : "bg-copper")} title="Nzeru status" />
            <button onClick={() => setPalette(true)} className="grid h-9 w-9 place-items-center rounded-xl text-white/60" aria-label="Search"><Search size={18} /></button>
            <ThemeToggle />
            <NotificationBell />
            <button onClick={async () => { await signOut(); router.push("/login"); }} title="Switch user">
              <Avatar name={user.name} size={30} />
            </button>
          </div>
        </header>

        {/* Desktop top-right tools */}
        <div className="pointer-events-none sticky top-0 z-30 hidden justify-end px-8 pt-4 lg:flex">
          <div className="glass pointer-events-auto flex items-center gap-1 rounded-2xl p-1">
            <ThemeToggle />
            <NotificationBell />
          </div>
        </div>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:-mt-10 lg:px-8 lg:pb-10 lg:pt-4">{children}</main>
        <CommandPalette user={user} open={palette} setOpen={setPalette} />

        {/* Mobile bottom tab bar (floating) */}
        <nav className="glass fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-2xl px-1 py-1.5 lg:hidden">
          {items.slice(0, 5).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={clsx("flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px]", active(href) ? "text-white" : "text-white/45")}
            >
              <Icon size={19} className={clsx(active(href) && "text-violet-soft")} />
              {label.split(" ")[0]}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
