
'use client';

import { useGameStore } from '@/store/gameStore';

function badgeColor(value: number): string {
  if (value < 2) return '#ef4444';
  if (value < 10) return '#eab308';
  return '#22c55e';
}

export default function GameHistory() {
  const history = useGameStore((s) => s.history);

  return (
    <div className="aviator-card px-3 md:px-4 py-2 md:py-3">
      <div className="flex items-center gap-2 md:gap-3 mb-2">
        <span className="text-[10px] md:text-xs uppercase tracking-widest text-slate-500">Round History</span>
        <div className="h-px flex-1 bg-slate-700" />
      </div>

      <div className="flex gap-1.5 md:gap-2 overflow-x-auto pb-1 whitespace-nowrap">
        {history.length === 0 ? (
          <span className="text-slate-500 text-xs">No history yet</span>
        ) : (
          history.map((cp, i) => (
            <span
              key={i}
              style={{
                background: badgeColor(cp),
                color: '#fff',
                fontSize: 12,
                fontWeight: 600,
                padding: '4px 9px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                boxShadow: cp < 2 ? '0 0 12px rgba(239,68,68,0.4)' : cp < 10 ? '0 0 12px rgba(234,179,8,0.4)' : '0 0 12px rgba(34,197,94,0.4)',
              }}
            >
              {cp.toFixed(2)}x
            </span>
          ))
        )}
      </div>
    </div>
  );
}
