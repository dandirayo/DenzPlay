import { CONFIG } from './config.js';
import { STAFF_CATALOG } from './catalog.js';
import { generateShopThumbnails, SpriteRenderer, ExternalSpriteLoader } from './assets.js';
import { ClubAudioEngine } from './audio.js';
import { GameEngine } from './engine.js';
import { Pathfinder } from './pathfinding.js';
import { ParticleSystem } from './particles.js';
import { BuildManager } from './buildMode.js';
import { CrowdManager } from './ai.js';
import { GameplayManager } from './gameplay.js';
import { ProgressionManager, xpNeededForLevel } from './progression.js';
import { MissionManager } from './missions.js';
import { EventManager } from './events.js';
import { SaveManager } from './storage.js';
import { WardrobeManager, getDefaultAvatar } from './wardrobe.js';
import { NightModeManager } from './nightMode.js';
import { OrderPipeline, IncidentManager } from './socialSystem.js';
import { DJManager, getDefaultDjState } from './djSystem.js';
import { DanceManager, getDefaultDanceState } from './danceSystem.js';
import { VenueManager, getDefaultVenueState } from './venueSystem.js';
import { APP_VERSION, CHANGELOG } from './version.js';
import { MenuBackdropRenderer } from './menuBackdrop.js';
import { LightingSystem, getDefaultVisualSettings } from './lightingSystem.js';
import { LayoutPresetManager } from './layoutPresets.js';
import { characterRenderer } from './characters/characterRenderer.js';
import { EconomyEngine, PRICING_STRATEGIES, NIGHT_PROMOS, STOCK_CONFIG } from './economySystem.js';
import { CelebrityManager, ARTIST_ROSTER, CELEBRITY_EVENTS, getFameTier, getArtistRelStage } from './celebritySystem.js';
import { DenzPlayAuth, DenzPlaySaveManager, launchMicroConfetti } from '../../../shared/denzplay-bridge.js';

class NightclubApp {
  constructor() {
    this.inMainMenu = true;
    this.newClubArmed = false;
    this.newClubTimer = null;

    this.state = this._createDefaultState();
    this.audio = new ClubAudioEngine();
    this.pathfinder = new Pathfinder(CONFIG.GRID_SIZE);
    this.particles = new ParticleSystem();
    this.storage = new SaveManager(this);
    this.wardrobe = new WardrobeManager(this);
    this.build = new BuildManager(this);
    this.crowd = new CrowdManager(this);
    this.gameplay = new GameplayManager(this);
    this.progression = new ProgressionManager(this);
    this.missions = new MissionManager(this);
    this.events = new EventManager(this);
    this.nightMode = new NightModeManager(this);
    this.orders = new OrderPipeline();
    this.incidents = new IncidentManager(this);
    this.dj = new DJManager(this);
    this.dance = new DanceManager(this);
    this.venues = new VenueManager(this);
    this.lighting = new LightingSystem(this);
    this.layoutPresets = new LayoutPresetManager(this);
    this.economy = new EconomyEngine(CONFIG.STARTING_CASH);
    this.celebrity = new CelebrityManager(this);
    this.activeBusinessTab = 'summary';
    this.activeFamousTab = 'artists';
    this.selectedPatronUid = null;
    this.engine = new GameEngine(document.getElementById('game-canvas'), this);

    this.beatNoteCooldown = 0;
    this.payrollTimer = 0;
    this.dayReportOpen = false;
    this.resetArmed = false;
    this.resetTimer = null;
    this.activeStatsTab = 'reviews';
    this.activePatchTab = 'changelog';
    this.menuSelectedIndex = 0;
    this.menuBackdrop = new MenuBackdropRenderer();

    // Generate uniform 2:1 isometric shop thumbnails via offscreen canvas & init optional external PNG sprites
    generateShopThumbnails();
    ExternalSpriteLoader.init();

    this._initClubData(true);
    this._syncVersionBadges();
    this._bindUI();
    this._bindV15Controls();
    this._bindBeatParticles();
    this._refreshMainMenu();
    this.menuBackdrop.start();
    this.updateHud();
    this.missions.checkAll();
    this.engine.start();
  }

  _syncVersionBadges() {
    const topEl = document.getElementById('menu-version-top-text');
    if (topEl) topEl.textContent = `VERSION ${APP_VERSION.full} • ${APP_VERSION.channel.toUpperCase()}`;
    const botEl = document.getElementById('menu-version-bottom');
    if (botEl) botEl.textContent = `Version ${APP_VERSION.full} • ${APP_VERSION.channel}`;
    const setEl = document.getElementById('settings-version-info');
    if (setEl) setEl.textContent = `Build: ${APP_VERSION.full} (${APP_VERSION.codename})`;
    const pnPill = document.getElementById('patch-notes-ver-pill');
    if (pnPill) pnPill.textContent = APP_VERSION.full;
  }

  _createDefaultState() {
    return {
      cash: CONFIG.STARTING_CASH,
      totalEarned: 0,
      level: CONFIG.STARTING_LEVEL,
      xp: 0,
      rating: 1.0,
      currentGenre: 'house',
      placedItems: [],
      avatar: getDefaultAvatar(),
      staffCounts: { bartender: 0, waiter: 0, bouncer: 0, promoter: 0, cleaner: 0 },
      regularMemories: {},
      artistRelations: {},
      visualSettings: getDefaultVisualSettings(),
      dj: getDefaultDjState(),
      dance: getDefaultDanceState(),
      venues: getDefaultVenueState(),
      dayNumber: 1,
      dayTime: 0,
      dayDurationBasis: CONFIG.DAY_DURATION_SEC || 600,
      simSpeed: CONFIG.TEMPO?.defaultSpeed || 1.0,
      clubOpen: false,
      night1GoalClaimed: false,
      clubTier: 1,
      dailyLedger: { grossIncome: 0, staffWages: 0, djFees: 0 },
      missionProgress: {},
      claimedMissions: [],
      famousBoard: [],
      reviews: [
        {
          author: 'Nara',
          isArtist: false,
          stars: 4,
          quote: 'Snapped a selfie by the neon floor! The bass hits hard here.',
          avatar: { skin: '#e8b99c', hair: '#ff2eb8', hairStyle: 'bob', outfit: '#00f0ff' },
          timestamp: Date.now() - 60000,
        },
        {
          author: 'Bayu',
          isArtist: false,
          stars: 5,
          quote: 'Great lounge vibes after work. Drinks came out super fast!',
          avatar: { skin: '#d19874', hair: '#1b141a', hairStyle: 'spiky', outfit: '#7c3aed' },
          timestamp: Date.now() - 30000,
        },
      ],
      stats: {
        drinksServed: 0,
        mealsServed: 0,
        vipsServed: 0,
        celebritiesServed: 0,
        viralCount: 0,
        troublemakersEjected: 0,
        hypeDropsUsed: 0,
        genreSwitches: 0,
        peakPatrons: 0,
      },
    };
  }

