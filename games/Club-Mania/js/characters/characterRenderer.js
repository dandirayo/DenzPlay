// Club Mania v1.5.0 — Layered 2.5D Isometric Character Renderer
// Renders: shadow -> back hair -> shoes -> legs -> hips -> torso/clothing -> back arm ->
// neck -> head -> face -> front hair -> accessories -> front arm & held item -> rim & effects.

import { generateCharacterAppearance } from './characterAppearance.js';
import { getViewProfile, updateCharacterAnimator } from './characterAnimator.js';
import { drawFaceExpression } from './characterExpressions.js';
import { drawAccessory, drawHeldObject } from './characterAccessories.js';
import { drawCharacterGroundEffects, drawCharacterOverlayEffects } from './characterEffects.js';

function resolveAppearance(entity) {
  if (entity.appearance) return entity.appearance;
  const seed = entity.regularId || entity.uid || entity.name || entity.seed || 1;
  const app = generateCharacterAppearance(seed, {
    skinTone: entity.skin,
    hairStyle: entity.hairStyle,
    hairColor: entity.hair,
    outfitTop: entity.isStaff ? (entity.uniformColor || '#211d38') : entity.outfit,
    outfitAccent: entity.outfitAccent,
    accessory: entity.accessory,
    name: entity.name,
  });
  entity.appearance = app;
  return app;
}

