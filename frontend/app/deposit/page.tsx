
'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getWallet, mpesaDeposit } from '@/lib/api';
import { useGameStore } from '@/store/gameStore';

function normalizePhone(countryCode: string, phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `${countryCode.replace('+', '')}${digits.slice(1)}`;
  if (digits.length === 9) return `${countryCode.replace('+', '')}${digits}`;
  return digits;
}

export default function DepositPage() {
  const router = useRouter();
  const { token, balance, setBalance, phone: authPhone } = useGameStore();
  const [countryCode, setCountryCode] = useState('+254');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const quickAmounts = [1000, 2000, 5000, 10000];
  const formattedBalance = Number.isFinite(Number(balance))
    ? Number(balance).toLocaleString('en-US', { maximumFractionDigits: 0 })
    : '0';

  useEffect(() => {
    if (!token) {
      router.replace('/login');
      return;
    }
    if (authPhone && authPhone.startsWith('254')) {
      setCountryCode('+254');
      setPhone(authPhone.slice(3));
    }
    getWallet()
      .then((wallet) => setBalance(wallet.balance, wallet.depositCount))
      .catch(() => {});
  }, [token, router, setBalance, authPhone]);

  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      getWallet()
        .then((wallet) => setBalance(wallet.balance, wallet.depositCount))
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [token, setBalance]);

  async function submitDeposit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');

    const value = Number(amount);
    if (!Number.isFinite(value) || value < 499) {
      setError('Minimum deposit is KES 499.');
      return;
    }

    const normalizedPhone = normalizePhone(countryCode, phone);
    if (!normalizedPhone || normalizedPhone.length < 12) {
      setError('Enter a valid phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await mpesaDeposit(normalizedPhone, value);
      setBalance(res.balance, res.depositCount);
      setMessage(res.message || 'STK push sent. Enter your M-Pesa PIN to approve. Your balance updates automatically once payment is confirmed.');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr?.response?.data?.message ?? 'Deposit request failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen px-3 sm:px-4 py-5 sm:py-8" style={{ background: 'linear-gradient(180deg, #0a1627 0%, #0e1c2d 55%, #0b1728 100%)', fontFamily: "'Segoe UI', Tahoma, Arial, sans-serif" }}>
      <div className="mx-auto w-full max-w-4xl rounded-2xl p-4 sm:p-6" style={{ background: 'rgba(13, 24, 38, 0.96)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="mb-5 rounded-xl p-4" style={{ background: '#203245', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="text-xl font-semibold text-white">Current Balance</div>
          <div className="mt-1 text-slate-300 text-sm">Available wallet amount</div>
          <div className="mt-2 text-3xl font-semibold text-[#cde3ff]">KES {formattedBalance}</div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl p-1" style={{ background: '#102139' }}>
          <Link href="/deposit" className="py-2.5 sm:py-3 text-center font-semibold text-white text-sm sm:text-base rounded-lg" style={{ background: '#223551' }}>
            Deposit
          </Link>
          <Link href="/withdraw" className="py-2.5 sm:py-3 text-center font-semibold text-slate-300 text-sm sm:text-base rounded-lg" style={{ background: '#14253d' }}>
            Withdraw
          </Link>
        </div>

        <form onSubmit={submitDeposit} className="space-y-5 rounded-xl p-4 sm:p-5" style={{ background: '#203245', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div>
            <div className="text-3xl font-semibold text-white">Deposit</div>
            <div className="mt-1 text-slate-300 text-xl">Send money into your account</div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {quickAmounts.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setAmount(String(item))}
                className="rounded-full py-2 text-lg font-semibold text-white"
                style={{ background: '#2a4665' }}
              >
                +{item.toLocaleString()}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-2 block text-base sm:text-lg font-medium text-slate-200">Phone Number</label>
            <div className="flex gap-2 sm:gap-3">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="rounded-lg border border-[#223954] bg-[#112236] px-2 sm:px-3 py-3 text-base sm:text-lg text-white focus:outline-none"
              >
                <option value="+254">+254</option>
                <option value="+255">+255</option>
                <option value="+256">+256</option>
              </select>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#223954] bg-[#112236] px-3 sm:px-4 py-3 text-base sm:text-lg text-white focus:outline-none"
                placeholder="703662179"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-base sm:text-lg font-medium text-slate-200">Amount</label>
            <input
              type="number"
              min={499}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-[#223954] bg-[#112236] px-3 sm:px-4 py-3 text-base sm:text-lg text-white focus:outline-none"
              placeholder="Enter amount to deposit"
            />
            <div className="mt-2 text-slate-200 text-[17px]">
              Minimum KES499.
            </div>
          </div>

          {message && <div className="rounded-xl bg-emerald-500/20 px-4 py-3 text-sm sm:text-lg text-emerald-300">{message}</div>}
          {error && <div className="rounded-xl bg-red-500/20 px-4 py-3 text-sm sm:text-lg text-red-300">{error}</div>}

          <div className="flex items-center justify-between gap-2 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="rounded-lg px-5 sm:px-7 py-2.5 sm:py-3 text-sm sm:text-base font-semibold text-white"
              style={{ background: '#2d3b51' }}
            >
              BACK
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg min-w-[170px] px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base font-semibold text-white disabled:opacity-60"
              style={{ background: '#2eb82e' }}
            >
              {loading ? 'PROCESSING...' : 'Deposit'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
