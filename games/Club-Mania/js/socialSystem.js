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

export const RELATIONSHIP_STAGES = Object.freeze({
  STRANGER: 'STRANGER',
  ACQUAINTANCE: 'ACQUAINTANCE',
  FRIEND: 'FRIEND',
  CLOSE_FRIEND: 'CLOSE_FRIEND',
  REGULAR_GROUP: 'REGULAR_GROUP',
  RIVAL: 'RIVAL',
});

export function getRelationshipStage(affinity = 0) {
  if (affinity <= -20) return RELATIONSHIP_STAGES.RIVAL;
  if (affinity >= 80) return RELATIONSHIP_STAGES.REGULAR_GROUP;
  if (affinity >= 55) return RELATIONSHIP_STAGES.CLOSE_FRIEND;
  if (affinity >= 30) return RELATIONSHIP_STAGES.FRIEND;
  if (affinity >= 10) return RELATIONSHIP_STAGES.ACQUAINTANCE;
  return RELATIONSHIP_STAGES.STRANGER;
}

export const SOCIAL_DIALOGUE = {
  music: ['Love this track!', 'That DJ is amazing!', 'Feel that bass!', 'Best set tonight!'],
  dance: ["Let's dance!", 'Show me that move!', 'This floor is fire!', 'Hands up!'],
  drink: ['Want to grab a drink?', 'Cheers to tonight!', 'This cocktail hits!', 'Next round on me!'],
  photo: ["Let's take a picture!", 'Selfie time!', 'Love the neon lights!', 'Tagging this club!'],
  vibe: ['This place is packed!', 'See you next weekend!', 'Best lounge in town!', 'So cozy here!'],
  greet: ['Hey, good to see you!', 'Made it out tonight!', 'Ready for the drop?'],
};

const MAX_RELATIONSHIPS = 160;

export class SocialGraph {
  constructor(initialData = null) {
    this.edges = new Map(); // "idA|idB" -> { affinity, interactions, stage, updatedAt }
    this.guestProfiles = new Map(); // guestId -> { visits, favDj, favDrink, favTable, satisfaction, spent, complaints, ownerChats, friends }
    if (initialData) this.hydrate(initialData);
  }

  _key(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  getRelation(idA, idB) {
    if (!idA || !idB || idA === idB) return { affinity: 0, interactions: 0, stage: RELATIONSHIP_STAGES.STRANGER };
    return this.edges.get(this._key(idA, idB)) || { affinity: 0, interactions: 0, stage: RELATIONSHIP_STAGES.STRANGER };
  }

  recordInteraction(idA, idB, delta = 8) {
    if (!idA || !idB || idA === idB) return null;
    const key = this._key(idA, idB);
    const cur = this.edges.get(key) || { affinity: 0, interactions: 0, stage: RELATIONSHIP_STAGES.STRANGER, updatedAt: Date.now() };
    cur.affinity = Math.max(-50, Math.min(100, cur.affinity + delta));
    cur.interactions += 1;
    cur.stage = getRelationshipStage(cur.affinity);
    cur.updatedAt = Date.now();
    this.edges.set(key, cur);

    // Prevent unbounded growth
    if (this.edges.size > MAX_RELATIONSHIPS) {
      const oldestKey = this.edges.keys().next().value;
      if (oldestKey) this.edges.delete(oldestKey);
    }
    return cur;
  }

  recordGuestVisit(guestId, info = {}) {
    if (!guestId) return null;
    const cur = this.guestProfiles.get(guestId) || {
      visits: 0,
      favDj: null,
      favDrink: 'Neon Mojito',
      favTable: null,
      satisfaction: 75,
      spent: 0,
      complaints: 0,
      ownerChats: 0,
      friends: [],
    };
    cur.visits += info.isNewVisit ? 1 : 0;
    if (info.favDj) cur.favDj = info.favDj;
    if (info.favDrink) cur.favDrink = info.favDrink;
    if (info.favTable) cur.favTable = info.favTable;
    if (typeof info.satisfaction === 'number') cur.satisfaction = Math.round(info.satisfaction);
    if (typeof info.spentDelta === 'number') cur.spent += info.spentDelta;
    if (info.complaint) cur.complaints += 1;
    if (info.ownerChat) cur.ownerChats += 1;
    if (info.friendName && !cur.friends.includes(info.friendName) && cur.friends.length < 6) {
      cur.friends.push(info.friendName);
    }
    this.guestProfiles.set(guestId, cur);
    return cur;
  }

  serialize() {
    const edges = {};
    for (const [k, v] of this.edges.entries()) edges[k] = v;
    const guestProfiles = {};
    for (const [k, v] of this.guestProfiles.entries()) guestProfiles[k] = v;
    return { edges, guestProfiles };
  }

  hydrate(data) {
    this.edges.clear();
    this.guestProfiles.clear();
    if (!data || typeof data !== 'object') return;
    if (data.edges && typeof data.edges === 'object') {
      for (const [k, v] of Object.entries(data.edges).slice(0, MAX_RELATIONSHIPS)) {
        if (v && typeof v === 'object') this.edges.set(k, v);
      }
    }
    if (data.guestProfiles && typeof data.guestProfiles === 'object') {
      for (const [k, v] of Object.entries(data.guestProfiles).slice(0, 80)) {
        if (v && typeof v === 'object') this.guestProfiles.set(k, v);
      }
    }
  }
}

export class ConversationGroupManager {
  constructor(socialGraph) {
    this.socialGraph = socialGraph;
    this.groups = []; // { id, members: [uid], centerGx, centerGy, speakerIdx, turnTimer, duration }
    this.nextGroupId = 1;
  }

