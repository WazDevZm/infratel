"use client";
// Bell with recent activity on my tickets. Polls every 30 seconds and
// remembers (in this browser) when you last opened it.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { api, timeAgo, useNow } from "@/lib/client";
import { Avatar } from "./ui";

type Note = { id: number; action: string; created_at: number; ticket_id: number; ref: string; title: string; user_name: string | null };
const SEEN_KEY = "thandiza_seen_at";

export function NotificationBell() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(() => {
    try { return Number(typeof window !== "undefined" && localStorage.getItem(SEEN_KEY)) || 0; } catch { return 0; }
  });
  const now = useNow();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => api<Note[]>("/api/notifications").then(setNotes).catch(() => {});
    const first = setTimeout(load, 0);
    const id = setInterval(load, 30_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const unread = notes.filter((n) => n.created_at > seenAt).length;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      const t = Date.now();
      setSeenAt(t);
      try { localStorage.setItem(SEEN_KEY, String(t)); } catch {}
    }
  }

  return (
    <div className="relative" ref={box}>
      <button onClick={toggle} className="relative grid h-9 w-9 place-items-center rounded-xl text-white/60 hover:bg-white/5 hover:text-white" aria-label="Notifications">
        <Bell size={18} />
        {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-copper px-1 text-[9px] font-bold text-[#07080f]">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="glass absolute right-0 top-11 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl shadow-2xl">
          <div className="border-b border-white/5 px-4 py-3 text-sm font-semibold text-white">Notifications</div>
          <div className="max-h-96 overflow-y-auto">
            {notes.length === 0 && <div className="px-4 py-8 text-center text-sm text-white/40">You&apos;re all caught up</div>}
            {notes.map((n) => (
              <Link key={n.id} href={`/app/tickets/${n.ticket_id}`} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-white/5">
                <Avatar name={n.user_name} size={28} />
                <div className="min-w-0 flex-1 text-xs">
                  <div className="text-white/80"><b className="text-white">{n.user_name ?? "Nzeru"}</b> · {n.action}</div>
                  <div className="mt-0.5 truncate text-white/45"><span className="font-mono">{n.ref}</span> {n.title}</div>
                  <div className="mt-0.5 text-white/30">{now ? timeAgo(n.created_at, now) : ""}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
