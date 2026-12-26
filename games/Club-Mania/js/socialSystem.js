// Phase 7: NPC Personalities, 3 Regulars with Memory, Utility Scoring, Artist Relations, Order Pipeline & Incidents

export const PERSONALITIES = [
  { id: 'party_animal', label: 'Party Animal', danceBias: 0.95, loungeBias: 0.25, foodBias: 0.35, photoBias: 0.3 },
  { id: 'introvert', label: 'Introvert', danceBias: 0.35, loungeBias: 0.9, foodBias: 0.55, photoBias: 0.15 },
  { id: 'influencer', label: 'Influencer', danceBias: 0.65, loungeBias: 0.55, foodBias: 0.5, photoBias: 0.95 },
  { id: 'food_lover', label: 'Food Lover', danceBias: 0.35, loungeBias: 0.5, foodBias: 0.95, photoBias: 0.55 },
  { id: 'big_spender', label: 'Big Spender', danceBias: 0.5, loungeBias: 0.8, foodBias: 0.8, photoBias: 0.45 },
  { id: 'music_critic', label: 'Music Critic', danceBias: 0.8, loungeBias: 0.45, foodBias: 0.3, photoBias: 0.35 },
  { id: 'social_butterfly', label: 'Social Butterfly', danceBias: 0.75, loungeBias: 0.7, foodBias: 0.6, photoBias: 0.6 },
  { id: 'loyal_customer', label: 'Loyal Customer', danceBias: 0.7, loungeBias: 0.65, foodBias: 0.6, photoBias: 0.4 },
  { id: 'dance_master', label: 'Dance Master', danceBias: 0.98, loungeBias: 0.2, foodBias: 0.25, photoBias: 0.4 },
  { id: 'photographer', label: 'Photographer', danceBias: 0.5, loungeBias: 0.4, foodBias: 0.45, photoBias: 0.98 },
];

export const PERSONALITY_MAP = new Map(PERSONALITIES.map((p) => [p.id, p]));

export const REGULAR_GUESTS = {
  nara: {
    id: 'nara',
    name: 'Nara',
    favGenre: 'house',
    personality: 'social_butterfly',
    tier: 'regular',
    bringsFriend: true,
    avatar: { skin: '#e8b99c', hair: '#ff2eb8', hairStyle: 'bob', outfit: '#00f0ff' },
  },
  bayu: {
    id: 'bayu',
    name: 'Bayu',
    favGenre: 'hiphop',
    personality: 'introvert',
    tier: 'regular',
    bringsFriend: false,
    avatar: { skin: '#d19874', hair: '#1b141a', hairStyle: 'spiky', outfit: '#7c3aed' },
  },
  sela: {
    id: 'sela',
    name: 'Sela',
    favGenre: 'electronic',
    personality: 'food_lover',
    tier: 'rich',
    bringsFriend: false,
    avatar: { skin: '#f6d5c1', hair: '#c89b3c', hairStyle: 'ponytail', outfit: '#ec4899' },
  },
};

export const ARTIST_RELATION_LEVELS = [
  { minVisits: 0, label: 'Stranger' },
  { minVisits: 1, label: 'Acquaintance' },
  { minVisits: 2, label: 'Friend' },
  { minVisits: 4, label: 'Close Friend' },
  { minVisits: 6, label: 'Ambassador' },
  { minVisits: 9, label: 'Partner' },
];

export function getArtistRelationLabel(visits = 0) {
  let label = 'Stranger';
  for (const lvl of ARTIST_RELATION_LEVELS) {
    if (visits >= lvl.minVisits) label = lvl.label;
  }
  return label;
}

export function advanceArtistRelation(state, artistName) {
  if (!state.artistRelations || typeof state.artistRelations !== 'object') {
    state.artistRelations = {};
  }
  const cur = state.artistRelations[artistName] || { visits: 0, level: 'Stranger' };
  cur.visits += 1;
  cur.level = getArtistRelationLabel(cur.visits);
  state.artistRelations[artistName] = cur;
  return cur;
}

