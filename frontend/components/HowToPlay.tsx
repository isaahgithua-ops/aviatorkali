
'use client';
import { useState } from 'react';

export default function HowToPlay() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-slate-200"
        style={{ background: 'rgba(255,255,255,0.05)' }}
      >
        How To Play
      </button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">How To Play</h2>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white text-2xl">×</button>
            </div>
            <div className="space-y-4 text-sm text-slate-300">
              <div className="p-3 rounded-xl" style={{ background: 'rgba(34,197,94,0.1)' }}>
                <div className="font-semibold text-green-400 mb-1">1. Place Your Bet</div>
                <p className="text-slate-400">Enter your bet amount before the round starts.</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(234,179,8,0.1)' }}>
                <div className="font-semibold text-yellow-400 mb-1">2. Watch The Multiplier</div>
                <p className="text-slate-400">The plane takes off and the multiplier increases.</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)' }}>
                <div className="font-semibold text-red-400 mb-1">3. Cash Out In Time</div>
                <p className="text-slate-400">Cash out before the plane crashes to win.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