  reset() {
    this.groups = [];
  }

  isInGroup(uid) {
    return this.groups.some((g) => g.members.includes(uid));
  }

  tryFormGroup(patrons) {
    if (this.groups.length >= 3) return null;
    const eligible = patrons.filter(
      (p) =>
        !p.isMoving &&
        !this.isInGroup(p.uid) &&
        (p.state === 'DANCING' || p.state === 'RESTING' || p.state === 'IDLE') &&
        (p.socialCooldown || 0) <= 0
    );
    if (eligible.length < 2) return null;

    // Shuffle start offset so different guests form groups naturally, while checking all candidates
    const start = Math.floor(Math.random() * eligible.length);
    let anchor = null;
    let nearby = [];
    for (let i = 0; i < eligible.length; i++) {
      const cand = eligible[(start + i) % eligible.length];
      const mates = eligible
        .filter((p) => p.uid !== cand.uid && Math.hypot(p.gx - cand.gx, p.gy - cand.gy) <= 2.8)
        .slice(0, 3);
      if (mates.length > 0) {
        anchor = cand;
        nearby = mates;
        break;
      }
    }
    if (!anchor || !nearby.length) return null;

    const members = [anchor, ...nearby];
    const centerGx = members.reduce((s, m) => s + m.gx, 0) / members.length;
    const centerGy = members.reduce((s, m) => s + m.gy, 0) / members.length;

    const group = {
      id: `grp_${this.nextGroupId++}`,
      members: members.map((m) => m.uid),
      centerGx,
      centerGy,
      speakerIdx: 0,
      turnTimer: 0.4,
      duration: 6 + Math.random() * 5,
    };

    members.forEach((m, idx) => {
      m.state = 'TALKING';
      m.isSpeaking = idx === 0;
      m.socialGroupId = group.id;
      const dx = centerGx - m.gx;
      const dy = centerGy - m.gy;
      m.facingDir8 = dx - dy >= 0 ? 'SE' : 'SW';
    });

    this.groups.push(group);
    return group;
  }

