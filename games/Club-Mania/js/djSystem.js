// Phase 8 + Hourly Roster: Pro DJs with Portrait Avatars, Hourly Rates ($/hr), Hype Bonus, Skill Branches & Ultimates

export const DJ_SHIFT_HOUR_SEC = 180; // 1 game hour DJ booking = 3 min real-time
export const DJ_MAX_SHIFT_SEC = 720;  // Up to 4 hours stacked

export const PRO_DJS = [
  {
    id: 'raka',
    name: 'DJ Raka',
    genre: 'house',
    hourlyRate: 220,
    hypeBonus: 25,
    passiveLabel: 'Happiness +10%',
    passiveType: 'happiness',
    passiveValue: 0.10,
    ultimateName: 'Crowd Harmony',
    ultimateDesc: 'Restores mood & patience of all waiting guests for 15s.',
    color: '#00f0ff',
    avatar: { skin: '#d19874', hair: '#1b141a', hairStyle: 'spiky', outfit: '#0284c7', accessory: 'acc_headphones' },
  },
  {
    id: 'vexa',
    name: 'DJ Vexa',
    genre: 'techno',
    hourlyRate: 340,
    hypeBonus: 40,
    passiveLabel: 'Dance Speed +15%',
    passiveType: 'danceSpeed',
    passiveValue: 0.15,
    ultimateName: 'Bass Overload',
    ultimateDesc: 'Triggers high-energy synchronized dance surge & +50% XP for 15s.',
    color: '#ff2eb8',
    avatar: { skin: '#f6d5c1', hair: '#ff2eb8', hairStyle: 'mohawk', outfit: '#831843', accessory: 'acc_shades' },
  },
  {
    id: 'kairo',
    name: 'DJ Kairo',
    genre: 'hiphop',
    hourlyRate: 440,
    hypeBonus: 55,
    passiveLabel: 'Tips +15%',
    passiveType: 'tips',
    passiveValue: 0.15,
    ultimateName: 'Money Rain',
    ultimateDesc: '2x tip multiplier on all valid services & combos for 15s.',
    color: '#ffd700',
    avatar: { skin: '#8d5839', hair: '#1b141a', hairStyle: 'afro', outfit: '#18181b', accessory: 'acc_chain' },
  },
  {
    id: 'luna',
    name: 'DJ Luna',
    genre: 'electronic',
    hourlyRate: 620,
    hypeBonus: 80,
    passiveLabel: 'Viral Chance +10%',
    passiveType: 'viral',
    passiveValue: 0.10,
    ultimateName: 'Cosmic Drop',
    ultimateDesc: 'Galaxy hologram stage & 15s cosmic crowd choreography.',
    color: '#a855f7',
    avatar: { skin: '#e8b99c', hair: '#00f0ff', hairStyle: 'bob', outfit: '#4c1d95', accessory: 'acc_headphones' },
  },
  {
    id: 'zenith',
    name: 'DJ Zenith',
    genre: 'progressive',
    hourlyRate: 820,
    hypeBonus: 115,
    passiveLabel: 'Combo Duration +25%',
    passiveType: 'combo',
    passiveValue: 0.25,
    ultimateName: 'Time Synchronization',
    ultimateDesc: 'Widens dance timing & doubles Dance Combo payouts for 15s.',
    color: '#38bdf8',
    avatar: { skin: '#b57b56', hair: '#e5e7eb', hairStyle: 'short', outfit: '#0f172a', accessory: 'acc_shades' },
  },
  {
    id: 'aurora',
    name: 'DJ Aurora',
    genre: 'house',
    multiGenre: true,
    hourlyRate: 1100,
    hypeBonus: 160,
    passiveLabel: 'All-Genre Harmony',
    passiveType: 'multiGenre',
    passiveValue: 1,
    ultimateName: 'Aurora Festival',
    ultimateDesc: 'Unites all music tastes & invites 4 festival guests for 15s.',
    color: '#39ff14',
    avatar: { skin: '#f6d5c1', hair: '#c89b3c', hairStyle: 'ponytail', outfit: '#065f46', accessory: 'acc_crown' },
  },
];

export const DJ_MAP = new Map(PRO_DJS.map((d) => [d.id, d]));

export function getDefaultDjState() {
  return {
    activeDjId: null,
    shiftRemaining: 0, // seconds remaining on current hourly booking
    hiredDjIds: [],
    gauge: 0, // 0..100
    xp: 0,
    skills: {
      performance: 0,
      popularity: 0,
      technical: 0,
    },
  };
}

export class DJManager {
  constructor(app) {
    this.app = app;
    this.ultimateTimer = 0;
    this.ultimateCooldown = 0;
    this.activeUltimateId = null;
    this.lastGaugeTick = 0;
  }

  getState() {
    if (!this.app.state.dj) this.app.state.dj = getDefaultDjState();
    return this.app.state.dj;
  }

  getActiveDj() {
    const st = this.getState();
    if (!st.activeDjId || (st.shiftRemaining || 0) <= 0) return null;
    return DJ_MAP.get(st.activeDjId) || null;
  }

  getHypeBonus() {
    const dj = this.getActiveDj();
    return dj ? dj.hypeBonus : 0;
  }

  isUltimateActive() {
    return this.ultimateTimer > 0;
  }

  getTipMultiplier() {
    let mult = 1;
    const dj = this.getActiveDj();
    if (dj && dj.passiveType === 'tips') mult += dj.passiveValue;
    if (this.isUltimateActive() && this.activeUltimateId === 'kairo') mult *= 2;
    return mult;
  }

  getDanceSpeedMultiplier() {
    let mult = 1;
    const dj = this.getActiveDj();
    if (dj && dj.passiveType === 'danceSpeed') mult += dj.passiveValue;
    if (this.isUltimateActive() && (this.activeUltimateId === 'vexa' || this.activeUltimateId === 'luna')) mult *= 1.35;
    return mult;
  }

