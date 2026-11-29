const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');
require('dotenv').config();
const mongodb = require('./mongodb');

function parseAllowedOrigins(value) {
  const raw = (value || '*').trim();
  if (!raw || raw === '*') return '*';
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const ALLOWED_ORIGINS = parseAllowedOrigins(process.env.ALLOWED_ORIGINS);

function isOriginAllowed(origin) {
  if (ALLOWED_ORIGINS === '*') return true;
  if (!origin) return true;
  return ALLOWED_ORIGINS.includes(origin);
}

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
  }
});

const PORT = process.env.PORT || 3022;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const SITE_DOMAIN = (process.env.SITE_DOMAIN || 'spotybet.me').trim();
const MPESA_MIN_DEPOSIT = 499;
const MPESA_MAX_DEPOSIT = 1999;
const MPESA_MIN_WITHDRAWAL = 200;
const FIRST_DEPOSIT_REQUIRED_MESSAGE = 'YOU MUST HAVE ATLEAST ONE SUCESSFUL DEPOSIT BEFORE PLACING BETS AND TO UNLOCK FREE BONUS';
const ARCHPAY_API_KEY = (process.env.ARCHPAY_API_KEY || process.env.PAYMENT_API_KEY || '').trim();
const ARCHPAY_BASE_URL = (process.env.ARCHPAY_BASE_URL || process.env.PAYMENT_API_URL || 'https://pay.archietech.app/api/v1').trim();
const ARCHPAY_CHANNEL_ID = (process.env.ARCHPAY_CHANNEL_ID || '').toString().trim();
const ARCHPAY_CALLBACK_URL = (process.env.ARCHPAY_CALLBACK_URL || process.env.CALLBACK_URL || `https://api.${SITE_DOMAIN}/api/payments/archpay/callback`).trim();
const PAYMENT_TIMEOUT_MS = Number(process.env.PAYMENT_TIMEOUT_MS || 30000);
const PAYMENT_CURRENCY = 'KES';
// PayHero Configuration
const PAYHERO_AUTH = (process.env.PAYHERO_AUTH || process.env.PAYHERO_AUTH_TOKEN || '').trim();
const PAYHERO_API_USERNAME = (process.env.PAYHERO_API_USERNAME || '').trim();
const PAYHERO_API_PASSWORD = (process.env.PAYHERO_API_PASSWORD || '').trim();
const PAYHERO_ACCOUNT_ID = (process.env.PAYHERO_ACCOUNT_ID || '').trim();
const PAYHERO_CHANNEL_ID = Number(process.env.PAYHERO_CHANNEL_ID || 0);
const PAYHERO_CALLBACK_URL = (process.env.PAYHERO_CALLBACK_URL || '').trim();
const PAYHERO_REQUEST_TIMEOUT_MS = Number(process.env.PAYHERO_REQUEST_TIMEOUT_MS || 60000);
const PAYHERO_DEFAULT_PROVIDER = (process.env.DEFAULT_PROVIDER || 'm-pesa').trim() || 'm-pesa';
const PAYHERO_EXTERNAL_REF_PREFIX = (process.env.EXTERNAL_REF_PREFIX || 'SPOTY').trim() || 'SPOTY';
const PAYHERO_BASE_URL = 'https://backend.payhero.co.ke/api/v2';
const FRONTEND_URL = (process.env.FRONTEND_URL || process.env.SITE_URL || `https://www.${SITE_DOMAIN}`).trim();
const AUTO_APPROVE_WITHDRAWALS = (process.env.AUTO_APPROVE_WITHDRAWALS || 'false').toLowerCase() === 'true';
const ENABLE_RUNTIME_LOGS = (process.env.ENABLE_RUNTIME_LOGS || 'false').toLowerCase() === 'true';
const BREVO_API_KEY = (process.env.BREVO_API_KEY || '').trim();
const BREVO_SENDER_NAME = (process.env.BREVO_SENDER_NAME || 'SpotyBet').trim();
const BREVO_SENDER_EMAIL = (process.env.BREVO_SENDER_EMAIL || 'penguin@archietech.app').trim();
const BREVO_SITE_URL = (process.env.SITE_URL || 'https://www.spotybet.me').trim();
const TRANSACTION_NOTIFICATION_EMAILS = (process.env.TRANSACTION_EMAILS || '772thegoatt@gmail.com,josphatlopez@gmail.com')
  .split(',')
  .map((email) => email.trim())
  .filter(Boolean);

function runtimeLog(...args) {
  if (ENABLE_RUNTIME_LOGS) console.log(...args);
}

function truncateText(value, maxLength) {
  const input = (value || '').toString();
  if (!maxLength || input.length <= maxLength) return input;
  return input.slice(0, maxLength);
}

