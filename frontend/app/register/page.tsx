
'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { register, login } from '@/lib/api';
import { useGameStore } from '@/store/gameStore';

interface FieldErrors {
  phone?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [countryCode, setCountryCode] = useState('+254');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const countries = [
    { name: 'Kenya', code: '+254' },
    { name: 'Tanzania', code: '+255' },
    { name: 'Uganda', code: '+256' },
  ];

  function parseErrors(message: string): FieldErrors {
    const lower = message.toLowerCase();
    if (lower.includes('phone') && (lower.includes('taken') || lower.includes('exists') || lower.includes('already') || lower.includes('registered'))) {
      return { phone: 'This phone number is already registered.' };
    }
    if (lower.includes('password') && (lower.includes('short') || lower.includes('least') || lower.includes('minimum'))) {
      return { password: 'Password must be at least 6 characters.' };
    }
    return {};
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    if (phone.replace(/\D/g, '').length < 9) {
      setFieldErrors({ phone: 'Enter a valid phone number.' });
      return;
    }

    if (password.length < 6) {
      setFieldErrors({ password: 'Password must be at least 6 characters.' });
      return;
    }

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }

    if (!acceptedTerms) {
      setFieldErrors({ terms: 'You must accept terms to continue.' });
      return;
    }

    const localPhone = phone.replace(/\D/g, '');
    const normalizedPhone = `${countryCode.replace('+', '')}${localPhone.startsWith('0') ? localPhone.slice(1) : localPhone}`;

    setLoading(true);
    try {
      await register({ password, phone: normalizedPhone });
      setSuccess(true);
      try {
        const { token, user } = await login(normalizedPhone, password);
        useGameStore.getState().setAuth(token, user.username, user.id, user.role, user.phone || null);
        router.push('/bets');
      } catch {
        setTimeout(() => router.push('/login'), 2000);
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string }; status?: number } };
      const status = axiosErr?.response?.status;
      const msg = axiosErr?.response?.data?.message ?? '';

      // If server responded 409 (duplicate) parse it properly
      if (status === 409 || (msg && msg.toLowerCase().includes('already'))) {
        const parsed = parseErrors(msg || 'phone already registered');
        setFieldErrors(Object.keys(parsed).length > 0 ? parsed : { phone: 'This phone number is already registered.' });
        return;
      }

      // For 5xx / network timeouts the account was likely created — redirect anyway
      if (!status || status >= 500) {
        setSuccess(true);
        try {
          const { token, user } = await login(normalizedPhone, password);
          useGameStore.getState().setAuth(token, user.username, user.id, user.role, user.phone || null);
          router.push('/bets');
        } catch {
          setTimeout(() => router.push('/login'), 2000);
        }
        return;
      }

      const parsed = parseErrors(msg);
      if (Object.keys(parsed).length > 0) {
        setFieldErrors(parsed);
      } else {
        setGeneralError(msg || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-6" style={{ background: 'radial-gradient(circle at top, #001641 0%, #02091d 50%, #00040f 100%)' }}>
      <div className="w-full max-w-[520px]">
        <div className="mb-3 flex justify-center">
          <img src="/logo.jpg?v=20260701" alt="Spotybet Aviator" className="h-28 w-auto sm:h-36 object-contain" />
        </div>
        <h1 className="text-center text-4xl sm:text-5xl font-black italic text-[#4ade80] tracking-tight mb-4 sm:mb-6">Spotybet Aviator</h1>

        <div className="w-full rounded-[20px] p-5 sm:p-8" style={{ background: 'linear-gradient(180deg, rgba(32,34,40,0.95) 0%, rgba(24,25,30,0.98) 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <h2 className="text-white text-3xl sm:text-4xl font-bold text-center mb-5 sm:mb-8">Register</h2>

          {success ? (
            <div className="py-10 text-center space-y-4">
              <div className="text-5xl">✅</div>
              <p className="text-green-400 text-xl font-bold">Registration Successful!</p>
              <p className="text-slate-400 text-sm">Redirecting to login...</p>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-base sm:text-xl focus:outline-none"
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>{country.name} ({country.code})</option>
              ))}
            </select>

            <div className="flex gap-2 sm:gap-3">
              <div className="min-w-[88px] sm:min-w-[110px] px-3 sm:px-4 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border border-[#474a50] text-white text-lg sm:text-2xl font-semibold text-center">
                {countryCode}
              </div>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`flex-1 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none ${fieldErrors.phone ? 'border-red-500' : 'border-[#474a50]'}`}
                placeholder="Phone Number (9 digits)"
              />
            </div>
            {fieldErrors.phone && <p className="mt-1 text-xs text-red-400">{fieldErrors.phone}</p>}
            <p className="text-xs text-slate-500 mt-1">Enter your phone number in local format without country code</p>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none pr-16 ${fieldErrors.password ? 'border-red-500' : 'border-[#474a50]'}`}
                placeholder="Password"
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            {fieldErrors.password && <p className="mt-1 text-xs text-red-400">{fieldErrors.password}</p>}

            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full px-4 sm:px-5 py-3 sm:py-4 rounded-2xl bg-[#2a2c31] border text-white text-base sm:text-xl placeholder:text-slate-500 focus:outline-none pr-16 ${fieldErrors.confirmPassword ? 'border-red-500' : 'border-[#474a50]'}`}
                placeholder="Repeat Password"
              />
              <button type="button" onClick={() => setShowConfirmPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                {showConfirmPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-red-400">{fieldErrors.confirmPassword}</p>}

            <label className="flex items-start gap-3 text-sm text-slate-300 leading-relaxed">
              <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-1" />
              <span>
                I agree to the <span className="text-[#5870f4]">Terms and Conditions</span>, <span className="text-[#5870f4]">Privacy Policy</span>,
                <span className="text-[#5870f4]"> Refund Policy</span>, <span className="text-[#5870f4]">Dispute Resolution</span>, and Responsible Gambling policies.
              </span>
            </label>
            {fieldErrors.terms && <p className="mt-1 text-xs text-red-400">{fieldErrors.terms}</p>}

            {generalError && (
              <div className="rounded-lg bg-red-900/40 border border-red-700 px-4 py-3 text-red-300 text-sm">
                {generalError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 sm:py-4 rounded-2xl bg-[#5870f4] hover:bg-[#4a62e6] text-white font-bold text-lg sm:text-2xl transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'REGISTERING...' : 'REGISTER'}
            </button>
          </form>
          )}

          <p className="mt-5 sm:mt-7 text-center text-white text-sm sm:text-lg">
            Have An account?{' '}
            <Link href="/login" className="text-white font-semibold underline underline-offset-2">Log In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
