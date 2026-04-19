"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { BookOpen, CalendarClock, ExternalLink, Filter, RefreshCw, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { healthCheck, listSchemes } from '../../lib/api';

const CATEGORY_OPTIONS = ['all', 'education', 'health', 'business', 'startup', 'loan', 'insurance', 'scholarship', 'livelihood'];

export default function SchemesPage() {
  const [schemes, setSchemes] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [error, setError] = useState('');
  const [liveUpdates, setLiveUpdates] = useState([]);
  const [catalogMeta, setCatalogMeta] = useState({ fetched_at: '', source_count: 0, live_update_count: 0 });

  useEffect(() => {
    let mounted = true;

    const loadData = async (forceRefresh = false) => {
      setLoading(true);
      setError('');

      try {
        const [schemePayload, healthPayload] = await Promise.all([listSchemes({ forceRefresh }), healthCheck()]);
        if (!mounted) {
          return;
        }
        setSchemes(schemePayload.schemes || []);
        setLiveUpdates(schemePayload.live_updates || []);
        setCatalogMeta({
          fetched_at: schemePayload.fetched_at || '',
          source_count: schemePayload.source_count || 0,
          live_update_count: schemePayload.live_update_count || 0,
        });
        setStatus(healthPayload);
      } catch (exception) {
        if (mounted) {
          setError(exception.message || 'Unable to load schemes');
        }
      } finally {
        if (mounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    loadData();
    const interval = window.setInterval(() => loadData(false), 60000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const filteredSchemes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return schemes.filter((scheme) => {
      const haystack = [scheme.name, scheme.description, ...(scheme.categories || []), ...(scheme.target_groups || []), ...(scheme.states || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
      const matchesCategory = category === 'all' || (scheme.categories || []).some((item) => item.toLowerCase() === category);

      return matchesQuery && matchesCategory;
    });
  }, [category, query, schemes]);

  return (
    <div className="space-y-6 pb-8">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70">
              <BookOpen size={14} />
              Scheme explorer
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">Browse the live scheme catalog.</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-400">
              Search the deterministic catalog that powers eligibility ranking. Each card links to the official portal so users can act immediately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">System</div>
              <div className="mt-1 flex items-center gap-2 text-white">
                <ShieldCheck size={16} className="text-emerald-300" />
                {status?.status === 'healthy' ? 'Healthy' : 'Checking...'}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                setRefreshing(true);
                setError('');
                try {
                  const [schemePayload, healthPayload] = await Promise.all([listSchemes({ forceRefresh: true }), healthCheck()]);
                  setSchemes(schemePayload.schemes || []);
                  setLiveUpdates(schemePayload.live_updates || []);
                  setCatalogMeta({
                    fetched_at: schemePayload.fetched_at || '',
                    source_count: schemePayload.source_count || 0,
                    live_update_count: schemePayload.live_update_count || 0,
                  });
                  setStatus(healthPayload);
                } catch (exception) {
                  setError(exception.message || 'Unable to refresh schemes');
                } finally {
                  setRefreshing(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10"
            >
              <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
              Refresh catalog
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <label className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-slate-950/55 px-4 py-3 text-sm text-slate-300">
            <Search size={18} className="shrink-0 text-cyan-200" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by scheme, benefit, group, or state..."
              className="w-full bg-transparent outline-none placeholder:text-slate-500"
            />
          </label>

          <label className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-slate-950/55 px-4 py-3 text-sm text-slate-300">
            <Filter size={18} className="shrink-0 text-cyan-200" />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full bg-transparent outline-none"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option} className="bg-slate-950 text-white">
                  {option === 'all' ? 'All categories' : option}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error ? <div className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-100">{error}</div> : null}

        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{loading ? 'Loading...' : `${filteredSchemes.length} schemes shown`}</span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Live catalog</span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Official links included</span>
          {catalogMeta.fetched_at ? <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Updated {new Date(catalogMeta.fetched_at).toLocaleString()}</span> : null}
          {catalogMeta.source_count ? <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{catalogMeta.source_count} official sources</span> : null}
        </div>

        {liveUpdates.length ? (
          <div className="mt-8 rounded-[1.75rem] border border-cyan-400/15 bg-cyan-400/8 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-cyan-200/70">
                  <CalendarClock size={14} />
                  Live official updates
                </div>
                <p className="mt-2 text-sm text-slate-300">{catalogMeta.live_update_count} items fetched from government feeds and portals.</p>
              </div>
              <Link href="/status" className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10">
                View system status
              </Link>
            </div>

            <div className="mt-5 grid gap-3 lg:grid-cols-2">
              {liveUpdates.slice(0, 4).map((item) => (
                <article key={`${item.source_id}-${item.link}-${item.title}`} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-cyan-200/70">{item.source_name}</div>
                  <h3 className="mt-2 text-base font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{item.summary || 'Official update from a government feed.'}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    {item.published_at ? <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{new Date(item.published_at).toLocaleString()}</span> : null}
                    <button type="button" onClick={() => window.open(item.link, '_blank', 'noopener,noreferrer')} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white transition hover:bg-white/10">
                      Open source
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {filteredSchemes.map((scheme, index) => (
            <motion.article
              key={scheme.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="rounded-[1.75rem] border border-white/10 bg-slate-950/65 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-cyan-200/70">{(scheme.categories || []).slice(0, 2).join(' • ') || 'National scheme'}</div>
                  <h2 className="mt-2 text-xl font-semibold text-white">{scheme.name}</h2>
                </div>
                <Sparkles className="text-emerald-300" size={18} />
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-400">{scheme.description}</p>

              <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
                {(scheme.states || []).slice(0, 3).map((state) => (
                  <span key={state} className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{state}</span>
                ))}
                {(scheme.target_groups || []).slice(0, 3).map((group) => (
                  <span key={group} className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{group}</span>
                ))}
              </div>

              <div className="mt-4 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Benefits</div>
                  <div className="mt-2 space-y-2 leading-6">
                    {(scheme.benefits || []).slice(0, 2).map((benefit) => (
                      <div key={benefit} className="flex gap-2">
                        <span className="mt-2 h-2 w-2 rounded-full bg-cyan-300" />
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Documents</div>
                  <div className="mt-2 space-y-2 leading-6">
                    {(scheme.required_documents || []).slice(0, 2).map((document) => (
                      <div key={document} className="flex gap-2">
                        <span className="mt-2 h-2 w-2 rounded-full bg-emerald-300" />
                        <span>{document}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => window.open(scheme.official_link, '_blank', 'noopener,noreferrer')}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2.5 text-sm font-medium text-slate-950 transition hover:scale-[1.01]"
                >
                  Open official portal
                  <ExternalLink size={16} />
                </button>
                <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10">
                  Check eligibility
                </Link>
              </div>
            </motion.article>
          ))}
        </div>

        {!loading && filteredSchemes.length === 0 ? (
          <div className="mt-8 rounded-[1.75rem] border border-dashed border-white/15 bg-white/5 p-10 text-center text-slate-400">
            No schemes match this search. Try clearing the filter or changing the category.
          </div>
        ) : null}
      </motion.section>
    </div>
  );
}