function formatMoney(amount) {
  const value = Number(amount);
  return Number.isFinite(value)
    ? `KES ${value.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'KES 0.00';
}

function getTransactionRecipients() {
  return TRANSACTION_NOTIFICATION_EMAILS;
}

function buildTransactionEmail({ title, user, amount, balance, status, reference, note }) {
  const safeName = (user?.username || user?.fullName || user?.email || 'Customer').toString();
  const safeReference = (reference || 'N/A').toString();
  const safeNote = (note || '').toString();
  const safeStatus = (status || 'completed').toString().toUpperCase();
  const safeAmount = formatMoney(amount);
  const safeBalance = formatMoney(balance);

  return {
    subject: `SpotyBet ${title}`,
    htmlContent: `
      <div style="font-family: Arial, sans-serif; background:#f6f7fb; padding:24px; color:#172033;">
        <div style="max-width:640px; margin:0 auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 10px 30px rgba(15,23,42,.08);">
          <div style="background:linear-gradient(135deg,#0f766e,#1d4ed8); color:#fff; padding:24px 28px;">
            <div style="font-size:12px; text-transform:uppercase; letter-spacing:.12em; opacity:.85;">${BREVO_SITE_URL}</div>
            <h1 style="margin:10px 0 0; font-size:28px; line-height:1.2;">${title}</h1>
          </div>
          <div style="padding:28px;">
            <p style="margin:0 0 16px; font-size:16px;">A transaction update was recorded on SpotyBet.</p>
            <table style="width:100%; border-collapse:collapse; font-size:14px;">
              <tr><td style="padding:10px 0; color:#64748b; width:36%;">Customer</td><td style="padding:10px 0; font-weight:700;">${safeName}</td></tr>
              <tr><td style="padding:10px 0; color:#64748b;">Amount</td><td style="padding:10px 0; font-weight:700;">${safeAmount}</td></tr>
              <tr><td style="padding:10px 0; color:#64748b;">Status</td><td style="padding:10px 0; font-weight:700;">${safeStatus}</td></tr>
              <tr><td style="padding:10px 0; color:#64748b;">Reference</td><td style="padding:10px 0; font-weight:700;">${safeReference}</td></tr>
              <tr><td style="padding:10px 0; color:#64748b;">Balance</td><td style="padding:10px 0; font-weight:700;">${safeBalance}</td></tr>
            </table>
            ${safeNote ? `<p style="margin:18px 0 0; color:#334155; line-height:1.6;">${safeNote}</p>` : ''}
          </div>
          <div style="padding:0 28px 28px; color:#64748b; font-size:12px;">
            If you received this for a payment on ${BREVO_SITE_URL}, the wallet update should now be reflected in the app.
          </div>
        </div>
      </div>
    `,
    textContent: `${title}\nCustomer: ${safeName}\nAmount: ${safeAmount}\nStatus: ${safeStatus}\nReference: ${safeReference}\nBalance: ${safeBalance}${safeNote ? `\nNote: ${safeNote}` : ''}\nSite: ${BREVO_SITE_URL}`,
  };
}

async function sendBrevoEmail(payload) {
  if (!BREVO_API_KEY) throw new Error('BREVO_API_KEY is not configured');

  const recipients = getTransactionRecipients();
  if (!recipients.length) throw new Error('No transaction recipients configured');

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: BREVO_SENDER_NAME, email: BREVO_SENDER_EMAIL },
      to: recipients.map((email) => ({ email })),
      ...payload,
    }),
  });

  const responseText = await response.text();
  let responseBody = {};
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      responseBody = { raw: responseText };
    }
  }

  if (!response.ok) {
    throw new Error(`Brevo responded ${response.status}: ${responseText || 'empty response'}`);
  }

  return responseBody;
}

function queueTransactionEmail(title, user, amount, balance, status, meta = {}) {
  const email = buildTransactionEmail({ title, user, amount, balance, status, ...meta });
  sendBrevoEmail(email)
    .then((result) => console.log('[Brevo] HTML email sent', result?.messageId || 'no-message-id'))
    .catch((err) => console.error('[Brevo] HTML email failed:', err.message));
}

app.use(cors(corsOptions));
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
}));
// Force save store on intervals to ensure persistence
setInterval(() => {
  try {
    if (transactions.length > 0 || users.size > 0) {
      saveStore();
    }
  } catch (err) {
    console.error('Auto-save failed:', err.message);
  }
}, 5000);

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE
// ═══════════════════════════════════════════════════════════════════════════════

const users = new Map();
const wallets = new Map();
const transactions = [];

let siteSettings = {
  withdrawPopupMessage: (process.env.WITHDRAW_POPUP_MESSAGE || 'Withdrawal failed. Kindly deposit at least KES 2,000 to clear the previous bonus wager.').trim(),
  withdrawPopupEnabled: (process.env.WITHDRAW_POPUP_ENABLED || 'true').toLowerCase() === 'true',
  withdrawPopupTTL: Number(process.env.WITHDRAW_POPUP_TTL || 6000),
};

const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
let storeMtimeMs = 0;

function ensureStoreDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function saveStore() {
  ensureStoreDir();
  const data = {
    users: Array.from(users.values()),
    wallets: Array.from(wallets.entries()),
    transactions: transactions,
  };
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
    const stat = fs.statSync(STORE_FILE);
    storeMtimeMs = stat.mtimeMs;
  } catch (e) {
    console.error('saveStore file write failed:', e.message);
  }
  // Async MongoDB sync — fire-and-forget so existing sync callers are unaffected
  if (mongodb.isConfigured()) {
    mongodb.saveState(users, wallets).catch(err =>
      console.warn('[MongoDB] Background sync failed:', err.message)
    );
  }
}

async function bootstrapPersistence() {
  if (!mongodb.isConfigured()) {
    console.log('📦 MONGODB_URI not set — using local JSON file persistence');
    if (!loadStore(true)) {
      defaultUsers.forEach(u => {
        users.set(u.email, {
          id: u.id, username: u.username, email: u.email, phone: u.phone,
          passwordHash: bcrypt.hashSync(u.password, 10),
          role: u.role, isActive: true, createdAt: new Date().toISOString()
        });
        wallets.set(u.id, normalizeWallet({ balance: u.balance.toFixed(2), depositCount: 1 }));
      });
      saveStore();
    }
    return;
  }

  try {
    await mongodb.connect();
    const state = await mongodb.loadState();
    if (state && (state.users.length > 0 || state.wallets.length > 0)) {
      users.clear();
      wallets.clear();
      for (const u of state.users) {
        if (u?.email) users.set(u.email, u);
        else if (u?.id) users.set(u.id, u);
      }
      for (const [wId, w] of state.wallets) wallets.set(wId, normalizeWallet(w));
      if (state.transactions && state.transactions.length > 0) {
        transactions.length = 0;
        for (const tx of state.transactions) transactions.push(tx);
      }
      console.log(`✅ Persistence: MongoDB — loaded ${users.size} users, ${wallets.size} wallets, ${transactions.length} transactions`);
    } else {
      console.log('📦 MongoDB empty — seeding defaults');
      defaultUsers.forEach(u => {
        users.set(u.email, {
          id: u.id, username: u.username, email: u.email, phone: u.phone,
          passwordHash: bcrypt.hashSync(u.password, 10),
          role: u.role, isActive: true, createdAt: new Date().toISOString()
        });
        wallets.set(u.id, normalizeWallet({ balance: u.balance.toFixed(2), depositCount: 1 }));
      });
      await mongodb.saveState(users, wallets);
    }

    // Load persisted siteSettings from MongoDB
    try {
      const savedSettings = await mongodb.loadSettings();
      if (savedSettings && typeof savedSettings === 'object') {
        siteSettings = Object.assign({}, siteSettings, savedSettings);
        console.log('✅ Loaded siteSettings from MongoDB');
      }
    } catch (e) {
      console.warn('Could not load siteSettings from MongoDB:', e.message);
    }
  } catch (err) {
    console.warn('⚠️  MongoDB bootstrap failed — falling back to local JSON:', err.message);
    if (!loadStore(true)) {
      defaultUsers.forEach(u => {
        users.set(u.email, {
          id: u.id, username: u.username, email: u.email, phone: u.phone,
          passwordHash: bcrypt.hashSync(u.password, 10),
          role: u.role, isActive: true, createdAt: new Date().toISOString()
        });
        wallets.set(u.id, normalizeWallet({ balance: u.balance.toFixed(2), depositCount: 1 }));
      });
      saveStore();
    }
  }
}

function loadStore(force = false) {
  if (!fs.existsSync(STORE_FILE)) return false;
  const stat = fs.statSync(STORE_FILE);
  if (!force && stat.mtimeMs <= storeMtimeMs) return true;

  const raw = fs.readFileSync(STORE_FILE, 'utf8');
  const data = JSON.parse(raw || '{}');

  users.clear();
  wallets.clear();

  for (const user of data.users || []) {
    if (user?.email) users.set(user.email, user);
  }
  for (const entry of data.wallets || []) {
    if (Array.isArray(entry) && entry.length === 2) wallets.set(entry[0], normalizeWallet(entry[1]));
  }

  // restore transactions if present
  transactions.length = 0;
  for (const tx of data.transactions || []) transactions.push(tx);

  storeMtimeMs = stat.mtimeMs;
  return true;
}

function normalizeWallet(wallet = {}) {
  const balanceValue = Number.parseFloat(wallet?.balance ?? wallet?.amount ?? '0');
  const depositCountValue = Number(wallet?.depositCount ?? 0);
  const depositCount = Number.isFinite(depositCountValue) ? depositCountValue : 0;
  const safeBalance = Number.isFinite(balanceValue) ? balanceValue : 0;
  const startingBalance = safeBalance;

  return {
    balance: startingBalance.toFixed(2),
    depositCount,
  };
}

function getWalletRecord(userId) {
  const wallet = normalizeWallet(wallets.get(userId) || {});
  wallets.set(userId, wallet);
  return wallet;
}

function hasSuccessfulDeposit(userId) {
  return getWalletRecord(userId).depositCount > 0;
}

const gameState = {
  phase: 'betting',
  multiplier: 1.00,
  crashPoint: null,
  roundId: null,
  seedHash: null,
  bettingStartedAt: null,
  activeBets: [],
  history: [1.24, 2.87, 1.05, 4.32, 1.89, 7.45, 1.12, 2.01, 3.56, 1.67],
  roundNumber: 10
};

const gameSettings = {
  minBet: 10,
  maxBet: 10000,
  bettingDuration: 10000,
  multiplierSpeed: 0.005,
  houseEdge: 0.03
};

const gameStats = {
  totalRounds: 10,
  totalBets: 87,
  totalWagered: 45230,
  totalPayouts: 41200,
  averageCrashPoint: 2.50
};

// Bot usernames for fake bets
const botNames = ['KingBet🎰', 'LuckyPilot✈️', 'SkyHigh99', 'CrashMaster', 'AviatorPro', 'JetSetter', 'HighRoller💰', 'BetKing', 'FlyHigh', 'WinnerX', 'ProGamer', 'BigWins', 'CashOut', 'RiskTaker', 'SmartBet', 'TopPlayer', 'MrLucky', 'BetQueen👑', 'CryptoKing', 'DiamondHands'];

// Initialize users
const defaultUsers = [
  { id: 'admin-1', username: 'Admin', email: 'admin@aviator.app', phone: '254700000001', password: 'Admin@123', role: 'ADMIN', balance: 999999.99 },
  { id: 'user-1', username: 'Archie', email: 'test@example.com', phone: '254703662179', password: 'Lopez@1#', role: 'ADMIN', balance: 2000.00 },
  { id: 'user-2', username: 'KingBet', email: 'king@test.com', phone: '254700000002', password: 'test123', role: 'user', balance: 2000.00 },
  { id: 'user-3', username: 'LuckyPilot', email: 'lucky@test.com', phone: '254700000003', password: 'test123', role: 'user', balance: 2000.00 },
];

// Bootstrap is called when the server starts listening (see server.listen below)

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function generateToken(userId) { return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' }); }
function verifyToken(token) { try { return jwt.verify(token, JWT_SECRET); } catch { return null; } }

function getAuthUser(req) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded) return null;
  for (const user of users.values()) { if (user.id === decoded.userId) return user; }
  return null;
}

function requireAdmin(req, res, next) {
  const user = getAuthUser(req);
  const role = (user?.role || '').toString().toUpperCase();
  if (!user || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) return res.status(403).json({ message: 'Admin access required' });
  next();
}

function generateCrashPoint() {
  const e = 1 - gameSettings.houseEdge;
  const h = Math.random();
  if (h < 0.02) return 1.00;
  return Math.max(1.00, Math.floor((e / (1 - h)) * 100) / 100);
}

function getUserById(userId) {
  for (const user of users.values()) { if (user.id === userId) return user; }
  return null;
}

function normalizePhone(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith('254') && digits.length >= 12) return digits;
  if (digits.length === 9) return `254${digits}`;
  return digits;
}

function normalizeBetId(rawBetId) {
  const id = (rawBetId || 'A').toString().trim().toUpperCase();
  return id === 'B' ? 'B' : 'A';
}

function findUserByLogin(loginValue) {
  const login = (loginValue || '').toString().trim().toLowerCase();
  const phone = normalizePhone(loginValue);
  for (const user of users.values()) {
    if ((user.email || '').toLowerCase() === login) return user;
    if ((user.username || '').toLowerCase() === login) return user;
    if (phone && normalizePhone(user.phone) === phone) return user;
  }
  return null;
}

function createTransaction(type, userId, amount, status, meta = {}) {
  const tx = {
    id: `tx-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    type,
    userId,
    amount: Number(amount),
    status,
    createdAt: new Date().toISOString(),
    ...meta,
  };
  transactions.unshift(tx);
  if (transactions.length > 500) transactions.pop();
  try { saveStore(); } catch (e) { runtimeLog('Failed to save store after createTransaction:', e.message); }
  return tx;
}

function isArchpayConfigured() {
  return Boolean(ARCHPAY_API_KEY);
}

function isPayHeroConfigured() {
  return Boolean((PAYHERO_AUTH || (PAYHERO_API_USERNAME && PAYHERO_API_PASSWORD)) && PAYHERO_CHANNEL_ID);
}

function buildPayheroAuthHeader() {
  if (PAYHERO_AUTH) return PAYHERO_AUTH.startsWith('Basic ') ? PAYHERO_AUTH : `Basic ${PAYHERO_AUTH}`;
  if (!PAYHERO_API_USERNAME || !PAYHERO_API_PASSWORD) return '';
  return `Basic ${Buffer.from(`${PAYHERO_API_USERNAME}:${PAYHERO_API_PASSWORD}`).toString('base64')}`;
}

function getPayheroCallbackUrl() {
  const callbackUrl = (PAYHERO_CALLBACK_URL || '').toString().trim();
  const isLocalCallback = /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(callbackUrl);

  if (callbackUrl && (!isLocalCallback || process.env.NODE_ENV !== 'production')) {
    return callbackUrl.replace(/\/+$/, '');
  }

  const backendBase = (process.env.BACKEND_URL || `https://api.${SITE_DOMAIN}`)
    .toString()
    .trim()
    .replace(/\/+$/, '');
  return `${backendBase}/api/payments/payhero/callback`;
}

