
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';

type AuthState = 'loading' | 'authorized' | 'unauthorized';
type Tab = 'dashboard' | 'live' | 'transactions' | 'users' | 'leaderboard' | 'settings';

interface AdminStats {
  totalRounds: number;
  totalBets: number;
  totalWagered: number;
  totalPayouts: number;
  averageCrashPoint: number;
  connectedClients: number;
  currentPhase: string;
  currentMultiplier: number;
  roundNumber: number;
}

interface AdminUser {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  balance: string;
  depositCount?: number;
  totalDeposited?: number;
  role: string;
  isActive: boolean;
  createdAt?: string;
}

interface Transaction {
  id: string;
  type: string;
  userId: string;
  amount: number;
  status: string;
  createdAt: string;
  phone?: string;
  reference?: string;
  mpesaReceiptNumber?: string;
  reason?: string;
}

interface Settings {
  minBet: number;
  maxBet: number;
  bettingDuration: number;
  multiplierSpeed: number;
  houseEdge: number;
  withdrawPopupMessage?: string;
  withdrawPopupEnabled?: boolean;
  withdrawPopupTTL?: number;
}

interface LeaderboardPlayer {
  rank: number;
  id: string;
  username: string;
  phone: string;
  balance: number;
  depositCount: number;
  totalDeposited: number;
  totalWagered: number;
  totalWon: number;
  biggestWin: number;
  role: string;
}

interface FinancialSummary {
  today: { deposits: number; withdrawals: number; pending: number; failed: number; count: number };
  week: { deposits: number; withdrawals: number; pending: number; failed: number; count: number };
  all: { deposits: number; withdrawals: number; pending: number; failed: number; count: number };
  totalPlayerBalances: number;
  gameProfit: number;
  totalWagered: number;
  totalPayouts: number;
  totalRounds: number;
  crashHistory: number[];
}

interface OnlinePlayer {
  userId: string;
  username: string;
  balance: string;
  role: string;
  socketId: string;
}

interface UserProfile extends AdminUser {
  totalWagered: number;
  totalWon: number;
  transactions: Transaction[];
}

