// Club Mania v1.5.0 — Expressive Eyes, Eyebrows & Animated Mouth Rendering

export function drawFaceExpression(ctx, headX, headY, headR, options = {}) {
  const {
    expression = 'neutral',
    isBlinking = false,
    mouthOpen = 0,
    view = 'front',
    flipX = 1,
    hairColor = '#191420',
  } = options;

  if (view === 'back') return;

  const sideOffset = view === 'side' ? 2.4 * flipX : 0;
  const eyeSpacing = view === 'side' ? 2.3 : 3.1;
  const lx = headX + sideOffset - eyeSpacing;
  const rx = headX + sideOffset + eyeSpacing;
  const ey = headY - 0.6;
  const my = headY + 3.4;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Eyebrows
  ctx.strokeStyle = hairColor === '#191420' ? '#2c2238' : hairColor;
  ctx.lineWidth = 1.15;
  const drawBrow = (bx, tilt) => {
    ctx.beginPath();
    ctx.moveTo(bx - 1.6, ey - 2.6 + tilt);
    ctx.lineTo(bx + 1.6, ey - 2.6 - tilt);
    ctx.stroke();
  };

  if (expression === 'annoyed') {
    drawBrow(lx, -0.7);
    drawBrow(rx, 0.7);
  } else if (expression === 'surprised' || expression === 'excited') {
    drawBrow(lx, 0.25);
    drawBrow(rx, -0.25);
  } else if (expression === 'tired') {
    drawBrow(lx, 0.4);
    drawBrow(rx, -0.4);
  } else {
    drawBrow(lx, 0);
    drawBrow(rx, 0);
  }

  // Eyes
  const drawEye = (ex, isWink) => {
    if (isBlinking || isWink || expression === 'laughing') {
      ctx.strokeStyle = '#191420';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (expression === 'laughing') {
        ctx.arc(ex, ey + 0.4, 1.5, Math.PI * 1.15, Math.PI * 1.85);
      } else {
        ctx.moveTo(ex - 1.4, ey);
        ctx.lineTo(ex + 1.4, ey);
      }
      ctx.stroke();
      return;
    }

    if (expression === 'tired') {
      ctx.fillStyle = '#191420';
      ctx.beginPath();
      ctx.arc(ex, ey + 0.3, 1.25, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#191420';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(ex - 1.5, ey - 0.1);
      ctx.lineTo(ex + 1.5, ey - 0.1);
      ctx.stroke();
      return;
    }

    const r = expression === 'surprised' || expression === 'excited' ? 1.55 : 1.3;
    ctx.fillStyle = '#161124';
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular eye catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 0.45, ey - 0.45, 0.48, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(lx, false);
  drawEye(rx, expression === 'flirty');

  // Subtle cheek blush on happy/flirty/laughing
  if (expression === 'happy' || expression === 'flirty' || expression === 'laughing' || expression === 'excited') {
    ctx.fillStyle = 'rgba(243, 76, 181, 0.28)';
    ctx.beginPath();
    ctx.ellipse(lx - 1.2, ey + 2.3, 1.5, 0.8, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 1.2, ey + 2.3, 1.5, 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth (supports talking lip-sync)
  const mx = headX + sideOffset;
  ctx.strokeStyle = '#6c2d3a';
  ctx.fillStyle = '#5c1f2e';
  ctx.lineWidth = 1.2;

  if (mouthOpen > 0.25) {
    const mh = Math.min(2.6, 0.9 + mouthOpen * 1.9);
    ctx.beginPath();
    ctx.ellipse(mx, my, 1.9, mh, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'happy' || expression === 'excited' || expression === 'laughing' || expression === 'flirty') {
    ctx.beginPath();
    ctx.arc(mx, my - 0.7, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (expression === 'annoyed') {
    ctx.beginPath();
    ctx.arc(mx, my + 1.5, 1.8, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  } else if (expression === 'surprised') {
    ctx.beginPath();
    ctx.arc(mx, my, 1.15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(mx - 1.5, my);
    ctx.lineTo(mx + 1.5, my);
    ctx.stroke();
  }

  ctx.restore();
}