async function payheroCreatePayment({ amount, phoneNumber, customerName, externalReference, callbackUrl }) {
  const authHeader = buildPayheroAuthHeader();
  if (!authHeader) throw new Error('PayHero credentials not configured');

  const payload = {
    amount: Number(amount),
    phone_number: String(phoneNumber || '').trim(),
    channel_id: PAYHERO_CHANNEL_ID,
    provider: PAYHERO_DEFAULT_PROVIDER,
    external_reference: externalReference || `${PAYHERO_EXTERNAL_REF_PREFIX}-${Date.now()}`,
    customer_name: customerName || 'Customer',
    callback_url: callbackUrl || getPayheroCallbackUrl(),
  };

  console.log('[PayHero] callback URL:', payload.callback_url);
  console.log('[PayHero] Initialize request:', JSON.stringify({ amount: payload.amount, phone_number: payload.phone_number, channel_id: payload.channel_id, provider: payload.provider, external_reference: payload.external_reference }));

  const res = await fetchWithTimeout(`${PAYHERO_BASE_URL}/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify(payload),
  }, PAYHERO_REQUEST_TIMEOUT_MS);

  const rawText = await res.text();
  console.log('[PayHero] Initialize raw response HTTP', res.status, ':', rawText);

  if (!rawText || rawText.trim() === '') {
    throw new Error('PayHero returned empty response');
  }

  let data;
  try {
    data = JSON.parse(rawText);
  } catch (e) {
    throw new Error(`PayHero returned non-JSON: ${rawText.slice(0, 200)}`);
  }

  console.log('[PayHero] Initialize parsed:', JSON.stringify(data));

  const paymentData = data?.data || data || {};
  const providerMessage = (
    data?.message ||
    data?.error_message ||
    data?.errorMessage ||
    paymentData?.message ||
    paymentData?.error_message ||
    paymentData?.errorMessage ||
    paymentData?.error ||
    data?.error ||
    `PayHero payment initialization failed (code: ${res.status})`
  );

  if (!res.ok || data?.success === false || data?.status === false || data?.error || data?.error_message || data?.errorMessage) {
    throw new Error(providerMessage);
  }

  return { ...data, paymentData, reference: payload.external_reference };
}

function getPayheroWebhookPayload(req) {
  const body = req.body || {};
  const response = body.response || body.data || body.payload || body;
  return { body, data: response };
}

function getPayheroReference(payload) {
  const data = payload?.data || {};
  const body = payload?.body || {};
  return (
    data.ExternalReference ||
    data.external_reference ||
    data.externalReference ||
    data.reference ||
    data.transaction_reference ||
    data.transactionReference ||
    data.transaction_id ||
    data.payment_id ||
    body.ExternalReference ||
    body.external_reference ||
    body.externalReference ||
    body.reference ||
    body.transaction_reference ||
    body.transactionReference ||
    body.transaction_id ||
    body.payment_id ||
    ''
  ).toString().trim();
}

function getPayheroStatus(payload) {
  const data = payload?.data || {};
  const body = payload?.body || {};
  const rawStatus = (
    data.Status ||
    data.status ||
    data.payment_status ||
    data.paymentStatus ||
    body.status ||
    body.payment_status ||
    body.paymentStatus ||
    ''
  ).toString().trim().toLowerCase();
  const resultCode = data.ResultCode !== undefined ? Number(data.ResultCode) : null;
  if (resultCode === 0 && (!rawStatus || rawStatus === 'pending' || rawStatus === 'queued')) return 'success';
  return rawStatus;
}

async function initiateArchpaySTK({ phone, amount, reference }) {
  if (!ARCHPAY_API_KEY) throw new Error('ArchPay API key not configured');

  console.log(`[ArchPay] Initiating STK Push: phone=${phone}, amount=${amount}, ref=${reference}`);

  const payload = {
    phone,
    amount: Number(amount),
    accountReference: truncateText(reference, 12),
    description: truncateText(`Deposit ${amount}`, 20),
    callbackUrl: ARCHPAY_CALLBACK_URL, // ← without this ArchPay doesn't know where to POST
  };
  if (ARCHPAY_CHANNEL_ID) payload.channelId = ARCHPAY_CHANNEL_ID;

  const res = await fetchWithTimeout(`${ARCHPAY_BASE_URL}/stkpush`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': ARCHPAY_API_KEY },
    body: JSON.stringify(payload),
  });

  const responseText = await res.text();
  let data = {};
  try { data = JSON.parse(responseText); } catch { data = { raw: responseText }; }

  console.log(`[ArchPay] STK Push response (${res.status}):`, JSON.stringify(data));

  if (res.ok && data.checkoutRequestId) {
    return {
      success: true,
      checkoutRequestId: data.checkoutRequestId,
      merchantRequestId: data.merchantRequestId,
      reference,
    };
  }

  throw new Error(data.message || data.error || 'ArchPay STK Push failed');
}

async function verifyArchpayTransaction(checkoutRequestId) {
  if (!ARCHPAY_API_KEY) throw new Error('ArchPay API key not configured');

  console.log(`[ArchPay] Verifying checkoutRequestId=${checkoutRequestId}`);

  const res = await fetchWithTimeout(`${ARCHPAY_BASE_URL}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': ARCHPAY_API_KEY },
    body: JSON.stringify({ checkoutRequestId }),
  });

  const responseText = await res.text();
  let data = {};
  try { data = JSON.parse(responseText); } catch { data = { raw: responseText }; }

  console.log(`[ArchPay] Verify response (${res.status}):`, JSON.stringify(data));

  if (!res.ok) {
    throw new Error(data.message || data.error || 'ArchPay verify failed');
  }

  return data;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = PAYMENT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`Payment request timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function settleDepositTransaction(tx, resultMeta = {}) {
  if (!tx || tx.status === 'completed') return;
  const wallet = getWalletRecord(tx.userId);
  wallet.balance = (parseFloat(wallet.balance) + Number(tx.amount)).toFixed(2);
  wallet.depositCount = (wallet.depositCount || 0) + 1;
  wallet.totalDeposited = (wallet.totalDeposited || 0) + Number(tx.amount);
  wallets.set(tx.userId, wallet);
  tx.status = 'completed';
  tx.completedAt = new Date().toISOString();
  Object.assign(tx, resultMeta);
  io.to(tx.userId).emit('wallet:update', { balance: wallet.balance, depositCount: wallet.depositCount });
  console.log('[Deposit] Settled tx id=%s userId=%s amount=%s balance=%s', tx.id, tx.userId, tx.amount, wallet.balance);
  try { saveStore(); } catch (e) { console.error('Failed to save store after settleDepositTransaction:', e.message); }
  // Immediately persist depositCount to MongoDB (don't rely solely on fire-and-forget batch save)
  if (mongodb.isConfigured()) {
    mongodb.saveWallet(tx.userId, wallet).catch(e => console.error('[MongoDB] Direct wallet save failed after settle:', e.message));
  }
  const settledUser = getUserById(tx.userId);
  queueTransactionEmail('Deposit Received', settledUser, tx.amount, wallet.balance, 'completed', {
    reference: tx.mpesaReceiptCode || tx.reference || tx.id,
    note: 'The deposit has been credited to the user wallet and the balance has been updated in the app.',
  });
  // Send template-based notification (primary channel)
  const enrichedTx = {
    ...tx,
    customer_name: settledUser?.username || settledUser?.fullName || 'Customer',
    phone: tx.phone || settledUser?.phone || '',
    timestamp: new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' }),
  };
  sendBrevoNotification(enrichedTx)
    .then(() => console.log('[Brevo] Template notification sent for tx', tx.id))
    .catch((err) => console.error('[Brevo] Template notification failed for tx', tx.id, ':', err.message));
}

function failDepositTransaction(tx, reason) {
  if (!tx || tx.status === 'completed' || tx.status === 'failed') return;
  tx.status = 'failed';
  tx.failureReason = reason || 'Deposit failed';
  tx.failedAt = new Date().toISOString();
  try { saveStore(); } catch (e) { runtimeLog('Failed to save store after failDepositTransaction:', e.message); }
}

// ═══════════════════════════════════════════════════════════════════════════════
// BREVO TRANSACTIONAL EMAILS
// ═══════════════════════════════════════════════════════════════════════════════

async function sendBrevoNotification(tx) {
  const apiKey = process.env.BREVO_API_KEY || process.env.SIB_API_KEY;
  const templateId = Number(process.env.BREVO_TEMPLATE_ID || process.env.SIB_TEMPLATE_ID || 1);
  const allRecipients = [
    ...(process.env.BREVO_PARTNERS || '').split(','),
    ...(process.env.TRANSACTION_EMAILS || '').split(','),
  ].map(s => s.trim()).filter(Boolean);
  const uniqueRecipients = [...new Set(allRecipients)];

  if (!apiKey) {
    console.error('[Brevo] BREVO_API_KEY not configured - cannot send notification');
    return;
  }
  if (!uniqueRecipients.length) {
    console.error('[Brevo] No recipient emails configured (BREVO_PARTNERS or TRANSACTION_EMAILS)');
    return;
  }

  const amount = `KES ${tx.providerAmount || tx.mpesaAmount || Number(tx.amount)}`;
  const phone = tx.phone || '';
  const transactionId = tx.mpesaReceiptCode || tx.megapayTransactionId || tx.paystackReference || tx.reference || tx.id;
  const customerName = tx.customer_name || tx.customer || 'Customer';
  const website = process.env.SITE_NAME || process.env.APP_NAME || 'spotybet.me';
  const timestamp = tx.timestamp || new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' });

  console.log(`[Brevo] Sending template #${templateId} to ${uniqueRecipients.join(', ')}: amount=${amount}, txId=${transactionId}`);

  const body = {
    to: uniqueRecipients.map(e => ({ email: e })),
    templateId,
    params: { amount, phone, transaction_id: transactionId, customer_name: customerName, website, timestamp },
  };

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const responseText = await res.text();
  console.log(`[Brevo] Template email response (${res.status}): ${responseText}`);

  if (!res.ok) {
    throw new Error(`Brevo template email failed ${res.status}: ${responseText}`);
  }
}

function finalizeWithdrawal(tx, approved, reason) {
  if (!tx) return;
  if (tx.status === 'completed' || tx.status === 'failed') return;

  if (!approved) {
    const wallet = getWalletRecord(tx.userId);
    wallet.balance = (parseFloat(wallet.balance) + Number(tx.amount)).toFixed(2);
    wallets.set(tx.userId, wallet);
    tx.status = 'failed';
    tx.failureReason = reason || 'Withdrawal rejected';
    tx.failedAt = new Date().toISOString();
    io.to(tx.userId).emit('wallet:update', { balance: wallet.balance, depositCount: wallet.depositCount });
    return;
  }

  tx.status = 'completed';
  tx.completedAt = new Date().toISOString();
  tx.reference = tx.reference || `WDL-${Date.now()}`;
  const wallet = getWalletRecord(tx.userId);
  io.to(tx.userId).emit('wallet:update', { balance: wallet.balance, depositCount: wallet.depositCount });
  const withdrawUser = getUserById(tx.userId);
}

