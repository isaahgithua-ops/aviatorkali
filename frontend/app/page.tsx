
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Rajdhani } from 'next/font/google';
import { useGameStore } from '@/store/gameStore';
import { getSocket, disconnectSocket } from '@/lib/socket';
import { registerSocketEvents } from '@/lib/socketEvents';
import { claimBonus, getWallet } from '@/lib/api';
import { soundManager } from '@/lib/sounds';
import GameCanvasNew from '@/components/GameCanvasNew';
import DualBettingPanel from '@/components/DualBettingPanel';
import LiveBetsListNew from '@/components/LiveBetsListNew';
import GameHistoryNew from '@/components/GameHistoryNew';
import LoadingScreen from '@/components/LoadingScreen';

const HowToPlay = dynamic(() => import('@/components/HowToPlay'), { ssr: false });
const Leaderboard = dynamic(() => import('@/components/Leaderboard'), { ssr: false });
const RainFeature = dynamic(() => import('@/components/RainFeature'), { ssr: false });
const ProvablyFair = dynamic(() => import('@/components/ProvablyFair'), { ssr: false });

const rajdhani = Rajdhani({ subsets: ['latin'], weight: ['400', '500', '600', '700'] });

export default function HomePage() {
  const router = useRouter();
  const { token, username, balance, connectionLost, clearAuth, setBalance, phase, role, connected, myLastCashout, adminBroadcast, depositCount } = useGameStore();
  const [isLoading, setIsLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [cashoutToast, setCashoutToast] = useState<{ payout: number; multiplier: number } | null>(null);
  const [bonusToast, setBonusToast] = useState<string | null>(null);
  const [bonusErrorToast, setBonusErrorToast] = useState<string | null>(null);
  const [bonusClaimed, setBonusClaimed] = useState(false);
  const [bonusBusy, setBonusBusy] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('bonusClaimed');
    if (stored === 'true') setBonusClaimed(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!token) { router.replace('/login'); }
  }, [token, router, mounted]);

  useEffect(() => {
    if (!mounted || !token) return;

    const socket = getSocket(token);
    registerSocketEvents(socket);
    socket.connect();

    return () => {
      disconnectSocket();
    };
  }, [token, mounted]);

  useEffect(() => {
    if (!mounted || !token) return;
    getWallet().then((res) => setBalance(res.balance, res.depositCount)).catch(() => {});
  }, [token, setBalance, mounted]);

  useEffect(() => {
    if (!soundEnabled || !mounted) return;
    if (phase === 'flying') {
      soundManager.playTakeoff();
    } else if (phase === 'crashed') {
      soundManager.playCrash();
    }
  }, [phase, soundEnabled, mounted]);

  useEffect(() => {
    soundManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!mounted) return;

    const markInteraction = () => {
      setHasInteracted(true);
      soundManager.unlock();
    };

    window.addEventListener('pointerdown', markInteraction, { once: true });
    window.addEventListener('keydown', markInteraction, { once: true });
    window.addEventListener('touchstart', markInteraction, { once: true });

    return () => {
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('touchstart', markInteraction);
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !soundEnabled || !hasInteracted) return;
    soundManager.playBackground();
  }, [mounted, soundEnabled, hasInteracted]);

  useEffect(() => {
    if (!myLastCashout) return;
    setCashoutToast({ payout: myLastCashout.payout, multiplier: myLastCashout.multiplier });
    const timer = window.setTimeout(() => setCashoutToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [myLastCashout]);

  useEffect(() => {
    if (!bonusToast) return;
    const timer = window.setTimeout(() => setBonusToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [bonusToast]);

  useEffect(() => {
    if (!bonusErrorToast) return;
    const timer = window.setTimeout(() => setBonusErrorToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [bonusErrorToast]);

  function handleLogout() {
    clearAuth();
    disconnectSocket();
  }

  async function handleClaimBonus() {
    if (bonusBusy) return;
    if (bonusClaimed) {
      setBonusErrorToast('Bonus already claimed');
      return;
    }
    const isAdminUser = role === 'ADMIN' || role === 'SUPER_ADMIN';
    if (!isAdminUser && depositCount <= 0) {
      setBonusErrorToast('make a deposit to be able to claim the bonus');
      return;
    }

    try {
      setBonusBusy(true);
      const res = await claimBonus();
      setBalance(res.balance, res.depositCount);
      setBonusClaimed(true);
      if (typeof window !== 'undefined') localStorage.setItem('bonusClaimed', 'true');
      setBonusToast('You successfully claimed your new member bonus 2000');
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to claim bonus';
      if (message.toLowerCase().includes('deposit')) {
        setBonusErrorToast('make a deposit to be able to claim the bonus');
      } else {
        setBonusErrorToast(message);
      }
    } finally {
      setBonusBusy(false);
    }
  }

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

  const avatarPhotoFromName = (name: string | null) => {
    const source = (name || 'Aviator').toLowerCase();
    const hash = source.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return avatarPhotos[hash % avatarPhotos.length];
  };

  const numericBalance = Number.parseFloat(balance || '0');
  const formattedHeaderBalance = Number.isFinite(numericBalance)
    ? (Number.isInteger(numericBalance) ? numericBalance.toLocaleString('en-US') : numericBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    : '0';

  const renderToolsMenu = (menuAlign: 'left' | 'right' = 'right') => (
    <div className="relative">
      <button
        onClick={() => setIsToolsOpen((v) => !v)}
        className="w-9 h-9 rounded-lg flex flex-col items-center justify-center gap-1"
        style={{ background: 'rgba(255,255,255,0.06)' }}
        aria-label="Open menu"
      >
        <span className="block w-4 h-[2px] bg-slate-200" />
        <span className="block w-4 h-[2px] bg-slate-200" />
        <span className="block w-4 h-[2px] bg-slate-200" />
      </button>

      {isToolsOpen && (
        <div
          className={`absolute ${menuAlign === 'left' ? 'left-0' : 'right-0'} top-11 z-40 rounded-xl p-2 min-w-[190px]`}
          style={{ background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          <div className="grid gap-1" onClick={() => setIsToolsOpen(false)}>
            {username && (
              <div className="flex items-center gap-3 rounded-xl px-3 py-2" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <img
                  src={avatarPhotoFromName(username)}
                  alt={username}
                  className="h-9 w-9 rounded-full object-cover"
                  loading="lazy"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-white">{username}</div>
                  <div className="text-[10px] text-slate-500">Player profile</div>
                </div>
              </div>
            )}

            <HowToPlay />
            <Leaderboard />
            <RainFeature />
            <ProvablyFair />

            <button
              onClick={handleClaimBonus}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-yellow-900"
              style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)', opacity: bonusClaimed ? 0.6 : 1 }}
            >
              🎁 Bonus +2000
            </button>

            {(role === 'ADMIN' || role === 'SUPER_ADMIN') && (
              <Link href="/admin" className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-purple-300" style={{ background: 'rgba(168,85,247,0.14)' }}>
                ⚙️ Admin Panel
              </Link>
            )}

            <button
              onClick={() => setSoundEnabled((v) => !v)}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-slate-200"
              style={{ background: 'rgba(255,255,255,0.05)' }}
            >
              Sound: {soundEnabled ? 'On' : 'Off'}
            </button>

            {username && (
              <button
                onClick={handleLogout}
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-left text-rose-300"
                style={{ background: 'rgba(244,63,94,0.14)' }}
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (!mounted) return null;
  if (isLoading) return <LoadingScreen onComplete={() => setIsLoading(false)} />;
  if (!token) return null;

  return (
    <div className={`min-h-screen ${rajdhani.className}`} style={{ background: 'linear-gradient(180deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)' }}>
      {connectionLost && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-red-600 text-white text-center py-2 text-sm font-medium animate-pulse">
          ⚠️ Connection lost - Reconnecting...
        </div>
      )}

      {cashoutToast && (
        <div className="fixed top-3 left-1/2 z-50 w-[calc(100%-24px)] max-w-xl -translate-x-1/2 rounded-xl border border-emerald-300/30 bg-emerald-500 px-4 py-3 text-center text-sm font-bold text-white shadow-2xl">
          Cash out successful: KES {cashoutToast.payout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      )}

      {bonusToast && (
        <div className="fixed top-14 left-1/2 z-50 w-[calc(100%-24px)] max-w-xl -translate-x-1/2 rounded-xl border border-emerald-300/30 bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white shadow-2xl">
          {bonusToast}
        </div>
      )}

      {bonusErrorToast && (
        <div className="fixed top-14 left-1/2 z-50 w-[calc(100%-24px)] max-w-xl -translate-x-1/2 rounded-xl border border-rose-300/30 bg-rose-600 px-4 py-3 text-center text-sm font-bold text-white shadow-2xl">
          {bonusErrorToast}
        </div>
      )}

      {adminBroadcast && (
        <div className={`fixed top-14 left-1/2 z-50 w-[calc(100%-24px)] max-w-lg -translate-x-1/2 rounded-xl px-4 py-3 text-center text-sm font-semibold text-white shadow-2xl transition-all ${adminBroadcast.type === 'warning' ? 'bg-yellow-700 border border-yellow-500/40' : adminBroadcast.type === 'success' ? 'bg-green-700 border border-green-500/40' : 'bg-blue-700 border border-blue-500/40'}`}>
          📢 <span className="font-bold">{adminBroadcast.from}:</span> {adminBroadcast.message}
        </div>
      )}
      
      <div
        className="relative z-10 mx-auto w-full max-w-[2600px] px-1 sm:px-2 md:px-3 py-2 md:py-3"
        style={{
          paddingLeft: 'max(env(safe-area-inset-left), 4px)',
          paddingRight: 'max(env(safe-area-inset-right), 4px)',
        }}
      >
        {/* Header */}
        <header className="rounded-2xl px-3 md:px-5 py-2 md:py-3 mb-3" style={{ background: 'linear-gradient(135deg, #181b22 0%, #11141a 100%)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
          <div className="md:hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-3xl font-black italic leading-none" style={{ color: '#ff0058' }}>Aviator</h1>
                <p className="text-[8px] text-slate-500 tracking-widest uppercase">Official Crash Game</p>
              </div>

              <div className="ml-auto flex flex-col items-end gap-1.5 shrink-0">
                <div className="flex items-center gap-1.5">
                  <Link href="/deposit" className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2937]" style={{ background: '#facc15' }}>Deposit</Link>
                  <Link href="/withdraw" className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white" style={{ background: '#14a44d' }}>Withdraw</Link>
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} title={connected ? 'Connected' : 'Disconnected'} />
                {renderToolsMenu('right')}
                </div>
                {username && (
                  <div className="flex items-center rounded-full px-2 py-1" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div className="text-xs font-bold text-green-400 whitespace-nowrap">{formattedHeaderBalance} KES</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center justify-between gap-2">
            <div>
              <h1 className="text-3xl md:text-5xl font-black italic leading-none" style={{ color: '#ff0058' }}>Aviator</h1>
              <p className="text-[9px] md:text-[10px] text-slate-500 tracking-widest uppercase">Official Crash Game</p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {renderToolsMenu('right')}
              <Link href="/deposit" className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-[#1f2937]" style={{ background: '#facc15' }}>Deposit</Link>
              <Link href="/withdraw" className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-white" style={{ background: '#14a44d' }}>Withdraw</Link>
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} title={connected ? 'Connected' : 'Disconnected'} />
              {username && (
                <div className="flex items-center rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="text-xs sm:text-sm font-bold text-green-400 whitespace-nowrap">{formattedHeaderBalance} KES</div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Game History Bar */}
        <div className="mb-2 sm:mb-3"><GameHistoryNew /></div>

        {/* Main Content */}
        <main className="grid grid-cols-1 xl:grid-cols-[300px_minmax(0,1fr)] gap-2 sm:gap-3">
          {/* Left - Live Bets */}
          <aside className="order-2 xl:order-1">
            <LiveBetsListNew />
          </aside>

          {/* Center - Game Canvas */}
          <section className="order-1 xl:order-2">
            <GameCanvasNew />
            <div className="mt-1 sm:mt-2">
              <DualBettingPanel />
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="mt-4 py-3 text-center" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex items-center justify-center gap-3 mb-1">
            <span className="text-slate-600 text-[10px]">Powered by SPRIBE</span>
            <span className="text-slate-600 text-[10px]">Provably Fair</span>
            <span className="text-slate-600 text-[10px]">Real-time</span>
          </div>
          <p className="text-[9px] text-slate-600">Aviator © 2024 | Play responsibly | 18+</p>
        </footer>
      </div>
    </div>
  );
}
