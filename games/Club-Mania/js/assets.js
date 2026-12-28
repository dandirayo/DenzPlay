import { CONFIG } from './config.js';
import { CATALOG_ITEMS } from './catalog.js';
import { getDiningLayout } from './transforms.js';
import { characterRenderer } from './characters/characterRenderer.js';

const HW = CONFIG.TILE_W / 2;
const HH = CONFIG.TILE_H / 2;

export function gridToWorld(gx, gy) {
  return {
    x: (gx - gy) * HW,
    y: (gx + gy) * HH,
  };
}

export const thumbnailCache = new Map();

// Hybrid External PNG Sprite Loader (non-blocking, auto-falls back to HD procedural)
export const ExternalSpriteLoader = {
  sprites: new Map(),
  initialized: false,

  async init(manifestUrl = 'assets/sprites/manifest.json') {
    if (this.initialized || typeof fetch === 'undefined' || typeof Image === 'undefined') return;
    this.initialized = true;
    try {
      const res = await fetch(manifestUrl, { cache: 'no-cache' });
      if (!res.ok) return;
      const data = await res.json();
      const map = data && typeof data.sprites === 'object' ? data.sprites : {};
      const entries = Object.entries(map);
      if (!entries.length) return;

      let loadedAny = false;
      await Promise.all(entries.map(([key, cfg]) => new Promise((resolve) => {
        const src = typeof cfg === 'string' ? cfg : cfg?.src;
        if (!src) return resolve();
        const img = new Image();
        img.onload = () => {
          this.sprites.set(key, {
            img,
            anchorX: typeof cfg?.anchorX === 'number' ? cfg.anchorX : 0.5,
            anchorY: typeof cfg?.anchorY === 'number' ? cfg.anchorY : 0.85,
            scale: typeof cfg?.scale === 'number' ? cfg.scale : 1,
            flipOnRotate: cfg?.flipOnRotate !== false,
          });
          loadedAny = true;
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      })));

      if (loadedAny) {
        clearSpriteCache();
        generateShopThumbnails();
      }
    } catch {
      // Offline or manifest empty — keep HD procedural sprites silently
    }
  },

  get(key) {
    const entry = this.sprites.get(key);
    if (entry && entry.img && entry.img.complete && entry.img.naturalWidth > 0) {
      return entry;
    }
    return null;
  },
};

// LRU Static Furniture Sprite Cache (Phase 5.1 §5)
const STATIC_CACHEABLE_KEYS = new Set([
  'sofa_lounge', 'sofa_cyber', 'vip_booth',
  'dining_set_classic', 'dining_booth_luxe', 'dining_vip_table',
  'kitchen_bar', 'bar_classic', 'bar_tiki', 'bar_neon', 'vip_bar',
  'table_cocktail', 'palm_neon', 'velvet_rope', 'champagne_tower', 'vip_stage',
]);
const MAX_SPRITE_CACHE = 64;
const staticSpriteCache = new Map(); // key -> { canvas, ox, oy, bytes }
let staticCacheBytes = 0;

export function getSpriteCacheStats() {
  return { entries: staticSpriteCache.size, maxEntries: MAX_SPRITE_CACHE, estimatedBytes: staticCacheBytes };
}

export function clearSpriteCache() {
  staticSpriteCache.clear();
  staticCacheBytes = 0;
}

function getOrBuildStaticSprite(item, drawFn) {
  if (typeof document === 'undefined') return null;
  const rot = (item.rotation || 0) % 4;
  const qDpr = Math.min(2, Math.max(1, Math.round((window.devicePixelRatio || 1) * 2) / 2));
  const key = `${item.spriteKey}|r${rot}|w${item.w}|h${item.h}|d${qDpr}`;

  if (staticSpriteCache.has(key)) {
    const entry = staticSpriteCache.get(key);
    // Refresh LRU order
    staticSpriteCache.delete(key);
    staticSpriteCache.set(key, entry);
    return entry;
  }

  try {
    const padX = 110;
    const padTop = 105;
    const padBot = 55;
    const spanW = (item.w + item.h) * HW + padX;
    const spanH = (item.w + item.h) * HH + padTop + padBot;
    const c = document.createElement('canvas');
    c.width = Math.ceil(spanW * qDpr);
    c.height = Math.ceil(spanH * qDpr);
    const sctx = c.getContext('2d');
    if (!sctx) return null;

    const ox = item.h * HW + padX / 2;
    const oy = padTop;
    sctx.setTransform(qDpr, 0, 0, qDpr, 0, 0);
    sctx.translate(ox, oy);

    const localItem = { ...item, gx: 0, gy: 0, servedItems: [] };
    drawFn(sctx, localItem, { time: 0, beatIntensity: 0, genreColor: CONFIG.COLORS.neonCyan, isRaveRush: false });

    const bytes = c.width * c.height * 4;
    const entry = { canvas: c, ox, oy, w: spanW, h: spanH, bytes };
    staticSpriteCache.set(key, entry);
    staticCacheBytes += bytes;

    while (staticSpriteCache.size > MAX_SPRITE_CACHE) {
      const oldestKey = staticSpriteCache.keys().next().value;
      const old = staticSpriteCache.get(oldestKey);
      staticCacheBytes -= old ? old.bytes : 0;
      staticSpriteCache.delete(oldestKey);
    }
    return entry;
  } catch {
    return null;
  }
}

export function generateShopThumbnails() {
  thumbnailCache.clear();
  const size = 96;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');

  const previewState = {
    time: 1.2,
    beatIntensity: 0.45,
    genreColor: CONFIG.COLORS.neonCyan,
    isRaveRush: false,
  };

  for (const def of CATALOG_ITEMS) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const mockItem = {
      gx: 0,
      gy: 0,
      w: def.w,
      h: def.h,
      rotation: 0,
      spriteKey: def.spriteKey,
      isFloor: def.isFloor,
      isDining: def.isDining,
      servedItems: [],
    };

    const maxSpan = Math.max(def.w, def.h);
    const scale = maxSpan >= 3 ? 0.48 : maxSpan === 2 ? 0.64 : 0.85;
    const center = gridToWorld(def.w / 2, def.h / 2);
    const yBias = def.isFloor ? 48 : (def.spriteKey === 'disco_ball' ? 84 : 62);

    ctx.save();
    ctx.translate(size / 2 - center.x * scale, yBias - center.y * scale);
    ctx.scale(scale, scale);
    SpriteRenderer.drawFurniture(ctx, mockItem, previewState);
    ctx.restore();

    thumbnailCache.set(def.id, canvas.toDataURL('image/png'));
  }

  return thumbnailCache;
}

