import { CONFIG } from './config.js';
import { FOOD_MENU, getStaffDef } from './catalog.js';
import { getOutfitDef, WARDROBE_HAIRSTYLES } from './wardrobe.js';
import { getDiningLayout } from './transforms.js';
import {
  PERSONALITIES,
  REGULAR_GUESTS,
  SocialGraph,
  ConversationGroupManager,
  advanceArtistRelation,
  recordRegularMemory,
} from './socialSystem.js';
import {
  NPC_CATEGORIES,
  generateCharacterAppearance,
  ensureDistinctAppearance,
} from './characters/characterAppearance.js';
import { pickDanceForPersonality } from './danceSystem.js';

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const POOR_OUTFITS = ['#64748b', '#475569', '#78716c', '#52525b', '#6b7280'];
const RICH_OUTFITS = ['#4c1d95', '#701a75', '#1e1b4b', '#312e81', '#581c87'];
const CELEB_OUTFITS = ['#ff2eb8', '#ffd700', '#00f0ff', '#a855f7'];
const CELEB_NAMES = [
  'DJ Nova', 'Luna V', 'Lil Kairo', 'Zara X',
  'Raka Beats', 'Chloe Lux', 'Axel Prime',
];
const HAIR_STYLE_IDS = WARDROBE_HAIRSTYLES.map((h) => h.id);

function formatFollowers(count) {
  if (count >= 1_000_000) {
    const m = count / 1_000_000;
    return `${m >= 10 ? Math.round(m) : m.toFixed(1)}M`;
  }
  return `${Math.round(count / 1000)}K`;
}

export class CrowdManager {
  constructor(app) {
    this.app = app;
    this.patrons = [];
    this.staff = [];
    this.messes = []; // { uid, gx, gy, createdAt }
    this.owner = null;
    this.spawnTimer = 5 + Math.random() * 3; // First arrival 5-8s after opening club
    this.nextId = 1;
    this.spawningEnabled = true;
    this.comboCooldown = 0;
    this.socialGraph = new SocialGraph();
    this.conversations = new ConversationGroupManager(this.socialGraph);
    this._socialTickTimer = 2.5;
  }

  reset() {
    this.patrons = [];
    this.staff = [];
    this.messes = [];
    this.owner = null;
    this.spawnTimer = 5 + Math.random() * 3; // First arrival 5-8s after opening club
    this.spawningEnabled = true;
    this.comboCooldown = 0;
    this.conversations?.reset();
    this._socialTickTimer = 2.5;
  }

  spawnMess(gx, gy) {
    if (this.messes.length >= 8) return;
    this.messes.push({
      uid: `mess_${this.nextId++}`,
      gx: Math.floor(gx) + 0.5,
      gy: Math.floor(gy) + 0.5,
      createdAt: Date.now(),
    });
  }

  cleanMess(messUid, byPlayer = true) {
    const idx = this.messes.findIndex((m) => m.uid === messUid);
    if (idx === -1) return false;
    const m = this.messes[idx];
    this.messes.splice(idx, 1);
    const reward = byPlayer ? 20 : 10;
    this.app.addCash(reward, true);
    this.app.audio.sfxClick();
    this.app.particles.spawnBurst(m.gx, m.gy, '#00f0ff', 12, -8);
    this.app.particles.spawnFloatingText(m.gx, m.gy, `CLEANED! +$${reward}`, '#00f0ff', -34);
    this.app.progression.addXp(15);
    return true;
  }

  getMessAtScreen(sx, sy, gx, gy) {
    const useScreen = typeof sx === 'number' && typeof sy === 'number' && this.app.engine;
    const zoom = useScreen ? this.app.engine.camera.zoom : 1;
    const rad = Math.max(26, 20 * zoom);
    return this.messes.find((m) => {
      if (useScreen) {
        const sp = this.app.engine.gridToScreen(m.gx, m.gy);
        if (Math.hypot(sx - sp.x, sy - sp.y) <= rad) return true;
      }
      return Math.hypot(m.gx - gx, m.gy - gy) < 0.8;
    }) || null;
  }

  say(entity, text, color = '#00f0ff', duration = 3.2) {
    if (!entity) return;
    entity.speechText = text;
    entity.speechColor = color;
    entity.speechTimer = duration;
  }

  sendHomeOverstayer(p) {
    if (p.state !== 'OVERSTAYING') return false;
    this.say(p, 'OKAY, HEADING HOME!', '#a855f7', 2.4);
    this.app.addCash(35, true);
    this.app.audio.sfxClick();
    this.app.particles.spawnBurst(p.gx, p.gy, '#a855f7', 12);
    this.app.particles.spawnFloatingText(p.gx, p.gy, 'SENT HOME! +$35', '#a855f7', -48);
    this.app.progression.addXp(15);
    p.isOverstayer = false;
    this._sendToLeave(p);
    return true;
  }

  setSpawningEnabled(enabled) {
    this.spawningEnabled = Boolean(enabled);
  }

  orderAllToLeave() {
    for (const p of this.patrons) {
      if (p.state !== 'LEAVING' && p.state !== 'ESCORTED') {
        this._sendToLeave(p);
      }
    }
  }

  spawnGroup(count = 1, tier = 'regular') {
    const spawned = [];
    for (let i = 0; i < count; i++) {
      if (this.patrons.length >= this.app.build.totalCapacity + 4) break;
      const p = this._createPatron(tier, false);
      this.patrons.push(p);
      spawned.push(p);
    }
    if (this.patrons.length > this.app.state.stats.peakPatrons) {
      this.app.state.stats.peakPatrons = this.patrons.length;
    }
    this.app.updateHud();
    return spawned;
  }

  releaseFurnitureOccupants(furnitureUid) {
    const table = this.app.state.placedItems.find((i) => i.uid === furnitureUid);
    if (table && Array.isArray(table.servedItems)) {
      table.servedItems = [];
    }

    const affectedPatronUids = new Set();
    for (const p of this.patrons) {
      const matchesDining = p.diningTableUid === furnitureUid || (p.seatKey && p.seatKey.startsWith(`${furnitureUid}:`));
      const matchesTarget = p.targetItemUid === furnitureUid;
      if (!matchesDining && !matchesTarget) continue;

      affectedPatronUids.add(p.uid);
      p.diningTableUid = null;
      p.seatKey = null;
      p.seatPos = null;
      p.facing = null;
      p.orderItem = null;
      p.targetItemUid = null;
      p.path = [];
      p.isMoving = false;

      // Relocate patron safely to nearest connected open tile
      const safe = this.app.pathfinder.findNearestWalkableTile(p.gx, p.gy, true);
      if (safe) {
        p.gx = safe.x;
        p.gy = safe.y;
      }

      // If already paid & eating, do NOT re-order or re-pay; transition cleanly to dancing
      if (p.state === 'SITTING_ORDERING' || p.state === 'SEEKING_TABLE' || p.state === 'EATING' || p.state === 'SEEKING_DRINK' || p.state === 'WAITING_BAR') {
        this._sendToDanceOrSpot(p);
      }
    }

    // Free any staff heading to or carrying orders for affected patrons
    for (const s of this.staff) {
      if (s.targetPatronUid && affectedPatronUids.has(s.targetPatronUid)) {
        s.carrying = null;
        s.targetPatronUid = null;
        s.staffState = 'IDLE';
        s.path = [];
        s.isMoving = false;
      }
    }
  }

  initOwner() {
    const av = this.app.state.avatar;
    const outfitDef = getOutfitDef(av.outfit);
    this.owner = {
      uid: 'owner_avatar',
      isOwner: true,
      isStaff: false,
      gx: 6,
      gy: 6,
      path: [],
      isMoving: false,
      state: 'IDLE',
      waveTimer: 0,
      greetCooldown: 0,
      skin: av.skin,
      hair: av.hairColor,
      hairStyle: av.hairStyle,
      outfit: outfitDef.color,
      outfitAccent: outfitDef.accent,
      accessory: av.accessory,
      seed: 1.5,
      depthOffset: 0.3,
    };
  }

  syncOwnerAppearance() {
    if (!this.owner) {
      this.initOwner();
      return;
    }
    const av = this.app.state.avatar;
    const outfitDef = getOutfitDef(av.outfit);
    this.owner.skin = av.skin;
    this.owner.hair = av.hairColor;
    this.owner.hairStyle = av.hairStyle;
    this.owner.outfit = outfitDef.color;
    this.owner.outfitAccent = outfitDef.accent;
    this.owner.accessory = av.accessory;
  }

  walkOwnerTo(tx, ty) {
    if (!this.owner) return false;
    if (!this.app.pathfinder.isWalkable(tx, ty)) return false;
    const res = this.app.pathfinder.findPathResult(this.owner.gx, this.owner.gy, tx, ty);
    if (res.status === 'FOUND') {
      this.owner.path = res.path;
      this.owner.state = 'WALKING';
      return true;
    }
    if (res.status === 'ARRIVED') {
      this.owner.path = [];
      this.owner.state = 'IDLE';
      return true;
    }
    return false;
  }

  sendOwnerToDjBooth() {
    if (!this.owner) return;
    const dj = this.app.state.placedItems.find(
      (i) => i.id === 'dj_booth_pro' || i.id === 'dj_booth_basic'
    );
    if (!dj) {
      this.owner.state = 'DJING';
      return;
    }
    const tile = this.app.pathfinder.getAdjacentWalkableTile(dj);
    if (tile) {
      this.owner.path = this.app.pathfinder.findPath(this.owner.gx, this.owner.gy, tile.x, tile.y);
      this.owner.state = 'DJING';
    } else {
      this.owner.state = 'DJING';
    }
  }

