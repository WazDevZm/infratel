"use client";
// Browser-side helpers: who is logged in, calling the API, formatting time.
import { useEffect, useState, useSyncExternalStore } from "react";

export type SessionUser = { id: number; name: string; email: string; role: "employee" | "agent" | "manager"; department: string; title: string };

const KEY = "thandiza_user";
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function signOut() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  setSessionUser(null);
}

export function setSessionUser(u: SessionUser | null) {
  try {
    if (u) localStorage.setItem(KEY, JSON.stringify(u));
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

// Returns undefined while loading (server render), null when logged out.
export function useUser(): SessionUser | null | undefined {
  const raw = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => read() ?? "",
    () => undefined,
  );
  if (raw === undefined) return undefined;
  return raw ? (JSON.parse(raw) as SessionUser) : null;
}

// fetch() wrapper for our API. The session cookie is sent automatically.
export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    method: init.method ?? (init.json !== undefined ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
  });
  const data = await res.json().catch(() => ({}));
  // Session expired or missing: forget the cached user. The app shell
  // notices and sends the person back to the login page.
  if (res.status === 401 && !path.startsWith("/api/auth/")) setSessionUser(null);
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

// Simple data-loading hook: const { data, loading, reload, mutate } = useApi("/api/x")
// Keeps showing the previous data while a refresh is loading. `mutate`
// updates what is shown right away (e.g. with a save's response).
export function useApi<T>(path: string | null) {
  const [tick, setTick] = useState(0);
  const key = path ? `${path}#${tick}` : null;
  const [res, setRes] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null });
  useEffect(() => {
    if (!path || !key) return;
    let alive = true;
    api<T>(path)
      .then((data) => alive && setRes({ key, data, error: null }))
      .catch((e) => alive && setRes((r) => ({ key, data: r.data, error: e.message })));
    return () => {
      alive = false;
    };
  }, [path, key]);
  return {
    data: res.data,
    error: res.error,
    loading: res.key !== key,
    reload: () => setTick((t) => t + 1),
    mutate: (fn: (d: T) => T) => setRes((r) => (r.data ? { ...r, data: fn(r.data) } : r)),
  };
}

// A clock that ticks every 30s so SLA countdowns stay live.
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}

export function timeAgo(ms: number, now: number) {
  const s = Math.round((now - ms) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function duration(ms: number) {
  const abs = Math.abs(ms);
  const m = Math.round(abs / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.round(h / 24)}d`;
}

export function fmtDate(ms: number) {
  return new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
