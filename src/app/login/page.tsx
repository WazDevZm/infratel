"use client";
// Sign in with email + password. Demo accounts can be filled in with one click
// (all credentials are listed in docs/AUTH.md).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Crown, Eye, EyeOff, Headset, Loader2, Lock, Mail, User } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar, Button } from "@/components/ui";
import { api, setSessionUser, type SessionUser } from "@/lib/client";
import { DEMO_USERS } from "@/lib/constants";

const DEMO_PASSWORD = "Thandiza@2026";

const ROLE_META = {
  employee: { label: "Employee", icon: User },
  agent: { label: "Service desk agent", icon: Headset },
  manager: { label: "Head of IT", icon: Crown },
} as const;

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e?: React.FormEvent, creds?: { email: string; password: string }) {
    e?.preventDefault();
    const body = creds ?? { email, password };
    setBusy(true);
    setError(null);
    try {
      const user = await api<SessionUser>("/api/auth/login", { json: body });
      setSessionUser(user);
      router.push("/app");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const featured = [DEMO_USERS[0], DEMO_USERS[2], DEMO_USERS[4]];

  return (
    <main className="relative grid min-h-screen place-items-center px-4 py-16">
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-[700px] -translate-x-1/2 rounded-full bg-violet-brand/20 blur-[120px]" />

      <ThemeToggle className="absolute right-4 top-4" />
      <div className="relative grid w-full max-w-4xl gap-6 md:grid-cols-[1fr_1.1fr]">
        <div className="card p-7">
          <Link href="/" className="block w-fit"><Logo size={32} /></Link>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight text-white">Welcome back</h1>
          <p className="mt-1 text-sm text-white/50">Sign in to the Infratel service desk.</p>

          <form onSubmit={signIn} className="mt-6 space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-white/60">Work email</span>
              <span className="relative block">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
                <input className="input pl-9" type="email" autoComplete="email" placeholder="you@infratel.co.zm" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-white/60">Password</span>
              <span className="relative block">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
                <input className="input pl-9 pr-10" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white" aria-label="Show password">
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </span>
            </label>
            {error && <p className="rounded-lg bg-rose-brand/10 px-3 py-2 text-sm text-rose-brand">{error}</p>}
            <Button className="w-full py-2.5" disabled={busy}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />} Sign in
            </Button>
          </form>
          <p className="mt-6 text-xs text-white/35">Sessions are protected with signed, httpOnly cookies. Passwords are stored as salted scrypt hashes.</p>
        </div>

        <div className="card p-7">
          <div className="text-sm font-semibold text-white">Demo accounts</div>
          <p className="mt-1 text-xs text-white/45">
            Click an account to sign in. Every demo password is <code className="rounded bg-white/10 px-1.5 py-0.5 text-copper">{DEMO_PASSWORD}</code>
          </p>
          <div className="mt-5 space-y-2.5">
            {featured.map((u) => {
              const meta = ROLE_META[u.role];
              return (
                <button
                  key={u.id}
                  disabled={busy}
                  onClick={() => { setEmail(u.email); setPassword(DEMO_PASSWORD); signIn(undefined, { email: u.email, password: DEMO_PASSWORD }); }}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-left transition hover:border-violet-brand/40 hover:bg-violet-brand/10"
                >
                  <Avatar name={u.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm text-white">{u.name}
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-white/55"><meta.icon size={10} /> {meta.label}</span>
                    </div>
                    <div className="truncate text-[11px] text-white/40">{u.email}</div>
                  </div>
                  <ArrowRight size={14} className="text-white/30 transition group-hover:translate-x-0.5 group-hover:text-white" />
                </button>
              );
            })}
          </div>
          <details className="mt-4 text-xs text-white/50">
            <summary className="cursor-pointer hover:text-white">More demo users ({DEMO_USERS.length - featured.length})</summary>
            <div className="mt-2 space-y-1">
              {DEMO_USERS.filter((u) => !featured.some((f) => f.id === u.id)).map((u) => (
                <button key={u.id} onClick={() => { setEmail(u.email); setPassword(DEMO_PASSWORD); }} className="flex w-full justify-between rounded-lg px-2 py-1.5 text-left hover:bg-white/5">
                  <span className="text-white/75">{u.name}</span><span className="capitalize text-white/35">{u.role}</span>
                </button>
              ))}
            </div>
          </details>
        </div>
      </div>
    </main>
  );
}
