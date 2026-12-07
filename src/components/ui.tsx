"use client";
// Small reusable building blocks for the app screens.
import clsx from "clsx";
import { PRIORITY_META, STATUS_LABEL, DONE_STATUSES, type Priority } from "@/lib/constants";
import { duration } from "@/lib/client";
import { NzeruMark } from "./Logo";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("card p-5", className)}>{children}</div>;
}

export function SectionTitle({ title, action, sub }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-white/45">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PriorityBadge({ p }: { p: string }) {
  const m = PRIORITY_META[p as Priority];
  if (!m) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ background: `${m.color}1f`, color: m.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
      {p} · {m.label}
    </span>
  );
}

const STATUS_STYLE: Record<string, string> = {
  new: "bg-sky-400/15 text-sky-300 light:text-sky-700",
  assigned: "bg-violet-brand/20 text-violet-soft",
  in_progress: "bg-amber-400/15 text-amber-300 light:text-amber-700",
  pending: "bg-white/10 text-white/70",
  resolved: "bg-mint/15 text-mint",
  closed: "bg-white/5 text-white/45",
  submitted: "bg-sky-400/15 text-sky-300 light:text-sky-700",
  in_review: "bg-amber-400/15 text-amber-300 light:text-amber-700",
  approved: "bg-mint/15 text-mint",
  rejected: "bg-rose-brand/15 text-rose-brand",
  implementing: "bg-violet-brand/20 text-violet-soft",
  completed: "bg-mint/15 text-mint",
  open: "bg-sky-400/15 text-sky-300 light:text-sky-700",
  investigating: "bg-amber-400/15 text-amber-300 light:text-amber-700",
  known_error: "bg-copper/15 text-copper",
};

export function StatusBadge({ s }: { s: string }) {
  return (
    <span className={clsx("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[s] ?? "bg-white/10")}>
      {STATUS_LABEL[s] ?? s}
    </span>
  );
}

// Shows time left before the SLA deadline (or how late it is).
export function SlaPill({ due, status, resolvedAt, now }: { due: number | null; status: string; resolvedAt?: number | null; now: number | null }) {
  if (!due || now === null) return <span className="text-xs text-white/30">—</span>;
  if (DONE_STATUSES.includes(status)) {
    const met = (resolvedAt ?? 0) <= due;
    return (
      <span className={clsx("text-[11px] font-medium", met ? "text-mint" : "text-rose-brand")}>
        {met ? "✓ SLA met" : "✕ SLA missed"}
      </span>
    );
  }
  const left = due - now;
  const tone = left < 0 ? "bg-rose-brand/15 text-rose-brand" : left < 2 * 3600_000 ? "bg-copper/15 text-copper" : "bg-mint/10 text-mint";
  return (
    <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px]", tone)}>
      {left < 0 ? `breached ${duration(left)}` : `${duration(left)} left`}
    </span>
  );
}

export function Avatar({ name, size = 28 }: { name?: string | null; size?: number }) {
  if (!name) return <NzeruMark size={size} />;
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const hue = [...name].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full text-[10px] font-semibold text-snow"
      style={{ width: size, height: size, background: `linear-gradient(135deg, hsl(${hue} 60% 45%), hsl(${(hue + 40) % 360} 60% 35%))` }}
    >
      {initials}
    </span>
  );
}

export function Stat({ label, value, hint, tone = "default", icon }: { label: string; value: React.ReactNode; hint?: string; tone?: "default" | "good" | "warn" | "bad"; icon?: React.ReactNode }) {
  const color = { default: "text-white", good: "text-mint", warn: "text-copper", bad: "text-rose-brand" }[tone];
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between text-xs text-white/50">
        {label}
        <span className="text-white/30">{icon}</span>
      </div>
      <div className={clsx("mt-2 text-2xl font-semibold tracking-tight", color)}>{value}</div>
      {hint && <div className="mt-1 text-[11px] text-white/40">{hint}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("shimmer rounded-lg", className)} />;
}

export function Button({
  variant = "primary", className, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "good" }) {
  return (
    <button
      {...props}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "btn-primary text-snow hover:brightness-110",
        variant === "ghost" && "border border-white/10 bg-white/5 text-white/80 hover:bg-white/10",
        variant === "danger" && "border border-rose-brand/30 bg-rose-brand/10 text-rose-brand hover:bg-rose-brand/20",
        variant === "good" && "border border-mint/30 bg-mint/10 text-mint hover:bg-mint/20",
        className,
      )}
    />
  );
}

export function AiTag({ source }: { source?: string | null }) {
  if (!source) return null;
  const isAi = source !== "rules" && source !== "Nzeru";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-brand/30 bg-violet-brand/10 px-2 py-0.5 text-[10px] text-violet-soft">
      <NzeruMark size={12} />
      {isAi ? `Nzeru · ${source.split("/").pop()}` : source === "rules" ? "Nzeru · offline mode" : "Nzeru"}
    </span>
  );
}

export function Empty({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <NzeruMark size={36} />
      <div className="mt-3 text-sm font-medium text-white/80">{title}</div>
      {sub && <div className="mt-1 text-xs text-white/40">{sub}</div>}
    </div>
  );
}
