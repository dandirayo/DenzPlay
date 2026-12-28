// Club Mania v1.7.0 — Celebrity Lifestyle: 8 Original Artists, Fame 0-100, 5-Stage Relations & 3 Special Events

export const ARTIST_ROSTER = [
  {
    id: 'naya_lazu',
    name: 'Naya Lazu',
    role: 'Penyanyi Indie',
    favGenre: 'house',
    accent: '#28E9F5',
    wants: 'Suasana santai dan tempat duduk nyaman',
    signatureInteraction: 'Mengobrol hangat dengan owner',
    queueToleranceSec: 45,
    allowsPhoto: true,
    preferredEvent: 'lounge_sessions',
    appearance: { skinTone: '#e4b191', hairStyle: 'wavy', hairColor: '#3b2316', outfitTop: '#218c6e', outfitAccent: '#64e8aa', accessory: 'acc_earrings' },
  },
  {
    id: 'raka_orbit',
    name: 'Raka Orbit',
    role: 'DJ Elektronik',
    favGenre: 'techno',
    accent: '#F34CB5',
    wants: 'Transisi musik sesuai selera',
    signatureInteraction: 'Bertukar gestur dengan DJ di booth',
    queueToleranceSec: 40,
    allowsPhoto: true,
    preferredEvent: 'guest_dj_night',
    appearance: { skinTone: '#cfa07c', hairStyle: 'undercut', hairColor: '#28e9f5', outfitTop: '#211d38', outfitAccent: '#f34cb5', accessory: 'acc_headphones' },
  },
  {
    id: 'mira_sora',
    name: 'Mira Sora',
    role: 'Penari',
    favGenre: 'house',
    accent: '#64E8AA',
    wants: 'Ruang dansa yang lega',
    signatureInteraction: 'Mengajak kelompok pengunjung menari',
    queueToleranceSec: 42,
    allowsPhoto: true,
    preferredEvent: 'guest_dj_night',
    appearance: { skinTone: '#f3cbb3', hairStyle: 'ponytail', hairColor: '#f34cb5', outfitTop: '#9c6bff', outfitAccent: '#28e9f5', accessory: 'acc_choker' },
  },
  {
    id: 'juno_karsa',
    name: 'Juno Karsa',
    role: 'Fotografer',
    favGenre: 'progressive',
    accent: '#FFC666',
    wants: 'Area dengan cahaya lembut',
    signatureInteraction: 'Mengambil foto sudut interior klub',
    queueToleranceSec: 48,
    allowsPhoto: false, // Prefers taking photos, declines personal selfie requests
    preferredEvent: 'lounge_sessions',
    appearance: { skinTone: '#b67d59', hairStyle: 'curly', hairColor: '#191420', outfitTop: '#4a5568', outfitAccent: '#ffc666', accessory: 'acc_shades' },
  },
  {
    id: 'vela_arum',
    name: 'Vela Arum',
    role: 'Kreator Kuliner',
    favGenre: 'hiphop',
    accent: '#FF8A5B',
    wants: 'Hidangan tepat waktu dan meja rapi',
    signatureInteraction: 'Mengulas pelayanan meja secara langsung',
    queueToleranceSec: 36,
    allowsPhoto: true,
    preferredEvent: 'spotlight_dinner',
    appearance: { skinTone: '#f3cbb3', hairStyle: 'bun', hairColor: '#a63429', outfitTop: '#e86f51', outfitAccent: '#ffc666', accessory: 'acc_beret' },
  },
  {
    id: 'bima_senja',
    name: 'Bima Senja',
    role: 'Produser Musik',
    favGenre: 'electronic',
    accent: '#9C6BFF',
    wants: 'Kualitas booth DJ dan antrean tertib',
    signatureInteraction: 'Mengamati set DJ dengan penuh perhatian',
    queueToleranceSec: 38,
    allowsPhoto: false, // Values privacy
    preferredEvent: 'guest_dj_night',
    appearance: { skinTone: '#945f3e', hairStyle: 'slick_back', hairColor: '#191420', outfitTop: '#181829', outfitAccent: '#28e9f5', accessory: 'acc_shades' },
  },
  {
    id: 'keira_nala',
    name: 'Keira Nala',
    role: 'Desainer Interior',
    favGenre: 'progressive',
    accent: '#F34CB5',
    wants: 'Dekorasi konsisten dan pencahayaan hangat',
    signatureInteraction: 'Memuji sudut dekorasi favorit klub',
    queueToleranceSec: 44,
    allowsPhoto: true,
    preferredEvent: 'lounge_sessions',
    appearance: { skinTone: '#fce1d2', hairStyle: 'bob', hairColor: '#e7d4a8', outfitTop: '#d63384', outfitAccent: '#ffe0f0', accessory: 'acc_scarf' },
  },
  {
    id: 'arga_rona',
    name: 'Arga Rona',
    role: 'Pembawa Acara',
    favGenre: 'hiphop',
    accent: '#FFC666',
    wants: 'Interaksi penonton yang hidup',
    signatureInteraction: 'Memimpin tepuk tangan dan sorakan kerumunan',
    queueToleranceSec: 45,
    allowsPhoto: true,
    preferredEvent: 'lounge_sessions',
    appearance: { skinTone: '#cfa07c', hairStyle: 'pompadour', hairColor: '#6f4528', outfitTop: '#d4a24c', outfitAccent: '#fff2cc', accessory: 'acc_chain' },
  },
];

