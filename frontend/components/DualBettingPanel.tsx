
'use client';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { getSocket } from '@/lib/socket';

function normalizePanelId(id: string) {
  return id === 'B' ? 'B' : 'A';
}

function BetPanel({ panelId }: { panelId: string }) {
  const { phase, token, balance, multiplier, activeBets, userId, username, depositCount, role } = useGameStore();
  const [amount, setAmount] = useState('10.00');
  const [autoCashout, setAutoCashout] = useState('');
  const [isAuto, setIsAuto] = useState(false);
  const [error, setError] = useState('');
  const [queuedBet, setQueuedBet] = useState<{ amount: number; autoCashout: number | null } | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const panelBet = activeBets.find((bet) => {
    if (bet.status !== 'active' || bet.isBot) return false;
    if (!bet.betId) return false;
    const belongsToUser = (userId && bet.odlutUserId === userId) || (!!username && bet.username === username);
    return belongsToUser && normalizePanelId(bet.betId) === panelId;
  });

  const hasActiveBet = Boolean(panelBet);
  const isAdmin = role === 'ADMIN';
  const quickBetValues = [100, 200, 500, 10000];

  const showTimedError = (message: string) => {
    setError(message);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => setError(''), 2500);
  };

  useEffect(() => {
    return () => { if (errorTimerRef.current) clearTimeout(errorTimerRef.current); };
  }, []);

  useEffect(() => {
    if (phase !== 'betting' || !queuedBet || hasActiveBet) return;
    const socket = getSocket(token);
    socket.emit('bet:place', { amount: queuedBet.amount, autoCashout: queuedBet.autoCashout, betId: panelId });
    setQueuedBet(null);
  }, [phase, queuedBet, hasActiveBet, token, panelId]);

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const updated = Math.max(10, current + delta);
    setAmount(updated.toFixed(2));
  };

  const placeBet = () => {
    setError('');
    const val = Number.parseFloat(amount);
    if (!Number.isFinite(val) || val <= 0) { setError('Invalid amount'); return; }
    if (val < 10) { setError('Min bet: 10 KES'); return; }
    if (!isAdmin && depositCount <= 0) {
      showTimedError('YOU MUST HAVE AT LEAST ONE SUCCESSFUL DEPOSIT BEFORE PLACING BETS');
      return;
    }
    if (val > Number.parseFloat(balance)) { setError('Insufficient balance'); return; }

    const payload = { amount: val, autoCashout: autoCashout ? Number.parseFloat(autoCashout) : null };
    if (phase !== 'betting') {
      setQueuedBet(payload);
      return;
    }

    const socket = getSocket(token);
    socket.emit('bet:place', { ...payload, betId: panelId });
  };

  const cancelQueuedBet = () => {
    setQueuedBet(null);
    setError('');
  };

  const cashout = () => {
    const socket = getSocket(token);
    socket.emit('bet:cashout', { betId: panelId });
  };

  const baseAmount = panelBet?.amount ?? Number.parseFloat(amount);
  const potentialWin = hasActiveBet ? (baseAmount * multiplier).toFixed(2) : '0.00';
  const canCashout = phase === 'flying' && hasActiveBet;
  const hasQueuedBet = Boolean(queuedBet);

  const fmtKES = (val: string | number) => {
    const n = typeof val === 'string' ? Number.parseFloat(val) : val;
    return Number.isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00';
  };

  return (
    <div className="rounded-[14px] overflow-hidden" style={{ background: '#181c24', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="p-2">
        <div className="flex p-1 gap-1 rounded-full" style={{ background: '#0d1119' }}>
          <button onClick={() => setIsAuto(false)} className={"flex-1 py-1.5 px-2 rounded-full text-[11px] font-semibold " + (!isAuto ? 'text-white' : 'text-slate-400')} style={{ background: !isAuto ? '#3c414d' : 'transparent' }}>Bet</button>
          <button onClick={() => setIsAuto(true)} className={"flex-1 py-1.5 px-2 rounded-full text-[11px] font-semibold " + (isAuto ? 'text-white' : 'text-slate-400')} style={{ background: isAuto ? '#3c414d' : 'transparent' }}>Auto</button>
        </div>
      </div>

      <div className="px-2 pb-2">
        <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button onClick={() => adjustAmount(-10)} disabled={hasActiveBet || hasQueuedBet} style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#2a2f3a', color: '#cbd5e1', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, opacity: (hasActiveBet || hasQueuedBet) ? 0.3 : 1 }}>−</button>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={hasActiveBet || hasQueuedBet} style={{ flex: 1, minWidth: 0, padding: '6px 4px', borderRadius: '999px', color: '#fff', fontSize: '14px', fontWeight: 700, textAlign: 'center', border: '2px solid rgba(255,255,255,0.14)', background: '#171d2a', outline: 'none' }} />
              <button onClick={() => adjustAmount(10)} disabled={hasActiveBet || hasQueuedBet} style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#2a2f3a', color: '#cbd5e1', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, opacity: (hasActiveBet || hasQueuedBet) ? 0.3 : 1 }}>+</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {quickBetValues.map((amt) => (
                <button key={amt} onClick={() => setAmount((parseFloat(amount) + amt).toFixed(2))} disabled={hasActiveBet || hasQueuedBet} style={{ height: '28px', borderRadius: '999px', fontSize: '11px', fontWeight: 500, background: '#202634', color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.1)', opacity: (hasActiveBet || hasQueuedBet) ? 0.3 : 1 }}>{amt.toLocaleString()}</button>
              ))}
            </div>
          </div>

          <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex' }}>
            {hasActiveBet ? (
              <button
                onClick={cashout}
                disabled={!canCashout}
                style={{ flex: 1, background: 'linear-gradient(135deg, #ff8c00 0%, #f7931e 100%)', color: '#fff', borderRadius: '12px', boxShadow: '0 4px 14px rgba(255,140,0,0.55)', height: '88px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '5px', border: 'none', cursor: canCashout ? 'pointer' : 'not-allowed', opacity: canCashout ? 1 : 0.6, animation: canCashout ? 'pulse 1s infinite' : 'none', padding: '0 8px' }}
              >
                <span style={{ fontSize: 'clamp(16px, 5vw, 24px)', lineHeight: 1, fontWeight: 800 }}>Cash Out</span>
                <span style={{ fontSize: 'clamp(12px, 3.5vw, 15px)', lineHeight: 1, fontWeight: 600, opacity: 0.95 }}>{fmtKES(potentialWin)} KES</span>
              </button>
            ) : hasQueuedBet ? (
              <button
                onClick={cancelQueuedBet}
                style={{ flex: 1, background: '#b91c1c', color: '#fff', borderRadius: '12px', boxShadow: '0 4px 14px rgba(185,28,28,0.5)', height: '88px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', border: 'none', cursor: 'pointer', padding: '0 8px' }}
              >
                <span style={{ fontSize: 'clamp(18px, 5vw, 24px)', lineHeight: 1, fontWeight: 800 }}>Cancel</span>
                <span style={{ fontSize: 'clamp(10px, 3vw, 12px)', lineHeight: 1, fontWeight: 600, opacity: 0.9 }}>Waiting for next round</span>
              </button>
            ) : (
              <button
                onClick={placeBet}
                style={{ flex: 1, background: '#2eb82e', color: '#fff', borderRadius: '12px', boxShadow: '0 4px 14px rgba(46,184,46,0.5)', height: '88px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '5px', border: 'none', cursor: 'pointer', padding: '0 8px' }}
              >
                <span style={{ fontSize: 'clamp(20px, 6vw, 28px)', lineHeight: 1, fontWeight: 800 }}>Bet</span>
                <span style={{ fontSize: 'clamp(12px, 3.5vw, 15px)', lineHeight: 1, fontWeight: 600, opacity: 0.95 }}>{fmtKES(amount)} KES</span>
              </button>
            )}
          </div>
        </div>

        {isAuto && (
          <input type="number" value={autoCashout} onChange={(e) => setAutoCashout(e.target.value)} placeholder="Auto Cashout (e.g. 2.00)" disabled={hasActiveBet || hasQueuedBet} style={{ width: '100%', marginTop: '8px', padding: '6px 8px', borderRadius: '8px', color: '#fff', fontSize: '12px', background: '#252a35', border: '1px solid rgba(255,255,255,0.1)', outline: 'none', boxSizing: 'border-box' }} />
        )}

        {error && <div style={{ marginTop: '8px', padding: '8px', borderRadius: '6px', textAlign: 'center', fontSize: '12px', color: '#f87171', background: 'rgba(239,68,68,0.1)' }}>{error}</div>}
      </div>
    </div>
  );
}

export default function DualBettingPanel() {
  return (
    <div style={{ borderRadius: '16px', padding: '10px', background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{ display: 'grid', gap: '8px' }}>
        <BetPanel panelId="A" />
        <BetPanel panelId="B" />
      </div>
    </div>
  );
}
