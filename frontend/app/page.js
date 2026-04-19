 "use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, FileText, ShieldCheck, Sparkles, Smartphone, Globe2, Radar, Chrome } from 'lucide-react';

const highlights = [
  { title: 'AI scheme eligibility', copy: 'Reasoned results with scores, benefits, and application steps.', icon: Radar },
  { title: 'Document simplifier', copy: 'Upload a PDF or paste text to get a clear, plain-language version.', icon: FileText },
  { title: 'Resilient access', copy: 'Built to stay useful when network quality is weak.', icon: Smartphone },
  { title: 'Multilingual by design', copy: 'Hindi, Hinglish, and English outputs that feel human, not robotic.', icon: Globe2 },
];

const steps = [
  'Tell JanSahayak AI your age, income, occupation, and state.',
  'The engine ranks the most relevant schemes with a score and explanation.',
  'Upload a legal or welfare document and get an instant plain-language breakdown.',
];

export default function HomePage() {
  return (
    <div className="space-y-24 pb-8 pt-4">
      <section className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-100"
          >
            <Sparkles size={15} />
            Google-only civic benefits assistant
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.65 }}>
            <h1 className="max-w-3xl text-balance font-[family-name:var(--font-display)] text-5xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Access government benefits with AI.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
              JanSahayak AI helps citizens discover schemes they can actually use, understand documents in simple language, and keep working even on low connectivity.
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.65 }} className="flex flex-col gap-3 sm:flex-row">
            <Link href="/signin" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3.5 font-medium text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:scale-[1.01]">
              Login / Signup with Google <Chrome size={18} />
            </Link>
            <Link href="/simplifier" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/5 px-6 py-3.5 font-medium text-white transition hover:bg-white/10">
              Simplify a document <FileText size={18} />
            </Link>
          </motion.div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Google OAuth only', 'No password forms or manual login'],
              ['Hindi + Hinglish', 'Built for local language access'],
              ['Production stack', 'Next.js, FastAPI, and deterministic scoring'],
            ].map(([title, copy]) => (
              <div key={title} className="glass-panel rounded-3xl p-4">
                <div className="text-sm font-semibold text-white">{title}</div>
                <div className="mt-1 text-sm text-slate-400">{copy}</div>
              </div>
            ))}
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15, duration: 0.7 }} className="relative">
          <div className="absolute -left-6 top-8 h-36 w-36 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="absolute -right-6 bottom-10 h-36 w-36 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="glass-panel shine soft-shadow relative overflow-hidden rounded-[2rem] p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-cyan-200/70">Real stack</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">Secure authentication and deterministic scoring</h2>
              </div>
              <ShieldCheck className="text-emerald-300" />
            </div>

            <div className="mt-6 space-y-4">
              {[
                ['Google OAuth login', 'Only Google sign-in is available'],
                ['FastAPI backend', 'Eligibility and simplification APIs'],
                ['Scheme catalog', 'Real JSON dataset drives the ranking'],
              ].map(([label, detail]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between text-sm text-slate-200">
                    <span>{label}</span>
                    <span>Live</span>
                  </div>
                  <div className="mt-2 text-sm text-slate-400">{detail}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-3xl border border-emerald-400/15 bg-emerald-400/8 p-4 text-sm text-emerald-50">
              <div className="flex items-center gap-2 font-medium text-emerald-200">
                <CheckCircle2 size={16} />
                What this feels like
              </div>
              <p className="mt-2 leading-6 text-slate-200">
                A real product: sign in with Google, run eligibility on actual scheme metadata, and export the results for a field-ready workflow.
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {highlights.map(({ title, copy, icon: Icon }, index) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: index * 0.08, duration: 0.55 }}
            className="glass-panel rounded-[1.75rem] p-5"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/6 text-cyan-200">
              <Icon size={20} />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">{copy}</p>
          </motion.div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-200/70">How it works</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">A clean flow built for production use.</h2>
          <div className="mt-8 space-y-4">
            {steps.map((step, index) => (
              <div key={step} className="flex gap-4 rounded-3xl border border-white/10 bg-white/5 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-emerald-400 text-sm font-semibold text-slate-950">
                  {index + 1}
                </div>
                <p className="pt-1.5 text-sm leading-6 text-slate-300">{step}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass-panel rounded-[2rem] p-6">
            <p className="text-sm font-semibold text-white">Premium UX</p>
            <p className="mt-3 text-sm leading-6 text-slate-400">Skeleton loaders, motion, dark/light mode, and a clean information hierarchy.</p>
          </div>
          <div className="glass-panel rounded-[2rem] p-6">
            <p className="text-sm font-semibold text-white">Offline resilience</p>
            <p className="mt-3 text-sm leading-6 text-slate-400">The backend is deterministic and structured so the product remains useful in weak-connectivity settings.</p>
          </div>
          <div className="glass-panel rounded-[2rem] p-6 md:col-span-2">
            <p className="text-sm font-semibold text-white">Launch path</p>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Start with Google sign-in, then run an eligibility analysis, then simplify a document. The flow shows impact in the first 30 seconds and depth in the next minute.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}