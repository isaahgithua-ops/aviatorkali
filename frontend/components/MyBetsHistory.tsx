
'use client';
import { useState } from 'react';
const mockBets = [{ id: 1, amount: 100, multiplier: 2.34, payout: 234, status: 'won', time: '2 min ago' },{ id: 2, amount: 50, multiplier: 1.45, payout: 0, status: 'lost', time: '5 min ago' },{ id: 3, amount: 200, multiplier: 3.21, payout: 642, status: 'won', time: '8 min ago' }];
export default function MyBetsHistory() {
  const [tab, setTab] = useState<'my' | 'top'>('my');
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="p-3"><div className="flex gap-1 p-1 rounded-lg mb-3" style={{ background: 'rgba(255,255,255,0.03)' }}>{(['my', 'top'] as const).map((t) => (<button key={t} onClick={() => setTab(t)} className={`flex-1 py-1.5 rounded text-xs font-semibold ${tab === t ? 'bg-purple-500 text-white' : 'text-slate-400'}`}>{t === 'my' ? '📋 My Bets' : '🏆 Top Wins'}</button>))}</div>
        <div className="space-y-2 max-h-48 overflow-y-auto">{mockBets.map((bet) => (<div key={bet.id} className="flex items-center justify-between p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}><div><div className="text-sm font-semibold text-white">{bet.amount} KES @ {bet.multiplier}x</div><div className="text-[10px] text-slate-500">{bet.time}</div></div><div className={`text-sm font-bold ${bet.status === 'won' ? 'text-green-400' : 'text-red-400'}`}>{bet.status === 'won' ? '+' + bet.payout : '-' + bet.amount} KES</div></div>))}</div>
      </div>
    </div>
  );
}