  syncStaffFromState() {
    this.staff = [];
    const counts = this.app.state.staffCounts;
    for (const [staffType, count] of Object.entries(counts)) {
      const def = getStaffDef(staffType);
      if (!def) continue;
      for (let i = 0; i < count; i++) {
        const spawn = this._defaultStaffTile(staffType, i);
        this.staff.push({
          uid: `staff_${staffType}_${i}`,
          isStaff: true,
          staffType,
          role: staffType,
          roleLabel: def.name || staffType,
          uniformColor: def.color,
          skin: pick(CONFIG.COLORS.skinTones),
          hair: pick(CONFIG.COLORS.hairColors),
          hairStyle: pick(HAIR_STYLE_IDS),
          outfit: def.color,
          gx: spawn.x,
          gy: spawn.y,
          path: [],
          isMoving: false,
          state: 'IDLE',
          staffState: 'IDLE', // 'IDLE' | 'TO_PICKUP' | 'PREPPING' | 'DELIVERING' | 'SPRINTING' | 'INTERVENING' | 'ESCORTING_OUT'
          carrying: null,
          targetPatronUid: null,
          actionTimer: 0,
          speedBoost: 1,
          seed: Math.random() * 100,
          depthOffset: 0.22,
        });
      }
    }
  }

  _defaultStaffTile(staffType, idx) {
    if (staffType === 'promoter') {
      return { x: 1 + (idx % 2), y: Math.min(CONFIG.GRID_SIZE - 1, CONFIG.ENTRANCE_TILE.gy + (idx === 0 ? 1 : -1)) };
    }
    if (staffType === 'waiter') {
      const kitchens = this.app.state.placedItems.filter((i) => i.isKitchen);
      if (kitchens.length) {
        const adj = this.app.pathfinder.getAdjacentWalkableTile(kitchens[idx % kitchens.length]);
        if (adj) return adj;
      }
    }
    if (staffType === 'bartender') {
      const bars = this.app.state.placedItems.filter((i) => i.category === 'bars');
      if (bars.length) {
        const adj = this.app.pathfinder.getAdjacentWalkableTile(bars[idx % bars.length]);
        if (adj) return adj;
      }
    }
    return { x: 5 + idx, y: 5 };
  }

  _rollCelebrityProfile() {
    const rating = this.app.state.rating;
    const hasVipBooth = this.app.state.placedItems.some((i) => i.id === 'vip_booth' || i.id === 'dining_vip_table');
    const r = Math.random();
    // Million-follower Mega Superstars are VERY RARE (~3% of celeb spawns, only at Rating >= 3.5 + VIP)
    let tierLevel = 0; // 0: Rising (25K-180K), 1: Local Star (250K-850K), 2: Ultra Rare Mega (1.2M-15M)
    if (rating >= 3.5 && hasVipBooth && r < 0.03) tierLevel = 2;
    else if (rating >= 2.0 && r < 0.25) tierLevel = 1;

    let followers;
    if (tierLevel === 2) followers = Math.round((1.2 + Math.random() * 13.8) * 1_000_000);
    else if (tierLevel === 1) followers = Math.round((250 + Math.random() * 600) * 1000);
    else followers = Math.round((25 + Math.random() * 155) * 1000);

    return {
      celebName: pick(CELEB_NAMES),
      followers,
      followerLabel: formatFollowers(followers),
      celebTier: tierLevel,
      isMillion: followers >= 1_000_000,
    };
  }

  _createPatron(tier = 'regular', isTroublemaker = false) {
    const genres = Object.keys(CONFIG.GENRES);
    const id = this.nextId++;

    let outfit = pick(CONFIG.COLORS.outfits);
    let outfitAccent = null;
    if (isTroublemaker) outfit = '#dc2626';
    else if (tier === 'poor') outfit = pick(POOR_OUTFITS);
    else if (tier === 'rich') { outfit = pick(RICH_OUTFITS); outfitAccent = '#ffd700'; }
    else if (tier === 'celebrity') { outfit = pick(CELEB_OUTFITS); outfitAccent = '#ffd700'; }

    const celebProfile = tier === 'celebrity' ? this._rollCelebrityProfile() : null;
    // Pick a personality (Phase 7) and occasionally spawn one of the 3 persistent Regulars (Nara, Bayu, Sela)
    let regularDef = null;
    if (!isTroublemaker && tier !== 'celebrity' && Math.random() < 0.18) {
      const regIds = Object.keys(REGULAR_GUESTS).filter((rid) => !this.patrons.some((o) => o.regularId === rid));
      if (regIds.length) regularDef = REGULAR_GUESTS[pick(regIds)];
    }
    const personality = regularDef ? regularDef.personality : pick(PERSONALITIES).id;
    const categoryDef = isTroublemaker
      ? NPC_CATEGORIES.find((c) => c.id === 'troublemaker')
      : tier === 'celebrity'
        ? NPC_CATEGORIES.find((c) => c.id === 'celebrity')
        : pick(NPC_CATEGORIES.filter((c) => c.id !== 'troublemaker' && c.id !== 'celebrity'));

    const appearanceSeed = regularDef ? `reg_${regularDef.id}` : `guest_${id}_${Date.now() % 10000}`;
    const rawApp = generateCharacterAppearance(appearanceSeed, {
      categoryId: categoryDef?.id || 'regular_guest',
      name: regularDef ? regularDef.name : (celebProfile ? celebProfile.celebName : undefined),
      skinTone: regularDef ? regularDef.avatar.skin : undefined,
      hairColor: regularDef ? regularDef.avatar.hair : undefined,
      hairStyle: regularDef ? regularDef.avatar.hairStyle : undefined,
      outfitTop: regularDef ? regularDef.avatar.outfit : undefined,
      outfitAccent: outfitAccent || undefined,
    });
    const appearance = regularDef
      ? rawApp
      : ensureDistinctAppearance(rawApp, this.patrons.map((o) => o.appearance).filter(Boolean));

    const budgetMin = categoryDef ? categoryDef.budgetMin : 80;
    const budgetMax = categoryDef ? categoryDef.budgetMax : 180;
    const guestProfile = this.socialGraph.recordGuestVisit(regularDef ? regularDef.id : appearance.name, {
      isNewVisit: true,
      favDj: this.app.dj?.getActiveDj?.()?.name || null,
    });

    const p = {
      uid: `patron_${id}`,
      name: appearance.name,
      categoryId: appearance.categoryId,
      categoryLabel: categoryDef ? categoryDef.label : 'Regular Guest',
      appearance,
      type: tier === 'celebrity' ? 'vip' : (isTroublemaker ? 'troublemaker' : 'normal'),
      tier: regularDef ? regularDef.tier : tier,
      personality,
      regularId: regularDef ? regularDef.id : null,
      regularName: regularDef ? regularDef.name : null,
      isReturningGuest: Boolean(regularDef || (guestProfile && guestProfile.visits > 1)),
      visitCount: guestProfile ? guestProfile.visits : 1,
      isStaff: false,
      gx: CONFIG.ENTRANCE_TILE.gx,
      gy: CONFIG.ENTRANCE_TILE.gy,
      path: [],
      isMoving: false,
      state: 'ENTERING',
      stateTimer: 0,
      tipTimer: 3.5 + Math.random() * 3,
      happiness: 80,
      hunger: 20 + Math.random() * 30,
      thirst: 25 + Math.random() * 30,
      energy: 75 + Math.random() * 25,
      socialNeed: 45 + Math.random() * 35,
      entertainment: 60 + Math.random() * 30,
      patience: 85 + Math.random() * 15,
      comfort: 75,
      budget: Math.round(budgetMin + Math.random() * (budgetMax - budgetMin)),
      spent: 0,
      mood: 'happy',
      socialCooldown: 4 + Math.random() * 6,
      ownerInteractCooldown: 0,
      danceMove: pickDanceForPersonality(personality),
      favGenre: regularDef ? regularDef.favGenre : pick(genres),
      vipReady: tier === 'celebrity',
      vipServed: false,
      targetItemUid: null,
      diningTableUid: null,
      seatKey: null,
      seatPos: null,
      orderItem: null,
      disputeTargetUid: null,
      assignedBouncerUid: null,
      skin: appearance.skinTone,
      hair: appearance.hairColor,
      hairStyle: appearance.hairStyle,
      outfit: appearance.outfitTop,
      outfitAccent: appearance.outfitAccent,
      accessory: appearance.accessory,
      seed: Math.random() * 100,
      depthOffset: 0.25,
      ...(celebProfile || {}),
    };

    const promoterCount = this.app.state.staffCounts.promoter || 0;
    const baseTicket = 10 + Math.floor(this.app.build.totalHype / 10) + promoterCount * 5;
    const tierFeeMult = tier === 'poor' ? 0.7 : tier === 'rich' ? 2.0 : tier === 'celebrity' ? 2.5 : 1.0;
    const ticket = Math.max(5, Math.round(baseTicket * tierFeeMult));
    this.app.addCash(ticket, true);
    this.app.particles.spawnFloatingText(
      p.gx + 0.5,
      p.gy,
      `+$${ticket}`,
      tier === 'rich' || tier === 'celebrity' ? '#ffd700' : '#39ff14',
      -42
    );

    this._sendToDanceOrSpot(p);
    return p;
  }

  spawnCelebrity() {
    if (this.patrons.length >= this.app.build.totalCapacity + 3) return null;
    const p = this._createPatron('celebrity', false);
    this.patrons.push(p);
    this.app.audio.sfxVipArrive();
    this.app.particles.spawnFloatingText(p.gx + 0.5, p.gy, `★ ${p.followerLabel}`, '#ffd700', -62);
    this.app.showToast(
      `⭐ CELEBRITY ARRIVED! ${p.celebName} (${p.followerLabel} Followers) entered your club!`,
      'toast-gold',
      3800
    );
    if (this.patrons.length > this.app.state.stats.peakPatrons) {
      this.app.state.stats.peakPatrons = this.patrons.length;
    }
    this.app.updateHud();
    return p;
  }

