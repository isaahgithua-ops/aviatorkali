
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';

interface PredatorResponse {
  decision: {
    roundNumber: number;
    lockedCrashPoint: number | null;
    lockedAt: string | null;
    status: 'locked' | 'completed';
    phase: string;
    note: string;
  };
  prediction: {
    roundNumber: number;
    predictedCrashPoint: number;
    confidence: string;
    trend: string;
    basedOn: string;
    recommendation: string;
  };
  currentState: {
    phase: string;
    currentMultiplier: number;
    crashPoint: number | null;
    history: number[];
  };
  timestamp: string;
}

const FALLBACK_PREDICTION: PredatorResponse = {
  decision: { roundNumber: 0, lockedCrashPoint: null, lockedAt: null, status: 'completed', phase: 'idle', note: 'Waiting for engine...' },
  prediction: { roundNumber: 0, predictedCrashPoint: 1.5, confidence: 'low', trend: 'neutral', basedOn: 'Loading...', recommendation: 'Please wait' },
  currentState: { phase: 'idle', currentMultiplier: 1, crashPoint: null, history: [] },
  timestamp: new Date().toISOString(),
};

function buildSparkline(history: number[], width = 860, height = 220) {
  const points = history.slice(0, 24).filter((v) => Number.isFinite(v) && v > 0);
  if (points.length < 2) return { path: '', points: '', maxValue: 0 };
  const maxValue = Math.max(...points, 1);
  const minValue = Math.min(...points, 1);
  const safeRange = Math.max(0.5, maxValue - minValue);
  const stepX = width / Math.max(1, points.length - 1);
  const series = points.map((value, i) => {
    const x = i * stepX;
    const y = height - 18 - ((value - minValue) / safeRange) * (height - 36);
    return { x, y, value };
  });
  const path = series.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
  const pointsAttr = series.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  return { path, points: pointsAttr, maxValue };
}

