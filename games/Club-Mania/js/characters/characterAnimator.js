// Club Mania v1.5.0 — Delta-Time Animation State Machine & 8-Direction Orientation

import { ANIM_STATES, createNeutralPose, evaluateTargetPose, blendPoses } from './characterPoses.js';

export const DIRECTIONS_8 = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];

export function resolveDirection8(dx, dy, fallback = 'S') {
  if (Math.hypot(dx, dy) < 0.0005) return fallback;
  // Convert isometric grid delta (dx, dy) into screen space (sx = dx - dy, sy = dx + dy)
  const sx = dx - dy;
  const sy = (dx + dy) * 0.5;
  const angle = Math.atan2(sy, sx); // radians: 0 = E, PI/2 = S, PI = W, -PI/2 = N
  const octant = Math.round(angle / (Math.PI / 4));
  const map = {
    0: 'E',
    1: 'SE',
    2: 'S',
    3: 'SW',
    4: 'W',
    '-4': 'W',
    '-3': 'NW',
    '-2': 'N',
    '-1': 'NE',
  };
  return map[octant] || fallback;
}

export function getViewProfile(dir8 = 'S') {
  // Returns { view: 'front' | 'side' | 'back', flipX: 1 | -1 }
  switch (dir8) {
    case 'N':
      return { view: 'back', flipX: 1 };
    case 'NE':
      return { view: 'back', flipX: 1 };
    case 'NW':
      return { view: 'back', flipX: -1 };
    case 'E':
    case 'SE':
      return { view: 'side', flipX: 1 };
    case 'W':
    case 'SW':
      return { view: 'side', flipX: -1 };
    case 'S':
    default:
      return { view: 'front', flipX: 1 };
  }
}

export function mapEntityToAnimState(entity) {
  if (entity.animOverride && ANIM_STATES[entity.animOverride]) {
    return entity.animOverride;
  }

  // Staff states
  if (entity.isStaff) {
    if (entity.role === 'dj') return ANIM_STATES.DJ_PERFORMING;
    if (entity.staffState === 'INTERVENING' || entity.staffState === 'ESCORTING') {
      return entity.role === 'bouncer' ? ANIM_STATES.SECURITY_ESCORT : ANIM_STATES.SERVING;
    }
    if (entity.staffState === 'CLEANING') return ANIM_STATES.CLEANING;
    if (entity.staffState === 'SERVING' || entity.staffState === 'PREPARING' || entity.carrying) {
      return entity.isMoving ? ANIM_STATES.WALKING : ANIM_STATES.SERVING;
    }
    if (entity.role === 'promoter' && !entity.isMoving) return ANIM_STATES.WAVING;
    if (entity.isMoving) return ANIM_STATES.WALKING;
    return ANIM_STATES.IDLE;
  }

  // Owner states
  if (entity.isOwner) {
    if (entity.isMoving) return ANIM_STATES.WALKING;
    if (entity.state === 'DJING') return ANIM_STATES.DANCING;
    return ANIM_STATES.IDLE;
  }

  // Patron states
  if (entity.isMoving) {
    if (entity.state === 'ENTERING') return ANIM_STATES.ENTERING;
    if (entity.state === 'LEAVING') return ANIM_STATES.LEAVING;
    if (entity.state === 'ESCORTED') return ANIM_STATES.ANGRY;
    return entity.moveSpeed && entity.moveSpeed > 2.8 ? ANIM_STATES.RUNNING : ANIM_STATES.WALKING;
  }

  switch (entity.state) {
    case 'DANCING':
    case 'DJING':
    case 'OVERSTAYING':
      return ANIM_STATES.DANCING;
    case 'TALKING':
      return entity.isSpeaking ? ANIM_STATES.TALKING : ANIM_STATES.LISTENING;
    case 'LAUGHING':
      return ANIM_STATES.LAUGHING;
    case 'GREETING':
      return ANIM_STATES.GREETING;
    case 'DRINKING':
      return ANIM_STATES.DRINKING;
    case 'EATING':
      return ANIM_STATES.EATING;
    case 'RESTING':
    case 'VIP_LOUNGING':
      return ANIM_STATES.SITTING;
    case 'SITTING_ORDERING':
      return ANIM_STATES.ORDERING;
    case 'WAITING_BAR':
      return ANIM_STATES.WAITING;
    case 'TAKING_PHOTO':
      return ANIM_STATES.TAKING_PHOTO;
    case 'CHEERING':
      return ANIM_STATES.CHEERING;
    case 'CLAPPING':
      return ANIM_STATES.CLAPPING;
    case 'FLIRTING':
      return ANIM_STATES.FLIRTING;
    case 'LOOKING_AROUND':
      return ANIM_STATES.LOOKING_AROUND;
    case 'TROUBLEMAKER':
    case 'CAUSING_TROUBLE':
      return ANIM_STATES.ANGRY;
    case 'SICK':
      return ANIM_STATES.TIRED;
    default:
      if ((entity.energy ?? 100) < 22) return ANIM_STATES.TIRED;
      if ((entity.happiness ?? 80) < 28) return ANIM_STATES.DISAPPOINTED;
      return ANIM_STATES.IDLE;
  }
}

