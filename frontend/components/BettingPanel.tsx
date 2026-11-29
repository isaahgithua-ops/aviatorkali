
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';
import { getSocket } from '@/lib/socket';

export default function BettingPanel() {
  const phase = useGameStore((s) => s.phase);
  const balance = useGameStore((s) => s.balance);
  const myBet = useGameStore((s) => s.myBet);
  const myLastCashout = useGameStore((s) => s.myLastCashout);
  const token = useGameStore((s) => s.token);
  const username = useGameStore((s) => s.username);
  const multiplier = useGameStore((s) => s.multiplier);

  const [betAmount, setBetAmount] = useState<number>(10);
  const [autoCashout, setAutoCashout] = useState<string>('');
  const router = useRouter();

  const isAuthenticated = !!token && !!username;

  const handlePlaceBet = () => {
    if (!isAuthenticated || phase !== 'betting' || myBet) return;
    const parsedAuto = autoCashout ? parseFloat(autoCashout) : null;
    const socket = getSocket(token);
    socket.emit('bet:place', { amount: betAmount, autoCashout: parsedAuto });
    useGameStore.getState().setMyBet({ amount: betAmount, autoCashout: parsedAuto });
  };

  const handleCashOut = () => {
    if (!myBet || phase !== 'flying') return;
    const socket = getSocket(token);
    socket.emit('bet:cashout');
  };

  const potentialPayout = myBet ? (myBet.amount * multiplier).toFixed(2) : '0.00';

  return (
    <div className="aviator-card rounded-xl p-4 flex flex-col gap-4" style={{ color: '#dbe6f5' }}>
      {/* Balance */}
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">
          Balance: <span style={{ color: '#2cd64f' }}>{parseFloat(balance).toFixed(2)} KES</span>
        </span>
        <button
          onClick={() => router.push('/deposit')}
          className="text-sm px-3 py-1 rounded-lg font-medium transition-colors"
          style={{ backgroundColor: '#202b3f', color: '#a7b9d8', border: '1px solid #374968' }}
        >
          Deposit
        </button>
      </div>

      {/* Bet Amount */}
      <div className="flex flex-col gap-2">
        <label className="text-sm text-slate-300">Bet Amount</label>
        <input
          type="number"
          min={10}
          max={1000}
          step={0.01}
          value={betAmount}
          onChange={(e) => setBetAmount(Number(e.target.value))}
          className="rounded-lg px-3 py-2 outline-none"
          style={{ backgroundColor: '#101826', color: '#f1f5f9', border: '1px solid #334862' }}
        />
        <div className="flex gap-2">
          {[10, 50, 100, 500].map((v) => (
            <button
              key={v}
              onClick={() => setBetAmount(v)}
              className="flex-1 rounded-lg py-1 text-sm font-medium transition-colors"
              style={{ backgroundColor: '#1e2a3d', color: '#b8c8df', border: '1px solid #32435f' }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Auto Cashout */}
      <div className="flex flex-col gap-2">
        <label className="text-sm text-slate-300">Auto Cashout (optional)</label>
        <input
          type="number"
          min={1.01}
          max={100}
          step={0.01}
          value={autoCashout}
          onChange={(e) => setAutoCashout(e.target.value)}
          placeholder="e.g. 2.00"
          className="rounded-lg px-3 py-2 outline-none"
          style={{ backgroundColor: '#101826', color: '#f1f5f9', border: '1px solid #334862' }}
        />
      </div>

      {/* Place Bet / status messages */}
      {!isAuthenticated ? (
        <p className="text-center text-sm font-medium" style={{ color: '#facc15' }}>
          Login to bet
        </p>
      ) : phase !== 'betting' && !myBet ? (
        <p className="text-center text-sm font-medium" style={{ color: '#facc15' }}>
          Betting closed
        </p>
      ) : null}

      {isAuthenticated && !myBet && (
        <button
          onClick={handlePlaceBet}
          disabled={phase !== 'betting'}
          className="rounded-xl py-3 text-base font-bold transition-opacity"
          style={{
            backgroundColor: '#2cd64f',
            color: '#041107',
            opacity: phase === 'betting' ? 1 : 0.4,
            cursor: phase === 'betting' ? 'pointer' : 'not-allowed',
            boxShadow: '0 0 20px rgba(44,214,79,0.35)',
          }}
        >
          Place Bet
        </button>
      )}

      {/* Cash Out */}
      {myBet && (
        <button
          onClick={handleCashOut}
          disabled={phase !== 'flying'}
          className="rounded-xl py-4 text-lg font-bold transition-opacity"
          style={{
            backgroundColor: '#2cd64f',
            color: '#041107',
            opacity: phase === 'flying' ? 1 : 0.4,
            cursor: phase === 'flying' ? 'pointer' : 'not-allowed',
            boxShadow: '0 0 22px rgba(44,214,79,0.45)',
          }}
        >
          Cash Out - {potentialPayout} KES
        </button>
      )}

      {/* Last cashout result */}
      {myLastCashout && (
        <div
          className="rounded-lg px-4 py-3 text-center text-sm font-semibold"
          style={{ backgroundColor: '#0f3418', color: '#96f5aa', border: '1px solid #1d7d33' }}
        >
          Cashed out at {myLastCashout.multiplier.toFixed(2)}x - Won {myLastCashout.payout.toFixed(2)} KES
        </div>
      )}
    </div>
  );
}