export default function PredatorPage() {
  const [data, setData] = useState<PredatorResponse>(FALLBACK_PREDICTION);
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<'loading' | 'authorized' | 'unauthorized'>('loading');
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchPrediction = async () => {
    try {
      const res = await api.get<PredatorResponse>('/api/predator');
      const payload = res.data;
      
      const normalizedHistory = Array.isArray(payload?.currentState?.history)
        ? payload.currentState.history.filter((v): v is number => Number.isFinite(v) && v > 0)
        : [];
      
      setData({
        decision: {
          roundNumber: payload?.decision?.roundNumber || 0,
          lockedCrashPoint: Number.isFinite(payload?.decision?.lockedCrashPoint) ? payload.decision.lockedCrashPoint : null,
          lockedAt: payload?.decision?.lockedAt || null,
          status: payload?.decision?.status || 'completed',
          phase: payload?.decision?.phase || 'idle',
          note: payload?.decision?.note || '',
        },
        prediction: {
          roundNumber: payload?.prediction?.roundNumber || 0,
          predictedCrashPoint: Number.isFinite(payload?.prediction?.predictedCrashPoint) ? payload.prediction.predictedCrashPoint : 1.5,
          confidence: payload?.prediction?.confidence || 'low',
          trend: payload?.prediction?.trend || 'neutral',
          basedOn: payload?.prediction?.basedOn || '',
          recommendation: payload?.prediction?.recommendation || '',
        },
        currentState: {
          phase: payload?.currentState?.phase || 'idle',
          currentMultiplier: Number.isFinite(payload?.currentState?.currentMultiplier) ? payload.currentState.currentMultiplier : 1,
          crashPoint: Number.isFinite(payload?.currentState?.crashPoint) ? payload.currentState.crashPoint : null,
          history: normalizedHistory,
        },
        timestamp: payload?.timestamp || new Date().toISOString(),
      });
      setError('');
      setLastUpdated(new Date().toLocaleTimeString());
      setAuthState('authorized');
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Unable to load predator data';
      setError(message);
      if (err?.response?.status === 403 || err?.response?.status === 401) {
        setAuthState('unauthorized');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const role = typeof window !== 'undefined' ? (localStorage.getItem('role') || '').toUpperCase() : '';
    if (!token || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) {
      setAuthState('unauthorized');
      setLoading(false);
      return;
    }
    fetchPrediction();
    const interval = setInterval(fetchPrediction, 1500);
    return () => clearInterval(interval);
  }, []);

  const sparkline = useMemo(() => buildSparkline(data.currentState.history || []), [data.currentState.history]);
  const lockedCrashPoint = data.decision.lockedCrashPoint;
  const hasLockedDecision = lockedCrashPoint !== null && data.decision.status === 'locked';
  const confidenceScore = hasLockedDecision ? 1 : 0.5;
  const confidenceWidth = `${Math.round(confidenceScore * 100)}%`;
  const trendLabel = data.prediction.trend === 'up' ? '📈 Uptrend' : data.prediction.trend === 'down' ? '📉 Downtrend' : '➡️ Neutral';

  if (authState === 'loading' || loading) {
    return <div className="min-h-screen bg-[#0a0e17] text-white flex items-center justify-center"><div className="text-xl">Loading Predator...</div></div>;
  }

  if (authState === 'unauthorized') {
    return (
      <div className="min-h-screen bg-[#0a0e17] text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#111827] p-6 text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h2 className="text-xl font-bold mb-2">Admin Access Required</h2>
          <p className="text-gray-400 mb-5">Predator analysis is only available to administrators.</p>
          <div className="flex justify-center gap-3">
            <Link href="/login" className="px-4 py-2 rounded-lg bg-[#ff0058] text-sm font-semibold">Login</Link>
            <Link href="/" className="px-4 py-2 rounded-lg bg-white/10 text-sm font-semibold">Back to Game</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0e17] text-white">
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Admin analysis</p>
            <h1 className="text-3xl font-black text-[#ff0058]">Predator</h1>
            <p className="text-sm text-slate-400">Live round decision board - shows crash point BEFORE it happens</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchPrediction} className="rounded-xl bg-[#ff0058] px-4 py-2 text-sm font-semibold">🔄 Refresh</button>
            <Link href="/admin" className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold">← Admin</Link>
            <Link href="/" className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold">← Game</Link>
          </div>
        </header>

        {error && <div className="mb-4 rounded-xl bg-red-500/20 border border-red-500/30 px-4 py-3 text-red-300">{error}</div>}

        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            {/* Main Prediction Display */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#111827] to-[#0f172a] p-6 shadow-2xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.3em] text-slate-500">Round #{data.decision.roundNumber} prediction</div>
                  <div className="mt-2 text-6xl font-black" style={{ color: hasLockedDecision ? '#22c55e' : '#facc15' }}>
                    {hasLockedDecision ? `${lockedCrashPoint!.toFixed(2)}x` : `~${data.prediction.predictedCrashPoint.toFixed(2)}x`}
                  </div>
                  <div className="mt-1 text-sm text-slate-400">{hasLockedDecision ? '🎯 LOCKED - Will crash at this point!' : '⏳ Waiting for lock...'}</div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className={`rounded-full px-3 py-1 ${hasLockedDecision ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                      {hasLockedDecision ? '✅ LOCKED' : '⏳ PENDING'}
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-slate-300">Phase: {data.currentState.phase}</span>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-slate-300">{trendLabel}</span>
                  </div>
                </div>
                <div className="w-full sm:max-w-[200px] rounded-2xl border border-white/10 bg-black/30 p-3">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mb-2">Confidence</div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 transition-all duration-500" style={{ width: confidenceWidth }} />
                  </div>
                  <div className="mt-2 text-xs text-slate-400">{hasLockedDecision ? '100% - Engine locked!' : 'Waiting for lock'}</div>
                </div>
              </div>
            </div>

            {/* Crash History Chart */}
            <div className="rounded-3xl border border-white/10 bg-[#0b0f1a] p-4">
              <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-500">
                <span>Recent crashes</span>
                <span>Last {Math.min(24, data.currentState.history.length)} rounds</span>
              </div>
              <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-white/5 to-transparent p-2">
                {sparkline.path ? (
                  <svg viewBox="0 0 860 220" className="h-[160px] w-full">
                    <defs>
                      <linearGradient id="predatorLine" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0%" stopColor="#ff0058" />
                        <stop offset="100%" stopColor="#ffd166" />
                      </linearGradient>
                      <linearGradient id="predatorFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="rgba(255,0,88,0.35)" />
                        <stop offset="100%" stopColor="rgba(255,0,88,0.02)" />
                      </linearGradient>
                    </defs>
                    <path d={`${sparkline.path} L 860 220 L 0 220 Z`} fill="url(#predatorFill)" opacity="0.8" />
                    <path d={sparkline.path} fill="none" stroke="url(#predatorLine)" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                ) : (
                  <div className="flex h-[160px] items-center justify-center text-sm text-slate-500">Waiting for history...</div>
                )}
              </div>
            </div>

            {/* Recent Rounds Grid */}
            <div className="rounded-3xl border border-white/10 bg-[#111827]/95 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-3">Recent rounds</div>
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                {(data.currentState.history || []).slice(0, 16).map((value, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-black/30 px-2 py-2 text-center">
                    <div className="text-[9px] text-slate-500">#{i + 1}</div>
                    <div className="text-sm font-bold" style={{ color: value >= 10 ? '#f472b6' : value >= 2 ? '#a855f7' : '#38bdf8' }}>
                      {value.toFixed(2)}x
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-3xl border border-white/10 bg-[#111827]/95 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-3">Live Status</div>
              <div className="space-y-3">
                <Stat label="Current Multiplier" value={`${data.currentState.currentMultiplier.toFixed(2)}x`} color="#34d399" />
                <Stat label="Phase" value={data.currentState.phase.toUpperCase()} color="#60a5fa" />
                <Stat label="Round" value={`#${data.decision.roundNumber}`} color="#facc15" />
                <Stat label="Last Update" value={lastUpdated || '-'} color="#94a3b8" />
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#111827]/95 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-3">Engine Decision</div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <div className="text-sm text-slate-400 mb-2">{data.decision.note}</div>
                <div className="text-3xl font-black" style={{ color: hasLockedDecision ? '#22c55e' : '#facc15' }}>
                  {hasLockedDecision ? `${lockedCrashPoint!.toFixed(2)}x` : 'Waiting...'}
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Status: {data.decision.status} | Locked: {data.decision.lockedAt ? new Date(data.decision.lockedAt).toLocaleTimeString() : 'Pending'}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#111827]/95 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-3">Recommendation</div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <div className="text-lg font-bold text-white mb-1">{data.prediction.recommendation}</div>
                <p className="text-sm text-slate-400">{data.prediction.basedOn}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3 flex justify-between items-center">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-sm font-bold" style={{ color }}>{value}</span>
    </div>
  );
}