export const ARTIST_MAP = new Map(ARTIST_ROSTER.map((a) => [a.id, a]));

export const LEGACY_ARTIST_ALIASES = Object.freeze({
  'DJ Nova': 'raka_orbit',
  'Luna V': 'naya_lazu',
  'Lil Kairo': 'arga_rona',
  'Zara X': 'mira_sora',
  'Raka Beats': 'raka_orbit',
  'Chloe Lux': 'keira_nala',
  'Axel Prime': 'bima_senja',
});

export const FAME_TIERS = [
  { min: 0, max: 19, label: 'Dikenal di Lingkungan Sekitar' },
  { min: 20, max: 39, label: 'Mulai Dibicarakan' },
  { min: 40, max: 59, label: 'Populer di Kota' },
  { min: 60, max: 79, label: 'Tujuan Utama' },
  { min: 80, max: 100, label: 'Klub Ikonik' },
];

export const ARTIST_REL_STAGES = [
  { id: 'belum_kenal', label: 'Belum Kenal', minScore: 0 },
  { id: 'kenal', label: 'Kenal', minScore: 15 },
  { id: 'akrab', label: 'Akrab', minScore: 40 },
  { id: 'langganan', label: 'Langganan', minScore: 70 },
  { id: 'mitra', label: 'Mitra', minScore: 95 },
];

export const CELEBRITY_EVENTS = Object.freeze({
  lounge_sessions: {
    id: 'lounge_sessions',
    name: 'Lounge Sessions',
    fee: 60,
    bonus: 25,
    durationSec: 240,
    requires: [], // Mini Lounge ready without mandatory extra purchases
    goalDesc: 'Sambut artis dan selesaikan 2 layanan tepat waktu.',
    riskDesc: 'Jika antrean panjang atau layanan terlambat, bonus dan Fame berkurang.',
  },
  guest_dj_night: {
    id: 'guest_dj_night',
    name: 'Guest DJ Night',
    fee: 100,
    bonus: 40,
    durationSec: 300,
    requires: ['dj_booth', 'dance_floor'],
    goalDesc: 'Cocokkan genre musik artis dan buat pengunjung ikut menari.',
    riskDesc: 'Genre tidak cocok mengurangi kesan artis dan bonus acara.',
  },
  spotlight_dinner: {
    id: 'spotlight_dinner',
    name: 'Spotlight Dinner',
    fee: 120,
    bonus: 55,
    durationSec: 300,
    requires: ['kitchen', 'dining'],
    goalDesc: 'Antar pesanan hidangan artis tanpa mengabaikan layanan reguler.',
    riskDesc: 'Pesanan terlambat atau stok habis menurunkan ulasan kuliner.',
  },
});

export const VISIT_STATUSES = Object.freeze({
  OFFERED: 'ditawarkan',
  APPROVED: 'disetujui',
  SCHEDULED: 'dijadwalkan',
  ARRIVED: 'tiba',
  ACTIVE: 'beraktivitas',
  REVIEWING: 'memberi_kesan',
  LEAVING: 'pulang',
  COMPLETED: 'selesai',
  DECLINED: 'ditolak',
  CANCELLED: 'dibatalkan',
});

export function getFameTier(fame = 0) {
  const f = Math.max(0, Math.min(100, Math.round(fame)));
  return FAME_TIERS.find((t) => f >= t.min && f <= t.max) || FAME_TIERS[0];
}

export function getArtistRelStage(score = 0) {
  let stage = ARTIST_REL_STAGES[0];
  for (const s of ARTIST_REL_STAGES) {
    if (score >= s.minScore) stage = s;
  }
  return stage;
}