// Generate bot bets
function generateBotBets() {
  const numBots = Math.floor(Math.random() * 8) + 5; // 5-12 bots
  const bets = [];
  const usedNames = new Set();
  
  for (let i = 0; i < numBots; i++) {
    let name;
    do { name = botNames[Math.floor(Math.random() * botNames.length)]; } while (usedNames.has(name));
    usedNames.add(name);
    
    const amount = [10, 20, 50, 100, 200, 500, 1000][Math.floor(Math.random() * 7)];
    const autoCashout = Math.random() > 0.6 ? (1.5 + Math.random() * 3).toFixed(2) : null;
    
    bets.push({
      odlutUserId: `bot-${i}`,
      odlutUserId: `bot-${i}`,
      username: name,
      amount,
      autoCashout: autoCashout ? parseFloat(autoCashout) : null,
      status: 'active',
      isBot: true,
      placedAt: Date.now()
    });
  }
  return bets;
}

// ═══════════════════════════════════════════════════════════════════════════════
// GAME ENGINE
// ═══════════════════════════════════════════════════════════════════════════════

let gameLoopInterval = null;
let bettingTimeout = null;

function startBettingPhase() {
  gameState.roundNumber++;
  gameState.phase = 'betting';
  gameState.multiplier = 1.00;
  gameState.crashPoint = generateCrashPoint();
  gameState.roundId = `round-${gameState.roundNumber}-${Date.now()}`;
  gameState.seedHash = require('crypto').randomBytes(16).toString('hex');
  gameState.bettingStartedAt = Date.now();
  gameState.activeBets = generateBotBets(); // Add bot bets immediately
  
  runtimeLog(`[Round ${gameState.roundNumber}] Betting started. Target: ${gameState.crashPoint}x | Bots: ${gameState.activeBets.length}`);
  
  io.emit('game:phase', {
    phase: 'betting',
    roundId: gameState.roundId,
    seedHash: gameState.seedHash,
    bettingDuration: gameSettings.bettingDuration,
    bettingStartedAt: gameState.bettingStartedAt
  });
  
  io.emit('game:bets', gameState.activeBets);
  
  bettingTimeout = setTimeout(startFlyingPhase, gameSettings.bettingDuration);
}

function startFlyingPhase() {
  gameState.phase = 'flying';
  gameState.multiplier = 1.0;
  
  runtimeLog(`[Round ${gameState.roundNumber}] Flying...`);
  
  io.emit('game:phase', { phase: 'flying' });
  
  gameLoopInterval = setInterval(() => {
    if (gameState.phase !== 'flying') return;
    
    // Keep internal precision; rounding each tick can freeze growth at 1.00 with low speed values.
    gameState.multiplier = gameState.multiplier + gameSettings.multiplierSpeed * gameState.multiplier;
    const emittedMultiplier = Math.floor(gameState.multiplier * 100) / 100;
    
    io.emit('game:tick', { multiplier: emittedMultiplier });
    
    // Bot auto-cashouts
    gameState.activeBets.forEach(bet => {
      if (bet.status === 'active' && bet.isBot && bet.autoCashout && emittedMultiplier >= bet.autoCashout) {
        bet.status = 'cashed_out';
        bet.cashoutMultiplier = bet.autoCashout;
        bet.payout = Math.floor(bet.amount * bet.autoCashout * 100) / 100;
        io.emit('game:bets', gameState.activeBets);
      }
      // Random bot cashouts
      if (bet.status === 'active' && bet.isBot && !bet.autoCashout && Math.random() < 0.02 && emittedMultiplier > 1.2) {
        bet.status = 'cashed_out';
        bet.cashoutMultiplier = emittedMultiplier;
        bet.payout = Math.floor(bet.amount * emittedMultiplier * 100) / 100;
        io.emit('game:bets', gameState.activeBets);
      }
    });
    
    if (emittedMultiplier >= gameState.crashPoint) {
      crashGame();
    }
  }, 100);
}

function crashGame() {
  clearInterval(gameLoopInterval);
  gameLoopInterval = null;
  gameState.phase = 'crashed';
  const crashPoint = gameState.crashPoint;
  
  runtimeLog(`[Round ${gameState.roundNumber}] CRASHED at ${crashPoint}x`);
  
  gameState.activeBets.forEach(bet => {
    if (bet.status === 'active') {
      bet.status = 'lost';
      gameStats.totalBets++;
    }
  });
  
  gameState.history.unshift(crashPoint);
  if (gameState.history.length > 60) gameState.history.pop();
  
  gameStats.totalRounds++;
  gameStats.averageCrashPoint = gameState.history.reduce((a, b) => a + b, 0) / gameState.history.length;
  
  io.emit('game:crashed', { crashPoint, serverSeed: gameState.seedHash });
  io.emit('game:bets', gameState.activeBets);
  io.emit('game:history', gameState.history);
  
  setTimeout(startBettingPhase, 3500);
}

// Start game
setTimeout(startBettingPhase, 2000);

// ═══════════════════════════════════════════════════════════════════════════════
// SOCKET.IO
// ═══════════════════════════════════════════════════════════════════════════════

io.on('connection', (socket) => {
  runtimeLog(`Client connected: ${socket.id}`);
  
  // Send current state immediately
  socket.emit('game:state', {
    phase: gameState.phase,
    multiplier: gameState.multiplier,
    roundId: gameState.roundId,
    seedHash: gameState.seedHash,
    bettingDuration: gameSettings.bettingDuration,
    bettingStartedAt: gameState.bettingStartedAt,
    history: gameState.history,
    activeBets: gameState.activeBets
  });
  
  socket.on('auth', (token) => {
    const decoded = verifyToken(token);
    if (decoded) {
      const user = getUserById(decoded.userId);
      if (user) {
        socket.odlutUserId = user.id;
        socket.odlutUserId = user.id;
        socket.username = user.username;
        socket.userRole = user.role;
        socket.join(user.id);
        runtimeLog(`Authenticated: ${user.username}`);
      }
    }
  });
  
  socket.on('bet:place', (data) => {
    if (!socket.odlutUserId) return socket.emit('error', { message: 'Not authenticated' });
    if (gameState.phase !== 'betting') return socket.emit('error', { message: 'Betting closed' });
    if ((socket.userRole || '').toUpperCase() !== 'ADMIN' && !hasSuccessfulDeposit(socket.odlutUserId)) {
      return socket.emit('error', { message: FIRST_DEPOSIT_REQUIRED_MESSAGE });
    }
    
    const { amount, autoCashout } = data;
    const betId = normalizeBetId(data?.betId);
    const wallet = getWalletRecord(socket.odlutUserId);
    if (!wallet) return socket.emit('error', { message: 'Wallet not found' });

    const existingPanelBet = gameState.activeBets.find(
      (b) => b.odlutUserId === socket.odlutUserId && b.status === 'active' && normalizeBetId(b.betId) === betId
    );
    if (existingPanelBet) {
      return socket.emit('error', { message: `Bet already active on panel ${betId}` });
    }
    
    const balance = parseFloat(wallet.balance);
    if (amount < gameSettings.minBet || amount > gameSettings.maxBet || amount > balance) {
      return socket.emit('error', { message: 'Invalid bet amount' });
    }
    
    wallet.balance = (balance - amount).toFixed(2);
    wallets.set(socket.odlutUserId, wallet);
    
    gameState.activeBets.push({
      odlutUserId: socket.odlutUserId,
      username: socket.username,
      betId,
      amount,
      autoCashout: autoCashout || null,
      status: 'active',
      isBot: false,
      placedAt: Date.now()
    });
    
    gameStats.totalWagered += amount;
    
    socket.emit('bet:placed', { amount, balance: wallet.balance, betId });
    socket.emit('wallet:update', { balance: wallet.balance, depositCount: wallet.depositCount });
    io.emit('game:bets', gameState.activeBets);
  });
  
  socket.on('bet:cashout', (data = {}) => {
    if (!socket.odlutUserId || gameState.phase !== 'flying') return;

    const requestedBetId = normalizeBetId(data?.betId);
    
    const bet = gameState.activeBets.find(
      (b) => b.odlutUserId === socket.odlutUserId && b.status === 'active' && normalizeBetId(b.betId) === requestedBetId
    );
    if (!bet) return;
    
    const payout = Math.floor(bet.amount * gameState.multiplier * 100) / 100;
    bet.status = 'cashed_out';
    bet.cashoutMultiplier = gameState.multiplier;
    bet.payout = payout;
    
    const wallet = getWalletRecord(socket.odlutUserId);
    wallet.balance = (parseFloat(wallet.balance) + payout).toFixed(2);
    wallets.set(socket.odlutUserId, wallet);
    
    gameStats.totalPayouts += payout;
    
    socket.emit('bet:cashout', {
      betId: normalizeBetId(bet.betId),
      multiplier: gameState.multiplier,
      payout,
      balance: wallet.balance,
    });
    socket.emit('wallet:update', { balance: wallet.balance, depositCount: wallet.depositCount });
    io.emit('game:bets', gameState.activeBets);
  });
  
  socket.on('chat:send', (data) => {
    if (!socket.username) return;
    io.emit('chat:message', { username: socket.username, text: data.text.substring(0, 200), timestamp: new Date().toISOString() });
  });
  
  socket.on('disconnect', () => runtimeLog(`Disconnected: ${socket.id}`));
});

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

