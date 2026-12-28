import { CONFIG } from './config.js';
import { CATALOG_MAP, getDjBoothTier } from './catalog.js';
import { APP_VERSION } from './version.js';
import { DenzPlaySaveManager } from '../../../shared/denzplay-bridge.js';

export const STORAGE_KEY = 'nightclub_city_web_v1';
const STAGING_KEY = `${STORAGE_KEY}__staging`;
const BACKUP_KEY = `${STORAGE_KEY}__backup`;
export const SUPPORTED_SAVE_VERSION = 2;
const MAX_JSON_BYTES = 512 * 1024;

const VALID_GENRES = new Set(Object.keys(CONFIG.GENRES));

export class SaveManager {
  constructor(app) {
    this.app = app;
    this.autoSaveTimer = 0;
    this.importLock = false;
    this.readOnlyFutureVersion = false;
    this.preservedExtraFields = null;
  }

  hasSave() {
    return this.loadRaw() !== null;
  }

  loadRaw() {
    try {
      if (typeof window !== 'undefined') {
        const entry = DenzPlaySaveManager.getGameEntry('club-mania');
        if (entry && typeof entry.cash === 'number') {
          return JSON.stringify(entry);
        }
      }
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  buildDenzPlaySummary(serialized) {
    const s = this.app?.state || {};
    const venueName =
      typeof document !== 'undefined'
        ? (document.querySelector('.club-title')?.textContent?.trim() || 'PERON SENJA')
        : 'PERON SENJA';
    const dayClock =
      typeof document !== 'undefined'
        ? (document.getElementById('stat-day')?.textContent?.split('•')[1]?.trim() || '21:00')
        : '21:00';
    const xpMax =
      typeof this.app?.progression?.getXpForNextLevel === 'function'
        ? this.app.progression.getXpForNextLevel(serialized.level || 1)
        : (serialized.level || 1) * 120;
    const patronsCount = Array.isArray(this.app?.ai?.patrons)
      ? this.app.ai.patrons.length
      : (Array.isArray(this.app?.crowd?.patrons) ? this.app.crowd.patrons.length : 0);
    const tierCap = (serialized.clubTier === 3 ? 24 : serialized.clubTier === 2 ? 14 : 8);
    const maxPatrons = typeof this.app?.build?.totalCapacity === 'number'
      ? this.app.build.totalCapacity
      : (typeof s.maxPatrons === 'number' ? s.maxPatrons : tierCap);
    const goalsTotal = Array.isArray(this.app?.missions?.list) ? this.app.missions.list.length : 8;

    return {
      clubName: venueName,
      rating: typeof serialized.rating === 'number' ? serialized.rating : 1.0,
      cash: typeof serialized.cash === 'number' ? serialized.cash : 0,
      level: typeof serialized.level === 'number' ? serialized.level : 1,
      xp: typeof serialized.xp === 'number' ? serialized.xp : 0,
      xpMax,
      hype: typeof s.hype === 'number' ? Math.round(s.hype) : (this.app?.build?.totalHype || 0),
      guests: patronsCount,
      maxGuests: maxPatrons,
      clubTier: serialized.clubTier || 1,
      day: serialized.dayNumber || 1,
      clock: dayClock,
      goalsCompleted: Array.isArray(serialized.claimedMissions) ? serialized.claimedMissions.length : 0,
      goalsTotal,
      fame: this.app?.celebrity ? this.app.celebrity.fame : undefined,
      artistVisits: this.app?.celebrity ? this.app.celebrity.getTotalArtistVisits() : undefined,
      updatedAt: Date.now(),
      gameVersion: APP_VERSION.semver,
    };
  }

  _flashSavedBadge() {
    if (typeof document === 'undefined') return;
    const badge = document.getElementById('hud-saved-badge');
    if (!badge) return;
    badge.classList.add('is-visible');
    clearTimeout(this._savedBadgeTimer);
    this._savedBadgeTimer = setTimeout(() => badge.classList.remove('is-visible'), 2000);
  }

  getSaveSummary() {
    const data = this.load();
    if (!data) return null;
    return {
      level: data.level,
      cash: data.cash,
      rating: data.rating,
    };
  }

  parseJson(raw) {
    if (typeof raw !== 'string' || raw.length === 0) {
      throw new Error('Save data is empty.');
    }
    if (raw.length > MAX_JSON_BYTES) {
      throw new Error('Save data exceeds maximum allowed size.');
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Malformed JSON.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Save root must be a JSON object.');
    }
    return parsed;
  }

  migratePayload(parsed) {
    let rawVer = parsed.version === undefined ? 1 : parsed.version;
    // DenzPlaySaveManager.saveGameEntry overwrites entry.version with app semver string (e.g. "1.3.0", "1.6.0")
    if (typeof rawVer === 'string' && /^\d+\.\d+\.\d+$/.test(rawVer)) {
      rawVer = typeof parsed.schemaVersion === 'number' && Number.isInteger(parsed.schemaVersion)
        ? parsed.schemaVersion
        : SUPPORTED_SAVE_VERSION;
    }
    const version = rawVer;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
      throw new Error('Invalid save version.');
    }
    if (version > SUPPORTED_SAVE_VERSION) {
      return { futureVersion: true, version, data: parsed };
    }

    // Pure migration v1 -> v2 + relaxed 600s night basis (one-time) without mutating input
    const migrated = { ...parsed, version: SUPPORTED_SAVE_VERSION, schemaVersion: SUPPORTED_SAVE_VERSION };
    if (Array.isArray(parsed.placedItems)) {
      migrated.placedItems = parsed.placedItems.map((entry) => {
        if (!entry || typeof entry !== 'object') return entry;
        const hasRot = typeof entry.rotation === 'number';
        const rot = hasRot ? entry.rotation : (entry.rotated ? 1 : 0);
        return { ...entry, rotation: rot, rotated: rot % 2 === 1 };
      });
    }
    if (typeof migrated.dayTime === 'number' && !migrated.dayDurationBasis) {
      const frac = Math.max(0, Math.min(1, migrated.dayTime / 180));
      migrated.dayTime = Math.round(frac * (CONFIG.DAY_DURATION_SEC || 600));
      migrated.dayDurationBasis = CONFIG.DAY_DURATION_SEC || 600;
    }
    return { futureVersion: false, version: SUPPORTED_SAVE_VERSION, data: migrated };
  }

  validatePayload(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, error: 'Payload must be an object.' };
    }
    if (typeof data.version === 'number' && data.version > SUPPORTED_SAVE_VERSION) {
      return { ok: false, futureVersion: true, error: `Save version ${data.version} is newer than supported (${SUPPORTED_SAVE_VERSION}).` };
    }
    if (typeof data.cash !== 'number' || !Number.isFinite(data.cash) || data.cash < 0) {
      return { ok: false, error: 'Invalid cash value.' };
    }
    if (data.level !== undefined && (typeof data.level !== 'number' || !Number.isInteger(data.level) || data.level < 1)) {
      return { ok: false, error: 'Invalid level value.' };
    }
    if (data.xp !== undefined && (typeof data.xp !== 'number' || !Number.isFinite(data.xp) || data.xp < 0)) {
      return { ok: false, error: 'Invalid xp value.' };
    }
    if (data.rating !== undefined && (typeof data.rating !== 'number' || !Number.isFinite(data.rating) || data.rating < 1 || data.rating > 5)) {
      return { ok: false, error: 'Invalid rating value (must be finite number 1..5).' };
    }
    if (data.totalEarned !== undefined && (typeof data.totalEarned !== 'number' || !Number.isFinite(data.totalEarned) || data.totalEarned < 0)) {
      return { ok: false, error: 'Invalid totalEarned value.' };
    }
    if (data.currentGenre !== undefined && !VALID_GENRES.has(data.currentGenre)) {
      return { ok: false, error: `Unknown genre: ${data.currentGenre}` };
    }
    if (!Array.isArray(data.placedItems)) {
      return { ok: false, error: 'placedItems must be an array.' };
    }

