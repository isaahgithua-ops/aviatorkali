
'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login, resetPassword } from '@/lib/api';
import { useGameStore } from '@/store/gameStore';

export default function LoginPage() {
  const router = useRouter();
  const [countryCode, setCountryCode] = useState('+254');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetCountryCode, setResetCountryCode] = useState('+254');
  const [resetPhone, setResetPhone] = useState('');
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const countries = [
    { name: 'Kenya', code: '+254' },
    { name: 'Tanzania', code: '+255' },
    { name: 'Uganda', code: '+256' },
  ];

  const isAdminRole = (role?: string | null) => {
    const normalized = (role || '').toString().toUpperCase();
    return normalized === 'ADMIN' || normalized === 'SUPER_ADMIN';
  };

  function toLoginValue(raw: string): string {
    const value = raw.trim();
    if (value.includes('@')) return value;
    const digits = value.replace(/\D/g, '');
    if (digits.length === 9) {
      return `${countryCode.replace('+', '')}${digits}`;
    }
    if (digits.length === 10 && digits.startsWith('0')) {
      return `${countryCode.replace('+', '')}${digits.slice(1)}`;
    }
    return digits || value;
  }

  function toResetPhoneValue(raw: string): string {
    const value = raw.trim();
    const digits = value.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 9) {
      return `${resetCountryCode.replace('+', '')}${digits}`;
    }
    if (digits.length === 10 && digits.startsWith('0')) {
      return `${resetCountryCode.replace('+', '')}${digits.slice(1)}`;
    }
    return digits;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, user } = await login(toLoginValue(phoneOrEmail), password);
      useGameStore.getState().setAuth(token, user.username, user.id, user.role, user.phone || null);
      router.push(isAdminRole(user.role) ? '/admin' : '/bets');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      const msg = axiosErr?.response?.data?.message ?? 'Login failed. Please try again.';
      if (msg.toLowerCase().includes('deactivated')) {
        setError('Your account has been deactivated. Please contact support.');
      } else if (
        msg.toLowerCase().includes('invalid') ||
        msg.toLowerCase().includes('credentials') ||
        msg.toLowerCase().includes('password') ||
        msg.toLowerCase().includes('not found')
      ) {
        setError('Invalid email or password.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(e: FormEvent) {
    e.preventDefault();
    setResetError('');
    setResetMessage('');

    if (!resetPhone.trim()) {
      setResetError('Enter the registered phone number.');
      return;
    }
    if (resetPasswordValue.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    if (resetPasswordValue !== resetConfirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    try {
      const normalizedPhone = toResetPhoneValue(resetPhone);
      const res = await resetPassword({
        phone: normalizedPhone,
        password: resetPasswordValue,
        confirmPassword: resetConfirmPassword,
      });
      setResetMessage(`Password reset for ${res.phone} was successful.`);
      setResetPhone('');
      setResetPasswordValue('');
      setResetConfirmPassword('');
      setShowResetBox(false);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      const msg = axiosErr?.response?.data?.message ?? 'Password reset failed. Please try again.';
      if (msg.toLowerCase().includes('registered')) {
        setResetError('That phone number is not registered.');
      } else {
        setResetError(msg);
      }
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-6" style={{ background: 'radial-gradient(circle at top, #001641 0%, #02091d 50%, #00040f 100%)' }}>
      <div className="w-full max-w-[450px]">
        <div className="mb-3 flex justify-center">
          <img
            src="/logo.jpg?v=20260701"
            alt="Spotybet Aviator"
            className="h-28 w-auto sm:h-36 object-contain"
          />
        </div>
        <h1 className="text-center text-4xl sm:text-5xl font-black italic text-[#4ade80] tracking-tight mb-4 sm:mb-6">Spotybet Aviator</h1>

        <div className="w-full rounded-[20px] p-5 sm:p-8" style={{ background: 'linear-gradient(180deg, rgba(32,34,40,0.95) 0%, rgba(24,25,30,0.98) 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <h2 className="text-white text-3xl sm:text-4xl font-bold text-center mb-5 sm:mb-8">Log In</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl focus:outline-none"
              >
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name} ({country.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 sm:gap-3">
              <div className="min-w-[88px] sm:min-w-[110px] px-3 sm:px-4 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-lg sm:text-2xl font-semibold text-center">
                {countryCode}
              </div>
              <input
                type="text"
                required
                value={phoneOrEmail}
                onChange={(e) => setPhoneOrEmail(e.target.value)}
                className="flex-1 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none"
                placeholder="Phone Number (9 digits)"
              />
            </div>

            <p className="text-xs text-slate-500 mt-1">Enter your phone number in local format without country code</p>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none pr-16"
                placeholder="Password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-red-900/40 border border-red-700 px-4 py-3 text-red-300 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 sm:py-4 rounded-2xl bg-[#5870f4] hover:bg-[#4a62e6] text-white font-bold text-lg sm:text-2xl transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'LOGGING IN...' : 'LOG IN'}
            </button>
          </form>

          <p className="mt-5 sm:mt-7 text-center text-white text-sm sm:text-lg">
            Don&apos;t Have An account?{' '}
            <Link href="/register" className="text-white font-semibold underline underline-offset-2">
              Register here
            </Link>
          </p>

          <button
            type="button"
            onClick={() => setShowResetBox((v) => !v)}
            className="mt-2 sm:mt-3 w-full text-center text-slate-300 text-sm sm:text-lg underline underline-offset-4"
          >
            Forgot Password
          </button>

          {resetMessage && (
            <div className="mt-4 rounded-lg bg-emerald-900/40 border border-emerald-700 px-4 py-3 text-emerald-200 text-sm">
              {resetMessage}
            </div>
          )}

          {showResetBox && (
            <form onSubmit={handleResetSubmit} className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5 space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">Registered phone number</label>
                <div className="flex gap-2 sm:gap-3">
                  <div className="min-w-[88px] sm:min-w-[110px] px-3 sm:px-4 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-lg sm:text-2xl font-semibold text-center">
                    {resetCountryCode}
                  </div>
                  <input
                    type="text"
                    required
                    value={resetPhone}
                    onChange={(e) => setResetPhone(e.target.value)}
                    className="flex-1 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none"
                    placeholder="Phone Number"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">New password</label>
                <input
                  type="password"
                  required
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none"
                  placeholder="Enter new password"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">Confirm new password</label>
                <input
                  type="password"
                  required
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none"
                  placeholder="Repeat new password"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setResetCountryCode('+254')} className="text-xs text-slate-400 underline underline-offset-2">Kenya (+254)</button>
                <button type="button" onClick={() => setResetCountryCode('+255')} className="text-xs text-slate-400 underline underline-offset-2">Tanzania (+255)</button>
                <button type="button" onClick={() => setResetCountryCode('+256')} className="text-xs text-slate-400 underline underline-offset-2">Uganda (+256)</button>
              </div>

              {resetError && (
                <div className="rounded-lg bg-red-900/40 border border-red-700 px-4 py-3 text-red-300 text-sm">
                  {resetError}
                </div>
              )}

              <button
                type="submit"
                disabled={resetLoading}
                className="w-full py-3 sm:py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-lg sm:text-2xl transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {resetLoading ? 'RESETTING...' : 'RESET PASSWORD'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