export function ensureAnimator(entity) {
  if (!entity._anim) {
    entity._anim = {
      state: ANIM_STATES.IDLE,
      pose: createNeutralPose(),
      phase: (entity.seed || Math.random() * 10) * 1.37,
      blinkTimer: 1.5 + Math.random() * 3.5,
      isBlinking: false,
      idleVariant: 0,
      idleVariantTimer: 3 + Math.random() * 4,
      dir8: entity.facing || 'S',
      lastGx: entity.gx || 0,
      lastGy: entity.gy || 0,
      lastUpdateTime: 0,
    };
  }
  return entity._anim;
}

export function updateCharacterAnimator(entity, dt, simState = {}) {
  const anim = ensureAnimator(entity);
  const clampedDt = Math.max(0, Math.min(0.1, dt || 0.016));

  // Track facing direction smoothly from actual movement delta
  const dx = (entity.gx || 0) - anim.lastGx;
  const dy = (entity.gy || 0) - anim.lastGy;
  if (Math.hypot(dx, dy) > 0.002) {
    anim.dir8 = resolveDirection8(dx, dy, anim.dir8);
  } else if (entity.facingDir8) {
    anim.dir8 = entity.facingDir8;
  } else if (entity.facing === 'up') {
    anim.dir8 = 'N';
  } else if (entity.facing === 'down') {
    anim.dir8 = 'S';
  } else if (entity.facing === 'left') {
    anim.dir8 = 'W';
  } else if (entity.facing === 'right') {
    anim.dir8 = 'E';
  }
  anim.lastGx = entity.gx || 0;
  anim.lastGy = entity.gy || 0;

  // Random blinking
  anim.blinkTimer -= clampedDt;
  if (anim.blinkTimer <= 0) {
    if (anim.isBlinking) {
      anim.isBlinking = false;
      anim.blinkTimer = 2.2 + Math.random() * 4.2;
    } else {
      anim.isBlinking = true;
      anim.blinkTimer = 0.13;
    }
  }

  // Idle micro-behavior rotation
  anim.idleVariantTimer -= clampedDt;
  if (anim.idleVariantTimer <= 0) {
    anim.idleVariant = Math.floor(Math.random() * 4);
    anim.idleVariantTimer = 3.5 + Math.random() * 4.5;
  }

  const nextState = mapEntityToAnimState(entity);
  anim.state = nextState;

  const bpm = simState.bpm || 124;
  const time = simState.time || 0;
  const beatPhase = (time * (bpm / 60)) % 1;
  const reducedMotion = Boolean(simState.reducedMotion);

  const targetPose = evaluateTargetPose(nextState, {
    time: reducedMotion ? time * 0.35 : time,
    phase: anim.phase,
    beatPhase: reducedMotion ? 0 : beatPhase,
    beatIntensity: reducedMotion ? 0 : (simState.beatIntensity || 0),
    danceMove: entity.danceMove || 'basic_groove',
    idleVariant: anim.idleVariant,
    carrying: entity.carrying,
    heldItem: entity.heldItem,
  });

  // Smooth exponential blend independent of frame rate (no snapping)
  const blendAlpha = 1 - Math.exp(-12 * clampedDt);
  anim.pose = blendPoses(anim.pose, targetPose, blendAlpha);
  anim.lastUpdateTime = time;
  return anim;
}