export class CelebrityManager {
  constructor(app) {
    this.app = app;
    this.fame = 5; // 0..100
    this.fameLog = []; // { nightNumber, delta, reasons }
    this.relations = {}; // artistId -> { score, visits, lastVisitNight, knownPrefs: [], stage }
    this.activeVisit = null; // { visitId, artistId, eventId, status, feePaid, feeTxId, isOrganic, nightNumber, simTime, seed, goalProgress, completed }
    this.memories = []; // compact records, max 30, NO base64 screenshots
    this.reviewFeed = []; // local fictional reviews from real events, max 30
    this.visitSeq = 1;
    this.interactionCooldowns = {}; // artistId -> simTime
  }

  getArtistRelation(artistId) {
    const id = LEGACY_ARTIST_ALIASES[artistId] || artistId;
    if (!this.relations[id]) {
      this.relations[id] = { score: 0, visits: 0, lastVisitNight: 0, knownPrefs: [], stage: 'belum_kenal' };
    }
    const r = this.relations[id];
    r.stage = getArtistRelStage(r.score).id;
    return r;
  }

  // Normalized Fame calculation clamped to [-3, +6] per night with exact reason sum
  evaluateNightFameDelta({
    guestsServed = 0,
    guestsWalkedOut = 0,
    messesRemaining = 0,
    avgHappiness = 75,
    eventCompleted = false,
    nightNumber = 1,
  }) {
    const totalGuests = guestsServed + guestsWalkedOut;
    if (totalGuests === 0 && !eventCompleted) {
      return { delta: 0, reasons: [{ label: 'Malam tenang tanpa pengunjung (tidak ada penalti)', delta: 0 }] };
    }

    const rawReasons = [];
    const serveRatio = totalGuests > 0 ? guestsServed / totalGuests : 1;
    if (guestsServed >= 2 && serveRatio >= 0.75) {
      rawReasons.push({ label: 'Pesanan terselesaikan tepat waktu', delta: 2 });
    } else if (guestsWalkedOut >= 3 && serveRatio < 0.5) {
      rawReasons.push({ label: 'Banyak tamu menunggu terlalu lama', delta: -2 });
    }

    if (messesRemaining === 0 && guestsServed >= 2) {
      rawReasons.push({ label: 'Kebersihan klub terjaga rapi', delta: 1 });
    } else if (messesRemaining >= 2) {
      rawReasons.push({ label: 'Lantai kotor belum dibersihkan', delta: -1 });
    }

    if (avgHappiness >= 78 && guestsServed >= 2) {
      rawReasons.push({ label: 'Kepuasan tamu reguler tinggi', delta: 1 });
    }

    if (eventCompleted) {
      rawReasons.push({ label: 'Acara artis sukses digelar', delta: 2 });
    }

    let rawSum = rawReasons.reduce((s, r) => s + r.delta, 0);
    const clamped = Math.max(-3, Math.min(6, rawSum));
    const reasons = [...rawReasons];
    if (clamped !== rawSum) {
      reasons.push({ label: 'Penyesuaian batas perubahan harian', delta: clamped - rawSum });
    }

    this.fame = Math.max(0, Math.min(100, this.fame + clamped));
    const entry = { nightNumber, delta: clamped, reasons, fameAfter: this.fame };
    this.fameLog.push(entry);
    if (this.fameLog.length > 30) this.fameLog.shift();
    return entry;
  }

  checkEventRequirements(eventId, placedItems = []) {
    const ev = CELEBRITY_EVENTS[eventId];
    if (!ev) return { ok: false, missing: ['Acara tidak dikenal'] };
    const missing = [];
    for (const req of ev.requires) {
      if (req === 'dj_booth' && !placedItems.some((i) => i.id === 'dj_booth_basic' || i.isUniqueDjBooth)) {
        missing.push('Main DJ Booth');
      }
      if (req === 'dance_floor' && !placedItems.some((i) => i.id === 'dance_tile' || i.id === 'dance_tile_pro')) {
        missing.push('Dance Tile');
      }
      if (req === 'kitchen' && !placedItems.some((i) => i.isKitchen)) {
        missing.push('Kitchen Bar');
      }
      if (req === 'dining' && !placedItems.some((i) => i.isDining)) {
        missing.push('Meja Makan (Dining)');
      }
    }
    return { ok: missing.length === 0, missing };
  }