    const seenUids = new Set();
    for (let idx = 0; idx < data.placedItems.length; idx++) {
      const item = data.placedItems[idx];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return { ok: false, error: `placedItems[${idx}] is not a valid object.` };
      }
      if (typeof item.id !== 'string' || !CATALOG_MAP.has(item.id)) {
        return { ok: false, error: `Unknown furniture item id: ${String(item.id)}` };
      }
      if (item.uid !== undefined) {
        if (typeof item.uid !== 'string' || item.uid.length === 0 || seenUids.has(item.uid)) {
          return { ok: false, error: `Invalid or duplicate item uid at index ${idx}.` };
        }
        seenUids.add(item.uid);
      }
      if (typeof item.gx !== 'number' || !Number.isInteger(item.gx) || typeof item.gy !== 'number' || !Number.isInteger(item.gy)) {
        return { ok: false, error: `Invalid grid coordinates at placedItems[${idx}].` };
      }
      const rot = typeof item.rotation === 'number' ? item.rotation : (item.rotated ? 1 : 0);
      if (!Number.isInteger(rot) || rot < 0 || rot > 3) {
        return { ok: false, error: `Invalid rotation at placedItems[${idx}].` };
      }
      const def = CATALOG_MAP.get(item.id);
      let baseW = def.w;
      let baseH = def.h;
      if (item.id === 'dj_booth_basic' && item.upgradeLevel !== undefined) {
        if (typeof item.upgradeLevel !== 'number' || !Number.isInteger(item.upgradeLevel) || item.upgradeLevel < 1 || item.upgradeLevel > 10) {
          return { ok: false, error: `Invalid DJ booth upgradeLevel at placedItems[${idx}].` };
        }
        const tier = getDjBoothTier(item.upgradeLevel);
        baseW = tier.w;
        baseH = tier.h;
      }
      const effW = rot % 2 === 1 ? baseH : baseW;
      const effH = rot % 2 === 1 ? baseW : baseH;
      if (item.gx < 0 || item.gy < 0 || item.gx + effW > CONFIG.GRID_SIZE || item.gy + effH > CONFIG.GRID_SIZE) {
        return { ok: false, error: `placedItems[${idx}] (${item.id}) out of grid bounds.` };
      }
    }

    if (data.staffCounts !== undefined) {
      if (!data.staffCounts || typeof data.staffCounts !== 'object' || Array.isArray(data.staffCounts)) {
        return { ok: false, error: 'staffCounts must be an object.' };
      }
      for (const [k, v] of Object.entries(data.staffCounts)) {
        if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 10) {
          return { ok: false, error: `Invalid staff count for ${k}.` };
        }
      }
    }

    if (data.claimedMissions !== undefined && !Array.isArray(data.claimedMissions)) {
      return { ok: false, error: 'claimedMissions must be an array.' };
    }

    return { ok: true };
  }

  serialize() {
    const s = this.app.state;
    const base = this.preservedExtraFields ? { ...this.preservedExtraFields } : {};
    return {
      ...base,
      version: SUPPORTED_SAVE_VERSION,
      schemaVersion: SUPPORTED_SAVE_VERSION,
      cash: s.cash,
      totalEarned: s.totalEarned,
      level: s.level,
      xp: s.xp,
      rating: s.rating,
      currentGenre: s.currentGenre,
      placedItems: s.placedItems.map((i) => ({
        uid: i.uid,
        id: i.id,
        gx: i.gx,
        gy: i.gy,
        rotation: typeof i.rotation === 'number' ? i.rotation : 0,
        rotated: (typeof i.rotation === 'number' ? i.rotation : 0) % 2 === 1,
        ...(i.id === 'dj_booth_basic' ? { upgradeLevel: i.upgradeLevel || 1 } : {}),
      })),
      avatar: {
        skin: s.avatar.skin,
        hairStyle: s.avatar.hairStyle,
        hairColor: s.avatar.hairColor,
        outfit: s.avatar.outfit,
        accessory: s.avatar.accessory,
        unlockedWardrobe: [...s.avatar.unlockedWardrobe],
      },
      staffCounts: {
        bartender: s.staffCounts.bartender || 0,
        waiter: s.staffCounts.waiter || 0,
        bouncer: s.staffCounts.bouncer || 0,
        promoter: s.staffCounts.promoter || 0,
        cleaner: s.staffCounts.cleaner || 0,
      },
      missionProgress: { ...s.missionProgress },
      claimedMissions: [...s.claimedMissions],
      stats: { ...s.stats },
      famousBoard: Array.isArray(s.famousBoard) ? s.famousBoard.slice(0, 20) : [],
      reviews: Array.isArray(s.reviews) ? s.reviews.slice(0, 25) : [],
      regularMemories: s.regularMemories ? { ...s.regularMemories } : {},
      artistRelations: s.artistRelations ? { ...s.artistRelations } : {},
      socialGraph: this.app.crowd?.socialGraph ? this.app.crowd.socialGraph.serialize() : null,
      visualSettings: s.visualSettings ? { ...s.visualSettings } : null,
      economy: this.app.economy ? this.app.economy.serialize() : null,
      celebrity: this.app.celebrity ? this.app.celebrity.serialize() : null,
      dj: s.dj ? { ...s.dj, skills: { ...s.dj.skills }, hiredDjIds: [...s.dj.hiredDjIds] } : null,
      dance: s.dance ? { ...s.dance, unlockedMoves: [...s.dance.unlockedMoves], choreography: [...s.dance.choreography] } : null,
      dayNumber: s.dayNumber || 1,
      dayTime: typeof s.dayTime === 'number' ? s.dayTime : 0,
      dayDurationBasis: CONFIG.DAY_DURATION_SEC || 600,
      simSpeed: typeof s.simSpeed === 'number' ? s.simSpeed : 1.0,
      clubOpen: s.clubOpen !== false,
      night1GoalClaimed: Boolean(s.night1GoalClaimed),
      clubTier: s.clubTier || 1,
      dailyLedger: s.dailyLedger ? { ...s.dailyLedger } : null,
      venues: s.venues ? { activeVenueId: s.venues.activeVenueId, unlockedVenueIds: [...s.venues.unlockedVenueIds] } : null,
      nightMode: s.nightMode ? { ...s.nightMode } : null,
      muted: Boolean(this.app.audio.muted),
      timestamp: Date.now(),
    };
  }

  _atomicWrite(jsonString) {
    // Write to staging first, verify read-back, then commit to main key
    localStorage.setItem(STAGING_KEY, jsonString);
    const verify = localStorage.getItem(STAGING_KEY);
    if (verify !== jsonString) {
      throw new Error('Staging verification failed.');
    }
    localStorage.setItem(STORAGE_KEY, jsonString);
    try { localStorage.removeItem(STAGING_KEY); } catch { /* ignore */ }
  }

  save(silent = true) {
    if (this.importLock || this.readOnlyFutureVersion) {
      return false;
    }
    try {
      const data = this.serialize();
      const check = this.validatePayload(data);
      if (!check.ok) {
        if (!silent) this.app.showToast(`Save aborted: ${check.error}`, 'toast-error');
        return false;
      }
      const payload = JSON.stringify(data);
      this._atomicWrite(payload);
      if (typeof window !== 'undefined') {
        const summary = this.buildDenzPlaySummary(data);
        DenzPlaySaveManager.saveGameEntry('club-mania', {
          state: data,
          summary,
          version: APP_VERSION.semver,
        });
        this._flashSavedBadge();
      }
      const infoEl = typeof document !== 'undefined' ? document.getElementById('save-meta-info') : null;
      if (infoEl) {
        infoEl.textContent = `Last saved at ${new Date().toLocaleTimeString()} (auto-save every 15s).`;
      }
      if (!silent) {
        this.app.showToast('Club saved successfully.', 'toast-green', 2000);
      }
      return true;
    } catch {
      if (!silent) {
        this.app.showToast('Save failed — storage full or unavailable. Use Export Save.', 'toast-error', 3600);
      }
      return false;
    }
  }

  load() {
    const raw = this.loadRaw();
    if (!raw) return null;
    try {
      const parsed = this.parseJson(raw);
      const mig = this.migratePayload(parsed);
      if (mig.futureVersion) {
        this.readOnlyFutureVersion = true;
        return null;
      }
      const check = this.validatePayload(mig.data);
      if (!check.ok) {
        return null;
      }
      // Backup raw before first migration commit
      if ((parsed.version || 1) < SUPPORTED_SAVE_VERSION) {
        try {
          if (!localStorage.getItem(BACKUP_KEY)) {
            localStorage.setItem(BACKUP_KEY, raw);
          }
        } catch { /* ignore backup error */ }
      }
      // Preserve unknown top-level keys without leaking into runtime state
      const knownKeys = new Set([
        'version', 'cash', 'totalEarned', 'level', 'xp', 'rating', 'currentGenre',
        'placedItems', 'avatar', 'staffCounts', 'missionProgress', 'claimedMissions',
        'stats', 'famousBoard', 'reviews', 'regularMemories', 'artistRelations', 'dj', 'dance',
        'dayNumber', 'dayTime', 'clubTier', 'dailyLedger', 'venues', 'nightMode', 'muted', 'timestamp',
      ]);
      const extra = {};
      for (const [k, v] of Object.entries(mig.data)) {
        if (!knownKeys.has(k)) extra[k] = v;
      }
      this.preservedExtraFields = Object.keys(extra).length ? extra : null;
      return mig.data;
    } catch {
      return null;
    }
  }

  exportJson() {
    return JSON.stringify(this.serialize(), null, 2);
  }

  importJson(text) {
    // 1. Parse, migrate, and validate BEFORE touching localStorage
    const parsed = this.parseJson(text);
    const mig = this.migratePayload(parsed);
    if (mig.futureVersion) {
      throw new Error(`Unsupported future save version ${mig.version}.`);
    }
    const check = this.validatePayload(mig.data);
    if (!check.ok) {
      throw new Error(check.error || 'Invalid save format.');
    }

    // 2. Lock autosave during import/reload window and backup existing raw save
    this.importLock = true;
    const prevRaw = this.loadRaw();
    if (prevRaw) {
      try { localStorage.setItem(BACKUP_KEY, prevRaw); } catch { /* ignore */ }
    }

    try {
      const normalized = JSON.stringify(mig.data);
      this._atomicWrite(normalized);
      return mig.data;
    } catch (err) {
      this.importLock = false;
      throw err;
    }
  }

  clear() {
    this.readOnlyFutureVersion = false;
    this.preservedExtraFields = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    if (typeof window !== 'undefined') {
      try { DenzPlaySaveManager.clearGameEntry('club-mania'); } catch { /* ignore */ }
    }
  }

  update(dt) {
    if (this.importLock || this.readOnlyFutureVersion) return;
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 15) {
      this.autoSaveTimer = 0;
      this.save(true);
    }
  }
}
