// Club Mania v1.5.0 — 12 Accessories & Held Objects Renderer

export function drawAccessory(ctx, accessory, headX, headY, headR, options = {}) {
  if (!accessory || accessory === 'acc_none') return;
  const { view = 'front', flipX = 1 } = options;
  const sideOffset = view === 'side' ? 2.0 * flipX : 0;

  ctx.save();
  switch (accessory) {
    case 'acc_shades':
      if (view !== 'back') {
        ctx.fillStyle = '#0f1224';
        ctx.strokeStyle = '#ffc666';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(headX + sideOffset - 5.6, headY - 2.3, 4.8, 3.0, 1);
        ctx.roundRect(headX + sideOffset + 0.8, headY - 2.3, 4.8, 3.0, 1);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(headX + sideOffset - 0.8, headY - 1.0);
        ctx.lineTo(headX + sideOffset + 0.8, headY - 1.0);
        ctx.stroke();
      }
      break;

    case 'acc_neon_visor':
      if (view !== 'back') {
        ctx.fillStyle = 'rgba(40, 233, 245, 0.72)';
        ctx.strokeStyle = '#28e9f5';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(headX + sideOffset - 6.2, headY - 2.5, 12.4, 3.1, 1.5);
        ctx.fill();
        ctx.stroke();
      }
      break;

    case 'acc_headphones':
      ctx.strokeStyle = '#28e9f5';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(headX, headY - 1.2, headR + 1.2, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.fillStyle = '#18142c';
      ctx.strokeStyle = '#f34cb5';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.roundRect(headX - headR - 2.5, headY - 2.4, 3.2, 5.2, 1.3);
      ctx.roundRect(headX + headR - 0.7, headY - 2.4, 3.2, 5.2, 1.3);
      ctx.fill();
      ctx.stroke();
      break;

    case 'acc_crown':
      ctx.fillStyle = '#ffc666';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(headX - 5.2, headY - headR + 1.5);
      ctx.lineTo(headX - 4.2, headY - headR - 4.2);
      ctx.lineTo(headX - 1.6, headY - headR - 1.2);
      ctx.lineTo(headX, headY - headR - 5.2);
      ctx.lineTo(headX + 1.6, headY - headR - 1.2);
      ctx.lineTo(headX + 4.2, headY - headR - 4.2);
      ctx.lineTo(headX + 5.2, headY - headR + 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'acc_earrings':
      ctx.fillStyle = '#ffc666';
      ctx.beginPath();
      ctx.arc(headX - headR + 0.5, headY + 2.2, 1.3, 0, Math.PI * 2);
      ctx.arc(headX + headR - 0.5, headY + 2.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'acc_chain':
      ctx.strokeStyle = '#ffc666';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(headX, headY + headR + 1.5, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;

    case 'acc_scarf':
      ctx.fillStyle = '#f34cb5';
      ctx.beginPath();
      ctx.roundRect(headX - 5.5, headY + headR - 0.8, 11.0, 3.2, 1.5);
      ctx.fill();
      ctx.fillRect(headX + 1.5, headY + headR + 1.5, 2.4, 4.8);
      break;

    case 'acc_cap':
      ctx.fillStyle = '#211d38';
      ctx.strokeStyle = '#28e9f5';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(headX, headY - 2.6, headR + 0.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#28e9f5';
      ctx.beginPath();
      ctx.ellipse(headX + sideOffset * 1.1, headY - 2.6, headR + 2.0, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'acc_beret':
      ctx.fillStyle = '#f34cb5';
      ctx.beginPath();
      ctx.ellipse(headX - 1, headY - headR + 1.2, 8.2, 3.6, -0.18, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'acc_choker':
      ctx.strokeStyle = '#18142c';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(headX - 3.6, headY + headR + 0.4);
      ctx.lineTo(headX + 3.6, headY + headR + 0.4);
      ctx.stroke();
      ctx.fillStyle = '#28e9f5';
      ctx.beginPath();
      ctx.arc(headX, headY + headR + 0.4, 1.0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'acc_halo_ring':
      ctx.strokeStyle = '#ffc666';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(headX, headY - headR - 4.2, 6.2, 2.0, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;

    default:
      break;
  }
  ctx.restore();
}

export function drawHeldObject(ctx, heldItem, handX, handY) {
  if (!heldItem) return;
  ctx.save();
  switch (heldItem) {
    case 'glass':
    case 'cocktail':
    case 'drink': {
      // Glowing cocktail glass
      ctx.fillStyle = 'rgba(40, 233, 245, 0.85)';
      ctx.beginPath();
      ctx.moveTo(handX - 2.6, handY - 4.5);
      ctx.lineTo(handX + 2.6, handY - 4.5);
      ctx.lineTo(handX + 0.6, handY - 1.2);
      ctx.lineTo(handX - 0.6, handY - 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(handX, handY - 1.2);
      ctx.lineTo(handX, handY + 1.5);
      ctx.moveTo(handX - 1.6, handY + 1.5);
      ctx.lineTo(handX + 1.6, handY + 1.5);
      ctx.stroke();
      break;
    }
    case 'shaker': {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#28e9f5';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(handX - 2.2, handY - 5.5, 4.4, 6.5, 1.5);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tray':
    case 'food': {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#ffc666';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(handX + 1.5, handY - 1.2, 6.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glass & plate on tray
      ctx.fillStyle = '#28e9f5';
      ctx.fillRect(handX - 1.2, handY - 5.2, 2.4, 3.6);
      ctx.fillStyle = '#ffc666';
      ctx.beginPath();
      ctx.arc(handX + 3.4, handY - 2.6, 2.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'phone':
    case 'camera': {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#28e9f5';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(handX - 2.0, handY - 4.2, 4.0, 6.2, 0.9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(40, 233, 245, 0.55)';
      ctx.fillRect(handX - 1.3, handY - 3.4, 2.6, 4.2);
      break;
    }
    case 'mop':
    case 'broom': {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(handX, handY - 5.5);
      ctx.lineTo(handX + 3.5, handY + 13.5);
      ctx.stroke();
      ctx.fillStyle = '#28e9f5';
      ctx.beginPath();
      ctx.ellipse(handX + 3.8, handY + 14.2, 4.8, 2.0, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fork': {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(handX, handY + 1.5);
      ctx.lineTo(handX, handY - 4.2);
      ctx.stroke();
      break;
    }
    case 'cash': {
      ctx.fillStyle = '#64e8aa';
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 0.7;
      ctx.fillRect(handX - 2.8, handY - 2.2, 5.6, 3.2);
      ctx.strokeRect(handX - 2.8, handY - 2.2, 5.6, 3.2);
      break;
    }
    case 'vip_bottle': {
      ctx.fillStyle = '#ffc666';
      ctx.fillRect(handX - 1.5, handY - 6.5, 3.0, 6.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(handX - 0.8, handY - 8.5, 1.6, 2.2);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}