function drawBackHairLayer(ctx, style, color, hx, hy, hr) {
  ctx.fillStyle = color;
  switch (style) {
    case 'ponytail':
      ctx.beginPath();
      ctx.ellipse(hx + 5.6, hy + 2.0, 3.2, 6.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'twintails':
      ctx.beginPath();
      ctx.ellipse(hx - 6.8, hy + 2.2, 2.7, 5.8, -0.2, 0, Math.PI * 2);
      ctx.ellipse(hx + 6.8, hy + 2.2, 2.7, 5.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'wavy':
    case 'braids':
    case 'dreads':
      ctx.beginPath();
      ctx.roundRect(hx - hr - 1.2, hy - 2, (hr + 1.2) * 2, hr + 7.5, 4);
      ctx.fill();
      break;
    case 'bob':
      ctx.beginPath();
      ctx.roundRect(hx - hr - 0.8, hy - 2, (hr + 0.8) * 2, hr + 4.0, 4);
      ctx.fill();
      break;
    case 'afro':
      ctx.beginPath();
      ctx.arc(hx, hy - 2.0, hr + 3.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      break;
  }
}

function drawFrontHairLayer(ctx, style, color, hx, hy, hr, view) {
  ctx.fillStyle = color;
  if (view === 'back') {
    ctx.beginPath();
    ctx.arc(hx, hy - 0.6, hr + 0.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  switch (style) {
    case 'spiky':
      ctx.beginPath();
      ctx.arc(hx, hy - 1.4, hr + 0.4, Math.PI, 0);
      ctx.lineTo(hx + 6.5, hy - 9.5);
      ctx.lineTo(hx + 2.2, hy - 5.8);
      ctx.lineTo(hx, hy - 11.2);
      ctx.lineTo(hx - 2.6, hy - 5.8);
      ctx.lineTo(hx - 6.5, hy - 9.5);
      ctx.closePath();
      ctx.fill();
      break;
    case 'mohawk':
      ctx.beginPath();
      ctx.roundRect(hx - 2.3, hy - 11.6, 4.6, 9.6, 2);
      ctx.fill();
      break;
    case 'pompadour':
      ctx.beginPath();
      ctx.ellipse(hx + 0.8, hy - 6.4, hr + 1.4, 4.4, -0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bun':
      ctx.beginPath();
      ctx.arc(hx, hy - 1.5, hr + 0.3, Math.PI * 0.95, Math.PI * 0.05);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy - hr - 2.5, 3.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'curly':
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(hx + i * 2.3, hy - hr + 1.5 + Math.abs(i) * 0.6, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'side_sweep':
      ctx.beginPath();
      ctx.arc(hx, hy - 1.5, hr + 0.4, Math.PI * 0.95, Math.PI * 0.05);
      ctx.lineTo(hx + 5.5, hy + 1.0);
      ctx.quadraticCurveTo(hx, hy - 2.5, hx - hr, hy - 1.0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'undercut':
      ctx.beginPath();
      ctx.roundRect(hx - 5.8, hy - hr - 1.2, 11.6, 5.2, 2.4);
      ctx.fill();
      break;
    case 'afro':
      ctx.beginPath();
      ctx.arc(hx, hy - 2.6, hr + 2.8, Math.PI * 0.88, Math.PI * 0.12);
      ctx.fill();
      break;
    case 'slick_back':
    case 'short':
    case 'bob':
    case 'ponytail':
    case 'wavy':
    case 'dreads':
    case 'braids':
    case 'twintails':
    default:
      ctx.beginPath();
      ctx.arc(hx, hy - 1.5, hr + 0.4, Math.PI * 0.92, Math.PI * 0.08);
      ctx.fill();
      break;
  }

  // Subtle hair highlight sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(hx - 1.0, hy - 2.0, hr * 0.66, Math.PI * 1.18, Math.PI * 1.7);
  ctx.stroke();
}

export class LayeredCharacterRenderer {
  draw(ctx, entity, worldX, worldY, state = {}) {
    const app = resolveAppearance(entity);
    const dt = state.dt || 0.016;
    const anim = updateCharacterAnimator(entity, dt, state);
    const pose = anim.pose;
    const { view, flipX } = getViewProfile(anim.dir8);
    const sil = app.silhouette || { torsoW: 10.2, hipW: 9.4, shoulderW: 11.0, heightScale: 1, headScale: 1 };

    const x = worldX;
    const y = worldY;
    const seatDrop = pose.seated * 5.0;
    const rootY = y + seatDrop + pose.rootY;
    const hipX = x + pose.hipX;
    const hipY = rootY - 10.5 * sil.heightScale;
    const torsoH = 11.5 * sil.heightScale;
    const shoulderY = hipY - torsoH + pose.breath;
    const headR = 7.4 * sil.headScale;
    const headX = hipX + pose.torsoLean * 6.5;
    const headY = shoulderY - headR - 1.8 + pose.headNod;

    // 1. Ground contact shadow & status rings
    drawCharacterGroundEffects(ctx, x, y, entity, state);

    ctx.save();

    // 2. Back hair layer
    drawBackHairLayer(ctx, app.hairStyle, app.hairColor, headX, headY, headR);

    // 3. Left & Right Shoes + Legs
    const leftFootX = hipX - 3.0 + pose.leftLeg;
    const rightFootX = hipX + 3.0 + pose.rightLeg;
    const leftFootY = rootY - pose.leftFootY - pose.seated * 1.5;
    const rightFootY = rootY - pose.rightFootY - pose.seated * 1.5;

    const pantsColor = entity.isStaff ? '#0f172a' : (app.outfitBottom || '#18142c');
    ctx.strokeStyle = pantsColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';

    // Left leg
    ctx.beginPath();
    ctx.moveTo(hipX - 2.6, hipY);
    if (pose.seated > 0.5) {
      ctx.quadraticCurveTo(hipX - 3.5, hipY + 4.5, leftFootX + 2.2 * flipX, leftFootY);
    } else {
      ctx.lineTo(leftFootX, leftFootY - 1.5);
    }
    ctx.stroke();

    // Right leg
    ctx.beginPath();
    ctx.moveTo(hipX + 2.6, hipY);
    if (pose.seated > 0.5) {
      ctx.quadraticCurveTo(hipX + 3.5, hipY + 4.5, rightFootX + 2.2 * flipX, rightFootY);
    } else {
      ctx.lineTo(rightFootX, rightFootY - 1.5);
    }
    ctx.stroke();

    // Shoes (distinct sole + upper)
    const drawShoe = (fx, fy) => {
      ctx.fillStyle = app.footwearColor || '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(fx + 0.6 * flipX, fy, 3.0, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = app.footwearSole || '#28e9f5';
      ctx.fillRect(fx - 2.2 + 0.6 * flipX, fy + 0.6, 4.4, 0.9);
    };
    drawShoe(leftFootX, leftFootY);
    drawShoe(rightFootX, rightFootY);

    // 4. Back arm (drawn behind torso)
    const topColor = entity.isStaff ? (entity.uniformColor || '#211d38') : (app.outfitTop || '#f34cb5');
    const accentColor = entity.isStaff ? '#ffc666' : (app.outfitAccent || '#28e9f5');
    const skin = app.skinTone || '#e4b191';

    const drawArm = (shX, shY, handX, handY) => {
      ctx.strokeStyle = topColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo((shX + handX) * 0.5, (shY + handY) * 0.5);
      ctx.stroke();

      ctx.strokeStyle = skin;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo((shX + handX) * 0.5, (shY + handY) * 0.5);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Hand
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(handX, handY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    };

    const leftShoulderX = hipX - sil.shoulderW * 0.45 + pose.torsoLean * 3;
    const rightShoulderX = hipX + sil.shoulderW * 0.45 + pose.torsoLean * 3;
    const leftHandX = hipX + pose.leftArmX;
    const leftHandY = rootY + pose.leftArmY;
    const rightHandX = hipX + pose.rightArmX;
    const rightHandY = rootY + pose.rightArmY;

    drawArm(leftShoulderX, shoulderY + 2.2, leftHandX, leftHandY);

    // 5. Hips & Torso / Clothing
    ctx.fillStyle = pantsColor;
    ctx.beginPath();
    ctx.roundRect(hipX - sil.hipW / 2, hipY - 2.5, sil.hipW, 4.6, 2);
    ctx.fill();

    // Torso garment
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(hipX - sil.shoulderW / 2 + pose.torsoLean * 3, shoulderY);
    ctx.lineTo(hipX + sil.shoulderW / 2 + pose.torsoLean * 3, shoulderY);
    ctx.lineTo(hipX + sil.torsoW / 2, hipY);
    ctx.lineTo(hipX - sil.torsoW / 2, hipY);
    ctx.closePath();
    ctx.fill();

    // Dress skirt flare if outfit style is dress
    if (!entity.isStaff && app.outfitStyle === 'dress') {
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.moveTo(hipX - sil.hipW * 0.48, hipY - 1);
      ctx.lineTo(hipX + sil.hipW * 0.48, hipY - 1);
      ctx.lineTo(hipX + sil.hipW * 0.65, hipY + 4.8);
      ctx.lineTo(hipX - sil.hipW * 0.65, hipY + 4.8);
      ctx.closePath();
      ctx.fill();
    }

    // Clothing accent trim (collar / lapel / neon stripe)
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(hipX + pose.torsoLean * 3, shoulderY + 1.2);
    ctx.lineTo(hipX, hipY - 1.5);
    ctx.stroke();

    // Staff vest / bowtie detail
    if (entity.isStaff) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(hipX - 2.2, shoulderY + 0.8);
      ctx.lineTo(hipX + 2.2, shoulderY + 0.8);
      ctx.lineTo(hipX, shoulderY + 4.5);
      ctx.closePath();
      ctx.fill();
    }

    // 6. Neck
    ctx.fillStyle = skin;
    ctx.fillRect(headX - 1.8, shoulderY - 2.5, 3.6, 3.2);

    // 7. Head (slightly oversized stylized miniature proportion)
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(pose.headTilt);

    // Head base
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rim light on head contour
    if (!state.reducedLighting) {
      ctx.strokeStyle = 'rgba(40, 233, 245, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, headR, -Math.PI * 0.75, -Math.PI * 0.15);
      ctx.stroke();
    }

    // 8. Face (eyes, eyebrows, mouth)
    drawFaceExpression(ctx, 0, 0, headR, {
      expression: entity.expressionOverride || pose.expression || app.expression || 'neutral',
      isBlinking: anim.isBlinking,
      mouthOpen: pose.mouthOpen,
      view,
      flipX,
      hairColor: app.hairColor,
    });

    // 9. Front Hair
    drawFrontHairLayer(ctx, app.hairStyle, app.hairColor, 0, 0, headR, view);

    // 10. Accessories
    const acc = entity.isStaff && entity.role === 'dj' ? 'acc_headphones' : app.accessory;
    drawAccessory(ctx, acc, 0, 0, headR, { view, flipX });
    ctx.restore();

    // 11. Front arm & held object
    drawArm(rightShoulderX, shoulderY + 2.2, rightHandX, rightHandY);
    drawHeldObject(ctx, pose.heldItem, rightHandX, rightHandY);

    ctx.restore();

    // 12. Overlay indicators & speech bubbles
    drawCharacterOverlayEffects(ctx, headX, headY - headR, entity, state);
  }

  renderPortrait(canvas, entity) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = 72;
    const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#211d38');
    grad.addColorStop(1, '#080b18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size / 2, size * 1.15);
    ctx.scale(1.85, 1.85);
    const mock = { ...entity, isMoving: false, facingDir8: 'S' };
    this.draw(ctx, mock, 0, 0, { time: 0.5, dt: 0.016, beatIntensity: 0.25, cameraZoom: 1 });
    ctx.restore();
  }
}

export const characterRenderer = new LayeredCharacterRenderer();
