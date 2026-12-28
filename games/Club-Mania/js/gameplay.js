import { CONFIG } from './config.js';
import { STAFF_CATALOG, getDjBoothTier, DJ_BOOTH_TIERS } from './catalog.js';
import { PRO_DJS } from './djSystem.js';
import { DANCE_MOVES } from './danceSystem.js';
import { VENUES } from './venueSystem.js';
import { SpriteRenderer, gridToWorld } from './assets.js';

export class GameplayManager {
  constructor(app) {
    this.app = app;
    this.hypeDropTimer = 0; // active remaining seconds (15s)
    this.hypeDropCooldown = 0; // cooldown seconds (45s)

    this.genreListEl = document.getElementById('genre-list');
    this.hypeBtnEl = document.getElementById('btn-hype-drop');
    this.hypeStatusEl = document.getElementById('hype-drop-status');
    this.staffListEl = document.getElementById('staff-list');

    this.hypeBtnEl.addEventListener('click', () => this.triggerHypeDrop());
  }

  isHypeDropActive() {
    return this.hypeDropTimer > 0;
  }

  update(dt) {
    if (this.hypeDropTimer > 0) {
      this.hypeDropTimer = Math.max(0, this.hypeDropTimer - dt);
    }
    if (this.hypeDropCooldown > 0) {
      this.hypeDropCooldown = Math.max(0, this.hypeDropCooldown - dt);
    }
    if (!document.getElementById('modal-dj').classList.contains('hidden')) {
      this._updateHypeButtonUI();
    }
  }

  handleTap(tx, ty, gx, gy, sx = null, sy = null) {
    if (this.app.engine.isPaused || this.app.inMainMenu) return;
    if (this.app.engine?.exitCinematicIfActive) this.app.engine.exitCinematicIfActive();

    const inGrid = tx >= 0 && tx < CONFIG.GRID_SIZE && ty >= 0 && ty < CONFIG.GRID_SIZE;

    // 1. Check build/edit mode first
    if (inGrid && this.app.build.handleTileTap(tx, ty)) return;

    // 2. Prioritized patron interactions using screen-space hit-testing (body + thought bubble!)
    const patron = this.app.crowd.getPatronAtScreen(sx, sy, gx, gy);
    if (patron) {
      if (patron.state === 'TROUBLEMAKER' || patron.state === 'CAUSING_TROUBLE') {
        this.app.crowd.dispatchBouncerTo(patron);
        return;
      }
      if (patron.tier === 'celebrity' && !patron.vipServed) {
        this.app.crowd.serveVip(patron);
        return;
      }
      if (patron.state === 'SITTING_ORDERING') {
        this.app.crowd.serveDiningOrder(patron, true);
        return;
      }
      if (patron.state === 'OVERSTAYING') {
        this.app.crowd.sendHomeOverstayer(patron);
        return;
      }
      if (patron.state === 'WAITING_BAR') {
        this.app.crowd.serveDrink(patron, true);
        return;
      }
    }

    // 2b. Tap floor puddle/mess to clean immediately
    const mess = this.app.crowd.getMessAtScreen(sx, sy, gx, gy);
    if (mess) {
      this.app.crowd.cleanMess(mess.uid, true);
      return;
    }

    // 2c. Tap Owner Avatar (YOU) -> open Dance Collection & Follow My Dance menu (Phase 9)
    if (this.app.crowd.isOwnerTapped(sx, sy, gx, gy)) {
      this.openDanceModal();
      return;
    }

    // 2d. Tap any guest -> open compact Guest Info & Interaction Card (v1.5.0)
    const anyPatron = this.app.crowd.getAnyPatronAtScreen ? this.app.crowd.getAnyPatronAtScreen(sx, sy, gx, gy) : null;
    if (anyPatron && typeof this.app.openGuestCard === 'function') {
      this.app.openGuestCard(anyPatron);
      return;
    }
    if (typeof this.app.closeGuestCard === 'function') {
      this.app.closeGuestCard();
    }

    if (!inGrid) return;

    // 3. Tap DJ booth to open DJ Deck
    const item = this.app.build.getItemAtTile(tx, ty, true);
    if (item && (item.id === 'dj_booth_basic' || item.id === 'dj_booth_pro')) {
      this.openDjModal();
      return;
    }

    // 4. Tap-to-Walk for Owner Avatar on empty/walkable floor tiles
    if (this.app.crowd.walkOwnerTo(tx, ty)) {
      this.app.particles.spawnBurst(tx + 0.5, ty + 0.5, '#00f0ff', 6, 0);
    }
  }

