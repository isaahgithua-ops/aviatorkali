'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';
import Image from 'next/image';

const MATCHES = [
  { time: '18:00', league: 'Zona Premier', home: 'Godaba FC', away: 'Rotami FC', h: 2.10, d: 3.60, a: 3.20, more: 62 },
  { time: '18:00', league: 'Zona Premier', home: 'Teluka United', away: 'Brindavi City', h: 1.75, d: 3.80, a: 4.50, more: 61 },
  { time: '18:30', league: 'Vortex League', home: 'Mopeka Athletic', away: 'Zanfari Rovers', h: 2.30, d: 3.40, a: 2.90, more: 60 },
  { time: '18:30', league: 'Vortex League', home: 'Dukali SC', away: 'Porento Tigers', h: 1.95, d: 3.55, a: 3.65, more: 59 },
  { time: '19:00', league: 'Global Cup', home: 'Wemari Wanderers', away: 'Tolaka FC', h: 3.20, d: 3.25, a: 2.10, more: 63 },
  { time: '19:00', league: 'Global Cup', home: 'Burani Stars', away: 'Loketa Warriors', h: 2.50, d: 3.30, a: 2.65, more: 61 },
  { time: '19:00', league: 'Nexus Division', home: 'Fentori United', away: 'Gabwela City', h: 1.65, d: 3.90, a: 5.00, more: 64 },
  { time: '19:00', league: 'Nexus Division', home: 'Zukabo Dynamo', away: 'Meranti Athletic', h: 2.75, d: 3.20, a: 2.40, more: 60 },
  { time: '19:00', league: 'Alpha Cup', home: 'Porati Hornets', away: 'Delaka FC', h: 1.90, d: 3.55, a: 3.80, more: 62 },
  { time: '19:00', league: 'Alpha Cup', home: 'Bunkosi Rangers', away: 'Truvela SC', h: 2.60, d: 3.20, a: 2.55, more: 59 },
  { time: '19:30', league: 'Storm League', home: 'Yakubu Strikers', away: 'Pentari Blues', h: 2.20, d: 3.45, a: 3.10, more: 65 },
  { time: '19:30', league: 'Storm League', home: 'Luvaki Cosmos', away: 'Grenvati FC', h: 1.80, d: 3.60, a: 4.20, more: 64 },
  { time: '19:30', league: 'Crest Division', home: 'Tunaka Nomads', away: 'Woleba United', h: 2.70, d: 3.15, a: 2.40, more: 61 },
  { time: '20:00', league: 'Crest Division', home: 'Rumaki Saints', away: 'Dorenti City', h: 2.15, d: 3.50, a: 3.15, more: 60 },
  { time: '20:00', league: 'Elite Series', home: 'Kibanda FC', away: 'Suvari Eagles', h: 2.45, d: 3.30, a: 2.70, more: 59 },
  { time: '20:00', league: 'Elite Series', home: 'Mokanta Rebels', away: 'Zerangi SC', h: 2.35, d: 3.30, a: 2.90, more: 62 },
  { time: '20:00', league: 'Titan League', home: 'Bolaki Thunder', away: 'Vintara FC', h: 2.50, d: 3.25, a: 2.65, more: 58 },
  { time: '20:00', league: 'Titan League', home: 'Fureka Athletic', away: 'Gombavi Stars', h: 1.90, d: 3.55, a: 3.80, more: 60 },
  { time: '20:30', league: 'Delta Cup', home: 'Tanvori United', away: 'Brakali FC', h: 1.75, d: 3.60, a: 4.40, more: 59 },
  { time: '20:30', league: 'Delta Cup', home: 'Mukweli Rovers', away: 'Plotani City', h: 2.00, d: 3.50, a: 3.50, more: 61 },
  { time: '20:30', league: 'Apex Series', home: 'Zorendi FC', away: 'Tamuka Warriors', h: 1.77, d: 3.75, a: 4.20, more: 60 },
  { time: '21:00', league: 'Apex Series', home: 'Wabrika United', away: 'Lonveri SC', h: 1.82, d: 3.85, a: 3.80, more: 60 },
  { time: '21:00', league: 'Pulse League', home: 'Dukori Thunder', away: 'Felanta Nomads', h: 2.95, d: 4.20, a: 2.03, more: 60 },
  { time: '21:00', league: 'Pulse League', home: 'Taivaku Blues', away: 'Mubeli Strikers', h: 2.10, d: 3.45, a: 3.20, more: 61 },
  { time: '21:00', league: 'Crown Division', home: 'Ngelaki FC', away: 'Burtona Athletic', h: 1.65, d: 3.80, a: 5.00, more: 60 },
  { time: '21:30', league: 'Crown Division', home: 'Vatari City', away: 'Sundoka Rebels', h: 1.95, d: 3.55, a: 3.80, more: 59 },
  { time: '21:30', league: 'Phoenix Cup', home: 'Dokweli Saints', away: 'Ravenka FC', h: 1.85, d: 3.50, a: 4.10, more: 58 },
  { time: '22:00', league: 'Phoenix Cup', home: 'Tumori Eagles', away: 'Beranka United', h: 2.40, d: 3.30, a: 2.75, more: 57 },
  { time: '22:00', league: 'Fusion League', home: 'Wokeva FC', away: 'Pantori City', h: 2.20, d: 3.40, a: 3.05, more: 56 },
  { time: '22:30', league: 'Fusion League', home: 'Lobaki Stars', away: 'Darveni Rovers', h: 2.50, d: 3.20, a: 2.60, more: 63 },
];

