// Club Mania v1.5.0 — Optional Tier Layout Presets with Preview, Cost Breakdown, Confirm & Undo

import { CATALOG_MAP } from './catalog.js';

export const LAYOUT_PRESETS = {
  1: {
    tier: 1,
    id: 'cozy_starter_lounge',
    name: 'Cozy Starter Lounge (6×6)',
    description: 'Compact DJ deck, 2×2 glowing dance floor, neon bar & starter lounge decor.',
    items: [
      { id: 'dj_booth_basic', gx: 2, gy: 2, rotation: 0 },
      { id: 'speaker_stack', gx: 1, gy: 2, rotation: 0 },
      { id: 'speaker_stack', gx: 4, gy: 2, rotation: 0 },
      { id: 'bar_classic', gx: 1, gy: 7, rotation: 2 },
      { id: 'dance_tile', gx: 2, gy: 4, rotation: 0 },
      { id: 'dance_tile', gx: 3, gy: 4, rotation: 0 },
      { id: 'dance_tile', gx: 2, gy: 5, rotation: 0 },
      { id: 'dance_tile', gx: 3, gy: 5, rotation: 0 },
      { id: 'indoor_plant', gx: 0, gy: 2, rotation: 0 },
      { id: 'neon_wall_sign', gx: 5, gy: 2, rotation: 0 },
    ],
  },
  2: {
    tier: 2,
    id: 'urban_club_layout',
    name: 'Urban Club Expansion (8×8)',
    description: 'Wider dance floor, lounge sofa, cocktail table, lighting strips & disco ball.',
    items: [
      { id: 'dj_booth_basic', gx: 3, gy: 1, rotation: 0 },
      { id: 'bar_classic', gx: 0, gy: 1, rotation: 0 },
      { id: 'sofa_lounge', gx: 5, gy: 2, rotation: 0 },
      { id: 'table_cocktail', gx: 6, gy: 5, rotation: 0 },
      { id: 'dance_tile', gx: 2, gy: 3, rotation: 0 },
      { id: 'dance_tile', gx: 3, gy: 3, rotation: 0 },
      { id: 'dance_tile', gx: 4, gy: 3, rotation: 0 },
      { id: 'dance_tile', gx: 2, gy: 4, rotation: 0 },
      { id: 'dance_tile', gx: 3, gy: 4, rotation: 0 },
      { id: 'dance_tile', gx: 4, gy: 4, rotation: 0 },
      { id: 'disco_ball', gx: 6, gy: 1, rotation: 0 },
      { id: 'velvet_rope', gx: 5, gy: 4, rotation: 0 },
    ],
  },
  3: {
    tier: 3,
    id: 'grand_nightclub_layout',
    name: 'Grand Nightclub Flagship (14×14)',
    description: 'Full central dance floor, VIP lounge, dining zone, photo booth & luxury accents.',
    items: [
      { id: 'dj_booth_basic', gx: 6, gy: 1, rotation: 0 },
      { id: 'bar_neon', gx: 1, gy: 1, rotation: 0 },
      { id: 'vip_booth', gx: 10, gy: 2, rotation: 0 },
      { id: 'sofa_lounge', gx: 10, gy: 6, rotation: 0 },
      { id: 'dining_set_classic', gx: 2, gy: 10, rotation: 0 },
      { id: 'photo_booth', gx: 11, gy: 10, rotation: 0 },
      { id: 'disco_ball', gx: 8, gy: 1, rotation: 0 },
      { id: 'dance_tile_pro', gx: 5, gy: 4, rotation: 0 },
      { id: 'dance_tile_pro', gx: 6, gy: 4, rotation: 0 },
      { id: 'dance_tile_pro', gx: 7, gy: 4, rotation: 0 },
      { id: 'dance_tile_pro', gx: 5, gy: 5, rotation: 0 },
      { id: 'dance_tile_pro', gx: 6, gy: 5, rotation: 0 },
      { id: 'dance_tile_pro', gx: 7, gy: 5, rotation: 0 },
    ],
  },
};

export class LayoutPresetManager {
  constructor(app) {
    this.app = app;
    this.pendingPreset = null;
    this.undoSnapshot = null;
  }

  previewPreset(tier) {
    const preset = LAYOUT_PRESETS[tier];
    if (!preset) return null;
    let missingCost = 0;
    const ownedCounts = new Map();
    for (const item of this.app.state.placedItems) {
      ownedCounts.set(item.id, (ownedCounts.get(item.id) || 0) + 1);
    }
    const needed = [];
    for (const entry of preset.items) {
      const have = ownedCounts.get(entry.id) || 0;
      if (have > 0) {
        ownedCounts.set(entry.id, have - 1);
      } else {
        const def = CATALOG_MAP.get(entry.id);
        const price = def ? def.cost : 0;
        missingCost += price;
        needed.push({ id: entry.id, name: def?.name || entry.id, cost: price });
      }
    }
    this.pendingPreset = { preset, missingCost, needed, affordable: this.app.state.cash >= missingCost };
    return this.pendingPreset;
  }

  cancelPreview() {
    this.pendingPreset = null;
  }

  confirmPreset() {
    if (!this.pendingPreset) return { ok: false, error: 'No preset preview active.' };
    if (!this.pendingPreset.affordable) return { ok: false, error: 'Insufficient cash for preset.' };

    // Snapshot for explicit Undo
    this.undoSnapshot = {
      cash: this.app.state.cash,
      placedItems: JSON.parse(JSON.stringify(this.app.state.placedItems)),
    };

    this.app.state.cash -= this.pendingPreset.missingCost;
    const nextItems = [];
    let uidSeq = Date.now();
    for (const entry of this.pendingPreset.preset.items) {
      const def = CATALOG_MAP.get(entry.id);
      if (!def) continue;
      nextItems.push({
        ...def,
        uid: `preset_${uidSeq++}`,
        gx: entry.gx,
        gy: entry.gy,
        rotation: entry.rotation || 0,
        rotated: (entry.rotation || 0) % 2 === 1,
        ...(entry.id === 'dj_booth_basic' ? { upgradeLevel: 1 } : {}),
      });
    }
    this.app.state.placedItems = nextItems;
    this.pendingPreset = null;
    this.app.build?.recalculateClubMetrics?.();
    this.app.storage?.save?.(true);
    return { ok: true, count: nextItems.length };
  }

  undoLastPreset() {
    if (!this.undoSnapshot) return false;
    this.app.state.cash = this.undoSnapshot.cash;
    this.app.state.placedItems = this.undoSnapshot.placedItems;
    this.undoSnapshot = null;
    this.app.build?.recalculateClubMetrics?.();
    this.app.storage?.save?.(true);
    return true;
  }
}
