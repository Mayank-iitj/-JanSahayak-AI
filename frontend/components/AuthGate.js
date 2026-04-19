"use client";

import { signIn, useSession } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AuthGate({ children, title, description }) {
  const { status } = useSession();
  const pathname = usePathname();
  const callbackUrl = pathname || '/dashboard';

  if (status === 'loading') {
    return <div className="glass-panel rounded-[2rem] p-8 text-slate-200">Loading secure session...</div>;
  }

  if (status !== 'authenticated') {
    return (
      <div className="glass-panel mx-auto max-w-2xl rounded-[2rem] p-8 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-200/70">Google sign-in required</p>
        <h1 className="mt-4 text-3xl font-semibold text-white">{title || 'Continue with Google to use JanSahayak AI.'}</h1>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          {description || 'Authentication is handled only through Google OAuth. No manual login or password forms are available.'}
        </p>
        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl })}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 font-medium text-slate-950 transition hover:scale-[1.01]"
        >
          Login / Signup with Google
        </button>
        <div className="mt-4 text-sm text-slate-500">
          <Link href="/">Return to home</Link>
        </div>
      </div>
    );
  }

  return children;
}