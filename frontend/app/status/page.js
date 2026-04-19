"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Activity, ArrowRight, RefreshCw, ShieldCheck, Server, Clock3, DatabaseZap } from 'lucide-react';
import { getAppStatus, healthCheck } from '../../lib/api';

export default function StatusPage() {
  const [rootStatus, setRootStatus] = useState(null);
  const [healthStatus, setHealthStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const refresh = async () => {
    setRefreshing(true);
    setError('');

    try {
      const [rootPayload, healthPayload] = await Promise.all([getAppStatus(), healthCheck()]);
      setRootStatus(rootPayload);
      setHealthStatus(healthPayload);
    } catch (exception) {
      setError(exception.message || 'Unable to fetch live status');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const [rootPayload, healthPayload] = await Promise.all([getAppStatus(), healthCheck()]);
        if (!mounted) {
          return;
        }
        setRootStatus(rootPayload);
        setHealthStatus(healthPayload);
      } catch (exception) {
        if (mounted) {
          setError(exception.message || 'Unable to fetch live status');
        }
      } finally {
        if (mounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    load();
    const interval = window.setInterval(load, 20000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-6 pb-8">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70">
              <Activity size={14} />
              Live status
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">Realtime backend and catalog health.</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-400">
              This page polls the backend so operators can verify that the API, catalog, and deterministic engine are still responsive.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10"
          >
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
            Refresh now
          </button>
        </div>

        {error ? <div className="mt-6 rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-100">{error}</div> : null}

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="API root"
            icon={Server}
            value={rootStatus?.name || 'JanSahayak AI'}
            detail={rootStatus?.mode ? `Mode: ${rootStatus.mode}` : loading ? 'Loading...' : 'No data yet'}
          />
          <MetricCard
            title="Health"
            icon={ShieldCheck}
            value={healthStatus?.status || 'checking'}
            detail={healthStatus?.engine ? `Engine: ${healthStatus.engine}` : 'Polling backend health'}
          />
          <MetricCard
            title="Schemes loaded"
            icon={DatabaseZap}
            value={typeof healthStatus?.catalog_size === 'number' ? String(healthStatus.catalog_size) : '0'}
            detail={healthStatus?.catalog_available ? 'Catalog file present' : 'Catalog file unavailable'}
          />
          <MetricCard
            title="Last update"
            icon={Clock3}
            value={healthStatus?.timestamp ? new Date(healthStatus.timestamp).toLocaleTimeString() : '--'}
            detail={healthStatus?.timestamp ? new Date(healthStatus.timestamp).toLocaleString() : 'Waiting for backend'}
          />
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/65 p-5">
            <div className="text-sm uppercase tracking-[0.2em] text-cyan-200/70">What is live</div>
            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-300">
              <p>The backend exposes a deterministic eligibility engine and a document simplifier, both driven by the local catalog and parsing utilities.</p>
              <p>When these metrics update, you know the production path, API health, and scheme data are available without waiting for a full user flow.</p>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/65 p-5">
            <div className="text-sm uppercase tracking-[0.2em] text-cyan-200/70">Useful actions</div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/schemes" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2.5 text-sm font-medium text-slate-950 transition hover:scale-[1.01]">
                Open scheme browser
                <ArrowRight size={16} />
              </Link>
              <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10">
                Run eligibility
              </Link>
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}

function MetricCard({ title, icon: Icon, value, detail }) {
  return (
    <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
        <Icon size={14} className="text-cyan-200" />
        {title}
      </div>
      <div className="mt-4 text-xl font-semibold text-white">{value}</div>
      <div className="mt-2 text-sm leading-6 text-slate-400">{detail}</div>
    </div>
  );
}