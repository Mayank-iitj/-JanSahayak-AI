"use client";

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Download, Info, Layers3, Loader2, Sparkles, ChevronDown, FileText, ShieldAlert } from 'lucide-react';
import { analyzeUser } from '../../lib/api';
import { getHistoryCount, saveHistoryEntry } from '../../lib/history';

const defaultProfile = {
  age: '',
  income: '',
  occupation: '',
  state: '',
  category: '',
  language: 'en',
};

function ScoreBar({ value }) {
  return (
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{ width: `${value}%` }} />
    </div>
  );
}

async function exportResultsToPdf(profile, analysis) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('JanSahayak AI - Eligibility Report', 14, 18);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Profile: ${profile.age} years, ${profile.occupation}, ${profile.state}`, 14, 28);
  doc.text(`Income: INR ${Number(profile.income || 0).toLocaleString('en-IN')}`, 14, 34);
  let y = 46;

  analysis.recommendations.slice(0, 3).forEach((scheme, index) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${index + 1}. ${scheme.scheme_name} (${scheme.eligibility_score}%)`, 14, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.text(`Why: ${scheme.why_you_qualify.slice(0, 2).join(' | ')}`, 14, y, { maxWidth: 180 });
    y += 16;
    doc.text(`Benefits: ${scheme.benefits.slice(0, 2).join(' | ')}`, 14, y, { maxWidth: 180 });
    y += 14;
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
  });

  doc.save('jansahayak-ai-report.pdf');
}