  update(dt, patrons, sayFn) {
    const byUid = new Map(patrons.map((p) => [p.uid, p]));
    for (let i = this.groups.length - 1; i >= 0; i--) {
      const g = this.groups[i];
      g.duration -= dt;
      g.turnTimer -= dt;

      const activeMembers = g.members.map((uid) => byUid.get(uid)).filter((m) => m && m.state === 'TALKING');
      if (activeMembers.length < 2 || g.duration <= 0) {
        // End group cleanly & award relationship affinity
        for (let a = 0; a < activeMembers.length; a++) {
          const m = activeMembers[a];
          m.isSpeaking = false;
          m.socialGroupId = null;
          m.socialCooldown = 14 + Math.random() * 10;
          m.socialNeed = Math.min(100, (m.socialNeed ?? 60) + 28);
          m.happiness = Math.min(100, (m.happiness ?? 70) + 6);
          m.state = 'DANCING';
          for (let b = a + 1; b < activeMembers.length; b++) {
            const other = activeMembers[b];
            this.socialGraph?.recordInteraction(m.regularId || m.name, other.regularId || other.name, 10);
          }
        }
        this.groups.splice(i, 1);
        continue;
      }

      if (g.turnTimer <= 0) {
        g.speakerIdx = (g.speakerIdx + 1) % activeMembers.length;
        g.turnTimer = 2.4 + Math.random() * 1.4;
        activeMembers.forEach((m, idx) => {
          m.isSpeaking = idx === g.speakerIdx;
        });
        const speaker = activeMembers[g.speakerIdx];
        if (speaker && typeof sayFn === 'function') {
          const topics = Object.keys(SOCIAL_DIALOGUE);
          const pool = SOCIAL_DIALOGUE[topics[Math.floor(Math.random() * topics.length)]];
          const line = pool[Math.floor(Math.random() * pool.length)];
          sayFn(speaker, line, '#28e9f5', 2.6);
        }
      }
    }
  }

  // Enforce max 3 non-overlapping regular speech bubbles simultaneously
  getAllowedSpeechUids(patrons, maxBubbles = 3) {
    const speaking = patrons
      .filter((p) => p.speechText && (p.speechTimer || 0) > 0)
      .sort((a, b) => (b.speechTimer || 0) - (a.speechTimer || 0));

    const allowed = new Set();
    const chosen = [];
    for (const p of speaking) {
      if (allowed.size >= maxBubbles) break;
      const overlaps = chosen.some((c) => Math.hypot(c.gx - p.gx, c.gy - p.gy) < 1.6);
      if (!overlaps) {
        allowed.add(p.uid);
        chosen.push(p);
      }
    }
    return allowed;
  }
}

// Normalized 0..1 utility scoring (Phase 7 + v1.5.0 extended with cooldown & hysteresis)
export function scoreActivities(patron, candidates) {
  const pers = PERSONALITY_MAP.get(patron.personality) || PERSONALITIES[0];
  let best = null;

  for (const c of candidates) {
    if (!c.feasible) continue;
    if (c.cooldown && c.cooldown > 0) continue;
    const need = Math.max(0, Math.min(1, c.need ?? 0.5));
    let pref = 0.5;
    if (c.kind === 'dance' || c.kind === 'watch_battle') pref = pers.danceBias;
    else if (c.kind === 'seat' || c.kind === 'rest' || c.kind === 'vip') pref = pers.loungeBias;
    else if (c.kind === 'dining') pref = pers.foodBias;
    else if (c.kind === 'take_photo') pref = pers.photoBias;
    else if (c.kind === 'talk' || c.kind === 'meet_friends') pref = (pers.danceBias + pers.loungeBias) * 0.5;
    else if (c.kind === 'bar') pref = 0.65;

    const priceFit = Math.max(0, Math.min(1, c.priceFit ?? 0.8));
    const comfort = Math.max(0, Math.min(1, c.comfort ?? 0.7));
    const routeCost = Math.max(0, Math.min(1, (c.distance || 0) / 18));
    const queuePen = Math.max(0, Math.min(1, (c.queueLen || 0) / 6));
    const hysteresis = patron.lastActivityKind === c.kind ? 0.08 : 0;

    const score =
      0.35 * need +
      0.25 * pref +
      0.20 * priceFit +
      0.20 * comfort -
      0.20 * routeCost -
      0.25 * queuePen +
      hysteresis;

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
    // No negative incidents during the first 3 active minutes (180s) of Night 1
    const isNight1Grace =
      (this.app?.state?.dayNumber || 1) === 1 &&
      (this.app?.state?.dayTime || 0) < 180;
    if (isNight1Grace) return;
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