export function recordRegularMemory(state, regularId, { venueId = 'main', cause, value, genreMatch = true }) {
  if (!state.regularMemories || typeof state.regularMemories !== 'object') {
    state.regularMemories = {};
  }
  const prev = state.regularMemories[regularId] || { visitCount: 0 };
  const visitCount = (prev.visitCount || 0) + 1;

  let quote = '';
  if (regularId === 'sela') {
    if (cause === 'food_wait' && value > 20) {
      quote = `Yesterday I waited ${Math.round(value)}s for my meal. Hoping the kitchen is faster tonight!`;
    } else if (cause === 'mess') {
      quote = `Saw ${Math.max(1, Math.round(value))} floor mess last visit—glad to see a Cleaner on duty!`;
    } else {
      quote = `Meal served in ${Math.max(3, Math.round(value || 8))}s! Best late-night dining in town.`;
    }
  } else if (regularId === 'bayu') {
    quote = cause === 'no_seat'
      ? `No open sofa after work last time (${Math.round(value || 15)}s wait). Looking for a cozy seat!`
      : `Best plush sofa after a long shift. Came back for visit #${visitCount}!`;
  } else {
    quote = genreMatch
      ? `House set hit just right last visit! Brought a friend along for visit #${visitCount}.`
      : `Hoping the DJ plays House tonight—brought my crew anyway!`;
  }

  const mem = { venueId, cause, value: Math.round((value || 0) * 10) / 10, visitCount, lastQuote: quote, timestamp: Date.now() };
  state.regularMemories[regularId] = mem;
  return mem;
}

// Normalized 0..1 utility scoring (Phase 7: 35% need, 25% pref, 20% priceFit, 20% comfort - 20% route - 25% queue)
export function scoreActivities(patron, candidates) {
  const pers = PERSONALITY_MAP.get(patron.personality) || PERSONALITIES[0];
  let best = null;

  for (const c of candidates) {
    if (!c.feasible) continue;
    const need = Math.max(0, Math.min(1, c.need ?? 0.5));
    let pref = 0.5;
    if (c.kind === 'dance') pref = pers.danceBias;
    else if (c.kind === 'seat') pref = pers.loungeBias;
    else if (c.kind === 'dining') pref = pers.foodBias;
    else if (c.kind === 'bar') pref = 0.65;

    const priceFit = Math.max(0, Math.min(1, c.priceFit ?? 0.8));
    const comfort = Math.max(0, Math.min(1, c.comfort ?? 0.7));
    const routeCost = Math.max(0, Math.min(1, (c.distance || 0) / 18));
    const queuePen = Math.max(0, Math.min(1, (c.queueLen || 0) / 6));

    const score =
      0.35 * need +
      0.25 * pref +
      0.20 * priceFit +
      0.20 * comfort -
      0.20 * routeCost -
      0.25 * queuePen;

    const reason = `${pers.label}: ${c.kind} (need ${Math.round(need * 100)}%, pref ${Math.round(pref * 100)}%, queue ${c.queueLen || 0})`;
    if (!best || score > best.score) {
      best = { ...c, score, reason };
    }
  }
  return best;
}

// Single-settlement Order Pipeline (Phase 7)
export class OrderPipeline {
  constructor() {
    this.orders = new Map();
    this.seq = 1;
  }

  createOrder({ patronId, stationUid, seatId = null, item, kind = 'drink' }) {
    const orderId = `ord_${this.seq++}`;
    const order = {
      orderId,
      patronId,
      stationUid,
      seatId,
      item,
      kind, // 'drink' | 'food' | 'bottle'
      assignedStaffId: null,
      status: 'queued', // queued -> assigned -> preparing -> carrying -> delivered -> settled | cancelled
      createdAt: Date.now(),
      settledAt: null,
    };
    this.orders.set(orderId, order);
    return order;
  }

  assign(orderId, staffId) {
    const o = this.orders.get(orderId);
    if (!o || o.status !== 'queued') return false;
    o.assignedStaffId = staffId;
    o.status = 'assigned';
    return true;
  }

  setStatus(orderId, status) {
    const o = this.orders.get(orderId);
    if (!o || o.status === 'settled' || o.status === 'cancelled') return false;
    o.status = status;
    return true;
  }

  settle(orderId) {
    const o = this.orders.get(orderId);
    if (!o || o.status === 'settled' || o.status === 'cancelled') return false;
    o.status = 'settled';
    o.settledAt = Date.now();
    return true;
  }

  cancelByStationOrPatron(uid) {
    for (const o of this.orders.values()) {
      if (o.status === 'settled' || o.status === 'cancelled') continue;
      if (o.stationUid === uid || o.patronId === uid) {
        o.status = 'cancelled';
      }
    }
  }
}