export default function DashboardPage() {
  const [profile, setProfile] = useState(defaultProfile);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [historyCount, setHistoryCount] = useState(0);

  useEffect(() => {
    const owner = typeof window !== 'undefined' ? window.localStorage.getItem('jansahayak.user') || 'guest' : 'guest';
    setHistoryCount(getHistoryCount(owner));
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const result = await analyzeUser(profile);
      setAnalysis(result);
      setMessage('Analysis complete. You can export this result as a PDF or compare the top matches below.');
      const owner = typeof window !== 'undefined' ? window.localStorage.getItem('jansahayak.user') || 'guest' : 'guest';
      saveHistoryEntry({ type: 'eligibility', created_at: new Date().toISOString(), profile, result }, owner);
      setHistoryCount(getHistoryCount(owner));
    } catch (exception) {
      setError(exception.message || 'Unable to analyze profile');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (!analysis) {
      return;
    }
    try {
      await exportResultsToPdf(profile, analysis);
      setMessage('PDF exported successfully.');
    } catch (exception) {
      setError(exception.message || 'Unable to export PDF');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-[2rem] p-6 sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-200/70">Eligibility engine</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">Find schemes you are likely to qualify for.</h1>
            </div>
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-100">
              {historyCount} saved runs
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-300">
                <span>Age</span>
                <input
                  type="number"
                  value={profile.age}
                  onChange={(event) => setProfile({ ...profile, age: Number(event.target.value) })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 text-white outline-none ring-0 transition placeholder:text-slate-500 focus:border-cyan-400/40"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-300">
                <span>Income per year</span>
                <input
                  type="number"
                  value={profile.income}
                  onChange={(event) => setProfile({ ...profile, income: Number(event.target.value) })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 text-white outline-none transition focus:border-cyan-400/40"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-300">
                <span>Occupation</span>
                <input
                  value={profile.occupation}
                  onChange={(event) => setProfile({ ...profile, occupation: event.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 text-white outline-none transition focus:border-cyan-400/40"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-300">
                <span>State</span>
                <input
                  value={profile.state}
                  onChange={(event) => setProfile({ ...profile, state: event.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 text-white outline-none transition focus:border-cyan-400/40"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-300">
                <span>Category</span>
                <input
                  value={profile.category}
                  onChange={(event) => setProfile({ ...profile, category: event.target.value })}
                  placeholder="Optional, e.g. OBC / SC / startup"
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/40"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-300">
                <span>Language</span>
                <select
                  value={profile.language}
                  onChange={(event) => setProfile({ ...profile, language: event.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 text-white outline-none transition focus:border-cyan-400/40"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 font-medium text-slate-950 transition hover:scale-[1.01]"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                Analyze profile
              </button>
              <button
                type="button"
                onClick={() => setProfile(defaultProfile)}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10"
              >
                Reset form
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalysis(null);
                  setError('');
                  setMessage('Analysis cleared.');
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10"
              >
                Clear results
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={!analysis}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={18} />
                Export PDF
              </button>
            </div>

            <div className="rounded-3xl border border-cyan-400/15 bg-cyan-400/8 p-4 text-sm leading-6 text-slate-300">
              JanSahayak AI uses a structured scheme catalog and deterministic scoring logic to rank schemes that match the profile.
            </div>

            {message ? <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-100">{message}</div> : null}

            {error ? (
              <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-100">{error}</div>
            ) : null}
          </form>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-cyan-200/70">Results panel</p>
                <h2 className="mt-3 text-2xl font-semibold text-white">Ranked by fit and reasoning quality</h2>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.2em] text-slate-300">
                <Info size={14} className="mr-2 inline" />
                Top 3-5 recommendations
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              {loading ? 'Analyzing your profile and ranking the best schemes...' : analysis?.summary || 'Submit the profile form to see ranked schemes with explanations and next steps.'}
            </div>

            <div className="mt-5 space-y-4">
              <AnimatePresence initial={false} mode="popLayout">
                {(analysis?.recommendations || []).map((scheme, index) => (
                  <motion.article
                    key={scheme.scheme_id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ delay: index * 0.05 }}
                    className="rounded-[1.75rem] border border-white/10 bg-slate-950/65 p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-cyan-200/75">
                          <BadgeCheck size={15} />
                          {scheme.status}
                        </div>
                        <h3 className="mt-2 text-xl font-semibold text-white">{scheme.scheme_name}</h3>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200">
                        {scheme.eligibility_score}% match
                      </div>
                    </div>

                    <ScoreBar value={scheme.eligibility_score} />

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-sm font-medium text-white">Why you qualify</p>
                        <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                          {scheme.why_you_qualify.slice(0, 3).map((reason) => (
                            <li key={reason} className="flex gap-2">
                              <CheckBullet />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-sm font-medium text-white">Benefits</p>
                        <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                          {scheme.benefits.slice(0, 3).map((benefit) => (
                            <li key={benefit} className="flex gap-2">
                              <CheckBullet accent />
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <details className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                      <summary className="cursor-pointer list-none text-white">
                        <span className="inline-flex items-center gap-2 font-medium">
                          <ChevronDown size={16} />
                          Expand application steps and warnings
                        </span>
                      </summary>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="mb-3 text-sm font-medium text-white">Application steps</p>
                          <ol className="space-y-2 text-sm leading-6 text-slate-300">
                            {scheme.application_steps.map((step, stepIndex) => (
                              <li key={step} className="flex gap-2">
                                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 text-[11px] font-semibold text-cyan-200">
                                  {stepIndex + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                        <div>
                          <p className="mb-3 text-sm font-medium text-white">Warnings and documents</p>
                          <ul className="space-y-2 text-sm leading-6 text-slate-300">
                            {scheme.required_documents.map((document) => (
                              <li key={document} className="flex gap-2">
                                <FileText size={16} className="mt-0.5 shrink-0 text-slate-400" />
                                <span>{document}</span>
                              </li>
                            ))}
                            {scheme.warnings.map((warning) => (
                              <li key={warning} className="flex gap-2 text-amber-100">
                                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-300" />
                                <span>{warning}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </details>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {analysis?.comparison?.length ? (
            <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
              <div className="flex items-center gap-2 text-sm uppercase tracking-[0.25em] text-cyan-200/70">
                <Layers3 size={15} />
                Compare top schemes
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {analysis.comparison.map((scheme) => (
                  <div key={scheme.scheme_id} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold text-white">{scheme.scheme_name}</div>
                    <div className="mt-2 text-sm text-slate-400">{scheme.eligibility_score}% match</div>
                    <div className="mt-4 space-y-2 text-sm text-slate-300">
                      {scheme.benefits.slice(0, 2).map((benefit) => (
                        <div key={benefit} className="flex gap-2">
                          <CheckBullet accent />
                          <span>{benefit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </motion.section>
      </div>
    </div>
  );
}

function CheckBullet({ accent = false }) {
  return <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${accent ? 'bg-emerald-300' : 'bg-cyan-300'}`} />;
}