
'use client';

import { useGameStore } from '@/store/gameStore';

export default function LiveBetsList() {
  const activeBets = useGameStore((s) => s.activeBets);
  const multiplier = useGameStore((s) => s.multiplier);

  return (
    <div className="aviator-card p-3 md:p-4 h-full">
      <div className="flex items-center gap-2 mb-3">
        <button className="px-3 py-1 rounded-full text-xs font-semibold text-white bg-slate-700">All Bets</button>
        <button className="px-3 py-1 rounded-full text-xs font-semibold text-slate-400 bg-slate-900">Top</button>
        <span className="ml-auto text-[11px] text-slate-500">{activeBets.length} live</span>
      </div>

      <div style={{ maxHeight: 560, overflowY: 'auto' }}>
        {activeBets.length === 0 ? (
          <p className="text-slate-500 text-sm m-0">No bets yet</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ color: '#6f84a4' }}>
                <th style={{ textAlign: 'left', paddingBottom: 8, fontWeight: 600 }}>Player</th>
                <th style={{ textAlign: 'right', paddingBottom: 8, fontWeight: 600 }}>Bet KES</th>
                <th style={{ textAlign: 'right', paddingBottom: 8, fontWeight: 600 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {activeBets.map((bet, i) => {
                let statusColor = '#ffffff';
                let statusText = '';

                if (bet.status === 'cashed_out') {
                  statusColor = '#22c55e';
                  statusText = `✓ ${bet.cashoutMultiplier?.toFixed(2)}x — $${bet.payout?.toFixed(2)}`;
                } else if (bet.status === 'lost') {
                  statusColor = '#ef4444';
                  statusText = '✗ Lost';
                } else {
                  statusText = `${(bet.amount * multiplier).toFixed(2)} KES`;
                }

                return (
                  <tr key={i} style={{ color: statusColor, borderTop: '1px solid #2a3448' }}>
                    <td style={{ padding: '7px 0' }}>{bet.username}</td>
                    <td style={{ textAlign: 'right', padding: '7px 0' }}>{bet.amount.toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '7px 0' }}>{statusText}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
