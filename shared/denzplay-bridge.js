// Shared DenzPlay Auth, Email Verification, Per-Account Save & Cross-Context Sync Bridge
// Used by both DenzPlay Web Portal and Club Mania v1.2.0 (zero external dependencies)

export const STORAGE_KEYS = {
  USERS: 'denzplay_users_v1',
  SESSION: 'denzplay_session_v1',
  SAVES: 'denzplay_saves_v1',
  NEWS: 'denzplay_news_state_v1',
  OTP: 'denzplay_otp_v1',
  DEMO_TEMP: 'denzplay_demo_temp_save',
};

const AVATAR_COLORS = ['#00F0FF', '#FF2E93', '#FFA62B', '#39FF14', '#A855F7', '#38BDF8'];
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds

function hasStorage() {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readJson(key, fallback) {
  if (!hasStorage()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (!hasStorage()) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function createId(prefix = 'usr') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// Client-side SHA-256 with deterministic fallback for non-secure HTTP LAN contexts
export async function hashPassword(password, salt = 'denzplay_v1') {
  const input = `${salt}::${String(password ?? '')}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  // Lightweight FNV-1a 64-bit-ish dual hash fallback (non-plaintext)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `fb_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

// Extensible email hook — ready to connect to EmailJS / Supabase / SMTP backend
let customEmailSender = null;

export function setVerificationEmailSender(fn) {
  customEmailSender = typeof fn === 'function' ? fn : null;
}

export async function sendVerificationEmail(email, code) {
  if (customEmailSender) {
    return customEmailSender(email, code);
  }
  // Static/local mode: returns simulated delivery payload for UI Inbox Toast
  return {
    delivered: true,
    mode: 'simulated',
    email,
    code,
    sentAt: Date.now(),
  };
}

// ======================================================
// 1. AUTH MANAGER
// ======================================================
export const DenzPlayAuth = {
  getUsers() {
    return readJson(STORAGE_KEYS.USERS, {});
  },

  saveUsers(users) {
    return writeJson(STORAGE_KEYS.USERS, users);
  },

  getSession() {
    const def = { activeUserId: null, isGuest: true, rememberMe: true, quickAccounts: [] };
    const s = readJson(STORAGE_KEYS.SESSION, def);
    return {
      activeUserId: s.activeUserId || null,
      isGuest: s.activeUserId ? Boolean(s.isGuest) : true,
      rememberMe: s.rememberMe !== false,
      quickAccounts: Array.isArray(s.quickAccounts) ? s.quickAccounts : [],
    };
  },

  saveSession(session) {
    return writeJson(STORAGE_KEYS.SESSION, session);
  },

  getCurrentUser() {
    const session = this.getSession();
    if (!session.activeUserId || session.isGuest) return null;
    const users = this.getUsers();
    return users[session.activeUserId] || null;
  },

  getActiveSlotId() {
    const user = this.getCurrentUser();
    return user ? user.id : 'guest';
  },

  getQuickAccounts() {
    const session = this.getSession();
    const users = this.getUsers();
    return session.quickAccounts
      .map((id) => users[id])
      .filter(Boolean);
  },

  async register({ username, email, password, rememberMe = true, migrateGuest = true }) {
    const cleanUser = String(username || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPass = String(password || '');

    if (cleanUser.length < 3 || cleanUser.length > 16 || !/^[a-zA-Z0-9_-]+$/.test(cleanUser)) {
      return { ok: false, error: 'Username harus 3–16 karakter (huruf, angka, _ atau -).' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Format email tidak valid.' };
    }
    if (rawPass.length < 6) {
      return { ok: false, error: 'Password minimal 6 karakter.' };
    }

    const users = this.getUsers();
    const allUsers = Object.values(users);
    if (allUsers.some((u) => u.username.toLowerCase() === cleanUser.toLowerCase())) {
      return { ok: false, error: 'Username sudah dipakai di perangkat ini.' };
    }
    if (allUsers.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Email sudah terdaftar. Silakan login.' };
    }

    const id = createId('usr');
    const passwordHash = await hashPassword(rawPass, id);
    const now = Date.now();
    const user = {
      id,
      username: cleanUser,
      email: cleanEmail,
      passwordHash,
      avatarColor: AVATAR_COLORS[allUsers.length % AVATAR_COLORS.length],
      emailVerified: false,
      createdAt: now,
      lastLoginAt: now,
    };

    users[id] = user;
    this.saveUsers(users);

    const session = this.getSession();
    const quickAccounts = [id, ...session.quickAccounts.filter((qid) => qid !== id)].slice(0, 5);
    this.saveSession({
      activeUserId: id,
      isGuest: false,
      rememberMe: Boolean(rememberMe),
      quickAccounts,
    });

    let migrated = false;
    if (migrateGuest) {
      migrated = DenzPlaySaveManager.migrateDemoOrGuestToUser(id);
    }

    const otp = await this.requestEmailVerification(id, true);
    return { ok: true, user, migrated, otp };
  },

  async login({ identifier, password, rememberMe = true }) {
    const idf = String(identifier || '').trim().toLowerCase();
    const rawPass = String(password || '');
    if (!idf || !rawPass) {
      return { ok: false, error: 'Masukkan email/username dan password.' };
    }

    const users = this.getUsers();
    const user = Object.values(users).find(
      (u) => u.email.toLowerCase() === idf || u.username.toLowerCase() === idf,
    );
    if (!user) {
      return { ok: false, error: 'Akun tidak ditemukan. Periksa email/username atau daftar baru.' };
    }

    const candidateHash = await hashPassword(rawPass, user.id);
    if (candidateHash !== user.passwordHash) {
      return { ok: false, error: 'Password salah. Coba lagi.' };
    }

    user.lastLoginAt = Date.now();
    users[user.id] = user;
    this.saveUsers(users);

    const session = this.getSession();
    const quickAccounts = [user.id, ...session.quickAccounts.filter((qid) => qid !== user.id)].slice(0, 5);
    this.saveSession({
      activeUserId: user.id,
      isGuest: false,
      rememberMe: Boolean(rememberMe),
      quickAccounts,
    });

    // Automatically carry over temporary Demo progress if the account has no save yet
    const migratedDemo = DenzPlaySaveManager.migrateDemoToUser(user.id);
    return { ok: true, user, migratedDemo };
  },

  quickLogin(userId) {
    const users = this.getUsers();
    const user = users[userId];
    if (!user) return { ok: false, error: 'Akun tersimpan tidak ditemukan.' };
    user.lastLoginAt = Date.now();
    users[userId] = user;
    this.saveUsers(users);

    const session = this.getSession();
    const quickAccounts = [userId, ...session.quickAccounts.filter((qid) => qid !== userId)].slice(0, 5);
    this.saveSession({
      activeUserId: userId,
      isGuest: false,
      rememberMe: true,
      quickAccounts,
    });
    return { ok: true, user };
  },

  continueAsGuest() {
    const session = this.getSession();
    this.saveSession({
      activeUserId: null,
      isGuest: true,
      rememberMe: session.rememberMe,
      quickAccounts: session.quickAccounts,
    });
    return { ok: true };
  },

  logout() {
    const session = this.getSession();
    this.saveSession({
      activeUserId: null,
      isGuest: true,
      rememberMe: true,
      quickAccounts: session.quickAccounts,
    });
    return { ok: true };
  },

  async requestEmailVerification(userId, bypassCooldown = false) {
    const users = this.getUsers();
    const user = users[userId];
    if (!user) return { ok: false, error: 'Akun tidak ditemukan.' };
    if (user.emailVerified) return { ok: true, alreadyVerified: true };

    const otpStore = readJson(STORAGE_KEYS.OTP, {});
    const existing = otpStore[userId];
    const now = Date.now();
    if (!bypassCooldown && existing && existing.cooldownUntil && now < existing.cooldownUntil) {
      const waitSec = Math.ceil((existing.cooldownUntil - now) / 1000);
      return { ok: false, error: `Tunggu ${waitSec} detik sebelum mengirim ulang kode.`, cooldownUntil: existing.cooldownUntil };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const record = {
      code,
      email: user.email,
      expiresAt: now + OTP_TTL_MS,
      cooldownUntil: now + OTP_RESEND_COOLDOWN_MS,
    };
    otpStore[userId] = record;
    writeJson(STORAGE_KEYS.OTP, otpStore);

    const delivery = await sendVerificationEmail(user.email, code);
    return { ok: true, code, email: user.email, expiresAt: record.expiresAt, cooldownUntil: record.cooldownUntil, delivery };
  },

  verifyEmailCode(userId, rawCode) {
    const code = String(rawCode || '').replace(/\D/g, '');
    if (code.length !== 6) {
      return { ok: false, error: 'Masukkan 6 digit kode verifikasi.' };
    }

    const otpStore = readJson(STORAGE_KEYS.OTP, {});
    const record = otpStore[userId];
    if (!record) {
      return { ok: false, error: 'Kode verifikasi belum dibuat. Klik Resend Code.' };
    }
    if (Date.now() > record.expiresAt) {
      return { ok: false, error: 'Kode verifikasi sudah kedaluwarsa. Klik Resend Code.' };
    }
    if (record.code !== code) {
      return { ok: false, error: 'Kode verifikasi tidak cocok. Coba periksa kembali.' };
    }

    const users = this.getUsers();
    const user = users[userId];
    if (!user) return { ok: false, error: 'Akun tidak ditemukan.' };

    user.emailVerified = true;
    user.verifiedAt = Date.now();
    users[userId] = user;
    this.saveUsers(users);

    delete otpStore[userId];
    writeJson(STORAGE_KEYS.OTP, otpStore);

    return { ok: true, user };
  },
};

// ======================================================
// 2. PER-ACCOUNT SAVE MANAGER & SYNC
// ======================================================
export const DenzPlaySaveManager = {
  getAllSaves() {
    return readJson(STORAGE_KEYS.SAVES, {});
  },

  getSlotId(explicitSlotId) {
    return explicitSlotId || DenzPlayAuth.getActiveSlotId();
  },

  getGameEntry(gameId, explicitSlotId) {
    const slotId = this.getSlotId(explicitSlotId);
    const saves = this.getAllSaves();
    return saves[slotId]?.[gameId] || null;
  },

  hasGuestSave(gameId = 'club-mania') {
    const saves = this.getAllSaves();
    return Boolean(saves.guest?.[gameId]);
  },

  saveGameEntry(gameId, { state, summary, version = '1.7.0' }, explicitSlotId) {
    const slotId = this.getSlotId(explicitSlotId);
    const saves = this.getAllSaves();
    if (!saves[slotId] || typeof saves[slotId] !== 'object') {
      saves[slotId] = {};
    }
    const now = Date.now();
    const numericSchema = typeof state?.schemaVersion === 'number'
      ? state.schemaVersion
      : (typeof state?.version === 'number' ? state.version : 2);
    const entry = {
      ...(state || {}),
      version: numericSchema,
      schemaVersion: numericSchema,
      gameVersion: version,
      _summary: {
        ...(summary || {}),
        updatedAt: now,
        gameVersion: version,
      },
      updatedAt: now,
    };
    saves[slotId][gameId] = entry;
    const ok = writeJson(STORAGE_KEYS.SAVES, saves);
    if (ok) {
      this.broadcastProgress(gameId, entry._summary);
    }
    return ok ? entry : null;
  },

  clearGameEntry(gameId, explicitSlotId) {
    const slotId = this.getSlotId(explicitSlotId);
    const saves = this.getAllSaves();
    if (saves[slotId]?.[gameId]) {
      delete saves[slotId][gameId];
      writeJson(STORAGE_KEYS.SAVES, saves);
    }
  },

  saveDemoTemp(gameId, { state, summary, version = '1.3.0' }) {
    const now = Date.now();
    const entry = {
      gameId,
      ...(state || {}),
      _summary: {
        ...(summary || {}),
        updatedAt: now,
        gameVersion: version,
      },
      updatedAt: now,
      version,
    };
    return writeJson(STORAGE_KEYS.DEMO_TEMP, entry) ? entry : null;
  },

  getDemoTemp(gameId = 'club-mania') {
    const entry = readJson(STORAGE_KEYS.DEMO_TEMP, null);
    if (!entry || (entry.gameId && entry.gameId !== gameId)) return null;
    return entry;
  },

  clearDemoTemp() {
    if (!hasStorage()) return;
    try { localStorage.removeItem(STORAGE_KEYS.DEMO_TEMP); } catch { /* ignore */ }
  },

  migrateDemoToUser(userId, gameId = 'club-mania') {
    if (!userId || userId === 'guest') return false;
    const demoEntry = this.getDemoTemp(gameId);
    if (!demoEntry) return false;
    const saves = this.getAllSaves();
    if (!saves[userId]) saves[userId] = {};
    if (!saves[userId][gameId]) {
      saves[userId][gameId] = { ...demoEntry, migratedFromDemoAt: Date.now() };
      writeJson(STORAGE_KEYS.SAVES, saves);
    }
    this.clearDemoTemp();
    return true;
  },

  migrateDemoOrGuestToUser(userId, gameId = 'club-mania') {
    const demoMigrated = this.migrateDemoToUser(userId, gameId);
    const guestMigrated = this.migrateGuestToUser(userId, gameId);
    return demoMigrated || guestMigrated;
  },

  migrateGuestToUser(userId, gameId = 'club-mania') {
    if (!userId || userId === 'guest') return false;
    const saves = this.getAllSaves();
    const guestEntry = saves.guest?.[gameId];
    if (!guestEntry) return false;
    if (!saves[userId]) saves[userId] = {};
    if (saves[userId][gameId]) return false; // Do not clobber existing user progress
    saves[userId][gameId] = { ...guestEntry, migratedFromGuestAt: Date.now() };
    writeJson(STORAGE_KEYS.SAVES, saves);
    return true;
  },

  getSummary(gameId = 'club-mania', explicitSlotId) {
    const entry = this.getGameEntry(gameId, explicitSlotId);
    if (!entry) return null;
    if (entry._summary) return entry._summary;
    const tierCap = entry.clubTier === 3 ? 24 : entry.clubTier === 2 ? 14 : 8;
    return {
      clubName: entry.clubName || 'PERON SENJA',
      rating: typeof entry.rating === 'number' ? entry.rating : 1.0,
      cash: typeof entry.cash === 'number' ? entry.cash : 0,
      level: typeof entry.level === 'number' ? entry.level : 1,
      xp: typeof entry.xp === 'number' ? entry.xp : 0,
      xpMax: typeof entry.xpMax === 'number' ? entry.xpMax : ((entry.level || 1) * 120),
      guests: typeof entry.guests === 'number' ? entry.guests : 0,
      maxGuests: typeof entry.maxGuests === 'number' ? entry.maxGuests : tierCap,
      clubTier: entry.clubTier || 1,
      day: typeof entry.dayNumber === 'number' ? entry.dayNumber : 1,
      clock: entry.clock || '21:00',
      goalsCompleted: Array.isArray(entry.claimedMissions) ? entry.claimedMissions.length : 0,
      goalsTotal: 8,
      updatedAt: entry.updatedAt || entry.timestamp || Date.now(),
      gameVersion: entry.gameVersion || (typeof entry.version === 'string' ? entry.version : '1.2.0'),
    };
  },

  broadcastProgress(gameId, summary) {
    try {
      if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: 'DENZPLAY_PROGRESS_SYNC', gameId, summary },
          '*',
        );
      }
    } catch {
      // Ignore cross-origin postMessage errors
    }
  },

  requestExitToPortal(gameId, summary, fallbackUrl = '/games') {
    if (typeof window === 'undefined') return;
    if (summary) {
      this.broadcastProgress(gameId, summary);
    }
    try {
      if (window.self !== window.top && window.parent) {
        window.parent.postMessage(
          { type: 'DENZPLAY_EXIT_GAME', gameId, summary },
          '*',
        );
        return;
      }
    } catch {
      // Fall through to direct navigation
    }
    window.location.href = fallbackUrl;
  },
};

// ======================================================
// 3. NEWS READ STATE
// ======================================================
export const DenzPlayNewsState = {
  getState() {
    const s = readJson(STORAGE_KEYS.NEWS, { readIds: [], lastCheckedAt: 0 });
    return {
      readIds: Array.isArray(s.readIds) ? s.readIds : [],
      lastCheckedAt: Number(s.lastCheckedAt) || 0,
    };
  },

  isRead(newsId) {
    return this.getState().readIds.includes(newsId);
  },

  markRead(newsId) {
    const s = this.getState();
    if (!s.readIds.includes(newsId)) {
      s.readIds.push(newsId);
    }
    s.lastCheckedAt = Date.now();
    writeJson(STORAGE_KEYS.NEWS, s);
    return s;
  },
};

// ======================================================
// 4. LIGHTWEIGHT MICRO-CONFETTI (GPU-friendly, reduced-motion safe)
// ======================================================
export function launchMicroConfetti(options = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  let canvas = options.canvas || document.getElementById('confetti-canvas');
  let ephemeral = false;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
    document.body.appendChild(canvas);
    ephemeral = true;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (ephemeral) canvas.remove();
    return;
  }

  const w = (canvas.width = window.innerWidth);
  const h = (canvas.height = window.innerHeight);
  const count = Math.min(40, Math.max(18, options.count || 28));
  const originX = options.x ?? w / 2;
  const originY = options.y ?? h * 0.28;
  const colors = ['#FF2E93', '#00F0FF', '#FFA62B', '#39FF14', '#F8F9FA'];

  const pieces = Array.from({ length: count }, () => ({
    x: originX + (Math.random() - 0.5) * 90,
    y: originY,
    vx: (Math.random() - 0.5) * 11,
    vy: -5 - Math.random() * 7,
    size: 4 + Math.random() * 5,
    rot: Math.random() * Math.PI,
    vrot: (Math.random() - 0.5) * 0.28,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));

  function step() {
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.rot += p.vrot;
      p.life -= 0.018;
      if (p.life <= 0) continue;
      alive = true;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (alive) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, w, h);
      if (ephemeral) canvas.remove();
    }
  }
  requestAnimationFrame(step);
}

export function formatRelativeTime(ts) {
  if (!ts) return 'Belum tersimpan';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return 'Baru saja';
  if (diffSec < 60) return `${diffSec}d lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}j lalu`;
  return `${Math.floor(diffHr / 24)}h lalu`;
}
