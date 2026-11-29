
import { create } from 'zustand';

export type Phase = 'betting' | 'flying' | 'crashed' | 'idle';

export interface BetEntry {
  odlutUserId?: string;
  betId?: 'A' | 'B' | string;
  username: string;
  amount: number;
  status: 'active' | 'cashed_out' | 'lost';
  cashoutMultiplier?: number;
  payout?: number;
  isBot?: boolean;
}

export interface ChatMessage {
  username: string;
  text: string;
  timestamp: string;
}

export interface AdminBroadcast {
  message: string;
  type: string;
  from: string;
  timestamp: string;
}

export interface RainNotification {
  message: string;
  amount: number;
  from: string;
  recipients: number;
  timestamp: string;
}

export interface GameStore {
  // Game state
  phase: Phase;
  multiplier: number;
  roundId: string | null;
  crashPoint: number | null;
  seedHash: string | null;
  serverSeed: string | null;
  nonce: number | null;
  bettingDuration: number;
  bettingStartedAt: number | null;

  // History
  history: number[];

  // Bets
  activeBets: BetEntry[];
  myBet: { amount: number; autoCashout: number | null } | null;
  myLastCashout: { multiplier: number; payout: number } | null;

  // Wallet
  balance: string;
  depositCount: number;

  // Chat
  messages: ChatMessage[];

  // Connection
  connected: boolean;
  connectionLost: boolean;

  // Auth
  token: string | null;
  username: string | null;
  userId: string | null;
  role: string | null;
  phone: string | null;

  // Admin notifications
  adminBroadcast: AdminBroadcast | null;
  rainNotification: RainNotification | null;

  // Actions
  setPhase: (phase: Phase) => void;
  setMultiplier: (m: number) => void;
  setCrashPoint: (cp: number | null) => void;
  setRoundId: (id: string | null) => void;
  setSeedHash: (hash: string | null) => void;
  setServerSeed: (seed: string | null) => void;
  setNonce: (nonce: number | null) => void;
  setBettingDuration: (ms: number) => void;
  setBettingStartedAt: (ts: number | null) => void;
  addCrashPoint: (cp: number) => void;
  setHistory: (history: number[]) => void;
  setActiveBets: (bets: BetEntry[]) => void;
  addBet: (bet: BetEntry) => void;
  updateBet: (username: string, update: Partial<BetEntry>) => void;
  clearBets: () => void;
  setMyBet: (bet: { amount: number; autoCashout: number | null } | null) => void;
  setMyLastCashout: (cashout: { multiplier: number; payout: number } | null) => void;
  setBalance: (balance: string, depositCount?: number) => void;
  addMessage: (msg: ChatMessage) => void;
  setMessages: (msgs: ChatMessage[]) => void;
  setConnected: (connected: boolean) => void;
  setConnectionLost: (lost: boolean) => void;
  setAuth: (token: string, username: string, userId: string, role: string, phone?: string | null) => void;
  clearAuth: () => void;
  setAdminBroadcast: (b: AdminBroadcast | null) => void;
  setRainNotification: (r: RainNotification | null) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  // Initial state
  phase: 'idle',
  multiplier: 1.0,
  roundId: null,
  crashPoint: null,
  seedHash: null,
  serverSeed: null,
  nonce: null,
  bettingDuration: 5000,
  bettingStartedAt: null,
  history: [],
  activeBets: [],
  myBet: null,
  myLastCashout: null,
  balance: '0.00',
  depositCount: 0,
  messages: [],
  connected: false,
  connectionLost: false,
  adminBroadcast: null,
  rainNotification: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
  username: typeof window !== 'undefined' ? localStorage.getItem('username') : null,
  userId: typeof window !== 'undefined' ? localStorage.getItem('userId') : null,
  role: typeof window !== 'undefined' ? localStorage.getItem('role') : null,
  phone: typeof window !== 'undefined' ? localStorage.getItem('phone') : null,

  // Actions
  setPhase: (phase) => set({ phase }),
  setMultiplier: (multiplier) => set({ multiplier }),
  setCrashPoint: (crashPoint) => set({ crashPoint }),
  setRoundId: (roundId) => set({ roundId }),
  setSeedHash: (seedHash) => set({ seedHash }),
  setServerSeed: (serverSeed) => set({ serverSeed }),
  setNonce: (nonce) => set({ nonce }),
  setBettingDuration: (bettingDuration) => set({ bettingDuration }),
  setBettingStartedAt: (bettingStartedAt) => set({ bettingStartedAt }),

  addCrashPoint: (cp) =>
    set((state) => ({
      history: [cp, ...state.history].slice(0, 60),
    })),

  setHistory: (history) => set({ history: history.slice(0, 60) }),

  setActiveBets: (activeBets) => set({ activeBets }),

  addBet: (bet) =>
    set((state) => ({
      activeBets: [...state.activeBets, bet],
    })),

  updateBet: (username, update) =>
    set((state) => ({
      activeBets: state.activeBets.map((b) =>
        b.username === username ? { ...b, ...update } : b
      ),
    })),

  clearBets: () => set({ activeBets: [], myBet: null }),

  setMyBet: (myBet) => set({ myBet }),
  setMyLastCashout: (myLastCashout) => set({ myLastCashout }),
  setBalance: (balance, depositCount) => set((state) => ({
    balance,
    depositCount: Number.isFinite(Number(depositCount)) ? Number(depositCount) : state.depositCount,
  })),

  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages, msg].slice(-50),
    })),

  setMessages: (messages) => set({ messages }),
  setConnected: (connected) => set({ connected }),
  setConnectionLost: (connectionLost) => set({ connectionLost }),

  setAuth: (token, username, userId, role, phone) => {
    const normalizedRole = (role || '').toUpperCase();
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
      localStorage.setItem('username', username);
      localStorage.setItem('userId', userId);
      localStorage.setItem('role', normalizedRole);
      if (phone) localStorage.setItem('phone', phone);
    }
    set({ token, username, userId, role: normalizedRole, phone: phone || null });
  },

  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('userId');
      localStorage.removeItem('role');
      localStorage.removeItem('phone');
    }
    set({ token: null, username: null, userId: null, role: null, phone: null });
  },

  setAdminBroadcast: (adminBroadcast) => set({ adminBroadcast }),
  setRainNotification: (rainNotification) => set({ rainNotification }),
}));