// Phase 7: Club Incidents (1 active at a time, clear choices & fallback)
const INCIDENT_DEFS = [
  {
    id: 'birthday_crew',
    title: 'Birthday Crew at the Door!',
    desc: 'A group of 4 celebrating a birthday wants a quick toast.',
    choiceA: { label: 'Free Welcome Round (-$40, +15 Happiness & +4 Guests)', action: 'welcome' },
    choiceB: { label: 'Standard Entry (+$0, Normal Queue)', action: 'standard' },
  },
  {
    id: 'speaker_glitch',
    title: 'Speaker Feedback Glitch',
    desc: 'One subwoofer is crackling! Fix it fast or ride it out.',
    choiceA: { label: 'Quick Tech Fix (-$60, +25 XP & Mood Boost)', action: 'fix' },
    choiceB: { label: 'Lower Volume Briefly (Free, -5 Mood)', action: 'ignore' },
  },
  {
    id: 'genre_request',
    title: 'Crowd Genre Request',
    desc: 'A loud dance crew is requesting a fresh beat switch!',
    choiceA: { label: 'Grant Request (+$75 Tip & +20 DJ Gauge)', action: 'grant' },
    choiceB: { label: 'Keep Current Set (+10 XP)', action: 'keep' },
  },
  {
    id: 'live_streamer',
    title: 'Influencer Going Live!',
    desc: 'A guest wants to livestream your dance floor for 20s.',
    choiceA: { label: 'Spotlight Them (+3 Guests & +15% Hype Boost)', action: 'spotlight' },
    choiceB: { label: 'Keep It Private (+10 Mood for Introverts)', action: 'private' },
  },
];

export class IncidentManager {
  constructor(app) {
    this.app = app;
    this.active = null;
    this.timer = 0;
    this.cooldown = 75;
    this._bindUI();
  }

  _bindUI() {
    if (typeof document === 'undefined') return;
    document.getElementById('btn-incident-a')?.addEventListener('click', () => this.resolve('A'));
    document.getElementById('btn-incident-b')?.addEventListener('click', () => this.resolve('B'));
  }

  reset() {
    this.active = null;
    this.timer = 0;
    this.cooldown = 75;
    if (typeof document !== 'undefined') {
      document.getElementById('modal-incident')?.classList.add('hidden');
    }
  }

  update(dt) {
    if (this.active) {
      this.timer -= dt;
      if (this.timer <= 0) this.resolve('B'); // Safe fallback
      return;
    }
    this.cooldown -= dt;
    if (this.cooldown <= 0 && this.app.crowd.patrons.length >= 3 && !this.app.nightMode?.isActive()) {
      this.triggerRandom();
    }
  }

  triggerRandom() {
    const def = INCIDENT_DEFS[Math.floor(Math.random() * INCIDENT_DEFS.length)];
    this.active = def;
    this.timer = 20;
    if (typeof document !== 'undefined') {
      const tEl = document.getElementById('incident-title');
      const dEl = document.getElementById('incident-desc');
      const aEl = document.getElementById('btn-incident-a');
      const bEl = document.getElementById('btn-incident-b');
      if (tEl) tEl.textContent = def.title;
      if (dEl) dEl.textContent = def.desc;
      if (aEl) aEl.textContent = def.choiceA.label;
      if (bEl) bEl.textContent = def.choiceB.label;
      document.getElementById('modal-incident')?.classList.remove('hidden');
    }
  }

  resolve(which) {
    if (!this.active) return;
    const def = this.active;
    this.active = null;
    this.cooldown = 85 + Math.random() * 35;
    if (typeof document !== 'undefined') {
      document.getElementById('modal-incident')?.classList.add('hidden');
    }

    if (which === 'A') {
      if (def.id === 'birthday_crew' && this.app.state.cash >= 40) {
        this.app.state.cash -= 40;
        this.app.crowd.spawnGroup(4, 'regular');
        this.app.crowd.patrons.forEach((p) => { p.happiness = Math.min(100, p.happiness + 15); });
        this.app.showToast('Birthday crew loved the welcome round! +4 Guests!', 'toast-green');
      } else if (def.id === 'speaker_glitch' && this.app.state.cash >= 60) {
        this.app.state.cash -= 60;
        this.app.progression.addXp(25);
        this.app.showToast('Subwoofer fixed! Crystal-clear bass restored.', 'toast-cyan');
      } else if (def.id === 'genre_request') {
        this.app.addCash(75, true);
        this.app.dj?.addGauge(20, 'request');
        this.app.showToast('Crowd cheered for the request! +$75 & +20 DJ Gauge!', 'toast-gold');
      } else if (def.id === 'live_streamer') {
        this.app.crowd.spawnGroup(3, 'regular');
        this.app.progression.addXp(20);
        this.app.showToast('Livestream brought 3 new guests to the door!', 'toast-magenta');
      }
    } else {
      if (def.id === 'speaker_glitch') {
        this.app.crowd.patrons.forEach((p) => { p.happiness = Math.max(20, p.happiness - 5); });
      } else {
        this.app.progression.addXp(10);
      }
    }
    this.app.updateHud();
  }
}
