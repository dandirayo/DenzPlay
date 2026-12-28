// Club Mania v1.5.0 — Character Contact Shadows, Rim Lights, Returning Indicators & Compact Speech Bubbles

export function drawCharacterGroundEffects(ctx, x, y, entity, state) {
  const beat = state.beatIntensity || 0;
  const time = state.time || 0;

  // Ground contact shadow (soft ambient ellipse)
  ctx.save();
  ctx.fillStyle = 'rgba(4, 3, 12, 0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 10.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle tier / role ground rings
  if (entity.isOwner) {
    ctx.strokeStyle = '#28e9f5';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 12.5, 6.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (entity.tier === 'celebrity') {
    ctx.strokeStyle = '#ffc666';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 14, 7.0, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!state.reducedMotion) {
      for (let i = 0; i < 4; i++) {
        const a = time * 2.6 + (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? '#ffc666' : '#f34cb5';
        ctx.fillRect(x + Math.cos(a) * 13.5 - 1.3, y + 2 + Math.sin(a) * 6.6 - 1.3, 2.6, 2.6);
      }
    }
  } else if (entity.tier === 'rich') {
    ctx.strokeStyle = 'rgba(255, 198, 102, 0.72)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 11.5, 5.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (entity.state === 'TROUBLEMAKER' || entity.state === 'CAUSING_TROUBLE' || entity.state === 'ESCORTED') {
    ctx.strokeStyle = '#ff3355';
    ctx.lineWidth = 2.0;
    const r = 12 + (state.reducedMotion ? 0 : Math.sin(time * 8) * 1.5);
    ctx.beginPath();
    ctx.ellipse(x, y + 2, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (entity.isStaff) {
    ctx.strokeStyle = entity.uniformColor || '#28e9f5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 10.8, 5.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Selected guest highlight ring
  if (state.selectedPatronUid && entity.uid === state.selectedPatronUid) {
    ctx.strokeStyle = '#64e8aa';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 15.5, 7.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle BPM rim glow under dancers
  if (!state.reducedLighting && entity.state === 'DANCING' && beat > 0.15) {
    ctx.fillStyle = `rgba(40, 233, 245, ${(beat * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 13, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCharacterOverlayEffects(ctx, x, headTopY, entity, state) {
  ctx.save();
  const zoom = state.cameraZoom || 1;

  // Returning regular guest subtle star indicator
  if (entity.isReturningGuest || entity.regularId) {
    ctx.fillStyle = '#ffc666';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', x + 9, headTopY + 3);
  }

  // Owner badge
  if (entity.isOwner) {
    ctx.fillStyle = 'rgba(8, 11, 24, 0.85)';
    ctx.strokeStyle = '#28e9f5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 14, headTopY - 14, 28, 11, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#28e9f5';
    ctx.font = 'bold 7.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', x, headTopY - 6);
  } else if (entity.isStaff && entity.roleLabel) {
    ctx.fillStyle = 'rgba(8, 11, 24, 0.82)';
    ctx.strokeStyle = entity.uniformColor || '#28e9f5';
    ctx.lineWidth = 0.9;
    const label = entity.roleLabel.toUpperCase();
    const w = Math.max(26, label.length * 4.8 + 8);
    ctx.beginPath();
    ctx.roundRect(x - w / 2, headTopY - 13, w, 10, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 6.8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, headTopY - 5.5);
  }

  // Actionable priority bubble (order, bar wait, troublemaker, VIP)
  let priorityText = null;
  let priorityColor = '#28e9f5';
  if (entity.state === 'WAITING_BAR') {
    priorityText = '🍹';
    priorityColor = '#28e9f5';
  } else if (entity.state === 'SITTING_ORDERING') {
    priorityText = '🍽️';
    priorityColor = '#ffc666';
  } else if (entity.state === 'TROUBLEMAKER' || entity.state === 'CAUSING_TROUBLE') {
    priorityText = '!';
    priorityColor = '#ff3355';
  } else if (entity.tier === 'celebrity' && !entity.vipServed) {
    priorityText = 'VIP ★';
    priorityColor = '#ffc666';
  } else if (entity.state === 'OVERSTAYING') {
    priorityText = 'ZZZ';
    priorityColor = '#a855f7';
  }

  if (priorityText) {
    const bw = Math.max(20, priorityText.length * 6 + 10);
    const by = headTopY - 18;
    ctx.fillStyle = 'rgba(16, 19, 41, 0.92)';
    ctx.strokeStyle = priorityColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - bw / 2, by, bw, 14, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = priorityColor;
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(priorityText, x, by + 10);
  } else if (entity.speechText && (entity.speechTimer || 0) > 0 && zoom >= 0.58) {
    // Regular social speech bubble (fade smoothly, governed by SocialManager bubble cap)
    const allowed = !state.allowedSpeechUids || state.allowedSpeechUids.has(entity.uid);
    if (allowed) {
      const alpha = Math.min(1, entity.speechTimer / 0.6);
      ctx.globalAlpha = alpha;
      const text = entity.speechText.length > 26 ? `${entity.speechText.slice(0, 24)}…` : entity.speechText;
      ctx.font = '600 8.5px system-ui, sans-serif';
      const tw = Math.min(130, ctx.measureText(text).width + 12);
      const bx = x - tw / 2;
      const by = headTopY - 22;
      ctx.fillStyle = 'rgba(16, 19, 41, 0.9)';
      ctx.strokeStyle = entity.speechColor || '#28e9f5';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 15, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.fillText(text, x, by + 10.5);
    }
  }

  ctx.restore();
}
