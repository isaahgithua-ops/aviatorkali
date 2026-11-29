
'use client';
import { useState } from 'react';

export default function ProvablyFair() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-slate-200"
        style={{ background: 'rgba(255,255,255,0.05)' }}
      >
        Provably Fair
      </button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Provably Fair</h2>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white text-2xl">×</button>
            </div>
            <div className="space-y-4 text-sm">
              <p className="text-slate-400">Our game uses a provably fair algorithm. Each round outcome is determined before betting starts.</p>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <div className="text-[10px] text-slate-500 uppercase mb-1">Server Seed Hash</div>
                <div className="text-xs text-slate-300 font-mono break-all">e3b0c44298fc1c149afbf4c8996fb924...</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