  openDjModal() {
    this.app.closeAllOverlays();
    const modal = document.getElementById('modal-dj');
    if (modal) modal.classList.remove('hidden');
    try {
      this.renderDjModal();
    } catch (err) {
      console.error('renderDjModal error:', err);
    }
    this.app.audio.sfxClick();
  }

  openVenuesModal() {
    this.app.closeAllOverlays();
    const modal = document.getElementById('modal-venues');
    if (modal) modal.classList.remove('hidden');
    this.renderVenuesModal();
    this.app.audio.sfxClick();
  }

  renderVenuesModal() {
    const list = document.getElementById('venues-list');
    if (!list || !this.app.venues) return;
    const st = this.app.venues.getState();
    list.innerHTML = '';

    for (const v of VENUES) {
      const owned = st.unlockedVenueIds.includes(v.id);
      const active = st.activeVenueId === v.id;
      const lvlLocked = !owned && this.app.state.level < v.unlockLevel;
      const canAfford = this.app.state.cash >= v.unlockCost;

      const card = document.createElement('div');
      card.className = `list-card venue-card${active ? ' ready' : ''}`;
      card.style.borderColor = active ? v.palette.accent : 'rgba(180, 90, 255, 0.3)';
      card.innerHTML = `
        <div class="venue-thumb-wrap" style="border-color:${v.palette.accent}">
          <img class="venue-thumb" src="${v.backdropUrl || ''}" alt="${v.name} exterior view" loading="lazy">
        </div>
        <div class="list-card-info">
          <div class="list-card-title" style="color:${v.palette.accent}">${v.name} <span class="meta-caption">&bull; ${v.subtitle}</span></div>
          <div class="list-card-sub">${v.description}</div>
          <div class="list-card-rewards">Bonus: ${v.perkLabel}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (active) {
        btn.className = 'btn btn-cyan btn-sm';
        btn.textContent = 'ACTIVE';
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'btn btn-green btn-sm';
        btn.textContent = 'TRAVEL';
      } else if (lvlLocked) {
        btn.className = 'btn btn-ghost btn-sm';
        btn.textContent = `LV ${v.unlockLevel}`;
        btn.disabled = true;
      } else {
        btn.className = 'btn btn-gold btn-sm';
        btn.textContent = `UNLOCK $${v.unlockCost.toLocaleString()}`;
        btn.disabled = !canAfford;
      }

      btn.addEventListener('click', () => {
        if (this.app.venues.unlockOrSwitch(v.id)) {
          this.renderVenuesModal();
        }
      });

      card.appendChild(btn);
      list.appendChild(card);
    }
  }

  renderDjModal() {
    this._renderDjBoothUpgrade();
    this.genreListEl.innerHTML = '';
    for (const genre of Object.values(CONFIG.GENRES)) {
      const active = this.app.state.currentGenre === genre.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `genre-card${active ? ' active' : ''}`;
      btn.style.borderColor = active ? genre.color : 'rgba(255,255,255,0.18)';
      btn.innerHTML = `
        <span class="genre-name" style="color:${genre.color}">${genre.name}</span>
        <span class="genre-bpm">${genre.bpm} BPM${active ? ' &bull; PLAYING' : ''}</span>
      `;
      btn.addEventListener('click', () => {
        if (this.app.state.currentGenre !== genre.id) {
          this.app.state.currentGenre = genre.id;
          this.app.state.stats.genreSwitches += 1;
          this.app.audio.setGenre(genre.id);
          this.app.audio.sfxClick();
          this.app.showToast(`Now spinning: ${genre.name} (${genre.bpm} BPM)`, 'toast-magenta', 2200);
          this.app.missions.checkAll();
          this.app.storage.save();
          this.renderDjModal();
        }
      });
      this.genreListEl.appendChild(btn);
    }
    this._updateHypeButtonUI();
    this._renderProDjs();
  }

  _renderDjBoothUpgrade() {
    const box = document.getElementById('dj-booth-upgrade-box');
    if (!box) return;
    const booth = this.app.build.getMainDjBooth();
    if (!booth) {
      box.innerHTML = `<p class="modal-hint">No Main DJ Booth placed yet — place one from Shop.</p>`;
      return;
    }
    const lv = booth.upgradeLevel || 1;
    const cur = getDjBoothTier(lv);
    const isMax = lv >= DJ_BOOTH_TIERS.length;
    const next = isMax ? null : getDjBoothTier(lv + 1);
    const canAfford = next && this.app.state.cash >= next.upgradeCost;

    box.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'hype-drop-box';
    card.style.borderColor = '#00f0ff';
    card.style.background = 'rgba(0, 240, 255, 0.08)';

    const topRow = document.createElement('div');
    topRow.className = 'dj-upgrade-row';

    // Live Mini Canvas Preview (140x90) of current DJ Booth tier
    const previewWrap = document.createElement('div');
    previewWrap.className = 'dj-preview-wrap';
    const previewCanvas = document.createElement('canvas');
    const pw = 140;
    const ph = 90;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    previewCanvas.width = pw * dpr;
    previewCanvas.height = ph * dpr;
    previewCanvas.setAttribute('aria-label', `DJ Booth Level ${lv} preview`);
    const pctx = previewCanvas.getContext('2d');
    if (pctx) {
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pctx.clearRect(0, 0, pw, ph);
      const mockBooth = {
        gx: 0,
        gy: 0,
        w: cur.w,
        h: cur.h,
        rotation: 0,
        spriteKey: 'dj_booth_basic',
        upgradeLevel: lv,
      };
      const center = gridToWorld(cur.w / 2, cur.h / 2);
      const scale = lv >= 6 ? 0.54 : 0.68;
      const yBias = lv >= 6 ? 76 : 68;
      const genreColor = (CONFIG.GENRES[this.app.state.currentGenre] || CONFIG.GENRES.house).color;
      pctx.save();
      pctx.translate(pw / 2 - center.x * scale, yBias - center.y * scale);
      pctx.scale(scale, scale);
      SpriteRenderer.drawFurniture(pctx, mockBooth, {
        time: this.app.engine ? this.app.engine.time : 1.2,
        beatIntensity: 0.78,
        genreColor,
        isRaveRush: false,
        _bypassCache: true,
      });
      pctx.restore();
    }
    previewWrap.appendChild(previewCanvas);

    const meta = document.createElement('div');
    meta.className = 'hype-drop-meta';
    meta.innerHTML = `
      <strong>MAIN DJ BOOTH &mdash; LV ${lv} / ${DJ_BOOTH_TIERS.length}: ${cur.name}</strong>
      <span>Compact ${cur.w}&times;${cur.h} &bull; +${cur.hype} Hype${next ? ` &rarr; Next: <strong>${next.name}</strong> (+${next.hype} Hype)` : ' &bull; LEGENDARY MAX STAGE!'}</span>
      <span style="font-size:0.75rem;opacity:0.85">${cur.desc}</span>
    `;

    topRow.appendChild(previewWrap);
    topRow.appendChild(meta);
    card.appendChild(topRow);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isMax ? 'btn btn-ghost btn-lg' : 'btn btn-gold btn-lg';
    btn.disabled = isMax || !canAfford;
    btn.textContent = isMax
      ? 'MAX LEVEL (LV 10 LEGEND)'
      : `UPGRADE TO LV ${next.level} ($${next.upgradeCost.toLocaleString()})`;
    btn.addEventListener('click', () => {
      if (this.app.build.upgradeDjBooth()) this.renderDjModal();
    });
    card.appendChild(btn);
    box.appendChild(card);
  }

  _renderProDjs() {
    const wrap = document.getElementById('pro-dj-section');
    if (!wrap || !this.app.dj) return;
    const djState = this.app.dj.getState();
    const activeDj = this.app.dj.getActiveDj();
    wrap.innerHTML = '';

    const remSec = Math.ceil(djState.shiftRemaining || 0);
    const remFmt = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;

    const header = document.createElement('div');
    header.className = 'hype-drop-box';
    header.innerHTML = `
      <div class="hype-drop-meta">
        <strong>PRO DJ ROSTER &amp; ULTIMATE</strong>
        <span>Active: ${activeDj ? `${activeDj.name} (+${activeDj.hypeBonus} Hype, ${remFmt} left)` : 'Owner Deck'} &bull; DJ XP: ${djState.xp || 0} &bull; Gauge: ${Math.floor(djState.gauge || 0)}/100</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.floor(djState.gauge || 0))}%"></div></div>
    `;
    const ultBtn = document.createElement('button');
    ultBtn.type = 'button';
    ultBtn.className = 'btn btn-gold btn-lg';
    ultBtn.disabled = !activeDj || (djState.gauge || 0) < 100 || this.app.dj.isUltimateActive() || this.app.dj.ultimateCooldown > 0;
    ultBtn.textContent = this.app.dj.isUltimateActive()
      ? `ULTIMATE ACTIVE (${Math.ceil(this.app.dj.ultimateTimer)}s)`
      : activeDj
        ? `ULTIMATE: ${activeDj.ultimateName.toUpperCase()} (${Math.floor(djState.gauge || 0)}%)`
        : 'BOOK A PRO DJ TO UNLOCK ULTIMATE';
    ultBtn.addEventListener('click', () => {
      if (this.app.dj.triggerUltimate()) this.renderDjModal();
    });
    header.appendChild(ultBtn);

    const skillRow = document.createElement('div');
    skillRow.className = 'settings-row';
    for (const branch of ['performance', 'popularity', 'technical']) {
      const lvl = djState.skills[branch] || 0;
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = 'btn btn-cyan btn-sm';
      sb.disabled = lvl >= 3 || (djState.xp || 0) < (lvl + 1) * 50;
      sb.textContent = lvl >= 3 ? `${branch.toUpperCase()} MAX` : `${branch.toUpperCase()} LV${lvl} (${(lvl + 1) * 50} XP)`;
      sb.addEventListener('click', () => {
        if (this.app.dj.upgradeSkill(branch)) this.renderDjModal();
      });
      skillRow.appendChild(sb);
    }
    header.appendChild(skillRow);
    wrap.appendChild(header);

    // Current vs Preview DJ Comparison Strip
    const compareBar = document.createElement('div');
    compareBar.className = 'dj-compare-bar';
    const renderCompare = (previewDj) => {
      const curName = activeDj ? `${activeDj.name} (+${activeDj.hypeBonus} Hype • ${activeDj.passiveLabel})` : 'Auto-Playlist (No Active DJ)';
      const selName = previewDj ? `${previewDj.name} (+${previewDj.hypeBonus} Hype • ${previewDj.passiveLabel})` : 'Arahkan kursor / tap kartu DJ untuk bandingkan';
      compareBar.innerHTML = `
        <div><span class="meta-caption">CURRENT ON DECK:</span> <strong>${curName}</strong></div>
        <div><span class="meta-caption">PREVIEW:</span> <strong style="color:${previewDj ? previewDj.color : '#00f0ff'}">${selName}</strong></div>
      `;
    };
    renderCompare(null);
    wrap.appendChild(compareBar);

    // 6 Pro DJs with Portrait Canvas, Signature Aura, Hover Beat-Bounce & Hourly Rate ($/hr)
    for (const dj of PRO_DJS) {
      const isCurrent = activeDj && activeDj.id === dj.id;
      const card = document.createElement('div');
      card.className = `dj-portrait-card dj-showcase-card${isCurrent ? ' ready' : ''}`;
      card.style.setProperty('--dj-accent', dj.color);
      card.addEventListener('mouseenter', () => renderCompare(dj));
      card.addEventListener('focusin', () => renderCompare(dj));

      const frame = document.createElement('div');
      frame.className = 'dj-portrait-frame';
      frame.style.borderColor = dj.color;
      frame.style.boxShadow = `0 0 14px ${dj.color}44`;
      const c = document.createElement('canvas');
      c.width = 60;
      c.height = 60;
      SpriteRenderer.renderSelfiePortrait(c, dj.avatar || {}, true);
      frame.appendChild(c);

      const info = document.createElement('div');
      info.className = 'list-card-info';
      info.innerHTML = `
        <div class="list-card-title" style="color:${dj.color}">${dj.name} <span class="meta-caption">&bull; ${dj.genre.toUpperCase()}</span></div>
        <div class="list-card-sub"><strong style="color:#ff2eb8">+${dj.hypeBonus} Hype</strong> &bull; <span style="color:${dj.color}">${dj.passiveLabel}</span> &bull; Ult: ${dj.ultimateName}</div>
        <div class="list-card-rewards">$${dj.hourlyRate.toLocaleString()}/hr${isCurrent ? ` &bull; ON DECK (${remFmt})` : ''}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isCurrent ? 'btn btn-cyan btn-sm' : 'btn btn-green btn-sm';
      btn.disabled = this.app.state.cash < dj.hourlyRate;
      btn.textContent = isCurrent ? `+1 HR ($${dj.hourlyRate})` : `HIRE $${dj.hourlyRate}/hr`;
      btn.addEventListener('click', () => {
        if (this.app.dj.hireForHour(dj.id)) this.renderDjModal();
      });