export default function AdminPage() {
  const [authState, setAuthState] = useState<AuthState>('loading');
  const [authMsg, setAuthMsg] = useState('Verifying admin access...');
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txFilter, setTxFilter] = useState<string>('all');
  const [leaderboard, setLeaderboard] = useState<LeaderboardPlayer[]>([]);
  const [financial, setFinancial] = useState<FinancialSummary | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const [roundHistory, setRoundHistory] = useState<number[]>([]);
  const [actionMsg, setActionMsg] = useState({ type: '', msg: '' });
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showEditBalance, setShowEditBalance] = useState<AdminUser | null>(null);
  const [showProfile, setShowProfile] = useState<UserProfile | null>(null);
  const [showResetPwd, setShowResetPwd] = useState<AdminUser | null>(null);
  const [newUser, setNewUser] = useState({ username: '', email: '', phone: '', password: '' });
  const [balanceEdit, setBalanceEdit] = useState({ amount: '', action: 'set' as 'set' | 'add' | 'subtract' });
  const [newPwd, setNewPwd] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastType, setBroadcastType] = useState('info');
  const [rainAmount, setRainAmount] = useState('');
  const [rainMsg, setRainMsg] = useState('');
  const [lbSort, setLbSort] = useState<'totalDeposited' | 'balance' | 'totalWagered' | 'totalWon'>('totalDeposited');
  const LIMIT = 20;

  const notify = useCallback((type: 'success' | 'error', msg: string) => {
    setActionMsg({ type, msg });
    setTimeout(() => setActionMsg({ type: '', msg: '' }), 3500);
  }, []);

  useEffect(() => {
    const verify = async () => {
      const token = localStorage.getItem('token');
      if (!token) { setAuthMsg('No session. Login to access admin.'); setAuthState('unauthorized'); return; }
      try {
        const me = await api.get('/api/auth/me');
        const role = (me.data?.role || '').toUpperCase();
        if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') { setAuthMsg('Not an admin account.'); setAuthState('unauthorized'); return; }
        localStorage.setItem('role', role);
        setIsSuperAdmin(role === 'SUPER_ADMIN');
        setAuthState('authorized');
      } catch { setAuthMsg('Could not verify. Login again.'); setAuthState('unauthorized'); }
    };
    void verify();
  }, []);

  const fetchStats = useCallback(async () => {
    try { const r = await api.get<AdminStats>('/api/admin/stats'); setStats(r.data); } catch {}
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const r = await api.get(`/api/admin/users?page=${page}&limit=${LIMIT}&search=${search}`);
      setUsers(r.data.users || []); setTotalUsers(r.data.total || 0);
    } catch {}
  }, [page, search]);

  const fetchTransactions = useCallback(async () => {
    try { const r = await api.get('/api/admin/transactions?limit=200'); setTransactions(r.data.transactions || []); } catch {}
  }, []);

  const fetchLeaderboard = useCallback(async () => {
    try { const r = await api.get('/api/admin/leaderboard'); setLeaderboard(r.data.leaderboard || []); } catch {}
  }, []);

  const fetchFinancial = useCallback(async () => {
    try { const r = await api.get('/api/admin/financial-summary'); setFinancial(r.data); } catch {}
  }, []);

  const fetchOnlinePlayers = useCallback(async () => {
    try { const r = await api.get('/api/admin/online-players'); setOnlinePlayers(r.data.players || []); } catch {}
  }, []);

  const fetchRoundHistory = useCallback(async () => {
    try { const r = await api.get('/api/admin/round-history'); setRoundHistory(r.data.history?.map((h: { crashPoint: number }) => h.crashPoint) || []); } catch {}
  }, []);

  const fetchSettings = useCallback(async () => {
    try { const r = await api.get<Settings>('/api/admin/settings'); setSettings(r.data); } catch {}
  }, []);

  useEffect(() => {
    if (authState !== 'authorized') return;
    void fetchStats(); void fetchUsers(); void fetchSettings(); void fetchFinancial(); void fetchTransactions();
    const timer = setInterval(fetchStats, 5000);
    return () => clearInterval(timer);
  }, [authState, fetchStats, fetchUsers, fetchSettings, fetchFinancial, fetchTransactions]);

  useEffect(() => {
    if (authState !== 'authorized') return;
    if (activeTab === 'live') {
      void fetchOnlinePlayers(); void fetchRoundHistory(); void fetchStats();
      const t = setInterval(() => { void fetchOnlinePlayers(); void fetchStats(); void fetchRoundHistory(); }, 2000);
      return () => clearInterval(t);
    }
    if (activeTab === 'leaderboard') { void fetchLeaderboard(); }
    if (activeTab === 'transactions') { void fetchTransactions(); }
  }, [activeTab, authState, fetchOnlinePlayers, fetchRoundHistory, fetchStats, fetchLeaderboard, fetchTransactions]);

  useEffect(() => { if (authState === 'authorized') void fetchUsers(); }, [page, search, authState, fetchUsers]);

  const profit = useMemo(() => (stats?.totalWagered || 0) - (stats?.totalPayouts || 0), [stats]);
  const totalPages = Math.max(1, Math.ceil(totalUsers / LIMIT));

  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return transactions;
    return transactions.filter(tx => tx.type === txFilter || tx.status === txFilter);
  }, [transactions, txFilter]);

  const sortedLeaderboard = useMemo(() =>
    [...leaderboard].sort((a, b) => b[lbSort] - a[lbSort]).map((p, i) => ({ ...p, rank: i + 1 })),
    [leaderboard, lbSort]);

  const saveSettings = async () => {
    if (!settings) return;
    try { await api.patch('/api/admin/settings', settings); notify('success', 'Settings saved!'); }
    catch { notify('error', 'Save failed'); }
  };

  const createUser = async () => {
    try {
      await api.post('/api/admin/users', newUser);
      notify('success', 'User created!');
      setShowCreateUser(false); setNewUser({ username: '', email: '', phone: '', password: '' }); void fetchUsers();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      notify('error', err.response?.data?.message || 'Failed to create user');
    }
  };

  const updateBalance = async () => {
    if (!showEditBalance) return;
    const amount = parseFloat(balanceEdit.amount);
    if (isNaN(amount)) return;
    try {
      const delta = balanceEdit.action === 'set' ? undefined : (balanceEdit.action === 'add' ? amount : -amount);
      const setTo = balanceEdit.action === 'set' ? amount : undefined;
      await api.patch(`/api/admin/users/${showEditBalance.id}/balance`, { delta, setTo });
      notify('success', 'Balance updated!'); setShowEditBalance(null); void fetchUsers();
    } catch { notify('error', 'Failed to update balance'); }
  };

  const toggleUserStatus = async (user: AdminUser) => {
    try {
      await api.patch(`/api/admin/users/${user.id}/${user.isActive ? 'deactivate' : 'activate'}`);
      notify('success', `User ${user.isActive ? 'banned' : 'unbanned'}`); void fetchUsers();
    } catch { notify('error', 'Action failed'); }
  };

  const promoteUser = async (user: AdminUser) => {
    try {
      await api.patch(`/api/admin/users/${user.id}/promote`);
      notify('success', `${user.username} promoted to Admin!`); void fetchUsers();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      notify('error', err.response?.data?.message || 'Failed');
    }
  };

  const demoteUser = async (user: AdminUser) => {
    try {
      await api.patch(`/api/admin/users/${user.id}/demote`);
      notify('success', `${user.username} demoted`); void fetchUsers();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      notify('error', err.response?.data?.message || 'Failed');
    }
  };

  const addBonus = async (user: AdminUser, amount: number) => {
    try { await api.patch(`/api/admin/users/${user.id}/balance`, { delta: amount }); notify('success', `+${amount} KES added!`); void fetchUsers(); }
    catch { notify('error', 'Failed'); }
  };

  const resetPassword = async () => {
    if (!showResetPwd || !newPwd || newPwd.length < 6) { notify('error', 'Password must be at least 6 characters'); return; }
    try {
      await api.post(`/api/admin/users/${showResetPwd.id}/reset-password`, { password: newPwd });
      notify('success', 'Password reset!'); setShowResetPwd(null); setNewPwd('');
    } catch { notify('error', 'Failed to reset password'); }
  };

  const approveTransaction = async (id: string) => {
    try { await api.post(`/api/admin/transactions/${id}/approve`); notify('success', 'Approved!'); void fetchTransactions(); }
    catch { notify('error', 'Failed to approve'); }
  };

  const rejectTransaction = async (id: string) => {
    try { await api.post(`/api/admin/transactions/${id}/reject`); notify('success', 'Rejected!'); void fetchTransactions(); }
    catch { notify('error', 'Failed to reject'); }
  };

  const sendBroadcast = async () => {
    if (!broadcastMsg.trim()) { notify('error', 'Enter a message'); return; }
    try {
      const r = await api.post('/api/admin/broadcast', { message: broadcastMsg, type: broadcastType });
      notify('success', `Broadcast sent to ${r.data.recipients} clients`); setBroadcastMsg('');
    } catch { notify('error', 'Broadcast failed'); }
  };

  const sendRain = async () => {
    const amt = parseFloat(rainAmount);
    if (!amt || amt <= 0) { notify('error', 'Enter a valid amount'); return; }
    try {
      const r = await api.post('/api/admin/rain', { amount: amt, message: rainMsg });
      notify('success', `Rain sent! ${r.data.recipients} players received KES ${r.data.perUser} each`);
      setRainAmount(''); setRainMsg('');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      notify('error', err.response?.data?.message || 'Rain failed');
    }
  };

  const openProfile = async (user: AdminUser) => {
    try {
      const r = await api.get<UserProfile>(`/api/admin/users/${user.id}/profile`);
      setShowProfile(r.data);
    } catch { notify('error', 'Failed to load profile'); }
  };

  const getRoleBadge = (role: string) => {
    if (role === 'SUPER_ADMIN') return <span className="px-2 py-0.5 rounded text-[10px] bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold">SUPER</span>;
    if (role === 'ADMIN') return <span className="px-2 py-0.5 rounded text-[10px] bg-purple-600/30 text-purple-400">ADMIN</span>;
    return <span className="px-2 py-0.5 rounded text-[10px] bg-gray-600/30 text-gray-400">USER</span>;
  };

  const fmtKES = (n: number) => `${n.toLocaleString()} KES`;
  const fmtMoney = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}K` : n.toFixed(0);

  const txBadge = (status: string) => {
    const map: Record<string, string> = { completed: 'bg-green-600/30 text-green-400', pending: 'bg-yellow-600/30 text-yellow-400', failed: 'bg-red-600/30 text-red-400', cancelled: 'bg-gray-600/30 text-gray-400' };
    return map[status] || 'bg-gray-600/30 text-gray-400';
  };

  const txTypeLabel = (type: string) => {
    const map: Record<string, string> = { mpesa_deposit: 'Deposit', mpesa_withdraw: 'Withdraw', bet: 'Bet', cashout: 'Cashout', bonus: 'Bonus', rain: 'Rain' };
    return map[type] || type;
  };

  const phaseColor = (phase: string) => {
    if (phase === 'flying') return 'text-green-400';
    if (phase === 'crashed') return 'text-red-400';
    if (phase === 'betting') return 'text-yellow-400';
    return 'text-gray-400';
  };

  const crashPointColor = (cp: number) => {
    if (cp < 1.5) return 'text-red-400';
    if (cp < 2) return 'text-orange-400';
    if (cp < 5) return 'text-green-400';
    return 'text-blue-400';
  };

  if (authState === 'loading') return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-400 text-sm">Verifying access...</p>
      </div>
    </div>
  );

  if (authState === 'unauthorized') return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-xl border border-[#2a2a2a] bg-[#141414] p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-red-900/30 flex items-center justify-center mx-auto mb-4 text-3xl">🔒</div>
        <h2 className="text-xl font-bold mb-2">Access Denied</h2>
        <p className="text-gray-400 mb-6 text-sm">{authMsg}</p>
        <div className="flex justify-center gap-3">
          <Link href="/login" className="px-5 py-2.5 rounded-lg bg-green-600 hover:bg-green-500 text-sm font-semibold transition">Login</Link>
          <Link href="/" className="px-5 py-2.5 rounded-lg bg-[#2a2a2a] hover:bg-[#333] text-sm font-semibold transition">Back to Game</Link>
        </div>
      </div>
    </div>
  );

  const TABS: { id: Tab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'live', label: 'Live Monitor', icon: '🔴' },
    { id: 'transactions', label: 'Transactions', icon: '💳' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'leaderboard', label: 'Leaderboard', icon: '🏆' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {actionMsg.msg && (
        <div className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-lg text-sm font-medium shadow-2xl border ${actionMsg.type === 'success' ? 'bg-green-900/90 border-green-700 text-green-200' : 'bg-red-900/90 border-red-700 text-red-200'}`}>
          {actionMsg.type === 'success' ? '✓ ' : '✗ '}{actionMsg.msg}
        </div>
      )}

      <header className="px-5 py-3 bg-[#111] border-b border-[#222] flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <img src="/logo.jpg?v=20260701" alt="Spotybet" className="h-9 w-9 rounded-full object-contain bg-white/5" />
          <div>
            <span className="font-black text-[#4ade80] text-lg">Spotybet</span>
            <span className="text-gray-500 text-xs ml-2">Admin Panel</span>
          </div>
          {isSuperAdmin && <span className="px-2 py-0.5 rounded text-[10px] bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold">👑 SUPER</span>}
        </div>
        <div className="flex items-center gap-3">
          {stats && (
            <div className="hidden md:flex items-center gap-2 text-xs text-gray-500">
              <span className={`flex items-center gap-1 ${phaseColor(stats.currentPhase)}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                {stats.currentPhase.toUpperCase()}
              </span>
              <span className="text-gray-600">|</span>
              <span className="text-green-400 font-mono">{stats.currentMultiplier.toFixed(2)}x</span>
              <span className="text-gray-600">|</span>
              <span>{stats.connectedClients} online</span>
            </div>
          )}
          <Link href="/" className="px-3 py-1.5 rounded-lg bg-[#1e1e1e] hover:bg-[#2a2a2a] text-xs text-gray-400 hover:text-white transition">← Game</Link>
        </div>
      </header>

      <nav className="px-5 py-2 bg-[#0e0e0e] border-b border-[#1e1e1e] flex gap-1 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${activeTab === t.id ? 'bg-[#ff0058]/20 text-[#4ade80] border border-[#ff0058]/30' : 'text-gray-400 hover:bg-[#1e1e1e] hover:text-white'}`}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </nav>

      <main className="p-4 max-w-[1400px] mx-auto">

        {/* ─── DASHBOARD ─── */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Overview</h2>
              <span className="text-xs text-gray-500">Updates every 5s</span>
            </div>

            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard icon="🎮" label="Total Rounds" value={stats.totalRounds.toLocaleString()} color="blue" />
                <StatCard icon="🎲" label="Total Bets" value={stats.totalBets.toLocaleString()} color="purple" />
                <StatCard icon="💰" label="Total Wagered" value={`${fmtMoney(stats.totalWagered)} KES`} color="yellow" />
                <StatCard icon={profit >= 0 ? '📈' : '📉'} label="House Profit" value={`${fmtMoney(profit)} KES`} color={profit >= 0 ? 'green' : 'red'} />
                <StatCard icon="✈️" label="Avg Crash" value={`${stats.averageCrashPoint.toFixed(2)}x`} color="pink" />
                <StatCard icon="🟢" label="Online" value={stats.connectedClients.toString()} color="cyan" />
                <StatCard icon="⚡" label="Phase" value={stats.currentPhase.toUpperCase()} color="orange" />
                <StatCard icon="🚀" label="Multiplier" value={`${stats.currentMultiplier.toFixed(2)}x`} color="green" />
              </div>
            )}

            {financial && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#222] bg-[#111] p-4">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">Revenue Summary</h3>
                  <div className="space-y-3">
                    <RevenueRow label="Today Deposits" value={financial.today.deposits} color="green" />
                    <RevenueRow label="Today Withdrawals" value={financial.today.withdrawals} color="red" />
                    <RevenueRow label="This Week Deposits" value={financial.week.deposits} color="blue" />
                    <RevenueRow label="This Week Withdrawals" value={financial.week.withdrawals} color="orange" />
                    <div className="border-t border-[#222] pt-3 mt-3">
                      <RevenueRow label="Total Player Balances" value={financial.totalPlayerBalances} color="yellow" />
                      <RevenueRow label="Game Profit (Wager - Payout)" value={financial.gameProfit} color={financial.gameProfit >= 0 ? 'green' : 'red'} />
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#222] bg-[#111] p-4">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">Recent Crash History</h3>
                  <div className="flex items-end gap-1 h-24">
                    {(financial.crashHistory || []).slice(0, 20).reverse().map((cp, i) => {
                      const heightPct = Math.min(100, Math.max(8, (Math.min(cp, 10) / 10) * 100));
                      const col = cp < 1.5 ? 'bg-red-500' : cp < 2 ? 'bg-orange-500' : cp < 5 ? 'bg-green-500' : 'bg-blue-500';
                      return (
                        <div key={i} title={`${cp.toFixed(2)}x`} className="flex-1 flex flex-col items-center justify-end group cursor-default">
                          <div className={`w-full rounded-sm ${col} opacity-80 group-hover:opacity-100 transition-all`} style={{ height: `${heightPct}%` }} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] text-gray-600">
                    <span>← Oldest</span><span>Latest →</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="text-center p-2 rounded-lg bg-[#1a1a1a]">
                      <div className="text-green-400 font-bold">{(financial.crashHistory.filter(c => c >= 2).length / (financial.crashHistory.length || 1) * 100).toFixed(0)}%</div>
                      <div className="text-gray-600">≥ 2x</div>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-[#1a1a1a]">
                      <div className="text-blue-400 font-bold">{(financial.crashHistory.reduce((s, c) => s + c, 0) / (financial.crashHistory.length || 1)).toFixed(2)}x</div>
                      <div className="text-gray-600">Avg Crash</div>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-[#1a1a1a]">
                      <div className="text-red-400 font-bold">{(financial.crashHistory.filter(c => c < 1.5).length / (financial.crashHistory.length || 1) * 100).toFixed(0)}%</div>
                      <div className="text-gray-600">Early Crash</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── LIVE MONITOR ─── */}
        {activeTab === 'live' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Live Monitor
              </h2>
              <span className="text-xs text-gray-500">Auto-refreshes every 2s</span>
            </div>

            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[#222] bg-[#111] p-5 text-center">
                  <p className="text-xs text-gray-500 mb-1">Current Phase</p>
                  <p className={`text-3xl font-black ${phaseColor(stats.currentPhase)}`}>{stats.currentPhase.toUpperCase()}</p>
                  <p className="text-xs text-gray-600 mt-1">Round #{stats.roundNumber}</p>
                </div>
                <div className="rounded-xl border border-[#222] bg-[#111] p-5 text-center">
                  <p className="text-xs text-gray-500 mb-1">Current Multiplier</p>
                  <p className="text-4xl font-black text-green-400 font-mono">{stats.currentMultiplier.toFixed(2)}x</p>
                  <p className="text-xs text-gray-600 mt-1">Avg: {stats.averageCrashPoint.toFixed(2)}x</p>
                </div>
                <div className="rounded-xl border border-[#222] bg-[#111] p-5 text-center">
                  <p className="text-xs text-gray-500 mb-1">Connected Clients</p>
                  <p className="text-4xl font-black text-cyan-400">{stats.connectedClients}</p>
                  <p className="text-xs text-gray-600 mt-1">{onlinePlayers.length} authenticated</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#222] bg-[#111] p-4">
                <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center justify-between">
                  <span>Online Players ({onlinePlayers.length})</span>
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {onlinePlayers.length === 0 ? (
                    <p className="text-gray-600 text-sm text-center py-4">No authenticated players online</p>
                  ) : onlinePlayers.map(p => (
                    <div key={p.socketId} className="flex items-center justify-between p-2.5 rounded-lg bg-[#1a1a1a]">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <div>
                          <span className="text-sm text-white font-medium">{p.username}</span>
                          <span className="ml-2">{getRoleBadge(p.role)}</span>
                        </div>
                      </div>
                      <span className="text-green-400 text-xs font-mono">{parseFloat(p.balance).toLocaleString()} KES</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[#222] bg-[#111] p-4">
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Recent Crash History</h3>
                <div className="grid grid-cols-5 gap-1.5 max-h-64 overflow-y-auto">
                  {roundHistory.map((cp, i) => (
                    <div key={i} className={`text-center py-2 rounded-lg bg-[#1a1a1a] text-xs font-bold ${crashPointColor(cp)}`}>
                      {cp.toFixed(2)}x
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── TRANSACTIONS ─── */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Transactions ({filteredTx.length})</h2>
              <div className="flex gap-2 flex-wrap">
                {['all', 'mpesa_deposit', 'mpesa_withdraw', 'pending', 'failed'].map(f => (
                  <button key={f} onClick={() => setTxFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${txFilter === f ? 'bg-[#ff0058]/20 text-[#4ade80] border border-[#ff0058]/30' : 'bg-[#1a1a1a] text-gray-400 hover:text-white'}`}>
                    {f === 'all' ? 'All' : f === 'mpesa_deposit' ? 'Deposits' : f === 'mpesa_withdraw' ? 'Withdrawals' : f === 'pending' ? 'Pending' : 'Failed'}
                  </button>
                ))}
                <button onClick={fetchTransactions} className="px-3 py-1.5 rounded-lg text-xs bg-[#1a1a1a] text-gray-400 hover:text-white">↺ Refresh</button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#222]">
              <table className="w-full text-xs">
                <thead className="bg-[#141414]">
                  <tr className="text-left text-gray-500">
                    <th className="px-3 py-3">Time</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3">Amount</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Reference</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a1a1a]">
                  {filteredTx.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-600">No transactions found</td></tr>
                  ) : filteredTx.map(tx => (
                    <tr key={tx.id} className="hover:bg-[#141414] transition">
                      <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{new Date(tx.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${tx.type === 'mpesa_deposit' ? 'bg-green-900/40 text-green-400' : tx.type === 'mpesa_withdraw' ? 'bg-red-900/40 text-red-400' : 'bg-gray-800 text-gray-400'}`}>
                          {txTypeLabel(tx.type)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold text-white">{(tx.amount || 0).toLocaleString()} KES</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${txBadge(tx.status)}`}>{tx.status}</span>
                      </td>
                      <td className="px-3 py-2.5 text-gray-500 font-mono text-[10px]">{tx.mpesaReceiptNumber || tx.reference || tx.id?.slice(0, 12) || '-'}</td>
                      <td className="px-3 py-2.5">
                        {tx.status === 'pending' && (tx.type === 'mpesa_deposit' || tx.type === 'mpesa_withdraw') && (
                          <div className="flex gap-1">
                            <button onClick={() => approveTransaction(tx.id)} className="px-2 py-1 rounded bg-green-700/30 text-green-400 text-[10px] hover:bg-green-700/50 transition">✓ Approve</button>
                            <button onClick={() => rejectTransaction(tx.id)} className="px-2 py-1 rounded bg-red-700/30 text-red-400 text-[10px] hover:bg-red-700/50 transition">✗ Reject</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── USERS ─── */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Users ({totalUsers} registered)</h2>
              <div className="flex gap-2">
                <input type="text" placeholder="Search name, phone, email..." value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  className="px-3 py-2 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-xs w-52 focus:outline-none focus:border-[#ff0058]/50" />
                <button onClick={() => setShowCreateUser(true)} className="px-4 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-xs font-semibold transition">+ New User</button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#222]">
              <table className="w-full text-xs">
                <thead className="bg-[#141414]">
                  <tr className="text-left text-gray-500">
                    <th className="px-3 py-3">User</th>
                    <th className="px-3 py-3">Phone</th>
                    <th className="px-3 py-3">Balance</th>
                    <th className="px-3 py-3">Deposits</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a1a1a]">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-[#141414] transition group">
                      <td className="px-3 py-2.5">
                        <button onClick={() => openProfile(u)} className="text-left hover:text-[#4ade80] transition">
                          <div className="font-semibold text-white group-hover:text-[#4ade80] transition">{u.username}</div>
                          <div className="text-[10px] text-gray-600">{u.email}</div>
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-gray-400 font-mono">{u.phone || '-'}</td>
                      <td className="px-3 py-2.5"><span className="text-green-400 font-bold font-mono">{parseFloat(u.balance).toLocaleString()}</span><span className="text-gray-600 ml-1">KES</span></td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-white">{Number(u.depositCount || 0)}</div>
                        <div className="text-[10px] text-gray-600">{Number(u.totalDeposited || 0).toLocaleString()} total</div>
                      </td>
                      <td className="px-3 py-2.5">{getRoleBadge(u.role)}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${u.isActive !== false ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'}`}>
                          {u.isActive !== false ? 'Active' : 'Banned'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          <button onClick={() => { setShowEditBalance(u); setBalanceEdit({ amount: u.balance, action: 'set' }); }} className="px-2 py-1 rounded bg-blue-900/30 text-blue-400 text-[10px] hover:bg-blue-900/50 transition">💰 Balance</button>
                          <button onClick={() => addBonus(u, 100)} className="px-2 py-1 rounded bg-green-900/30 text-green-400 text-[10px] hover:bg-green-900/50 transition">+100</button>
                          <button onClick={() => toggleUserStatus(u)} className={`px-2 py-1 rounded text-[10px] transition ${u.isActive !== false ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50' : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'}`}>{u.isActive !== false ? 'Ban' : 'Unban'}</button>
                          <button onClick={() => setShowResetPwd(u)} className="px-2 py-1 rounded bg-orange-900/30 text-orange-400 text-[10px] hover:bg-orange-900/50 transition">🔑 Pwd</button>
                          {isSuperAdmin && u.role !== 'SUPER_ADMIN' && (
                            u.role === 'ADMIN'
                              ? <button onClick={() => demoteUser(u)} className="px-2 py-1 rounded bg-orange-900/30 text-orange-400 text-[10px] hover:bg-orange-900/50 transition">↓ Demote</button>
                              : <button onClick={() => promoteUser(u)} className="px-2 py-1 rounded bg-purple-900/30 text-purple-400 text-[10px] hover:bg-purple-900/50 transition">↑ Admin</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-center items-center gap-3 mt-3">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 rounded-lg bg-[#1a1a1a] text-xs disabled:opacity-40 hover:bg-[#222] transition">← Prev</button>
              <span className="text-xs text-gray-500">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1.5 rounded-lg bg-[#1a1a1a] text-xs disabled:opacity-40 hover:bg-[#222] transition">Next →</button>
            </div>
          </div>
        )}

        {/* ─── LEADERBOARD ─── */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold">🏆 Player Leaderboard</h2>
              <div className="flex gap-2 flex-wrap">
                {[
                  { key: 'totalDeposited', label: 'By Deposits' },
                  { key: 'balance', label: 'By Balance' },
                  { key: 'totalWagered', label: 'By Wagered' },
                  { key: 'totalWon', label: 'By Won' },
                ].map(s => (
                  <button key={s.key} onClick={() => setLbSort(s.key as typeof lbSort)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${lbSort === s.key ? 'bg-[#ff0058]/20 text-[#4ade80] border border-[#ff0058]/30' : 'bg-[#1a1a1a] text-gray-400 hover:text-white'}`}>
                    {s.label}
                  </button>
                ))}
                <button onClick={fetchLeaderboard} className="px-3 py-1.5 rounded-lg text-xs bg-[#1a1a1a] text-gray-400 hover:text-white">↺</button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#222]">
              <table className="w-full text-xs">
                <thead className="bg-[#141414]">
                  <tr className="text-left text-gray-500">
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Player</th>
                    <th className="px-3 py-3">Balance</th>
                    <th className="px-3 py-3">Deposits</th>
                    <th className="px-3 py-3">Total Deposited</th>
                    <th className="px-3 py-3">Total Wagered</th>
                    <th className="px-3 py-3">Total Won</th>
                    <th className="px-3 py-3">Biggest Win</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a1a1a]">
                  {sortedLeaderboard.length === 0 ? (
                    <tr><td colSpan={8} className="text-center py-8 text-gray-600">No data yet</td></tr>
                  ) : sortedLeaderboard.map(p => (
                    <tr key={p.id} className={`hover:bg-[#141414] transition ${p.rank <= 3 ? 'bg-yellow-900/5' : ''}`}>
                      <td className="px-3 py-2.5">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${p.rank === 1 ? 'bg-yellow-500 text-black' : p.rank === 2 ? 'bg-slate-400 text-black' : p.rank === 3 ? 'bg-amber-700 text-white' : 'bg-[#2a2a2a] text-gray-400'}`}>{p.rank}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-white">{p.username}</div>
                        <div className="text-[10px] text-gray-600">{p.phone}</div>
                      </td>
                      <td className="px-3 py-2.5 text-green-400 font-mono font-bold">{p.balance.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-white">{p.depositCount}</td>
                      <td className="px-3 py-2.5 text-blue-400 font-mono">{p.totalDeposited.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-yellow-400 font-mono">{p.totalWagered.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-green-400 font-mono">{p.totalWon.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-purple-400 font-mono">{p.biggestWin.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── SETTINGS ─── */}
        {activeTab === 'settings' && settings && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-4xl">
            <div className="space-y-4">
              <div className="rounded-xl border border-[#222] bg-[#111] p-5">
                <h3 className="text-sm font-semibold text-gray-300 mb-4">Game Settings</h3>
                <div className="space-y-3">
                  <SettingInput label="Min Bet (KES)" value={settings.minBet} onChange={v => setSettings({ ...settings, minBet: v })} />
                  <SettingInput label="Max Bet (KES)" value={settings.maxBet} onChange={v => setSettings({ ...settings, maxBet: v })} />
                  <SettingInput label="Betting Duration (ms)" value={settings.bettingDuration} onChange={v => setSettings({ ...settings, bettingDuration: v })} />
                  <SettingInput label="Multiplier Speed" step={0.001} value={settings.multiplierSpeed} onChange={v => setSettings({ ...settings, multiplierSpeed: v })} />
                  <SettingInput label="House Edge (0–1)" step={0.001} value={settings.houseEdge} onChange={v => setSettings({ ...settings, houseEdge: v })} />
                </div>
                <button onClick={saveSettings} className="mt-4 w-full py-2.5 rounded-lg bg-green-700 hover:bg-green-600 font-semibold text-sm transition">Save Game Settings</button>
                {settingsMsg && <p className="text-center text-xs text-green-400 mt-2">{settingsMsg}</p>}
              </div>

              <div className="rounded-xl border border-[#222] bg-[#111] p-5">
                <h3 className="text-sm font-semibold text-gray-300 mb-4">Withdrawal Popup</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Message</label>
                    <textarea value={settings.withdrawPopupMessage || ''} onChange={e => setSettings({ ...settings, withdrawPopupMessage: e.target.value })}
                      className="w-full p-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white focus:outline-none focus:border-[#ff0058]/50" rows={3} />
                  </div>
                  <SettingInput label="Display Duration (ms)" value={settings.withdrawPopupTTL || 6000} onChange={v => setSettings({ ...settings, withdrawPopupTTL: v })} />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={settings.withdrawPopupEnabled !== false} onChange={e => setSettings({ ...settings, withdrawPopupEnabled: e.target.checked })} className="w-3.5 h-3.5" />
                    <span className="text-xs text-gray-400">Enable popup</span>
                  </label>
                </div>
                <button onClick={saveSettings} className="mt-4 w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 font-semibold text-sm transition">Save Popup Settings</button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-[#ff0058]/20 bg-[#111] p-5">
                <h3 className="text-sm font-semibold text-[#4ade80] mb-1">📢 Broadcast Message</h3>
                <p className="text-xs text-gray-500 mb-4">Send a notification to all connected players instantly.</p>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Message Type</label>
                    <div className="flex gap-2">
                      {['info', 'warning', 'success'].map(t => (
                        <button key={t} onClick={() => setBroadcastType(t)}
                          className={`flex-1 py-1.5 rounded text-xs font-medium transition capitalize ${broadcastType === t ? (t === 'info' ? 'bg-blue-600' : t === 'warning' ? 'bg-yellow-600' : 'bg-green-600') : 'bg-[#1a1a1a] text-gray-400'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Message</label>
                    <textarea value={broadcastMsg} onChange={e => setBroadcastMsg(e.target.value)} placeholder="Type a message to broadcast to all players..." rows={3}
                      className="w-full p-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white focus:outline-none focus:border-[#ff0058]/50" />
                  </div>
                  <button onClick={sendBroadcast} className="w-full py-2.5 rounded-lg bg-[#ff0058] hover:bg-[#e0004e] font-semibold text-sm transition">📢 Send Broadcast</button>
                </div>
              </div>

              <div className="rounded-xl border border-yellow-500/20 bg-[#111] p-5">
                <h3 className="text-sm font-semibold text-yellow-400 mb-1">🌧️ Rain Feature</h3>
                <p className="text-xs text-gray-500 mb-4">Split a bonus amount among all currently online authenticated players.</p>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Total Amount to Rain (KES)</label>
                    <input type="number" value={rainAmount} onChange={e => setRainAmount(e.target.value)} placeholder="e.g. 5000"
                      className="w-full p-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white focus:outline-none focus:border-yellow-500/50" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Custom Message (optional)</label>
                    <input type="text" value={rainMsg} onChange={e => setRainMsg(e.target.value)} placeholder="It's raining bonuses!"
                      className="w-full p-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white focus:outline-none focus:border-yellow-500/50" />
                  </div>
                  {onlinePlayers.length > 0 && rainAmount && (
                    <p className="text-xs text-yellow-500">
                      Each of the {onlinePlayers.length} online players will receive ~KES {(parseFloat(rainAmount) / onlinePlayers.length).toFixed(2)}
                    </p>
                  )}
                  <button onClick={sendRain} className="w-full py-2.5 rounded-lg bg-yellow-600 hover:bg-yellow-500 font-semibold text-sm transition text-black">🌧️ Make It Rain</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ─── MODALS ─── */}
      {showCreateUser && (
        <Modal title="Create New User" onClose={() => setShowCreateUser(false)}>
          <div className="space-y-3">
            <Field label="Username"><input type="text" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} className={inputCls} /></Field>
            <Field label="Phone"><input type="text" value={newUser.phone} onChange={e => setNewUser({ ...newUser, phone: e.target.value })} placeholder="0703662179" className={inputCls} /></Field>
            <Field label="Email (optional)"><input type="email" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} className={inputCls} /></Field>
            <Field label="Password"><input type="password" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} className={inputCls} /></Field>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowCreateUser(false)} className="flex-1 py-2 rounded-lg bg-[#2a2a2a] text-sm">Cancel</button>
              <button onClick={createUser} className="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-600 font-semibold text-sm">Create</button>
            </div>
          </div>
        </Modal>
      )}

      {showEditBalance && (
        <Modal title={`Edit Balance — ${showEditBalance.username}`} onClose={() => setShowEditBalance(null)}>
          <p className="text-xs text-gray-500 mb-3">Current: <span className="text-green-400 font-bold">{parseFloat(showEditBalance.balance).toLocaleString()} KES</span></p>
          <div className="space-y-3">
            <div className="flex gap-2">
              {(['set', 'add', 'subtract'] as const).map(a => (
                <button key={a} onClick={() => setBalanceEdit({ ...balanceEdit, action: a })}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${balanceEdit.action === a ? 'bg-green-700' : 'bg-[#2a2a2a] text-gray-400'}`}>
                  {a === 'set' ? 'Set To' : a === 'add' ? 'Add' : 'Subtract'}
                </button>
              ))}
            </div>
            <Field label="Amount (KES)"><input type="number" value={balanceEdit.amount} onChange={e => setBalanceEdit({ ...balanceEdit, amount: e.target.value })} className={inputCls} /></Field>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowEditBalance(null)} className="flex-1 py-2 rounded-lg bg-[#2a2a2a] text-sm">Cancel</button>
              <button onClick={updateBalance} className="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-600 font-semibold text-sm">Update</button>
            </div>
          </div>
        </Modal>
      )}

      {showResetPwd && (
        <Modal title={`Reset Password — ${showResetPwd.username}`} onClose={() => { setShowResetPwd(null); setNewPwd(''); }}>
          <div className="space-y-3">
            <Field label="New Password"><input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="Min 6 characters" className={inputCls} /></Field>
            <div className="flex gap-2 pt-2">
              <button onClick={() => { setShowResetPwd(null); setNewPwd(''); }} className="flex-1 py-2 rounded-lg bg-[#2a2a2a] text-sm">Cancel</button>
              <button onClick={resetPassword} className="flex-1 py-2 rounded-lg bg-orange-700 hover:bg-orange-600 font-semibold text-sm">Reset</button>
            </div>
          </div>
        </Modal>
      )}

      {showProfile && (
        <Modal title={`Player Profile — ${showProfile.username}`} onClose={() => setShowProfile(null)} wide>
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MiniStat label="Balance" value={`${parseFloat(showProfile.balance).toLocaleString()} KES`} color="green" />
              <MiniStat label="Deposits" value={`${showProfile.depositCount}`} color="blue" />
              <MiniStat label="Total Deposited" value={`${Number(showProfile.totalDeposited).toLocaleString()} KES`} color="yellow" />
              <MiniStat label="Status" value={showProfile.isActive ? 'Active' : 'Banned'} color={showProfile.isActive ? 'green' : 'red'} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MiniStat label="Total Wagered" value={`${showProfile.totalWagered.toLocaleString()} KES`} color="purple" />
              <MiniStat label="Total Won" value={`${showProfile.totalWon.toLocaleString()} KES`} color="green" />
            </div>
            <div className="text-xs text-gray-500 flex gap-4 flex-wrap">
              <span>📱 {showProfile.phone || '-'}</span>
              <span>✉️ {showProfile.email}</span>
              <span>🕐 Joined {showProfile.createdAt ? new Date(showProfile.createdAt).toLocaleDateString() : '-'}</span>
              {getRoleBadge(showProfile.role)}
            </div>
            <div>
              <h4 className="text-xs font-semibold text-gray-400 mb-2">Recent Transactions</h4>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {showProfile.transactions.length === 0 ? (
                  <p className="text-xs text-gray-600 text-center py-3">No transactions</p>
                ) : showProfile.transactions.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between p-2 rounded-lg bg-[#1a1a1a] text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${tx.type === 'mpesa_deposit' ? 'bg-green-900/40 text-green-400' : tx.type === 'mpesa_withdraw' ? 'bg-red-900/40 text-red-400' : 'bg-gray-800 text-gray-400'}`}>{txTypeLabel(tx.type)}</span>
                      <span className="text-gray-500">{new Date(tx.createdAt).toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-white">{(tx.amount || 0).toLocaleString()} KES</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${txBadge(tx.status)}`}>{tx.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

const inputCls = 'w-full p-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white focus:outline-none focus:border-[#ff0058]/50';

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`bg-[#141414] rounded-xl border border-[#2a2a2a] p-5 w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs text-gray-500 block mb-1">{label}</label>
      {children}
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    blue: 'border-blue-500/20 bg-blue-500/5', purple: 'border-purple-500/20 bg-purple-500/5',
    yellow: 'border-yellow-500/20 bg-yellow-500/5', red: 'border-red-500/20 bg-red-500/5',
    green: 'border-green-500/20 bg-green-500/5', pink: 'border-pink-500/20 bg-pink-500/5',
    cyan: 'border-cyan-500/20 bg-cyan-500/5', orange: 'border-orange-500/20 bg-orange-500/5',
  };
  return (
    <div className={`p-4 rounded-xl border ${colors[color]} flex items-start gap-3`}>
      <span className="text-xl">{icon}</span>
      <div>
        <div className="text-[10px] text-gray-500 mb-0.5">{label}</div>
        <div className="text-lg font-black text-white leading-tight">{value}</div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = { green: 'text-green-400', blue: 'text-blue-400', yellow: 'text-yellow-400', red: 'text-red-400', purple: 'text-purple-400' };
  return (
    <div className="p-2.5 rounded-lg bg-[#1a1a1a] text-center">
      <div className={`text-sm font-bold ${colors[color] || 'text-white'}`}>{value}</div>
      <div className="text-[10px] text-gray-600 mt-0.5">{label}</div>
    </div>
  );
}

function RevenueRow({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, string> = { green: 'text-green-400', red: 'text-red-400', blue: 'text-blue-400', orange: 'text-orange-400', yellow: 'text-yellow-400' };
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-xs font-bold font-mono ${colors[color] || 'text-white'}`}>{value.toLocaleString()} KES</span>
    </div>
  );
}

function SettingInput({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <div>
      <label className="text-xs text-gray-500 block mb-1">{label}</label>
      <input type="number" step={step} value={value} onChange={e => onChange(parseFloat(e.target.value) || 0)} className={inputCls} />
    </div>
  );
}
