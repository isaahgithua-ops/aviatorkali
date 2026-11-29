
import axios from 'axios';

// Use relative URLs so Next.js rewrites can proxy to backend
// This works for both same-origin and separate deployments
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '',
});

function clearStoredAuth() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('userId');
  localStorage.removeItem('role');
  localStorage.removeItem('phone');
}

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && typeof window !== 'undefined') {
      clearStoredAuth();
      const path = window.location.pathname;
      if (!path.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export interface AuthUser {
  id: string;
  username: string;
  role: string;
  phone?: string | null;
  depositCount?: number;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface WalletResponse {
  balance: string;
  depositCount?: number;
}

export interface MpesaPaymentResponse {
  message: string;
  status: string;
  balance: string;
  depositCount?: number;
  checkoutRequestId?: string;
  reference?: string;
}

export interface ResetPasswordResponse {
  message: string;
  phone: string;
}

export async function register(
  payload: { password: string; phone: string }
): Promise<void> {
  await api.post('/api/auth/register', payload);
}

export async function resetPassword(
  payload: { phone: string; password: string; confirmPassword?: string }
): Promise<ResetPasswordResponse> {
  const res = await api.post<ResetPasswordResponse>('/api/auth/reset-password', payload);
  return res.data;
}

export async function login(
  loginValue: string,
  password: string
): Promise<LoginResponse> {
  const res = await api.post<LoginResponse>('/api/auth/login', { login: loginValue, password });
  return res.data;
}

export async function getWallet(): Promise<WalletResponse> {
  const res = await api.get<WalletResponse>('/api/wallet');
  return res.data;
}

export async function withdraw(amount: number): Promise<WalletResponse> {
  const res = await api.post<WalletResponse>('/api/wallet/withdraw', { amount });
  return res.data;
}

export async function mpesaDeposit(phone: string, amount: number): Promise<MpesaPaymentResponse> {
  const res = await api.post<MpesaPaymentResponse>('/api/payments/mpesa/deposit', { phone, amount });
  return res.data;
}

export async function mpesaWithdraw(phone: string, amount: number): Promise<MpesaPaymentResponse> {
  const res = await api.post<MpesaPaymentResponse>('/api/payments/mpesa/withdraw', { phone, amount });
  return res.data;
}

export async function claimBonus(): Promise<{ message: string; balance: string; depositCount?: number; bonusAmount?: number }> {
  const res = await api.post('/api/wallet/claim-bonus');
  return res.data;
}

export default api;
