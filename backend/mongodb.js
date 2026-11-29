const { MongoClient } = require('mongodb');

const MONGODB_URI = (process.env.MONGODB_URI || '').trim();
const MONGODB_DB_NAME = (process.env.MONGODB_DB_NAME || 'spotybet').trim();

let client = null;
let db = null;
let usersCollection = null;
let walletsCollection = null;
let settingsCollection = null;
let transactionsCollection = null;
let _connecting = false; // guard against concurrent reconnect races

// ── Internal helpers ──────────────────────────────────────────────────────────

function clearRefs() {
  client = null; db = null;
  usersCollection = null; walletsCollection = null;
  settingsCollection = null; transactionsCollection = null;
}

// ── connect() — establishes (or re-establishes) the MongoDB connection ────────

async function connect(retryCount = 0, maxRetries = 5) {
  // Prevent multiple simultaneous reconnect races
  if (_connecting) {
    await new Promise(r => setTimeout(r, 600));
    return !!client;
  }
  _connecting = true;

  try {
    if (!MONGODB_URI) throw new Error('MONGODB_URI is not configured');

    // Check if existing client is still alive
    if (client) {
      try {
        await client.db('admin').command({ ping: 1 });
        _connecting = false;
        return true; // healthy connection — nothing to do
      } catch (_) {
        // Stale client — force-close and reconnect
        try { await client.close(true); } catch (__) {}
        clearRefs();
      }
    }

    console.log(`🔗 Connecting to MongoDB (attempt ${retryCount + 1}/${maxRetries + 1})...`);
    const newClient = new MongoClient(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS:          45000,
      connectTimeoutMS:         10000,
      heartbeatFrequencyMS:     10000, // probe server every 10 s
      retryWrites: true,
      retryReads:  true,
      w: 'majority',
      maxPoolSize: 5,
      minPoolSize: 1,
    });

    // ── Wire disconnect/error events BEFORE connect() so none are missed ──────
    newClient.on('close', () => {
      console.warn('[MongoDB] Connection closed unexpectedly');
      if (client === newClient) clearRefs();
    });
    newClient.on('error', (err) => {
      console.error('[MongoDB] Client error:', err.message);
      if (client === newClient) clearRefs();
    });
    newClient.on('serverClosed', () => {
      console.warn('[MongoDB] Server closed — clearing refs for next-op reconnect');
      if (client === newClient) clearRefs();
    });
    newClient.on('serverHeartbeatFailed', (event) => {
      console.warn('[MongoDB] Heartbeat failed:', event.failure?.message || 'unknown');
    });
    newClient.on('topologyClosed', () => {
      console.warn('[MongoDB] Topology closed');
      if (client === newClient) clearRefs();
    });

    await newClient.connect();
    await newClient.db('admin').command({ ping: 1 });

    client = newClient;
    db = client.db(MONGODB_DB_NAME);
    usersCollection        = db.collection('users');
    walletsCollection      = db.collection('wallets');
    settingsCollection     = db.collection('settings');
    transactionsCollection = db.collection('transactions');

    // Ensure indexes (createIndex is idempotent)
    await Promise.all([
      usersCollection.createIndex({ id: 1 },    { unique: true, sparse: true }),
      usersCollection.createIndex({ phone: 1 }, { unique: true, sparse: true }),
      usersCollection.createIndex({ email: 1 }, { unique: true, sparse: true }),
      walletsCollection.createIndex({ userId: 1 },       { unique: true }),
      transactionsCollection.createIndex({ id: 1 },      { unique: true, sparse: true }),
      transactionsCollection.createIndex({ createdAt: -1 }),
    ]);

    console.log(`✅ MongoDB connected to "${MONGODB_DB_NAME}" successfully`);
    _connecting = false;
    return true;

  } catch (err) {
    _connecting = false;
    console.error(`❌ MongoDB connection failed (attempt ${retryCount + 1}/${maxRetries + 1}):`, err.message);
    if (retryCount < maxRetries) {
      const delay = Math.min(Math.pow(2, retryCount) * 1000, 30000); // cap at 30 s
      console.log(`⏳ Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      return connect(retryCount + 1, maxRetries);
    }
    clearRefs();
    throw err;
  }
}

// ── withRetry — runs a DB operation; auto-reconnects once on connection errors ─

const CONN_ERR_RE = /topology|pool|connection|ECONNRESET|ENOTFOUND|ETIMEDOUT|EPIPE|socket|timed out/i;

async function withRetry(label, fn) {
  // Ensure we have collection references before calling fn
  if (!usersCollection || !walletsCollection) await connect();

  try {
    return await fn();
  } catch (err) {
    if (!CONN_ERR_RE.test(err.message)) throw err; // not a connection problem — propagate

    console.warn(`[MongoDB] ${label} — connection error, reconnecting:`, err.message);
    try { if (client) await client.close(true); } catch (_) {}
    clearRefs();

    await connect(); // will throw if it can't reconnect
    return await fn(); // one retry
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

async function loadState() {
  try {
    return await withRetry('loadState', async () => {
      const usersArr   = await usersCollection.find({}).toArray();
      const walletsRaw = await walletsCollection.find({}).toArray();
      const txArr      = await transactionsCollection.find({}).sort({ createdAt: -1 }).limit(500).toArray();
      const wallets = walletsRaw.map(w => [w.userId, {
        balance:      w.balance,
        depositCount: w.depositCount,
        totalDeposited: w.totalDeposited,
        bonusClaimed: w.bonusClaimed,
      }]);
      return { users: usersArr, wallets, transactions: txArr };
    });
  } catch (err) {
    console.error('Failed to load state from MongoDB:', err.message);
    return null;
  }
}

async function saveState(users, wallets) {
  try {
    return await withRetry('saveState', async () => {
      for (const user of Array.from(users.values())) {
        await usersCollection.updateOne(
          { id: user.id },
          { $set: { ...user, updatedAt: new Date() } },
          { upsert: true }
        );
      }
      for (const [userId, wallet] of Array.from(wallets.entries())) {
        await walletsCollection.updateOne(
          { userId },
          { $set: { userId, balance: wallet.balance, depositCount: wallet.depositCount, totalDeposited: wallet.totalDeposited || 0, bonusClaimed: wallet.bonusClaimed || false, updatedAt: new Date() } },
          { upsert: true }
        );
      }
      return true;
    });
  } catch (err) {
    console.error('Failed to save state to MongoDB:', err.message);
    throw err;
  }
}

async function saveUser(user) {
  try {
    return await withRetry('saveUser', () =>
      usersCollection.updateOne(
        { id: user.id },
        { $set: { ...user, updatedAt: new Date() } },
        { upsert: true }
      ).then(() => true)
    );
  } catch (err) {
    console.error('Failed to save user to MongoDB:', err.message);
    return false;
  }
}

async function saveUserField(userId, fieldName, value) {
  try {
    return await withRetry('saveUserField', () =>
      usersCollection.updateOne(
        { id: userId },
        { $set: { [fieldName]: value, updatedAt: new Date() } }
      ).then(() => true)
    );
  } catch (err) {
    console.error(`Failed to save user field "${fieldName}" to MongoDB:`, err.message);
    return false;
  }
}

async function saveWallet(userId, wallet) {
  try {
    return await withRetry('saveWallet', () =>
      walletsCollection.updateOne(
        { userId },
        { $set: { userId, balance: wallet.balance, depositCount: wallet.depositCount, totalDeposited: wallet.totalDeposited || 0, bonusClaimed: wallet.bonusClaimed || false, updatedAt: new Date() } },
        { upsert: true }
      ).then(() => true)
    );
  } catch (err) {
    console.error('Failed to save wallet to MongoDB:', err.message);
    return false;
  }
}

async function saveTransaction(tx) {
  try {
    return await withRetry('saveTransaction', () =>
      transactionsCollection.updateOne(
        { id: tx.id },
        { $set: { ...tx, updatedAt: new Date() } },
        { upsert: true }
      ).then(() => true)
    );
  } catch (err) {
    console.error('Failed to save transaction to MongoDB:', err.message);
    return false;
  }
}

async function loadSettings() {
  try {
    return await withRetry('loadSettings', async () => {
      const settings = await settingsCollection.findOne({ _id: 'siteSettings' });
      if (!settings) return null;
      const { _id, ...rest } = settings;
      return rest;
    });
  } catch (err) {
    console.warn('Failed to load settings from MongoDB:', err.message);
    return null;
  }
}

async function upsertSettings(settings) {
  try {
    return await withRetry('upsertSettings', () =>
      settingsCollection.updateOne(
        { _id: 'siteSettings' },
        { $set: { ...settings, updatedAt: new Date() } },
        { upsert: true }
      ).then(() => true)
    );
  } catch (err) {
    console.error('Failed to save settings to MongoDB:', err.message);
    throw err;
  }
}

function isConfigured() {
  return Boolean(MONGODB_URI);
}

module.exports = {
  connect,
  isConfigured,
  loadState,
  saveState,
  saveUser,
  saveUserField,
  saveWallet,
  saveTransaction,
  loadSettings,
  upsertSettings,
};

// ── Watchdog: active health-check every 15 s ──────────────────────────────────
let _watchdogStarted = false;
function startMongoWatchdog() {
  if (_watchdogStarted) return;
  _watchdogStarted = true;

  setInterval(async () => {
    if (!client) {
      console.log('[MongoDB Watchdog] No client — reconnecting...');
      try { await connect(); } catch (e) { console.error('[MongoDB Watchdog] Reconnect failed:', e.message); }
      return;
    }
    try {
      await client.db('admin').command({ ping: 1 });
    } catch (e) {
      console.warn('[MongoDB Watchdog] Ping failed — forcing reconnect:', e.message);
      try { await client.close(true); } catch (_) {}
      clearRefs();
      try { await connect(); } catch (e2) { console.error('[MongoDB Watchdog] Reconnect failed:', e2.message); }
    }
  }, 15000); // every 15 s (was 60 s)
}
module.exports.startMongoWatchdog = startMongoWatchdog;