app.post('/api/auth/register', async (req, res) => {
  try {
    const { password, phone, username, email } = req.body;
    if (!password) return res.status(400).json({ message: 'Password is required' });
    if (password.length < 6) return res.status(400).json({ message: 'Password too short' });

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) return res.status(400).json({ message: 'Phone is required' });

    const hasPhone = Array.from(users.values()).some((u) => normalizePhone(u.phone) === normalizedPhone);
    if (hasPhone) return res.status(409).json({ message: 'Phone already registered' });

    const safeUsername = (username || '').toString().trim() || `Player${normalizedPhone.slice(-4)}`;
    const normalizedEmail = (email || `${normalizedPhone}@aviator.local`).toString().trim().toLowerCase();
    const hasEmail = Array.from(users.values()).some((u) => (u.email || '').toLowerCase() === normalizedEmail);
    if (hasEmail) return res.status(409).json({ message: 'Email already registered' });

    const userId = `user-${Date.now()}`;
    users.set(normalizedEmail, {
      id: userId, username: safeUsername,
      fullName: safeUsername,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'user', isActive: true,
      createdAt: new Date().toISOString()
    });
    wallets.set(userId, normalizeWallet({ balance: '0.00', depositCount: 0 }));
    saveStore();
    res.status(201).json({ message: 'OK' });
  } catch (e) { res.status(500).json({ message: 'Error' }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, login, phone } = req.body;
    const user = findUserByLogin(login || email || phone);
    if (!user || !user.isActive) return res.status(401).json({ message: 'Invalid credentials' });
    if (!await bcrypt.compare(password, user.passwordHash)) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({
      token: generateToken(user.id),
      user: { id: user.id, username: user.username, role: user.role, phone: user.phone || null, depositCount: getWalletRecord(user.id).depositCount },
    });
  } catch (e) { res.status(500).json({ message: 'Error' }); }
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });
  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    depositCount: getWalletRecord(user.id).depositCount,
  });
});

app.get('/api/wallet', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });
  res.json(getWalletRecord(user.id));
});

app.post('/api/wallet/deposit', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });
  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount < MPESA_MIN_DEPOSIT) return res.status(400).json({ message: `Minimum deposit is KES ${MPESA_MIN_DEPOSIT}.` });
  if (amount > MPESA_MAX_DEPOSIT) return res.status(400).json({ message: `Maximum deposit is KES ${MPESA_MAX_DEPOSIT}.` });
  const wallet = getWalletRecord(user.id);
  wallet.balance = (parseFloat(wallet.balance) + amount).toFixed(2);
  wallet.depositCount = (wallet.depositCount || 0) + 1;
  wallets.set(user.id, wallet);
  saveStore();
  createTransaction('deposit', user.id, amount, 'completed', { channel: 'manual' });
  res.json(wallet);
});

app.post('/api/wallet/withdraw', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const { amount } = req.body;
  const value = Number(amount);
  if (!Number.isFinite(value) || value < MPESA_MIN_WITHDRAWAL) return res.status(400).json({ message: `Minimum withdrawal is KES ${MPESA_MIN_WITHDRAWAL}.` });

  const wallet = getWalletRecord(user.id);
  const current = parseFloat(wallet.balance);
  if (value > current) return res.status(400).json({ message: 'Insufficient balance' });

  // Per-user popup takes priority over global popup
  if (user.withdrawPopup && user.withdrawPopup.enabled !== false && user.withdrawPopup.message) {
    return res.status(402).json({
      message: user.withdrawPopup.message,
      requiresFee: true,
      balance: wallet.balance,
      withdrawPopupTTL: Number(user.withdrawPopup.ttl || siteSettings.withdrawPopupTTL || 6000),
    });
  }

  // Global popup fallback
  if (siteSettings.withdrawPopupEnabled !== false && siteSettings.withdrawPopupMessage) {
    return res.status(402).json({
      message: siteSettings.withdrawPopupMessage,
      requiresFee: true,
      balance: wallet.balance,
      withdrawPopupTTL: Number(siteSettings.withdrawPopupTTL || 6000),
    });
  }

  wallet.balance = (current - value).toFixed(2);
  wallets.set(user.id, wallet);
  saveStore();
  createTransaction('withdraw', user.id, value, 'completed', { channel: 'manual' });
  res.json(wallet);
});

function settleArchpayDepositTransaction(tx, archpayData = {}) {
  settleDepositTransaction(tx, {
    providerMessage: 'Payment successful',
    callbackPayload: archpayData,
    checkoutRequestId: archpayData.checkoutRequestId || tx.checkoutRequestId,
    merchantRequestId: archpayData.merchantRequestId || tx.merchantRequestId,
    mpesaReceiptCode: archpayData.mpesaReceiptNumber || tx.mpesaReceiptCode,
    providerAmount: Number(archpayData.amount) || tx.amount,
    paidAt: archpayData.timestamp || archpayData.transactionDate || new Date().toISOString(),
  });
}

function buildCallbackRedirect(status, reference, message) {
  const url = new URL('/deposit', FRONTEND_URL);
  if (status) url.searchParams.set('paymentStatus', status);
  if (reference) url.searchParams.set('reference', reference);
  if (message) url.searchParams.set('message', message);
  return url.toString();
}

async function handleArchpayDepositRequest(req, res) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const amount = Number(req.body?.amount);
  const phone = normalizePhone(req.body?.phone || user.phone);

  if (!phone) return res.status(400).json({ message: 'Phone number is required' });
  if (!Number.isFinite(amount) || amount < MPESA_MIN_DEPOSIT) {
    return res.status(400).json({ message: `Minimum deposit is KES ${MPESA_MIN_DEPOSIT}` });
  }
  if (amount > MPESA_MAX_DEPOSIT) {
    return res.status(400).json({ message: `Maximum deposit is KES ${MPESA_MAX_DEPOSIT}` });
  }

  // ── In-flight guard: block duplicate STK pushes ──────────────────────────────
  // If the user already has a pending/processing archpay_deposit in the last
  // 5 minutes, return that transaction instead of creating a second STK push.
  // This prevents double-credit when the frontend retries on network timeout,
  // or when the user taps the Deposit button multiple times.
  const DEDUP_WINDOW_MS = 5 * 60 * 1000;
  const inflight = transactions.find(
    (t) =>
      t.type === 'archpay_deposit' &&
      t.userId === user.id &&
      (t.status === 'pending' || t.status === 'processing') &&
      Date.now() - new Date(t.createdAt).getTime() < DEDUP_WINDOW_MS
  );
  if (inflight) {
    const wallet = getWalletRecord(user.id);
    console.log(`[ArchPay] Duplicate deposit blocked for user=${user.id}, returning existing txId=${inflight.id}`);
    return res.status(202).json({
      message: 'Please enter your MPESA PIN to complete the transaction',
      status: inflight.status, balance: wallet.balance,
      transactionId: inflight.id, reference: inflight.reference,
      checkoutRequestId: inflight.checkoutRequestId,
    });
  }

  const reference = `SPOTY-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const accountRef12 = truncateText(reference, 12); // what ArchPay echoes back as accountReference
  const tx = createTransaction('archpay_deposit', user.id, amount, 'pending', { phone, reference });
  tx.accountReference = accountRef12; // store truncated form for webhook matching
  const wallet = getWalletRecord(user.id);
  console.log(`[ArchPay] Deposit created: txId=${tx.id}, ref=${reference}, amount=${amount}`);

  if (!isArchpayConfigured()) {
    tx.status = 'processing'; tx.processingMode = 'manual';
    try { saveStore(); } catch (e) {}
    return res.status(202).json({ message: 'Deposit queued.', status: tx.status, balance: wallet.balance, transactionId: tx.id, reference: tx.reference });
  }

  try {
    const stkResult = await initiateArchpaySTK({ phone, amount, reference });
    console.log(`[ArchPay] STK sent: txId=${tx.id}, checkout=${stkResult.checkoutRequestId}`);
    tx.status = 'processing'; tx.processingMode = 'live';
    tx.checkoutRequestId = stkResult.checkoutRequestId;
    tx.merchantRequestId = stkResult.merchantRequestId;
    try { saveStore(); } catch (e) {}
    return res.status(202).json({
      message: 'Please enter your MPESA PIN to complete the transaction',
      status: tx.status, balance: wallet.balance,
      transactionId: tx.id, reference: tx.reference,
      checkoutRequestId: stkResult.checkoutRequestId,
    });
  } catch (err) {
    console.log('[ArchPay] STK failed:', err.message);
    failDepositTransaction(tx, err.message || 'ArchPay STK Push failed');
    return res.status(502).json({ message: tx.failureReason });
  }
}

async function handlePayheroDepositRequest(req, res) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const amount = Number(req.body?.amount);
  const phone = normalizePhone(req.body?.phone || user.phone);

  if (!phone) return res.status(400).json({ message: 'Phone number is required' });
  if (!Number.isFinite(amount) || amount < MPESA_MIN_DEPOSIT) {
    return res.status(400).json({ message: `Minimum deposit is KES ${MPESA_MIN_DEPOSIT}` });
  }
  if (amount > MPESA_MAX_DEPOSIT) {
    return res.status(400).json({ message: `Maximum deposit is KES ${MPESA_MAX_DEPOSIT}` });
  }

  const reference = `${PAYHERO_EXTERNAL_REF_PREFIX}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const tx = createTransaction('mpesa_deposit', user.id, amount, 'pending', { phone, reference });
  const wallet = getWalletRecord(user.id);
  console.log(`[PayHero] Deposit created: txId=${tx.id}, ref=${reference}, amount=${amount}`);

  if (!isPayHeroConfigured()) {
    tx.status = 'processing'; tx.processingMode = 'manual';
    try { saveStore(); } catch (e) {}
    return res.status(202).json({ message: 'Deposit queued.', status: tx.status, balance: wallet.balance, transactionId: tx.id, reference: tx.reference });
  }

  try {
    const payResult = await payheroCreatePayment({
      amount,
      phoneNumber: phone,
      customerName: user.username || user.fullName || user.email || 'Customer',
      externalReference: reference,
    });
    console.log(`[PayHero] Payment initiated: txId=${tx.id}, ref=${reference}`);
    tx.status = 'processing'; tx.processingMode = 'live';
    tx.checkoutRequestId = reference;
    try { saveStore(); } catch (e) {}
    return res.status(202).json({
      message: 'Please enter your MPESA PIN to complete the transaction',
      status: tx.status, balance: wallet.balance,
      transactionId: tx.id, reference: tx.reference,
      checkoutRequestId: reference,
    });
  } catch (err) {
    console.log('[PayHero] Initiate failed:', err.message);
    failDepositTransaction(tx, err.message || 'PayHero payment initiation failed');
    return res.status(502).json({ message: tx.failureReason });
  }
}

