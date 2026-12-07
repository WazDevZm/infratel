"use client";
// The ticket queue with tabs, filters and search.
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { PlusCircle, Search } from "lucide-react";
import { useApi, useUser } from "@/lib/client";
import type { TicketRow } from "@/lib/queries";
import { TicketList } from "@/components/TicketList";
import { Button } from "@/components/ui";

const TYPES = [
  { key: "incident,request", label: "All" },
  { key: "incident", label: "Incidents" },
  { key: "request", label: "Requests" },
];
const STATUSES = [
  { key: "open", label: "Open" },
  { key: "done", label: "Resolved" },
  { key: "", label: "Everything" },
];

export default function Tickets() {
  const user = useUser();
  const [type, setType] = useState(TYPES[0].key);
  const [status, setStatus] = useState("open");
  const [mine, setMine] = useState(false);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");

  // Wait until the user stops typing before searching.
  useEffect(() => {
    const id = setTimeout(() => setQ(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  const params = new URLSearchParams({ type, status, ...(q ? { q } : {}), ...(mine ? { mine: "assigned" } : {}) });
  const { data, loading } = useApi<TicketRow[]>(`/api/tickets?${params}`);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{user?.role === "employee" ? "My tickets" : "Ticket queue"}</h1>
          <p className="mt-1 text-sm text-white/50">{data ? `${data.length} tickets` : "Loading…"}</p>
        </div>
        <Link href="/app/tickets/new"><Button><PlusCircle size={15} /> Raise ticket</Button></Link>
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
          {TYPES.map((t) => (
            <button key={t.key} onClick={() => setType(t.key)} className={clsx("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm", type === t.key ? "bg-ink-700 text-white" : "text-white/50 hover:text-white")}>{t.label}</button>
          ))}
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
          {STATUSES.map((t) => (
            <button key={t.key} onClick={() => setStatus(t.key)} className={clsx("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm", status === t.key ? "bg-ink-700 text-white" : "text-white/50 hover:text-white")}>{t.label}</button>
          ))}
        </div>
        {user?.role !== "employee" && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-white/60">
            <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="accent-violet-500" /> Assigned to me
          </label>
        )}
        <div className="relative md:ml-auto md:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
          <input className="input pl-9" placeholder="Search title or INC-…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <TicketList tickets={data} loading={loading} />
    </>
  );
}
