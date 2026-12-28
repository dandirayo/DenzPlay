import { CONFIG } from './config.js';
import { CATALOG_ITEMS, getCatalogItem, getDjBoothTier, DJ_BOOTH_TIERS } from './catalog.js';
import { thumbnailCache } from './assets.js';

export class BuildManager {
  constructor(app) {
    this.app = app;
    this.mode = 'NORMAL'; // 'NORMAL' | 'PLACE' | 'EDIT'
    this.activeCategory = 'dance';
    this.ghostItem = null; // { id, gx, gy, w, h, rotation, isFloor, movingUid }
    this.selectedUid = null;
    this.baseHype = 0;
    this.totalHype = 0;
    this.totalCapacity = CONFIG.BASE_CAPACITY;
    this.hasVarietyBonus = false;
    this.uidCounter = 1;

    this.drawerEl = document.getElementById('drawer-shop');
    this.gridEl = document.getElementById('shop-grid');
    this.placeBarEl = document.getElementById('placement-bar');
    this.placeLabelEl = document.getElementById('placement-label');
    this.placeConfirmBtn = document.getElementById('btn-place-confirm');
    this.placeRotateBtn = document.getElementById('btn-place-rotate');
    this.placeCancelBtn = document.getElementById('btn-place-cancel');
    this.placeClearBtn = document.getElementById('btn-place-clear');
    this.tileToolGroupEl = document.getElementById('tile-tool-group');
    this.editBarEl = document.getElementById('edit-bar');
    this.editLabelEl = document.getElementById('edit-label');
    this.editToggleBtn = document.getElementById('btn-edit');

    // Continuous & bulk floor-tile painting state
    this.tileTool = 'PAINT'; // 'PAINT' | 'RECT' | 'PAN'
    this.tileQueue = [];
    this.rectStart = null;
    this.rectPreview = [];
    this.isPainting = false;

    this._bindUI();
  }