  _initClubData(useSaved = true) {
    const saved = useSaved ? this.storage.load() : null;
    this.state = this._createDefaultState();

    // Reset transient session timers cleanly (P1)
    if (this.gameplay) {
      this.gameplay.hypeDropTimer = 0;
      this.gameplay.hypeDropCooldown = 0;
    }
    if (this.events) this.events.reset();
    if (this.particles) this.particles.clear();
    if (this.crowd) this.crowd.reset();
    if (this.build) this.build.cancelMode();

    // P0-1: Hydrate saved club whenever a valid save exists (even if placedItems is intentionally empty!)
    if (saved && Array.isArray(saved.placedItems)) {
      this.state.cash = typeof saved.cash === 'number' ? saved.cash : CONFIG.STARTING_CASH;
      this.state.totalEarned = typeof saved.totalEarned === 'number' ? saved.totalEarned : 0;
      this.state.level = typeof saved.level === 'number' ? saved.level : 1;
      this.state.xp = typeof saved.xp === 'number' ? saved.xp : 0;
      this.state.rating = typeof saved.rating === 'number' ? saved.rating : 1.0;
      this.state.currentGenre = CONFIG.GENRES[saved.currentGenre] ? saved.currentGenre : 'house';
      this.state.staffCounts = {
        bartender: saved.staffCounts?.bartender || 0,
        waiter: saved.staffCounts?.waiter || 0,
        bouncer: saved.staffCounts?.bouncer || 0,
        promoter: saved.staffCounts?.promoter || 0,
        cleaner: saved.staffCounts?.cleaner || 0,
      };
      if (saved.regularMemories && typeof saved.regularMemories === 'object') this.state.regularMemories = saved.regularMemories;
      if (saved.artistRelations && typeof saved.artistRelations === 'object') this.state.artistRelations = saved.artistRelations;
      if (saved.socialGraph && this.crowd?.socialGraph) this.crowd.socialGraph.hydrate(saved.socialGraph);
      if (saved.visualSettings && typeof saved.visualSettings === 'object') {
        this.state.visualSettings = { ...getDefaultVisualSettings(), ...saved.visualSettings };
      }
      if (this.economy) {
        this.economy.hydrate(saved.economy || null, this.state.cash, this.state.dayNumber);
      }
      if (this.celebrity && saved.celebrity) {
        this.celebrity.hydrate(saved.celebrity);
      }
      if (saved.dj && typeof saved.dj === 'object') {
        const mergedDj = { ...getDefaultDjState(), ...saved.dj, skills: { ...getDefaultDjState().skills, ...(saved.dj.skills || {}) } };
        if (mergedDj.activeDjId && !mergedDj.shiftRemaining) mergedDj.shiftRemaining = 180;
        this.state.dj = mergedDj;
      }
      if (saved.dance && typeof saved.dance === 'object') {
        this.state.dance = { ...getDefaultDanceState(), ...saved.dance };
      }
      if (saved.venues && typeof saved.venues === 'object') {
        this.state.venues = {
          activeVenueId: saved.venues.activeVenueId || 'peron_senja',
          unlockedVenueIds: Array.isArray(saved.venues.unlockedVenueIds) ? [...new Set(['peron_senja', ...saved.venues.unlockedVenueIds])] : ['peron_senja'],
        };
      }
      this.state.dayNumber = typeof saved.dayNumber === 'number' && saved.dayNumber >= 1 ? saved.dayNumber : 1;
      this.state.dayTime = typeof saved.dayTime === 'number' && saved.dayTime >= 0 ? saved.dayTime : 0;
      this.state.dayDurationBasis = saved.dayDurationBasis || CONFIG.DAY_DURATION_SEC || 600;
      this.state.simSpeed = typeof saved.simSpeed === 'number' ? saved.simSpeed : (CONFIG.TEMPO?.defaultSpeed || 1.0);
      this.state.clubOpen = saved.clubOpen !== false; // Saved clubs resume open
      this.state.night1GoalClaimed = Boolean(saved.night1GoalClaimed);
      if (typeof saved.clubTier === 'number' && CONFIG.CLUB_TIERS[saved.clubTier]) {
        this.state.clubTier = saved.clubTier;
      } else {
        const t1 = CONFIG.CLUB_TIERS[1];
        const hasOuter = (saved.placedItems || []).some(
          (i) => i.gx < t1.minX || i.gy < t1.minY || i.gx + (i.w || 1) - 1 > t1.maxX || i.gy + (i.h || 1) - 1 > t1.maxY,
        );
        this.state.clubTier = hasOuter ? 3 : 1;
      }
      if (saved.dailyLedger && typeof saved.dailyLedger === 'object') {
        this.state.dailyLedger = {
          grossIncome: saved.dailyLedger.grossIncome || 0,
          staffWages: saved.dailyLedger.staffWages || 0,
          djFees: saved.dailyLedger.djFees || 0,
        };
      }
      this.state.missionProgress = saved.missionProgress || {};
      this.state.claimedMissions = Array.isArray(saved.claimedMissions) ? saved.claimedMissions : [];
      this.state.stats = { ...this.state.stats, ...(saved.stats || {}) };
      if (Array.isArray(saved.famousBoard)) this.state.famousBoard = saved.famousBoard;
      if (Array.isArray(saved.reviews) && saved.reviews.length > 0) this.state.reviews = saved.reviews;
      this.state.nightMode = saved.nightMode || null;

      // Backward-compatible avatar hydration
      const defAv = getDefaultAvatar();
      const sAv = saved.avatar || {};
      this.state.avatar = {
        skin: sAv.skin || defAv.skin,
        hairStyle: sAv.hairStyle || defAv.hairStyle,
        hairColor: sAv.hairColor || defAv.hairColor,
        outfit: sAv.outfit || defAv.outfit,
        accessory: sAv.accessory || defAv.accessory,
        unlockedWardrobe: Array.isArray(sAv.unlockedWardrobe)
          ? [...new Set([...defAv.unlockedWardrobe, ...sAv.unlockedWardrobe])]
          : [...defAv.unlockedWardrobe],
      };

      // Backward-compatible 4-way rotation + Single DJ Booth migration (dj_booth_pro -> Lv 4, refund duplicates)
      const hydrated = saved.placedItems
        .map((i) => {
          const rot = typeof i.rotation === 'number' ? i.rotation : (i.rotated ? 1 : 0);
          const upLv = typeof i.upgradeLevel === 'number' ? i.upgradeLevel : (i.id === 'dj_booth_pro' ? 4 : 1);
          return this.build.createInstance(i.id, i.gx, i.gy, rot, i.uid, upLv);
        })
        .filter(Boolean);

      let keptDj = null;
      const deduped = [];
      for (const item of hydrated) {
        if (item.isUniqueDjBooth) {
          if (!keptDj) {
            keptDj = item;
            deduped.push(item);
          } else if ((item.upgradeLevel || 1) > (keptDj.upgradeLevel || 1)) {
            this.state.cash += 600;
            const idx = deduped.indexOf(keptDj);
            if (idx !== -1) deduped.splice(idx, 1);
            keptDj = item;
            deduped.push(item);
          } else {
            this.state.cash += 600;
          }
        } else {
          deduped.push(item);
        }
      }
      this.state.placedItems = deduped;

      this.audio.setGenre(this.state.currentGenre);
      this.audio.setMuted(Boolean(saved.muted));
    } else {
      // Tier 1 Starter: Mini Lounge (6x6: gx 0..5, gy 2..7)
      // DJ Booth & 2 Speakers on back-right wall (gy=2, rot=0 facing dance floor);
      // Classic Bar right beside entrance door (gx=1..2, gy=7, rot=2) facing straight toward the DJ booth!
      this.state.clubTier = 1;
      const starter = [
        ['dj_booth_basic', 2, 2, 0],
        ['bar_classic', 1, 7, 2],
        ['dance_tile', 2, 4, 0],
        ['dance_tile', 3, 4, 0],
        ['dance_tile', 2, 5, 0],
        ['dance_tile', 3, 5, 0],
        ['speaker_stack', 1, 2, 0],
        ['speaker_stack', 4, 2, 0],
      ];
      this.state.placedItems = starter.map(([id, gx, gy, rot]) => this.build.createInstance(id, gx, gy, rot));
      this.audio.setGenre('house');
    }

    this.crowd.patrons = [];
    this.build.recomputeStats();
    this.pathfinder.rebuildGrid(this.state.placedItems);
    this.crowd.initOwner();
    this.crowd.syncStaffFromState();
  }

  _refreshMainMenu() {
    const summary = this.storage.getSaveSummary();
    const contBtn = document.getElementById('btn-menu-continue');
    const metaEl = document.getElementById('menu-continue-meta');
    const venueName = this.venues ? this.venues.getActiveVenue().name : 'Peron Senja';
    if (summary) {
      contBtn.classList.remove('hidden');
      metaEl.textContent = `LV ${summary.level} • $${Math.floor(summary.cash).toLocaleString()} • ${venueName}`;
    } else {
      contBtn.classList.add('hidden');
    }
    const pauseTitle = document.getElementById('pause-title');
    if (pauseTitle) pauseTitle.textContent = venueName ? `CLUB MANIA • ${venueName.toUpperCase()}` : 'CLUB MANIA';
    this._setMenuSelection(0);
  }

  _getVisibleMenuItems() {
    return [...document.querySelectorAll('#main-menu-overlay .cm-menu-item')].filter(
      (el) => !el.classList.contains('hidden')
    );
  }

  _setMenuSelection(index) {
    const items = this._getVisibleMenuItems();
    if (!items.length) return;
    const clamped = ((index % items.length) + items.length) % items.length;
    this.menuSelectedIndex = clamped;
    items.forEach((el, i) => {
      el.classList.toggle('is-selected', i === clamped);
    });
  }

  _hasOpenModalOverMenu() {
    return [...document.querySelectorAll('.modal-backdrop')].some(
      (m) => !m.classList.contains('hidden')
    );
  }

  _enterClub() {
    this.inMainMenu = false;
    this.setPaused(false);
    this.menuBackdrop.stop();
    document.getElementById('main-menu-overlay').classList.add('hidden');
    this.audio.init();
    this.audio.setPaused(false);
    this.audio.sfxHypeDrop();
    this.engine.fitCameraToViewport(true);
    this.updateHud();
    this.showToast('Doors are open! Tap floor tiles to walk your Owner Avatar.', 'toast-green', 3400);
  }

  _openPatchNotesModal() {
    const modal = document.getElementById('modal-patch-notes');
    if (!modal) return;
    this._renderPatchNotesModal();
    modal.classList.remove('hidden');
    this.audio.sfxClick();
  }

  _renderPatchNotesModal() {
    const body = document.getElementById('patch-notes-body');
    if (!body) return;
    body.innerHTML = '';

    if (this.activePatchTab === 'changelog') {
      const wrap = document.createElement('div');
      wrap.className = 'stack-list';
      for (const entry of CHANGELOG) {
        const card = document.createElement('div');
        card.className = 'patch-card';
        card.innerHTML = `
          <div class="patch-card-head">
            <span class="patch-ver">${entry.version} &mdash; ${entry.title}</span>
            <span class="patch-date">${entry.date}</span>
          </div>
          <ul class="patch-list">${entry.highlights.map((h) => `<li>${h}</li>`).join('')}</ul>
        `;
        wrap.appendChild(card);
      }
      body.appendChild(wrap);
      return;
    }

    // Club Reviews & Famous Board preview from saved state
    const reviews = this.state.reviews || [];
    const famous = this.state.famousBoard || [];
    const summaryStrip = document.createElement('div');
    summaryStrip.className = 'stats-strip';
    summaryStrip.innerHTML = `
      <span>Club Rating: <strong>★ ${(this.state.rating || 1).toFixed(1)}</strong></span>
      <span>Famous Stars: <strong>${famous.length}</strong></span>
      <span>Guest Reviews: <strong>${reviews.length}</strong></span>
    `;
    body.appendChild(summaryStrip);

    const list = document.createElement('div');
    list.className = 'stack-list';
    if (!reviews.length) {
      list.innerHTML = '<p class="modal-hint">No club reviews yet — open your doors and host guests!</p>';
    } else {
      for (const rev of reviews.slice(0, 8)) {
        const card = document.createElement('div');
        card.className = `list-card${rev.isArtist ? ' ready' : ''}`;
        card.innerHTML = `
          <div class="list-card-info">
            <div class="list-card-title">${rev.author} <span class="review-stars">${'★'.repeat(rev.stars || 5)}</span></div>
            <div class="list-card-sub">&ldquo;${rev.quote}&rdquo;</div>
          </div>
        `;
        list.appendChild(card);
      }
    }
    body.appendChild(list);
  }

  setPaused(paused) {
    this.engine.isPaused = Boolean(paused);
    this.audio.setPaused(this.engine.isPaused);
    document.getElementById('pause-overlay').classList.toggle('hidden', !this.engine.isPaused);
  }

  _bindBeatParticles() {
    this.audio.onBeat(() => {
      if (this.engine.isPaused || this.beatNoteCooldown > 0) return;
      this.beatNoteCooldown = 0.25;
      const genreColor = (CONFIG.GENRES[this.state.currentGenre] || CONFIG.GENRES.house).color;
      for (const item of this.state.placedItems) {
        if (item.id === 'dj_booth_basic' || item.id === 'dj_booth_pro' || item.id === 'speaker_stack') {
          if (Math.random() < 0.65) {
            this.particles.spawnBeatNote(item.gx + item.w / 2, item.gy + item.h / 2, genreColor);
          }
        }
      }
    });
  }