      card.appendChild(frame);
      card.appendChild(info);
      card.appendChild(btn);
      wrap.appendChild(card);
    }
  }

  openDanceModal() {
    this.app.closeAllOverlays();
    this.renderDanceModal();
    document.getElementById('modal-dance')?.classList.remove('hidden');
    this.app.audio.sfxClick();
  }

  renderDanceModal() {
    const list = document.getElementById('dance-move-list');
    if (!list || !this.app.dance) return;
    const st = this.app.dance.getState();
    list.innerHTML = '';

    for (const move of DANCE_MOVES) {
      const unlocked = this.app.dance.isMoveUnlocked(move.id);
      const equipped = st.equippedMove === move.id;
      const card = document.createElement('div');
      card.className = `list-card${equipped ? ' ready' : ''}`;
      card.innerHTML = `
        <div class="list-card-info">
          <div class="list-card-title">${move.name} <span class="meta-caption">(${move.rarity})</span></div>
          <div class="list-card-sub">${move.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = equipped ? 'btn btn-cyan' : (unlocked ? 'btn btn-green' : 'btn btn-ghost');
      btn.disabled = equipped || !unlocked;
      btn.textContent = equipped ? 'EQUIPPED' : (unlocked ? 'EQUIP' : (move.eventUnlock ? 'WIN BATTLE' : (move.legendary ? 'LEGENDARY' : `LV ${move.unlockLevel}`)));
      btn.addEventListener('click', () => {
        if (this.app.dance.equipMove(move.id)) this.renderDanceModal();
      });
      card.appendChild(btn);
      list.appendChild(card);
    }
  }

  openDanceBattle() {
    this.app.closeAllOverlays();
    const res = this.app.dance.startBattle();
    this._highlightBattlePad(res.pattern[0], 0, 0);
    document.getElementById('modal-dance-battle')?.classList.remove('hidden');
  }

  _highlightBattlePad(expectedIdx, step, score) {
    const status = document.getElementById('battle-status');
    if (status) status.textContent = `Step ${step + 1}/6 — Tap PAD ${expectedIdx + 1}! (Score: ${score})`;
    document.querySelectorAll('.battle-pad').forEach((btn) => {
      const idx = Number(btn.dataset.zone);
      btn.style.boxShadow = idx === expectedIdx ? '0 0 22px #ffd700' : 'none';
      btn.style.transform = idx === expectedIdx ? 'scale(1.04)' : 'scale(1)';
    });
  }

  _updateHypeButtonUI() {
    if (this.hypeDropTimer > 0) {
      this.hypeBtnEl.disabled = true;
      this.hypeBtnEl.textContent = `HYPE ACTIVE (${Math.ceil(this.hypeDropTimer)}s)`;
      this.hypeStatusEl.textContent = '2x dance speed & 2x tips active right now!';
    } else if (this.hypeDropCooldown > 0) {
      this.hypeBtnEl.disabled = true;
      this.hypeBtnEl.textContent = `COOLDOWN (${Math.ceil(this.hypeDropCooldown)}s)`;
      this.hypeStatusEl.textContent = 'Crowd catching breath before the next drop.';
    } else {
      this.hypeBtnEl.disabled = false;
      this.hypeBtnEl.textContent = 'TRIGGER HYPE DROP';
      this.hypeStatusEl.textContent = 'Ready — 15s of 2x dance speed & 2x tips';
    }
  }

  triggerHypeDrop() {
    if (this.hypeDropCooldown > 0 || this.hypeDropTimer > 0) return;
    this.hypeDropTimer = 15;
    this.hypeDropCooldown = 45;
    this.app.state.stats.hypeDropsUsed += 1;
    this.app.crowd.sendOwnerToDjBooth();
    const djBooth = this.app.build?.getDjBooth?.() || null;
    if (this.app.dance?.triggerDjDropReaction) {
      this.app.dance.triggerDjDropReaction(djBooth ? { gx: djBooth.gx + 1, gy: djBooth.gy + 0.5 } : null);
    }
    this.app.audio.sfxHypeDrop();
    this.app.particles.spawnConfetti(6.5, 6.5, 36);
    this.app.particles.spawnFloatingText(6.5, 6.5, 'HYPE DROP!', '#ff2eb8', -72);
    this.app.showToast('HYPE DROP! Your Owner hits the decks — 2x dance & 2x tips for 15s!', 'toast-magenta', 3200);
    this.app.missions.checkAll();
    this._updateHypeButtonUI();
  }

  openStaffModal() {
    this.app.closeAllOverlays();
    this.renderStaffModal();
    document.getElementById('modal-staff').classList.remove('hidden');
    this.app.audio.sfxClick();
  }

  renderStaffModal() {
    this.staffListEl.innerHTML = '';
    const totalHourly = this.app.getTotalHourlyPayroll ? this.app.getTotalHourlyPayroll() : 0;
    const sumEl = document.getElementById('staff-payroll-summary');
    if (sumEl) {
      sumEl.innerHTML = `<span>Total Staff Payroll: <strong style="color:#ffd700">$${totalHourly.toLocaleString()}/hr</strong> (billed every 45s)</span>`;
    }

    for (const def of STAFF_CATALOG) {
      const count = this.app.state.staffCounts[def.id] || 0;
      const maxed = count >= def.maxCount;
      const cost = def.baseCost + count * 150;
      const canAfford = this.app.state.cash >= cost;

      const card = document.createElement('div');
      card.className = 'list-card';
      card.innerHTML = `
        <div class="list-card-info">
          <div class="list-card-title" style="color:${def.color}">${def.name} (${count} / ${def.maxCount})</div>
          <div class="list-card-sub">${def.description}</div>
          <div class="list-card-rewards">Wage: $${def.hourlyWage}/hr each${count > 0 ? ` ($${count * def.hourlyWage}/hr total)` : ''}</div>
        </div>
      `;

      const actions = document.createElement('div');
      actions.className = 'staff-actions';

      if (count > 0) {
        const fireBtn = document.createElement('button');
        fireBtn.type = 'button';
        fireBtn.className = 'btn btn-danger btn-sm';
        fireBtn.textContent = 'FIRE -1';
        fireBtn.addEventListener('click', () => {
          this.app.state.staffCounts[def.id] = Math.max(0, count - 1);
          this.app.crowd.syncStaffFromState();
          this.app.audio.sfxClick();
          this.app.showToast(`Dismissed 1 ${def.name} (-$${def.hourlyWage}/hr).`, 'toast-gold', 2000);
          this.app.storage.save(true);
          this.renderStaffModal();
        });
        actions.appendChild(fireBtn);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = maxed ? 'btn btn-ghost btn-sm' : 'btn btn-green btn-sm';
      btn.textContent = maxed ? 'MAXED' : `HIRE $${cost}`;
      btn.disabled = maxed || !canAfford;
      btn.addEventListener('click', () => {
        if (maxed || this.app.state.cash < cost) return;
        this.app.state.cash -= cost;
        this.app.state.staffCounts[def.id] = count + 1;
        this.app.crowd.syncStaffFromState();
        this.app.audio.sfxCash();
        this.app.showToast(`Hired ${def.name}! ($${def.hourlyWage}/hr wage)`, 'toast-green', 2200);
        this.app.missions.checkAll();
        this.app.updateHud();
        this.app.storage.save();
        this.renderStaffModal();
      });
      actions.appendChild(btn);

      card.appendChild(actions);
      this.staffListEl.appendChild(card);
    }
  }
}
