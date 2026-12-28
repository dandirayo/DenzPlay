---
name: club-mania-isometric-engine
description: Project-local engineering standards for Club Mania's 2:1 isometric HTML5 Canvas 2D engine, layered character rendering, depth sorting, and performance optimization on mobile/tablet/desktop.
---

# Club Mania Isometric Canvas Engineering Guide

1. **True 2:1 Isometric Projection**:
   - `TILE_W = 68`, `TILE_H = 34`, `worldX = (gx - gy) * (TILE_W / 2)`, `worldY = (gx + gy) * (TILE_H / 2)`.
   - Depth sort key uses `gx + gy` with deterministic tie-breakers (`layerOffset`, `uid`) so characters behind bars/DJ booths/sofas sort cleanly without flicker.
2. **Tier-Aware Active Bounds**:
   - Tier 1 (`Mini Lounge`): `6×6` (`0..5, 2..7`)
   - Tier 2 (`Urban Club`): `8×8` (`0..7, 1..8`)
   - Tier 3 (`Grand Nightclub`): `14×14` (`0..13, 0..13`)
   - Render architectural partitions/exterior boundaries outside active tier so small clubs feel cozy and finished, never surrounded by empty void.
3. **Layered Procedural Character Rig**:
   - Render in strict back-to-front order: ground contact shadow → back hair/cape → shoes → legs → hips → torso/clothing → back arm → neck/head → face (eyes, eyebrows, mouth) → front hair → accessories → front arm & held item → rim light / status effects.
   - All animations are delta-time driven, frame-rate independent, smoothly blended (`poseBlend`), and direction-aware (8-direction facing).
4. **Performance Budget**:
   - Cache static floor & furniture sprites; pool particles; clamp `dt <= 0.1`; avoid per-frame DOM churn and heavy `shadowBlur`; support `LOW | MEDIUM | HIGH | AUTO` graphics presets and `reducedMotion` / `reducedLighting`.
