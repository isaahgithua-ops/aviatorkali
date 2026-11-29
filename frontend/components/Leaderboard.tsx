
'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

interface LeaderPlayer {
  rank: number;
  username: string;
  balance: number;
  depositCount: number;
  totalDeposited: number;
  biggestWin: number;
  totalWon: number;
}

export default function Leaderboard() {
  const [isOpen, setIsOpen] = useState(false);
  const [players, setPlayers] = useState<LeaderPlayer[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<'totalDeposited' | 'balance' | 'totalWon'>('totalDeposited');

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const r = await api.get('/api/admin/leaderboard');
      setPlayers(r.data.leaderboard || []);
    } catch {
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) void fetchLeaderboard();
  }, [isOpen]);

  const sorted = [...players].sort((a, b) => b[sort] - a[sort]).slice(0, 10).map((p, i) => ({ ...p, rank: i + 1 }));

  const medalIcon = (rank: number) => rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-slate-200"
        style={{ background: 'rgba(255,255,255,0.05)' }}
      >
        🏆 Leaderboard
      </button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="w-full max-w-md rounded-2xl" style={{ background: 'linear-gradient(180deg, #1a1f2e 0%, #0d1117 100%)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="flex items-center justify-between p-5 border-b border-white/5">
              <div>
                <h2 className="text-lg font-bold text-white">🏆 Leaderboard</h2>
                <p className="text-xs text-slate-500 mt-0.5">Top players by activity</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-white text-2xl leading-none transition">×</button>
            </div>

            <div className="px-4 py-3 flex gap-2 border-b border-white/5">
              {[
                { key: 'totalDeposited', label: 'Deposited' },
                { key: 'balance', label: 'Balance' },
                { key: 'totalWon', label: 'Won' },
              ].map(s => (
                <button key={s.key} onClick={() => setSort(s.key as typeof sort)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition ${sort === s.key ? 'bg-[#ff0058]/20 text-[#ff0058] border border-[#ff0058]/30' : 'bg-white/5 text-slate-400 hover:text-white'}`}>
                  {s.label}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-[#ff0058] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : sorted.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">No data yet</div>
              ) : sorted.map((p) => (
                <div key={p.rank} className="flex items-center gap-3 p-3 rounded-xl transition"
                  style={{ background: p.rank <= 3 ? 'rgba(255,200,0,0.06)' : 'rgba(255,255,255,0.02)', border: p.rank <= 3 ? '1px solid rgba(255,200,0,0.12)' : '1px solid transparent' }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                    style={{ background: p.rank === 1 ? '#f59e0b' : p.rank === 2 ? '#94a3b8' : p.rank === 3 ? '#92400e' : '#1e293b', color: p.rank <= 3 ? '#000' : '#94a3b8' }}>
                    {p.rank <= 3 ? medalIcon(p.rank) : p.rank}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-sm truncate">{p.username}</div>
                    <div className="text-[10px] text-slate-500">{p.depositCount} deposit{p.depositCount !== 1 ? 's' : ''}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-green-400 font-bold text-sm">
                      {sort === 'balance' ? p.balance.toLocaleString() : sort === 'totalWon' ? p.totalWon.toLocaleString() : p.totalDeposited.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-600">KES</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-4 pb-4">
              <button onClick={fetchLeaderboard} disabled={loading}
                className="w-full py-2 rounded-xl text-xs text-slate-400 hover:text-white transition disabled:opacity-50"
                style={{ background: 'rgba(255,255,255,0.04)' }}>
                ↺ Refresh
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