  getComboMultiplier() {
    const st = this.getState();
    let mult = 1 + (st.skills.performance || 0) * 0.15;
    if (this.isUltimateActive() && this.activeUltimateId === 'zenith') mult *= 2;
    return mult;
  }

  hireForHour(djId) {
    const def = DJ_MAP.get(djId);
    if (!def) return false;
    const st = this.getState();

    if (this.app.state.cash < def.hourlyRate) {
      this.app.audio.sfxError();
      this.app.showToast(`Need $${def.hourlyRate.toLocaleString()} to book ${def.name} for 1 hr.`, 'toast-error');
      return false;
    }

    this.app.state.cash -= def.hourlyRate;
    if (this.app.recordExpense) this.app.recordExpense(def.hourlyRate, 'djFees');

    if (st.activeDjId === djId && (st.shiftRemaining || 0) > 0) {
      st.shiftRemaining = Math.min(DJ_MAX_SHIFT_SEC, st.shiftRemaining + DJ_SHIFT_HOUR_SEC);
      this.app.showToast(`Extended ${def.name} by +1 hr! (+${def.hypeBonus} Hype)`, 'toast-cyan', 2600);
    } else {
      st.activeDjId = djId;
      st.shiftRemaining = DJ_SHIFT_HOUR_SEC;
      this.app.showToast(`Booked ${def.name} for 1 hr! (+${def.hypeBonus} Hype, ${def.passiveLabel})`, 'toast-cyan', 2800);
    }

    if (!st.hiredDjIds.includes(djId)) st.hiredDjIds.push(djId);
    this.app.state.currentGenre = def.genre;
    this.app.audio.setGenre(def.genre);
    this.app.audio.sfxCash();
    this.app.build?.recomputeStats();
    this.app.updateHud();
    this.app.storage.save(true);
    return true;
  }

  // Backward-compatible alias
  hireOrActivate(djId) {
    return this.hireForHour(djId);
  }

  upgradeSkill(branch) {
    const st = this.getState();
    if (!['performance', 'popularity', 'technical'].includes(branch)) return false;
    const cur = st.skills[branch] || 0;
    if (cur >= 3) return false;
    const xpCost = (cur + 1) * 50;
    if ((st.xp || 0) < xpCost) {
      this.app.audio.sfxError();
      this.app.showToast(`Need ${xpCost} DJ XP to upgrade ${branch}.`, 'toast-error');
      return false;
    }
    st.xp -= xpCost;
    st.skills[branch] = cur + 1;
    this.app.audio.sfxLevelUp();
    this.app.showToast(`DJ ${branch.toUpperCase()} upgraded to Lv ${cur + 1}!`, 'toast-gold', 2400);
    this.app.storage.save(true);
    return true;
  }

  addGauge(amount, source = 'action') {
    const st = this.getState();
    const now = Date.now();
    if (source === 'tap' && now - this.lastGaugeTick < 1500) return;
    this.lastGaugeTick = now;
    st.gauge = Math.min(100, (st.gauge || 0) + amount);
    st.xp = (st.xp || 0) + Math.max(2, Math.round(amount * 0.6));
  }

  triggerUltimate() {
    const dj = this.getActiveDj();
    if (!dj) {
      this.app.showToast('Book a Pro DJ first to use Signature Ultimates!', 'toast-gold');
      return false;
    }
    const st = this.getState();
    if (this.ultimateTimer > 0 || this.ultimateCooldown > 0) return false;
    if ((st.gauge || 0) < 100) {
      this.app.audio.sfxError();
      this.app.showToast(`Ultimate Gauge is ${Math.floor(st.gauge || 0)}/100.`, 'toast-error');
      return false;
    }

    st.gauge = 0;
    this.ultimateTimer = 15;
    const techRed = (st.skills.technical || 0) * 5;
    this.ultimateCooldown = Math.max(20, 40 - techRed);
    this.activeUltimateId = dj.id;

    this.app.audio.sfxHypeDrop();
    this.app.particles.spawnConfetti(6.5, 6.5, 48);
    this.app.particles.spawnFloatingText(6.5, 6.5, `★ ${dj.ultimateName.toUpperCase()}!`, dj.color, -76);
    this.app.showToast(`${dj.name} triggered ${dj.ultimateName}! (${dj.ultimateDesc})`, 'toast-magenta', 3800);

    if (dj.id === 'raka') {
      this.app.crowd.patrons.forEach((p) => { p.happiness = Math.min(100, p.happiness + 25); });
    } else if (dj.id === 'aurora') {
      this.app.crowd.spawnGroup(4, 'regular');
    }
    this.app.storage.save(true);
    return true;
  }

  update(dt) {
    const st = this.getState();
    if (st.activeDjId && (st.shiftRemaining || 0) > 0) {
      st.shiftRemaining = Math.max(0, st.shiftRemaining - dt);
      if (st.shiftRemaining === 0) {
        const finished = DJ_MAP.get(st.activeDjId);
        st.activeDjId = null;
        this.app.build?.recomputeStats();
        this.app.updateHud();
        if (finished) {
          this.app.showToast(`${finished.name}'s shift ended! Re-book in DJ Deck to keep +${finished.hypeBonus} Hype.`, 'toast-gold', 3200);
        }
      }
    }

    if (this.ultimateTimer > 0) {
      this.ultimateTimer = Math.max(0, this.ultimateTimer - dt);
      if (this.ultimateTimer === 0) this.activeUltimateId = null;
    }
    if (this.ultimateCooldown > 0) {
      this.ultimateCooldown = Math.max(0, this.ultimateCooldown - dt);
    }
  }
}