  spawnVip() {
    return this.spawnCelebrity();
  }

  _trySpawn() {
    if (this.patrons.length >= this.app.build.totalCapacity) return;

    const hasVipBooth = this.app.state.placedItems.some((i) => i.id === 'vip_booth' || i.id === 'dining_vip_table');
    const vipPerk = this.app.wardrobe ? this.app.wardrobe.getVipChanceBonus() : 0;
    const rating = this.app.state.rating;
    const hype = this.app.build.totalHype;
    const viral = this.app.events.isViralActive();

    const roll = Math.random();
    const celebChance = (hasVipBooth && hype >= 40 ? 0.08 : 0.025) + vipPerk * 0.25;
    const troubleChance = this.patrons.length >= 5 ? 0.06 : 0;

    if (roll < celebChance) {
      this.spawnCelebrity();
      return;
    }

    if (roll < celebChance + troubleChance) {
      const p = this._createPatron('regular', true);
      p.state = 'TROUBLEMAKER';
      p.stateTimer = 28;
      this.patrons.push(p);
      this.app.showToast('Troublemaker spotted! Tap them or let your Bouncer step in.', 'toast-error', 2800);
      this.app.updateHud();
      return;
    }

    const richChance = Math.min(0.55, 0.06 + (rating - 1) * 0.08 + hype / 900 + (viral ? 0.25 : 0));
    const poorChance = Math.max(0.12, 0.42 - (rating - 1) * 0.08 - (viral ? 0.15 : 0));
    const tierRoll = Math.random();
    let tier = 'regular';
    if (tierRoll < richChance) tier = 'rich';
    else if (tierRoll < richChance + poorChance) tier = 'poor';

    const p = this._createPatron(tier, false);
    this.patrons.push(p);

    if (this.patrons.length > this.app.state.stats.peakPatrons) {
      this.app.state.stats.peakPatrons = this.patrons.length;
    }
    this.app.updateHud();
  }

  // Exact dining chair coordinates & facing synced with table rotation via unified transforms.js
  _getDiningSeats(table) {
    return getDiningLayout(table).seats;
  }

  _canPatronDine() {
    // Allow patrons to sit at any placed dining table (if kitchen_bar is absent, they order drinks at the table)
    return this.app.state.placedItems.some((i) => i.isDining);
  }

  _pickMenuOrder(patron) {
    const isHighTier = patron.tier === 'rich' || patron.tier === 'celebrity';
    const hasKitchen = this.app.state.placedItems.some((i) => i.isKitchen);
    const wantsFood = hasKitchen && Math.random() < 0.72;
    const pool = wantsFood ? FOOD_MENU.food : FOOD_MENU.drinks;
    const eligible = pool.filter((m) => !m.vipOnly || isHighTier);
    if (isHighTier && Math.random() < 0.55) {
      const vipItem = eligible.find((m) => m.vipOnly);
      if (vipItem) return vipItem;
    }
    return pick(eligible);
  }

  _sendToDining(p) {
    const tables = this.app.state.placedItems.filter((i) => i.isDining);
    if (!tables.length) {
      this._sendToBar(p);
      return;
    }

    const occupied = new Set(this.patrons.map((o) => o.seatKey).filter(Boolean));
    // Rich/Celebrity prefer VIP dining tables
    const sorted = (p.tier === 'rich' || p.tier === 'celebrity')
      ? [...tables].sort((a, b) => (b.isVip ? 1 : 0) - (a.isVip ? 1 : 0))
      : tables;

    for (const table of sorted) {
      const seats = this._getDiningSeats(table);
      for (let idx = 0; idx < seats.length; idx++) {
        const seat = seats[idx];
        const key = seat.seatId || `${table.uid}:${idx}`;
        if (occupied.has(key)) continue;
        const approach = this.app.pathfinder.getAdjacentWalkableTile(table, p.gx, p.gy);
        if (!approach) continue;
        const res = this.app.pathfinder.findPathResult(p.gx, p.gy, approach.x, approach.y);
        if (res.status === 'UNREACHABLE' || res.status === 'EXHAUSTED') continue;
        p.diningTableUid = table.uid;
        p.seatKey = key;
        p.seatPos = { x: seat.gx, y: seat.gy };
        p.facing = seat.facing;
        p.orderItem = this._pickMenuOrder(p);
        p.path = res.path;
        p.pathStatus = res.status;
        p.state = res.status === 'ARRIVED' ? 'SITTING_ORDERING' : 'SEEKING_TABLE';
        if (res.status === 'ARRIVED') {
          p.gx = seat.gx;
          p.gy = seat.gy;
        }
        p.stateTimer = 24;
        return;
      }
    }
    // All tables full or unreachable -> fallback to bar
    this._sendToBar(p);
  }

  _releaseDiningSeat(p) {
    if (p.diningTableUid) {
      const table = this.app.state.placedItems.find((i) => i.uid === p.diningTableUid);
      if (table && Array.isArray(table.servedItems)) {
        table.servedItems = table.servedItems.filter((s) => s.patronUid !== p.uid);
      }
    }
    p.diningTableUid = null;
    p.seatKey = null;
    p.seatPos = null;
    p.orderItem = null;
  }

  serveDiningOrder(p, isTap = false) {
    if (p.state !== 'SITTING_ORDERING') return;
    const order = p.orderItem || FOOD_MENU.food[0];
    const table = this.app.state.placedItems.find((i) => i.uid === p.diningTableUid);
    if (table) {
      if (!Array.isArray(table.servedItems)) table.servedItems = [];
      table.servedItems.push({ patronUid: p.uid, type: order.type, color: order.color });
    }

    const tierMult = p.tier === 'celebrity' ? 1.8 : p.tier === 'rich' ? 1.5 : p.tier === 'poor' ? 0.85 : 1.0;
    const hypeMult = this.app.gameplay.isHypeDropActive() ? 2 : 1;
    const tipPerk = this.app.wardrobe ? this.app.wardrobe.getTipBonusMultiplier() : 1;
    const tapBonus = isTap ? 1.25 : 1.0;
    const tipBase = p.tier === 'rich' || p.tier === 'celebrity' ? 75 : 35;
    const venueMult = this.app.venues ? this.app.venues.getDiningMultiplier() : 1;
    const payout = Math.round((order.price + tipBase) * tierMult * hypeMult * tipPerk * tapBonus * venueMult);

    this.app.addCash(payout, true);
    this.say(p, order.type === 'food' ? 'DELICIOUS! 😋' : 'CHEERS! 🥂', '#ffd700', 2.8);
    if (order.type === 'food') {
      this.app.state.stats.mealsServed = (this.app.state.stats.mealsServed || 0) + 1;
    } else {
      this.app.state.stats.drinksServed += 1;
    }

    p.state = 'EATING';
    p.stateTimer = 8 + Math.random() * 4;
    p.happiness = Math.min(100, p.happiness + 28);

    this.app.audio.sfxFoodServe();
    this.app.audio.sfxCash();
    this.app.particles.spawnBurst(p.gx, p.gy, '#ffd700', 12);
    this.app.particles.spawnFloatingText(p.gx, p.gy, `+$${payout} ${order.name}`, '#ffd700', -48);
    this.app.progression.addXp(order.vipOnly ? 26 : 16);
    this.app.missions.checkAll();
  }

  _sendToDanceOrSpot(p) {
    this._releaseDiningSeat(p);

    // 30% chance for newly arriving non-celebrity patrons to head straight to an open dining table
    if (p.tier !== 'celebrity' && this._canPatronDine() && Math.random() < 0.30) {
      const prevState = p.state;
      this._sendToDining(p);
      if (p.state === 'SEEKING_TABLE' || p.state === 'SITTING_ORDERING') return;
      p.state = prevState;
    }

    if (p.tier === 'celebrity' || (p.tier === 'rich' && Math.random() < 0.35)) {
      const vipBooths = this.app.state.placedItems.filter((i) => i.id === 'vip_booth');
      if (vipBooths.length) {
        const booth = pick(vipBooths);
        const tile = this.app.pathfinder.getAdjacentWalkableTile(booth, p.gx, p.gy);
        if (tile) {
          const res = this.app.pathfinder.findPathResult(p.gx, p.gy, tile.x, tile.y);
          if (res.status === 'FOUND' || res.status === 'ARRIVED') {
            p.targetItemUid = booth.uid;
            p.seatPos = { x: booth.gx + booth.w * 0.5, y: booth.gy + booth.h * 0.5 };
            p.path = res.path;
            p.state = 'ENTERING';
            p.nextState = p.tier === 'celebrity' ? 'VIP_LOUNGING' : 'RESTING';
            return;
          }
        }
      }
    }

    const tiles = this.app.state.placedItems.filter((i) => i.id === 'dance_tile' || i.id === 'dance_tile_pro');
    let dest = null;
    let reservedSpot = null;
    if (tiles.length) {
      const walkableTiles = tiles.filter((t) => this.app.pathfinder.isWalkable(t.gx, t.gy));
      if (walkableTiles.length) {
        if (this.app.dance && typeof this.app.dance.reserveDanceSpot === 'function') {
          reservedSpot = this.app.dance.reserveDanceSpot(p.uid, walkableTiles);
          dest = { x: reservedSpot.tileGx, y: reservedSpot.tileGy };
        } else {
          const t = pick(walkableTiles);
          dest = { x: t.gx, y: t.gy };
        }
      }
    }
    if (!dest) {
      for (let tries = 0; tries < 20; tries++) {
        const rx = 2 + Math.floor(Math.random() * (CONFIG.GRID_SIZE - 4));
        const ry = 2 + Math.floor(Math.random() * (CONFIG.GRID_SIZE - 4));
        if (this.app.pathfinder.isWalkable(rx, ry)) {
          dest = { x: rx, y: ry };
          break;
        }
      }
    }
    if (dest) {
      p.path = this.app.pathfinder.findPath(p.gx, p.gy, dest.x, dest.y);
      p.danceCenter = reservedSpot ? { x: reservedSpot.gx, y: reservedSpot.gy } : { x: dest.x + 0.5, y: dest.y + 0.5 };
      p.danceMove = p.danceMove || pickDanceForPersonality(p.personality);
      p.state = 'ENTERING';
      p.nextState = p.tier === 'celebrity' ? 'VIP_LOUNGING' : 'DANCING';
      p.stateTimer = p.tier === 'poor' ? (12 + Math.random() * 10) : (8 + Math.random() * 8);
    } else {
      p.state = p.tier === 'celebrity' ? 'VIP_LOUNGING' : 'DANCING';
      p.vipReady = p.tier === 'celebrity';
      p.stateTimer = 10;
    }
  }