  _bindUI() {
    // Main Menu buttons
    document.getElementById('btn-menu-continue').addEventListener('click', () => {
      this._initClubData(true);
      this._enterClub();
      if (this.state.nightMode && this.state.nightMode.active) {
        this.nightMode.restoreFromSave(this.state.nightMode);
      }
    });

    document.getElementById('btn-menu-night')?.addEventListener('click', () => {
      this._initClubData(this.storage.hasSave());
      this._enterClub();
      this.nightMode.openPrep();
    });

    // Dynamic #hud-top height tracking via ResizeObserver (Phase 5.1 §3)
    const hudTop = document.getElementById('hud-top');
    if (hudTop && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const h = Math.ceil(entry.target.getBoundingClientRect().height);
          document.documentElement.style.setProperty('--hud-top-actual', `${h}px`);
        }
      });
      ro.observe(hudTop);
    }

    // Prevent timer/audio bursts when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.inMainMenu && !this.engine.isPaused) {
        this.setPaused(true);
      }
    });

    const newClubBtn = document.getElementById('btn-menu-new');
    const newClubLabel = newClubBtn.querySelector('.cm-item-label') || newClubBtn;
    newClubBtn.addEventListener('click', () => {
      if (this.storage.hasSave() && !this.newClubArmed) {
        this.newClubArmed = true;
        newClubLabel.textContent = 'CONFIRM NEW CLUB? (OVERWRITES SAVE)';
        this.newClubTimer = setTimeout(() => {
          this.newClubArmed = false;
          newClubLabel.textContent = 'NEW GAME';
        }, 4000);
        return;
      }
      clearTimeout(this.newClubTimer);
      this.newClubArmed = false;
      newClubLabel.textContent = 'NEW GAME';
      this.storage.clear();
      this._initClubData(false);
      this.storage.save(true);
      this._enterClub();
    });

    document.getElementById('btn-menu-wardrobe')?.addEventListener('click', () => {
      this.wardrobe.open();
    });

    document.getElementById('btn-menu-multiplayer')?.addEventListener('click', () => {
      this.audio.sfxClick();
      this.showToast('Multiplayer & Async Friends coming in v2.0!', 'toast-gold', 3000);
    });

    document.getElementById('btn-menu-settings').addEventListener('click', () => {
      document.getElementById('modal-settings').classList.remove('hidden');
      this.audio.sfxClick();
    });

    document.getElementById('btn-menu-reviews')?.addEventListener('click', () => {
      this._openPatchNotesModal();
    });

    document.querySelectorAll('#patch-notes-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activePatchTab = btn.dataset.ptab;
        document.querySelectorAll('#patch-notes-tabs .tab-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        this._renderPatchNotesModal();
        this.audio.sfxClick();
      });
    });

    // Hover / Focus sync for Main Menu [ ▸ ] selector brackets
    document.querySelectorAll('#main-menu-overlay .cm-menu-item').forEach((item) => {
      const syncSelect = () => {
        const visible = this._getVisibleMenuItems();
        const idx = visible.indexOf(item);
        if (idx !== -1) this._setMenuSelection(idx);
      };
      item.addEventListener('pointerenter', syncSelect);
      item.addEventListener('focus', syncSelect);
    });

    // Full Keyboard Navigation for Main Menu (↑/↓ Navigate, Enter Select, Esc Back)
    window.addEventListener('keydown', (e) => {
      if (!this.inMainMenu) return;
      if (this._hasOpenModalOverMenu()) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeAllOverlays();
          this.audio.sfxClick();
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._setMenuSelection(this.menuSelectedIndex + 1);
        this.audio.sfxClick();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._setMenuSelection(this.menuSelectedIndex - 1);
        this.audio.sfxClick();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const items = this._getVisibleMenuItems();
        const active = items[this.menuSelectedIndex];
        if (active) active.click();
      }
    });

    // Pause button & Pause Menu
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (this.inMainMenu) return;
      this.closeAllOverlays();
      this.setPaused(!this.engine.isPaused);
    });

    document.getElementById('btn-pause-resume').addEventListener('click', () => {
      this.setPaused(false);
    });

    document.getElementById('btn-pause-save').addEventListener('click', () => {
      this.storage.save(false);
    });

    document.getElementById('btn-pause-wardrobe').addEventListener('click', () => {
      document.getElementById('pause-overlay').classList.add('hidden');
      this.wardrobe.open();
    });

    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      document.getElementById('pause-overlay').classList.add('hidden');
      document.getElementById('modal-settings').classList.remove('hidden');
    });

    const handleExitToDenzPlay = () => {
      if (!this.inMainMenu) {
        this.storage.save(true);
      }
      this.showToast('Saving... → Returning to DenzPlay', 'toast-cyan', 1600);
      const summary = DenzPlaySaveManager.getSummary('club-mania');
      setTimeout(() => {
        DenzPlaySaveManager.requestExitToPortal('club-mania', summary, '../../games');
      }, 240);
    };

    document.getElementById('btn-pause-exit-denzplay')?.addEventListener('click', handleExitToDenzPlay);
    document.getElementById('btn-exit-denzplay')?.addEventListener('click', handleExitToDenzPlay);
    document.getElementById('btn-hud-save')?.addEventListener('click', () => {
      if (this.inMainMenu) {
        this.showToast('Enter your club first before saving.', 'toast-gold', 2200);
        return;
      }
      this.audio.sfxClick();
      this.storage.save(false);
    });

    // Save automatically on tab hide / window close when active in club
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.inMainMenu) {
        this.storage.save(true);
      }
    });
    window.addEventListener('beforeunload', () => {
      if (!this.inMainMenu) {
        this.storage.save(true);
      }
    });

    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      this.storage.save(true);
      this.setPaused(false);
      this.audio.setPaused(true);
      this.closeAllOverlays();
      this.build.cancelMode();
      this.inMainMenu = true;
      this._refreshMainMenu();
      document.getElementById('main-menu-overlay').classList.remove('hidden');
      this.menuBackdrop.start();
    });

    // Expand Club button (HUD + Build Edit bar)
    document.getElementById('btn-expand-club')?.addEventListener('click', () => this.openExpandModal());
    document.getElementById('btn-edit-expand')?.addEventListener('click', () => this.openExpandModal());

    // Demo Mode initialization (5-min / Day 1 / LV 2 gate for unauthenticated visitors)
    this.demoDurationSec = 300;
    this.demoRemainingSec = 300;
    this.demoGateTriggered = false;
    this.isDemoMode = !DenzPlayAuth.getCurrentUser();
    this._syncDemoHud();

    const triggerAuthFromDemo = (mode) => {
      const data = this.storage.serialize();
      const summary = this.storage.buildDenzPlaySummary(data);
      DenzPlaySaveManager.saveDemoTemp('club-mania', { state: data, summary, version: APP_VERSION.semver });
      try {
        if (window.self !== window.top && window.parent) {
          window.parent.postMessage({ type: 'DENZPLAY_DEMO_GATE_AUTH', mode, gameId: 'club-mania', summary }, '*');
          return;
        }
      } catch { /* fallback below */ }
      window.location.href = `../../${mode}`;
    };

    document.getElementById('btn-demo-login')?.addEventListener('click', () => triggerAuthFromDemo('login'));
    document.getElementById('btn-demo-register')?.addEventListener('click', () => triggerAuthFromDemo('register'));

    const unlockFromAuth = () => {
      if (!DenzPlayAuth.getCurrentUser()) return;
      this.isDemoMode = false;
      this.demoGateTriggered = false;
      document.getElementById('modal-demo-gate')?.classList.add('hidden');
      this._syncDemoHud();
      this.storage.save(true);
      this.engine.isPaused = false;
      this.audio.setPaused(false);
      launchMicroConfetti({ count: 32 });
      this.showToast('Akun terhubung! Progres demo tersimpan — main tanpa batas!', 'toast-green', 3400);
    };

    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'DENZPLAY_AUTH_UNLOCKED') {
        unlockFromAuth();
      }
    });
    window.addEventListener('storage', () => {
      if (this.isDemoMode && DenzPlayAuth.getCurrentUser()) {
        unlockFromAuth();
      }
    });

    // Top controls
    const muteBtn = document.getElementById('btn-mute');
    muteBtn.classList.toggle('is-muted', this.audio.muted);
    muteBtn.addEventListener('click', () => {
      this.audio.init();
      const muted = this.audio.toggleMute();
      muteBtn.classList.toggle('is-muted', muted);
      this.storage.save();
    });
    document.getElementById('btn-zoom-in').addEventListener('click', () => this.engine.zoomBy(0.15));
    document.getElementById('btn-zoom-out').addEventListener('click', () => this.engine.zoomBy(-0.15));
    document.getElementById('btn-center-view')?.addEventListener('click', () => {
      this.engine.fitCameraToViewport(true);
      this.audio.sfxClick();
    });
    document.getElementById('btn-settings').addEventListener('click', () => {
      const open = document.getElementById('modal-settings').classList.contains('hidden');
      this.closeAllOverlays();
      if (open) {
        document.getElementById('modal-settings').classList.remove('hidden');
        this.audio.sfxClick();
      }
    });

    // Club Statistics & Active Boosts pill click
    const statsPill = document.getElementById('btn-stats-pill');
    if (statsPill) {
      const openStats = () => {
        if (this.inMainMenu) return;
        this.closeAllOverlays();
        this.renderStatsModal();
        document.getElementById('modal-stats')?.classList.remove('hidden');
        this.audio.sfxClick();
      };
      statsPill.addEventListener('click', openStats);
      statsPill.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openStats(); }
      });
    }

    document.querySelectorAll('#stats-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeStatsTab = btn.dataset.stab;
        document.querySelectorAll('#stats-tabs .tab-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        this.renderStatsModal();
        this.audio.sfxClick();
      });
    });

    // Day Report Next Day button
    document.getElementById('btn-day-next')?.addEventListener('click', () => {
      document.getElementById('modal-day-summary')?.classList.add('hidden');
      this.dayReportOpen = false;
      this.state.dayNumber += 1;
      this.state.dayTime = 0;
      this.state.dailyLedger = { grossIncome: 0, staffWages: 0, djFees: 0 };
      this.setPaused(false);
      this.updateHud();
      this.storage.save(true);
      this.showToast(`Day ${this.state.dayNumber} started! Keep the crowd hyped!`, 'toast-cyan', 2600);
    });

    // Dance Collection & Battle buttons (Phase 9)
    document.getElementById('btn-follow-dance')?.addEventListener('click', () => {
      document.getElementById('modal-dance')?.classList.add('hidden');
      this.dance.startFollowMyDance();
    });
    document.getElementById('btn-start-battle')?.addEventListener('click', () => {
      this.gameplay.openDanceBattle();
    });
    document.querySelectorAll('.battle-pad').forEach((pad) => {
      pad.addEventListener('click', () => {
        const res = this.dance.submitBattleTap(Number(pad.dataset.zone));
        if (!res) return;
        if (res.finished) {
          document.getElementById('modal-dance-battle')?.classList.add('hidden');
        } else {
          this.gameplay._highlightBattlePad(res.expected, res.step, res.score);
        }
      });
    });

    // Bottom dock
    document.getElementById('btn-shop').addEventListener('click', () => this.build.toggleShop());
    document.getElementById('btn-edit').addEventListener('click', () => this.build.toggleEditMode());
    document.getElementById('btn-dj').addEventListener('click', () => this.gameplay.openDjModal());
    document.getElementById('btn-wardrobe').addEventListener('click', () => this.wardrobe.open());
    document.getElementById('btn-staff').addEventListener('click', () => this.gameplay.openStaffModal());
    document.getElementById('btn-venues')?.addEventListener('click', () => this.gameplay.openVenuesModal());
    document.getElementById('btn-goals').addEventListener('click', () => {
      this.closeAllOverlays();
      this.missions.render();
      document.getElementById('modal-goals').classList.remove('hidden');
      this.audio.sfxClick();
    });

    // Close buttons & backdrop light dismiss
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close)?.classList.add('hidden');
        if (this.engine.isPaused && !this.inMainMenu) {
          document.getElementById('pause-overlay').classList.remove('hidden');
        }
        this.audio.sfxClick();
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      if (backdrop.id === 'pause-overlay') return;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          backdrop.classList.add('hidden');
          if (this.engine.isPaused && !this.inMainMenu) {
            document.getElementById('pause-overlay').classList.remove('hidden');
          }
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.engine.isPaused && !this.inMainMenu) {
          this.setPaused(false);
          return;
        }
        this.closeAllOverlays();
        if (this.build.mode !== 'NORMAL') this.build.cancelMode();
      }
    });

    // Settings actions
    document.getElementById('btn-save-now').addEventListener('click', () => {
      if (this.inMainMenu) {
        this.showToast('Enter your club first before saving.', 'toast-gold', 2400);
        return;
      }
      this.storage.save(false);
    });

    const fpsBtn = document.getElementById('btn-toggle-fps');
    fpsBtn.addEventListener('click', () => {
      this.engine.showFps = !this.engine.showFps;
      this.engine.fpsEl.classList.toggle('hidden', !this.engine.showFps);
      fpsBtn.textContent = `FPS: ${this.engine.showFps ? 'ON' : 'OFF'}`;
    });

    const jsonArea = document.getElementById('save-json-area');
    document.getElementById('btn-export-save').addEventListener('click', async () => {
      const json = this.storage.exportJson();
      jsonArea.value = json;
      try {
        await navigator.clipboard.writeText(json);
        this.showToast('Save JSON copied to clipboard.', 'toast-green', 2200);
      } catch {
        this.showToast('Save JSON generated — copy it from the box.', 'toast-cyan', 2600);
      }
    });

    document.getElementById('btn-import-save').addEventListener('click', () => {
      try {
        this.storage.importJson(jsonArea.value.trim());
        this.showToast('Save imported! Reloading club...', 'toast-green', 1500);
        setTimeout(() => window.location.reload(), 600);
      } catch {
        this.audio.sfxError();
        this.showToast('Invalid save JSON — check and try again.', 'toast-error');
      }
    });

    const resetBtn = document.getElementById('btn-reset-club');
    resetBtn.addEventListener('click', () => {
      if (!this.resetArmed) {
        this.resetArmed = true;
        resetBtn.textContent = 'CONFIRM RESET?';
        this.resetTimer = setTimeout(() => {
          this.resetArmed = false;
          resetBtn.textContent = 'RESET CLUB';
        }, 4000);
        return;
      }
      clearTimeout(this.resetTimer);
      this.storage.clear();
      window.location.reload();
    });
  }

  recordNpcReview(p) {
    const names = ['Nara', 'Bayu', 'Sela', 'Reno', 'Kiki', 'Milo', 'Tessa', 'Dika', 'Lina', 'Vino'];
    const name = names[Math.floor(Math.random() * names.length)];
    const stars = p.happiness >= 85 ? 5 : p.happiness >= 65 ? 4 : p.happiness >= 45 ? 3 : 2;
    const goodQuotes = [
      'Dance combo on the LED floor was unreal! Took a selfie with my crew.',
      'Love the plush seats and music transitions tonight!',
      'Best late-night spot in town. Already sharing this photo!',
      'Cocktails and dining service hit the spot!',
    ];
    const midQuotes = [
      'Nice lighting and music, though the floor got a little wild.',
      'Pretty solid club! Would come back with friends.',
    ];
    const quote = stars >= 4
      ? goodQuotes[Math.floor(Math.random() * goodQuotes.length)]
      : midQuotes[Math.floor(Math.random() * midQuotes.length)];

    this.state.reviews.unshift({
      author: name,
      isArtist: false,
      stars,
      quote,
      avatar: { skin: p.skin, hair: p.hair, hairStyle: p.hairStyle, outfit: p.outfit },
      timestamp: Date.now(),
    });
    if (this.state.reviews.length > 20) this.state.reviews.length = 20;
  }

  recordCelebrityVisit(p) {
    const stars = p.isMillion ? 5 : (this.state.rating >= 3.0 ? 5 : 4);
    const quote = p.isMillion
      ? `INSANE night! Dropped a story to my ${p.followerLabel} fans — this club is legendary!`
      : `Loved the VIP service here! Shoutout to my ${p.followerLabel} followers!`;
    const entry = {
      name: p.celebName || 'VIP Star',
      followerLabel: p.followerLabel || '100K',
      followers: p.followers || 100000,
      isMillion: Boolean(p.isMillion),
      stars,
      quote,
      avatar: { skin: p.skin, hair: p.hair, hairStyle: p.hairStyle, outfit: p.outfit },
      timestamp: Date.now(),
    };
    this.state.famousBoard.unshift(entry);
    if (this.state.famousBoard.length > 20) this.state.famousBoard.length = 20;

    this.state.reviews.unshift({
      author: entry.name,
      followerLabel: entry.followerLabel,
      isArtist: true,
      isMillion: entry.isMillion,
      stars,
      quote,
      avatar: entry.avatar,
      timestamp: entry.timestamp,
    });
    if (this.state.reviews.length > 20) this.state.reviews.length = 20;
    this.storage.save(true);
  }

  renderStatsModal() {
    const body = document.getElementById('stats-modal-body');
    if (!body) return;
    const s = this.state;
    const st = s.stats || {};
    const pill = document.getElementById('stats-rating-pill');
    if (pill) pill.textContent = `★ ${s.rating.toFixed(1)}`;

    body.innerHTML = '';

    if (this.activeStatsTab === 'reviews') {
      const list = document.createElement('div');
      list.className = 'stack-list';
      const reviews = s.reviews || [];
      if (reviews.length === 0) {
        list.innerHTML = `<p class="modal-hint">No guest reviews yet — keep serving guests and Celebrities!</p>`;
      }
      for (const rev of reviews) {
        const card = document.createElement('div');
        card.className = `review-card${rev.isMillion ? ' is-million' : rev.isArtist ? ' is-artist' : ''}`;

        const polaroid = document.createElement('div');
        polaroid.className = 'selfie-polaroid';
        const c = document.createElement('canvas');
        c.width = 72;
        c.height = 72;
        SpriteRenderer.renderSelfiePortrait(c, rev.avatar || {}, Boolean(rev.isArtist));
        polaroid.appendChild(c);

        const starStr = '★'.repeat(rev.stars || 4) + '☆'.repeat(5 - (rev.stars || 4));
        const badges = [];
        if (rev.isMillion) badges.push(`<span class="tag-rare">ULTRA RARE ${rev.followerLabel}</span>`);
        else if (rev.isArtist) badges.push(`<span class="tag-artist">ARTIST ★ ${rev.followerLabel}</span>`);

        const meta = document.createElement('div');
        meta.className = 'review-meta';
        meta.innerHTML = `
          <div class="review-head">
            <span class="review-author">${rev.author}</span>
            <span class="review-stars">${starStr}</span>
            ${badges.join('')}
          </div>
          <p class="review-text">"${rev.quote}"</p>
        `;

        card.appendChild(polaroid);
        card.appendChild(meta);
        list.appendChild(card);
      }
      body.appendChild(list);
      return;
    }

    if (this.activeStatsTab === 'famous') {
      const list = document.createElement('div');
      list.className = 'stack-list';
      const board = s.famousBoard || [];
      if (board.length === 0) {
        list.innerHTML = `<p class="modal-hint">No Celebrities on your Famous Board yet! Reach Hype 40+ &amp; place a VIP Booth, then tap Celebrities when they visit. (1M+ Mega Stars are ultra rare at 3.5+ Stars!)</p>`;
      }
      for (const star of board) {
        const card = document.createElement('div');
        card.className = `review-card${star.isMillion ? ' is-million' : ' is-artist'}`;
        const polaroid = document.createElement('div');
        polaroid.className = 'selfie-polaroid';
        const c = document.createElement('canvas');
        c.width = 72;
        c.height = 72;
        SpriteRenderer.renderSelfiePortrait(c, star.avatar || {}, true);
        polaroid.appendChild(c);

        const starStr = '★'.repeat(star.stars || 5);
        const meta = document.createElement('div');
        meta.className = 'review-meta';
        meta.innerHTML = `
          <div class="review-head">
            <span class="review-author">${star.name}</span>
            <span class="review-stars">${starStr}</span>
            <span class="${star.isMillion ? 'tag-rare' : 'tag-artist'}">${star.isMillion ? 'MEGA ' : ''}${star.followerLabel} Followers</span>
          </div>
          <p class="review-text">"${star.quote}"</p>
        `;
        card.appendChild(polaroid);
        card.appendChild(meta);
        list.appendChild(card);
      }
      body.appendChild(list);
      return;
    }

    // Stats & Boosts tab
    const viralActive = this.events.isViralActive();
    const viralBonus = this.events.getViralHypeBonus();
    const viralSec = Math.max(0, Math.ceil(this.events.viralTimer || 0));
    const activeEvent = this.events.activeEvent;
    const hypeDrop = this.gameplay.isHypeDropActive();
    const outfit = this.wardrobe.getActiveOutfit();

    body.innerHTML = `
      <div class="recap-grid">
        <div class="recap-stat"><span>Total Revenue</span><strong>$${Math.floor(s.totalEarned).toLocaleString()}</strong></div>
        <div class="recap-stat"><span>Total Hype</span><strong>${this.build.totalHype} (Base ${this.build.baseHype}${viralBonus ? ` + ${viralBonus} Viral` : ''})</strong></div>
        <div class="recap-stat"><span>Drinks Served</span><strong>${st.drinksServed || 0}</strong></div>
        <div class="recap-stat"><span>Meals Served</span><strong>${st.mealsServed || 0}</strong></div>
        <div class="recap-stat"><span>Celebrities Served</span><strong>${st.celebritiesServed || 0}</strong></div>
        <div class="recap-stat"><span>Viral Boosts Triggered</span><strong>${st.viralCount || 0}</strong></div>
        <div class="recap-stat"><span>Troublemakers Ejected</span><strong>${st.troublemakersEjected || 0}</strong></div>
        <div class="recap-stat"><span>Peak Patrons</span><strong>${st.peakPatrons || 0} / ${this.build.totalCapacity}</strong></div>
      </div>
      <div class="stats-strip">
        <span>Viral Boost: <strong>${viralActive ? `ACTIVE (+${viralBonus} Hype, 2.5x Spawn, ${viralSec}s)` : 'Inactive (Tap a Celebrity!)'}</strong></span>
        <span>Club Event: <strong>${activeEvent ? `${activeEvent.title} (${Math.ceil(this.events.timeRemaining)}s)` : 'None'}</strong></span>
        <span>DJ Hype Drop: <strong>${hypeDrop ? `ACTIVE (${Math.ceil(this.gameplay.hypeDropTimer)}s)` : 'Ready / Cooldown'}</strong></span>
        <span>Outfit Perk: <strong>${outfit.name} (${outfit.perkLabel})</strong></span>
        <span>Variety Bonus: <strong>${this.build.hasVarietyBonus ? '+15% Hype ACTIVE' : 'Need DJ + Bar + Sofa + 4 Tiles'}</strong></span>
      </div>
      <div class="stats-strip">
        <span>Bartenders: <strong>${s.staffCounts.bartender || 0}/6</strong></span>
        <span>Waiters: <strong>${s.staffCounts.waiter || 0}/6</strong></span>
        <span>Bouncers: <strong>${s.staffCounts.bouncer || 0}/5</strong></span>
        <span>Promoters: <strong>${s.staffCounts.promoter || 0}/5</strong></span>
      </div>
    `;
  }

  closeAllOverlays() {
    this.wardrobe?.stopPreviewLoop();
    if (this.engine) this.engine.expandPreviewTier = null;
    document.getElementById('drawer-shop').classList.add('hidden');
    document.querySelectorAll('.modal-backdrop').forEach((m) => {
      if (m.id !== 'pause-overlay') m.classList.add('hidden');
    });
  }

  getTotalHourlyPayroll() {
    let total = 0;
    for (const def of STAFF_CATALOG) {
      total += (this.state.staffCounts[def.id] || 0) * (def.hourlyWage || 0);
    }
    return total;
  }

  recordExpense(amount, bucket = 'staffWages') {
    if (!this.state.dailyLedger) this.state.dailyLedger = { grossIncome: 0, staffWages: 0, djFees: 0 };
    this.state.dailyLedger[bucket] = (this.state.dailyLedger[bucket] || 0) + amount;
  }

  _processHourlyPayroll() {
    const due = this.getTotalHourlyPayroll();
    if (due <= 0) return;
    if (this.economy) {
      this.economy.cash = Math.round(this.state.cash);
      const res = this.economy.payPayroll(due, 'staff_payroll');
      this.state.cash = this.economy.cash;
      this.recordExpense(res.paid || 0, 'staffWages');
      this.updateHud();
      if ((res.shortfall || 0) > 0) {
        this.showToast(`Kas terbatas untuk gaji ($${res.paid}/$${due} terbayar). Layani tamu atau kurangi staf!`, 'toast-error', 3200);
      } else {
        this.showToast(`Gaji Staf Berkala: -$${(res.paid || 0).toLocaleString()}`, 'toast-gold', 2200);
      }
      return;
    }
    const paid = Math.min(this.state.cash, due);
    this.state.cash = Math.max(0, this.state.cash - paid);
    this.recordExpense(paid, 'staffWages');
    this.updateHud();
  }

  _openDaySummary() {
    if (this.dayReportOpen) return;
    this.dayReportOpen = true;
    if (this.economy) {
      this.economy.cash = Math.round(this.state.cash);
      this.economy.setSimTime(this.state.dayTime || 0);
    }
    const nextTierDef = CONFIG.CLUB_TIERS[(this.state.clubTier || 1) + 1];
    const report = this.economy ? this.economy.getFinancialReport(nextTierDef ? nextTierDef.cost : 0) : null;
    const led = this.state.dailyLedger || { grossIncome: 0, staffWages: 0, djFees: 0 };
    const net = report ? report.operatingProfit : Math.round(led.grossIncome - led.staffWages - led.djFees);
    const titleEl = document.getElementById('day-summary-title');
    const bodyEl = document.getElementById('day-summary-body');
    const nextBtn = document.getElementById('btn-day-next');
    if (titleEl) titleEl.textContent = `Laporan Malam — Hari ${this.state.dayNumber} Selesai!`;
    if (nextBtn) nextBtn.textContent = `MULAI HARI ${this.state.dayNumber + 1}`;
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="recap-grid">
          <div class="recap-stat"><span>Penjualan Bersih</span><strong>+$${Math.round(report ? report.netSales : led.grossIncome).toLocaleString()}</strong></div>
          <div class="recap-stat"><span>COGS Stok Terpakai</span><strong style="color:#FFC666">-$${Math.round(report ? report.cogs : 0).toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Gaji Staf</span><strong style="color:#ff3355">-$${Math.round(report ? report.payroll : led.staffWages).toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Fee DJ &amp; Promo</span><strong style="color:#ff3355">-$${Math.round(report ? (report.djFees + report.promoCost) : led.djFees).toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Bonus (Non-Operasi)</span><strong style="color:#28E9F5">+$${Math.round(report ? report.bonus : 0).toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Laba Operasional</span><strong style="color:${net >= 0 ? '#64E8AA' : '#ff3355'}">${net >= 0 ? '+' : ''}$${net.toLocaleString()}</strong></div>
        </div>
        ${report ? `<div class="biz-rec-box">💡 <strong>Rekomendasi:</strong> ${report.recommendation}</div>` : ''}
        <div class="stats-strip">
          <span>Kas Akhir: <strong>$${Math.floor(this.state.cash).toLocaleString()}</strong></span>
          <span>Stok Minuman: <strong>${report ? report.drinksUnits : 0} porsi</strong></span>
          <span>Rating: <strong>★ ${this.state.rating.toFixed(1)}</strong></span>
        </div>
      `;
    }
    this.closeAllOverlays();
    this.engine.isPaused = true;
    document.getElementById('modal-day-summary')?.classList.remove('hidden');
    this.storage.save(true);
  }

  addCash(amount, trackEarned = true, category = null) {
    const incomeMult = (trackEarned && amount > 0 && this.wardrobe)
      ? this.wardrobe.getIncomeBonusMultiplier()
      : 1;
    const finalAmt = Math.round(amount * incomeMult);
    this.state.cash += finalAmt;
    if (this.economy && finalAmt !== 0) {
      this.economy.cash = Math.round(this.state.cash - finalAmt);
      this.economy.recordTransaction({
        category: category || (trackEarned ? 'sales' : (finalAmt > 0 ? 'asset_sell' : 'opex')),
        amount: finalAmt,
        source: trackEarned ? 'club_service' : 'club_cashflow',
        allowNegativeBalance: true,
      });
      this.state.cash = this.economy.cash;
    }
    if (trackEarned && finalAmt > 0) {
      this.state.totalEarned += finalAmt;
      if (!this.state.dailyLedger) this.state.dailyLedger = { grossIncome: 0, staffWages: 0, djFees: 0 };
      this.state.dailyLedger.grossIncome += finalAmt;
    }
    this.updateHud();
  }

  showToast(message, variant = '', duration = 2600) {
    if (
      typeof message === 'string' &&
      (message.startsWith('LEVEL UP!') || message.startsWith('Mission Complete:'))
    ) {
      launchMicroConfetti({ count: 28 });
      if (!this.inMainMenu) this.storage.save(true);
    }
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${variant}`.trim();
    toast.textContent = message;
    container.appendChild(toast);

    while (container.children.length > 3) {
      container.removeChild(container.firstChild);
    }

    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  openExpandModal() {
    this.closeAllOverlays();
    const curTier = this.state.clubTier || 1;
    if (this.engine) {
      this.engine.expandPreviewTier = curTier < 3 ? curTier + 1 : null;
    }
    this.renderExpandModal();
    document.getElementById('modal-expand-club')?.classList.remove('hidden');
    this.audio.sfxClick();
  }

  renderExpandModal() {
    const list = document.getElementById('expand-tiers-list');
    if (!list) return;
    const curTier = this.state.clubTier || 1;
    const curDef = CONFIG.CLUB_TIERS[curTier] || CONFIG.CLUB_TIERS[1];
    const curTiles = curDef.size * curDef.size;
    list.innerHTML = '';

    for (const tierNum of [1, 2, 3]) {
      const def = CONFIG.CLUB_TIERS[tierNum];
      const tiles = def.size * def.size;
      const addedTiles = Math.max(0, tiles - curTiles);
      const unlocked = curTier >= tierNum;
      const isNext = tierNum === curTier + 1;
      const meetsLv = (this.state.level || 1) >= def.reqLevel;
      const meetsCash = (this.state.cash || 0) >= def.cost;
      const afterBal = Math.floor((this.state.cash || 0) - def.cost);
      const missingParts = [];
      if (!meetsLv) missingParts.push(`Kurang ${def.reqLevel - (this.state.level || 1)} LV`);
      if (!meetsCash) missingParts.push(`Kurang $${Math.ceil(def.cost - (this.state.cash || 0)).toLocaleString()}`);

      const card = document.createElement('div');
      card.className = `list-card${unlocked ? ' ready' : ''}`;
      card.innerHTML = `
        <div class="list-card-info">
          <div class="list-card-title">Tier ${def.tier}: ${def.name} <span class="meta-caption">(${def.size}×${def.size} = ${tiles} petak &bull; Maks ${def.maxGuests} Tamu)</span></div>
          <div class="list-card-sub">${def.desc}${isNext ? ` <b>(+${addedTiles} petak baru)</b>` : ''}</div>
          <div class="list-card-rewards">${
            def.cost === 0
              ? 'Starter Room (36 petak)'
              : isNext
                ? `Syarat: LV ${def.reqLevel} &bull; Biaya: $${def.cost.toLocaleString()} &bull; ${meetsCash ? `Saldo sesudah: $${afterBal.toLocaleString()}` : missingParts.join(' &bull; ')}`
                : `Syarat: LV ${def.reqLevel} &bull; Biaya: $${def.cost.toLocaleString()}`
          }</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (unlocked) {
        btn.className = 'btn btn-cyan btn-sm';
        btn.disabled = true;
        btn.textContent = tierNum === 3 && curTier === 3 ? 'MAX' : curTier === tierNum ? 'ACTIVE' : 'UNLOCKED';
      } else if (isNext) {
        btn.className = 'btn btn-green btn-sm';
        btn.disabled = !(meetsLv && meetsCash);
        btn.textContent = !meetsLv ? `LOCKED (LV ${def.reqLevel})` : !meetsCash ? `KURANG $${Math.ceil(def.cost - (this.state.cash || 0)).toLocaleString()}` : `EXPAND $${def.cost.toLocaleString()}`;
        btn.addEventListener('click', () => {
          if (this.build.expandClub()) this.renderExpandModal();
        });
      } else {
        btn.className = 'btn btn-ghost btn-sm';
        btn.disabled = true;
        btn.textContent = `BUTUH TIER ${tierNum - 1}`;
      }
      card.appendChild(btn);
      list.appendChild(card);
    }
  }

  _syncDemoHud() {
    const pill = document.getElementById('hud-demo-pill');
    if (!pill) return;
    if (!this.isDemoMode) {
      pill.classList.add('hidden');
      return;
    }
    pill.classList.remove('hidden');
    const rem = Math.max(0, Math.ceil(this.demoRemainingSec));
    const mm = String(Math.floor(rem / 60)).padStart(2, '0');
    const ss = String(rem % 60).padStart(2, '0');
    pill.textContent = `DEMO • ${mm}:${ss}`;
  }

  _checkDemoGate(dt) {
    if (!this.isDemoMode || this.demoGateTriggered || this.inMainMenu) return;
    this.demoRemainingSec = Math.max(0, this.demoRemainingSec - dt);
    this._syncDemoHud();

    let reason = '';
    if (this.demoRemainingSec <= 0) {
      reason = 'Waktu bermain Free Demo 5 menit telah selesai.';
    } else if ((this.state.level || 1) >= 2) {
      reason = 'Selamat! Kamu sudah mencapai Level 2 di Free Demo.';
    } else if ((this.state.dayNumber || 1) >= 2) {
      reason = 'Day 1 selesai! Kamu siap melanjutkan ekspansi club.';
    }
    if (!reason) return;

    this.demoGateTriggered = true;
    const data = this.storage.serialize();
    const summary = this.storage.buildDenzPlaySummary(data);
    DenzPlaySaveManager.saveDemoTemp('club-mania', { state: data, summary, version: '1.3.0' });
    this.storage.save(true);

    this.engine.isPaused = true;
    this.audio.setPaused(true);
    this.closeAllOverlays();

    const reasonEl = document.getElementById('demo-gate-reason');
    const sumEl = document.getElementById('demo-gate-summary');
    if (reasonEl) {
      reasonEl.textContent = `${reason} Login atau buat akun gratis DenzPlay untuk menyimpan progres ini dan lanjut main tanpa batas.`;
    }
    if (sumEl) {
      sumEl.innerHTML = `
        <div class="demo-stat"><span>Club</span><strong>${summary.clubName}</strong></div>
        <div class="demo-stat"><span>Level</span><strong>LV ${summary.level}</strong></div>
        <div class="demo-stat"><span>Cash</span><strong>$${Math.floor(summary.cash).toLocaleString()}</strong></div>
        <div class="demo-stat"><span>Day</span><strong>Day ${summary.day}</strong></div>
      `;
    }
    document.getElementById('modal-demo-gate')?.classList.remove('hidden');
  }

  updateHud() {
    const needed = xpNeededForLevel(this.state.level);
    const pct = Math.min(100, Math.round((this.state.xp / needed) * 100));

    const tierLabel = document.getElementById('hud-tier-label');
    if (tierLabel) {
      const t = this.state.clubTier || 1;
      tierLabel.textContent = t >= 3 ? 'T3 • MAX' : `T${t} • Expand`;
    }

    document.getElementById('club-rating').textContent = `★ ${this.state.rating.toFixed(1)}`;
    const titleEl = document.querySelector('.club-title');
    if (titleEl && this.venues) {
      titleEl.textContent = this.venues.getActiveVenue().name.toUpperCase();
    }
    document.getElementById('stat-cash').textContent = `$${Math.floor(this.state.cash).toLocaleString()}`;
    document.getElementById('stat-level').textContent = `LV ${this.state.level}`;
    document.getElementById('xp-bar-fill').style.width = `${pct}%`;
    document.getElementById('xp-text').textContent = `${this.state.xp} / ${needed} XP`;
    document.getElementById('stat-hype').textContent = `${this.build.totalHype}`;
    document.getElementById('stat-patrons').textContent = `${this.crowd.patrons.length} / ${this.build.totalCapacity}`;
    const dayEl = document.getElementById('stat-day');
    if (dayEl) {
      const frac = Math.min(1, (this.state.dayTime || 0) / (CONFIG.DAY_DURATION_SEC || 180));
      const totalMins = Math.floor(frac * 7 * 60); // 21:00 -> 04:00 (7 hours)
      const hr = (21 + Math.floor(totalMins / 60)) % 24;
      const mn = totalMins % 60;
      dayEl.textContent = `DAY ${this.state.dayNumber || 1} • ${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
    }
  }

  isSimulationPaused() {
    if (this.inMainMenu) return true;
    if (this.state.clubOpen === false) return true;
    if ((this.state.simSpeed ?? 1) <= 0) return true;
    if (this.engine?.isPaused || this.dayReportOpen) return true;
    if (this.build && this.build.mode && this.build.mode !== 'NORMAL') return true;
    if (typeof document !== 'undefined') {
      if (document.hidden) return true;
      const expandModal = document.getElementById('modal-expand-club');
      if (expandModal && !expandModal.classList.contains('hidden')) return true;
      const bizModal = document.getElementById('modal-business');
      if (bizModal && !bizModal.classList.contains('hidden')) return true;
      const famModal = document.getElementById('modal-famous-board');
      if (famModal && !famModal.classList.contains('hidden')) return true;
    }
    return false;
  }

  setSimSpeed(speed) {
    const val = speed === 0 ? 0 : speed >= 1.5 ? 1.5 : 1.0;
    this.state.simSpeed = val;
    if (typeof document !== 'undefined') {
      document.querySelectorAll('.speed-chip').forEach((el) => {
        const s = Number(el.dataset.speed);
        el.classList.toggle('active', s === val);
      });
    }
    this.storage.save(true);
  }

  openClubDoors() {
    this.state.clubOpen = true;
    if (this.economy) {
      const hasKitchen = this.state.placedItems.some((i) => i.isKitchen);
      this.economy.cash = Math.round(this.state.cash);
      const ar = this.economy.runOpeningAutoRestock(hasKitchen);
      this.state.cash = this.economy.cash;
      if (ar.spent > 0) {
        this.showToast(`Auto-Restock aktif: -$${ar.spent.toLocaleString()}`, 'toast-cyan', 2200);
      }
    }
    if (typeof document !== 'undefined') {
      document.getElementById('open-club-banner')?.classList.add('hidden');
    }
    this.audio.sfxClick();
    this.showToast('Klub dibuka! Tamu pertama akan tiba dalam 5–8 detik.', 'toast-green', 3000);
    this.updateHud();
    this.storage.save(true);
  }

  _syncOpenClubBanner() {
    if (typeof document === 'undefined') return;
    const banner = document.getElementById('open-club-banner');
    if (!banner) return;
    if (!this.inMainMenu && this.state.clubOpen === false) {
      const hintEl = document.getElementById('open-club-hint');
      if (hintEl && this.isDemoMode) {
        hintEl.innerHTML = 'Waktu berhenti sampai kamu siap. <b>Info Demo:</b> 1 malam santai (10 mnt) lebih panjang dari batas demo 5 mnt — progresmu akan tersimpan otomatis saat login. Tap 🍹 untuk <b>Serve</b> (4 minuman = +$75).';
      }
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  update(dt) {
    const safeDt = Math.max(0, Math.min(0.1, dt || 0.016));
    if (this.engine) this.engine.lastDt = safeDt;
    if (this.beatNoteCooldown > 0) this.beatNoteCooldown -= safeDt;
    this.audio.update(safeDt);
    // While on Main Menu, only animate subtle background lights/beats without mutating economy
    if (this.inMainMenu) return;

    this._syncOpenClubBanner();
    this.particles.update(safeDt);

    // Separate business simulation clock from animation/audio clock
    if (this.isSimulationPaused()) return;
    const simDt = safeDt * (this.state.simSpeed || 1.0);

    this.crowd.update(simDt);
    this.gameplay.update(simDt);
    this.events.update(simDt);
    this.incidents.update(simDt);
    this.dj.update(simDt);
    this.dance.update(simDt);
    this.nightMode.update(simDt);
    this.progression.update(simDt);
    this.storage.update(simDt);
    this._checkDemoGate(simDt);

    // Sandbox Day Cycle (21:00 -> 04:00 = 600s relaxed default) & 4x Nightly Payroll (25/50/75/100%)
    if (!this.nightMode.isActive() && !this.dayReportOpen) {
      const dayDur = CONFIG.DAY_DURATION_SEC || 600;
      const payrollInt = CONFIG.PAYROLL_INTERVAL_SEC || (dayDur / 4);
      this.payrollTimer += simDt;
      if (this.payrollTimer >= payrollInt) {
        this.payrollTimer -= payrollInt;
        this._processHourlyPayroll();
      }
      this.state.dayTime = (this.state.dayTime || 0) + simDt;
      if (this.state.dayTime >= dayDur) {
        this._openDaySummary();
      } else {
        this.updateHud();
      }
    }
  }

  _bindV15Controls() {
    if (typeof document === 'undefined') return;
    const vis = this.lighting.getSettings();

    const lightSel = document.getElementById('select-lighting-preset');
    if (lightSel) {
      lightSel.value = vis.lightingPreset || 'neon_pulse';
      lightSel.addEventListener('change', (e) => {
        this.lighting.setPreset(e.target.value);
        this.storage.save(true);
        this.showToast(`Lighting preset: ${this.lighting.getActivePreset().name}`, 'toast-cyan', 1800);
      });
    }

    const camSel = document.getElementById('select-camera-preset');
    if (camSel) {
      camSel.value = this.engine.cameraPreset || 'GAMEPLAY';
      camSel.addEventListener('change', (e) => {
        this.engine.setCameraPreset(e.target.value);
        if (e.target.value === 'CINEMATIC') {
          this.closeAllOverlays();
          this.showToast('Cinematic Tour active — tap anywhere to exit.', 'toast-magenta', 2400);
        }
      });
    }

    const gfxSel = document.getElementById('select-graphics-preset');
    if (gfxSel) {
      gfxSel.value = vis.graphicsPreset || 'AUTO';
      gfxSel.addEventListener('change', (e) => {
        this.lighting.setGraphicsPreset(e.target.value);
        this.storage.save(true);
      });
    }

    const bindCheck = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.checked = Boolean(vis[key]);
      el.addEventListener('change', (e) => {
        this.lighting.getSettings()[key] = Boolean(e.target.checked);
        this.storage.save(true);
      });
    };
    bindCheck('chk-reduced-motion', 'reducedMotion');
    bindCheck('chk-reduced-lighting', 'reducedLighting');
    bindCheck('chk-disable-particles', 'disableParticles');
    bindCheck('chk-low-power', 'lowPower');

    document.getElementById('btn-close-guest-card')?.addEventListener('click', () => this.closeGuestCard());
    document.getElementById('btn-business')?.addEventListener('click', () => this.openBusinessModal());
    document.getElementById('btn-famous')?.addEventListener('click', () => this.openFamousBoardModal());
    document.querySelectorAll('#famous-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeFamousTab = btn.dataset.ftab || 'artists';
        document.querySelectorAll('#famous-tabs .tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        this.renderFamousBoardModal();
      });
    });
    document.querySelectorAll('#business-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeBusinessTab = btn.dataset.btab || 'summary';
        document.querySelectorAll('#business-tabs .tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        this.renderBusinessModal();
      });
    });
    document.getElementById('btn-open-club')?.addEventListener('click', () => this.openClubDoors());
    document.getElementById('btn-skip-open-guide')?.addEventListener('click', () => this.openClubDoors());
    document.querySelectorAll('.speed-chip').forEach((btn) => {
      btn.addEventListener('click', () => this.setSimSpeed(Number(btn.dataset.speed)));
    });
    // Sync initial speed button highlight
    this.setSimSpeed(typeof this.state.simSpeed === 'number' ? this.state.simSpeed : 1.0);
    // Clear expand preview when expand modal closes
    document.querySelector('[data-close="modal-expand-club"]')?.addEventListener('click', () => {
      if (this.engine) this.engine.expandPreviewTier = null;
    });
    // Never catch up lost time when tab returns from background
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.engine) {
        this.engine.lastFrame = performance.now();
      }
    });
    document.querySelectorAll('[data-guest-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = this.crowd.patrons.find((o) => o.uid === this.selectedPatronUid);
        if (!p) {
          this.closeGuestCard();
          return;
        }
        const res = this.crowd.interactWithPatron(p, btn.dataset.guestAction);
        if (res.ok) {
          this.showToast(res.message, 'toast-cyan', 2200);
          this.openGuestCard(p);
        } else {
          this.showToast(res.reason, 'toast-gold', 2000);
        }
      });
    });
  }

  openGuestCard(patron) {
    if (!patron || typeof document === 'undefined') return;
    this.selectedPatronUid = patron.uid;
    const card = document.getElementById('guest-info-card');
    if (!card) return;
    card.classList.remove('hidden');

    const rel = this.crowd.socialGraph.getRelation('OWNER', patron.regularId || patron.name);
    const portrait = document.getElementById('guest-card-portrait');
    if (portrait) characterRenderer.renderPortrait(portrait, patron);

    const nameEl = document.getElementById('guest-card-name');
    if (nameEl) nameEl.textContent = patron.name || patron.regularName || 'Guest';
    const relEl = document.getElementById('guest-card-rel');
    if (relEl) relEl.textContent = rel.stage;
    const roleEl = document.getElementById('guest-card-role');
    if (roleEl) roleEl.textContent = `${patron.categoryLabel || 'Guest'} • ${patron.state || 'IDLE'}`;
    const extraEl = document.getElementById('guest-card-extra');
    if (extraEl) {
      extraEl.textContent = `Fav: ${(patron.favGenre || 'house').toUpperCase()} • Visits: ${patron.visitCount || 1} • Spent: $${patron.spent || 0}`;
    }

    const setBar = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.style.width = `${Math.max(4, Math.min(100, Math.round(val)))}%`;
    };
    setBar('bar-guest-happy', patron.happiness ?? 75);
    setBar('bar-guest-energy', patron.energy ?? 80);
    setBar('bar-guest-hunger', 100 - (patron.hunger ?? 25));
    setBar('bar-guest-thirst', 100 - (patron.thirst ?? 30));
  }

  closeGuestCard() {
    this.selectedPatronUid = null;
    if (typeof document !== 'undefined') {
      document.getElementById('guest-info-card')?.classList.add('hidden');
    }
  }

  openBusinessModal() {
    if (this.inMainMenu) return;
    this.closeAllOverlays();
    this.renderBusinessModal();
    document.getElementById('modal-business')?.classList.remove('hidden');
    this.audio.sfxClick();
  }

  renderBusinessModal() {
    const body = document.getElementById('business-modal-body');
    if (!body || !this.economy) return;
    this.economy.cash = Math.round(this.state.cash);
    const curTier = this.state.clubTier || 1;
    const nextTier = CONFIG.CLUB_TIERS[curTier + 1];
    const report = this.economy.getFinancialReport(nextTier ? nextTier.cost : 0);
    const pill = document.getElementById('business-profit-pill');
    if (pill) {
      pill.textContent = `Laba: ${report.operatingProfit >= 0 ? '+' : ''}$${report.operatingProfit.toLocaleString()}`;
    }

    if (this.activeBusinessTab === 'summary') {
      body.innerHTML = `
        <div class="recap-grid">
          <div class="recap-stat"><span>Kas Tersedia</span><strong>$${report.endingCash.toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Penjualan Bersih</span><strong>+$${report.netSales.toLocaleString()}</strong></div>
          <div class="recap-stat"><span>COGS Stok Terpakai</span><strong style="color:#FFC666">-$${report.cogs.toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Upah + DJ + Promo</span><strong style="color:#ff3355">-$${(report.payroll + report.djFees + report.promoCost).toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Laba Operasional</span><strong style="color:${report.operatingProfit >= 0 ? '#64E8AA' : '#ff3355'}">${report.operatingProfit >= 0 ? '+' : ''}$${report.operatingProfit.toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Bonus (Terpisah)</span><strong style="color:#28E9F5">+$${report.bonus.toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Stok Minuman</span><strong>${report.drinksUnits} porsi ($${report.drinksValue})</strong></div>
          <div class="recap-stat"><span>Jarak Ekspansi</span><strong>${nextTier ? (report.expansionShortfall === 0 ? 'SIAP EXPAND!' : `Kurang $${report.expansionShortfall.toLocaleString()}`) : 'MAX TIER'}</strong></div>
        </div>
        <div class="biz-rec-box">💡 <strong>Rekomendasi Berbasis Data:</strong> ${report.recommendation}</div>
        <div class="stats-strip">
          <span>Dilayani: <strong>${report.guestsServed}</strong></span>
          <span>Tamu Pergi: <strong>${report.guestsWalkedOut}</strong></span>
          <span>Selisih Kas: <strong>$${report.cashDiscrepancy}</strong></span>
        </div>
      `;
      return;
    }

    if (this.activeBusinessTab === 'manage') {
      const hasKitchen = this.state.placedItems.some((i) => i.isKitchen);
      const dayNum = this.state.dayNumber || 1;
      const pricingUnlocked = dayNum >= 2;
      const estDrinks = this.economy.estimateNextNightNeed('drinks');
      const estFood = this.economy.estimateNextNightNeed('food');
      body.innerHTML = `
        <div class="biz-section">
          <h3>Strategi Harga Layanan ${pricingUnlocked ? '' : '(Terbuka Malam ke-2)'}</h3>
          <div class="biz-btn-row">
            ${Object.values(PRICING_STRATEGIES).map((p) => `
              <button type="button" class="btn ${this.economy.pricingStrategy === p.id ? 'btn-cyan' : 'btn-ghost'} btn-sm"
                data-biz-price="${p.id}" ${pricingUnlocked ? '' : 'disabled'}>${p.label}</button>
            `).join('')}
          </div>
          <p class="meta-caption">${PRICING_STRATEGIES[this.economy.pricingStrategy]?.desc || ''}</p>
        </div>
        <div class="biz-section">
          <h3>Persediaan &amp; Pemasok</h3>
          <p class="meta-caption">Minuman: <b>${report.drinksUnits} porsi</b> (Est. malam depan: ${estDrinks} porsi) &bull; Harga 10 porsi: $${STOCK_CONFIG.drinks.unitCost * 10}</p>
          <div class="biz-btn-row">
            <button type="button" class="btn btn-green btn-sm" id="btn-biz-buy-drinks">+10 Minuman ($${STOCK_CONFIG.drinks.unitCost * 10})</button>
            ${hasKitchen ? `<button type="button" class="btn btn-gold btn-sm" id="btn-biz-buy-food">+10 Makanan ($${STOCK_CONFIG.food.unitCost * 10}) [Sisa: ${report.foodUnits}, Est: ${estFood}]</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" id="btn-biz-toggle-auto">Auto-Restock: ${this.economy.autoRestock.enabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>
        <div class="biz-section">
          <h3>Promosi Malam Opsional ${curTier >= 2 ? '' : '(Terbuka Tier 2)'}</h3>
          <div class="biz-btn-row">
            ${Object.values(NIGHT_PROMOS).map((pr) => `
              <button type="button" class="btn ${this.economy.activePromoId === pr.id ? 'btn-magenta' : 'btn-ghost'} btn-sm"
                data-biz-promo="${pr.id}" ${pr.id !== 'none' && (curTier < pr.minTier || this.economy.promoConfirmedThisNight) ? 'disabled' : ''}>
                ${pr.name}${pr.cost > 0 ? ` ($${pr.cost})` : ''}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="biz-section">
          <h3>Pemulihan Kas Darurat Owner</h3>
          <p class="meta-caption">Jika kas &amp; stok habis, owner dapat melayani racikan dasar manual (+$15/layanan, maks 5×/malam).</p>
          <button type="button" class="btn btn-cyan btn-sm" id="btn-biz-recovery">Layanan Dasar Owner (+$15) [${this.economy.recoveryCountThisNight}/5]</button>
        </div>
      `;

      body.querySelectorAll('[data-biz-price]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.economy.setPricingStrategy(btn.dataset.bizPrice);
          this.storage.save(true);
          this.renderBusinessModal();
        });
      });
      body.querySelector('#btn-biz-buy-drinks')?.addEventListener('click', () => {
        const res = this.economy.buyStock('drinks', 10);
        if (res.ok) {
          this.state.cash = this.economy.cash;
          this.updateHud();
          this.storage.save(true);
          this.showToast('Restock +10 Bahan Minuman berhasil!', 'toast-green', 2000);
        } else {
          this.showToast(res.error || 'Kas tidak cukup.', 'toast-error', 2200);
        }
        this.renderBusinessModal();
      });
      body.querySelector('#btn-biz-buy-food')?.addEventListener('click', () => {
        const res = this.economy.buyStock('food', 10);
        if (res.ok) {
          this.state.cash = this.economy.cash;
          this.updateHud();
          this.storage.save(true);
          this.showToast('Restock +10 Bahan Makanan berhasil!', 'toast-green', 2000);
        } else {
          this.showToast(res.error || 'Kas tidak cukup.', 'toast-error', 2200);
        }
        this.renderBusinessModal();
      });
      body.querySelector('#btn-biz-toggle-auto')?.addEventListener('click', () => {
        this.economy.autoRestock.enabled = !this.economy.autoRestock.enabled;
        this.storage.save(true);
        this.renderBusinessModal();
      });
      body.querySelectorAll('[data-biz-promo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = this.economy.activatePromo(btn.dataset.bizPromo, curTier);
          if (res.ok) {
            this.state.cash = this.economy.cash;
            this.updateHud();
            this.storage.save(true);
            this.showToast(`Promo aktif: ${res.promo.name}`, 'toast-magenta', 2200);
          } else {
            this.showToast(res.error || 'Promo tidak tersedia.', 'toast-error', 2200);
          }
          this.renderBusinessModal();
        });
      });
      body.querySelector('#btn-biz-recovery')?.addEventListener('click', () => {
        const res = this.economy.performOwnerBasicRecovery();
        if (res.ok) {
          this.state.cash = this.economy.cash;
          this.updateHud();
          this.storage.save(true);
          this.showToast('Layanan dasar owner: +$15!', 'toast-cyan', 2000);
        } else {
          this.showToast(res.error, 'toast-gold', 2200);
        }
        this.renderBusinessModal();
      });
      return;
    }

    // History tab (7-night chart + 30-night summaries)
    const hist = [...this.economy.nightSummaries.slice(-6), report];
    const maxAbs = Math.max(50, ...hist.map((h) => Math.abs(h.operatingProfit || 0)));
    body.innerHTML = `
      <div class="biz-chart" aria-label="Grafik laba operasional 7 malam">
        ${hist.map((h) => {
          const pct = Math.max(8, Math.round((Math.abs(h.operatingProfit || 0) / maxAbs) * 84));
          const neg = (h.operatingProfit || 0) < 0;
          return `<div class="biz-bar-col">
            <div class="biz-bar${neg ? ' negative' : ''}" style="height:${pct}%" title="Malam ${h.nightNumber}: $${h.operatingProfit}"></div>
            <span class="biz-bar-lbl">M${h.nightNumber}</span>
          </div>`;
        }).join('')}
      </div>
      <div class="stack-list">
        ${hist.slice().reverse().map((h) => `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">Malam ${h.nightNumber} &bull; Laba: ${h.operatingProfit >= 0 ? '+' : ''}$${h.operatingProfit.toLocaleString()}</div>
              <div class="list-card-sub">Penjualan: $${h.netSales.toLocaleString()} | COGS: $${h.cogs} | Upah/DJ/Promo: $${h.payroll + h.djFees + h.promoCost} | Kas Akhir: $${h.endingCash.toLocaleString()}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  openFamousBoardModal() {
    if (this.inMainMenu) return;
    this.closeAllOverlays();
    this.renderFamousBoardModal();
    document.getElementById('modal-famous-board')?.classList.remove('hidden');
    this.audio.sfxClick();
  }

  renderFamousBoardModal() {
    const body = document.getElementById('famous-modal-body');
    if (!body || !this.celebrity) return;
    const fame = this.celebrity.fame;
    const tier = getFameTier(fame);
    const pill = document.getElementById('famous-fame-pill');
    if (pill) pill.textContent = `Fame ${fame}/100`;

    if (this.activeFamousTab === 'artists') {
      body.innerHTML = `
        <div class="biz-rec-box">⭐ <strong>Reputasi Fame ${fame}/100</strong> — ${tier.label} &bull; Total Kunjungan Artis: <strong>${this.celebrity.getTotalArtistVisits()}</strong></div>
        <div class="stack-list">
          ${ARTIST_ROSTER.map((a) => {
            const rel = this.celebrity.getArtistRelation(a.id);
            const stage = getArtistRelStage(rel.score);
            const ev = CELEBRITY_EVENTS[a.preferredEvent];
            const req = this.celebrity.checkEventRequirements(a.preferredEvent, this.state.placedItems);
            return `
              <div class="list-card" style="border-color:${a.accent}66">
                <div class="list-card-info">
                  <div class="list-card-title" style="color:${a.accent}">${a.name} <span class="meta-caption">&bull; ${a.role} &bull; ${stage.label}</span></div>
                  <div class="list-card-sub">${a.wants} &bull; ${a.signatureInteraction}</div>
                  <div class="list-card-rewards">Acara cocok: ${ev.name} ($${ev.fee}) &bull; Kunjungan: ${rel.visits} ${req.ok ? '' : `&bull; Kurang: ${req.missing.join(', ')}`}</div>
                </div>
                <button type="button" class="btn btn-cyan btn-sm" data-invite-artist="${a.id}" data-invite-event="${a.preferredEvent}" ${req.ok ? '' : 'disabled'}>
                  ${req.ok ? `UNDANG ($${ev.fee})` : 'TERKUNCI'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
      body.querySelectorAll('[data-invite-artist]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.economy.cash = Math.round(this.state.cash);
          const res = this.celebrity.scheduleArtistEvent({
            artistId: btn.dataset.inviteArtist,
            eventId: btn.dataset.inviteEvent,
            economy: this.economy,
            placedItems: this.state.placedItems,
            nightNumber: this.state.dayNumber || 1,
            slotId: DenzPlayAuth.getActiveSlotId(),
            simTime: this.state.dayTime || 0,
          });
          if (res.ok) {
            this.state.cash = this.economy.cash;
            this.updateHud();
            this.storage.save(true);
            this.showToast(`Acara ${res.visit.eventName} bersama ${res.visit.artistName} dijadwalkan!`, 'toast-gold', 3000);
          } else {
            this.showToast(res.error || 'Tidak bisa menjadwalkan acara.', 'toast-error', 2600);
          }
          this.renderFamousBoardModal();
        });
      });
      return;
    }

    if (this.activeFamousTab === 'agenda') {
      const v = this.celebrity.activeVisit;
      if (!v) {
        body.innerHTML = `<div class="biz-rec-box">Belum ada agenda acara artis malam ini. Pilih artis di tab <strong>Artis</strong> untuk menjadwalkan Lounge Sessions, Guest DJ Night, atau Spotlight Dinner.</div>`;
        return;
      }
      const ev = CELEBRITY_EVENTS[v.eventId];
      body.innerHTML = `
        <div class="biz-section">
          <h3>Agenda Malam ${v.nightNumber}: ${v.eventName}</h3>
          <p class="meta-caption">Artis: <strong>${v.artistName}</strong> &bull; Status: <strong>${v.status.toUpperCase()}</strong> &bull; Fee: $${v.feePaid}</p>
          <p class="meta-caption">Sasaran: ${ev?.goalDesc || ''}</p>
          <div class="biz-btn-row">
            ${v.status === 'dijadwalkan' ? `<button type="button" class="btn btn-green btn-sm" id="btn-famous-complete">Selesaikan Acara (+$${ev?.bonus || 25})</button>` : ''}
            ${v.status === 'dijadwalkan' ? `<button type="button" class="btn btn-danger btn-sm" id="btn-famous-cancel">Batalkan &amp; Refund Penuh</button>` : ''}
          </div>
        </div>
      `;
      body.querySelector('#btn-famous-complete')?.addEventListener('click', () => {
        this.economy.cash = Math.round(this.state.cash);
        const r = this.celebrity.completeActiveVisit({ economy: this.economy, slotId: DenzPlayAuth.getActiveSlotId(), success: true });
        if (r.ok) {
          this.state.cash = this.economy.cash;
          this.celebrity.evaluateNightFameDelta({ guestsServed: 4, eventCompleted: true, nightNumber: this.state.dayNumber || 1 });
          this.updateHud();
          this.storage.save(true);
          this.showToast(`Acara selesai! Bonus +$${r.bonus} & Fame naik ke ${this.celebrity.fame}/100!`, 'toast-gold', 3000);
        }
        this.renderFamousBoardModal();
      });
      body.querySelector('#btn-famous-cancel')?.addEventListener('click', () => {
        this.economy.cash = Math.round(this.state.cash);
        const r = this.celebrity.cancelScheduledEvent(this.economy, DenzPlayAuth.getActiveSlotId());
        if (r.ok) {
          this.state.cash = this.economy.cash;
          this.updateHud();
          this.storage.save(true);
          this.showToast(`Acara dibatalkan. Refund penuh +$${r.refunded} dikembalikan.`, 'toast-cyan', 2600);
        }
        this.renderFamousBoardModal();
      });
      return;
    }

    // Memories & Local Review Feed tab
    const mems = this.celebrity.memories;
    const feed = this.celebrity.reviewFeed;
    body.innerHTML = `
      <div class="biz-section">
        <h3>Kenangan Acara (${mems.length})</h3>
        ${mems.length === 0 ? '<p class="meta-caption">Belum ada kenangan acara artis tersimpan.</p>' : mems.map((m) => `
          <div class="list-card"><div class="list-card-info">
            <div class="list-card-title">${m.artistName} &bull; ${m.eventName} (Malam ${m.nightNumber})</div>
            <div class="list-card-sub">"${m.quote}"</div>
          </div></div>
        `).join('')}
      </div>
      <div class="biz-section">
        <h3>Ulasan Lokal Klub (${feed.length})</h3>
        ${feed.length === 0 ? '<p class="meta-caption">Ulasan lokal akan muncul otomatis setelah acara artis selesai.</p>' : feed.map((f) => `
          <div class="list-card"><div class="list-card-info">
            <div class="list-card-title">${f.author} (${f.role}) &bull; ${'★'.repeat(f.stars)}</div>
            <div class="list-card-sub">"${f.text}"</div>
          </div></div>
        `).join('')}
      </div>
    `;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.nightclubApp = new NightclubApp();
});
