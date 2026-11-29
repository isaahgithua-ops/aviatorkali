
'use client';
import { useGameStore } from '@/store/gameStore';
export default function Statistics() {
  const history = useGameStore((s) => s.history);
  const avg = history.length ? (history.reduce((a, b) => a + b, 0) / history.length).toFixed(2) : '0.00';
  const max = history.length ? Math.max(...history).toFixed(2) : '0.00';
  const min = history.length ? Math.min(...history).toFixed(2) : '0.00';
  const above2x = history.filter(h => h >= 2).length;
  const above5x = history.filter(h => h >= 5).length;
  const above10x = history.filter(h => h >= 10).length;
  return (
    <div className="rounded-2xl p-4" style={{ background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="flex items-center gap-2 mb-4"><span className="text-lg">📈</span><span className="text-sm font-semibold text-white">Game Statistics</span><span className="ml-auto text-[10px] text-slate-500">Last {history.length} rounds</span></div>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">{[{l:'Average',v:avg+'x',c:'#22c55e'},{l:'Highest',v:max+'x',c:'#8b5cf6'},{l:'Lowest',v:min+'x',c:'#ef4444'},{l:'≥2x',v:String(above2x),c:'#eab308'},{l:'≥5x',v:String(above5x),c:'#f97316'},{l:'≥10x',v:String(above10x),c:'#22c55e'}].map((s,i) => (<div key={i} className="p-3 rounded-xl text-center" style={{ background: 'rgba(255,255,255,0.03)' }}><div className="text-[10px] text-slate-500 uppercase mb-1">{s.l}</div><div className="text-lg font-bold" style={{ color: s.c }}>{s.v}</div></div>))}</div>
    </div>
  );
}