  _sendToBar(p) {
    this._releaseDiningSeat(p);
    let bars = this.app.state.placedItems.filter((i) => i.category === 'bars' || i.id === 'vip_bar');
    if (!bars.length) {
      p.state = 'DANCING';
      p.stateTimer = 6;
      return;
    }
    if (p.tier === 'rich') {
      bars = [...bars].sort((a, b) => (b.incomeBonus || 0) - (a.incomeBonus || 0));
    }
    const bar = p.tier === 'rich' ? bars[0] : pick(bars);
    const tile = this.app.pathfinder.getAdjacentWalkableTile(bar, p.gx, p.gy);
    if (!tile) {
      p.state = 'DANCING';
      p.stateTimer = 6;
      return;
    }
    const res = this.app.pathfinder.findPathResult(p.gx, p.gy, tile.x, tile.y);
    if (res.status === 'UNREACHABLE' || res.status === 'EXHAUSTED') {
      p.state = 'DANCING';
      p.stateTimer = 6;
      return;
    }
    p.targetItemUid = bar.uid;
    p.path = res.path;
    p.waitTime = 0;
    p.state = res.status === 'ARRIVED' ? 'WAITING_BAR' : 'SEEKING_DRINK';
    const tier = this.app.state?.clubTier || 1;
    const patRange = tier === 1 ? (CONFIG.TEMPO?.barPatienceTier1Sec || [35, 50]) : tier === 2 ? [28, 40] : [22, 32];
    p.stateTimer = patRange[0] + Math.random() * (patRange[1] - patRange[0]);
  }

  _sendToSeat(p) {
    this._releaseDiningSeat(p);
    const seats = this.app.state.placedItems.filter((i) => i.category === 'seating');
    if (!seats.length) {
      this._sendToLeave(p);
      return;
    }
    const seat = pick(seats);
    const tile = this.app.pathfinder.getAdjacentWalkableTile(seat, p.gx, p.gy);
    if (!tile) {
      this._sendToLeave(p);
      return;
    }
    const res = this.app.pathfinder.findPathResult(p.gx, p.gy, tile.x, tile.y);
    if (res.status === 'UNREACHABLE' || res.status === 'EXHAUSTED') {
      this._sendToLeave(p);
      return;
    }
    p.targetItemUid = seat.uid;
    p.seatPos = { x: seat.gx + seat.w * 0.5, y: seat.gy + seat.h * 0.5 };
    p.path = res.path;
    p.state = res.status === 'ARRIVED' ? 'RESTING' : 'SEEKING_SEAT';
    if (res.status === 'ARRIVED' && seat.id !== 'table_cocktail') {
      p.gx = p.seatPos.x;
      p.gy = p.seatPos.y;
    }
    p.stateTimer = 10;
  }

  _sendToLeave(p) {
    this._releaseDiningSeat(p);
    const res = this.app.pathfinder.findPathResult(p.gx, p.gy, CONFIG.ENTRANCE_TILE.gx, CONFIG.ENTRANCE_TILE.gy);
    p.path = res.path;
    p.pathStatus = res.status;
    p.state = 'LEAVING';
    p.vipReady = false;
  }

  _moveAlongPath(entity, speed, dt) {
    if (!entity.path || entity.path.length === 0) {
      entity.isMoving = false;
      return true;
    }
    entity.isMoving = true;
    const target = entity.path[0];
    const dx = target.x - entity.gx;
    const dy = target.y - entity.gy;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    if (dist <= step) {
      entity.gx = target.x;
      entity.gy = target.y;
      entity.path.shift();
      if (entity.path.length === 0) {
        entity.isMoving = false;
        return true;
      }
      return false;
    }
    entity.gx += (dx / dist) * step;
    entity.gy += (dy / dist) * step;
    return false;
  }

  serveDrink(p, isTap = false) {
    if (p.state !== 'WAITING_BAR') return false;
    const bar = this.app.state.placedItems.find((i) => i.uid === p.targetItemUid) ||
      this.app.state.placedItems.find((i) => i.category === 'bars' || i.id === 'vip_bar');
    const baseDrink = 18 + (bar ? bar.incomeBonus || 0 : 0);
    const tierMult = p.tier === 'rich' ? 2.5 : p.tier === 'poor' ? 0.75 : 1.0;
    const happyMult = this.app.events.getDrinkCashMultiplier();
    const hypeMult = this.app.gameplay.isHypeDropActive() ? 2 : 1;
    const tapBonus = isTap ? 1.5 : 1.0;
    const venueMult = this.app.venues ? this.app.venues.getDiningMultiplier() : 1;
    const payout = Math.round(baseDrink * tierMult * happyMult * hypeMult * tapBonus * venueMult);

    this.app.addCash(payout, true);
    p.spent = (p.spent || 0) + payout;
    this.say(p, 'REFRESHING! 🍹', '#64E8AA', 2.2);
    this.app.state.stats.drinksServed += 1;
    p.happiness = Math.min(100, p.happiness + 18);
    p.thirst = Math.max(0, (p.thirst || 50) - 55);

    // Night 1 Goal: Serve 4 drinks -> one-time +$75 bonus
    const n1Goal = CONFIG.TEMPO?.night1DrinkGoal || 4;
    const n1Bonus = CONFIG.TEMPO?.night1DrinkBonus || 75;
    if (!this.app.state.night1GoalClaimed && this.app.state.stats.drinksServed >= n1Goal) {
      this.app.state.night1GoalClaimed = true;
      this.app.addCash(n1Bonus, true);
      this.app.progression.addXp(25);
      this.app.showToast(`🎯 Target Malam 1 Tercapai! ${n1Goal} minuman tersaji (+$${n1Bonus} bonus)!`, 'toast-gold', 3600);
      this.app.storage?.save?.(true);
    }
    if (this.app.nightMode && this.app.nightMode.isActive()) {
      this.app.nightMode.recordService(p, payout, 'drink');
    }
    this.app.audio.sfxCash();
    this.app.particles.spawnBurst(p.gx, p.gy, p.tier === 'rich' ? '#ffd700' : '#39ff14', 12);
    this.app.particles.spawnFloatingText(p.gx, p.gy, `+$${payout}`, p.tier === 'rich' ? '#ffd700' : '#39ff14');
    this.app.progression.addXp(p.tier === 'rich' ? 16 : 10);
    this.app.missions.checkAll();

    // 10% chance patron drank too much and gets SICK (disabled during Night 1 3-min grace period)
    const inNight1Grace = (this.app.state?.dayNumber || 1) === 1 && (this.app.state?.dayTime || 0) < (CONFIG.TEMPO?.incidentGraceSecNight1 || 180);
    if (!inNight1Grace && p.tier !== 'celebrity' && Math.random() < 0.10) {
      p.state = 'SICK';
      p.stateTimer = 2.6;
      p.path = [];
      p.isMoving = false;
      this.say(p, 'UGH... TOO MUCH!', '#84cc16', 2.6);
      this.spawnMess(p.gx, p.gy);
      this.app.audio.sfxArgue();
      this.app.particles.spawnBurst(p.gx, p.gy, '#84cc16', 14, -14);
      this.app.particles.spawnFloatingText(p.gx, p.gy, '🤢 SICK! TAP PUDDLE', '#84cc16', -48);
      return true;
    }

    if (Math.random() < 0.6) this._sendToSeat(p);
    else this._sendToDanceOrSpot(p);
    return true;
  }

