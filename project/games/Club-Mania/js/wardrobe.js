import { CONFIG } from './config.js';
import { SpriteRenderer } from './assets.js';

export const WARDROBE_HAIRSTYLES = [
  { id: 'short', name: 'Classic Short' },
  { id: 'spiky', name: 'Neon Spiky' },
  { id: 'bob', name: 'Sleek Bob' },
  { id: 'ponytail', name: 'High Pony' },
  { id: 'afro', name: 'Club Afro' },
  { id: 'mohawk', name: 'Cyber Mohawk' },
];

export const WARDROBE_OUTFITS = [
  {
    id: 'outfit_casual',
    name: 'Street Tee & Jeans',
    cost: 0,
    unlockLevel: 1,
    color: '#38bdf8',
    accent: '#1e293b',
    perkLabel: 'No Perk',
    perkType: null,
    perkValue: 0,
  },
  {
    id: 'outfit_clubber',
    name: 'Neon Hoodie',
    cost: 0,
    unlockLevel: 1,
    color: '#a855f7',
    accent: '#00f0ff',
    perkLabel: 'No Perk',
    perkType: null,
    perkValue: 0,
  },
  {
    id: 'outfit_classic',
    name: 'Black Shirt & Vest',
    cost: 0,
    unlockLevel: 1,
    color: '#1f2937',
    accent: '#e2e8f0',
    perkLabel: 'No Perk',
    perkType: null,
    perkValue: 0,
  },
  {
    id: 'outfit_dj_cyber',
    name: 'Cyber LED Jacket',
    cost: 450,
    unlockLevel: 2,
    color: '#0f172a',
    accent: '#00f0ff',
    perkLabel: '+5% Hype',
    perkType: 'hype',
    perkValue: 0.05,
  },
  {
    id: 'outfit_suit_gold',
    name: 'Gold Trim Tuxedo',
    cost: 1200,
    unlockLevel: 3,
    color: '#18181b',
    accent: '#ffd700',
    perkLabel: '+10% Tips',
    perkType: 'tips',
    perkValue: 0.10,
  },
  {
    id: 'outfit_popstar',
    name: 'Holo Popstar Fit',
    cost: 2500,
    unlockLevel: 5,
    color: '#ec4899',
    accent: '#00f0ff',
    perkLabel: '+15% VIP Chance',
    perkType: 'vipChance',
    perkValue: 0.15,
  },
  {
    id: 'outfit_sultan',
    name: 'Diamond Crown Suit',
    cost: 5000,
    unlockLevel: 7,
    color: '#4c1d95',
    accent: '#ffd700',
    perkLabel: '+15% All Income',
    perkType: 'income',
    perkValue: 0.15,
  },
];

export const WARDROBE_ACCESSORIES = [
  { id: 'acc_none', name: 'None', cost: 0, desc: 'Clean natural look.' },
  { id: 'acc_shades', name: 'Classic Shades', cost: 0, desc: 'Cool dark club sunglasses.' },
  { id: 'acc_headphones', name: 'Neon Headphones', cost: 300, desc: 'Glowing cyan DJ cans.' },
  { id: 'acc_chain', name: 'Gold Chain', cost: 800, desc: 'Heavy 24K bling.' },
  { id: 'acc_crown', name: 'Neon Crown', cost: 2000, desc: 'Radiant owner crown.' },
];

export function getDefaultAvatar() {
  return {
    skin: CONFIG.COLORS.skinTones[1],
    hairStyle: 'spiky',
    hairColor: CONFIG.COLORS.hairColors[0],
    outfit: 'outfit_clubber',
    accessory: 'acc_shades',
    unlockedWardrobe: ['outfit_casual', 'outfit_clubber', 'outfit_classic', 'acc_none', 'acc_shades'],
  };
}

export function getOutfitDef(id) {
  return WARDROBE_OUTFITS.find((o) => o.id === id) || WARDROBE_OUTFITS[0];
}

export function getAccessoryDef(id) {
  return WARDROBE_ACCESSORIES.find((a) => a.id === id) || WARDROBE_ACCESSORIES[0];
}

