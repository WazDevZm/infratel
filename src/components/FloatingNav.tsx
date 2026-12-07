"use client";
// The floating, glassy navigation pill on the landing page.
// It tightens up and gets more opaque once you scroll.
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "#product", label: "Product" },
  { href: "#nzeru", label: "Nzeru AI" },
  { href: "#how", label: "How it works" },
  { href: "#hackathon", label: "Hackathon" },
  { href: "/status", label: "Status" },
];

export function FloatingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed inset-x-0 top-3 z-50 flex justify-center px-4 sm:top-5">
      {/* On scroll the bar only tightens a little, so labels always fit on one line. */}
      <nav
        className={clsx(
          "glass flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-full transition-all duration-300",
          scrolled ? "max-w-[56rem] py-1.5 pl-4 pr-1.5 shadow-2xl shadow-black/30" : "max-w-5xl py-2.5 pl-5 pr-2.5",
        )}
      >
        <Link href="/" aria-label="Thandiza home" className="shrink-0">
          <Logo size={28} />
        </Link>
        <div className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="rounded-full px-3 py-1.5 text-sm text-white/65 transition hover:bg-white/5 hover:text-white">
              {l.label}
            </a>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggle className="hidden rounded-full sm:grid" />
          <Link href="/login" className="hidden rounded-full px-3 py-1.5 text-sm text-white/70 hover:text-white sm:block">
            Sign in
          </Link>
          <Link href="/login" className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-snow">
            Try the demo <ArrowRight size={14} className="hidden sm:block" />
          </Link>
          <button className="grid h-9 w-9 place-items-center rounded-full text-white/70 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="glass absolute right-4 top-16 w-[min(20rem,calc(100%-2rem))] rounded-2xl bg-ink-900/95 p-2 shadow-2xl shadow-black/40 sm:top-[4.5rem] lg:hidden">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm text-white/80 hover:bg-white/5">
              {l.label}
            </a>
          ))}
          <div className="mt-1 flex items-center justify-between border-t border-white/5 px-4 pt-2 sm:hidden">
            <Link href="/login" onClick={() => setOpen(false)} className="py-2 text-sm text-white/80">Sign in</Link>
            <ThemeToggle className="rounded-full" />
          </div>
        </div>
      )}
    </div>
  );
}
