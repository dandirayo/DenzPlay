import { gridToWorld } from './assets.js';

const MAX_PARTICLES = 250;

export class ParticleSystem {
  constructor() {
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'dot', // 'dot' | 'text' | 'note' | 'confetti'
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 4,
      color: '#ffffff',
      text: '',
      rot: 0,
      vrot: 0,
    }));
    this.cursor = 0;
    this.flashAlpha = 0;
  }

  clear() {
    this.flashAlpha = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
    }
  }

  triggerCameraFlash() {
    this.flashAlpha = 0.65;
  }

  spawnViralBurst(gx, gy) {
    const pos = gridToWorld(gx, gy);
    const glyphs = ['♥', '★', '🔥', '♥', '★'];
    const colors = ['#ff2eb8', '#ffd700', '#ff6b35', '#00f0ff'];
    for (let i = 0; i < 16; i++) {
      this._spawn({
        kind: 'note',
        x: pos.x + (Math.random() - 0.5) * 44,
        y: pos.y - 30 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 55,
        vy: -45 - Math.random() * 55,
        life: 1.1 + Math.random() * 0.5,
        size: 14 + Math.random() * 4,
        color: colors[i % colors.length],
        text: glyphs[i % glyphs.length],
      });
    }
  }

  _spawn(props) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.kind = props.kind || 'dot';
    p.x = props.x;
    p.y = props.y;
    p.vx = props.vx || 0;
    p.vy = props.vy || 0;
    p.life = props.life || 1;
    p.maxLife = p.life;
    p.size = props.size || 4;
    p.color = props.color || '#ffffff';
    p.text = props.text || '';
    p.rot = props.rot || 0;
    p.vrot = props.vrot || 0;
  }

  spawnFloatingText(gx, gy, text, color = '#39ff14', yOffset = -44) {
    const pos = gridToWorld(gx, gy);
    this._spawn({
      kind: 'text',
      x: pos.x + (Math.random() - 0.5) * 14,
      y: pos.y + yOffset,
      vx: (Math.random() - 0.5) * 8,
      vy: -38,
      life: 1.25,
      size: 13,
      color,
      text,
    });
  }

  spawnBurst(gx, gy, color = '#39ff14', count = 14, yOffset = -20) {
    const pos = gridToWorld(gx, gy);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 25 + Math.random() * 65;
      this._spawn({
        kind: 'dot',
        x: pos.x,
        y: pos.y + yOffset,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0.45 + Math.random() * 0.35,
        size: 3 + Math.random() * 3,
        color,
      });
    }
  }

  spawnConfetti(gx = 6.5, gy = 6.5, count = 42) {
    const pos = gridToWorld(gx, gy);
    const colors = ['#00f0ff', '#ff2eb8', '#ffd700', '#39ff14', '#a855f7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this._spawn({
        kind: 'confetti',
        x: pos.x + (Math.random() - 0.5) * 90,
        y: pos.y - 120 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 140,
        vy: -60 - Math.random() * 110,
        life: 1.4 + Math.random() * 0.9,
        size: 5 + Math.random() * 4,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  spawnBeatNote(gx, gy, color = '#00f0ff') {
    const pos = gridToWorld(gx, gy);
    this._spawn({
      kind: 'note',
      x: pos.x + (Math.random() - 0.5) * 18,
      y: pos.y - 42,
      vx: (Math.random() - 0.5) * 18,
      vy: -32 - Math.random() * 20,
      life: 0.95 + Math.random() * 0.3,
      size: 14,
      color,
      text: Math.random() < 0.5 ? '♪' : '♫',
    });
  }

  update(dt) {
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy += 180 * dt;
        p.rot += p.vrot * dt;
      } else if (p.kind === 'dot') {
        p.vy += 90 * dt;
      }
    }
  }

  renderSpotlights(ctx, state) {
    const t = state.time || 0;
    const beat = state.beatIntensity || 0;
    const clubTier = this.app?.state?.clubTier || 3;
    const tierDef = CONFIG.CLUB_TIERS?.[clubTier] || { minX: 0, minY: 0, maxX: 13, maxY: 13, tier: 3 };
    const speed = state.hypeDropActive || state.isRaveRush ? 1.35 : 0.45;
    const genreColor = state.genreColor || '#00f0ff';
    const beamPalette = state.isRaveRush
      ? ['#ff2eb8', '#00f0ff', '#a855f7']
      : [genreColor, '#ff2eb8', '#a855f7'];

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Helper: soft feathered radial pool on floor (no harsh edges, zero heavy blur)
    const drawSoftPool = (wx, wy, rx, ry, hex, coreAlpha) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(1, ry / rx);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, this._hexAlpha(hex, coreAlpha));
      rg.addColorStop(0.52, this._hexAlpha(hex, coreAlpha * 0.44));
      rg.addColorStop(1, this._hexAlpha(hex, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // ZONE 1: Dance Floor Soft Crossing Moving Beams (Tier 1: 1 beam, Tier 2: 2 beams, Tier 3: 3 beams)
    const centerGx = (tierDef.minX + tierDef.maxX) * 0.5;
    const centerGy = (tierDef.minY + tierDef.maxY) * 0.5;
    const danceCenter = gridToWorld(centerGx, centerGy);
    const beamCount = Math.min(3, Math.max(1, tierDef.tier || 3));
    const mountLeft = gridToWorld(tierDef.minX + 0.5, tierDef.minY + 0.5);
    const mountRight = gridToWorld(tierDef.maxX - 0.5, tierDef.minY + 0.5);
    const mountMid = gridToWorld(centerGx, tierDef.minY);
    const mounts = [
      { x: mountLeft.x, y: mountLeft.y - 78 },
      { x: mountRight.x, y: mountRight.y - 78 },
      { x: mountMid.x, y: mountMid.y - 84 },
    ];

    for (let i = 0; i < beamCount; i++) {
      const m = mounts[i];
      const swayX = Math.sin(t * speed + i * 2.1) * (58 + tierDef.tier * 22);
      const swayY = Math.cos(t * speed * 0.72 + i * 1.4) * (24 + tierDef.tier * 10);
      const tx = danceCenter.x + swayX;
      const ty = danceCenter.y + swayY;
      const col = beamPalette[i % beamPalette.length];
      const coreAlpha = state.hypeDropActive ? 0.21 : 0.16;

      // Soft feathered beam cone
      const lg = ctx.createLinearGradient(m.x, m.y, tx, ty);
      lg.addColorStop(0, this._hexAlpha(col, coreAlpha * 0.85));
      lg.addColorStop(0.55, this._hexAlpha(col, coreAlpha * 0.38));
      lg.addColorStop(1, this._hexAlpha(col, 0));
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx - 52, ty);
      ctx.lineTo(tx + 52, ty);
      ctx.closePath();
      ctx.fill();

      // Soft feathered floor spotlight pool where the beam lands
      drawSoftPool(tx, ty, 58, 29, col, coreAlpha);
    }

    // ZONE 2: DJ Booth Ambient Backlight (pulses gently to beat in active DJ's color)
    const booth = this.app?.build?.getDjBooth?.();
    if (booth) {
      const djColor = this.app?.dj?.getActiveDj?.()?.color || genreColor;
      const bp = gridToWorld(booth.gx + booth.w * 0.5, booth.gy + booth.h * 0.5);
      const washR = 54 + (tierDef.tier || 1) * 14;
      drawSoftPool(bp.x, bp.y - 24, washR, washR * 0.62, djColor, 0.14 + beat * 0.08);
    }

    // ZONE 3: CLUB Entrance Soft Welcome Downlight (gentle breathing cyan-white)
    const doorPos = gridToWorld(CONFIG.ENTRANCE_TILE.gx + 0.35, CONFIG.ENTRANCE_TILE.gy + 0.45);
    const breathe = 0.12 + Math.sin(t * 1.6) * 0.03;
    drawSoftPool(doorPos.x, doorPos.y, 44, 24, '#aef6ff', breathe);

    // ZONE 4: Bar & VIP Lounge Warm Accent Pool Lights (Tier 2 & Tier 3, cozy opacity <= 0.12)
    if ((tierDef.tier || 1) >= 2 && Array.isArray(this.app?.state?.placedItems)) {
      let accentCount = 0;
      for (const item of this.app.state.placedItems) {
        if (accentCount >= 2) break;
        if (item.category === 'bars' || item.category === 'vip' || item.id === 'sofa_lounge' || item.id === 'sofa_cyber') {
          const ip = gridToWorld(item.gx + item.w * 0.5, item.gy + item.h * 0.5);
          const warmCol = item.category === 'bars' ? '#ffa62b' : '#b784ff';
          drawSoftPool(ip.x, ip.y - 4, 48, 25, warmCol, 0.11);
          accentCount++;
        }
      }
    }

    ctx.restore();
  }

  render(ctx) {
    ctx.save();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;

      if (p.kind === 'dot') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      } else if (p.kind === 'text' || p.kind === 'note') {
        ctx.font = `800 ${p.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.restore();
  }

  _hexAlpha(hex, alpha) {
    if (!hex || hex[0] !== '#') return `rgba(255,255,255,${alpha})`;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
}