  // Schedule an artist event (enforces 1 main event slot per night including v1.6 promos!)
  scheduleArtistEvent({
    artistId,
    eventId,
    economy,
    placedItems = [],
    nightNumber = 1,
    slotId = 'local',
    simTime = 0,
    feeOverride = null,
    isOrganic = false,
  }) {
    const artist = ARTIST_MAP.get(artistId);
    const ev = CELEBRITY_EVENTS[eventId];
    if (!artist || !ev) return { ok: false, error: 'Artis atau acara tidak valid.' };

    // Conflict check: 1 main event slot per night (including v1.6 promo)
    if (this.activeVisit && ![VISIT_STATUSES.COMPLETED, VISIT_STATUSES.CANCELLED, VISIT_STATUSES.DECLINED].includes(this.activeVisit.status)) {
      return { ok: false, conflict: true, error: 'Sudah ada agenda acara utama malam ini.' };
    }
    if (!isOrganic && economy && economy.activePromoId && economy.activePromoId !== 'none') {
      return { ok: false, conflict: true, error: `Slot acara malam ini sudah dipakai promo (${economy.activePromoId}).` };
    }

    const reqCheck = this.checkEventRequirements(eventId, placedItems);
    if (!reqCheck.ok) {
      return { ok: false, missing: reqCheck.missing, error: `Fasilitas kurang: ${reqCheck.missing.join(', ')}.` };
    }

    const fee = isOrganic ? 0 : (feeOverride !== null ? Math.round(feeOverride) : ev.fee);
    const visitId = `vis_${nightNumber}_${this.visitSeq++}`;
    let feeTxId = null;

    if (fee > 0 && economy) {
      const tx = economy.recordTransaction({
        category: 'dj_fee',
        amount: -fee,
        source: `artist_event_${eventId}`,
        orderRef: visitId,
        actionKey: `${slotId}:n${nightNumber}:${visitId}:fee`,
      });
      if (!tx.ok) return { ok: false, error: tx.error || 'Kas tidak cukup untuk fee artis.' };
      feeTxId = tx.tx.txId;
    }

    this.activeVisit = {
      visitId,
      artistId: artist.id,
      artistName: artist.name,
      eventId: ev.id,
      eventName: ev.name,
      status: VISIT_STATUSES.SCHEDULED,
      feePaid: fee,
      feeTxId,
      isOrganic,
      nightNumber,
      simTime,
      seed: nightNumber * 31 + this.visitSeq,
      goalProgress: 0,
      completed: false,
      bonusPaid: false,
    };

    return { ok: true, visit: this.activeVisit };
  }

  // Cancel before arrival -> full refund ONCE through EconomyEngine
  cancelScheduledEvent(economy, slotId = 'local') {
    const v = this.activeVisit;
    if (!v || v.status !== VISIT_STATUSES.SCHEDULED) {
      return { ok: false, error: 'Tidak ada acara terjadwal yang bisa dibatalkan.' };
    }
    if (v.feePaid > 0 && economy) {
      const ref = economy.recordTransaction({
        category: 'bonus', // Non-operating reversal or direct cash restoration
        amount: v.feePaid,
        source: `cancel_refund_${v.eventId}`,
        orderRef: v.visitId,
        actionKey: `${slotId}:n${v.nightNumber}:${v.visitId}:cancel_refund`,
      });
      if (!ref.ok) return ref;
    }
    v.status = VISIT_STATUSES.CANCELLED;
    return { ok: true, refunded: v.feePaid, visit: v };
  }

  // Artist interaction with cooldown & privacy respect (never deducts cash on failed action)
  interactWithArtist(artistId, action, { simTime = 0 } = {}) {
    const artist = ARTIST_MAP.get(artistId);
    if (!artist) return { ok: false, error: 'Artis tidak ditemukan.' };
    const last = this.interactionCooldowns[artistId] ?? -999;
    if (simTime - last < 15) {
      return { ok: false, error: `Tunggu ${Math.ceil(15 - (simTime - last))}s sebelum berinteraksi lagi.` };
    }

    if (action === 'request_photo' && !artist.allowsPhoto) {
      this.interactionCooldowns[artistId] = simTime;
      return { ok: false, declined: true, message: `${artist.name} menolak foto dengan sopan karena menjaga privasi.` };
    }

    this.interactionCooldowns[artistId] = simTime;
    const rel = this.getArtistRelation(artistId);
    // Modest gain (prevents button-spamming to max relationship)
    const gain = action === 'give_space' ? 4 : action === 'greet' ? 3 : 5;
    rel.score = Math.min(100, rel.score + gain);
    rel.stage = getArtistRelStage(rel.score).id;
    if (!rel.knownPrefs.includes(artist.wants)) rel.knownPrefs.push(artist.wants);

    return { ok: true, gain, stage: rel.stage, message: `${artist.name} senang dengan interaksi ini (+${gain} Relasi).` };
  }

