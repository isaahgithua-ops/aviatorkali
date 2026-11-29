
'use client';
import { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import api from '@/lib/api';

export default function RainFeature() {
  const [isOpen, setIsOpen] = useState(false);
  const [adminAmount, setAdminAmount] = useState('');
  const [adminMsg, setAdminMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState('');

  const role = useGameStore(s => s.role);
  const rainNotification = useGameStore(s => s.rainNotification);
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';

  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (rainNotification) {
      setShowBanner(true);
      const t = setTimeout(() => setShowBanner(false), 6000);
      return () => clearTimeout(t);
    }
  }, [rainNotification]);

  const sendRain = async () => {
    const amt = parseFloat(adminAmount);
    if (!amt || amt <= 0) { setResult('Enter a valid amount'); return; }
    setSending(true);
    setResult('');
    try {
      const r = await api.post('/api/admin/rain', { amount: amt, message: adminMsg || undefined });
      setResult(`✓ Rain sent! ${r.data.recipients} players each got KES ${r.data.perUser}`);
      setAdminAmount(''); setAdminMsg('');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setResult(`✗ ${err.response?.data?.message || 'Failed'}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {showBanner && rainNotification && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[200] w-full max-w-sm px-4 pointer-events-none">
          <div className="rounded-2xl p-4 text-center shadow-2xl"
            style={{ background: 'linear-gradient(135deg, #0a2010, #061a0d)', border: '2px solid rgba(34,197,94,0.5)', boxShadow: '0 0 24px rgba(34,197,94,0.3)' }}>
            <div className="text-3xl mb-1">🌧️</div>
            <p className="text-yellow-400 font-black text-lg">It&apos;s Raining!</p>
            <p className="text-green-300 text-sm font-semibold">+KES {(rainNotification.amount || 0).toLocaleString()} added to your wallet</p>
            {rainNotification.message && <p className="text-slate-400 text-xs mt-1">{rainNotification.message}</p>}
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(true)}
        className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-slate-200"
        style={{ background: 'rgba(255,255,255,0.05)' }}
      >
        🌧️ Rain
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="w-full max-w-sm rounded-2xl" style={{ background: 'linear-gradient(180deg, #1a2a0a 0%, #0d1117 100%)', border: '1px solid rgba(34,197,94,0.15)' }}>
            <div className="flex items-center justify-between p-5 border-b border-white/5">
              <div>
                <h2 className="text-lg font-bold text-white">🌧️ Rain Feature</h2>
                <p className="text-xs text-slate-500 mt-0.5">Share bonuses with the community</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-white text-2xl leading-none transition">×</button>
            </div>

            <div className="p-5 space-y-4">
              {isAdmin ? (
                <>
                  <p className="text-xs text-slate-400">As an admin, you can drop a bonus that is split among all currently online players.</p>
                  <div>
                    <label className="text-xs text-slate-500 block mb-1">Total Amount (KES)</label>
                    <input type="number" value={adminAmount} onChange={e => setAdminAmount(e.target.value)} placeholder="e.g. 5000"
                      className="w-full p-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-green-500/50" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 block mb-1">Custom Message (optional)</label>
                    <input type="text" value={adminMsg} onChange={e => setAdminMsg(e.target.value)} placeholder="It&apos;s raining bonuses!"
                      className="w-full p-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-green-500/50" />
                  </div>
                  {result && (
                    <p className={`text-xs text-center font-medium ${result.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>{result}</p>
                  )}
                  <button onClick={sendRain} disabled={sending}
                    className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-50"
                    style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)' }}>
                    {sending ? 'Sending...' : '🌧️ Make It Rain'}
                  </button>
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="text-4xl mb-3">🌧️</div>
                  <p className="text-white font-semibold">Rain Bonus</p>
                  <p className="text-slate-400 text-sm mt-2">When an admin makes it rain, all online players receive a free bonus credited to their wallet automatically.</p>
                  <div className="mt-4 p-3 rounded-xl" style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.15)' }}>
                    <p className="text-green-400 text-xs font-medium">Stay online to catch the next rain! 💧</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
