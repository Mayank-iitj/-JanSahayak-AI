import Link from 'next/link';
import { BrainCircuit, ArrowRight, Radar, FileText, BookOpen, Activity, ShieldCheck } from 'lucide-react';

const insightRoutes = [
  {
    href: '/dashboard',
    title: 'Eligibility AI Insights',
    description: 'Run profile analysis and get ranked government scheme recommendations with reasoning.',
    icon: Radar,
  },
  {
    href: '/simplifier',
    title: 'Document AI Insights',
    description: 'Convert legal and welfare documents into simple language with action points.',
    icon: FileText,
  },
  {
    href: '/schemes',
    title: 'Scheme Catalog Insights',
    description: 'Browse live schemes and official updates from the deterministic catalog pipeline.',
    icon: BookOpen,
  },
  {
    href: '/status',
    title: 'System Health Insights',
    description: 'Track backend readiness, catalog availability, and API health in realtime.',
    icon: Activity,
  },
];

export default function AIInsightsPage() {
  return (
    <div className="space-y-6 pb-8">
      <section className="glass-panel rounded-[2rem] p-6 sm:p-8">
        <div className="space-y-4">
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70">
            <BrainCircuit size={14} />
            AI Insights Hub
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">
            JanSahayak AI insights in one tap.
          </h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-300">
            This hub gives quick access to every AI-powered workflow in JanSahayak: eligibility prediction, document simplification,
            scheme discovery, and system intelligence. It is optimized for fast access on mobile and desktop.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {insightRoutes.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="rounded-[1.5rem] border border-white/10 bg-slate-950/60 p-5 transition hover:border-cyan-300/35 hover:bg-slate-900/70"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-200">
                  <Icon size={18} />
                </div>
                <ArrowRight size={16} className="text-slate-400" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
            </Link>
          ))}
        </div>

        <div className="mt-8 rounded-[1.5rem] border border-emerald-300/20 bg-emerald-400/10 p-5 text-sm leading-7 text-emerald-50">
          <div className="flex items-center gap-2 font-semibold text-emerald-100">
            <ShieldCheck size={16} />
            Why this matters
          </div>
          <p className="mt-2">
            Faster navigation to high-intent AI pages improves user retention, crawl depth, and discoverability for the keyword cluster around jansahayak.
          </p>
        </div>
      </section>
    </div>
  );
}