export const SpriteRenderer = {
  drawAmbientShadow(ctx, x, y, rx, ry, alpha = 0.45) {
    ctx.save();
    const grad = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    grad.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  drawRoundedIsoShape(ctx, cx, cy, wTiles, hTiles, radius = 6, fill = null, stroke = null, lineWidth = 1.2) {
    const pts = [
      { x: cx, y: cy },
      { x: cx + wTiles * HW, y: cy + wTiles * HH },
      { x: cx + (wTiles - hTiles) * HW, y: cy + (wTiles + hTiles) * HH },
      { x: cx - hTiles * HW, y: cy + hTiles * HH },
    ];
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const prev = pts[(i + 3) % 4];
      const cur = pts[i];
      const next = pts[(i + 1) % 4];
      const dx1 = prev.x - cur.x;
      const dy1 = prev.y - cur.y;
      const len1 = Math.hypot(dx1, dy1) || 1;
      const dx2 = next.x - cur.x;
      const dy2 = next.y - cur.y;
      const len2 = Math.hypot(dx2, dy2) || 1;
      const r = Math.min(radius, len1 * 0.35, len2 * 0.35);
      const p1x = cur.x + (dx1 / len1) * r;
      const p1y = cur.y + (dy1 / len1) * r;
      const p2x = cur.x + (dx2 / len2) * r;
      const p2y = cur.y + (dy2 / len2) * r;
      if (i === 0) ctx.moveTo(p1x, p1y);
      else ctx.lineTo(p1x, p1y);
      ctx.quadraticCurveTo(cur.x, cur.y, p2x, p2y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  },

  drawCushion(ctx, x, y, rx, ry, height, baseColor, highlightColor, shadeColor, borderColor = null) {
    // Plush rounded cushion side
    ctx.save();
    const sideGrad = ctx.createLinearGradient(x - rx, y, x + rx, y + height);
    sideGrad.addColorStop(0, baseColor);
    sideGrad.addColorStop(1, shadeColor);
    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + height * 0.35, rx, ry + height * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Plush puffed top with leather/velvet gradient sheen
    const topGrad = ctx.createLinearGradient(x - rx * 0.7, y - ry, x + rx * 0.7, y + ry);
    topGrad.addColorStop(0, highlightColor);
    topGrad.addColorStop(0.55, baseColor);
    topGrad.addColorStop(1, shadeColor);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.96, ry * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Soft highlight arc
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.12, y - ry * 0.15, rx * 0.55, ry * 0.4, -0.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  },

  drawThrowPillow(ctx, x, y, color, accent, angle = -0.35) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(-7, -7, 7, 7);
    grad.addColorStop(0, accent);
    grad.addColorStop(0.6, color);
    grad.addColorStop(1, '#1a1026');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.quadraticCurveTo(0, -8, 6, -5);
    ctx.quadraticCurveTo(8, 0, 6, 5);
    ctx.quadraticCurveTo(0, 8, -6, 5);
    ctx.quadraticCurveTo(-8, 0, -6, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  },

  drawIsoDiamond(ctx, cx, cy, wTiles, hTiles, fill, stroke = null, lineWidth = 1) {
    const pTop = { x: cx, y: cy };
    const pRight = { x: cx + wTiles * HW, y: cy + wTiles * HH };
    const pBottom = { x: cx + (wTiles - hTiles) * HW, y: cy + (wTiles + hTiles) * HH };
    const pLeft = { x: cx - hTiles * HW, y: cy + hTiles * HH };

    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  },

  drawIsoBox(ctx, gx, gy, w, h, zHeight, topColor, leftColor, rightColor, stroke = null) {
    const origin = gridToWorld(gx, gy);
    const ox = origin.x;
    const oy = origin.y;

    const rX = ox + w * HW;
    const rY = oy + w * HH;
    const bX = ox + (w - h) * HW;
    const bY = oy + (w + h) * HH;
    const lX = ox - h * HW;
    const lY = oy + h * HH;

    ctx.beginPath();
    ctx.moveTo(lX, lY - zHeight);
    ctx.lineTo(bX, bY - zHeight);
    ctx.lineTo(bX, bY);
    ctx.lineTo(lX, lY);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }

    ctx.beginPath();
    ctx.moveTo(bX, bY - zHeight);
    ctx.lineTo(rX, rY - zHeight);
    ctx.lineTo(rX, rY);
    ctx.lineTo(bX, bY);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }

    ctx.beginPath();
    ctx.moveTo(ox, oy - zHeight);
    ctx.lineTo(rX, rY - zHeight);
    ctx.lineTo(bX, bY - zHeight);
    ctx.lineTo(lX, lY - zHeight);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  },

  drawGlow(ctx, x, y, radius, color, alpha = 0.35) {
    ctx.save();
    const grad = ctx.createRadialGradient(x, y, 2, x, y, radius);
    grad.addColorStop(0, this._hexAlpha(color, alpha));
    grad.addColorStop(1, this._hexAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  _hexAlpha(hex, alpha) {
    if (!hex || hex[0] !== '#') return `rgba(255,255,255,${alpha})`;
    const clean = hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  },

  _drawPlushSofa(ctx, item, state, theme) {
    const { gx, gy, w, h } = item;
    const rot = (item.rotation || 0) % 4;
    const beat = state.beatIntensity || 0;
    const center = gridToWorld(gx + w / 2, gy + h / 2);

    // Ambient occlusion shadow on floor
    this.drawAmbientShadow(ctx, center.x, center.y + 4, (w + h) * 18, (w + h) * 9, 0.48);

    // 4 short tapered legs
    const legPts = [
      gridToWorld(gx + 0.14, gy + 0.14),
      gridToWorld(gx + w - 0.14, gy + 0.14),
      gridToWorld(gx + 0.14, gy + h - 0.14),
      gridToWorld(gx + w - 0.14, gy + h - 0.14),
    ];
    ctx.strokeStyle = theme.legColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const lp of legPts) {
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - 6);
      ctx.lineTo(lp.x, lp.y + 1);
      ctx.stroke();
    }

    // Soft rounded base frame
    const baseOrig = gridToWorld(gx + 0.06, gy + 0.06);
    this.drawRoundedIsoShape(ctx, baseOrig.x, baseOrig.y - 5, w - 0.12, h - 0.12, 8, theme.frame, theme.trim, 1.4);

    // Distinct plush seat cushions (2-3 individual rounded cushions)
    const alongX = rot % 2 === 0;
    const cushionCount = Math.max(2, Math.round(alongX ? w : h));
    const isLarge = w >= 2 && h >= 2;

    if (isLarge) {
      // L-shaped / sectional plush cushions
      const slots = [
        [gx + 0.45, gy + 0.45],
        [gx + w - 0.45, gy + 0.45],
        [gx + 0.45, gy + h - 0.45],
        [gx + w - 0.45, gy + h - 0.45],
      ];
      for (const [cx, cy] of slots) {
        const p = gridToWorld(cx, cy);
        this.drawCushion(ctx, p.x, p.y - 12, 16, 9, 6, theme.base, theme.hi, theme.shade, theme.crease);
      }
    } else {
      for (let i = 0; i < cushionCount; i++) {
        const f = (i + 0.5) / cushionCount;
        const cx = alongX ? gx + f * w : gx + w * 0.5;
        const cy = alongX ? gy + h * 0.5 : gy + f * h;
        const p = gridToWorld(cx, cy);
        this.drawCushion(ctx, p.x, p.y - 11, 15, 8.5, 6, theme.base, theme.hi, theme.shade, theme.crease);
      }
    }

    // Curved ergonomically angled backrest with diamond tufting buttons
    const drawBackSegment = (ax, ay, bx, by) => {
      const p1 = gridToWorld(ax, ay);
      const p2 = gridToWorld(bx, by);
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const grad = ctx.createLinearGradient(midX, midY - 30, midX, midY - 8);
      grad.addColorStop(0, theme.hi);
      grad.addColorStop(0.55, theme.base);
      grad.addColorStop(1, theme.shade);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - 11);
      ctx.quadraticCurveTo(p1.x, p1.y - 29, midX, midY - 30);
      ctx.quadraticCurveTo(p2.x, p2.y - 29, p2.x, p2.y - 11);
      ctx.quadraticCurveTo(midX, midY - 6, p1.x, p1.y - 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = theme.trim;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Tufted buttons along backrest
      for (let t = 0.25; t <= 0.76; t += 0.25) {
        const tx = p1.x + (p2.x - p1.x) * t;
        const ty = p1.y + (p2.y - p1.y) * t - 20;
        ctx.fillStyle = theme.crease;
        ctx.beginPath(); ctx.arc(tx, ty, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = theme.tuftDot;
        ctx.beginPath(); ctx.arc(tx - 0.5, ty - 0.5, 0.9, 0, Math.PI * 2); ctx.fill();
      }
    };

    if (rot === 0) {
      drawBackSegment(gx + 0.08, gy + 0.12, gx + w - 0.08, gy + 0.12);
      if (isLarge) drawBackSegment(gx + 0.12, gy + 0.08, gx + 0.12, gy + h - 0.08);
    } else if (rot === 1) {
      drawBackSegment(gx + 0.12, gy + 0.08, gx + 0.12, gy + h - 0.08);
      if (isLarge) drawBackSegment(gx + 0.08, gy + h - 0.12, gx + w - 0.08, gy + h - 0.12);
    } else if (rot === 2) {
      drawBackSegment(gx + 0.08, gy + h - 0.12, gx + w - 0.08, gy + h - 0.12);
      if (isLarge) drawBackSegment(gx + w - 0.12, gy + 0.08, gx + w - 0.12, gy + h - 0.08);
    } else {
      drawBackSegment(gx + w - 0.12, gy + 0.08, gx + w - 0.12, gy + h - 0.08);
      if (isLarge) drawBackSegment(gx + 0.08, gy + 0.12, gx + w - 0.08, gy + 0.12);
    }

    // Curved armrests at ends
    const armEnds = alongX
      ? [gridToWorld(gx + 0.14, gy + h * 0.55), gridToWorld(gx + w - 0.14, gy + h * 0.55)]
      : [gridToWorld(gx + w * 0.55, gy + 0.14), gridToWorld(gx + w * 0.55, gy + h - 0.14)];
    for (const ae of armEnds) {
      this.drawCushion(ctx, ae.x, ae.y - 16, 7.5, 5.5, 5, theme.base, theme.hi, theme.shade, theme.trim);
    }

    // 1-2 Throw pillows tucked into corners
    const pil1 = gridToWorld(gx + 0.35, gy + 0.35);
    this.drawThrowPillow(ctx, pil1.x, pil1.y - 18, theme.pillowA, '#ffffff', -0.35);
    if (w >= 2 || h >= 2) {
      const pil2 = gridToWorld(gx + w - 0.35, gy + (isLarge ? h - 0.35 : 0.35));
      this.drawThrowPillow(ctx, pil2.x, pil2.y - 18, theme.pillowB, '#ffffff', 0.32);
    }

    if (theme.glowColor) {
      this.drawGlow(ctx, center.x, center.y - 12, isLarge ? 48 : 34, theme.glowColor, 0.18 + beat * 0.14);
    }
  },

  _drawChair(ctx, gx, gy, color, accent, trim) {
    const p = gridToWorld(gx, gy);
    this.drawAmbientShadow(ctx, p.x, p.y + 2, 10, 5, 0.35);
    // Slender legs
    ctx.strokeStyle = '#1f1b33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 5, p.y - 9); ctx.lineTo(p.x - 6, p.y + 1);
    ctx.moveTo(p.x + 5, p.y - 9); ctx.lineTo(p.x + 6, p.y + 1);
    ctx.stroke();
    // Curved cushion seat
    this.drawCushion(ctx, p.x, p.y - 10, 8.5, 5, 3, color, accent, '#140c24', trim);
    // Curved backrest
    ctx.fillStyle = color;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 19, 7, 4.5, 0, Math.PI, 0);
    ctx.lineTo(p.x + 7, p.y - 13);
    ctx.quadraticCurveTo(p.x, p.y - 11, p.x - 7, p.y - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  _drawServedItemsOnTable(ctx, item, tableTopY) {
    if (!item.servedItems || item.servedItems.length === 0) return;
    const layout = getDiningLayout(item);
    const anchors = layout.plateAnchors;
    item.servedItems.slice(0, 4).forEach((served, idx) => {
      const a = anchors[idx % anchors.length];
      const pt = gridToWorld(a.gx, a.gy);
      const sx = pt.x;
      const sy = pt.y - tableTopY;
      if (served.type === 'food') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.ellipse(sx, sy, 6.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = served.color || '#ea580c';
        ctx.beginPath(); ctx.ellipse(sx, sy - 1, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#39ff14';
        ctx.fillRect(sx - 1, sy - 2.5, 2, 1.5);
      } else if (served.type === 'champagne') {
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(sx - 1.5, sy - 9, 3, 8);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(sx + 2.5, sy - 6, 2, 5);
      } else {
        ctx.fillStyle = served.color || '#00f0ff';
        ctx.beginPath();
        ctx.moveTo(sx - 3.5, sy - 6);
        ctx.lineTo(sx + 3.5, sy - 6);
        ctx.lineTo(sx, sy - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx, sy - 2); ctx.lineTo(sx, sy + 1); ctx.stroke();
      }
    });
  },

  drawFurniture(ctx, item, state) {
    // Check Hybrid External PNG Sprite first (supports level-specific DJ key or base spriteKey)
    const extKey = (item.spriteKey === 'dj_booth_basic' && item.upgradeLevel)
      ? `dj_booth_lv${item.upgradeLevel}`
      : item.spriteKey;
    const ext = ExternalSpriteLoader.get(extKey) || ExternalSpriteLoader.get(item.spriteKey);
    if (ext) {
      const center = gridToWorld(item.gx + item.w / 2, item.gy + item.h / 2);
      const drawW = ext.img.naturalWidth * ext.scale;
      const drawH = ext.img.naturalHeight * ext.scale;
      const flip = ext.flipOnRotate && ((item.rotation || 0) % 2 === 1);
      ctx.save();
      ctx.translate(center.x, center.y);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(ext.img, -drawW * ext.anchorX, -drawH * ext.anchorY, drawW, drawH);
      ctx.restore();
      if (item.isDining && item.servedItems && item.servedItems.length > 0) {
        const layout = getDiningLayout(item);
        this._drawServedItemsOnTable(ctx, item, layout.tableTopY);
      }
      return;
    }

    // Use LRU static sprite cache for eligible static furniture (skip when rendering thumbnails/mock items or dynamic plates)
    if (!state._bypassCache && STATIC_CACHEABLE_KEYS.has(item.spriteKey)) {
      const cached = getOrBuildStaticSprite(item, (sctx, localItem, sState) => {
        this._drawFurnitureDirect(sctx, localItem, { ...sState, _bypassCache: true });
      });
      if (cached) {
        const origin = gridToWorld(item.gx, item.gy);
        ctx.drawImage(cached.canvas, origin.x - cached.ox, origin.y - cached.oy, cached.w, cached.h);
        // Render dynamic served plates/drinks live on top of cached dining table
        if (item.isDining && item.servedItems && item.servedItems.length > 0) {
          const layout = getDiningLayout(item);
          this._drawServedItemsOnTable(ctx, item, layout.tableTopY);
        }
        return;
      }
    }
    this._drawFurnitureDirect(ctx, item, state);
  },

  _drawFurnitureDirect(ctx, item, state) {
    const { gx, gy, w, h, spriteKey } = item;
    const rot = (item.rotation || 0) % 4;
    const beat = state.beatIntensity || 0;
    const time = state.time || 0;
    const genreColor = state.genreColor || CONFIG.COLORS.neonCyan;
    const rave = state.isRaveRush || false;

    const origin = gridToWorld(gx, gy);
    const center = gridToWorld(gx + w / 2, gy + h / 2);

    switch (spriteKey) {
      case 'dance_tile':
      case 'dance_tile_pro': {
        const isPro = spriteKey === 'dance_tile_pro';
        const palette = rave
          ? ['#ff00aa', '#00f0ff', '#ffd700', '#39ff14', '#a855f7']
          : isPro
            ? ['#00f0ff', '#ff2eb8', '#a855f7', '#ffd700']
            : [genreColor, '#ff00aa', '#7c3aed', '#00f0ff'];
        const idx = Math.abs(Math.floor(gx + gy + rot + time * (rave ? 5 : 2.1))) % palette.length;
        const c = palette[idx];
        const glowAlpha = 0.38 + beat * 0.48;
        this.drawIsoDiamond(ctx, origin.x, origin.y, w, h, this._hexAlpha(c, glowAlpha), this._hexAlpha(c, 0.95), isPro ? 2 : 1.5);
        const inner = gridToWorld(gx + 0.16, gy + 0.16);
        this.drawIsoDiamond(ctx, inner.x, inner.y, w * 0.68, h * 0.68, this._hexAlpha('#ffffff', 0.12 + beat * 0.25), null);
        if (isPro) {
          this.drawGlow(ctx, center.x, center.y, 34, c, 0.22 + beat * 0.24);
        }
        break;
      }

      case 'dj_booth_basic':
      case 'dj_booth_pro': {
        const lvl = Math.max(1, Math.min(10, item.upgradeLevel || (spriteKey === 'dj_booth_pro' ? 4 : 1)));
        const alongX = rot % 2 === 0;
        const onRightFace = !alongX;
        const baseLift = lvl >= 8 ? 7 : 0;
        const bh = 24 + Math.min(10, Math.floor((lvl - 1) * 1.1));
        const totalH = bh + baseLift;
        const accent = lvl >= 9 ? '#ffd700' : (lvl === 5 ? '#00f0ff' : genreColor);
        const secondary = lvl >= 9 ? '#ff2eb8' : (lvl >= 6 ? '#00f0ff' : '#ff2eb8');
        const trimStroke = lvl >= 9
          ? 'rgba(255, 215, 0, 0.92)'
          : lvl >= 4
            ? 'rgba(0, 240, 255, 0.8)'
            : 'rgba(196, 181, 253, 0.65)';

        // Ground shadow
        this.drawAmbientShadow(ctx, center.x, center.y + 5, (w + h) * 19, (w + h) * 9.5, 0.52);

        // Lv 8+: Magnetic floating riser platform with levitation cyan gap glow
        if (lvl >= 8) {
          this.drawIsoBox(ctx, gx - 0.06, gy - 0.06, w + 0.12, h + 0.12, 4, '#241845', '#150d2b', '#0d071c', lvl >= 9 ? '#ffd700' : '#00f0ff');
          this.drawGlow(ctx, center.x, center.y - 4, 34 + lvl * 2, lvl >= 9 ? '#ffd700' : '#00f0ff', 0.34 + beat * 0.22);
        }

        // Lv 2+: Under-chassis neon glow
        if (lvl >= 2) {
          this.drawGlow(ctx, center.x, center.y - 2, 26 + lvl * 3, accent, 0.2 + beat * 0.18);
        }

        // Lv 6+: Dual rear aluminum trusses (drawn behind console for clean depth)
        const rearL = alongX ? gridToWorld(gx + 0.1, gy + 0.1) : gridToWorld(gx + 0.1, gy + 0.1);
        const rearR = alongX ? gridToWorld(gx + w - 0.1, gy + 0.1) : gridToWorld(gx + 0.1, gy + h - 0.1);
        if (lvl >= 6) {
          const trussH = lvl >= 9 ? 62 : 52;
          ctx.save();
          ctx.strokeStyle = lvl >= 9 ? '#e5c158' : '#94a3b8';
          ctx.lineWidth = 2.6;
          for (const rp of [rearL, rearR]) {
            ctx.beginPath();
            ctx.moveTo(rp.x - 2, rp.y - totalH + 6);
            ctx.lineTo(rp.x - 2, rp.y - totalH - trussH);
            ctx.moveTo(rp.x + 2, rp.y - totalH + 6);
            ctx.lineTo(rp.x + 2, rp.y - totalH - trussH);
            ctx.stroke();
            // Truss cross-bracing
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let z = 8; z < trussH; z += 11) {
              ctx.moveTo(rp.x - 2, rp.y - totalH - z);
              ctx.lineTo(rp.x + 2, rp.y - totalH - z - 7);
            }
            ctx.stroke();
            ctx.lineWidth = 2.6;
          }
          // Overhead truss crossbar + mini moving-head fixtures
          ctx.beginPath();
          ctx.moveTo(rearL.x, rearL.y - totalH - trussH);
          ctx.lineTo(rearR.x, rearR.y - totalH - trussH);
          ctx.stroke();
          for (const fFrac of [0.25, 0.75]) {
            const fx = rearL.x + (rearR.x - rearL.x) * fFrac;
            const fy = rearL.y + (rearR.y - rearL.y) * fFrac - totalH - trussH;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(fx, fy + 3, 3.6, 0, Math.PI * 2); ctx.fill();
            this.drawGlow(ctx, fx, fy + 4, 10, fFrac < 0.5 ? accent : secondary, 0.55 + beat * 0.3);
          }
          ctx.restore();
        }

        // Lv 7+: Slim Rear LED Matrix Backdrop + 2 Plasma Tubes
        if (lvl >= 7) {
          const matH = 34;
          const mTopY = totalH + matH + 10;
          const mBotY = totalH + 10;
          ctx.save();
          ctx.fillStyle = 'rgba(10, 6, 24, 0.92)';
          ctx.strokeStyle = lvl >= 9 ? '#ffd700' : '#00f0ff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(rearL.x, rearL.y - mTopY);
          ctx.lineTo(rearR.x, rearR.y - mTopY);
          ctx.lineTo(rearR.x, rearR.y - mBotY);
          ctx.lineTo(rearL.x, rearL.y - mBotY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // 3x6 beat-reactive LED matrix pixels
          const cols = 6;
          const rows = 3;
          for (let c = 0; c < cols; c++) {
            const u = (c + 0.5) / cols;
            const px = rearL.x + (rearR.x - rearL.x) * u;
            const pyBase = rearL.y + (rearR.y - rearL.y) * u;
            const levelRow = Math.ceil((0.35 + Math.abs(Math.sin(time * 7 + c * 1.1)) * (0.45 + beat * 0.55)) * rows);
            for (let r = 0; r < rows; r++) {
              const py = pyBase - mBotY - 5 - r * 9;
              ctx.fillStyle = r < levelRow
                ? (lvl === 10 ? ['#00f0ff', '#ff2eb8', '#ffd700'][r % 3] : (r === 2 ? '#ffd700' : accent))
                : 'rgba(255,255,255,0.08)';
              ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
            }
          }

          // Twin glowing vertical plasma tubes on rear corners
          for (const [idx, rp] of [rearL, rearR].entries()) {
            const col = idx === 0 ? accent : secondary;
            ctx.strokeStyle = col;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(rp.x, rp.y - totalH);
            ctx.lineTo(rp.x, rp.y - totalH - 44);
            ctx.stroke();
            this.drawGlow(ctx, rp.x, rp.y - totalH - 22, 14, col, 0.35 + beat * 0.25);
          }
          ctx.restore();
        }

        // Main 2x1 Compact Console Body (material evolves: Obsidian -> Titanium -> Obsidian-Gold)
        const topC = lvl >= 9 ? '#3d2a16' : (lvl >= 4 ? '#334155' : '#251c45');
        const leftC = lvl >= 9 ? '#24170b' : (lvl >= 4 ? '#1e293b' : '#181130');
        const rightC = lvl >= 9 ? '#160d06' : (lvl >= 4 ? '#0f172a' : '#100b21');
        if (baseLift > 0) {
          ctx.save();
          ctx.translate(0, -baseLift);
          this.drawIsoBox(ctx, gx, gy, w, h, bh, topC, leftC, rightC, trimStroke);
          ctx.restore();
        } else {
          this.drawIsoBox(ctx, gx, gy, w, h, bh, topC, leftC, rightC, trimStroke);
        }

        // Brushed chrome bevel top highlight
        const topOrig = gridToWorld(gx + 0.06, gy + 0.06);
        this.drawIsoDiamond(ctx, topOrig.x, topOrig.y - totalH, w - 0.12, h - 0.12, 'rgba(255,255,255,0.06)', lvl >= 9 ? 'rgba(255,215,0,0.75)' : 'rgba(226,232,240,0.45)', 1.2);

        // Smoked acrylic front EQ housing + beat-reactive EQ bars (6 bars Lv1-2, 8 mirrored Lv3-8, 12 full-spectrum Lv9-10)
        const barCount = lvl >= 9 ? 12 : (lvl >= 3 ? 8 : 6);
        const fA = !onRightFace
          ? { x: origin.x - h * HW, y: origin.y + h * HH - baseLift }
          : { x: origin.x + w * HW, y: origin.y + w * HH - baseLift };
        const fB = !onRightFace
          ? { x: origin.x + (w - h) * HW, y: origin.y + (w + h) * HH - baseLift }
          : { x: origin.x + (w - h) * HW, y: origin.y + (w + h) * HH - baseLift };

        // Glass / smoked acrylic front facade panel
        ctx.save();
        ctx.fillStyle = lvl >= 3 ? 'rgba(8, 12, 28, 0.72)' : 'rgba(10, 8, 22, 0.55)';
        ctx.strokeStyle = lvl >= 9 ? '#ffd700' : 'rgba(0, 240, 255, 0.5)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(fA.x + (fB.x - fA.x) * 0.08, fA.y + (fB.y - fA.y) * 0.08 - bh + 5);
        ctx.lineTo(fA.x + (fB.x - fA.x) * 0.92, fA.y + (fB.y - fA.y) * 0.92 - bh + 5);
        ctx.lineTo(fA.x + (fB.x - fA.x) * 0.92, fA.y + (fB.y - fA.y) * 0.92 - 4);
        ctx.lineTo(fA.x + (fB.x - fA.x) * 0.08, fA.y + (fB.y - fA.y) * 0.08 - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // EQ bars
        for (let i = 0; i < barCount; i++) {
          const t = 0.12 + ((i + 0.5) / barCount) * 0.76;
          const bx = fA.x + (fB.x - fA.x) * t;
          const by = fA.y + (fB.y - fA.y) * t;
          const symIdx = lvl >= 3 ? Math.abs(i - (barCount - 1) / 2) : i;
          const maxBarH = bh - 10;
          const barH = 3 + Math.abs(Math.sin(time * (7.5 + lvl * 0.45) + symIdx * 0.85)) * maxBarH * (0.38 + beat * 0.92);
          ctx.fillStyle = lvl === 10
            ? ['#00f0ff', '#ff2eb8', '#ffd700', '#39ff14', '#a855f7'][i % 5]
            : lvl >= 9
              ? (i % 2 === 0 ? '#ffd700' : '#ff2eb8')
              : (i % 2 === 0 ? accent : secondary);
          const bw = barCount >= 12 ? 2.4 : 3.2;
          ctx.fillRect(bx - bw / 2, by - barH - 5, bw, barH);
        }
        ctx.restore();

        // Lv 5+: Animated 3D Holographic Sine-Wave Ribbon floating in front
        if (lvl >= 5) {
          ctx.save();
          ctx.strokeStyle = lvl >= 9 ? '#ffd700' : '#00f0ff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let s = 0; s <= 16; s++) {
            const u = 0.1 + (s / 16) * 0.8;
            const hx = fA.x + (fB.x - fA.x) * u;
            const hy = fA.y + (fB.y - fA.y) * u - bh * 0.52 + Math.sin(time * 9 + s * 0.75) * (3.5 + beat * 3);
            if (s === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Top Deck: Twin Spinning Turntables / CDJ Jog Wheels + Tonearms + 2-Channel Mixer
        const d1 = alongX ? gridToWorld(gx + w * 0.27, gy + h * 0.5) : gridToWorld(gx + w * 0.5, gy + h * 0.27);
        const d2 = alongX ? gridToWorld(gx + w * 0.73, gy + h * 0.5) : gridToWorld(gx + w * 0.5, gy + h * 0.73);
        const mixP = gridToWorld(gx + w * 0.5, gy + h * 0.5);

        for (const [idx, dp] of [d1, d2].entries()) {
          const py = dp.y - totalH;
          ctx.fillStyle = '#090714';
          ctx.beginPath(); ctx.ellipse(dp.x, py, 9.5, 5.2, 0, 0, Math.PI * 2); ctx.fill();
          // Platter ring (backlit CDJ ring Lv 4+)
          ctx.strokeStyle = lvl >= 4 ? (idx === 0 ? accent : secondary) : '#94a3b8';
          ctx.lineWidth = lvl >= 4 ? 1.8 : 1.2;
          ctx.beginPath(); ctx.ellipse(dp.x, py, 6.8, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
          // Spinning marker dot
          const spinAng = time * (4.5 + idx * 0.7);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(dp.x + Math.cos(spinAng) * 4.5, py + Math.sin(spinAng) * 2.2, 1.2, 0, Math.PI * 2);
          ctx.fill();
          // Tonearm
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(dp.x + 7, py - 3);
          ctx.lineTo(dp.x + 2, py + 1);
          ctx.stroke();
        }

        // 2-channel center mixer panel
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(mixP.x - 5, mixP.y - totalH - 3.5, 10, 7);
        ctx.fillStyle = accent;
        ctx.fillRect(mixP.x - 3, mixP.y - totalH - 1.5, 2, 3);
        ctx.fillStyle = secondary;
        ctx.fillRect(mixP.x + 1, mixP.y - totalH - 2, 2, 3);

        // Lv 2+: Angled Side Monitor Speakers (Lv 5+: Cryo-cyan pods)
        if (lvl >= 2) {
          const spL = alongX ? gridToWorld(gx + 0.08, gy + h * 0.52) : gridToWorld(gx + w * 0.52, gy + 0.08);
          const spR = alongX ? gridToWorld(gx + w - 0.08, gy + h * 0.52) : gridToWorld(gx + w * 0.52, gy + h - 0.08);
          for (const sp of [spL, spR]) {
            ctx.fillStyle = lvl >= 5 ? '#0e2238' : '#1e1b33';
            ctx.strokeStyle = lvl >= 5 ? '#00f0ff' : '#94a3b8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(sp.x - 4.5, sp.y - totalH - 10, 9, 10, 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = lvl >= 5 ? '#00f0ff' : accent;
            ctx.beginPath(); ctx.arc(sp.x, sp.y - totalH - 5, 2.2 + beat * 0.7, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Lv 3+: Dual mini console lamps
        if (lvl >= 3 && lvl < 6) {
          for (const rp of [rearL, rearR]) {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rp.x, rp.y - totalH);
            ctx.quadraticCurveTo(rp.x, rp.y - totalH - 16, rp.x + (rp === rearL ? 6 : -6), rp.y - totalH - 14);
            ctx.stroke();
            this.drawGlow(ctx, rp.x + (rp === rearL ? 6 : -6), rp.y - totalH - 14, 9, accent, 0.45);
          }
        }

        // Lv 4+: Angled Laptop Visualizer + Slim Rear Arch Truss
        if (lvl >= 4) {
          const lp = alongX ? gridToWorld(gx + w * 0.5, gy + 0.25) : gridToWorld(gx + 0.25, gy + h * 0.5);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(lp.x - 6, lp.y - totalH - 9, 12, 8, 1.5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = accent;
          ctx.fillRect(lp.x - 4, lp.y - totalH - 6.5, 8, 2);

          if (lvl < 6) {
            const archH = 30 + (lvl - 4) * 5;
            ctx.strokeStyle = accent;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(rearL.x, rearL.y - totalH);
            ctx.quadraticCurveTo(center.x, origin.y - totalH - archH, rearR.x, rearR.y - totalH);
            ctx.stroke();
          }
        }

        // Lv 6+: Sweeping Volumetric Laser Beams (2 beams Lv 6-8, 4 beams Lv 9-10)
        if (lvl >= 6) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const beamCount = lvl >= 9 ? 4 : 2;
          const colors = lvl === 10 ? ['#00f0ff', '#ff2eb8', '#ffd700', '#39ff14'] : [accent, secondary, accent, secondary];
          for (let b = 0; b < beamCount; b++) {
            const frac = (b + 0.5) / beamCount;
            const lx = rearL.x + (rearR.x - rearL.x) * frac;
            const ly = rearL.y + (rearR.y - rearL.y) * frac - totalH - (lvl >= 9 ? 58 : 48);
            const swing = Math.sin(time * 2.6 + b * 1.45) * 48;
            ctx.strokeStyle = this._hexAlpha(colors[b], 0.36 + beat * 0.35);
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + swing, ly - 58);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Lv 9+: CO2 Cryo Mist Jets on strong beat (beat > 0.72)
        if (lvl >= 9 && beat > 0.72) {
          ctx.save();
          for (const jp of [rearL, rearR]) {
            const jGrad = ctx.createLinearGradient(jp.x, jp.y - totalH, jp.x, jp.y - totalH - 46);
            jGrad.addColorStop(0, 'rgba(224, 242, 254, 0.75)');
            jGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
            ctx.fillStyle = jGrad;
            ctx.beginPath();
            ctx.moveTo(jp.x - 3, jp.y - totalH);
            ctx.lineTo(jp.x - 11, jp.y - totalH - 44);
            ctx.lineTo(jp.x + 11, jp.y - totalH - 44);
            ctx.lineTo(jp.x + 3, jp.y - totalH);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Lv 8+: Rotating LED Halo Ring above DJ
        if (lvl >= 8) {
          const hy = center.y - totalH - 48;
          const rx = lvl === 10 ? 28 : 22;
          const ry = lvl === 10 ? 10 : 8;
          ctx.strokeStyle = lvl >= 9 ? '#ffd700' : '#00f0ff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(center.x, hy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          const ox = center.x + Math.cos(time * 4.2) * rx;
          const oy = hy + Math.sin(time * 4.2) * ry;
          this.drawGlow(ctx, ox, oy, 11, '#ff2eb8', 0.8);
        }

        // Lv 10: Cosmic Hologram Crystal Orb + Double Gold Aura + Orbiting Star Particles
        if (lvl === 10) {
          const cy = center.y - totalH - 50 + Math.sin(time * 3) * 3;
          this.drawGlow(ctx, center.x, cy, 52, '#a855f7', 0.34 + beat * 0.25);
          // Rotating hologram diamond crystal
          ctx.save();
          ctx.translate(center.x, cy);
          ctx.fillStyle = 'rgba(0, 240, 255, 0.42)';
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -13);
          ctx.lineTo(9, 0);
          ctx.lineTo(0, 13);
          ctx.lineTo(-9, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Orbiting star particles
          for (let s = 0; s < 5; s++) {
            const ang = time * 2.5 + (s * Math.PI * 2) / 5;
            const sx = Math.cos(ang) * 24;
            const sy = Math.sin(ang) * 10;
            ctx.fillStyle = s % 2 === 0 ? '#ffd700' : '#00f0ff';
            ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
          }
          ctx.restore();
        }

        // Mini DJ silhouette behind console with glowing headphones
        const djCoords = [
          [gx + w * 0.5, gy + h * 0.2],
          [gx + w * 0.2, gy + h * 0.5],
          [gx + w * 0.5, gy + h * 0.8],
          [gx + w * 0.8, gy + h * 0.5],
        ][rot];
        const djPos = gridToWorld(djCoords[0], djCoords[1]);
        const bounce = beat * 4.5;
        ctx.fillStyle = '#18122f';
        ctx.beginPath(); ctx.arc(djPos.x, djPos.y - totalH - 11 - bounce, 6.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(djPos.x, djPos.y - totalH - 11 - bounce, 6.8, Math.PI, 0); ctx.stroke();
        break;
      }

      case 'bar_classic':
      case 'bar_tiki':
      case 'bar_neon':
      case 'vip_bar': {
        const isTiki = spriteKey === 'bar_tiki';
        const isNeon = spriteKey === 'bar_neon';
        const isVip = spriteKey === 'vip_bar';
        const topC = isTiki ? '#8d5b32' : isVip ? '#d4af37' : isNeon ? '#1a3859' : '#3d2859';
        const leftC = isTiki ? '#5e391c' : isVip ? '#3a2b10' : isNeon ? '#0f2342' : '#26183b';
        const rightC = isTiki ? '#472a13' : isVip ? '#291e0b' : isNeon ? '#0a182e' : '#1b102b';
        const trim = isTiki ? '#39ff14' : isVip ? '#ffd700' : isNeon ? '#00f0ff' : '#ff2eb8';

        this.drawAmbientShadow(ctx, center.x, center.y + 4, (w + h) * 18, (w + h) * 9, 0.44);
        this.drawIsoBox(ctx, gx, gy, w, h, 24, topC, leftC, rightC, this._hexAlpha(trim, 0.78));

        // Glossy countertop specular sheen
        const topOrig = gridToWorld(gx + 0.08, gy + 0.08);
        this.drawIsoDiamond(ctx, topOrig.x, topOrig.y - 24, w - 0.16, h - 0.16, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.22)', 0.9);

        // Metal footrail + under-counter LED glow strip along front face
        const alongX = rot % 2 === 0;
        const railA = alongX ? gridToWorld(gx + 0.08, gy + h + 0.04) : gridToWorld(gx + w + 0.04, gy + 0.08);
        const railB = alongX ? gridToWorld(gx + w - 0.08, gy + h + 0.04) : gridToWorld(gx + w + 0.04, gy + h - 0.08);
        ctx.save();
        ctx.strokeStyle = isVip ? '#ffd700' : '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(railA.x, railA.y - 4); ctx.lineTo(railB.x, railB.y - 4); ctx.stroke();
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.75 + beat * 0.25;
        ctx.beginPath(); ctx.moveTo(railA.x, railA.y - 21); ctx.lineTo(railB.x, railB.y - 21); ctx.stroke();
        ctx.restore();

        // Tiered colorful bottles + chrome cocktail shaker & chilled glass
        const span = alongX ? w : h;
        const count = Math.max(3, span + 2);
        const bottleCols = isVip ? ['#ffd700', '#fef08a', '#f59e0b'] : ['#00f0ff', '#ff2eb8', '#39ff14', '#a855f7'];
        for (let i = 0; i < count; i++) {
          const frac = (i + 0.5) / count;
          const bx = alongX ? gx + frac * w : gx + (rot === 1 ? 0.35 : 0.65) * w;
          const by = alongX ? gy + (rot === 0 ? 0.36 : 0.64) * h : gy + frac * h;
          const bp = gridToWorld(bx, by);
          if (i === count - 1) {
            // Chrome cocktail shaker
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath(); ctx.roundRect(bp.x - 2.5, bp.y - 33, 5, 9, 1.5); ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(bp.x - 1.5, bp.y - 35, 3, 2);
          } else {
            ctx.fillStyle = bottleCols[i % bottleCols.length];
            ctx.fillRect(bp.x - 2, bp.y - 34, 4, 10);
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.fillRect(bp.x - 1, bp.y - 37, 2, 3);
          }
        }
        // Chilled martini glass on guest edge
        const gp = alongX ? gridToWorld(gx + w * 0.28, gy + h * 0.74) : gridToWorld(gx + w * 0.74, gy + h * 0.28);
        ctx.fillStyle = trim;
        ctx.beginPath();
        ctx.moveTo(gp.x - 3.5, gp.y - 30); ctx.lineTo(gp.x + 3.5, gp.y - 30); ctx.lineTo(gp.x, gp.y - 26); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(gp.x, gp.y - 26); ctx.lineTo(gp.x, gp.y - 23); ctx.stroke();

        if (isTiki) {
          ctx.strokeStyle = '#c59b6d'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(origin.x + 2, origin.y - 18); ctx.lineTo(origin.x + 2, origin.y - 52);
          ctx.moveTo(origin.x + (w - h) * HW, origin.y + (w + h) * HH - 18);
          ctx.lineTo(origin.x + (w - h) * HW, origin.y + (w + h) * HH - 52);
          ctx.stroke();
          this.drawIsoDiamond(ctx, origin.x, origin.y - 52, w, h, '#9e7234', '#39ff14', 1.5);
        }
        this.drawGlow(ctx, center.x, center.y - 18, 36, trim, 0.18 + beat * 0.12);
        break;
      }

      // Realistic Plush Non-Boxy Sofas (Phase 5)
      case 'sofa_lounge': {
        this._drawPlushSofa(ctx, item, state, {
          legColor: '#45281c',
          frame: '#2e0d24',
          base: '#7a1f5c',
          hi: '#b8328b',
          shade: '#420f32',
          crease: '#28071e',
          trim: 'rgba(255, 46, 184, 0.6)',
          tuftDot: '#ff8ad8',
          pillowA: '#ffd700',
          pillowB: '#00f0ff',
          glowColor: '#ff2eb8',
        });
        break;
      }

      case 'sofa_cyber': {
        this._drawPlushSofa(ctx, item, state, {
          legColor: '#00f0ff',
          frame: '#0f172a',
          base: '#24356b',
          hi: '#3b5bdb',
          shade: '#131d3d',
          crease: '#0a1026',
          trim: '#00f0ff',
          tuftDot: '#74f9ff',
          pillowA: '#ff2eb8',
          pillowB: '#00f0ff',
          glowColor: '#00f0ff',
        });
        break;
      }

      case 'vip_booth': {
        this._drawPlushSofa(ctx, item, state, {
          legColor: '#ffd700',
          frame: '#3b2405',
          base: '#a87814',
          hi: '#f2c94c',
          shade: '#593c06',
          crease: '#382403',
          trim: '#ffd700',
          tuftDot: '#fff3b0',
          pillowA: '#ff2eb8',
          pillowB: '#ffd700',
          glowColor: '#ffd700',
        });
        break;
      }

      // Phase 5: Kitchen Bar & Dining Sets (HD Polished)
      case 'kitchen_bar': {
        this.drawAmbientShadow(ctx, center.x, center.y + 4, (w + h) * 18, (w + h) * 9, 0.45);
        // Stainless brushed steel front & dark granite counter
        this.drawIsoBox(ctx, gx, gy, w, h, 24, '#3b3354', '#334155', '#1e293b', '#f59e0b');
        const kTop = gridToWorld(gx + 0.08, gy + 0.08);
        this.drawIsoDiamond(ctx, kTop.x, kTop.y - 24, w - 0.16, h - 0.16, 'rgba(255,255,255,0.08)', 'rgba(251,191,36,0.45)', 0.9);
        // Transparent glass sneeze guard case with specular reflection
        this.drawIsoBox(ctx, gx + 0.1, gy + 0.12, w - 0.2, h - 0.24, 35, 'rgba(186, 230, 253, 0.2)', 'rgba(125, 211, 252, 0.14)', 'rgba(245, 158, 11, 0.16)', 'rgba(186, 230, 253, 0.72)');
        // Diagonal glass shine
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(center.x - 14, center.y - 38);
        ctx.lineTo(center.x - 2, center.y - 26);
        ctx.stroke();
        // Warm food trays & stacked white ceramic plates inside display
        const alongX = rot % 2 === 0;
        const p1 = gridToWorld(gx + (alongX ? 0.45 : 0.5), gy + (alongX ? 0.5 : 0.45));
        const p2 = gridToWorld(gx + (alongX ? w - 0.45 : 0.5), gy + (alongX ? 0.5 : h - 0.45));
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.ellipse(p1.x, p1.y - 26, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p1.x, p1.y - 29, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.ellipse(p2.x, p2.y - 27, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(p2.x, p2.y - 28, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        // Overhead amber heat lamp bar + warm wash
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y - 40); ctx.lineTo(p2.x, p2.y - 40); ctx.stroke();
        this.drawGlow(ctx, center.x, center.y - 34, 34, '#f59e0b', 0.3 + beat * 0.1);
        break;
      }

      case 'dining_set_classic': {
        const alongX = rot % 2 === 0;
        // 2 facing chairs
        const c1 = alongX ? [gx + 0.3, gy + 0.5] : [gx + 0.5, gy + 0.3];
        const c2 = alongX ? [gx + w - 0.3, gy + 0.5] : [gx + 0.5, gy + h - 0.3];
        this._drawChair(ctx, c1[0], c1[1], '#5b21b6', '#8b5cf6', '#00f0ff');
        this._drawChair(ctx, c2[0], c2[1], '#5b21b6', '#8b5cf6', '#00f0ff');

        // Central Bistro Table with slender leg & glossy reflection
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 22, 11, 0.4);
        ctx.fillStyle = '#1e1b33';
        ctx.fillRect(center.x - 2.5, center.y - 20, 5, 20);
        // Beveled tabletop
        const grad = ctx.createLinearGradient(center.x - 22, center.y - 28, center.x + 22, center.y - 12);
        grad.addColorStop(0, '#3b2e63');
        grad.addColorStop(0.5, '#20173d');
        grad.addColorStop(1, '#120c24');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(center.x, center.y - 20, 22, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Diagonal glossy reflection
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(center.x - 10, center.y - 25); ctx.lineTo(center.x + 6, center.y - 17); ctx.stroke();
        // LED Centerpiece candle
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(center.x - 1.5, center.y - 26, 3, 6);
        this.drawGlow(ctx, center.x, center.y - 28, 12, '#ffd700', 0.4 + beat * 0.2);

        this._drawServedItemsOnTable(ctx, item, 22);
        break;
      }

      case 'dining_booth_luxe': {
        this._drawPlushSofa(ctx, item, state, {
          legColor: '#3b2416',
          frame: '#1f1030',
          base: '#5b21b6',
          hi: '#8b5cf6',
          shade: '#3b0764',
          crease: '#22053b',
          trim: '#00f0ff',
          tuftDot: '#c4b5fd',
          pillowA: '#ff2eb8',
          pillowB: '#ffd700',
          glowColor: '#a855f7',
        });
        const layout = getDiningLayout(item);
        const tp = gridToWorld(layout.tableCenter.gx, layout.tableCenter.gy);
        this.drawAmbientShadow(ctx, tp.x, tp.y + 3, 20, 10, 0.45);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(tp.x - 3, tp.y - 19, 6, 19);
        const mGrad = ctx.createLinearGradient(tp.x - 20, tp.y - 26, tp.x + 20, tp.y - 12);
        mGrad.addColorStop(0, '#334155');
        mGrad.addColorStop(0.5, '#0f172a');
        mGrad.addColorStop(1, '#020617');
        ctx.fillStyle = mGrad;
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(tp.x, tp.y - 19, 21, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(tp.x - 10, tp.y - 22); ctx.lineTo(tp.x + 8, tp.y - 15); ctx.stroke();

        this._drawServedItemsOnTable(ctx, item, layout.tableTopY);
        break;
      }

      case 'dining_vip_table': {
        // 4 luxury gold-accent chairs around Royal VIP table
        const chairs = [
          [gx + 0.35, gy + 0.35],
          [gx + w - 0.35, gy + 0.35],
          [gx + 0.35, gy + h - 0.35],
          [gx + w - 0.35, gy + h - 0.35],
        ];
        for (const [cx, cy] of chairs) {
          this._drawChair(ctx, cx, cy, '#4c1d95', '#7c3aed', '#ffd700');
        }
        // Draped dark velvet cloth with gold trim
        this.drawAmbientShadow(ctx, center.x, center.y + 4, 34, 17, 0.5);
        const clothOrig = gridToWorld(gx + 0.35, gy + 0.35);
        this.drawIsoBox(ctx, gx + 0.38, gy + 0.38, w - 0.76, h - 0.76, 20, '#1e1038', '#150a29', '#0e071c', '#ffd700');
        this.drawRoundedIsoShape(ctx, clothOrig.x, clothOrig.y - 20, w - 0.7, h - 0.7, 6, '#271447', '#ffd700', 2);
        // Champagne ice bucket centerpiece
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.ellipse(center.x, center.y - 24, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(center.x - 1.5, center.y - 34, 3, 10);
        this.drawGlow(ctx, center.x, center.y - 28, 34, '#ffd700', 0.26 + beat * 0.18);

        this._drawServedItemsOnTable(ctx, item, 22);
        break;
      }

      case 'table_cocktail': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 16, 8, 0.36);
        ctx.fillStyle = '#33294d';
        ctx.fillRect(center.x - 3, center.y - 22, 6, 22);
        ctx.fillStyle = '#1d1536';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(center.x, center.y - 22, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        const drinkOffset = (rot % 2 === 0) ? -4 : 4;
        ctx.fillStyle = '#ff2eb8';
        ctx.beginPath(); ctx.arc(center.x + drinkOffset, center.y - 25, 3, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'speaker_stack': {
        const pulse = beat * 1.6;
        // Proportional two-tier club PA tower (compact 0.56x0.48 footprint, 34px total height)
        const sw = 0.54;
        const sh = 0.48;
        const bx = gx + (1 - sw) * 0.5;
        const by = gy + (1 - sh) * 0.5;
        const subH = 18;
        const topH = 15;
        const totalH = subH + topH + 1;

        this.drawAmbientShadow(ctx, center.x, center.y + 3, 15, 7.5, 0.44);

        // Lower Subwoofer Cabinet
        this.drawIsoBox(ctx, bx, by, sw, sh, subH, '#2b2444', '#1d1734', '#130e24', 'rgba(40, 233, 245, 0.36)');

        // Upper Mid/Tweeter PA Cabinet (slightly inset for authentic stacked silhouette)
        const tw = 0.48;
        const th = 0.42;
        const tx = gx + (1 - tw) * 0.5;
        const ty = gy + (1 - th) * 0.5;
        ctx.save();
        ctx.translate(0, -(subH + 1));
        this.drawIsoBox(ctx, tx, ty, tw, th, topH, '#352c52', '#221b3d', '#16112b', 'rgba(40, 233, 245, 0.42)');
        ctx.restore();

        // Exact 2:1 isometric face projection for grilles, cones, horn & bass port
        // rot 0/3 faces +gy (left-front face, slope +0.5) — aligned with DJ booth front panel facing the dance floor!
        // rot 1/2 faces +gx (right-front face, slope -0.5)
        const facingLeft = (rot === 0 || rot === 3);
        const orig = gridToWorld(bx, by);
        const rX = orig.x + sw * HW;
        const rY = orig.y + sw * HH;
        const bX = orig.x + (sw - sh) * HW;
        const bY = orig.y + (sw + sh) * HH;
        const lX = orig.x - sh * HW;
        const lY = orig.y + sh * HH;

        const faceMidX = facingLeft ? (lX + bX) * 0.5 : (bX + rX) * 0.5;
        const faceMidY = facingLeft ? (lY + bY) * 0.5 : (bY + rY) * 0.5;
        const faceW = (facingLeft ? sw : sh) * HW;
        const slope = facingLeft ? 0.5 : -0.5;

        ctx.save();
        ctx.translate(faceMidX, faceMidY);
        ctx.transform(1, slope, 0, 1, 0, 0);

        const padW = faceW * 0.78;
        // Lower Sub Recessed Grille
        ctx.fillStyle = '#090714';
        ctx.fillRect(-padW * 0.5, -(subH - 2), padW, subH - 4);

        // Bass reflex port slot at bottom of subwoofer
        ctx.fillStyle = '#030208';
        ctx.fillRect(-padW * 0.36, -3.2, padW * 0.72, 1.8);

        // Lower 18" Subwoofer Cone (beat-reactive)
        const subR = Math.min(padW * 0.36, 5.4) + pulse * 0.28;
        const subY = -subH * 0.56;
        ctx.fillStyle = '#151226';
        ctx.beginPath();
        ctx.arc(0, subY, subR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = genreColor;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, subY, subR * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#2d3748';
        ctx.beginPath();
        ctx.arc(0, subY, subR * 0.34, 0, Math.PI * 2);
        ctx.fill();

        // Upper PA Cabinet Recessed Grille (inset slightly to match upper box)
        const uPadW = padW * 0.86;
        const uBaseY = -(subH + 2.5);
        ctx.fillStyle = '#0a0817';
        ctx.fillRect(-uPadW * 0.5, uBaseY - (topH - 3), uPadW, topH - 3.5);

        // Mid-woofer cone in upper cab
        const midR = Math.min(uPadW * 0.28, 3.6) + pulse * 0.18;
        const midY = uBaseY - 4.8;
        ctx.fillStyle = '#17142b';
        ctx.beginPath();
        ctx.arc(0, midY, midR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = genreColor;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(0, midY, midR * 0.76, 0, Math.PI * 2);
        ctx.stroke();

        // Compact Horn Tweeter at top of upper cab
        const hornW = uPadW * 0.56;
        const hornY = uBaseY - (topH - 4.8);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-hornW * 0.5, hornY, hornW, 2.6);
        ctx.fillStyle = '#05040a';
        ctx.fillRect(-hornW * 0.28, hornY + 0.6, hornW * 0.56, 1.4);

        // Sleek vertical neon accent strips on outer edges
        ctx.fillStyle = genreColor;
        ctx.globalAlpha = 0.7 + beat * 0.25;
        ctx.fillRect(-padW * 0.52, -(subH - 3), 1.1, subH - 6);
        ctx.fillRect(padW * 0.52 - 1.1, -(subH - 3), 1.1, subH - 6);
        ctx.restore();

        // Controlled bass glow centered on the speaker face
        this.drawGlow(ctx, faceMidX, faceMidY - totalH * 0.45, 16 + pulse * 1.5, genreColor, 0.16 + beat * 0.16);
        break;
      }

      case 'palm_neon': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 16, 8, 0.36);
        this.drawIsoBox(ctx, gx + 0.22, gy + 0.22, 0.56, 0.56, 13, '#452869', '#2b1742', '#1b0e2a', '#ff2eb8');
        const lean = (rot % 2 === 0) ? -6 : 6;
        // Segmented neon trunk
        ctx.strokeStyle = '#9c68d8';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(center.x, center.y - 11);
        ctx.quadraticCurveTo(center.x + lean, center.y - 34, center.x - lean * 0.3, center.y - 54);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(center.x - 1, center.y - 13);
        ctx.quadraticCurveTo(center.x + lean - 1, center.y - 34, center.x - lean * 0.3 - 1, center.y - 53);
        ctx.stroke();
        // Layered glowing fronds
        const fronds = [[-26, -42], [-22, -62], [0, -68], [22, -62], [26, -44]];
        for (const [dx, dy] of fronds) {
          ctx.strokeStyle = '#ff2eb8';
          ctx.lineWidth = 4.4;
          ctx.beginPath();
          ctx.moveTo(center.x - lean * 0.3, center.y - 54);
          ctx.quadraticCurveTo(center.x + dx * 0.6, center.y + dy - 10, center.x + dx, center.y + dy);
          ctx.stroke();
          ctx.strokeStyle = '#ffd6f3';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(center.x - lean * 0.3, center.y - 54);
          ctx.quadraticCurveTo(center.x + dx * 0.6, center.y + dy - 10, center.x + dx, center.y + dy);
          ctx.stroke();
        }
        this.drawGlow(ctx, center.x, center.y - 52, 34, '#ff2eb8', 0.24);
        break;
      }

      case 'disco_ball': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 14, 7, 0.24);
        ctx.strokeStyle = 'rgba(226,232,240,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(center.x, center.y - 100); ctx.lineTo(center.x, center.y - 58); ctx.stroke();
        const by = center.y - 54;
        const grad = ctx.createRadialGradient(center.x - 4, by - 4, 2, center.x, by, 14);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.5, '#c4b5fd');
        grad.addColorStop(1, '#312e81');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(center.x, by, 14, 0, Math.PI * 2); ctx.fill();
        // Mirror tile latitude rings
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(center.x, by, 13.5, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(center.x, by - 5, 11, 3.2, 0, 0, Math.PI * 2);
        ctx.ellipse(center.x, by + 5, 11, 3.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 7; i++) {
          const ang = time * 1.8 + i * ((Math.PI * 2) / 7);
          const sx = center.x + Math.cos(ang) * 9.5;
          const sy = by + Math.sin(ang) * 7.5;
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : genreColor;
          ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
        }
        this.drawGlow(ctx, center.x, by, 38, '#ffffff', 0.2 + beat * 0.2);
        break;
      }

      case 'neon_sign': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 14, 7, 0.34);
        this.drawIsoBox(ctx, gx + 0.25, gy + 0.25, 0.5, 0.5, 10, '#334155', '#1e293b', '#0f172a', '#94a3b8');
        ctx.save();
        ctx.translate(center.x, center.y - 39);
        ctx.transform(1, rot % 2 === 0 ? 0.18 : -0.18, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(14, 8, 28, 0.88)';
        ctx.beginPath(); ctx.roundRect(-17, -18, 34, 36, 4); ctx.fill();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(-16, -17, 32, 34, 3); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 46, 184, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(-13, -14, 26, 28, 2); ctx.stroke();
        ctx.fillStyle = '#ff2eb8';
        ctx.font = '900 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PARTY', 0, 0);
        ctx.restore();
        this.drawGlow(ctx, center.x, center.y - 40, 34, '#ff2eb8', 0.24 + beat * 0.16);
        break;
      }

      case 'velvet_rope': {
        const flip = rot % 2 === 1 ? -1 : 1;
        const p1 = { x: center.x - 16, y: center.y + 5 * flip };
        const p2 = { x: center.x + 16, y: center.y - 5 * flip };
        ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x, p1.y - 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y - 20); ctx.stroke();
        ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y - 16);
        ctx.quadraticCurveTo(center.x, center.y - 6, p2.x, p2.y - 16);
        ctx.stroke();
        break;
      }

      case 'arcade_machine': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 16, 8, 0.42);
        this.drawIsoBox(ctx, gx + 0.16, gy + 0.16, 0.68, 0.68, 44, '#43217d', '#28134d', '#190c33', '#00f0ff');
        const screenX = (rot === 1 || rot === 2) ? center.x + 1 : center.x - 11;
        // Glowing top marquee header
        ctx.fillStyle = '#ff2eb8';
        ctx.fillRect(screenX, center.y - 43, 10, 4);
        // Beveled CRT screen + animated gameplay sprite
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(screenX - 1, center.y - 37, 12, 14);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(screenX, center.y - 36, 10, 12);
        ctx.fillStyle = '#ff2eb8';
        ctx.fillRect(screenX + 1, center.y - 32 + Math.sin(time * 6) * 2.5, 8, 3);
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(screenX + 4, center.y - 35, 2, 2);
        // Control deck joystick + buttons
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(screenX + 3, center.y - 20, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#39ff14';
        ctx.beginPath(); ctx.arc(screenX + 8, center.y - 20, 1.3, 0, Math.PI * 2); ctx.fill();
        this.drawGlow(ctx, screenX + 5, center.y - 30, 22, '#00f0ff', 0.28);
        break;
      }

      case 'champagne_tower': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 16, 8, 0.38);
        this.drawIsoBox(ctx, gx + 0.2, gy + 0.2, 0.6, 0.6, 14, '#6b4b0d', '#473107', '#2b1d04', '#ffd700');
        for (let row = 0; row < 3; row++) {
          const count = 3 - row;
          const y = center.y - 18 - row * 9;
          for (let i = 0; i < count; i++) {
            const x = center.x + (i - (count - 1) / 2) * 8;
            ctx.fillStyle = 'rgba(255, 225, 90, 0.9)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(x - 3.5, y - 5.5); ctx.lineTo(x + 3.5, y - 5.5); ctx.lineTo(x, y + 1); ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
        }
        // Top sparkle glint
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(center.x, center.y - 43, 1.6, 0, Math.PI * 2); ctx.fill();
        this.drawGlow(ctx, center.x, center.y - 30, 32, '#ffd700', 0.28 + beat * 0.2);
        break;
      }

      case 'vip_stage': {
        this.drawAmbientShadow(ctx, center.x, center.y + 4, 38, 19, 0.48);
        this.drawIsoBox(ctx, gx, gy, w, h, 16, '#401c69', '#281045', '#1b0930', '#ffd700');
        const inner = gridToWorld(gx + 0.22, gy + 0.22);
        this.drawIsoDiamond(ctx, inner.x, inner.y - 16, w - 0.44, h - 0.44, this._hexAlpha('#ffd700', 0.26 + beat * 0.34), '#ffd700', 2);
        const corners = [
          gridToWorld(gx + 0.12, gy + 0.12),
          gridToWorld(gx + w - 0.12, gy + 0.12),
          gridToWorld(gx + 0.12, gy + h - 0.12),
        ];
        ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3;
        for (const c of corners) {
          ctx.beginPath(); ctx.moveTo(c.x, c.y - 16); ctx.lineTo(c.x, c.y - 60); ctx.stroke();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath(); ctx.arc(c.x, c.y - 60, 2.5, 0, Math.PI * 2); ctx.fill();
          this.drawGlow(ctx, c.x, c.y - 60, 15, '#ffd700', 0.48);
        }
        this.drawGlow(ctx, center.x, center.y - 32, 65, '#ffd700', 0.26 + beat * 0.24);
        break;
      }

      case 'indoor_plant': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 14, 7, 0.42);
        this.drawIsoBox(ctx, gx + 0.25, gy + 0.25, 0.5, 0.5, 13, '#31274A', '#211D38', '#151226', '#64E8AA');
        ctx.fillStyle = '#1f7a5c';
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + 0.2;
          ctx.beginPath();
          ctx.ellipse(center.x + Math.cos(a) * 8, center.y - 22 + Math.sin(a) * 4.5, 7.5, 3.2, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#64E8AA';
        ctx.beginPath();
        ctx.arc(center.x, center.y - 23, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'neon_wall_sign': {
        this.drawAmbientShadow(ctx, center.x, center.y + 2, 13, 6.5, 0.35);
        this.drawIsoBox(ctx, gx + 0.2, gy + 0.2, 0.6, 0.2, 34, '#211D38', '#151226', '#101329', '#F34CB5');
        ctx.fillStyle = '#F34CB5';
        ctx.font = 'bold 8px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('VIBE', center.x, center.y - 20);
        this.drawGlow(ctx, center.x, center.y - 22, 22, '#F34CB5', 0.24 + beat * 0.16);
        break;
      }

      case 'led_wall_strip': {
        this.drawIsoDiamond(ctx, origin.x, origin.y, 1, 1, 'rgba(40, 233, 245, 0.08)', '#28E9F5', 1.8);
        this.drawGlow(ctx, center.x, center.y, 20, '#28E9F5', 0.22 + beat * 0.2);
        break;
      }

      case 'acoustic_panel': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 14, 7, 0.36);
        this.drawIsoBox(ctx, gx + 0.15, gy + 0.2, 0.7, 0.22, 30, '#493558', '#31274A', '#211D38', '#9c6bff');
        break;
      }

      case 'glass_partition': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 15, 7, 0.3);
        this.drawIsoBox(ctx, gx + 0.1, gy + 0.35, 0.8, 0.18, 28, 'rgba(40,233,245,0.28)', 'rgba(40,233,245,0.18)', 'rgba(16,19,41,0.35)', '#28E9F5');
        break;
      }

      case 'velvet_rope': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 14, 6.5, 0.35);
        const p1 = gridToWorld(gx + 0.2, gy + 0.5);
        const p2 = gridToWorld(gx + 0.8, gy + 0.5);
        ctx.strokeStyle = '#FFC666';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x, p1.y - 18);
        ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y - 18);
        ctx.stroke();
        ctx.strokeStyle = '#F34CB5';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y - 15);
        ctx.quadraticCurveTo(center.x, center.y - 8, p2.x, p2.y - 15);
        ctx.stroke();
        break;
      }

      case 'decor_column': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 14, 7, 0.45);
        this.drawIsoBox(ctx, gx + 0.25, gy + 0.25, 0.5, 0.5, 44, '#31274A', '#211D38', '#101329', '#28E9F5');
        this.drawGlow(ctx, center.x, center.y - 24, 18, '#28E9F5', 0.2 + beat * 0.15);
        break;
      }

      case 'hanging_lamp': {
        this.drawIsoDiamond(ctx, origin.x, origin.y, 1, 1, 'rgba(255, 198, 102, 0.10)', 'rgba(255, 198, 102, 0.35)', 1.0);
        this.drawGlow(ctx, center.x, center.y - 2, 24, '#FFC666', 0.25);
        break;
      }

      case 'lounge_rug': {
        this.drawIsoDiamond(ctx, origin.x, origin.y, 1, 1, '#31274A', '#FFC666', 1.5);
        const inner = gridToWorld(gx + 0.18, gy + 0.18);
        this.drawIsoDiamond(ctx, inner.x, inner.y, 0.64, 0.64, '#493558', '#F34CB5', 1.0);
        break;
      }

      case 'cocktail_display': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 15, 7.5, 0.44);
        this.drawIsoBox(ctx, gx + 0.15, gy + 0.2, 0.7, 0.5, 28, '#211D38', '#151226', '#101329', '#FFC666');
        const colors = ['#28E9F5', '#F34CB5', '#FFC666', '#64E8AA'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = colors[i];
          ctx.fillRect(center.x - 8 + i * 4.5, center.y - 34, 3, 7);
        }
        break;
      }

      case 'vip_sign': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 14, 7, 0.44);
        this.drawIsoBox(ctx, gx + 0.25, gy + 0.25, 0.5, 0.5, 34, '#31274A', '#211D38', '#101329', '#FFC666');
        ctx.fillStyle = '#FFC666';
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('VIP', center.x, center.y - 20);
        this.drawGlow(ctx, center.x, center.y - 22, 22, '#FFC666', 0.26);
        break;
      }

      case 'photo_booth': {
        this.drawAmbientShadow(ctx, center.x, center.y + 4, 18, 9, 0.48);
        this.drawIsoBox(ctx, gx + 0.1, gy + 0.1, 0.8, 0.8, 38, '#31274A', '#211D38', '#101329', '#28E9F5');
        ctx.fillStyle = '#F34CB5';
        ctx.fillRect(center.x - 7, center.y - 31, 14, 11);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(center.x, center.y - 25.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        this.drawGlow(ctx, center.x, center.y - 26, 22, '#28E9F5', 0.25 + beat * 0.2);
        break;
      }

      case 'wall_screen': {
        this.drawAmbientShadow(ctx, center.x, center.y + 3, 16, 8, 0.4);
        this.drawIsoBox(ctx, gx + 0.1, gy + 0.2, 0.8, 0.22, 34, '#101329', '#101329', '#080B18', '#28E9F5');
        for (let b = 0; b < 5; b++) {
          const bh = 4 + Math.abs(Math.sin(time * 5 + b)) * 12 * (0.6 + beat);
          ctx.fillStyle = b % 2 === 0 ? '#28E9F5' : '#F34CB5';
          ctx.fillRect(center.x - 9 + b * 4, center.y - 15 - bh, 2.8, bh);
        }
        break;
      }

      case 'ambient_floor_light': {
        this.drawIsoDiamond(ctx, origin.x, origin.y, 1, 1, 'rgba(243, 76, 181, 0.10)', 'rgba(243, 76, 181, 0.4)', 1.2);
        this.drawGlow(ctx, center.x, center.y, 18, '#F34CB5', 0.2 + beat * 0.16);
        break;
      }

      default: {
        this.drawIsoBox(ctx, gx, gy, w, h, 20, '#4c3575', '#312052', '#21153a', '#00f0ff');
      }
    }
  },

  drawCharacter(ctx, entity, state) {
    const pos = gridToWorld(entity.gx, entity.gy);
    characterRenderer.draw(ctx, entity, pos.x, pos.y, state || {});
    return;
    const x = pos.x;
    const y = pos.y;
    const beat = state.beatIntensity || 0;
    const time = state.time || 0;
    const isMoving = entity.isMoving;
    const isDancing = entity.state === 'DANCING' || entity.state === 'DJING' || entity.state === 'OVERSTAYING';
    const isSeated =
      entity.state === 'RESTING' ||
      entity.state === 'SITTING_ORDERING' ||
      entity.state === 'EATING' ||
      entity.state === 'VIP_LOUNGING';
    const isSick = entity.state === 'SICK';
    const isIntervening = entity.isStaff && entity.staffState === 'INTERVENING';
    const danceBoost = state.hypeDropActive ? 2.0 : 1.0;

    // 1. Soft elliptical floor shadow
    this.drawAmbientShadow(ctx, x, y + 2, 11, 5.5, 0.45);

    // Foot auras & status rings
    if (entity.isOwner) {
      this.drawGlow(ctx, x, y, 22, '#00f0ff', 0.3 + beat * 0.15);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 13, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (entity.tier === 'celebrity') {
      this.drawGlow(ctx, x, y, 26, '#ffd700', 0.45 + beat * 0.25);
      ctx.save();
      ctx.translate(x, y + 2);
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = time * 3 + (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? '#ffd700' : '#ff2eb8';
        ctx.fillRect(Math.cos(a) * 14 - 1.5, Math.sin(a) * 7 - 1.5, 3, 3);
      }
      ctx.restore();
    } else if (entity.tier === 'rich') {
      this.drawGlow(ctx, x, y, 18, '#ffd700', 0.2);
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 12, 6, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (entity.state === 'TROUBLEMAKER' || entity.state === 'CAUSING_TROUBLE' || entity.state === 'ESCORTED') {
      ctx.strokeStyle = '#ff3355';
      ctx.lineWidth = 2.5;
      const r = 13 + Math.sin(time * 10) * 2;
      ctx.beginPath(); ctx.ellipse(x, y + 2, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (entity.isStaff) {
      ctx.strokeStyle = entity.uniformColor || '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 11, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
    }

    const seatDrop = isSeated ? 5 : 0;
    const bob = isSeated
      ? 0
      : isDancing
        ? Math.abs(Math.sin(time * 6 * danceBoost + entity.seed)) * 4.5 + beat * 2.5
        : isMoving
          ? Math.abs(Math.sin(time * 12 + entity.seed)) * 2.2
          : 0;
    const by = y + seatDrop - bob;

    // 2. Back Hair Layer (rendered behind head/shoulders for depth)
    this._drawBackHair(ctx, entity, x, by);

    // 3. Legs & Footwear (seated bent legs vs walking/dancing legs)
    const legSwing = isMoving
      ? Math.sin(time * 14 + entity.seed) * 4.5
      : isDancing
        ? Math.sin(time * 6 * danceBoost + entity.seed) * 2
        : 0;
    const pantsColor = entity.isStaff ? '#0f172a' : entity.tier === 'poor' ? '#334155' : '#18142c';
    const shoeColor = entity.tier === 'rich' || entity.tier === 'celebrity' ? '#ffd700' : '#f8fafc';

    ctx.strokeStyle = pantsColor;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    if (isSeated) {
      // Bent forward seated legs
      ctx.beginPath();
      ctx.moveTo(x - 3, by - 9); ctx.lineTo(x - 5.5, by - 5); ctx.lineTo(x - 4.5, by + 1);
      ctx.moveTo(x + 3, by - 9); ctx.lineTo(x + 5.5, by - 5); ctx.lineTo(x + 4.5, by + 1);
      ctx.stroke();
      ctx.fillStyle = shoeColor;
      ctx.fillRect(x - 6.5, by, 4, 2.2);
      ctx.fillRect(x + 2.5, by, 4, 2.2);
    } else {
      const lx = x - 3 - legSwing * 0.45;
      const rx = x + 3 + legSwing * 0.45;
      ctx.beginPath();
      ctx.moveTo(x - 3, by - 10); ctx.lineTo(lx, y - 1);
      ctx.moveTo(x + 3, by - 10); ctx.lineTo(rx, y - 1);
      ctx.stroke();
      // Distinct shoes/sneakers
      ctx.fillStyle = shoeColor;
      ctx.beginPath(); ctx.ellipse(lx, y, 2.8, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(rx, y, 2.8, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 4. Layered Torso (rounded shoulders, inner shirt, open jacket/vest, belt, staff apron/bowtie)
    const jacketColor = entity.isStaff
      ? (entity.staffType === 'bouncer' ? '#111827' : '#1e1b33')
      : entity.outfit;
    ctx.fillStyle = jacketColor;
    ctx.beginPath();
    ctx.roundRect(x - 6.8, by - 23, 13.6, 14.5, [5, 5, 3, 3]);
    ctx.fill();

    // Inner V-neck shirt / vest trim
    ctx.fillStyle = entity.isStaff
      ? (entity.staffType === 'bouncer' ? '#334155' : '#f8fafc')
      : (entity.outfitAccent || 'rgba(255,255,255,0.22)');
    ctx.beginPath();
    ctx.moveTo(x - 2.6, by - 23);
    ctx.lineTo(x + 2.6, by - 23);
    ctx.lineTo(x + 1.4, by - 11);
    ctx.lineTo(x - 1.4, by - 11);
    ctx.closePath();
    ctx.fill();

    // Belt / waist neon trim
    ctx.fillStyle = entity.tier === 'rich' || entity.tier === 'celebrity' ? '#ffd700' : 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 6.5, by - 11, 13, 2);

    // Staff uniforms: apron & bow tie for Bartender/Waiter, badge for Bouncer
    if (entity.isStaff && (entity.staffType === 'bartender' || entity.staffType === 'waiter')) {
      ctx.fillStyle = entity.staffType === 'waiter' ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x - 5.2, by - 13.5, 10.4, 5.5);
      ctx.fillStyle = entity.uniformColor;
      ctx.beginPath();
      ctx.moveTo(x - 2.6, by - 22); ctx.lineTo(x, by - 20.5); ctx.lineTo(x + 2.6, by - 22);
      ctx.lineTo(x + 2.6, by - 19.5); ctx.lineTo(x, by - 20.5); ctx.lineTo(x - 2.6, by - 19.5);
      ctx.closePath();
      ctx.fill();
    } else if (entity.isStaff && entity.staffType === 'bouncer') {
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(x + 2.2, by - 20, 2.5, 2.5);
    }

    // Gold Chain accessory
    if (entity.accessory === 'acc_chain') {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, by - 20.5, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    }

    // 5. Separate Arms & Hands (+ Tray / Eating / Intervening animations)
    const waving = entity.isOwner && entity.waveTimer > 0;
    const eating = entity.state === 'EATING';
    const carrying = Boolean(entity.carrying);

    let lHandX = x - 10;
    let lHandY = by - 12;
    let rHandX = x + 10;
    let rHandY = by - 12;

    if (isIntervening) {
      // Firmly extend both arms outward to break up dispute
      lHandX = x - 14; lHandY = by - 20;
      rHandX = x + 14; rHandY = by - 20;
    } else if (carrying) {
      // Raised right arm holding silver serving tray
      lHandX = x - 9.5; lHandY = by - 13;
      rHandX = x + 11; rHandY = by - 25;
    } else if (isDancing) {
      const a = Math.sin(time * 8 * danceBoost + entity.seed) * 4;
      lHandX = x - 11; lHandY = by - 24 + a;
      rHandX = x + 11; rHandY = by - 24 - a;
    } else if (eating) {
      // Lift fork/bite toward mouth smoothly
      const lift = Math.abs(Math.sin(time * 4 + entity.seed)) * 7;
      lHandX = x - 8; lHandY = by - 13;
      rHandX = x + 5; rHandY = by - 18 - lift;
    } else if (waving) {
      lHandX = x - 9; lHandY = by - 12;
      rHandX = x + 11; rHandY = by - 26 + Math.sin(time * 16) * 3;
    } else if (isMoving) {
      const armSwing = Math.sin(time * 14 + entity.seed) * 3;
      lHandY = by - 12 + armSwing;
      rHandY = by - 12 - armSwing;
    }

    // Sleeves + Skin hands
    ctx.strokeStyle = jacketColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, by - 20); ctx.lineTo(lHandX, lHandY);
    ctx.moveTo(x + 6, by - 20); ctx.lineTo(rHandX, rHandY);
    ctx.stroke();

    ctx.fillStyle = entity.skin;
    ctx.beginPath(); ctx.arc(lHandX, lHandY, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rHandX, rHandY, 2.1, 0, Math.PI * 2); ctx.fill();

    // Eating fork / glass prop in hand
    if (eating) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(rHandX, rHandY); ctx.lineTo(rHandX - 3, rHandY - 4); ctx.stroke();
    }

    // Visual Silver Serving Tray in Hand (Bartender / Waiter carrying food or drink)
    if (carrying) {
      const tx = rHandX + 1;
      const ty = rHandY - 3;
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(tx, ty, 9, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (entity.carrying.type === 'food') {
        // Steaming food plate
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(tx, ty - 1.5, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = entity.carrying.color || '#ea580c';
        ctx.beginPath(); ctx.ellipse(tx, ty - 2.5, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
        // Rising steam wisps
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        const wisp = Math.sin(time * 8) * 1.5;
        ctx.beginPath();
        ctx.moveTo(tx - 2, ty - 5); ctx.quadraticCurveTo(tx - 2 + wisp, ty - 9, tx - 2, ty - 12);
        ctx.moveTo(tx + 2, ty - 5); ctx.quadraticCurveTo(tx + 2 - wisp, ty - 9, tx + 2, ty - 12);
        ctx.stroke();
      } else if (entity.carrying.type === 'champagne') {
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(tx - 2, ty - 11, 4, 9);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(tx + 3, ty - 7, 2, 5);
      } else {
        // Glowing cocktail glass
        ctx.fillStyle = entity.carrying.color || '#00f0ff';
        ctx.beginPath();
        ctx.moveTo(tx - 3.5, ty - 8); ctx.lineTo(tx + 3.5, ty - 8); ctx.lineTo(tx, ty - 3); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tx, ty - 3); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }

    // 6. Neck shading & Oval Head (greenish tint when SICK)
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x - 2.2, by - 25, 4.4, 3);
    ctx.fillStyle = isSick ? '#a3d977' : entity.skin;
    ctx.beginPath();
    ctx.ellipse(x, by - 30, 7.2, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 7. Expressive Face (Auto-blinking eyes, state eyebrows & mouth, or sunglasses)
    const hasShades =
      entity.accessory === 'acc_shades' ||
      entity.tier === 'rich' ||
      entity.tier === 'celebrity' ||
      (entity.isStaff && entity.staffType === 'bouncer');

    if (hasShades) {
      ctx.fillStyle = '#07070f';
      ctx.fillRect(x - 5.6, by - 32.5, 4.8, 3.2);
      ctx.fillRect(x + 0.8, by - 32.5, 4.8, 3.2);
      ctx.fillRect(x - 0.8, by - 31.6, 1.6, 1.2);
      // Diagonal white reflection streaks
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 4.8, by - 30); ctx.lineTo(x - 2.6, by - 32.2);
      ctx.moveTo(x + 1.6, by - 30); ctx.lineTo(x + 3.8, by - 32.2);
      ctx.stroke();
    } else {
      // Auto-blink every 3-5 seconds smoothly per entity seed
      const blinkCycle = (time + entity.seed * 0.37) % 4.1;
      const isBlinking = blinkCycle > 3.94;
      if (isBlinking) {
        ctx.strokeStyle = '#181024';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - 4.2, by - 30.8); ctx.lineTo(x - 1.6, by - 30.8);
        ctx.moveTo(x + 1.6, by - 30.8); ctx.lineTo(x + 4.2, by - 30.8);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#140e24';
        ctx.beginPath(); ctx.arc(x - 2.8, by - 30.8, 1.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 2.8, by - 30.8, 1.35, 0, Math.PI * 2); ctx.fill();
        // White specular highlights
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 3.3, by - 31.6, 0.9, 0.9);
        ctx.fillRect(x + 2.3, by - 31.6, 0.9, 0.9);
      }

      // Eyebrows by state
      ctx.strokeStyle = entity.hair || '#1b141a';
      ctx.lineWidth = 1.1;
      if (entity.state === 'TROUBLEMAKER' || entity.state === 'CAUSING_TROUBLE') {
        ctx.beginPath();
        ctx.moveTo(x - 4.5, by - 33.8); ctx.lineTo(x - 1.5, by - 32.6);
        ctx.moveTo(x + 4.5, by - 33.8); ctx.lineTo(x + 1.5, by - 32.6);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(x - 4.2, by - 33.2); ctx.lineTo(x - 1.6, by - 33.2);
        ctx.moveTo(x + 1.6, by - 33.2); ctx.lineTo(x + 4.2, by - 33.2);
        ctx.stroke();
      }
    }

    // Mouth by state
    if (entity.state === 'TROUBLEMAKER' || entity.state === 'CAUSING_TROUBLE') {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(x, by - 26.2, 2.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    } else if (entity.state === 'ANNOYED') {
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, by - 26.2, 1.5, 0, Math.PI * 2); ctx.stroke();
    } else if (entity.state === 'WAITING_BAR' || entity.state === 'SITTING_ORDERING') {
      ctx.strokeStyle = '#5c3a2e';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(x - 2, by - 26.2); ctx.lineTo(x + 2, by - 26.2); ctx.stroke();
    } else {
      // Wide happy smile
      ctx.strokeStyle = '#5c3a2e';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, by - 27.6, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }

    // 8. Front Voluminous Hair Layer + Specular Highlight
    this._drawFrontHair(ctx, entity, x, by);

    // Accessories (Headphones, Crown)
    if (entity.accessory === 'acc_headphones') {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x, by - 30, 8.6, Math.PI * 1.05, -0.05 * Math.PI); ctx.stroke();
      ctx.fillStyle = '#ff2eb8';
      ctx.fillRect(x - 9.5, by - 32, 3, 5);
      ctx.fillRect(x + 6.5, by - 32, 3, 5);
    }

    if (entity.tier === 'celebrity' || entity.accessory === 'acc_crown') {
      ctx.fillStyle = entity.accessory === 'acc_crown' ? '#00f0ff' : '#ffd700';
      ctx.beginPath();
      ctx.moveTo(x - 5, by - 38.5);
      ctx.lineTo(x - 3, by - 44.5);
      ctx.lineTo(x, by - 40);
      ctx.lineTo(x + 3, by - 44.5);
      ctx.lineTo(x + 5, by - 38.5);
      ctx.closePath();
      ctx.fill();
    }

    if (entity.tier === 'rich' && Math.sin(time * 5 + entity.seed) > 0.65) {
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(x + 8, by - 35, 2.5, 2.5);
    }

    // Owner "YOU" badge
    if (entity.isOwner) {
      const tagY = by - 49;
      ctx.fillStyle = 'rgba(9, 7, 20, 0.88)';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x - 15, tagY - 7, 30, 14, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.font = '800 8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('YOU', x, tagY + 0.5);
    }

    // Celebrity Follower Badge
    if (entity.tier === 'celebrity' && entity.followerLabel) {
      const tagY = by - 50;
      const text = `★ ${entity.followerLabel}`;
      ctx.font = '800 9px system-ui, sans-serif';
      const tw = ctx.measureText(text).width + 12;
      ctx.fillStyle = 'rgba(20, 10, 36, 0.92)';
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x - tw / 2, tagY - 8, tw, 15, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd700';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, tagY);
    }

    // Bouncer "STOP!" shield badge during intervention
    if (isIntervening) {
      const tagY = by - 51;
      ctx.fillStyle = 'rgba(20, 8, 28, 0.95)';
      ctx.strokeStyle = '#ff3355';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(x - 19, tagY - 8, 38, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('STOP!', x, tagY + 0.5);
    }

    // Interactive thought bubbles
    let icon = null;
    let bubbleBorder = '#ffffff';
    if (entity.state === 'WAITING_BAR') { icon = 'drink'; bubbleBorder = '#00f0ff'; }
    else if (entity.state === 'SITTING_ORDERING') {
      icon = entity.orderItem && entity.orderItem.type === 'food' ? 'food' : 'drink';
      bubbleBorder = icon === 'food' ? '#f59e0b' : '#00f0ff';
    }
    else if (entity.state === 'VIP_LOUNGING' && entity.vipReady) {
      icon = entity.tier === 'celebrity' ? 'camera' : 'star';
      bubbleBorder = '#ffd700';
    }
    else if (entity.state === 'CAUSING_TROUBLE') { icon = 'clash'; bubbleBorder = '#ff3355'; }
    else if (entity.state === 'TROUBLEMAKER') { icon = 'alert'; bubbleBorder = '#ff3355'; }
    else if (entity.state === 'ANNOYED') { icon = 'annoyed'; bubbleBorder = '#fb923c'; }
    else if (entity.state === 'SICK') { icon = 'sick'; bubbleBorder = '#84cc16'; }
    else if (entity.state === 'OVERSTAYING') { icon = 'overstay'; bubbleBorder = '#a855f7'; }

    if (icon) {
      const floatY = Math.sin(time * 5 + entity.seed) * 2;
      const bubY = by - (entity.tier === 'celebrity' ? 69 : 53) + floatY;
      ctx.fillStyle = 'rgba(18, 14, 36, 0.94)';
      ctx.strokeStyle = bubbleBorder;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, bubY, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = bubbleBorder;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 11px system-ui, sans-serif';
      if (icon === 'drink') {
        ctx.beginPath();
        ctx.moveTo(x - 4, bubY - 3); ctx.lineTo(x + 4, bubY - 3); ctx.lineTo(x, bubY + 2); ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - 0.8, bubY + 1, 1.6, 4);
      } else if (icon === 'food') {
        // Stylized burger / plate icon
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(x, bubY - 1, 5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#39ff14';
        ctx.fillRect(x - 5, bubY - 1, 10, 1.6);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x - 5, bubY + 0.6, 10, 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x - 4.5, bubY + 2.6, 9, 1.8);
      } else if (icon === 'camera') {
        ctx.fillRect(x - 5, bubY - 3, 10, 6.5);
        ctx.fillRect(x - 2, bubY - 5, 4, 2);
        ctx.fillStyle = '#120e24';
        ctx.beginPath(); ctx.arc(x, bubY + 0.3, 2, 0, Math.PI * 2); ctx.fill();
      } else if (icon === 'star') {
        ctx.fillText('★', x, bubY + 1);
      } else if (icon === 'clash') {
        ctx.fillText('⚡!', x, bubY + 1);
      } else if (icon === 'annoyed') {
        ctx.fillText('💢', x, bubY + 1);
      } else if (icon === 'sick') {
        ctx.fillText('🤢', x, bubY + 1);
      } else if (icon === 'overstay') {
        ctx.fillText('🌙', x, bubY + 1);
      } else if (icon === 'alert') {
        ctx.fillText('!', x, bubY + 1);
      }
    }

    // Contextual NPC Speech Bubble (fights, hype, dining, VIP, sick, overstayer)
    if (entity.speechText && entity.speechTimer > 0) {
      const sy = by - (icon ? 76 : (entity.tier === 'celebrity' ? 66 : 52));
      const border = entity.speechColor || '#00f0ff';
      ctx.save();
      ctx.font = '800 9.5px system-ui, sans-serif';
      const tw = Math.min(132, Math.ceil(ctx.measureText(entity.speechText).width) + 14);
      const bh = 18;
      ctx.fillStyle = 'rgba(12, 9, 26, 0.94)';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, sy - bh, tw, bh, 8);
      ctx.fill();
      ctx.stroke();
      // Little speech pointer triangle
      ctx.beginPath();
      ctx.moveTo(x - 4, sy);
      ctx.lineTo(x + 4, sy);
      ctx.lineTo(x, sy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4f1ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(entity.speechText, x, sy - bh / 2 + 0.5, tw - 8);
      ctx.restore();
    }
  },

  _drawBackHair(ctx, entity, x, y) {
    if (entity.isStaff && entity.staffType === 'bouncer') return;
    const style = entity.hairStyle || 'short';
    ctx.fillStyle = entity.hair;
    if (style === 'bob') {
      ctx.beginPath(); ctx.roundRect(x - 8.5, y - 33, 17, 11, 5); ctx.fill();
    } else if (style === 'ponytail') {
      ctx.beginPath(); ctx.ellipse(x + 7.2, y - 31, 3.6, 6.5, -0.25, 0, Math.PI * 2); ctx.fill();
    } else if (style === 'afro') {
      ctx.beginPath(); ctx.arc(x, y - 33, 10, 0, Math.PI * 2); ctx.fill();
    }
  },

  _drawFrontHair(ctx, entity, x, y) {
    if (entity.isStaff && entity.staffType === 'bouncer') {
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.arc(x, y - 32, 8, Math.PI, 0); ctx.fill();
      return;
    }
    const style = entity.hairStyle || 'short';
    ctx.fillStyle = entity.hair;

    if (style === 'afro') {
      ctx.beginPath(); ctx.arc(x, y - 33.5, 9.2, Math.PI * 0.9, Math.PI * 0.1, false); ctx.fill();
    } else if (style === 'spiky') {
      ctx.beginPath();
      ctx.arc(x, y - 32, 7.6, Math.PI, 0);
      ctx.lineTo(x + 6.5, y - 40);
      ctx.lineTo(x + 2, y - 36);
      ctx.lineTo(x, y - 42);
      ctx.lineTo(x - 3, y - 36);
      ctx.lineTo(x - 6.5, y - 40);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'mohawk') {
      ctx.beginPath(); ctx.roundRect(x - 2.4, y - 42, 4.8, 10.5, 2); ctx.fill();
    } else if (style === 'bob') {
      ctx.beginPath(); ctx.arc(x, y - 32.5, 8, Math.PI * 0.9, Math.PI * 0.1, false); ctx.fill();
    } else if (style === 'ponytail') {
      ctx.beginPath(); ctx.arc(x, y - 32.5, 7.6, Math.PI * 0.92, Math.PI * 0.08, false); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y - 32.5, 7.6, Math.PI * 0.92, Math.PI * 0.08, false); ctx.fill();
    }

    // Curved specular hair sheen highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x - 1, y - 32.5, 5.2, Math.PI * 1.18, Math.PI * 1.72);
    ctx.stroke();
  },

  renderSelfiePortrait(canvas, avatar, isCelebrity = false) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = 72;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Neon club Polaroid selfie backdrop
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, isCelebrity ? '#3b1559' : '#161133');
    grad.addColorStop(1, isCelebrity ? '#1a0c2e' : '#090714');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Bokeh club lights behind character
    this.drawGlow(ctx, 14, 16, 18, isCelebrity ? '#ffd700' : '#00f0ff', 0.45);
    this.drawGlow(ctx, 58, 22, 16, '#ff2eb8', 0.4);

    // Draw close-up character portrait
    const mock = {
      gx: 0,
      gy: 0,
      tier: isCelebrity ? 'celebrity' : 'regular',
      skin: avatar.skin || '#e8b99c',
      hair: avatar.hair || '#1b141a',
      hairStyle: avatar.hairStyle || 'short',
      outfit: avatar.outfit || '#ff2eb8',
      outfitAccent: isCelebrity ? '#ffd700' : '#00f0ff',
      accessory: avatar.accessory || 'acc_none',
      state: 'DANCING',
      isMoving: false,
      seed: 2,
    };
    ctx.save();
    ctx.translate(size / 2, size * 1.08);
    ctx.scale(1.65, 1.65);
    this.drawCharacter(ctx, mock, { time: 0.4, beatIntensity: 0.3, hypeDropActive: false });
    ctx.restore();

    // Subtle polaroid camera corner frame
    ctx.strokeStyle = isCelebrity ? 'rgba(255,215,0,0.7)' : 'rgba(0,240,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  },
};
