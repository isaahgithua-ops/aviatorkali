
import { Socket } from 'socket.io-client';
import { useGameStore } from '@/store/gameStore';

export function registerSocketEvents(socket: Socket) {
  const store = useGameStore.getState();
  let lostTimer: ReturnType<typeof setTimeout> | null = null;

  const armLostTimer = () => {
    if (lostTimer) return;
    lostTimer = setTimeout(() => {
      store.setConnectionLost(true);
      lostTimer = null;
    }, 2500);
  };

  const clearLostTimer = () => {
    if (!lostTimer) return;
    clearTimeout(lostTimer);
    lostTimer = null;
  };

  socket.removeAllListeners();

  socket.on('game:state', (data) => {
    store.setPhase(data.phase);
    store.setMultiplier(data.multiplier || 1.00);
    store.setRoundId(data.roundId);
    store.setSeedHash(data.seedHash);
    store.setBettingDuration(data.bettingDuration || 8000);
    store.setBettingStartedAt(data.bettingStartedAt);
    if (data.history?.length) {
      store.setHistory(data.history.slice(0, 60));
    }
    if (data.activeBets) {
      store.setActiveBets(data.activeBets);
    }
    store.setConnected(true);
    store.setConnectionLost(false);
  });

  socket.on('game:phase', (data) => {
    store.setPhase(data.phase);
    if (data.roundId) store.setRoundId(data.roundId);
    if (data.seedHash) store.setSeedHash(data.seedHash);
    if (data.bettingDuration) store.setBettingDuration(data.bettingDuration);
    if (data.bettingStartedAt) store.setBettingStartedAt(data.bettingStartedAt);
    if (data.phase === 'betting') {
      store.setMultiplier(1.00);
      store.setCrashPoint(null);
      store.setMyBet(null);
    }
  });

  socket.on('game:tick', (data) => {
    store.setMultiplier(data.multiplier);
  });

  socket.on('game:crashed', (data) => {
    store.setPhase('crashed');
    store.setCrashPoint(data.crashPoint);
    store.setMultiplier(data.crashPoint);
    store.addCrashPoint(data.crashPoint);
    if (data.serverSeed) store.setServerSeed(data.serverSeed);
  });

  socket.on('game:bets', (bets) => {
    store.setActiveBets(bets || []);
  });

  socket.on('game:history', (history) => {
    if (history?.length) {
      store.setHistory(history.slice(0, 60));
    }
  });

  socket.on('bet:placed', (data) => {
    store.setMyBet({ amount: data.amount, autoCashout: null });
  });

  socket.on('bet:cashout', (data) => {
    store.setMyLastCashout({ multiplier: data.multiplier, payout: data.payout });
    store.setMyBet(null);
    store.setBalance(data.balance);
  });

  socket.on('wallet:update', (data) => {
    store.setBalance(data.balance);
  });

  socket.on('admin:broadcast', (data) => {
    store.setAdminBroadcast(data);
    setTimeout(() => store.setAdminBroadcast(null), 7000);
  });

  socket.on('admin:rain', (data) => {
    store.setRainNotification(data);
    store.setBalance((parseFloat(store.balance) + (data.amount || 0)).toFixed(2));
    setTimeout(() => store.setRainNotification(null), 7000);
  });

  socket.on('chat:message', (msg) => {
    store.addMessage(msg);
  });

  socket.on('error', (data) => {
    console.error('[Socket] Error:', data.message);
  });

  socket.on('connect', () => {
    clearLostTimer();
    store.setConnected(true);
    store.setConnectionLost(false);
    const token = useGameStore.getState().token;
    if (token) socket.emit('auth', token);
  });

  socket.on('disconnect', () => {
    store.setConnected(false);
    armLostTimer();
  });

  socket.on('connect_error', (err) => {
    console.error('[Socket] Connect error:', err.message);
    armLostTimer();
  });
}