  serveVip(p) {
    if (p.vipServed) return false;
    p.vipServed = true;
    const vipMult = this.app.events.getVipTipMultiplier();
    const hypeMult = this.app.gameplay.isHypeDropActive() ? 2 : 1;
    const tipPerk = this.app.wardrobe ? this.app.wardrobe.getTipBonusMultiplier() : 1;

    const venueVipMult = this.app.venues ? this.app.venues.getVipMultiplier() : 1;
    const baseByTier = p.celebTier === 2 ? 520 : p.celebTier === 1 ? 300 : 165;
    const payout = Math.round(baseByTier * vipMult * hypeMult * tipPerk * venueVipMult);
    p.vipReady = false;
    this.say(p, 'POSTING THIS LIVE! ★', '#ffd700', 3.4);

    this.app.addCash(payout, true);
    this.app.state.stats.vipsServed += 1;
    this.app.state.stats.celebritiesServed = (this.app.state.stats.celebritiesServed || 0) + 1;
    this.app.audio.sfxCash();
    this.app.particles.triggerCameraFlash();
    this.app.particles.spawnBurst(p.gx, p.gy, '#ffd700', 22);
    this.app.particles.spawnViralBurst(p.gx, p.gy);
    this.app.particles.spawnFloatingText(p.gx, p.gy, `+$${payout} VIRAL!`, '#ffd700', -58);

    const bonusHype = p.celebTier === 2 ? 150 : p.celebTier === 1 ? 80 : 35;
    const duration = p.celebTier === 2 ? 40 : p.celebTier === 1 ? 32 : 25;
    this.app.events.triggerViralBoost(
      p.celebName || 'VIP Star',
      p.followerLabel || '100K',
      bonusHype,
      duration
    );

    this.app.progression.addXp(p.celebTier === 2 ? 90 : 55);
    this.app.missions.checkAll();
    this.app.dj?.addGauge(18, 'vip');
    const rel = advanceArtistRelation(this.app.state, p.celebName || 'VIP Star');
    p.artistRelation = rel.level;
    // Record Celebrity on Famous Board & generate Artist Review with Selfie
    if (this.app.recordCelebrityVisit) {
      this.app.recordCelebrityVisit(p);
    }
    // Step off VIP sofa cushion safely before leaving
    const safe = this.app.pathfinder.findNearestWalkableTile(p.gx, p.gy, true);
    if (safe) { p.gx = safe.x; p.gy = safe.y; }
    this._sendToLeave(p);
    return true;
  }

  // Called when player taps a Troublemaker: dispatch nearest Bouncer if hired, else eject immediately
  dispatchBouncerTo(troubler) {
    const bouncers = this.staff.filter((s) => s.staffType === 'bouncer');
    if (bouncers.length === 0) {
      this.ejectTroublemaker(troubler);
      return;
    }

    // Pick nearest free (or any nearest) bouncer
    const free = bouncers.filter((b) => b.staffState === 'IDLE');
    const pool = free.length ? free : bouncers;
    pool.sort((a, b) => Math.hypot(a.gx - troubler.gx, a.gy - troubler.gy) - Math.hypot(b.gx - troubler.gx, b.gy - troubler.gy));
    const chosen = pool[0];

    chosen.staffState = 'SPRINTING';
    chosen.targetPatronUid = troubler.uid;
    chosen.speedBoost = 1.9;
    chosen.path = this.app.pathfinder.findPath(chosen.gx, chosen.gy, Math.round(troubler.gx), Math.round(troubler.gy));
    troubler.assignedBouncerUid = chosen.uid;
    this.app.audio.sfxBouncerStep();
    this.app.particles.spawnFloatingText(chosen.gx, chosen.gy, 'ON IT!', '#00f0ff', -48);
  }

  ejectTroublemaker(p, reward = 45) {
    // Calm any dispute victim first
    if (p.disputeTargetUid) {
      const victim = this.patrons.find((v) => v.uid === p.disputeTargetUid);
      if (victim && victim.state === 'ANNOYED') {
        victim.happiness = Math.min(100, victim.happiness + 15);
        this._sendToDanceOrSpot(victim);
      }
      p.disputeTargetUid = null;
    }
    this.app.addCash(reward, true);
    this.app.state.stats.troublemakersEjected += 1;
    this.app.audio.sfxKickOut();
    this.app.particles.spawnBurst(p.gx, p.gy, '#ff3355', 18);
    this.app.particles.spawnFloatingText(p.gx, p.gy, `EJECTED! +$${reward}`, '#ff3355', -54);
    this.app.progression.addXp(30);
    this.app.missions.checkAll();
    this._sendToLeave(p);
    p.type = 'normal';
  }

