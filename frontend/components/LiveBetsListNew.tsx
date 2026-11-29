
'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '@/store/gameStore';

type FakeBet = {
  username: string;
  amount: number;
  status: 'active' | 'cashed_out' | 'lost';
  payout: number;
  cashoutMultiplier?: number;
  isBot: boolean;
};

const avatarPhotos = [
  '/avatars/cat.svg',
  '/avatars/pineapple.svg',
  '/avatars/dog.svg',
  '/avatars/banana.svg',
  '/avatars/fox.svg',
  '/avatars/bird.svg',
  '/avatars/panda.svg',
  '/avatars/lion.svg',
];

export default function LiveBetsListNew() {
  const activeBets = useGameStore((s) => s.activeBets);
  const username = useGameStore((s) => s.username);
  const roundId = useGameStore((s) => s.roundId);
  const phase = useGameStore((s) => s.phase);
  const [tab, setTab] = useState<'all' | 'top'>('all');
  const [onlinePlayers, setOnlinePlayers] = useState(1500);
  const [fakeBets, setFakeBets] = useState<FakeBet[]>([]);
  const settledRoundRef = useRef<string | null>(null);

  useEffect(() => {
    const fluctuate = () => {
      const base = 500 + Math.floor(Math.random() * 3000);
      setOnlinePlayers(base);
    };
    fluctuate();
    const timer = setInterval(fluctuate, 2000 + Math.random() * 1500);
    return () => clearInterval(timer);
  }, []);

  const aliasFor = (name: string) => {
    const base = String(
      Math.abs(name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) % 9000 + 1000
    );
    return `${base[0]}***${base[base.length - 1]}`;
  };

  const avatarFor = (name: string) => {
    const source = (name || '0000').toLowerCase();
    const hash = source.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return avatarPhotos[hash % avatarPhotos.length];
  };

  const sortedBets = [...activeBets].sort((a, b) => b.amount - a.amount);
  const topBets = sortedBets.slice(0, 10);
  const sourceBets = tab === 'all' ? sortedBets : topBets;

  useEffect(() => {
    const nextFakeBets: FakeBet[] = Array.from({ length: 30 }, (_, idx) => {
      let staked: number;
      if (idx < 4) {
        staked = Math.floor(2500 + Math.random() * 7500);
      } else {
        staked = Math.floor(10 + Math.random() * 9989);
      }
      return {
        username: `user-${idx + 1}`,
        amount: staked,
        status: 'active' as const,
        payout: 0,
        cashoutMultiplier: undefined,
        isBot: true,
      };
    });
    setFakeBets(nextFakeBets);
    settledRoundRef.current = null;
  }, [roundId]);

  useEffect(() => {
    if (phase !== 'crashed' || settledRoundRef.current === roundId) return;
    setFakeBets((prev) =>
      prev.map((bet, idx) => {
        const lossChance = idx < 4 ? 0.25 : 0.35;
        const cashed = Math.random() > lossChance;
        if (!cashed) {
          return { ...bet, status: 'lost', payout: 0, cashoutMultiplier: undefined };
        }
        let cashoutMultiplier: number;
        if (idx < 4) {
          cashoutMultiplier = Number((1.15 + Math.random() * 1.85).toFixed(2));
        } else {
          const roll = Math.random();
          if (roll < 0.5) {
            cashoutMultiplier = Number((1.05 + Math.random() * 0.95).toFixed(2));
          } else if (roll < 0.85) {
            cashoutMultiplier = Number((2.0 + Math.random() * 2.5).toFixed(2));
          } else {
            cashoutMultiplier = Number((4.5 + Math.random() * 6.0).toFixed(2));
          }
        }
        const payout = Number((bet.amount * cashoutMultiplier).toFixed(2));
        return { ...bet, status: 'cashed_out', payout, cashoutMultiplier };
      })
    );
    settledRoundRef.current = roundId;
  }, [phase, roundId]);

  const displayBets = useMemo(() => {
    const rows = [...sourceBets, ...fakeBets];
    rows.sort((a, b) => b.amount - a.amount);
    return rows.slice(0, 30);
  }, [sourceBets, fakeBets]);

  const maskUsername = (name: string): string => aliasFor(name || '0000');

  return (
    <div
      className="rounded-2xl overflow-hidden h-full"
      style={{
        background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)',
        border: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div className="p-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm font-semibold text-white">Live Bets</span>
          </div>
          <span className="text-[10px] text-green-400 font-semibold">{new Intl.NumberFormat('de-DE').format(onlinePlayers)} users online</span>
        </div>
        <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
          {(['all', 'top'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-1.5 rounded text-xs font-semibold ${
                tab === t ? 'bg-green-500 text-black' : 'text-slate-400'
              }`}
            >
              {t === 'all' ? 'All Bets' : 'Top Bets'}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-4 overflow-y-auto" style={{ maxHeight: 520 }}>
        {displayBets.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">No bets yet</div>
        ) : (
          <div className="space-y-2">
            {displayBets.map((bet, i) => {
              const isOwn = bet.username === username;
              const hasCashedOut = bet.status === 'cashed_out';
              const stakedAmount = Number(bet.amount || 0).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });
              const cashedOutAmount = hasCashedOut
                ? Number(bet.payout || 0).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : '0.00';

              return (
                <div
                  key={i}
                  className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 p-3 rounded-xl ${
                    isOwn ? 'ring-1 ring-green-500/30' : ''
                  } ${hasCashedOut ? 'ring-1 ring-yellow-500/30' : ''}`}
                  style={{ background: 'rgba(255,255,255,0.03)' }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={avatarFor(bet.username)}
                      alt={bet.username}
                      className="w-8 h-8 rounded-full object-cover"
                      loading="lazy"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className={`text-sm font-medium truncate ${isOwn ? 'text-green-400' : 'text-white'}`}>
                          {isOwn ? bet.username : maskUsername(bet.username)}
                        </span>
                        {isOwn && (
                          <span className="text-[8px] px-1 rounded bg-green-500/20 text-green-400">YOU</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-center min-w-0">
                    <div className="text-[10px] text-slate-500">Staked</div>
                    <div className="text-xs sm:text-sm font-bold text-white truncate">{stakedAmount} KES</div>
                  </div>

                  <div className="text-right min-w-0">
                    <div className="text-[10px] text-slate-500">Cashed Out</div>
                    <div className={`text-xs sm:text-sm font-bold truncate ${hasCashedOut ? 'text-yellow-400' : 'text-slate-300'}`}>
                      {cashedOutAmount} KES
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