export class WardrobeManager {
  constructor(app) {
    this.app = app;
    this.activeTab = 'style'; // 'style' | 'outfits' | 'accessories'
    this.contentEl = document.getElementById('wardrobe-content');
    this.perkBadgeEl = document.getElementById('wardrobe-perk-badge');
    this.previewCanvas = document.getElementById('wardrobe-preview-canvas');
    this.previewCtx = this.previewCanvas.getContext('2d');
    this._previewRaf = null;
    this._previewTime = 0;
    this._lastPreviewTs = 0;

    document.querySelectorAll('#wardrobe-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.wtab;
        document.querySelectorAll('#wardrobe-tabs .tab-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        this.render();
        this.app.audio.sfxClick();
      });
    });
  }

  getActiveOutfit() {
    return getOutfitDef(this.app.state.avatar.outfit);
  }

  getHypeBonusMultiplier() {
    const o = this.getActiveOutfit();
    return o.perkType === 'hype' ? 1 + o.perkValue : 1;
  }

  getTipBonusMultiplier() {
    const o = this.getActiveOutfit();
    return o.perkType === 'tips' ? 1 + o.perkValue : 1;
  }

  getVipChanceBonus() {
    const o = this.getActiveOutfit();
    return o.perkType === 'vipChance' ? o.perkValue : 0;
  }

  getIncomeBonusMultiplier() {
    const o = this.getActiveOutfit();
    return o.perkType === 'income' ? 1 + o.perkValue : 1;
  }

  open() {
    this.app.closeAllOverlays();
    this.render();
    document.getElementById('modal-wardrobe').classList.remove('hidden');
    this.startPreviewLoop();
    this.app.audio.sfxClick();
  }

  startPreviewLoop() {
    this.stopPreviewLoop();
    this._lastPreviewTs = performance.now();
    const tick = (now) => {
      const modal = document.getElementById('modal-wardrobe');
      if (!modal || modal.classList.contains('hidden')) {
        this.stopPreviewLoop();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastPreviewTs) / 1000));
      this._lastPreviewTs = now;
      this._previewTime += dt;
      this.renderPreview();
      this._previewRaf = requestAnimationFrame(tick);
    };
    this._previewRaf = requestAnimationFrame(tick);
  }

  stopPreviewLoop() {
    if (this._previewRaf !== null) {
      cancelAnimationFrame(this._previewRaf);
      this._previewRaf = null;
    }
  }

  render() {
    const av = this.app.state.avatar;
    const outfitDef = getOutfitDef(av.outfit);
    this.perkBadgeEl.textContent = outfitDef.perkLabel;
    this.renderPreview();

    this.contentEl.innerHTML = '';

    if (this.activeTab === 'style') {
      // Skin tone
      const skinWrap = document.createElement('div');
      skinWrap.innerHTML = `<div class="swatch-group-label">Skin Tone (Free)</div>`;
      const skinRow = document.createElement('div');
      skinRow.className = 'swatch-row';
      for (const tone of CONFIG.COLORS.skinTones) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `swatch-btn${av.skin === tone ? ' active' : ''}`;
        b.style.background = tone;
        b.setAttribute('aria-label', `Skin tone ${tone}`);
        b.addEventListener('click', () => {
          av.skin = tone;
          this._onAvatarChanged();
        });
        skinRow.appendChild(b);
      }
      skinWrap.appendChild(skinRow);
      this.contentEl.appendChild(skinWrap);

      // Hairstyle
      const styleWrap = document.createElement('div');
      styleWrap.innerHTML = `<div class="swatch-group-label">Hairstyle (Free)</div>`;
      const styleRow = document.createElement('div');
      styleRow.className = 'chip-row';
      for (const hs of WARDROBE_HAIRSTYLES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `chip-btn${av.hairStyle === hs.id ? ' active' : ''}`;
        b.textContent = hs.name;
        b.addEventListener('click', () => {
          av.hairStyle = hs.id;
          this._onAvatarChanged();
        });
        styleRow.appendChild(b);
      }
      styleWrap.appendChild(styleRow);
      this.contentEl.appendChild(styleWrap);

      // Hair color
      const hairWrap = document.createElement('div');
      hairWrap.innerHTML = `<div class="swatch-group-label">Hair Color (Free)</div>`;
      const hairRow = document.createElement('div');
      hairRow.className = 'swatch-row';
      for (const hc of CONFIG.COLORS.hairColors) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `swatch-btn${av.hairColor === hc ? ' active' : ''}`;
        b.style.background = hc;
        b.setAttribute('aria-label', `Hair color ${hc}`);
        b.addEventListener('click', () => {
          av.hairColor = hc;
          this._onAvatarChanged();
        });
        hairRow.appendChild(b);
      }
      hairWrap.appendChild(hairRow);
      this.contentEl.appendChild(hairWrap);
      return;
    }

    if (this.activeTab === 'outfits') {
      const list = document.createElement('div');
      list.className = 'stack-list';
      for (const item of WARDROBE_OUTFITS) {
        const owned = item.cost === 0 || av.unlockedWardrobe.includes(item.id);
        const equipped = av.outfit === item.id;
        const locked = !owned && this.app.state.level < item.unlockLevel;
        const canAfford = this.app.state.cash >= item.cost;

        const card = document.createElement('div');
        card.className = `list-card${equipped ? ' ready' : ''}`;
        card.innerHTML = `
          <div class="list-card-info">
            <div class="list-card-title">${item.name}</div>
            <div class="list-card-sub">${item.perkType ? `Passive: ${item.perkLabel}` : 'Classic club style'}</div>
          </div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        if (equipped) {
          btn.className = 'btn btn-cyan';
          btn.textContent = 'EQUIPPED';
          btn.disabled = true;
        } else if (owned) {
          btn.className = 'btn btn-green';
          btn.textContent = 'EQUIP';
        } else if (locked) {
          btn.className = 'btn btn-ghost';
          btn.textContent = `LV ${item.unlockLevel}`;
          btn.disabled = true;
        } else {
          btn.className = 'btn btn-gold';
          btn.textContent = `BUY $${item.cost.toLocaleString()}`;
          btn.disabled = !canAfford;
        }

        btn.addEventListener('click', () => {
          if (owned) {
            av.outfit = item.id;
            this._onAvatarChanged();
          } else if (!locked && this.app.state.cash >= item.cost) {
            this.app.state.cash -= item.cost;
            av.unlockedWardrobe.push(item.id);
            av.outfit = item.id;
            this.app.audio.sfxCash();
            this.app.showToast(`Unlocked & equipped ${item.name}!`, 'toast-gold', 2400);
            this._onAvatarChanged();
          }
        });

        card.appendChild(btn);
        list.appendChild(card);
      }
      this.contentEl.appendChild(list);
      return;
    }

    if (this.activeTab === 'accessories') {
      const list = document.createElement('div');
      list.className = 'stack-list';
      for (const item of WARDROBE_ACCESSORIES) {
        const owned = item.cost === 0 || av.unlockedWardrobe.includes(item.id);
        const equipped = av.accessory === item.id;
        const canAfford = this.app.state.cash >= item.cost;

        const card = document.createElement('div');
        card.className = `list-card${equipped ? ' ready' : ''}`;
        card.innerHTML = `
          <div class="list-card-info">
            <div class="list-card-title">${item.name}</div>
            <div class="list-card-sub">${item.desc}</div>
          </div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        if (equipped) {
          btn.className = 'btn btn-cyan';
          btn.textContent = 'EQUIPPED';
          btn.disabled = true;
        } else if (owned) {
          btn.className = 'btn btn-green';
          btn.textContent = 'EQUIP';
        } else {
          btn.className = 'btn btn-gold';
          btn.textContent = `BUY $${item.cost.toLocaleString()}`;
          btn.disabled = !canAfford;
        }

        btn.addEventListener('click', () => {
          if (owned) {
            av.accessory = item.id;
            this._onAvatarChanged();
          } else if (this.app.state.cash >= item.cost) {
            this.app.state.cash -= item.cost;
            av.unlockedWardrobe.push(item.id);
            av.accessory = item.id;
            this.app.audio.sfxCash();
            this.app.showToast(`Unlocked & equipped ${item.name}!`, 'toast-gold', 2400);
            this._onAvatarChanged();
          }
        });

        card.appendChild(btn);
        list.appendChild(card);
      }
      this.contentEl.appendChild(list);
    }
  }

  _onAvatarChanged() {
    this.app.audio.sfxClick();
    this.app.crowd.syncOwnerAppearance();
    this.app.build.recomputeStats();
    this.app.updateHud();
    this.app.storage.save();
    this.render();
  }

  renderPreview() {
    const ctx = this.previewCtx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 120;
    if (this.previewCanvas.width !== size * dpr) {
      this.previewCanvas.width = size * dpr;
      this.previewCanvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const av = this.app.state.avatar;
    const outfitDef = getOutfitDef(av.outfit);
    const mockOwner = {
      isOwner: true,
      gx: 0,
      gy: 0,
      skin: av.skin,
      hair: av.hairColor,
      hairStyle: av.hairStyle,
      outfit: outfitDef.color,
      outfitAccent: outfitDef.accent,
      accessory: av.accessory,
      state: 'DANCING',
      isMoving: false,
      seed: 1,
    };

    ctx.save();
    ctx.translate(size / 2, size * 0.78);
    ctx.scale(1.85, 1.85);
    SpriteRenderer.drawCharacter(ctx, mockOwner, {
      time: this._previewTime,
      beatIntensity: 0.35 + Math.abs(Math.sin(this._previewTime * 3.5)) * 0.35,
      hypeDropActive: false,
    });
    ctx.restore();
  }
}