  update(dt) {
    const promoterCount = this.app.state.staffCounts.promoter || 0;
    const eventSpawnMult = this.app.events.getSpawnRateMultiplier();
    const hypeFactor = 1 + Math.min(2.2, this.app.build.totalHype / 140);
    const spawnRate = (1 + promoterCount * 0.35) * eventSpawnMult * hypeFactor;

    if (this.comboCooldown > 0) this.comboCooldown = Math.max(0, this.comboCooldown - dt);

    // Messes lower nearby patron happiness slightly
    if (this.messes.length > 0) {
      for (const m of this.messes) {
        for (const p of this.patrons) {
          if (Math.hypot(p.gx - m.gx, p.gy - m.gy) < 2.2) {
            p.happiness = Math.max(15, p.happiness - dt * 1.6);
          }
        }
      }
    }

    this.spawnTimer -= dt * spawnRate;
    if (this.spawningEnabled && this.spawnTimer <= 0) {
      this._trySpawn();
      const tier = this.app.state?.clubTier || 1;
      const range = CONFIG.TEMPO?.tierSpawnIntervalSec?.[tier] || [18, 30];
      this.spawnTimer = range[0] + Math.random() * (range[1] - range[0]);
    }

    const thirstMult = this.app.events.getThirstRateMultiplier();
    const hypeDrop = this.app.gameplay.isHypeDropActive();
    const tipPerk = this.app.wardrobe ? this.app.wardrobe.getTipBonusMultiplier() : 1;

    // v1.5.0: Staggered social group formation & updates
    this._socialTickTimer -= dt;
    if (this._socialTickTimer <= 0) {
      this._socialTickTimer = 3.2;
      this.conversations.tryFormGroup(this.patrons);
    }
    this.conversations.update(dt, this.patrons, (ent, txt, col, dur) => this.say(ent, txt, col, dur));

    for (let i = this.patrons.length - 1; i >= 0; i--) {
      const p = this.patrons[i];
      if (p.speechTimer > 0) p.speechTimer = Math.max(0, p.speechTimer - dt);
      if (p.socialCooldown > 0) p.socialCooldown = Math.max(0, p.socialCooldown - dt);
      if (p.ownerInteractCooldown > 0) p.ownerInteractCooldown = Math.max(0, p.ownerInteractCooldown - dt);
      if (p.animOverrideTimer > 0) {
        p.animOverrideTimer = Math.max(0, p.animOverrideTimer - dt);
        if (p.animOverrideTimer <= 0) p.animOverride = null;
      }
      // Gradual physiological & social need drift
      p.thirst = Math.min(100, (p.thirst ?? 30) + dt * 1.1 * thirstMult);
      p.hunger = Math.min(100, (p.hunger ?? 25) + dt * 0.55);
      p.energy = Math.max(5, (p.energy ?? 80) - dt * (p.state === 'DANCING' ? 0.9 : p.state === 'RESTING' ? -2.2 : 0.25));
      p.socialNeed = Math.max(0, (p.socialNeed ?? 60) - dt * (p.state === 'TALKING' ? -3.0 : 0.45));
      p.mood = p.happiness >= 75 ? 'excited' : p.happiness >= 45 ? 'happy' : p.energy < 25 ? 'tired' : 'annoyed';

      if (p.state === 'ENTERING') {
        if (this._moveAlongPath(p, 2.3, dt)) {
          p.state = p.nextState || 'DANCING';
          if (p.state === 'VIP_LOUNGING') {
            p.vipReady = true;
            if (p.seatPos) { p.gx = p.seatPos.x; p.gy = p.seatPos.y; }
            p.stateTimer = 36;
          } else if (p.state === 'RESTING') {
            if (p.seatPos) { p.gx = p.seatPos.x; p.gy = p.seatPos.y; }
            p.stateTimer = 9;
          } else {
            // Center dancer cleanly in the middle of the dance tile (gx+0.5, gy+0.5)
            if (p.danceCenter) {
              // Check if another dancer is already on this tile -> trigger DANCE COMBO!
              const buddies = this.patrons.filter(
                (o) => o !== p && o.state === 'DANCING' && Math.hypot(o.gx - p.danceCenter.x, o.gy - p.danceCenter.y) < 0.55
              );
              if (buddies.length > 0) {
                // Slight side-by-side dance pair offset so both look clear inside the tile
                p.gx = p.danceCenter.x + (buddies.length % 2 === 1 ? 0.16 : -0.16);
                p.gy = p.danceCenter.y + 0.08;
                if (this.comboCooldown <= 0) {
                  this.comboCooldown = 4.0;
                  const comboCount = buddies.length + 1;
                  const bonus = 10 * comboCount;
                  this.app.addCash(bonus, true);
                  this.app.particles.spawnBurst(p.gx, p.gy, '#00f0ff', 14, -22);
                  this.app.particles.spawnBurst(p.gx, p.gy, '#ff2eb8', 10, -26);
                  this.app.particles.spawnFloatingText(p.gx, p.gy, `⚡ DANCE COMBO x${comboCount}! +$${bonus}`, '#00f0ff', -58);
                  this.say(p, pick(['THIS BEAT IS FIRE! 🔥', 'WOOHOO! LET\'S GO!', 'BEST CLUB EVER!']), '#00f0ff', 2.8);
                  this.app.progression.addXp(8 * comboCount);
                  this.app.dj?.addGauge(12, 'combo');
                  this.app.audio.sfxCash();
                }
              } else {
                p.gx = p.danceCenter.x;
                p.gy = p.danceCenter.y;
              }
            }
            p.stateTimer = p.tier === 'poor' ? (12 + Math.random() * 10) : (8 + Math.random() * 8);
          }
        }
      } else if (p.state === 'DANCING') {
        p.stateTimer -= dt * thirstMult;
        p.tipTimer -= dt;
        if (p.tipTimer <= 0) {
          p.tipTimer = 4.5 + Math.random() * 3;
          const genreMatch = p.favGenre === this.app.state.currentGenre;
          const tipMult = (hypeDrop ? 2 : 1) * this.app.events.getTipMultiplier() * tipPerk;
          if (genreMatch) {
            let baseTip;
            if (p.tier === 'poor') baseTip = 2 + Math.random() * 3;
            else if (p.tier === 'rich') baseTip = 35 + Math.random() * 45;
            else baseTip = 8 + Math.random() * 7;

            const tip = Math.round(baseTip * tipMult);
            this.app.addCash(tip, true);
            this.app.particles.spawnFloatingText(p.gx, p.gy, `+$${tip}`, p.tier === 'rich' ? '#ffd700' : '#00f0ff', -44);
            this.app.progression.addXp(p.tier === 'rich' ? 8 : 4);
          }
        }
        if (p.stateTimer <= 0) {
          // Roll HUNGRY/DINING need if any dining table is available
          if (this._canPatronDine() && Math.random() < (p.tier === 'rich' ? 0.65 : 0.55)) {
            this._sendToDining(p);
          } else {
            const drinkChance = p.tier === 'poor' ? 0.28 : p.tier === 'rich' ? 0.85 : 0.72;
            if (Math.random() < drinkChance) this._sendToBar(p);
            else this._sendToSeat(p);
          }
        }
      } else if (p.state === 'SEEKING_TABLE') {
        if (this._moveAlongPath(p, 2.1, dt)) {
          if (p.seatPos) {
            p.gx = p.seatPos.x;
            p.gy = p.seatPos.y;
          }
          p.state = 'SITTING_ORDERING';
          p.stateTimer = 24;
        }
      } else if (p.state === 'SITTING_ORDERING') {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          p.happiness = Math.max(20, p.happiness - 15);
          this._sendToLeave(p);
        }
      } else if (p.state === 'EATING') {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          const table = this.app.state.placedItems.find((t) => t.uid === p.diningTableUid);
          this._releaseDiningSeat(p);
          if (table) {
            const adj = this.app.pathfinder.getAdjacentWalkableTile(table);
            if (adj) { p.gx = adj.x; p.gy = adj.y; }
          }
          if (Math.random() < 0.5) this._sendToDanceOrSpot(p);
          else this._sendToLeave(p);
        }
      } else if (p.state === 'SEEKING_DRINK') {
        if (this._moveAlongPath(p, 2.1, dt)) {
          p.state = 'WAITING_BAR';
          p.stateTimer = 18;
        }
      } else if (p.state === 'WAITING_BAR') {
        p.waitTime = (p.waitTime || 0) + dt;
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          p.happiness = Math.max(20, p.happiness - 15);
          if (this.app.nightMode && this.app.nightMode.isActive()) {
            this.app.nightMode.recordWalkout(p);
          }
          this._sendToLeave(p);
        }
      } else if (p.state === 'SEEKING_SEAT') {
        if (this._moveAlongPath(p, 2.0, dt)) {
          const seatItem = this.app.state.placedItems.find((s) => s.uid === p.targetItemUid);
          if (p.seatPos && seatItem && seatItem.id !== 'table_cocktail') {
            p.gx = p.seatPos.x;
            p.gy = p.seatPos.y;
          }
          p.state = 'RESTING';
          p.stateTimer = 7 + Math.random() * 4;
        }
      } else if (p.state === 'RESTING') {
        p.happiness = Math.min(100, p.happiness + dt * 5);
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          const safe = this.app.pathfinder.findNearestWalkableTile(p.gx, p.gy, true);
          if (safe) { p.gx = safe.x; p.gy = safe.y; }
          p.seatPos = null;
          p.targetItemUid = null;
          if (Math.random() < 0.55) this._sendToDanceOrSpot(p);
          else if (p.tier !== 'celebrity' && Math.random() < 0.14) {
            // Becomes an Overstayer who refuses to go home!
            p.state = 'OVERSTAYING';
            p.isOverstayer = true;
            p.tipTimer = 6;
            this.app.particles.spawnFloatingText(p.gx, p.gy, '🌙 NOT GOING HOME!', '#a855f7', -52);
          } else this._sendToLeave(p);
        }
      } else if (p.state === 'VIP_LOUNGING') {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0 && p.vipReady) {
          this._sendToLeave(p);
        }
      } else if (p.state === 'TROUBLEMAKER') {
        p.stateTimer -= dt;
        // Walk toward a nearby patron to start a Dispute
        const victim = this.patrons.find(
          (o) => o !== p && o.state === 'DANCING' && Math.hypot(o.gx - p.gx, o.gy - p.gy) < 3.5
        );
        if (victim) {
          const dist = Math.hypot(victim.gx - p.gx, victim.gy - p.gy);
          if (dist < 1.1) {
            p.state = 'CAUSING_TROUBLE';
            p.disputeTargetUid = victim.uid;
            p.stateTimer = 22;
            p.path = [];
            p.isMoving = false;
            victim.state = 'ANNOYED';
            victim.path = [];
            victim.isMoving = false;
            victim.happiness = Math.max(15, victim.happiness - 20);
            this.say(p, pick(['HEY! WATCH IT!', 'OUT OF MY WAY!']), '#ff3355', 3.4);
            this.say(victim, pick(['BACK OFF!!', 'SECURITY!!']), '#fb923c', 3.4);
            this.app.audio.sfxArgue();
          } else if (p.path.length === 0) {
            p.path = this.app.pathfinder.findPath(p.gx, p.gy, Math.round(victim.gx), Math.round(victim.gy));
          } else {
            this._moveAlongPath(p, 2.0, dt);
          }
        } else if (p.stateTimer <= 0) {
          this._sendToLeave(p);
        }
      } else if (p.state === 'CAUSING_TROUBLE') {
        p.stateTimer -= dt;
        const victim = this.patrons.find((v) => v.uid === p.disputeTargetUid);
        if (victim && victim.state === 'ANNOYED') {
          victim.happiness = Math.max(10, victim.happiness - dt * 3);
        }
        if (p.stateTimer <= 0) {
          if (victim && victim.state === 'ANNOYED') this._sendToDanceOrSpot(victim);
          p.disputeTargetUid = null;
          this._sendToLeave(p);
        }
      } else if (p.state === 'ANNOYED') {
        // Waits until Bouncer intervenes or troublemaker leaves
        const aggro = this.patrons.find((t) => t.disputeTargetUid === p.uid && t.state === 'CAUSING_TROUBLE');
        if (!aggro) {
          this._sendToDanceOrSpot(p);
        }
      } else if (p.state === 'ESCORTED') {
        // Position driven smoothly by escorting Bouncer
        p.isMoving = true;
      } else if (p.state === 'SICK') {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          this._sendToLeave(p);
        }
      } else if (p.state === 'OVERSTAYING') {
        // Die-hard partygoer refuses to go home! Dances & occasionally drops small tip until tapped/escorted
        p.tipTimer -= dt;
        if (p.tipTimer <= 0) {
          p.tipTimer = 9;
          this.app.addCash(5, true);
          this.app.particles.spawnFloatingText(p.gx, p.gy, '+$5 (STILL HERE!)', '#a855f7', -46);
        }
      } else if (p.state === 'LEAVING') {
        if (this._moveAlongPath(p, 2.5, dt)) {
          if (p.regularId) {
            recordRegularMemory(this.app.state, p.regularId, {
              venueId: 'main',
              cause: this.messes.length > 0 ? 'mess' : (p.waitTime > 20 ? 'food_wait' : 'good'),
              value: this.messes.length > 0 ? this.messes.length : (p.waitTime || 6),
              genreMatch: p.favGenre === this.app.state.currentGenre,
            });
          }
          if (p.tier !== 'celebrity' && this.app.recordNpcReview && (p.regularId || Math.random() < 0.35)) {
            this.app.recordNpcReview(p);
          }
          this.patrons.splice(i, 1);
          this.app.updateHud();
        }
      }
    }

    this._updateOwner(dt);
    this._updateStaff(dt);
  }

  _updateOwner(dt) {
    const o = this.owner;
    if (!o) return;

    if (o.waveTimer > 0) o.waveTimer = Math.max(0, o.waveTimer - dt);
    if (o.greetCooldown > 0) o.greetCooldown = Math.max(0, o.greetCooldown - dt);

    if (o.path && o.path.length > 0) {
      const done = this._moveAlongPath(o, 3.0, dt);
      if (done && o.state === 'WALKING') o.state = 'IDLE';
    } else if (o.state === 'DJING' && !this.app.gameplay.isHypeDropActive()) {
      o.state = 'IDLE';
    }

    for (const p of this.patrons) {
      const dist = Math.hypot(p.gx - o.gx, p.gy - o.gy);
      if (dist < 2.2) {
        p.happiness = Math.min(100, p.happiness + dt * 4);
        if (o.greetCooldown <= 0 && o.state !== 'DJING') {
          o.waveTimer = 1.2;
          o.greetCooldown = 4.0;
        }
        if (p.state === 'VIP_LOUNGING' && p.vipReady && dist < 1.6) {
          this.serveVip(p);
        }
      }
    }
  }

  _updateStaff(dt) {
    for (const s of this.staff) {
      if (s.speechTimer > 0) s.speechTimer = Math.max(0, s.speechTimer - dt);
      if (s.staffType === 'waiter') {
        this._updateWaiter(s, dt);
      } else if (s.staffType === 'bartender') {
        this._updateBartender(s, dt);
      } else if (s.staffType === 'bouncer') {
        this._updateBouncer(s, dt);
      } else if (s.staffType === 'cleaner') {
        this._updateCleaner(s, dt);
      }
    }
  }

  _updateCleaner(s, dt) {
    const targetMess = s.targetMessUid ? this.messes.find((m) => m.uid === s.targetMessUid) : null;
    if (!targetMess && s.staffState !== 'IDLE') {
      s.staffState = 'IDLE';
      s.targetMessUid = null;
      s.path = [];
      s.isMoving = false;
    }

    if (s.staffState === 'IDLE') {
      const taken = new Set(this.staff.map((st) => st.targetMessUid).filter(Boolean));
      const mess = this.messes.find((m) => !taken.has(m.uid));
      if (!mess) {
        s.isMoving = false;
        return;
      }
      const res = this.app.pathfinder.findPathResult(s.gx, s.gy, Math.floor(mess.gx), Math.floor(mess.gy));
      if (res.status === 'UNREACHABLE' || res.status === 'EXHAUSTED') return;
      s.targetMessUid = mess.uid;
      s.path = res.path;
      s.staffState = res.status === 'ARRIVED' ? 'WIPING' : 'DELIVERING';
      if (res.status === 'ARRIVED') s.actionTimer = 0.9;
      return;
    }

    if (s.staffState === 'DELIVERING') {
      if (this._moveAlongPath(s, 3.0, dt)) {
        s.staffState = 'WIPING';
        s.actionTimer = 0.9;
      }
      return;
    }

    if (s.staffState === 'WIPING') {
      s.actionTimer -= dt;
      if (s.actionTimer <= 0) {
        // Single-settlement cleanup: if player already tapped it, cleanMess returns false without double-pay
        this.cleanMess(s.targetMessUid, false);
        s.targetMessUid = null;
        s.staffState = 'IDLE';
      }
    }
  }

  _updateWaiter(s, dt) {
    const target = s.targetPatronUid
      ? this.patrons.find((p) => p.uid === s.targetPatronUid && p.state === 'SITTING_ORDERING')
      : null;

    if (!target && s.staffState !== 'IDLE') {
      s.staffState = 'IDLE';
      s.carrying = null;
      s.targetPatronUid = null;
      s.path = [];
      s.isMoving = false;
    }

    if (s.staffState === 'IDLE') {
      const taken = new Set(this.staff.map((st) => st.targetPatronUid).filter(Boolean));
      const orderer = this.patrons.find((p) => p.state === 'SITTING_ORDERING' && !taken.has(p.uid));
      if (!orderer) {
        s.isMoving = false;
        return;
      }
      const needsFood = orderer.orderItem && orderer.orderItem.type === 'food';
      const station = needsFood
        ? this.app.state.placedItems.find((i) => i.isKitchen)
        : (this.app.state.placedItems.find((i) => i.category === 'bars' || i.id === 'vip_bar') ||
           this.app.state.placedItems.find((i) => i.isKitchen));
      if (!station) return;
      const adj = this.app.pathfinder.getAdjacentWalkableTile(station);
      if (!adj) return;

      s.targetPatronUid = orderer.uid;
      s.staffState = 'TO_PICKUP';
      s.path = this.app.pathfinder.findPath(s.gx, s.gy, adj.x, adj.y);
      return;
    }

    if (s.staffState === 'TO_PICKUP') {
      if (this._moveAlongPath(s, 3.0, dt)) {
        s.staffState = 'PREPPING';
        s.actionTimer = 0.8;
      }
      return;
    }

    if (s.staffState === 'PREPPING') {
      s.actionTimer -= dt;
      if (s.actionTimer <= 0 && target) {
        const order = target.orderItem || FOOD_MENU.food[0];
        s.carrying = { type: order.type, color: order.color };
        const table = this.app.state.placedItems.find((i) => i.uid === target.diningTableUid);
        const dest = table
          ? this.app.pathfinder.getAdjacentWalkableTile(table)
          : { x: Math.round(target.gx), y: Math.round(target.gy) };
        s.path = dest ? this.app.pathfinder.findPath(s.gx, s.gy, dest.x, dest.y) : [];
        s.staffState = 'DELIVERING';
      }
      return;
    }

    if (s.staffState === 'DELIVERING') {
      if (this._moveAlongPath(s, 2.9, dt)) {
        if (target && target.state === 'SITTING_ORDERING') {
          this.serveDiningOrder(target, false);
        }
        s.carrying = null;
        s.targetPatronUid = null;
        s.staffState = 'IDLE';
      }
    }
  }

  _updateBartender(s, dt) {
    if (s.actionTimer > 0 && s.staffState !== 'PREPPING') {
      s.actionTimer -= dt;
      return;
    }

    const target = s.targetPatronUid
      ? this.patrons.find((p) => p.uid === s.targetPatronUid && (p.state === 'WAITING_BAR' || p.state === 'SITTING_ORDERING'))
      : null;

    if (!target && s.staffState !== 'IDLE') {
      s.staffState = 'IDLE';
      s.carrying = null;
      s.targetPatronUid = null;
      s.path = [];
      s.isMoving = false;
    }

    if (s.staffState === 'IDLE') {
      const taken = new Set(this.staff.map((st) => st.targetPatronUid).filter(Boolean));
      const waitingBar = this.patrons.find((p) => p.state === 'WAITING_BAR' && !taken.has(p.uid));
      const tableDrink = !waitingBar
        ? this.patrons.find((p) => p.state === 'SITTING_ORDERING' && p.orderItem && p.orderItem.type !== 'food' && !taken.has(p.uid))
        : null;
      const chosen = waitingBar || tableDrink;
      if (!chosen) {
        s.isMoving = false;
        return;
      }

      const bar = this.app.state.placedItems.find((i) => i.category === 'bars' || i.id === 'vip_bar');
      s.targetPatronUid = chosen.uid;
      if (bar) {
        const adj = this.app.pathfinder.getAdjacentWalkableTile(bar);
        if (adj) {
          s.path = this.app.pathfinder.findPath(s.gx, s.gy, adj.x, adj.y);
          s.staffState = 'TO_PICKUP';
          return;
        }
      }
      s.staffState = 'PREPPING';
      s.actionTimer = 0.5;
      return;
    }

    if (s.staffState === 'TO_PICKUP') {
      if (this._moveAlongPath(s, 3.0, dt)) {
        s.staffState = 'PREPPING';
        s.actionTimer = 0.55;
      }
      return;
    }

    if (s.staffState === 'PREPPING') {
      s.actionTimer -= dt;
      if (s.actionTimer <= 0 && target) {
        s.carrying = {
          type: (target.orderItem && target.orderItem.type) || 'drink',
          color: (target.orderItem && target.orderItem.color) || '#00f0ff',
        };
        const dest = target.state === 'SITTING_ORDERING' && target.diningTableUid
          ? this.app.pathfinder.getAdjacentWalkableTile(
              this.app.state.placedItems.find((i) => i.uid === target.diningTableUid) || { gx: Math.round(target.gx), gy: Math.round(target.gy), w: 1, h: 1 }
            )
          : { x: Math.round(target.gx), y: Math.round(target.gy) };
        s.path = dest ? this.app.pathfinder.findPath(s.gx, s.gy, dest.x, dest.y) : [];
        s.staffState = 'DELIVERING';
      }
      return;
    }

    if (s.staffState === 'DELIVERING') {
      if (this._moveAlongPath(s, 2.9, dt)) {
        if (target) {
          if (target.state === 'WAITING_BAR') this.serveDrink(target, false);
          else if (target.state === 'SITTING_ORDERING') this.serveDiningOrder(target, false);
        }
        s.carrying = null;
        s.targetPatronUid = null;
        s.staffState = 'IDLE';
        s.actionTimer = 0.6;
      }
    }
  }

  _updateBouncer(s, dt) {
    const target = s.targetPatronUid
      ? this.patrons.find((p) => p.uid === s.targetPatronUid)
      : null;

    if ((!target || target.state === 'LEAVING') && s.staffState !== 'IDLE') {
      s.staffState = 'IDLE';
      s.targetPatronUid = null;
      s.speedBoost = 1;
      s.path = [];
      s.isMoving = false;
    }

    if (s.staffState === 'IDLE') {
      const taken = new Set(this.staff.map((st) => st.targetPatronUid).filter(Boolean));
      const troubler = this.patrons.find(
        (p) => (p.state === 'CAUSING_TROUBLE' || p.state === 'TROUBLEMAKER') && !taken.has(p.uid)
      );
      if (!troubler) {
        s.isMoving = false;
        return;
      }
      s.targetPatronUid = troubler.uid;
      s.staffState = 'SPRINTING';
      s.speedBoost = 1.6;
      s.path = this.app.pathfinder.findPath(s.gx, s.gy, Math.round(troubler.gx), Math.round(troubler.gy));
      return;
    }

    if (s.staffState === 'SPRINTING' && target) {
      const dist = Math.hypot(target.gx - s.gx, target.gy - s.gy);
      if (dist < 1.35 || this._moveAlongPath(s, 3.0 * (s.speedBoost || 1.6), dt)) {
        // Stage 1: Intervening (1.2s break-up pose)
        s.staffState = 'INTERVENING';
        s.actionTimer = 1.2;
        s.path = [];
        s.isMoving = false;
        this.say(s, 'STOP! OUTSIDE NOW!', '#00f0ff', 2.4);
        this.app.audio.sfxBouncerStep();

        // Calm victim immediately
        if (target.disputeTargetUid) {
          const victim = this.patrons.find((v) => v.uid === target.disputeTargetUid);
          if (victim && victim.state === 'ANNOYED') {
            victim.happiness = Math.min(100, victim.happiness + 15);
            this._sendToDanceOrSpot(victim);
          }
          target.disputeTargetUid = null;
        }
      }
      return;
    }

    if (s.staffState === 'INTERVENING' && target) {
      s.actionTimer -= dt;
      if (s.actionTimer <= 0) {
        // Stage 2: Physically escort Troublemaker out to entrance
        s.staffState = 'ESCORTING_OUT';
        target.state = 'ESCORTED';
        target.path = [];
        s.path = this.app.pathfinder.findPath(s.gx, s.gy, CONFIG.ENTRANCE_TILE.gx, CONFIG.ENTRANCE_TILE.gy);
      }
      return;
    }

    if (s.staffState === 'ESCORTING_OUT' && target) {
      const done = this._moveAlongPath(s, 2.7, dt);
      // Keep Troublemaker walking right in front/alongside Bouncer
      target.gx = s.gx + (CONFIG.ENTRANCE_TILE.gx - s.gx > 0 ? 0.35 : -0.35);
      target.gy = s.gy + 0.15;
      if (done) {
        // Knockback push & despawn at exit
        this.app.addCash(45, true);
        this.app.state.stats.troublemakersEjected += 1;
        this.app.audio.sfxKickOut();
        this.app.particles.spawnBurst(CONFIG.ENTRANCE_TILE.gx, CONFIG.ENTRANCE_TILE.gy, '#ff3355', 20);
        this.app.particles.spawnFloatingText(CONFIG.ENTRANCE_TILE.gx + 0.5, CONFIG.ENTRANCE_TILE.gy, 'EJECTED! +$45', '#ff3355', -56);
        this.app.progression.addXp(30);
        this.app.missions.checkAll();

        const idx = this.patrons.indexOf(target);
        if (idx !== -1) this.patrons.splice(idx, 1);
        this.app.updateHud();

        s.staffState = 'IDLE';
        s.targetPatronUid = null;
        s.speedBoost = 1;
        s.path = [];
      }
    }
  }

  getPatronAtScreen(sx, sy, gx, gy) {
    // Screen-space hit-testing checks BOTH character body AND floating thought bubble/star/camera icon!
    const useScreen = typeof sx === 'number' && typeof sy === 'number' && this.app.engine;
    const zoom = useScreen ? this.app.engine.camera.zoom : 1;
    const bodyRadius = Math.max(32, 26 * zoom);
    const bubbleRadius = Math.max(30, 24 * zoom);

    const hits = (p) => {
      if (useScreen) {
        const sp = this.app.engine.gridToScreen(p.gx, p.gy);
        const bodyY = sp.y - 22 * zoom;
        const bubbleY = sp.y - (p.tier === 'celebrity' ? 66 : 52) * zoom;
        if (Math.hypot(sx - sp.x, sy - bodyY) <= bodyRadius) return true;
        if (Math.hypot(sx - sp.x, sy - bubbleY) <= bubbleRadius) return true;
      }
      return Math.hypot(p.gx - gx, p.gy - gy) < 1.15;
    };

    const trouble = this.patrons.find((p) => (p.state === 'TROUBLEMAKER' || p.state === 'CAUSING_TROUBLE') && hits(p));
    if (trouble) return trouble;
    const vip = this.patrons.find((p) => p.tier === 'celebrity' && !p.vipServed && hits(p));
    if (vip) return vip;
    const diner = this.patrons.find((p) => p.state === 'SITTING_ORDERING' && hits(p));
    if (diner) return diner;
    const overstayer = this.patrons.find((p) => p.state === 'OVERSTAYING' && hits(p));
    if (overstayer) return overstayer;
    const drink = this.patrons.find((p) => p.state === 'WAITING_BAR' && hits(p));
    if (drink) return drink;
    return null;
  }

  isOwnerTapped(sx, sy, gx, gy) {
    if (!this.owner) return false;
    if (typeof sx === 'number' && typeof sy === 'number' && this.app.engine) {
      const zoom = this.app.engine.camera.zoom;
      const sp = this.app.engine.gridToScreen(this.owner.gx, this.owner.gy);
      if (Math.hypot(sx - sp.x, sy - (sp.y - 24 * zoom)) <= Math.max(30, 26 * zoom)) return true;
    }
    return Math.hypot(this.owner.gx - gx, this.owner.gy - gy) < 0.75;
  }

  getPatronAtTile(gx, gy) {
    return this.getPatronAtScreen(null, null, gx, gy);
  }

  getAnyPatronAtScreen(sx, sy, gx, gy) {
    const useScreen = typeof sx === 'number' && typeof sy === 'number' && this.app.engine;
    const zoom = useScreen ? this.app.engine.camera.zoom : 1;
    const bodyRadius = Math.max(26, 22 * zoom);
    return this.patrons.find((p) => {
      if (useScreen) {
        const sp = this.app.engine.gridToScreen(p.gx, p.gy);
        if (Math.hypot(sx - sp.x, sy - (sp.y - 22 * zoom)) <= bodyRadius) return true;
      }
      return Math.hypot(p.gx - gx, p.gy - gy) < 0.85;
    }) || null;
  }

  interactWithPatron(p, action) {
    if (!p) return { ok: false, reason: 'Guest not found.' };
    if ((p.ownerInteractCooldown || 0) > 0) {
      return { ok: false, reason: `Wait ${Math.ceil(p.ownerInteractCooldown)}s before interacting again.` };
    }

    const guestKey = p.regularId || p.name;
    let msg = '';
    switch (action) {
      case 'greet':
        p.animOverride = 'WAVING';
        p.animOverrideTimer = 2.4;
        p.happiness = Math.min(100, (p.happiness || 70) + 8);
        p.socialNeed = Math.min(100, (p.socialNeed || 60) + 14);
        this.say(p, 'Hey! Great club tonight!', '#64e8aa', 2.6);
        this.app.progression.addXp(8);
        this.socialGraph.recordInteraction('OWNER', guestKey, 8);
        this.socialGraph.recordGuestVisit(guestKey, { ownerChat: true });
        msg = `Greeted ${p.name}! (+8 Happiness, +8 XP)`;
        break;
      case 'chat':
        p.animOverride = 'TALKING';
        p.animOverrideTimer = 3.0;
        p.happiness = Math.min(100, (p.happiness || 70) + 12);
        p.socialNeed = Math.min(100, (p.socialNeed || 60) + 22);
        this.say(p, 'Love the vibe & music here!', '#28e9f5', 2.8);
        this.app.progression.addXp(12);
        this.socialGraph.recordInteraction('OWNER', guestKey, 12);
        this.socialGraph.recordGuestVisit(guestKey, { ownerChat: true });
        msg = `Chatted with ${p.name}! (+12 Happiness, +12 XP)`;
        break;
      case 'offer_drink':
        if (this.app.state.cash < 25) return { ok: false, reason: 'Need $25 to offer a signature drink.' };
        this.app.state.cash -= 25;
        p.animOverride = 'DRINKING';
        p.animOverrideTimer = 3.5;
        p.heldItem = 'cocktail';
        p.thirst = Math.max(0, (p.thirst || 40) - 45);
        p.happiness = Math.min(100, (p.happiness || 70) + 20);
        this.say(p, 'On the house?! Thank you!', '#ffc666', 2.8);
        this.app.progression.addXp(18);
        this.socialGraph.recordInteraction('OWNER', guestKey, 18);
        msg = `Offered a drink to ${p.name}! (+20 Happiness, +18 XP)`;
        break;
      case 'invite_dance':
        p.state = 'DANCING';
        p.danceMove = pickDanceForPersonality(p.personality);
        p.animOverride = 'DANCING';
        p.animOverrideTimer = 3.5;
        p.happiness = Math.min(100, (p.happiness || 70) + 14);
        this.say(p, "Let's hit the floor!", '#f34cb5', 2.6);
        this.app.dj?.addGauge(8, 'invite_dance');
        this.app.progression.addXp(10);
        this.socialGraph.recordInteraction('OWNER', guestKey, 10);
        msg = `${p.name} joined the dance floor! (+14 Happiness)`;
        break;
      case 'send_vip': {
        const vipBooth = this.app.state.placedItems.find((i) => i.id === 'vip_booth');
        if (!vipBooth) return { ok: false, reason: 'Build a VIP Booth first!' };
        const adj = this.app.pathfinder.getAdjacentWalkableTile(vipBooth, p.gx, p.gy);
        if (adj) {
          p.path = this.app.pathfinder.findPath(p.gx, p.gy, adj.x, adj.y);
          p.state = 'ENTERING';
          p.nextState = 'VIP_LOUNGING';
          p.seatPos = { x: vipBooth.gx + vipBooth.w * 0.5, y: vipBooth.gy + vipBooth.h * 0.5 };
        }
        p.happiness = Math.min(100, (p.happiness || 70) + 18);
        this.say(p, 'VIP treatment! Amazing!', '#ffc666', 2.8);
        this.socialGraph.recordInteraction('OWNER', guestKey, 15);
        msg = `Escorted ${p.name} to VIP Lounge!`;
        break;
      }
      case 'take_photo':
        p.animOverride = 'TAKING_PHOTO';
        p.animOverrideTimer = 3.0;
        p.happiness = Math.min(100, (p.happiness || 70) + 10);
        this.say(p, 'Say cheese! 📸', '#28e9f5', 2.5);
        this.app.particles?.spawnBurst(p.gx, p.gy, '#ffffff', 12, -26);
        this.app.progression.addXp(14);
        this.socialGraph.recordInteraction('OWNER', guestKey, 10);
        msg = `Snapped a club photo with ${p.name}! (+14 XP)`;
        break;
      default:
        return { ok: false, reason: 'Unknown action.' };
    }

    p.ownerInteractCooldown = 8;
    this.app.audio?.sfxClick?.();
    this.app.updateHud?.();
    return { ok: true, message: msg };
  }
}
