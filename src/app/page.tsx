// Landing page (the marketing site judges see first).
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, Zap, ShieldCheck, GitPullRequestArrow, Search, Timer, Smartphone, BookOpen,
  Sparkles, Bot, LineChart, Radar, MessageSquareText, Check, Building2, Users, Wallet, Wrench, Headphones,
} from "lucide-react";
import { FloatingNav } from "@/components/FloatingNav";
import { Logo, NzeruMark } from "@/components/Logo";

export default function Landing() {
  return (
    <main className="relative overflow-x-clip">
      <FloatingNav />

      {/* ───────────── Hero ───────────── */}
      <section className="relative px-4 pb-20 pt-32 sm:pt-40">
        <div className="bg-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-violet-brand/25 blur-[120px]" />
        <div className="pointer-events-none absolute right-[10%] top-40 h-64 w-64 rounded-full bg-copper/20 blur-[100px]" />

        <div className="relative mx-auto max-w-5xl text-center">
          <a
            href="#hackathon"
            className="glass mx-auto inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full px-3 py-1.5 text-xs text-white/75 transition hover:text-white"
          >
            <span className="rounded-full bg-copper/20 px-2 py-0.5 font-medium text-copper">Category</span>
            Information Technology Service Management
            <span className="hidden text-white/30 sm:inline">·</span>
            <span className="text-white/55">INFRATEL × UNZA iHub Hackathon 2026</span>
          </a>

          <h1 className="mx-auto mt-7 max-w-4xl text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl md:text-7xl">
            <span className="text-gradient">The service desk</span>
            <br />
            <span className="text-white">that triages itself.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/60 sm:text-lg">
            Thandiza turns every IT, HR and Finance request into a tracked, prioritised ticket in seconds.
            <span className="text-white/85"> Nzeru</span>, our AI agent, reads it, routes it and drafts the fix, so your team
            spends its time solving, not sorting.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login" className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-snow">
              Launch the live demo <ArrowRight size={16} />
            </Link>
            <a href="#how" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm text-white/80 hover:bg-white/10">
              See how it works
            </a>
          </div>
          <p className="mt-4 text-xs text-white/35">No sign-up needed: one-click demo accounts for Employee, Agent and Head of IT.</p>
        </div>

        {/* Product preview */}
        <div className="relative mx-auto mt-16 max-w-5xl">
          <div className="glow card overflow-hidden p-0">
            <div className="flex items-center gap-1.5 border-b border-white/5 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-brand/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-copper/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-mint/70" />
              <span className="ml-3 font-mono text-[11px] text-white/30">thandiza.app/app/tickets/new</span>
            </div>
            <div className="grid gap-0 md:grid-cols-[1.1fr_1fr]">
              <div className="space-y-4 border-b border-white/5 p-6 md:border-b-0 md:border-r">
                <div className="text-xs uppercase tracking-wider text-white/35">New ticket · from mobile</div>
                <div className="rounded-xl border border-white/10 bg-ink-950/60 p-4">
                  <div className="text-sm font-medium text-white">Billing portal down for enterprise clients</div>
                  <div className="mt-2 text-sm text-white/50">
                    Customers from 3 banks say the billing portal shows a 502 error since 08:10. Month-end invoices due today.
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  {["Ndola office", "Reported 2 min ago", "via Android"].map((t) => (
                    <span key={t} className="rounded-full bg-white/5 px-2.5 py-1 text-white/50">{t}</span>
                  ))}
                </div>
              </div>
              <div className="space-y-3 p-6">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <NzeruMark size={22} /> Nzeru triaged this in 2.1s
                </div>
                {[
                  ["Type", "Incident"],
                  ["Category", "Servers & Data Centre"],
                  ["Routed to", "IT · Infrastructure team"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-sm">
                    <span className="text-white/45">{k}</span>
                    <span className="text-white/90">{v}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-lg bg-rose-brand/10 px-3 py-2 text-sm">
                  <span className="text-white/45">Priority</span>
                  <span className="font-medium text-rose-brand">P1 · Critical · SLA 4h</span>
                </div>
                <div className="rounded-lg border border-violet-brand/25 bg-violet-brand/10 p-3 text-xs leading-relaxed text-violet-soft">
                  “Customer-facing outage affecting revenue at month-end. Escalating to on-call and linking to change CHG-1094 (SAN migration).”
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Strip ───────────── */}
      <section className="border-y border-white/5 bg-ink-900/50 px-4 py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm text-white/45">
          <span className="text-xs uppercase tracking-widest text-white/30">One desk for</span>
          {[
            [Wrench, "IT"], [Users, "HR"], [Wallet, "Finance"], [Building2, "Facilities"], [Headphones, "Customer Service"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Wrench;
            return (
              <span key={label as string} className="inline-flex items-center gap-2"><I size={16} /> {label as string}</span>
            );
          })}
        </div>
      </section>

      {/* ───────────── Problem ───────────── */}
      <section className="px-4 py-24">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-medium text-copper">The problem</p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Requests arrive by email, WhatsApp and phone calls. Someone has to sort every single one by hand.
          </h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["Manual triage", "Agents spend their first hour each morning reading, categorising and forwarding tickets instead of fixing them."],
              ["Invisible SLAs", "Nobody knows a P1 has breached until the customer escalates. Penalties and service credits follow."],
              ["The same fire, every week", "Ten VPN tickets get closed one at a time, but nobody spots that they all share one root cause."],
            ].map(([t, d], i) => (
              <div key={t} className="card p-6">
                <div className="font-mono text-xs text-white/30">0{i + 1}</div>
                <div className="mt-3 text-lg font-medium text-white">{t}</div>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Product / bento ───────────── */}
      <section id="product" className="scroll-mt-24 px-4 py-24">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-medium text-violet-soft">The product</p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            The whole ITIL lifecycle, built for a phone first.
          </h2>
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <Feature className="md:col-span-4" icon={Zap} title="Incident management"
              text="Log, prioritise, escalate and resolve with live SLA timers. Every action is written to an audit trail, and roles decide who sees what." />
            <Feature className="md:col-span-2" icon={Timer} title="SLA engine"
              text="P1 in 4h, P2 in 8h. Countdowns turn copper, then red, before anyone has to ask." />
            <Feature className="md:col-span-2" icon={Search} title="Service requests"
              text="Laptops, access, payslips and POs, routed to IT, HR, Finance or Facilities automatically." />
            <Feature className="md:col-span-2" icon={GitPullRequestArrow} title="Change management"
              text="Request → review → CAB approval → implement → close, with risk ratings and back-out plans." />
            <Feature className="md:col-span-2" icon={Radar} title="Problem management"
              text="Group recurring incidents into a problem, then record the root cause and workaround." />
            <Feature className="md:col-span-3" icon={Smartphone} title="Web + mobile"
              text="One responsive app you can install on Android and iPhone home screens. Raise, track and approve from anywhere." />
            <Feature className="md:col-span-3" icon={BookOpen} title="Self-help centre"
              text="A knowledge base plus an AI chat answers common questions before they become tickets." />
          </div>
        </div>
      </section>

      {/* ───────────── Nzeru ───────────── */}
      <section id="nzeru" className="relative scroll-mt-24 px-4 py-24">
        <div className="pointer-events-none absolute left-0 top-1/3 h-80 w-80 rounded-full bg-violet-brand/20 blur-[120px]" />
        <div className="relative mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-brand/30 bg-violet-brand/10 px-3 py-1 text-xs text-violet-soft">
              <NzeruMark size={16} /> Meet Nzeru
            </div>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              An AI teammate that never sleeps through a P1.
            </h2>
            <p className="mt-4 text-white/55">
              <em>Nzeru</em> means <span className="text-white/85">“wisdom”</span> in Nyanja, and <em>Thandiza</em> means
              <span className="text-white/85"> “help”</span>. Nzeru runs on open models through OpenRouter and works alongside your
              team at every step of a ticket.
            </p>
            <div className="mt-8 space-y-3">
              {[
                [Sparkles, "Auto-triage", "Type, category, priority and team, set while you type."],
                [Bot, "Agent co-pilot", "Likely cause, troubleshooting steps and a reply ready to send."],
                [Radar, "Pattern detection", "Notices clusters of incidents and suggests opening a problem record."],
                [LineChart, "Insights & prediction", "Plain-English briefings and next week's incident forecast."],
                [MessageSquareText, "Self-help chat", "Answers from the knowledge base, so fewer tickets get raised."],
              ].map(([Icon, t, d]) => {
                const I = Icon as typeof Sparkles;
                return (
                  <div key={t as string} className="flex gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-violet-soft"><I size={16} /></span>
                    <div>
                      <div className="text-sm font-medium text-white">{t as string}</div>
                      <div className="text-sm text-white/50">{d as string}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card animate-float space-y-3 p-5">
            <div className="text-xs uppercase tracking-wider text-white/35">Ask Nzeru</div>
            <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-violet-brand px-4 py-2.5 text-sm text-snow">
              My VPN keeps dropping when I work from home 😩
            </div>
            <div className="flex gap-2">
              <NzeruMark size={26} />
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white/5 px-4 py-3 text-sm leading-relaxed text-white/80">
                That&apos;s a known issue this week. Try this:
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-white/65">
                  <li>Update FortiClient from Software Centre</li>
                  <li>Switch the protocol from IPsec to <b className="text-white">SSL</b></li>
                  <li>Turn off Wi-Fi power saving</li>
                </ol>
                <div className="mt-3 text-xs text-white/40">Still dropping? I&apos;ll raise a ticket for you.</div>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <span className="rounded-full bg-mint/10 px-3 py-1 text-xs text-mint">✓ That fixed it</span>
              <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-white/50">Raise a ticket</span>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── How it works ───────────── */}
      <section id="how" className="scroll-mt-24 px-4 py-24">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-medium text-copper">How it works</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">From “it’s broken” to “it’s fixed” in four steps.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {[
              ["Report", "An employee describes the issue on web or mobile. Nzeru suggests self-help first."],
              ["Triage", "Nzeru sets type, category, priority and SLA, then routes the ticket to the right team."],
              ["Resolve", "The agent works the ticket with Nzeru's co-pilot. Managers approve any changes."],
              ["Learn", "Recurring incidents become problems with root causes. Dashboards track SLA."],
            ].map(([t, d], i) => (
              <div key={t} className="relative card p-5">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet-brand to-copper text-sm font-semibold text-snow">{i + 1}</div>
                <div className="mt-4 font-medium text-white">{t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-white/50">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Hackathon ───────────── */}
      <section id="hackathon" className="scroll-mt-24 px-4 py-24">
        <div className="mx-auto max-w-5xl">
          <div className="card overflow-hidden p-0">
            <div className="grid md:grid-cols-[320px_1fr]">
              <div className="flex flex-col items-center justify-center gap-5 bg-[#0d2a8a] p-8">
                <Image src="/brand/ihub-logo.png" alt="iHub — powered by Infratel and the University of Zambia" width={448} height={324} className="w-56 rounded-lg" />
                <div className="text-center text-xs text-white/70">INFRATEL × UNZA iHub Hackathon 2026</div>
              </div>
              <div className="p-8">
                <span className="inline-flex rounded-full bg-copper/15 px-3 py-1 text-xs font-medium text-copper">
                  Challenge 4 · Category
                </span>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Information Technology Service Management</h2>
                <p className="mt-3 text-sm leading-relaxed text-white/55">
                  Thandiza is our entry for the ITSM challenge: an ICT service desk tool on web and mobile that improves SLA
                  management, collaboration with clients and staff workload. Every capability in the brief maps to a working feature:
                </p>
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  {[
                    "Service request logging, tracking & routing",
                    "Role-based incident management",
                    "AI prioritisation & categorisation",
                    "Escalation, resolution & post-incident review",
                    "Change requests with review & approval",
                    "Problem identification & root cause analysis",
                    "Automated insights & incident prediction",
                    "Self-help services",
                    "SLA management per department",
                    "Web + mobile (installable app)",
                  ].map((t) => (
                    <div key={t} className="flex items-start gap-2 text-sm text-white/75">
                      <Check size={16} className="mt-0.5 shrink-0 text-mint" /> {t}
                    </div>
                  ))}
                </div>
                <div className="mt-7 text-xs font-medium uppercase tracking-wider text-copper">Beyond the brief</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    "Smart auto-assignment by workload",
                    "Duplicate detection · “Me too”",
                    "Public service status page",
                    "AI writes help articles from fixes",
                    "Change risk AI review",
                    "Voice dictation",
                    "⌘K command palette",
                    "Live notifications",
                    "CSV & PDF SLA reports",
                    "Light & dark mode",
                    "Tabbed, clutter-free dashboard",
                    "Gemini + OpenRouter AI with offline fallback",
                  ].map((t) => (
                    <span key={t} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── CTA ───────────── */}
      <section className="px-4 pb-24 pt-8">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-brand/30 via-ink-800 to-copper/20 px-6 py-16 text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">Stop sorting. Start solving.</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/60">Open the demo as an employee, an agent or the Head of IT and watch Nzeru work.</p>
          <Link href="/login" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-ink-950 hover:bg-white/90">
            Launch the live demo <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/5 px-4 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-xs text-white/40 sm:flex-row">
          <Logo size={22} />
          <div className="flex items-center gap-2"><ShieldCheck size={14} /> Built for the INFRATEL × UNZA iHub Hackathon 2026 · ITSM</div>
        </div>
      </footer>
    </main>
  );
}

function Feature({ icon: Icon, title, text, className }: { icon: typeof Zap; title: string; text: string; className?: string }) {
  return (
    <div className={`card group p-6 transition hover:border-violet-brand/30 ${className ?? ""}`}>
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-brand/25 to-copper/15 text-violet-soft transition group-hover:scale-105">
        <Icon size={18} />
      </span>
      <div className="mt-5 text-base font-medium text-white">{title}</div>
      <p className="mt-1.5 text-sm leading-relaxed text-white/50">{text}</p>
    </div>
  );
}