function OddsBtn({ label, value }: { label: string; value: number }) {
  const [active, setActive] = useState(false);
  return (
    <button
      onClick={() => setActive(a => !a)}
      className="flex-1 flex flex-col items-center justify-center rounded-lg py-2 transition-all"
      style={{
        background: active ? '#1a6b3c' : '#1c2e3e',
        border: `1px solid ${active ? '#22c55e' : '#243447'}`,
      }}
    >
      <span className="text-[10px] text-gray-400 leading-none mb-0.5">{label}</span>
      <span className="text-sm font-bold" style={{ color: active ? '#4ade80' : '#f59e0b' }}>{value.toFixed(2)}</span>
    </button>
  );
}

export default function BetsPage() {
  const router = useRouter();
  const { token } = useGameStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (mounted && !token) router.replace('/login');
  }, [mounted, token, router]);

  if (!mounted) return null;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: '#0d1821', fontFamily: "'Segoe UI', Tahoma, Arial, sans-serif", maxWidth: 480, margin: '0 auto' }}
    >
      {/* Header */}
      <div
        className="sticky top-0 z-20 flex items-center justify-between px-4 py-3"
        style={{ background: '#0d1821', borderBottom: '1px solid #1a2a3a' }}
      >
        <span className="text-lg font-bold text-white tracking-wide">Spotybet</span>
        <span className="text-xs px-2 py-1 rounded-full font-semibold" style={{ background: '#1e3a5f', color: '#60a5fa' }}>
          Today
        </span>
      </div>

      {/* Scrollable match list */}
      <div className="flex-1 overflow-y-auto pb-28 px-3 pt-2 space-y-2">
        {MATCHES.map((m, i) => (
          <div
            key={i}
            className="rounded-xl p-3"
            style={{ background: '#111d2a', border: '1px solid #1a2a3a' }}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-bold text-blue-400">{m.time}</span>
              <span className="text-[10px] text-gray-500">Today</span>
              <span className="ml-auto text-[10px] text-gray-500 truncate max-w-[130px]">{m.league}</span>
            </div>
            <div className="mb-2.5">
              <div className="text-sm font-semibold text-white leading-snug">{m.home}</div>
              <div className="text-sm font-semibold text-white leading-snug">{m.away}</div>
            </div>
            <div className="flex gap-1.5">
              <OddsBtn label="1" value={m.h} />
              <OddsBtn label="X" value={m.d} />
              <OddsBtn label="2" value={m.a} />
              <button
                className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold whitespace-nowrap"
                style={{ background: '#1a6b3c', color: '#4ade80', border: '1px solid #166534' }}
              >
                +{m.more} <span className="text-[10px]">›</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom nav */}
      <div
        className="fixed bottom-0 left-1/2 z-30 flex items-end"
        style={{ width: '100%', maxWidth: 480, transform: 'translateX(-50%)', background: '#0d1821', borderTop: '1px solid #1a2a3a' }}
      >
        {/* Home */}
        <button className="flex-1 flex flex-col items-center justify-center py-3 gap-0.5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#22c55e"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
          <span className="text-[10px] font-semibold" style={{ color: '#22c55e' }}>Home</span>
        </button>

        {/* Live */}
        <button className="flex-1 flex flex-col items-center justify-center py-3 gap-0.5 opacity-50" disabled>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#9ca3af"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
          <span className="text-[10px] font-semibold text-gray-500">Live</span>
        </button>

        {/* Aviator — raised center button */}
        <div className="flex-1 flex flex-col items-center" style={{ marginTop: -22 }}>
          <button
            onClick={() => { window.location.href = '/'; }}
            className="rounded-full overflow-hidden shadow-2xl flex items-center justify-center"
            style={{ width: 64, height: 64, border: '3px solid #22c55e', background: '#0d1821' }}
          >
            <Image
              src="/aviator-btn.jpg"
              alt="Aviator"
              width={64}
              height={64}
              className="w-full h-full object-cover rounded-full"
              priority
            />
          </button>
          <span className="text-[10px] font-semibold mt-1 mb-1" style={{ color: '#4ade80' }}>Aviator</span>
        </div>

        {/* My Bets */}
        <button className="flex-1 flex flex-col items-center justify-center py-3 gap-0.5 opacity-50" disabled>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#9ca3af"><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-7-6zm-1 15H8v-2h4v2zm3-4H8v-2h7v2zm0-4H8V8h7v2z"/></svg>
          <span className="text-[10px] font-semibold text-gray-500">My Bets</span>
        </button>

        {/* Account */}
        <button
          onClick={() => { window.location.href = '/withdraw'; }}
          className="flex-1 flex flex-col items-center justify-center py-3 gap-0.5"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#9ca3af"><path d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v2h20v-2c0-3.3-6.7-5-10-5z"/></svg>
          <span className="text-[10px] font-semibold text-gray-500">Account</span>
        </button>
      </div>
    </div>
  );
}