  _bindUI() {
    document.querySelectorAll('#shop-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.dataset.cat;
        document.querySelectorAll('#shop-tabs .tab-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        this.renderShop();
        this.app.audio.sfxClick();
      });
    });

    document.getElementById('btn-place-confirm').addEventListener('click', () => this.confirmPlacement());
    document.getElementById('btn-place-rotate').addEventListener('click', () => this.rotateGhost());
    document.getElementById('btn-place-cancel').addEventListener('click', () => this.cancelMode());
    this.placeClearBtn?.addEventListener('click', () => {
      this.clearTileQueue();
      this.app.audio.sfxClick();
    });
    document.querySelectorAll('#tile-tool-group .tile-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setTileTool(btn.dataset.tileTool || 'PAINT');
        this.app.audio.sfxClick();
      });
    });

    document.getElementById('btn-edit-rotate').addEventListener('click', () => this.rotateSelectedInPlace());
    document.getElementById('btn-edit-move').addEventListener('click', () => this.startMoveSelected());
    document.getElementById('btn-edit-sell').addEventListener('click', () => this.sellSelected());
    document.getElementById('btn-edit-cancel').addEventListener('click', () => this.cancelMode());
  }

  createInstance(id, gx, gy, rotationOrBool = 0, uid = null, upgradeLevel = 1) {
    const def = getCatalogItem(id);
    if (!def) return null;
    const isDj = id === 'dj_booth_basic' || id === 'dj_booth_pro';
    const normId = isDj ? 'dj_booth_basic' : id;
    const djLv = isDj ? Math.max(1, Math.min(DJ_BOOTH_TIERS.length, upgradeLevel || (id === 'dj_booth_pro' ? 4 : 1))) : 1;
    const djTier = isDj ? getDjBoothTier(djLv) : null;

    const rotation = typeof rotationOrBool === 'boolean'
      ? (rotationOrBool ? 1 : 0)
      : ((Number(rotationOrBool) || 0) % 4 + 4) % 4;
    const swapped = rotation % 2 === 1;
    const baseW = djTier ? djTier.w : def.w;
    const baseH = djTier ? djTier.h : def.h;
    const assignedUid = uid || `item_${this.uidCounter++}_${Date.now().toString(36)}`;
    return {
      uid: assignedUid,
      id: normId,
      name: djTier ? `${djTier.name} (Lv ${djLv})` : def.name,
      category: def.category,
      spriteKey: normId,
      isFloor: Boolean(def.isFloor),
      isKitchen: Boolean(def.isKitchen),
      isDining: Boolean(def.isDining),
      isVip: Boolean(def.isVip),
      isUniqueDjBooth: isDj,
      upgradeLevel: isDj ? djLv : 1,
      seats: def.seats || 0,
      servedItems: [],
      hype: djTier ? djTier.hype : def.hype,
      capacityBonus: def.capacityBonus,
      incomeBonus: def.incomeBonus,
      sellValue: def.sellValue,
      gx,
      gy,
      rotation,
      rotated: swapped,
      w: swapped ? baseH : baseW,
      h: swapped ? baseW : baseH,
    };
  }

  getMainDjBooth() {
    return this.app.state.placedItems.find((i) => i.id === 'dj_booth_basic' || i.isUniqueDjBooth) || null;
  }

  upgradeDjBooth() {
    const booth = this.getMainDjBooth();
    if (!booth) {
      this.app.showToast('Place your Main DJ Booth first!', 'toast-error');
      return false;
    }
    const curLv = booth.upgradeLevel || 1;
    if (curLv >= DJ_BOOTH_TIERS.length) {
      this.app.showToast('DJ Booth is already at MAX Level 10!', 'toast-gold');
      return false;
    }
    const nextTier = getDjBoothTier(curLv + 1);
    if (this.app.state.cash < nextTier.upgradeCost) {
      this.app.audio.sfxError();
      this.app.showToast(`Need $${nextTier.upgradeCost.toLocaleString()} to upgrade to Lv ${nextTier.level}.`, 'toast-error');
      return false;
    }

    const swapped = (booth.rotation || 0) % 2 === 1;
    const nextW = swapped ? nextTier.h : nextTier.w;
    const nextH = swapped ? nextTier.w : nextTier.h;

    this.app.state.cash -= nextTier.upgradeCost;
    booth.w = nextW;
    booth.h = nextH;
    booth.gx = Math.max(0, Math.min(CONFIG.GRID_SIZE - nextW, booth.gx));
    booth.gy = Math.max(0, Math.min(CONFIG.GRID_SIZE - nextH, booth.gy));
    booth.upgradeLevel = nextTier.level;
    booth.hype = nextTier.hype;
    booth.name = `${nextTier.name} (Lv ${nextTier.level})`;

    this.recomputeStats();
    this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
    this.app.audio.sfxLevelUp();
    this.app.particles.spawnConfetti(booth.gx + booth.w / 2, booth.gy + booth.h / 2, 38);
    this.app.particles.spawnFloatingText(booth.gx + booth.w / 2, booth.gy + booth.h / 2, `DJ BOOTH LV ${nextTier.level}!`, '#ffd700', -64);
    this.app.showToast(`Upgraded to ${nextTier.name} (Lv ${nextTier.level}, +${nextTier.hype} Hype)!`, 'toast-gold', 3400);
    this.app.missions.checkAll();
    this.app.updateHud();
    this.app.storage.save(true);
    return true;
  }

  toggleShop() {
    const open = this.drawerEl.classList.contains('hidden');
    this.app.closeAllOverlays();
    if (open) {
      this.renderShop();
      this.drawerEl.classList.remove('hidden');
      this.app.audio.sfxClick();
    }
  }

  toggleEditMode() {
    this.app.closeAllOverlays();
    if (this.mode === 'EDIT' || this.mode === 'PLACE') {
      this.cancelMode();
    } else {
      this.mode = 'EDIT';
      this.selectedUid = null;
      this.editToggleBtn.classList.add('active');
      this.editToggleBtn.setAttribute('aria-pressed', 'true');
      this.app.showToast('Edit mode: tap any furniture to rotate, move, or sell.', 'toast-magenta', 2500);
      this.app.audio.sfxClick();
    }
  }

  renderShop() {
    const items = CATALOG_ITEMS.filter((i) => i.category === this.activeCategory && !i.legacyOnly);
    this.gridEl.innerHTML = '';
    const existingDj = this.getMainDjBooth();

    for (const def of items) {
      const isOwnedUniqueDj = Boolean(def.isUniqueDjBooth && existingDj);
      const locked = !isOwnedUniqueDj && this.app.state.level < def.unlockLevel;
      const canAfford = this.app.state.cash >= def.cost;
      const thumbUrl = thumbnailCache.get(def.id) || '';

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `shop-card${locked ? ' locked' : ''}`;
      card.disabled = locked;

      const metaParts = [`<span class="tag-hype">+${isOwnedUniqueDj ? existingDj.hype : def.hype} Hype</span>`];
      if (def.capacityBonus) metaParts.push(`<span class="tag-cap">+${def.capacityBonus} Cap</span>`);
      if (def.incomeBonus) metaParts.push(`<span class="tag-inc">+$${def.incomeBonus} Drink</span>`);

      const priceHtml = isOwnedUniqueDj
        ? `<span class="shop-lock">OWNED LV ${existingDj.upgradeLevel || 1}/10 &bull; UPGRADE</span>`
        : `<span class="shop-price" style="opacity:${canAfford || locked ? 1 : 0.65}">$${def.cost.toLocaleString()}</span>${locked ? `<span class="shop-lock">LV ${def.unlockLevel}</span>` : ''}`;

      card.innerHTML = `
        <div class="shop-thumb-wrap">
          ${thumbUrl ? `<img class="shop-item-thumb" src="${thumbUrl}" alt="${def.name}">` : ''}
        </div>
        <div class="shop-card-top">
          <span class="shop-card-name">${isOwnedUniqueDj ? existingDj.name : def.name}</span>
          <span class="shop-card-size">${isOwnedUniqueDj ? `${existingDj.w}&times;${existingDj.h}` : `${def.w}&times;${def.h}`}</span>
        </div>
        <div class="shop-card-desc">${isOwnedUniqueDj ? 'Only 1 DJ Booth per club. Tap to upgrade!' : def.description}</div>
        <div class="shop-card-meta">${metaParts.join('')}</div>
        <div class="shop-card-footer">${priceHtml}</div>
      `;

      card.addEventListener('click', () => {
        if (isOwnedUniqueDj) {
          this.app.gameplay.openDjModal();
          return;
        }
        if (locked) return;
        if (this.app.state.cash < def.cost) {
          this.app.audio.sfxError();
          this.app.showToast(`Need $${def.cost.toLocaleString()} to buy ${def.name}.`, 'toast-error');
          return;
        }
        this.startPlacement(def.id);
      });

      this.gridEl.appendChild(card);
    }
  }

  startPlacement(itemId, movingItem = null) {
    const def = getCatalogItem(itemId);
    if (!def) return;
    this.drawerEl.classList.add('hidden');
    this.editBarEl.classList.add('hidden');
    this.mode = 'PLACE';
    this.editToggleBtn.classList.add('active');
    this.editToggleBtn.setAttribute('aria-pressed', 'true');

    const rotation = movingItem ? (movingItem.rotation || 0) : 0;
    const swapped = rotation % 2 === 1;
    const baseW = (movingItem && movingItem.isUniqueDjBooth) ? getDjBoothTier(movingItem.upgradeLevel || 1).w : def.w;
    const baseH = (movingItem && movingItem.isUniqueDjBooth) ? getDjBoothTier(movingItem.upgradeLevel || 1).h : def.h;
    const effW = swapped ? baseH : baseW;
    const effH = swapped ? baseW : baseH;
    const gx = movingItem ? movingItem.gx : 6;
    const gy = movingItem ? movingItem.gy : 6;

    this.ghostItem = {
      id: def.id,
      name: movingItem ? movingItem.name : def.name,
      spriteKey: def.spriteKey,
      isFloor: def.isFloor,
      upgradeLevel: movingItem ? (movingItem.upgradeLevel || 1) : 1,
      cost: def.cost,
      rotation,
      rotated: swapped,
      w: effW,
      h: effH,
      gx: Math.max(0, Math.min(CONFIG.GRID_SIZE - effW, gx)),
      gy: Math.max(0, Math.min(CONFIG.GRID_SIZE - effH, gy)),
      movingUid: movingItem ? movingItem.uid : null,
    };

    this.tileQueue = [];
    this.rectStart = null;
    this.rectPreview = [];
    this.isPainting = false;
    if (this.isContinuousFloorMode()) {
      this.setTileTool('PAINT');
      this.app.showToast('Drag to paint or fill tiles, tap PLACE to build batch!', 'toast-cyan', 2800);
    } else {
      this.tileToolGroupEl?.classList.add('hidden');
      this.placeClearBtn?.classList.add('hidden');
      this.placeRotateBtn?.classList.remove('hidden');
      if (this.placeCancelBtn) this.placeCancelBtn.textContent = '✕ CANCEL';
      if (this.placeConfirmBtn) this.placeConfirmBtn.textContent = '✓ PLACE';
    }
    this.updatePlacementBar();
    this.placeBarEl.classList.remove('hidden');
    this.app.audio.sfxClick();
  }

  isContinuousFloorMode() {
    return Boolean(this.mode === 'PLACE' && this.ghostItem && this.ghostItem.isFloor && !this.ghostItem.movingUid);
  }

  setTileTool(tool) {
    this.tileTool = tool === 'RECT' || tool === 'PAN' ? tool : 'PAINT';
    this.rectStart = null;
    this.rectPreview = [];
    document.querySelectorAll('#tile-tool-group .tile-tool-btn').forEach((btn) => {
      const active = btn.dataset.tileTool === this.tileTool;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    this.updatePlacementBar();
  }

  canPlaceFloorAt(tx, ty) {
    const b = this.getActiveTierDef();
    if (tx < b.minX || ty < b.minY || tx > b.maxX || ty > b.maxY) return false;
    return this.isValidPlacement({ gx: tx, gy: ty, w: 1, h: 1, isFloor: true, movingUid: null });
  }

  addTileToQueue(tx, ty) {
    if (!this.isContinuousFloorMode() || !this.canPlaceFloorAt(tx, ty)) return false;
    if (this.tileQueue.some((t) => t.gx === tx && t.gy === ty)) return false;
    this.tileQueue.push({ gx: tx, gy: ty });
    this.ghostItem.gx = tx;
    this.ghostItem.gy = ty;
    this.updatePlacementBar();
    return true;
  }

  toggleTileInQueue(tx, ty) {
    if (!this.isContinuousFloorMode()) return false;
    const existingIdx = this.tileQueue.findIndex((t) => t.gx === tx && t.gy === ty);
    if (existingIdx !== -1) {
      this.tileQueue.splice(existingIdx, 1);
      this.updatePlacementBar();
      this.app.audio.sfxClick();
      return true;
    }
    if (!this.canPlaceFloorAt(tx, ty)) {
      this.app.audio.sfxError();
      return false;
    }
    this.tileQueue.push({ gx: tx, gy: ty });
    this.ghostItem.gx = tx;
    this.ghostItem.gy = ty;
    this.updatePlacementBar();
    this.app.audio.sfxClick();
    return true;
  }

  setRectPreview(sx, sy, ex, ey) {
    if (!this.isContinuousFloorMode()) return;
    const minX = Math.max(0, Math.min(sx, ex));
    const maxX = Math.min(CONFIG.GRID_SIZE - 1, Math.max(sx, ex));
    const minY = Math.max(0, Math.min(sy, ey));
    const maxY = Math.min(CONFIG.GRID_SIZE - 1, Math.max(sy, ey));
    const list = [];
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        list.push({ gx: x, gy: y, valid: this.canPlaceFloorAt(x, y) });
      }
    }
    this.rectPreview = list;
    this.ghostItem.gx = Math.max(0, Math.min(CONFIG.GRID_SIZE - 1, ex));
    this.ghostItem.gy = Math.max(0, Math.min(CONFIG.GRID_SIZE - 1, ey));
    this.updatePlacementBar();
  }

  commitRectPreview() {
    if (!this.rectPreview.length) return 0;
    let added = 0;
    for (const cell of this.rectPreview) {
      if (!cell.valid) continue;
      if (!this.tileQueue.some((t) => t.gx === cell.gx && t.gy === cell.gy)) {
        this.tileQueue.push({ gx: cell.gx, gy: cell.gy });
        added++;
      }
    }
    this.rectPreview = [];
    this.rectStart = null;
    if (added > 0) this.app.audio.sfxClick();
    this.updatePlacementBar();
    return added;
  }

  clearTileQueue() {
    this.tileQueue = [];
    this.rectStart = null;
    this.rectPreview = [];
    this.updatePlacementBar();
  }

  getQueuedValidTiles() {
    if (this.tileQueue.length > 0) {
      return this.tileQueue.filter((t) => this.canPlaceFloorAt(t.gx, t.gy));
    }
    if (this.ghostItem && this.canPlaceFloorAt(this.ghostItem.gx, this.ghostItem.gy)) {
      return [{ gx: this.ghostItem.gx, gy: this.ghostItem.gy }];
    }
    return [];
  }

  _advanceGhostToNextOpenFloor(fromGx, fromGy) {
    let best = null;
    let bestDist = Infinity;
    for (let y = 0; y < CONFIG.GRID_SIZE; y++) {
      for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
        if (!this.canPlaceFloorAt(x, y)) continue;
        const dist = Math.abs(x - fromGx) + Math.abs(y - fromGy);
        if (dist > 0 && dist < bestDist) {
          bestDist = dist;
          best = { gx: x, gy: y };
        }
      }
    }
    if (best && this.ghostItem) {
      this.ghostItem.gx = best.gx;
      this.ghostItem.gy = best.gy;
    }
  }

  updatePlacementBar() {
    if (!this.ghostItem || !this.placeLabelEl) return;
    if (!this.isContinuousFloorMode()) {
      this.placeLabelEl.classList.remove('is-over-budget');
      this.placeLabelEl.textContent = this.ghostItem.movingUid
        ? `Moving: ${this.ghostItem.name}`
        : `${this.ghostItem.name} ($${this.ghostItem.cost})`;
      if (this.placeConfirmBtn) this.placeConfirmBtn.textContent = '✓ PLACE';
      if (this.placeCancelBtn) this.placeCancelBtn.textContent = '✕ CANCEL';
      this.tileToolGroupEl?.classList.add('hidden');
      this.placeClearBtn?.classList.add('hidden');
      this.placeRotateBtn?.classList.remove('hidden');
      return;
    }

    this.tileToolGroupEl?.classList.remove('hidden');
    if (this.ghostItem.w === 1 && this.ghostItem.h === 1) {
      this.placeRotateBtn?.classList.add('hidden');
    } else {
      this.placeRotateBtn?.classList.remove('hidden');
    }
    if (this.placeCancelBtn) this.placeCancelBtn.textContent = 'DONE';

    const previewTiles = this.rectPreview.length > 0
      ? this.rectPreview.filter((t) => t.valid)
      : this.getQueuedValidTiles();
    const count = previewTiles.length;
    const totalCost = count * this.ghostItem.cost;
    const maxAffordable = Math.floor(this.app.state.cash / this.ghostItem.cost);
    const overBudget = count > maxAffordable;

    this.placeClearBtn?.classList.toggle('hidden', this.tileQueue.length === 0);
    this.placeLabelEl.classList.toggle('is-over-budget', overBudget);

    if (count > 0) {
      this.placeLabelEl.textContent = overBudget
        ? `${this.ghostItem.name} ×${count} ($${totalCost.toLocaleString()} — fits ${maxAffordable})`
        : `${this.ghostItem.name} ×${count} ($${totalCost.toLocaleString()})`;
    } else {
      this.placeLabelEl.textContent = `${this.ghostItem.name} ($${this.ghostItem.cost}/tile)`;
    }

    if (this.placeConfirmBtn) {
      const placeCount = Math.min(count, maxAffordable);
      this.placeConfirmBtn.textContent = placeCount > 1 ? `✓ PLACE (${placeCount})` : '✓ PLACE';
    }
  }

  handleTileTap(tx, ty) {
    if (this.mode === 'PLACE' && this.ghostItem) {
      if (this.isContinuousFloorMode()) {
        this.toggleTileInQueue(tx, ty);
        return true;
      }
      this.ghostItem.gx = Math.max(0, Math.min(CONFIG.GRID_SIZE - this.ghostItem.w, tx));
      this.ghostItem.gy = Math.max(0, Math.min(CONFIG.GRID_SIZE - this.ghostItem.h, ty));
      this.app.audio.sfxClick();
      return true;
    }

    if (this.mode === 'EDIT') {
      const hit = this.getItemAtTile(tx, ty, true);
      if (hit) {
        this.selectedUid = hit.uid;
        this.editLabelEl.textContent = hit.name;
        const sellBtn = document.getElementById('btn-edit-sell');
        if (hit.isUniqueDjBooth || hit.id === 'dj_booth_basic') {
          sellBtn.textContent = 'MAIN BOOTH';
          sellBtn.disabled = true;
        } else {
          sellBtn.textContent = `SELL (+$${hit.sellValue})`;
          sellBtn.disabled = false;
        }
        this.editBarEl.classList.remove('hidden');
        this.app.audio.sfxClick();
      } else {
        this.selectedUid = null;
        this.editBarEl.classList.add('hidden');
      }
      return true;
    }
    return false;
  }

  getItemAtTile(tx, ty, preferSolid = false) {
    const matches = this.app.state.placedItems.filter(
      (i) => tx >= i.gx && tx < i.gx + i.w && ty >= i.gy && ty < i.gy + i.h
    );
    if (!matches.length) return null;
    if (preferSolid) {
      const solid = matches.find((i) => !i.isFloor);
      if (solid) return solid;
    }
    return matches[0];
  }

  getActiveTierDef() {
    const tier = this.app.state?.clubTier;
    return CONFIG.CLUB_TIERS[tier] || CONFIG.CLUB_TIERS[3];
  }

  expandClub() {
    if (this._expandingLock) return false;
    const curTier = this.app.state.clubTier || 1;
    const nextTier = curTier + 1;
    const nextDef = CONFIG.CLUB_TIERS[nextTier];
    if (!nextDef) {
      this.app.showToast('Club sudah mencapai ukuran maksimal (MAX — Grand Nightclub)!', 'toast-gold');
      return false;
    }
    if ((this.app.state.level || 1) < nextDef.reqLevel) {
      this.app.audio.sfxError();
      this.app.showToast(`Butuh Level ${nextDef.reqLevel} untuk ekspansi ke ${nextDef.name}.`, 'toast-error');
      return false;
    }
    if ((this.app.state.cash || 0) < nextDef.cost) {
      this.app.audio.sfxError();
      this.app.showToast(`Butuh $${nextDef.cost.toLocaleString()} untuk ekspansi ke ${nextDef.name}.`, 'toast-error');
      return false;
    }

    this._expandingLock = true;
    const prevCash = this.app.state.cash;
    const prevTier = this.app.state.clubTier;
    try {
      this.app.state.cash -= nextDef.cost;
      this.app.state.clubTier = nextTier;
      this.recomputeStats();
      this.app.pathfinder?.rebuildGrid(this.app.state.placedItems);

      const savedOk = this.app.storage ? this.app.storage.save(true) : true;
      if (savedOk === false) {
        // Rollback transaction if persistence failed
        this.app.state.cash = prevCash;
        this.app.state.clubTier = prevTier;
        this.recomputeStats();
        this.app.pathfinder?.rebuildGrid(this.app.state.placedItems);
        this.app.showToast('Ekspansi dibatalkan karena penyimpanan gagal. Coba lagi.', 'toast-error', 3400);
        return false;
      }

      if (this.app.engine) {
        this.app.engine.expandPreviewTier = null;
        this.app.engine._floorCache = { key: null, canvas: null, ox: 0, oy: 0 };
        this.app.engine.expandFlashTimer = 1.4;
        this.app.engine.fitCameraToViewport(true);
      }
      const cx = (nextDef.minX + nextDef.maxX) / 2;
      const cy = (nextDef.minY + nextDef.maxY) / 2;
      this.app.particles?.spawnConfetti(cx, cy, 46);
      this.app.particles?.spawnFloatingText(cx, cy, `EXPANDED: ${nextDef.name.toUpperCase()}!`, '#28E9F5', -68);
      this.app.audio?.sfxLevelUp();
      this.app.showToast(`Ruangan diperluas ke ${nextDef.name} (${nextDef.size}×${nextDef.size}, maks ${nextDef.maxGuests} tamu)!`, 'toast-green', 3400);
      this.app.updateHud();
      return true;
    } finally {
      this._expandingLock = false;
    }
  }

  isValidPlacement(ghost) {
    if (!ghost) return false;
    const b = this.getActiveTierDef();
    if (
      ghost.gx < b.minX ||
      ghost.gy < b.minY ||
      ghost.gx + ghost.w - 1 > b.maxX ||
      ghost.gy + ghost.h - 1 > b.maxY
    ) {
      return false;
    }

    if (!ghost.isFloor) {
      const ex = CONFIG.ENTRANCE_TILE.gx;
      const ey = CONFIG.ENTRANCE_TILE.gy;
      if (ex >= ghost.gx && ex < ghost.gx + ghost.w && ey >= ghost.gy && ey < ghost.gy + ghost.h) {
        return false;
      }
      if (ex + 1 >= ghost.gx && ex + 1 < ghost.gx + ghost.w && ey >= ghost.gy && ey < ghost.gy + ghost.h) {
        return false;
      }
    }

    for (const item of this.app.state.placedItems) {
      if (ghost.movingUid && item.uid === ghost.movingUid) continue;
      const overlaps =
        ghost.gx < item.gx + item.w &&
        ghost.gx + ghost.w > item.gx &&
        ghost.gy < item.gy + item.h &&
        ghost.gy + ghost.h > item.gy;
      if (!overlaps) continue;
      if (ghost.isFloor && item.isFloor) return false;
      if (!ghost.isFloor && !item.isFloor) return false;
    }
    return true;
  }

  rotateGhost() {
    if (!this.ghostItem) return;
    const def = getCatalogItem(this.ghostItem.id);
    const baseW = this.ghostItem.id === 'dj_booth_basic' ? getDjBoothTier(this.ghostItem.upgradeLevel || 1).w : def.w;
    const baseH = this.ghostItem.id === 'dj_booth_basic' ? getDjBoothTier(this.ghostItem.upgradeLevel || 1).h : def.h;
    const nextRot = ((this.ghostItem.rotation || 0) + 1) % 4;
    const swapped = nextRot % 2 === 1;
    this.ghostItem.rotation = nextRot;
    this.ghostItem.rotated = swapped;
    this.ghostItem.w = swapped ? baseH : baseW;
    this.ghostItem.h = swapped ? baseW : baseH;
    this.ghostItem.gx = Math.max(0, Math.min(CONFIG.GRID_SIZE - this.ghostItem.w, this.ghostItem.gx));
    this.ghostItem.gy = Math.max(0, Math.min(CONFIG.GRID_SIZE - this.ghostItem.h, this.ghostItem.gy));
    this.app.audio.sfxClick();
  }

  rotateSelectedInPlace() {
    const item = this.app.state.placedItems.find((i) => i.uid === this.selectedUid);
    if (!item) return;
    const def = getCatalogItem(item.id);
    if (!def) return;

    const baseW = item.id === 'dj_booth_basic' ? getDjBoothTier(item.upgradeLevel || 1).w : def.w;
    const baseH = item.id === 'dj_booth_basic' ? getDjBoothTier(item.upgradeLevel || 1).h : def.h;
    const nextRot = ((item.rotation || 0) + 1) % 4;
    const swapped = nextRot % 2 === 1;
    const nextW = swapped ? baseH : baseW;
    const nextH = swapped ? baseW : baseH;
    const testCandidate = {
      gx: Math.max(0, Math.min(CONFIG.GRID_SIZE - nextW, item.gx)),
      gy: Math.max(0, Math.min(CONFIG.GRID_SIZE - nextH, item.gy)),
      w: nextW,
      h: nextH,
      isFloor: item.isFloor,
      movingUid: item.uid,
    };

    if (!this.isValidPlacement(testCandidate)) {
      this.app.audio.sfxError();
      this.app.showToast('Not enough room to rotate here — use MOVE first.', 'toast-error');
      return;
    }

    item.rotation = nextRot;
    item.rotated = swapped;
    item.w = nextW;
    item.h = nextH;
    item.gx = testCandidate.gx;
    item.gy = testCandidate.gy;
    this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
    if (this.app.crowd) {
      this.app.crowd.releaseFurnitureOccupants(item.uid);
    }
    this.app.audio.sfxClick();
    this.app.storage.save();
  }

  confirmPlacement() {
    if (!this.ghostItem) return;

    // Continuous & bulk floor-tile placement (keeps PLACE mode open until DONE)
    if (this.isContinuousFloorMode()) {
      const candidates = this.getQueuedValidTiles();
      if (!candidates.length) {
        this.app.audio.sfxError();
        this.app.showToast('Tap or drag empty floor tiles first.', 'toast-error');
        return;
      }
      const maxAffordable = Math.floor(this.app.state.cash / this.ghostItem.cost);
      if (maxAffordable <= 0) {
        this.app.audio.sfxError();
        this.app.showToast('Not enough cash!', 'toast-error');
        return;
      }
      const toPlace = candidates.slice(0, maxAffordable);
      const totalCost = toPlace.length * this.ghostItem.cost;
      this.app.state.cash -= totalCost;

      let totalHypeAdded = 0;
      let sumX = 0;
      let sumY = 0;
      const burstStep = Math.max(1, Math.ceil(toPlace.length / 8));

      toPlace.forEach((cell, idx) => {
        const inst = this.createInstance(this.ghostItem.id, cell.gx, cell.gy, 0);
        this.app.state.placedItems.push(inst);
        totalHypeAdded += inst.hype || 0;
        sumX += inst.gx + 0.5;
        sumY += inst.gy + 0.5;
        if (idx % burstStep === 0) {
          this.app.particles.spawnBurst(inst.gx + 0.5, inst.gy + 0.5, '#39ff14', 8);
        }
      });

      const cx = sumX / toPlace.length;
      const cy = sumY / toPlace.length;
      const last = toPlace[toPlace.length - 1];
      this.app.audio.sfxPlace();
      this.app.particles.spawnFloatingText(
        cx,
        cy,
        toPlace.length > 1 ? `×${toPlace.length} +${totalHypeAdded} HYPE` : `+${totalHypeAdded} HYPE`,
        '#ff2eb8'
      );

      if (toPlace.length < candidates.length) {
        this.app.showToast(
          `Placed ${toPlace.length} of ${candidates.length} tiles (cash limit).`,
          'toast-gold',
          2400
        );
      } else if (toPlace.length > 1) {
        this.app.showToast(`Placed ${toPlace.length} tiles! Keep painting or tap DONE.`, 'toast-green', 2000);
      }

      this.tileQueue = [];
      this.rectStart = null;
      this.rectPreview = [];
      this._advanceGhostToNextOpenFloor(last.gx, last.gy);
      this.recomputeStats();
      this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
      this.app.missions.checkAll();
      this.app.updateHud();
      this.updatePlacementBar();
      this.app.storage.save();
      return;
    }

    if (!this.isValidPlacement(this.ghostItem)) {
      this.app.audio.sfxError();
      this.app.showToast('Cannot place here — tile occupied or blocks entrance.', 'toast-error');
      return;
    }

    if (this.ghostItem.movingUid) {
      const target = this.app.state.placedItems.find((i) => i.uid === this.ghostItem.movingUid);
      if (target) {
        const prev = { gx: target.gx, gy: target.gy, rotation: target.rotation, rotated: target.rotated, w: target.w, h: target.h };
        target.gx = this.ghostItem.gx;
        target.gy = this.ghostItem.gy;
        target.rotation = this.ghostItem.rotation;
        target.rotated = this.ghostItem.rotated;
        target.w = this.ghostItem.w;
        target.h = this.ghostItem.h;
        this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
        const safeTile = this.app.pathfinder.findNearestWalkableTile(prev.gx, prev.gy, true);
        if (!safeTile) {
          Object.assign(target, prev);
          this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
          this.app.audio.sfxError();
          this.app.showToast('Move rejected — no safe open tile for guests.', 'toast-error');
          return;
        }
        if (this.app.crowd) {
          this.app.crowd.releaseFurnitureOccupants(target.uid);
        }
      }
      this.app.audio.sfxPlace();
      this.app.particles.spawnBurst(this.ghostItem.gx + this.ghostItem.w / 2, this.ghostItem.gy + this.ghostItem.h / 2, '#00f0ff', 10);
      this.cancelMode();
    } else {
      if (this.app.state.cash < this.ghostItem.cost) {
        this.app.audio.sfxError();
        this.app.showToast('Not enough cash!', 'toast-error');
        return;
      }
      this.app.state.cash -= this.ghostItem.cost;
      const inst = this.createInstance(this.ghostItem.id, this.ghostItem.gx, this.ghostItem.gy, this.ghostItem.rotation);
      this.app.state.placedItems.push(inst);
      this.app.audio.sfxPlace();
      this.app.particles.spawnBurst(inst.gx + inst.w / 2, inst.gy + inst.h / 2, '#39ff14', 14);
      this.app.particles.spawnFloatingText(inst.gx + inst.w / 2, inst.gy + inst.h / 2, `+${inst.hype} HYPE`, '#ff2eb8');
      this.cancelMode();
    }

    this.recomputeStats();
    this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
    this.app.missions.checkAll();
    this.app.updateHud();
    this.app.storage.save();
  }

  startMoveSelected() {
    const item = this.app.state.placedItems.find((i) => i.uid === this.selectedUid);
    if (!item) return;
    this.startPlacement(item.id, item);
  }

  sellSelected() {
    const idx = this.app.state.placedItems.findIndex((i) => i.uid === this.selectedUid);
    if (idx === -1) return;
    const item = this.app.state.placedItems[idx];
    if (item.isUniqueDjBooth || item.id === 'dj_booth_basic') {
      this.app.audio.sfxError();
      this.app.showToast('Main DJ Booth cannot be sold — upgrade it in DJ Deck!', 'toast-error');
      return;
    }
    this.app.state.placedItems.splice(idx, 1);
    this.app.pathfinder.rebuildGrid(this.app.state.placedItems);
    if (this.app.crowd) {
      this.app.crowd.releaseFurnitureOccupants(item.uid);
    }
    this.app.addCash(item.sellValue, false);
    this.app.audio.sfxCash();
    this.app.particles.spawnFloatingText(item.gx + item.w / 2, item.gy + item.h / 2, `+$${item.sellValue}`, '#39ff14');
    this.app.showToast(`Sold ${item.name} for $${item.sellValue}.`, 'toast-green', 2000);

    this.recomputeStats();
    this.cancelMode();
    this.app.updateHud();
    this.app.storage.save();
  }

  cancelMode() {
    this.mode = 'NORMAL';
    this.ghostItem = null;
    this.selectedUid = null;
    this.tileQueue = [];
    this.rectStart = null;
    this.rectPreview = [];
    this.isPainting = false;
    this.tileTool = 'PAINT';
    this.tileToolGroupEl?.classList.add('hidden');
    this.placeClearBtn?.classList.add('hidden');
    this.placeRotateBtn?.classList.remove('hidden');
    if (this.placeConfirmBtn) this.placeConfirmBtn.textContent = '✓ PLACE';
    if (this.placeCancelBtn) this.placeCancelBtn.textContent = '✕ CANCEL';
    this.placeLabelEl?.classList.remove('is-over-budget');
    this.placeBarEl.classList.add('hidden');
    this.editBarEl.classList.add('hidden');
    this.editToggleBtn.classList.remove('active');
    this.editToggleBtn.setAttribute('aria-pressed', 'false');
  }

  recomputeStats() {
    let hype = 0;
    const tierDef = this.getActiveTierDef();
    let cap = tierDef ? tierDef.maxGuests : CONFIG.BASE_CAPACITY;
    let djCount = 0;
    let barCount = 0;
    let sofaCount = 0;
    let tileCount = 0;

    for (const item of this.app.state.placedItems) {
      hype += item.hype || 0;
      cap += item.capacityBonus || 0;
      if (item.id === 'dj_booth_basic' || item.id === 'dj_booth_pro') djCount++;
      if (item.category === 'bars') barCount++;
      if (item.id === 'sofa_lounge' || item.id === 'sofa_cyber' || item.id === 'table_cocktail') sofaCount++;
      if (item.id === 'dance_tile' || item.id === 'dance_tile_pro') tileCount++;
    }

    this.hasVarietyBonus = djCount >= 1 && barCount >= 1 && sofaCount >= 1 && tileCount >= 4;
    if (this.hasVarietyBonus) {
      hype = Math.round(hype * 1.15);
    }

    const wardrobeMult = this.app.wardrobe ? this.app.wardrobe.getHypeBonusMultiplier() : 1;
    this.baseHype = Math.round(hype * wardrobeMult);

    const djHype = this.app.dj ? this.app.dj.getHypeBonus() : 0;
    const viralBonus = this.app.events ? this.app.events.getViralHypeBonus() : 0;
    this.totalHype = this.baseHype + djHype + viralBonus;
    this.totalCapacity = cap;
  }
}
