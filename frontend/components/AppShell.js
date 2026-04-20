"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signIn, signOut, useSession } from 'next-auth/react';
import { ChevronRight, FileText, LayoutDashboard, Menu, Sparkles, ShieldCheck, History as HistoryIcon, BookOpen, Activity, BrainCircuit } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import AuthGate from './AuthGate';

const navLinks = [
  { href: '/', label: 'Home', icon: Sparkles },
  { href: '/schemes', label: 'Schemes', icon: BookOpen },
  { href: '/dashboard', label: 'Eligibility', icon: LayoutDashboard },
  { href: '/simplifier', label: 'Simplifier', icon: FileText },
  { href: '/ai-insights', label: 'AI Insights', icon: BrainCircuit },
  { href: '/history', label: 'History', icon: HistoryIcon },
  { href: '/status', label: 'Status', icon: Activity },
];

export default function AppShell({ children }) {
  const [theme, setTheme] = useState('dark');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const { status, data: session } = useSession();
  const isProtectedRoute = ['/dashboard', '/simplifier', '/history'].includes(pathname || '');
  const callbackUrl = pathname || '/dashboard';

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('jansahayak.theme');
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const nextTheme = savedTheme || systemTheme;
    setTheme(nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('jansahayak.theme', theme);
  }, [mounted, theme]);

  useEffect(() => {
    if (status === 'authenticated' && typeof window !== 'undefined') {
      const userEmail = session?.user?.email || '';
      if (userEmail) {
        window.localStorage.setItem('jansahayak.user', userEmail);
      }
    }

    if (status === 'unauthenticated' && typeof window !== 'undefined') {
      window.localStorage.removeItem('jansahayak.user');
    }
  }, [session, status]);

  const navClassName = useMemo(
    () =>
      'inline-flex items-center gap-2 rounded-full border border-white/8 px-4 py-2 text-sm font-medium text-slate-100 transition hover:border-cyan-400/35 hover:bg-cyan-400/8',
    [],
  );

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-fade opacity-40" />
      <div className="pointer-events-none absolute left-[-8rem] top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="pointer-events-none absolute right-[-6rem] top-40 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/65 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/20">
              <ShieldCheck size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200/80">JanSahayak AI</div>
              <div className="text-xs text-slate-400">Your rightful benefits, simplified</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 lg:flex">
            {navLinks.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className={navClassName}>
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} onToggle={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))} />
            {status === 'authenticated' ? (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.localStorage.removeItem('jansahayak.user');
                  }
                  signOut({ callbackUrl: '/' });
                }}
                className="hidden rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10 sm:inline-flex"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signIn('google', { callbackUrl })}
                className="hidden rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-sm font-medium text-slate-950 transition hover:scale-[1.01] sm:inline-flex"
              >
                Login / Signup with Google
              </button>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 p-3 text-slate-100 transition hover:bg-white/10 lg:hidden"
              aria-label="Toggle navigation"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="border-t border-white/10 bg-slate-950/95 px-4 pb-4 pt-2 lg:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-2">
              {navLinks.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-100 transition hover:bg-white/10"
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} />
                    {label}
                  </span>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      <main className="relative z-10 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {isProtectedRoute ? (
          <AuthGate
            title="Login / Signup with Google to continue."
            description="JanSahayak AI keeps authentication simple and secure. The product is available only through Google OAuth."
          >
            {children}
          </AuthGate>
        ) : (
          children
        )}
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-slate-950/55">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-slate-400 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>Production build for JanSahayak AI. Built for clarity, not clutter.</p>
          <p className="text-slate-500">Designed for Hindi, Hinglish, and English accessibility.</p>
        </div>
      </footer>

      <Link
        href="/ai-insights"
        className="fixed bottom-6 right-6 z-[70] inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/30 transition hover:scale-[1.02]"
      >
        <BrainCircuit size={16} />
        AI Insights
      </Link>
    </div>
  );
}