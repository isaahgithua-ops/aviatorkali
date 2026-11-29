
'use client';
import { useState } from 'react';

export default function MenuModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const openModal = (modal: string) => {
    setActiveModal(modal);
    setIsOpen(false);
  };

  const closeModal = () => setActiveModal(null);

  return (
    <>
      {/* Hamburger Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-white/10"
        style={{ background: 'rgba(255,255,255,0.05)' }}
        aria-label="Menu"
      >
        <svg width="18" height="14" viewBox="0 0 18 14" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="18" height="2" rx="1" fill="white"/>
          <rect y="6" width="18" height="2" rx="1" fill="white"/>
          <rect y="12" width="18" height="2" rx="1" fill="white"/>
        </svg>
      </button>

      {/* Menu Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-end p-4" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setIsOpen(false)}>
          <div 
            className="w-56 rounded-xl p-3 mt-12 mr-2" 
            style={{ background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.1)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close X */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Menu</span>
              <button 
                onClick={() => setIsOpen(false)} 
                className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition"
              >
                ×
              </button>
            </div>

            {/* Menu Items */}
            <div className="space-y-1">
              <button 
                onClick={() => openModal('howtoplay')}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                <span>❓</span>
                <span>How To Play</span>
              </button>
              <button 
                onClick={() => openModal('leaderboard')}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                <span>🏆</span>
                <span>Leaderboard</span>
              </button>
              <button 
                onClick={() => openModal('rain')}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                <span>🌧️</span>
                <span>Rain</span>
              </button>
              <button 
                onClick={() => openModal('provablyfair')}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                <span>🔒</span>
                <span>Provably Fair</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* How To Play Modal */}
      {activeModal === 'howtoplay' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }} onClick={closeModal}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">How To Play</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-white text-2xl">×</button>
            </div>
            <div className="space-y-4 text-sm text-slate-300">
              <div className="p-3 rounded-xl" style={{ background: 'rgba(34,197,94,0.1)' }}>
                <div className="font-semibold text-green-400 mb-1">1. Place Your Bet</div>
                <p className="text-slate-400">Enter your bet amount before the round starts.</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(234,179,8,0.1)' }}>
                <div className="font-semibold text-yellow-400 mb-1">2. Watch The Multiplier</div>
                <p className="text-slate-400">The plane takes off and the multiplier increases!</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)' }}>
                <div className="font-semibold text-red-400 mb-1">3. Cash Out In Time</div>
                <p className="text-slate-400">Cash out before the plane crashes to win!</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Modal */}
      {activeModal === 'leaderboard' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }} onClick={closeModal}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Leaderboard</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-white text-2xl">×</button>
            </div>
            <div className="space-y-2">
              {[
                {rank:1,username:'KingAvi',wins:458750,biggest:87420},
                {rank:2,username:'LuckyPilot',wins:312400,biggest:45230},
                {rank:3,username:'JetSetter99',wins:289100,biggest:32180},
                {rank:4,username:'SkyHighBet',wins:245600,biggest:28900},
                {rank:5,username:'CrashMaster',wins:198400,biggest:21500}
              ].map((p) => (
                <div key={p.rank} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: p.rank <= 3 ? 'rgba(234,179,8,0.1)' : 'rgba(255,255,255,0.03)' }}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${p.rank === 1 ? 'bg-yellow-500 text-black' : p.rank === 2 ? 'bg-slate-400 text-black' : p.rank === 3 ? 'bg-amber-700 text-white' : 'bg-slate-700 text-white'}`}>{p.rank}</div>
                  <div className="flex-1">
                    <div className="font-semibold text-white">{p.username}</div>
                    <div className="text-[10px] text-slate-500">Biggest: {p.biggest.toLocaleString()} KES</div>
                  </div>
                  <div className="text-right">
                    <div className="text-green-400 font-bold">{p.wins.toLocaleString()}</div>
                    <div className="text-[10px] text-slate-500">Total Wins</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Rain Modal */}
      {activeModal === 'rain' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }} onClick={closeModal}>
          <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Rain Feature</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-white text-2xl">×</button>
            </div>
            <p className="text-slate-400 text-sm mb-4">Make it rain! Share your winnings with other players.</p>
            <div className="p-4 rounded-xl text-center" style={{ background: 'rgba(234,179,8,0.1)' }}>
              <div className="text-4xl mb-2">💰</div>
              <p className="text-yellow-400 font-semibold">Coming Soon!</p>
            </div>
          </div>
        </div>
      )}

      {/* Provably Fair Modal */}
      {activeModal === 'provablyfair' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }} onClick={closeModal}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Provably Fair</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-white text-2xl">×</button>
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