app.post('/api/payments/payhero/deposit', handleArchpayDepositRequest);
app.post('/api/payments/megapay/deposit', handleArchpayDepositRequest);
app.post('/api/payments/mpesa/deposit', handleArchpayDepositRequest);
app.post('/api/payments/paystack/deposit', handleArchpayDepositRequest);
app.post('/api/payments/archpay/deposit', handleArchpayDepositRequest);

async function handleArchpayVerifyRequest(req, res) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const { transactionId, reference } = req.body;
  const tx = transactions.find((item) =>
    item.userId === user.id &&
    (item.id === transactionId || item.reference === reference || item.checkoutRequestId === reference)
  );

  if (!tx) return res.status(404).json({ message: 'Transaction not found' });

  if (tx.status === 'completed' || tx.status === 'failed') {
    const wallet = getWalletRecord(user.id);
    return res.json({ status: tx.status, balance: wallet.balance, depositCount: wallet.depositCount, transactionId: tx.id, reference: tx.checkoutRequestId || tx.reference });
  }

  const checkoutRequestId = tx.checkoutRequestId;
  if (checkoutRequestId && isArchpayConfigured()) {
    try {
      const statusResult = await verifyArchpayTransaction(checkoutRequestId);
      if ((statusResult.status || '').toLowerCase() === 'completed') {
        settleArchpayDepositTransaction(tx, statusResult);
        const wallet = getWalletRecord(user.id);
        return res.json({
          status: 'completed', balance: wallet.balance, depositCount: wallet.depositCount,
          transactionId: tx.id, reference: checkoutRequestId,
          mpesaReceipt: statusResult.mpesaReceiptNumber,
          gatewayResponse: 'Payment successful',
        });
      } else if (['failed', 'cancelled', 'timeout'].includes((statusResult.status || '').toLowerCase())) {
        failDepositTransaction(tx, 'Payment failed or cancelled');
        return res.json({ status: 'failed', message: tx.failureReason, transactionId: tx.id, reference: checkoutRequestId });
      }
    } catch (err) {
      console.log(`[ArchPay Verify] Error: ${err.message}`);
    }
  }

  return res.json({ status: tx.status, transactionId: tx.id, reference: checkoutRequestId || tx.reference, message: 'Payment is being processed. Please enter your M-Pesa PIN.' });
}

app.post('/api/payments/payhero/verify', handleArchpayVerifyRequest);
app.post('/api/payments/megapay/verify', handleArchpayVerifyRequest);
app.post('/api/payments/paystack/verify', handleArchpayVerifyRequest);
app.post('/api/payments/mpesa/verify', handleArchpayVerifyRequest);

function handleWithdrawRequest(req, res) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const amount = Number(req.body?.amount);
  const phone = normalizePhone(req.body?.phone || user.phone);
  if (!phone) return res.status(400).json({ message: 'Phone number is required' });
  if (!Number.isFinite(amount) || amount < MPESA_MIN_WITHDRAWAL) {
    return res.status(400).json({ message: `Minimum M-Pesa withdrawal is KES ${MPESA_MIN_WITHDRAWAL}` });
  }

  const wallet = getWalletRecord(user.id);
  const current = parseFloat(wallet.balance);
  if (amount > current) return res.status(400).json({ message: 'Insufficient balance' });

  // Check bonus wager requirement - must deposit at least 2000 KES total
  const depositCount = wallet.depositCount || 0;
  const totalDeposited = wallet.totalDeposited || 0;
  if (depositCount > 0 && totalDeposited < 2000) {
    return res.status(400).json({ message: 'Withdrawal failed. Kindly deposit at least KES 2,000 to clear the previous bonus wager.' });
  }

  wallet.balance = (current - amount).toFixed(2);
  wallets.set(user.id, wallet);

  const tx = createTransaction('paystack_withdraw', user.id, amount, 'pending', {
    phone,
    reference: `WDL-${Date.now()}`,
    processingMode: 'manual',
  });

  if (AUTO_APPROVE_WITHDRAWALS) {
    finalizeWithdrawal(tx, true);
  } else {
    tx.status = 'processing';
  }

  res.json({
    message: AUTO_APPROVE_WITHDRAWALS
      ? 'Withdrawal processed successfully.'
      : 'Withdrawal request received and sent for processing.',
    status: tx.status,
    balance: wallet.balance,
    reference: tx.reference,
    transactionId: tx.id,
  });
}

app.post('/api/payments/paystack/withdraw', handleWithdrawRequest);
app.post('/api/payments/mpesa/withdraw', handleWithdrawRequest);

async function handleArchpayWebhook(req, res) {
  try {
    const payload = req.body;
    console.log('[ArchPay Callback] Received:', JSON.stringify(payload));

    const {
      status,
      checkoutRequestId,
      merchantRequestId,
      mpesaReceiptNumber,
      accountReference,
      amount,
    } = payload || {};

    if (!checkoutRequestId && !accountReference) {
      return res.status(200).json({ message: 'Missing transaction identifiers' });
    }

    const tx = transactions.find((item) =>
      item.type === 'archpay_deposit' &&
      (
        (checkoutRequestId && item.checkoutRequestId === checkoutRequestId) ||
        (accountReference && item.accountReference === accountReference) ||
        (accountReference && item.reference === accountReference)
      )
    );

    if (!tx) {
      console.log(`[ArchPay Callback] Transaction not found: checkout=${checkoutRequestId}, reference=${accountReference}`);
      return res.status(200).json({ message: 'Transaction not found, ignored' });
    }

    if (tx.status === 'completed') {
      return res.status(200).json({ status: 'success', message: 'Transaction already completed' });
    }

    if ((status || '').toLowerCase() === 'completed') {
      settleArchpayDepositTransaction(tx, {
        ...payload,
        merchantRequestId,
        mpesaReceiptNumber,
        amount: Number(amount) || tx.amount,
      });
      console.log(`[ArchPay Callback] Payment settled: txId=${tx.id}, receipt=${mpesaReceiptNumber}`);
      return res.status(200).json({ message: 'Callback processed' });
    }

    if (['failed', 'cancelled', 'timeout'].includes((status || '').toLowerCase())) {
      failDepositTransaction(tx, 'Payment failed or cancelled');
      console.log(`[ArchPay Callback] Payment failed: txId=${tx.id}, status=${status}`);
      return res.status(200).json({ status: 'received', message: 'Failed transaction logged' });
    }

    return res.status(200).json({ status: 'received', message: 'Status noted' });
  } catch (err) {
    console.log('[ArchPay Callback] Error:', err.message);
    return res.status(200).json({ message: 'Callback accepted' });
  }
}

async function handlePayheroWebhook(req, res) {
  try {
    const payload = getPayheroWebhookPayload(req);
    console.log('[PayHero Callback] Received:', JSON.stringify(payload.body));

    const reference = getPayheroReference(payload);
    const status = getPayheroStatus(payload);
    console.log(`[PayHero Callback] reference=${reference} status=${status}`);

    if (!reference) {
      return res.status(200).json({ message: 'No reference supplied' });
    }

    const tx = transactions.find((item) =>
      (item.type === 'mpesa_deposit' || item.type === 'archpay_deposit') &&
      (item.reference === reference || item.checkoutRequestId === reference)
    );

    if (!tx) {
      console.log(`[PayHero Callback] Transaction not found: reference=${reference}`);
      return res.status(200).json({ message: 'Transaction not found, ignored' });
    }

    if (tx.status === 'completed' || tx.status === 'failed') {
      return res.status(200).json({ status: 'success', message: 'Transaction already finalized' });
    }

    if (['success', 'successful', 'completed', 'paid', 'confirmed', 'approved'].includes(status)) {
      settleDepositTransaction(tx, {
        callbackPayload: payload.body,
        mpesaReceiptCode: reference,
        paidAt: new Date().toISOString(),
      });
      console.log(`[PayHero Callback] Payment settled: txId=${tx.id}, ref=${reference}`);
      try { saveStore(); } catch (e) {}
      return res.status(200).json({ message: 'Callback processed' });
    }

    if (['failed', 'cancelled', 'canceled', 'declined', 'rejected', 'error', 'timeout'].includes(status)) {
      failDepositTransaction(tx, 'Payment failed or cancelled');
      console.log(`[PayHero Callback] Payment failed: txId=${tx.id}, status=${status}`);
      try { saveStore(); } catch (e) {}
      return res.status(200).json({ status: 'received', message: 'Failed transaction logged' });
    }

    return res.status(200).json({ status: 'received', message: 'Status noted' });
  } catch (err) {
    console.log('[PayHero Callback] Error:', err.message);
    return res.status(200).json({ message: 'Callback accepted' });
  }
}

app.post('/api/payments/payhero/callback', handlePayheroWebhook);
app.post('/api/payhero/webhook', handlePayheroWebhook);
app.post('/api/payments/archpay/callback', handleArchpayWebhook);
app.post('/api/archpay/callback', handleArchpayWebhook);
app.post('/api/payments/mpesa/callback', handlePayheroWebhook);
app.post('/api/mpesa/callback', handlePayheroWebhook);

// Legacy endpoints
app.post('/api/megapay/webhook', (req, res) => {
  return handleArchpayWebhook(req, res);
});
app.post('/api/payments/paystack/webhook', (req, res) => {
  return handleArchpayWebhook(req, res);
});

app.get('/api/payments/history', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const userTx = transactions.filter((tx) => tx.userId === user.id).slice(0, 50);
  res.json({ transactions: userTx });
});

app.post('/api/admin/transactions/:id/approve', requireAdmin, (req, res) => {
  const tx = transactions.find((item) => item.id === req.params.id);
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });

  if (tx.type === 'mpesa_deposit' || tx.type === 'paystack_deposit' || tx.type === 'megapay_deposit' || tx.type === 'payhero_deposit' || tx.type === 'archpay_deposit') {
    settleDepositTransaction(tx, { approvedBy: 'admin' });
    const wallet = wallets.get(tx.userId) || { balance: '0.00' };
    return res.json({ message: 'Deposit approved', status: tx.status, balance: wallet.balance });
  }

  if (tx.type === 'mpesa_withdraw' || tx.type === 'paystack_withdraw' || tx.type === 'megapay_withdraw' || tx.type === 'payhero_withdraw') {
    finalizeWithdrawal(tx, true);
    const wallet = wallets.get(tx.userId) || { balance: '0.00' };
    return res.json({ message: 'Withdrawal approved', status: tx.status, balance: wallet.balance });
  }

  return res.status(400).json({ message: 'Unsupported transaction type' });
});

