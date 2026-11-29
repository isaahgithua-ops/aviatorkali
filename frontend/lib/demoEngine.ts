
import { useGameStore } from '@/store/gameStore';

let tickTimer: ReturnType<typeof setInterval> | null = null;
let roundTimer: ReturnType<typeof setTimeout> | null = null;
let currentRoundCrash = 1.0;

const NAMES = [
  'SkyMamba',
  'TurboJet',
  'NairobiAce',
  'CrashKing',
  'SwiftBird',
  'KaliPilot',
  'Jetline44',
  'AeroBoom',
  'RedWing',
  'CloudRider',
  'PilotX',
  'MoonFly',
  'LuckyAvi',
  'FlashBet',
];

function rnd(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function rndInt(min: number, max: number): number {
  return Math.floor(rnd(min, max + 1));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function nextCrashPoint(): number {
  const p = Math.random();
  if (p < 0.55) return parseFloat(rnd(1.05, 2.2).toFixed(2));
  if (p < 0.9) return parseFloat(rnd(2.2, 8.5).toFixed(2));
  return parseFloat(rnd(8.5, 50).toFixed(2));
}

function buildBots(multiplier: number) {
  const total = rndInt(18, 40);
  const bets = Array.from({ length: total }).map(() => {
    const amount = rndInt(10, 3000);
    return {
      username: pick(NAMES) + rndInt(1, 99),
      amount,
      status: 'active' as const,
      cashoutTarget: parseFloat(rnd(1.1, Math.max(1.15, currentRoundCrash * 0.95)).toFixed(2)),
    };
  });

  useGameStore.getState().setActiveBets(
    bets.map((b) => ({ username: b.username, amount: b.amount, status: b.status }))
  );

  return bets;
}

function startRound() {
  const store = useGameStore.getState();
  currentRoundCrash = nextCrashPoint();

  store.setPhase('betting');
  store.setCrashPoint(null);
  store.setServerSeed(null);
  store.setNonce(null);
  store.setMultiplier(1.0);
  store.setBettingDuration(4500);
  store.setBettingStartedAt(Date.now());
  store.setConnectionLost(false);

  const bots = buildBots(1.0);

  roundTimer = setTimeout(() => {
    useGameStore.getState().setPhase('flying');

    let elapsed = 0;
    const tickMs = 120;
    tickTimer = setInterval(() => {
      elapsed += tickMs;
      const t = elapsed / 1000;
      const m = parseFloat((1 + Math.pow(t, 1.7) * 0.92).toFixed(2));
      useGameStore.getState().setMultiplier(m);

      const { activeBets, updateBet } = useGameStore.getState();
      activeBets.forEach((b) => {
        if (b.status !== 'active') return;
        const bot = bots.find((x) => x.username === b.username);
        if (bot && m >= bot.cashoutTarget) {
          const payout = parseFloat((b.amount * bot.cashoutTarget).toFixed(2));
          updateBet(b.username, {
            status: 'cashed_out',
            cashoutMultiplier: bot.cashoutTarget,
            payout,
          });
        }
      });

      if (m >= currentRoundCrash) {
        if (tickTimer) {
          clearInterval(tickTimer);
          tickTimer = null;
        }

        const state = useGameStore.getState();
        state.setPhase('crashed');
        state.setCrashPoint(currentRoundCrash);
        state.addCrashPoint(currentRoundCrash);

        const nowBets = state.activeBets;
        nowBets.forEach((b) => {
          if (b.status === 'active') {
            state.updateBet(b.username, { status: 'lost' });
          }
        });

        roundTimer = setTimeout(() => {
          startRound();
        }, 2200);
      }
    }, tickMs);
  }, 4500);
}

export function startDemoEngine() {
  if (tickTimer || roundTimer) return;

  const store = useGameStore.getState();
  const alreadySeeded = store.messages.some((m) => m.username === 'System');
  if (!alreadySeeded) {
    store.addMessage({
      username: 'System',
      text: 'Demo mode active: showing simulated live rounds and bettors.',
      timestamp: new Date().toISOString(),
    });
  }

  startRound();
}

export function stopDemoEngine() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (roundTimer) {
    clearTimeout(roundTimer);
    roundTimer = null;
  }
}
