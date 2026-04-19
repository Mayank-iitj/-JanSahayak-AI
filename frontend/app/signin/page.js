"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useSession } from 'next-auth/react';
import { Chrome, ShieldCheck } from 'lucide-react';

export default function SignInPage() {
  const router = useRouter();
  const { status } = useSession();
  const [callbackUrl, setCallbackUrl] = useState('/dashboard');

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const callback = new URLSearchParams(window.location.search).get('callbackUrl');
    if (callback) {
      setCallbackUrl(callback);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(callbackUrl);
    }
  }, [callbackUrl, router, status]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center">
      <div className="glass-panel w-full rounded-[2rem] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950">
          <ShieldCheck size={22} strokeWidth={2.4} />
        </div>
        <p className="mt-4 text-xs uppercase tracking-[0.25em] text-cyan-200/70">Google OAuth</p>
        <h1 className="mt-4 text-3xl font-semibold text-white">Login / Signup with Google</h1>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          JanSahayak AI uses Google-only authentication. There is no manual account creation and no password form.
        </p>
        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl })}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3 font-medium text-slate-950 transition hover:scale-[1.01]"
        >
          <Chrome size={18} />
          Continue with Google
        </button>
      </div>
    </div>
  );
}