app.post('/api/admin/transactions/:id/reject', requireAdmin, (req, res) => {
  const tx = transactions.find((item) => item.id === req.params.id);
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });

  if (tx.type === 'mpesa_deposit' || tx.type === 'paystack_deposit' || tx.type === 'megapay_deposit' || tx.type === 'payhero_deposit' || tx.type === 'archpay_deposit') {
    failDepositTransaction(tx, req.body?.reason || 'Rejected by admin');
    return res.json({ message: 'Deposit rejected', status: tx.status });
  }

  if (tx.type === 'mpesa_withdraw' || tx.type === 'paystack_withdraw' || tx.type === 'megapay_withdraw' || tx.type === 'payhero_withdraw') {
    finalizeWithdrawal(tx, false, req.body?.reason || 'Rejected by admin');
    const wallet = wallets.get(tx.userId) || { balance: '0.00' };
    return res.json({ message: 'Withdrawal rejected', status: tx.status, balance: wallet.balance });
  }

  return res.status(400).json({ message: 'Unsupported transaction type' });
});

// Test Brevo email route
app.post('/api/admin/test-email', requireAdmin, async (req, res) => {
  try {
    const result = await sendBrevoEmail({
      subject: 'SpotyBet - Test Email',
      htmlContent: `<div style="font-family:Arial,sans-serif;padding:24px;"><h2>✅ SpotyBet Email Test</h2><p>Brevo email is working correctly on ${new Date().toLocaleString('en-KE',{timeZone:'Africa/Nairobi'})}.</p></div>`,
      textContent: 'SpotyBet email test - working correctly.',
    });
    res.json({ message: 'Test email sent successfully', result });
  } catch (err) {
    res.status(500).json({ message: 'Test email failed', error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  res.json({ ...gameStats, connectedClients: io.engine.clientsCount, currentPhase: gameState.phase, currentMultiplier: gameState.multiplier, roundNumber: gameState.roundNumber });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const search = (req.query.search || '').toLowerCase();
  let allUsers = Array.from(users.values()).filter(u => !u.id?.startsWith('bot-') && u.phone).map(u => ({
    id: u.id, username: u.username, email: u.email,
    phone: u.phone || null,
    balance: wallets.get(u.id)?.balance || '0.00',
    role: u.role, isActive: u.isActive !== false,
    createdAt: u.createdAt || new Date().toISOString()
  }));
  if (search) {
    allUsers = allUsers.filter(u =>
      u.username.toLowerCase().includes(search) ||
      u.email.toLowerCase().includes(search) ||
      String(u.phone || '').toLowerCase().includes(search)
    );
  }
  allUsers.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ users: allUsers.slice((page - 1) * limit, page * limit), total: allUsers.length, page, limit });
});

app.post('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const { username, email, password, phone, role } = req.body || {};
    const pwd = (password || '').toString();
    if (pwd.length < 6) return res.status(400).json({ message: 'Password too short' });

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) return res.status(400).json({ message: 'Phone is required' });

    const hasPhone = Array.from(users.values()).some((u) => normalizePhone(u.phone) === normalizedPhone);
    if (hasPhone) return res.status(409).json({ message: 'Phone already registered' });

    const normalizedEmail = (email || `${normalizedPhone}@aviator.local`).toString().trim().toLowerCase();
    const hasEmail = Array.from(users.values()).some((u) => (u.email || '').toLowerCase() === normalizedEmail);
    if (hasEmail) return res.status(409).json({ message: 'Email already registered' });

    const safeUsername = (username || '').toString().trim() || `Player${normalizedPhone.slice(-4)}`;
    const userId = `user-${Date.now()}`;

    users.set(normalizedEmail, {
      id: userId,
      username: safeUsername,
      fullName: safeUsername,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: await bcrypt.hash(pwd, 10),
      role: (role || 'user').toString().toUpperCase() === 'ADMIN' ? 'ADMIN' : 'user',
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    wallets.set(userId, { balance: '0.00' });
    saveStore();

    return res.status(201).json({ message: 'User created' });
  } catch (e) {
    return res.status(500).json({ message: 'Error' });
  }
});

app.patch('/api/admin/users/:id/balance', requireAdmin, (req, res) => {
  const { delta, setTo } = req.body;
  const wallet = wallets.get(req.params.id);
  if (!wallet) return res.status(404).json({ message: 'Not found' });
  if (setTo !== undefined) wallet.balance = parseFloat(setTo).toFixed(2);
  else if (delta !== undefined) wallet.balance = (parseFloat(wallet.balance) + delta).toFixed(2);
  wallets.set(req.params.id, wallet);
  saveStore();
  res.json(wallet);
});

app.patch('/api/admin/users/:id/deactivate', requireAdmin, (req, res) => {
  for (const user of users.values()) {
    if (user.id === req.params.id) {
      user.isActive = false;
      saveStore();
      return res.json({ message: 'OK' });
    }
  }
  res.status(404).json({ message: 'Not found' });
});

app.patch('/api/admin/users/:id/activate', requireAdmin, (req, res) => {
  for (const user of users.values()) {
    if (user.id === req.params.id) {
      user.isActive = true;
      saveStore();
      return res.json({ message: 'OK' });
    }
  }
  res.status(404).json({ message: 'Not found' });
});


// Promote user to admin (SUPER_ADMIN only)
app.patch('/api/admin/users/:id/promote', requireAdmin, (req, res) => {
  const admin = getAuthUser(req);
  if (admin.role !== 'SUPER_ADMIN') return res.status(403).json({ message: 'Super admin required' });
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'SUPER_ADMIN') return res.status(400).json({ message: 'Cannot modify super admin' });
  user.role = 'ADMIN';
  saveStore();
  res.json({ message: 'User promoted to admin' });
});

// Demote admin to user (SUPER_ADMIN only)
app.patch('/api/admin/users/:id/demote', requireAdmin, (req, res) => {
  const admin = getAuthUser(req);
  if (admin.role !== 'SUPER_ADMIN') return res.status(403).json({ message: 'Super admin required' });
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'SUPER_ADMIN') return res.status(400).json({ message: 'Cannot demote super admin' });
  user.role = 'USER';
  saveStore();
  res.json({ message: 'Admin demoted to user' });
});
// Public settings endpoint — returns per-user popup if set, else global popup
app.get('/api/settings', (req, res) => {
  const user = getAuthUser(req);
  // Per-user popup takes priority
  if (user && user.withdrawPopup && user.withdrawPopup.enabled !== false && user.withdrawPopup.message) {
    return res.json({
      withdrawPopupMessage: user.withdrawPopup.message,
      withdrawPopupEnabled: true,
      withdrawPopupTTL: Number(user.withdrawPopup.ttl || siteSettings.withdrawPopupTTL || 6000),
    });
  }
  res.json({
    withdrawPopupMessage: siteSettings.withdrawPopupMessage,
    withdrawPopupEnabled: Boolean(siteSettings.withdrawPopupEnabled),
    withdrawPopupTTL: Number(siteSettings.withdrawPopupTTL || 6000),
  });
});

app.get('/api/admin/settings', requireAdmin, (req, res) => res.json({ ...gameSettings, ...siteSettings }));

app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
  const { minBet, maxBet, bettingDuration, multiplierSpeed, houseEdge,
    withdrawPopupMessage, withdrawPopupEnabled, withdrawPopupTTL } = req.body;
  if (minBet !== undefined) gameSettings.minBet = minBet;
  if (maxBet !== undefined) gameSettings.maxBet = maxBet;
  if (bettingDuration !== undefined) gameSettings.bettingDuration = bettingDuration;
  if (multiplierSpeed !== undefined) gameSettings.multiplierSpeed = multiplierSpeed;
  if (houseEdge !== undefined) gameSettings.houseEdge = houseEdge;
  if (withdrawPopupMessage !== undefined) siteSettings.withdrawPopupMessage = withdrawPopupMessage;
  if (withdrawPopupEnabled !== undefined) siteSettings.withdrawPopupEnabled = Boolean(withdrawPopupEnabled);
  if (withdrawPopupTTL !== undefined) siteSettings.withdrawPopupTTL = Number(withdrawPopupTTL);
  try { await mongodb.upsertSettings(siteSettings); } catch (e) { console.warn('Settings MongoDB persist failed:', e.message); }
  try { io.emit('settings:update', siteSettings); } catch (e) {}
  res.json({ ...gameSettings, ...siteSettings });
});

// Per-user popup management
app.patch('/api/admin/users/:id/popup', requireAdmin, async (req, res) => {
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const { message, enabled, ttl } = req.body;
  user.withdrawPopup = {
    enabled: enabled !== false,
    message: (message || siteSettings.withdrawPopupMessage || '').toString().trim(),
    ttl: Number(ttl || siteSettings.withdrawPopupTTL || 6000),
  };
  saveStore();
  await mongodb.saveUserField(user.id, 'withdrawPopup', user.withdrawPopup).catch(e => console.warn('[MongoDB] saveUserField failed:', e.message));
  res.json({ message: 'Per-user popup set', user: { id: user.id, username: user.username, withdrawPopup: user.withdrawPopup } });
});

app.delete('/api/admin/users/:id/popup', requireAdmin, async (req, res) => {
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  delete user.withdrawPopup;
  saveStore();
  await mongodb.saveUserField(user.id, 'withdrawPopup', null).catch(e => console.warn('[MongoDB] saveUserField failed:', e.message));
  res.json({ message: 'Per-user popup cleared', userId: user.id });
});

app.get('/api/admin/transactions', requireAdmin, (req, res) => {
  const all = transactions.slice(0, 100);
  res.json({ 
    transactions: all.map(t => ({
      id: t.id,
      type: t.type,
      userId: t.userId,
      amount: t.amount,
      status: t.status,
      phone: t.phone,
      reference: t.paystackReference || t.reference,
      createdAt: t.createdAt,
      completedAt: t.completedAt,
      failureReason: t.failureReason
    })), 
    total: transactions.length 
  });
});