  // Complete visit, award bonus ONCE via EconomyEngine, update relation & record memory + local review
  completeActiveVisit({ economy, slotId = 'local', success = true, bonusOverride = null, summaryQuote = null }) {
    const v = this.activeVisit;
    if (!v || v.status === VISIT_STATUSES.COMPLETED || v.status === VISIT_STATUSES.CANCELLED) {
      return { ok: false, error: 'Tidak ada kunjungan aktif.' };
    }
    const artist = ARTIST_MAP.get(v.artistId);
    const ev = CELEBRITY_EVENTS[v.eventId];
    const bonus = success ? (bonusOverride !== null ? Math.round(bonusOverride) : (ev ? ev.bonus : 25)) : 0;

    if (bonus > 0 && economy && !v.bonusPaid) {
      const bRes = economy.recordTransaction({
        category: 'bonus',
        amount: bonus,
        source: `artist_event_bonus_${v.eventId}`,
        orderRef: v.visitId,
        actionKey: `${slotId}:n${v.nightNumber}:${v.visitId}:bonus`,
      });
      if (bRes.ok) v.bonusPaid = true;
    }

    v.status = VISIT_STATUSES.COMPLETED;
    v.completed = Boolean(success);

    // Advance relationship based on distinct visit quality
    const rel = this.getArtistRelation(v.artistId);
    rel.visits += 1;
    rel.lastVisitNight = v.nightNumber;
    rel.score = Math.min(100, rel.score + (success ? 18 : 6));
    rel.stage = getArtistRelStage(rel.score).id;
    if (artist && !rel.knownPrefs.includes(artist.wants)) rel.knownPrefs.push(artist.wants);

    const quote = summaryQuote || (success
      ? `${ev?.name || 'Malam ini'} terasa hangat dan tertata rapi — pasti kembali lagi!`
      : `Suasananya menarik, semoga antrean lebih lancar di kunjungan berikutnya.`);

    // Record compact memory (deduped by visitId, zero base64 bloat)
    if (!this.memories.some((m) => m.visitId === v.visitId)) {
      this.memories.unshift({
        visitId: v.visitId,
        artistId: v.artistId,
        artistName: artist?.name || v.artistName,
        eventName: ev?.name || v.eventName,
        nightNumber: v.nightNumber,
        success: Boolean(success),
        quote,
      });
      if (this.memories.length > 30) this.memories.pop();
    }

    // Add local fictional review feed item (deduped by id)
    const revId = `rev_${v.visitId}`;
    if (!this.reviewFeed.some((r) => r.id === revId)) {
      this.reviewFeed.unshift({
        id: revId,
        author: artist?.name || v.artistName,
        role: artist?.role || 'Artis',
        nightNumber: v.nightNumber,
        stars: success ? 5 : 3,
        text: quote,
      });
      if (this.reviewFeed.length > 30) this.reviewFeed.pop();
    }

    return { ok: true, visit: v, bonus, rel };
  }

  getTotalArtistVisits() {
    return Object.values(this.relations).reduce((sum, r) => sum + (r.visits || 0), 0);
  }

  serialize() {
    return {
      fame: this.fame,
      fameLog: this.fameLog.slice(-30),
      relations: JSON.parse(JSON.stringify(this.relations)),
      activeVisit: this.activeVisit ? { ...this.activeVisit } : null,
      memories: this.memories.slice(0, 30),
      reviewFeed: this.reviewFeed.slice(0, 30),
      visitSeq: this.visitSeq,
    };
  }

  hydrate(data) {
    if (!data || typeof data !== 'object') return;
    if (typeof data.fame === 'number' && Number.isFinite(data.fame)) {
      this.fame = Math.max(0, Math.min(100, Math.round(data.fame)));
    }
    if (Array.isArray(data.fameLog)) this.fameLog = data.fameLog.slice(-30);
    if (data.relations && typeof data.relations === 'object') {
      this.relations = JSON.parse(JSON.stringify(data.relations));
    }
    this.activeVisit = data.activeVisit && typeof data.activeVisit === 'object' ? { ...data.activeVisit } : null;
    if (Array.isArray(data.memories)) this.memories = data.memories.slice(0, 30);
    if (Array.isArray(data.reviewFeed)) this.reviewFeed = data.reviewFeed.slice(0, 30);
    if (typeof data.visitSeq === 'number') this.visitSeq = data.visitSeq;
  }
}
