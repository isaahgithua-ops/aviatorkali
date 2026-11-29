
'use client';
import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';

export default function GameHistoryNew() {
  const history = useGameStore((s) => s.history);
  const [showAll, setShowAll] = useState(false);
  const getColor = (v: number) => (v >= 10 ? '#ec4899' : v >= 2 ? '#a855f7' : '#38bdf8');
  const previewVisible = history.slice(0, 12);
  const fullVisible = history.slice(0, 60);
  const hasMore = history.length > previewVisible.length;

  return (
    <div className="relative rounded-xl px-2 py-1 sm:px-3 sm:py-1.5" style={{ background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="flex items-center gap-2">
        <div className="flex-1 flex flex-nowrap gap-x-2 gap-y-1 overflow-hidden whitespace-nowrap">
        {history.length === 0 ? <span className="text-slate-500 text-[11px] py-1">No history yet</span> : previewVisible.map((cp, i) => (
          <span key={i} className="text-xs sm:text-sm font-medium leading-none" style={{ color: getColor(cp) }}>{cp.toFixed(2)}x</span>
        ))}
        </div>
        {hasMore && !showAll && (
          <button
            onClick={() => setShowAll(true)}
            className="text-slate-400 hover:text-slate-200 text-sm leading-none px-1"
            aria-label="Show full history"
          >
            ...
          </button>
        )}
      </div>

      <div className={`${showAll ? 'mt-1.5 pt-1.5 border-t border-white/10' : 'hidden'}`}>
        <div className="relative rounded-lg px-2 py-2" style={{ background: 'rgba(0,0,0,0.18)' }}>
          <div className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Round History</div>
          <button
            onClick={() => setShowAll(false)}
            className="absolute right-1.5 top-1 text-slate-300 hover:text-white text-xs leading-none w-5 h-5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.08)' }}
            aria-label="Close history"
          >
            X
          </button>

          <div className="flex flex-wrap gap-x-3 gap-y-1 pr-7">
            {fullVisible.map((cp, i) => (
              <span key={i} className="text-sm font-medium leading-none" style={{ color: getColor(cp) }}>{cp.toFixed(2)}x</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
