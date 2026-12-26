import { CONFIG } from './config.js';

const EVENT_DEFS = [
  {
    id: 'happy_hour',
    title: 'HAPPY HOUR',
    desc: '2x bar cash & thirstier crowd',
  },
  {
    id: 'rave_rush',
    title: 'RAVE RUSH',
    desc: '2x spawn rate, rainbow floor & +50% XP',
  },
  {
    id: 'celebrity_night',
    title: 'CELEBRITY NIGHT',
    desc: '2 Celebrities arriving with 1.5x tips',
  },
  {
    id: 'genre_craze',
    title: 'GENRE CRAZE',
    desc: 'Match DJ Deck for 2x tips!',
  },
];

export class EventManager {
  constructor(app) {
    this.app = app;
    this.activeEvent = null;
    this.timeRemaining = 0;
    this.crazeGenre = null;
    this.cooldown = this._nextCooldown();

    // Viral Boost state (from Celebrity Viral Post)
    this.viralActive = false;
    this.viralTimer = 0;
    this.viralBonusHype = 0;
    this.viralTitle = '';
    this.viralDesc = '';

    this.bannerEl = document.getElementById('event-banner');
    this.titleEl = document.getElementById('event-title');
    this.descEl = document.getElementById('event-desc');
    this.timerEl = document.getElementById('event-timer');
  }

  _nextCooldown() {
    return 90 + Math.random() * 30;
  }

  reset() {
    this.activeEvent = null;
    this.timeRemaining = 0;
    this.crazeGenre = null;
    this.cooldown = this._nextCooldown();
    this.viralActive = false;
    this.viralTimer = 0;
    this.viralBonusHype = 0;
    this.viralTitle = '';
    this.viralDesc = '';
    this._refreshBanner();
  }

  update(dt) {
    if (this.viralActive) {
      this.viralTimer -= dt;
      if (this.viralTimer <= 0) {
        this.viralActive = false;
        this.viralBonusHype = 0;
        this.app.build.recomputeStats();
        this.app.updateHud();
        this._refreshBanner();
      } else {
        this._refreshBanner();
      }
    }

    if (this.activeEvent) {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this._endEvent();
      } else if (!this.viralActive) {
        this._refreshBanner();
      }
      return;
    }

    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this.triggerRandomEvent();
    }
  }

  triggerViralBoost(celebName, followerLabel, bonusHype, duration = 30) {
    this.viralActive = true;
    this.viralTimer = duration;
    this.viralBonusHype = bonusHype;
    this.viralTitle = '🔥 VIRAL!';
    this.viralDesc = `${celebName} (${followerLabel}) posted your club! Crowd & Hype EXPLODING!`;
    this.app.state.stats.viralCount = (this.app.state.stats.viralCount || 0) + 1;
    this.app.build.recomputeStats();
    this.app.updateHud();
    this._refreshBanner();
  }

  triggerRandomEvent() {
    const def = EVENT_DEFS[Math.floor(Math.random() * EVENT_DEFS.length)];
    this.activeEvent = def;
    this.timeRemaining = 30;

    let desc = def.desc;
    if (def.id === 'genre_craze') {
      const ids = Object.keys(CONFIG.GENRES);
      this.crazeGenre = ids[Math.floor(Math.random() * ids.length)];
      desc = `Spin ${CONFIG.GENRES[this.crazeGenre].name} for 2x tips!`;
    } else {
      this.crazeGenre = null;
    }
    this.activeEventDesc = desc;

    if (def.id === 'celebrity_night') {
      this.app.crowd.spawnCelebrity();
      setTimeout(() => {
        if (!this.app.engine.isPaused && !this.app.inMainMenu) {
          this.app.crowd.spawnCelebrity();
        }
      }, 4000);
    }

    this._refreshBanner();
    this.app.showToast(`EVENT: ${def.title} — ${desc}`, 'toast-gold', 4000);
  }

  _endEvent() {
    const ended = this.activeEvent;
    this.activeEvent = null;
    this.crazeGenre = null;
    this.cooldown = this._nextCooldown();
    this._refreshBanner();
    if (ended) {
      this.app.showToast(`${ended.title} has ended.`, 'toast-magenta', 2500);
    }
  }

  _refreshBanner() {
    if (this.viralActive) {
      this.bannerEl.classList.remove('hidden');
      this.bannerEl.classList.add('is-viral');
      this.titleEl.textContent = this.viralTitle;
      this.descEl.textContent = this.viralDesc;
      this.timerEl.textContent = `${Math.max(0, Math.ceil(this.viralTimer))}s`;
    } else if (this.activeEvent) {
      this.bannerEl.classList.remove('hidden', 'is-viral');
      this.titleEl.textContent = this.activeEvent.title;
      this.descEl.textContent = this.activeEventDesc || this.activeEvent.desc;
      this.timerEl.textContent = `${Math.max(0, Math.ceil(this.timeRemaining))}s`;
    } else {
      this.bannerEl.classList.add('hidden');
      this.bannerEl.classList.remove('is-viral');
    }
  }

  isActive(id) {
    return this.activeEvent && this.activeEvent.id === id;
  }

  isViralActive() {
    return this.viralActive;
  }

  getViralHypeBonus() {
    return this.viralActive ? this.viralBonusHype : 0;
  }

  getDrinkCashMultiplier() {
    return this.isActive('happy_hour') ? 2 : 1;
  }

  getThirstRateMultiplier() {
    return this.isActive('happy_hour') ? 1.5 : 1;
  }

  getSpawnRateMultiplier() {
    let mult = this.isActive('rave_rush') ? 2 : 1;
    if (this.viralActive) mult *= 2.5;
    return mult;
  }

  getXpMultiplier() {
    return this.isActive('rave_rush') ? 1.5 : 1;
  }

  getVipTipMultiplier() {
    return this.isActive('celebrity_night') ? 1.5 : 1;
  }

  getTipMultiplier() {
    if (this.isActive('genre_craze') && this.crazeGenre === this.app.state.currentGenre) {
      return 2;
    }
    return 1;
  }
}
