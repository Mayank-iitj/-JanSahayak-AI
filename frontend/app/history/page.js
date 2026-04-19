"use client";

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trash2, History as HistoryIcon, FileText, WandSparkles } from 'lucide-react';
import { clearHistory, loadHistory } from '../../lib/history';

export default function HistoryPage() {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    const owner = window.localStorage.getItem('jansahayak.user') || 'guest';
    setEntries(loadHistory(owner));
  }, []);

  const handleClear = () => {
    const owner = window.localStorage.getItem('jansahayak.user') || 'guest';
    clearHistory(owner);
    setEntries([]);
  };

  return (
    <div className="space-y-6 pb-8">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70"><HistoryIcon size={14} /> Local storage history</p>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">Your recent analyses stay in your account context.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              The app keeps eligibility checks and simplifier runs scoped to the signed-in user on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10"
          >
            <Trash2 size={18} />
            Clear history
          </button>
        </div>

        <div className="mt-8 grid gap-4">
          {entries.length ? (
            entries.map((entry) => (
              <div key={`${entry.type}-${entry.created_at}`} className="rounded-[1.75rem] border border-white/10 bg-slate-950/65 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-cyan-200">
                      {entry.type === 'eligibility' ? <WandSparkles size={18} /> : <FileText size={18} />}
                    </div>
                    <div>
                      <div className="text-sm uppercase tracking-[0.2em] text-slate-400">{entry.type}</div>
                      <div className="text-white">
                        {entry.type === 'eligibility' ? 'Eligibility analysis' : 'Document simplification'}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500">{new Date(entry.created_at).toLocaleString()}</div>
                </div>

                {entry.type === 'eligibility' ? (
                  <div className="mt-4 space-y-2 text-sm text-slate-300">
                    <div>
                      <span className="text-slate-500">Profile:</span> {entry.profile.occupation}, {entry.profile.state}, INR {Number(entry.profile.income || 0).toLocaleString('en-IN')}
                    </div>
                    <div>
                      <span className="text-slate-500">Top match:</span> {entry.result.recommendations?.[0]?.scheme_name || 'N/A'}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2 text-sm text-slate-300">
                    <div>
                      <span className="text-slate-500">File:</span> {entry.file_name || 'Pasted text'}
                    </div>
                    <div>
                      <span className="text-slate-500">Summary:</span> {entry.result.summary}
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="rounded-[1.75rem] border border-dashed border-white/15 bg-white/5 p-10 text-center text-slate-400">
              No saved history yet. Run an eligibility analysis or simplify a document after signing in with Google.
            </div>
          )}
        </div>
      </motion.section>
    </div>
  );
}