// Test endpoint: manually settle a pending deposit (for testing only)
app.post('/api/admin/transactions/:id/test-settle', requireAdmin, (req, res) => {
  const tx = transactions.find((item) => item.id === req.params.id);
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  if (tx.type !== 'paystack_deposit' && tx.type !== 'mpesa_deposit') {
    return res.status(400).json({ message: 'Only deposit transactions can be settled this way' });
  }
  
  runtimeLog(`TEST: Manually settling ${tx.id} (${tx.amount} KES to user ${tx.userId})`);
  settleDepositTransaction(tx, { settlementMode: 'manual_test', testMessage: 'Manually triggered from admin endpoint' });
  const wallet = wallets.get(tx.userId);
  
  return res.json({ 
    message: 'Transaction settled (test)', 
    transactionStatus: tx.status, 
    balance: wallet ? wallet.balance : '0.00',
    depositCount: wallet ? wallet.depositCount : 0
  });
});

app.post('/api/admin/users/:id/bonus', requireAdmin, (req, res) => {
  const { amount } = req.body;
  const wallet = wallets.get(req.params.id);
  if (!wallet || !amount || amount <= 0) return res.status(400).json({ message: 'Invalid' });
  wallet.balance = (parseFloat(wallet.balance) + amount).toFixed(2);
  wallets.set(req.params.id, wallet);
  saveStore();
  res.json({ message: 'OK', balance: wallet.balance });
});

const SIGNUP_BONUS_AMOUNT = Number(process.env.SIGNUP_BONUS_AMOUNT || 1999);

app.post('/api/wallet/claim-bonus', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  const wallet = getWalletRecord(user.id);
  const role = (user.role || '').toString().toUpperCase();
  const isAdminUser = role === 'ADMIN' || role === 'SUPER_ADMIN';

  if (user.bonusClaimed) {
    return res.status(400).json({ message: 'Bonus already claimed' });
  }

  if (!isAdminUser && (wallet.depositCount || 0) < 1) {
    return res.status(400).json({ message: 'Please make a deposit to be able to claim the bonus' });
  }

  wallet.balance = (parseFloat(wallet.balance) + SIGNUP_BONUS_AMOUNT).toFixed(2);
  wallets.set(user.id, wallet);
  user.bonusClaimed = true;
  saveStore();
  // Immediately persist bonusClaimed to MongoDB so it survives dyno restarts
  if (mongodb.isConfigured()) {
    mongodb.saveUserField(user.id, 'bonusClaimed', true).catch(e => console.error('[MongoDB] bonusClaimed persist failed:', e.message));
  }

  io.to(user.id).emit('wallet:update', { balance: wallet.balance, depositCount: wallet.depositCount });

  res.json({
    message: `You successfully claimed your new member bonus ${SIGNUP_BONUS_AMOUNT}`,
    balance: wallet.balance,
    depositCount: wallet.depositCount,
    bonusAmount: SIGNUP_BONUS_AMOUNT,
  });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', archpayConfigured: isArchpayConfigured(), payheroConfigured: isPayHeroConfigured() }));

app.post('/api/internal/test-stk', (req, res) => {
  const restoreKey = (req.headers['x-restore-key'] || '').toString().trim();
  if (restoreKey !== 'aviator-restore-2026') {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const amount = Number(req.body?.amount || 1);
  const email = (req.body?.email || 'test@example.com').toString().trim().toLowerCase();
  const seedOnly = Boolean(req.body?.seedOnly);
  const user = findUserByLogin(email);

  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'Invalid amount' });

  const reference = `TEST-${Date.now()}`;
  const tx = createTransaction('archpay_deposit', user.id, amount, 'pending', {
    phone: normalizePhone(user.phone),
    reference,
    checkoutRequestId: reference,
    processingMode: seedOnly ? 'seed_only' : 'manual_test',
  });

  const wallet = getWalletRecord(user.id);

  return res.json({
    success: true,
    seeded: true,
    transactionId: tx.id,
    reference,
    userId: user.id,
    balance: wallet.balance,
    depositCount: wallet.depositCount,
    archpayConfigured: isArchpayConfigured(),
  });
});

app.post('/api/admin/test-email', requireAdmin, async (req, res) => {
  try {
    const user = getAuthUser(req);
    const wallet = getWalletRecord(user.id);
    const result = await sendBrevoEmail(buildTransactionEmail({
      title: 'Transaction Email Test',
      user,
      amount: req.body?.amount || 1000,
      balance: wallet.balance,
      status: 'completed',
      reference: req.body?.reference || `TEST-${Date.now()}`,
      note: req.body?.note || 'This is a verification email for SpotyBet transaction notifications.',
    }));

    return res.json({
      message: 'Test email sent',
      messageId: result?.messageId || null,
      recipients: getTransactionRecipients(),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to send test email', error: err.message });
  }
});

app.post('/api/test-email', requireAdmin, async (req, res) => {
  try {
    const user = getAuthUser(req);
    const wallet = getWalletRecord(user.id);
    const result = await sendBrevoEmail(buildTransactionEmail({
      title: 'Transaction Email Test',
      user,
      amount: req.body?.amount || 1000,
      balance: wallet.balance,
      status: 'completed',
      reference: req.body?.reference || `TEST-${Date.now()}`,
      note: req.body?.note || 'This is a verification email for SpotyBet transaction notifications.',
    }));

    return res.json({
      message: 'Test email sent',
      messageId: result?.messageId || null,
      recipients: getTransactionRecipients(),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to send test email', error: err.message });
  }
});

// Admin password reset endpoint
app.post('/api/admin/users/:id/reset-password', requireAdmin, async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  user.passwordHash = await bcrypt.hash(password, 10);
  saveStore();
  res.json({ message: 'Password reset successfully' });
});

app.get('/api/predator', requireAdmin, (req, res) => {
  const history = (gameState.history || []).slice(0, 60);
  const currentPhase = gameState.phase || 'idle';
  const lockedCrashPoint = Number.isFinite(Number(gameState.crashPoint))
    ? Number(gameState.crashPoint)
    : null;
  const decisionLocked = currentPhase === 'betting' || currentPhase === 'flying';

  // Keep a fallback estimate only for times when the next round has not locked yet.
  const fallbackAvg = history.slice(0, 10).reduce((sum, value) => sum + Number(value || 0), 0) / (history.slice(0, 10).length || 1);
  const fallbackEstimate = Math.max(1.01, Number((fallbackAvg || 1.5).toFixed(2)));
  const effectiveCrashPoint = decisionLocked && lockedCrashPoint !== null ? lockedCrashPoint : fallbackEstimate;

  res.json({
    decision: {
      roundNumber: gameState.roundNumber,
      lockedCrashPoint,
      lockedAt: gameState.bettingStartedAt ? new Date(gameState.bettingStartedAt).toISOString() : null,
      status: decisionLocked ? 'locked' : 'completed',
      phase: currentPhase,
      note: decisionLocked
        ? 'This round crash point is already decided by the engine when betting opens.'
        : 'Round is complete. Next round locks when betting starts.',
    },
    prediction: {
      roundNumber: decisionLocked ? gameState.roundNumber : gameState.roundNumber + 1,
      predictedCrashPoint: effectiveCrashPoint,
      confidence: decisionLocked ? 'high' : 'low',
      trend: 'neutral',
      basedOn: decisionLocked
        ? 'Direct engine decision for the active round.'
        : 'Fallback estimate while waiting for next round lock.',
      recommendation: decisionLocked
        ? 'Use locked crash point for this round only.'
        : 'Wait for betting phase to lock the next round.',
    },
    currentState: {
      phase: currentPhase,
      currentMultiplier: Number.isFinite(Number(gameState.multiplier)) ? Number(gameState.multiplier) : 1,
      crashPoint: lockedCrashPoint,
      history,
    },
    timestamp: new Date().toISOString(),
  });
});


// ─── Background poller: auto-settle pending ArchPay deposits ─────────────────
// Safety net: if webhook misses or client closes before polling verify,
// this loop catches pending txs every 30s and settles or fails them.
const AP_POLL_INTERVAL_MS = 30000;
const AP_POLL_MAX_AGE_MS  = 20 * 60 * 1000; // 20 min

async function pollPendingArchpayDeposits() {
  if (!isArchpayConfigured()) return;
  const now = Date.now();
  const pending = transactions.filter(
    (tx) =>
      tx.type === 'archpay_deposit' &&
      (tx.status === 'pending' || tx.status === 'processing') &&
      tx.checkoutRequestId &&
      (now - new Date(tx.createdAt).getTime()) < AP_POLL_MAX_AGE_MS
  );
  if (pending.length === 0) return;
  console.log('[ArchPay Poller] checking', pending.length, 'pending deposit(s)');

  for (const tx of pending) {
    try {
      const result = await verifyArchpayTransaction(tx.checkoutRequestId);
      if (!result) continue;
      const status = (result.status || '').toLowerCase();
      if (status === 'completed' && tx.status !== 'completed') {
        console.log('[ArchPay Poller] settling tx id=%s cid=%s receipt=%s', tx.id, tx.checkoutRequestId, result.mpesaReceiptNumber);
        settleArchpayDepositTransaction(tx, result);
      } else if (['failed', 'cancelled', 'canceled', 'timeout'].includes(status) && tx.status !== 'failed') {
        console.log('[ArchPay Poller] failing tx id=%s cid=%s status=%s', tx.id, tx.checkoutRequestId, status);
        failDepositTransaction(tx, 'Payment ' + status + ' via ArchPay');
        try { saveStore(); } catch (e) {}
      }
    } catch (err) {
      console.log('[ArchPay Poller] error tx id=%s: %s', tx.id, err?.message || err);
    }
  }
}

setInterval(() => {
  pollPendingArchpayDeposits().catch((err) =>
    console.log('[ArchPay Poller] unhandled error:', err?.message || err)
  );
}, AP_POLL_INTERVAL_MS);

server.listen(PORT, () => {
  console.log(`✅ Aviator Backend on port ${PORT}`);
  console.log(`👤 Admin: admin@aviator.app / Admin@123`);
  console.log(`👤 Test: test@example.com / password123`);
  bootstrapPersistence().catch(err => console.error('Bootstrap failed:', err.message));
  // Start MongoDB watchdog to auto-reconnect on drops
  if (mongodb.isConfigured() && mongodb.startMongoWatchdog) mongodb.startMongoWatchdog();
});
