// Club Mania v1.5.0 — 31 Procedural Animation States & 12+ BPM-Synced Dance Routines

export const ANIM_STATES = Object.freeze({
  IDLE: 'IDLE',
  WALKING: 'WALKING',
  RUNNING: 'RUNNING',
  ENTERING: 'ENTERING',
  LOOKING_AROUND: 'LOOKING_AROUND',
  WAITING: 'WAITING',
  TALKING: 'TALKING',
  LISTENING: 'LISTENING',
  LAUGHING: 'LAUGHING',
  GREETING: 'GREETING',
  WAVING: 'WAVING',
  DANCING: 'DANCING',
  DRINKING: 'DRINKING',
  EATING: 'EATING',
  SITTING: 'SITTING',
  STANDING_UP: 'STANDING_UP',
  ORDERING: 'ORDERING',
  PAYING: 'PAYING',
  TAKING_PHOTO: 'TAKING_PHOTO',
  CHEERING: 'CHEERING',
  CLAPPING: 'CLAPPING',
  CHECKING_PHONE: 'CHECKING_PHONE',
  FLIRTING: 'FLIRTING',
  DISAPPOINTED: 'DISAPPOINTED',
  ANGRY: 'ANGRY',
  TIRED: 'TIRED',
  LEAVING: 'LEAVING',
  CLEANING: 'CLEANING',
  SERVING: 'SERVING',
  DJ_PERFORMING: 'DJ_PERFORMING',
  SECURITY_ESCORT: 'SECURITY_ESCORT',
});

export const ANIM_STATE_LIST = Object.values(ANIM_STATES);

export const DANCE_ROUTINES = {
  basic_groove: { id: 'basic_groove', name: 'Basic Groove', energy: 0.65 },
  side_step: { id: 'side_step', name: 'Side Step', energy: 0.7 },
  disco_point: { id: 'disco_point', name: 'Disco Point', energy: 0.8 },
  shuffle: { id: 'shuffle', name: 'Shuffle', energy: 0.85 },
  hip_swing: { id: 'hip_swing', name: 'Hip Swing', energy: 0.72 },
  body_wave: { id: 'body_wave', name: 'Body Wave', energy: 0.78 },
  hands_up: { id: 'hands_up', name: 'Hands Up', energy: 0.92 },
  spin_move: { id: 'spin_move', name: 'Spin Move', energy: 0.9 },
  robot: { id: 'robot', name: 'Robot Dance', energy: 0.76 },
  two_step: { id: 'two_step', name: 'Two-Step', energy: 0.68 },
  party_jump: { id: 'party_jump', name: 'Party Jump', energy: 0.98 },
  freestyle: { id: 'freestyle', name: 'Freestyle', energy: 0.88 },
  // Legacy aliases from v1.3
  moon_slide: { id: 'moon_slide', name: 'Moon Slide', energy: 0.84 },
  breakdance: { id: 'breakdance', name: 'Breakdance', energy: 0.95 },
  cyber_wave: { id: 'cyber_wave', name: 'Cyber Wave', energy: 0.85 },
  gravity_spin: { id: 'gravity_spin', name: 'Gravity Spin', energy: 0.94 },
};

export function createNeutralPose() {
  return {
    rootY: 0,
    hipX: 0,
    torsoLean: 0,
    torsoTwist: 0,
    headTilt: 0,
    headNod: 0,
    leftLeg: 0,
    rightLeg: 0,
    leftFootY: 0,
    rightFootY: 0,
    leftArmX: -6.5,
    leftArmY: -13.5,
    rightArmX: 6.5,
    rightArmY: -13.5,
    seated: 0,
    breath: 0,
    mouthOpen: 0,
    expression: 'neutral',
    heldItem: null,
  };
}

function computeDancePose(routineId, beatPhase, time, phaseOffset, beatIntensity) {
  const p = createNeutralPose();
  const b = beatPhase * Math.PI * 2 + phaseOffset;
  const half = b * 0.5;
  const doubleB = b * 2;
  p.expression = 'happy';

  switch (routineId) {
    case 'side_step': {
      p.hipX = Math.sin(half) * 3.2;
      p.rootY = -Math.abs(Math.sin(b)) * 2.2 - beatIntensity * 1.2;
      p.leftLeg = Math.sin(half) * 3.8;
      p.rightLeg = -Math.sin(half) * 2.2;
      p.leftFootY = Math.max(0, Math.sin(b)) * 1.8;
      p.rightFootY = Math.max(0, -Math.sin(b)) * 1.8;
      p.leftArmX = -7.5 + Math.cos(half) * 2.2;
      p.leftArmY = -16 - Math.sin(b) * 2.5;
      p.rightArmX = 7.5 + Math.cos(half) * 2.2;
      p.rightArmY = -16 + Math.sin(b) * 2.5;
      p.headTilt = Math.sin(half) * 0.14;
      break;
    }
    case 'disco_point': {
      const point = Math.sin(b);
      p.hipX = Math.sin(b) * 2.5;
      p.torsoLean = Math.sin(b) * 0.12;
      p.rootY = -Math.abs(Math.cos(b)) * 2.4;
      p.leftLeg = -Math.sin(b) * 2.2;
      p.rightLeg = Math.sin(b) * 2.2;
      p.leftArmX = -6.5;
      p.leftArmY = -12.5;
      p.rightArmX = 8.5 + point * 3.2;
      p.rightArmY = -26 - point * 5.5;
      p.headTilt = point * 0.12;
      p.expression = 'excited';
      break;
    }
    case 'shuffle':
    case 'moon_slide': {
      p.hipX = Math.sin(b) * 2.0;
      p.rootY = -Math.abs(Math.sin(doubleB)) * 1.8;
      p.leftLeg = Math.sin(doubleB) * 5.2;
      p.rightLeg = -Math.sin(doubleB) * 5.2;
      p.leftFootY = Math.max(0, Math.cos(doubleB)) * 2.6;
      p.rightFootY = Math.max(0, -Math.cos(doubleB)) * 2.6;
      p.torsoLean = 0.08;
      p.leftArmX = -8.5 + Math.sin(doubleB) * 2.0;
      p.leftArmY = -15.5;
      p.rightArmX = 8.5 - Math.sin(doubleB) * 2.0;
      p.rightArmY = -15.5;
      p.headNod = Math.sin(b) * 1.4;
      break;
    }
    case 'hip_swing': {
      p.hipX = Math.sin(b) * 4.0;
      p.torsoTwist = -Math.sin(b) * 0.22;
      p.rootY = -Math.abs(Math.cos(b)) * 1.6;
      p.leftLeg = Math.sin(b) * 1.8;
      p.rightLeg = -Math.sin(b) * 1.8;
      p.leftArmX = -8 - Math.sin(b) * 1.8;
      p.leftArmY = -17 + Math.cos(b) * 2.5;
      p.rightArmX = 8 - Math.sin(b) * 1.8;
      p.rightArmY = -17 - Math.cos(b) * 2.5;
      p.headTilt = -Math.sin(b) * 0.16;
      p.expression = 'flirty';
      break;
    }
    case 'body_wave':
    case 'cyber_wave': {
      p.hipX = Math.sin(b) * 2.8;
      p.torsoLean = Math.sin(b - 0.7) * 0.18;
      p.headNod = Math.sin(b - 1.4) * 2.0;
      p.leftArmX = -9.5;
      p.leftArmY = -18 + Math.sin(b) * 5.2;
      p.rightArmX = 9.5;
      p.rightArmY = -18 + Math.sin(b - 1.1) * 5.2;
      p.leftLeg = Math.sin(half) * 1.6;
      p.rightLeg = -Math.sin(half) * 1.6;
      break;
    }
    case 'hands_up': {
      p.rootY = -Math.abs(Math.sin(b)) * 3.8 - beatIntensity * 2.0;
      p.hipX = Math.sin(half) * 1.8;
      p.leftArmX = -7.8 + Math.sin(b) * 1.8;
      p.leftArmY = -28 - Math.abs(Math.sin(b)) * 4.0;
      p.rightArmX = 7.8 - Math.sin(b) * 1.8;
      p.rightArmY = -28 - Math.abs(Math.sin(b)) * 4.0;
      p.leftLeg = Math.sin(b) * 1.8;
      p.rightLeg = -Math.sin(b) * 1.8;
      p.headNod = Math.sin(b) * 1.6;
      p.expression = 'excited';
      break;
    }
    case 'spin_move':
    case 'gravity_spin': {
      const spin = Math.sin(time * 4.2 + phaseOffset);
      p.torsoTwist = spin * 0.55;
      p.rootY = -Math.abs(Math.sin(b)) * 3.0;
      p.leftArmX = -9.5 * Math.cos(time * 4.2 + phaseOffset);
      p.leftArmY = -20;
      p.rightArmX = 9.5 * Math.cos(time * 4.2 + phaseOffset);
      p.rightArmY = -20;
      p.leftLeg = spin * 3.2;
      p.rightLeg = -spin * 3.2;
      p.expression = 'excited';
      break;
    }
    case 'robot': {
      const snap = Math.round(Math.sin(b) * 2) / 2;
      const snap2 = Math.round(Math.cos(b) * 2) / 2;
      p.torsoLean = snap * 0.14;
      p.headTilt = snap2 * 0.22;
      p.leftArmX = -8.5;
      p.leftArmY = -18 + snap * 5.5;
      p.rightArmX = 8.5;
      p.rightArmY = -18 - snap * 5.5;
      p.leftLeg = snap * 2.0;
      p.rightLeg = -snap * 2.0;
      p.expression = 'surprised';
      break;
    }
    case 'two_step': {
      p.hipX = Math.sin(half) * 2.4;
      p.rootY = -Math.abs(Math.sin(b)) * 1.9;
      p.leftLeg = Math.sin(b) * 3.0;
      p.rightLeg = -Math.sin(b) * 3.0;
      p.leftArmX = -7.0 + Math.sin(b) * 1.6;
      p.leftArmY = -15 + Math.cos(b) * 2.0;
      p.rightArmX = 7.0 + Math.sin(b) * 1.6;
      p.rightArmY = -15 - Math.cos(b) * 2.0;
      p.headNod = Math.sin(b) * 1.2;
      break;
    }
    case 'party_jump':
    case 'breakdance': {
      const jump = Math.max(0, Math.sin(b));
      p.rootY = -(jump * jump) * 6.5 - beatIntensity * 2.2;
      p.leftFootY = jump * 3.5;
      p.rightFootY = jump * 3.5;
      p.leftArmX = -9.0;
      p.leftArmY = -26 - jump * 4.5;
      p.rightArmX = 9.0;
      p.rightArmY = -26 - jump * 4.5;
      p.leftLeg = Math.sin(b) * 2.8;
      p.rightLeg = -Math.sin(b) * 2.8;
      p.expression = 'laughing';
      break;
    }
    case 'freestyle': {
      const seg = Math.floor((time * 0.5 + phaseOffset) % 4);
      if (seg === 0) return computeDancePose('disco_point', beatPhase, time, phaseOffset, beatIntensity);
      if (seg === 1) return computeDancePose('body_wave', beatPhase, time, phaseOffset, beatIntensity);
      if (seg === 2) return computeDancePose('hands_up', beatPhase, time, phaseOffset, beatIntensity);
      return computeDancePose('shuffle', beatPhase, time, phaseOffset, beatIntensity);
    }
    case 'basic_groove':
    default: {
      p.rootY = -Math.abs(Math.sin(b)) * 2.4 - beatIntensity * 1.4;
      p.hipX = Math.sin(half) * 1.8;
      p.torsoTwist = Math.sin(half) * 0.12;
      p.leftLeg = Math.sin(b) * 2.2;
      p.rightLeg = -Math.sin(b) * 2.2;
      p.leftArmX = -7.5;
      p.leftArmY = -16.5 + Math.sin(b) * 3.2;
      p.rightArmX = 7.5;
      p.rightArmY = -16.5 - Math.sin(b) * 3.2;
      p.headNod = Math.sin(b) * 1.3;
      break;
    }
  }
  return p;
}

export function evaluateTargetPose(animState, ctxInfo) {
  const {
    time = 0,
    phase = 0,
    beatPhase = 0,
    beatIntensity = 0,
    danceMove = 'basic_groove',
    idleVariant = 0,
    carrying = null,
    heldItem = null,
  } = ctxInfo;

  const p = createNeutralPose();
  const t = time + phase;
  p.breath = Math.sin(t * 2.2) * 0.7;
  p.heldItem = heldItem || carrying || null;

  switch (animState) {
    case ANIM_STATES.WALKING:
    case ANIM_STATES.ENTERING:
    case ANIM_STATES.LEAVING: {
      const stride = t * 9.5;
      const swing = Math.sin(stride);
      const lift = Math.max(0, Math.cos(stride));
      const liftR = Math.max(0, -Math.cos(stride));
      p.rootY = -Math.abs(Math.sin(stride)) * 1.7;
      p.torsoTwist = swing * 0.14;
      p.torsoLean = 0.05;
      p.leftLeg = swing * 4.4;
      p.rightLeg = -swing * 4.4;
      p.leftFootY = lift * 2.2;
      p.rightFootY = liftR * 2.2;
      p.leftArmX = -6.8 - swing * 1.4;
      p.leftArmY = -13.5 - swing * 2.6;
      p.rightArmX = 6.8 + swing * 1.4;
      p.rightArmY = -13.5 + swing * 2.6;
      break;
    }
    case ANIM_STATES.RUNNING: {
      const stride = t * 14.5;
      const swing = Math.sin(stride);
      p.rootY = -Math.abs(Math.sin(stride)) * 3.2;
      p.torsoLean = 0.16;
      p.torsoTwist = swing * 0.2;
      p.leftLeg = swing * 6.0;
      p.rightLeg = -swing * 6.0;
      p.leftFootY = Math.max(0, Math.cos(stride)) * 3.5;
      p.rightFootY = Math.max(0, -Math.cos(stride)) * 3.5;
      p.leftArmX = -7.5 - swing * 2.0;
      p.leftArmY = -16 - swing * 4.0;
      p.rightArmX = 7.5 + swing * 2.0;
      p.rightArmY = -16 + swing * 4.0;
      p.expression = 'excited';
      break;
    }
    case ANIM_STATES.DANCING:
      return computeDancePose(danceMove, beatPhase, time, phase, beatIntensity);

    case ANIM_STATES.TALKING: {
      p.hipX = Math.sin(t * 1.8) * 0.8;
      p.headNod = Math.sin(t * 5.2) * 1.1;
      p.headTilt = Math.sin(t * 2.1) * 0.09;
      p.leftArmX = -7.8;
      p.leftArmY = -16.5 + Math.sin(t * 6.0) * 2.6;
      p.rightArmX = 8.2;
      p.rightArmY = -17.5 + Math.cos(t * 5.4) * 3.0;
      p.mouthOpen = 0.35 + Math.abs(Math.sin(t * 9.5)) * 0.65;
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.LISTENING: {
      p.hipX = Math.sin(t * 1.2) * 0.6;
      p.headNod = Math.max(0, Math.sin(t * 3.2)) * 1.8;
      p.headTilt = 0.08;
      p.leftArmX = -6.2;
      p.leftArmY = -13.5;
      p.rightArmX = 6.2;
      p.rightArmY = -14.2;
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.LAUGHING: {
      p.rootY = -Math.abs(Math.sin(t * 10)) * 1.6;
      p.torsoLean = -0.1;
      p.headNod = -1.2 + Math.sin(t * 11) * 1.3;
      p.leftArmX = -7.5;
      p.leftArmY = -17.5;
      p.rightArmX = 7.5;
      p.rightArmY = -17.5;
      p.mouthOpen = 0.85;
      p.expression = 'laughing';
      break;
    }
    case ANIM_STATES.GREETING:
    case ANIM_STATES.WAVING: {
      p.headTilt = 0.1;
      p.rightArmX = 9.2 + Math.sin(t * 10) * 2.2;
      p.rightArmY = -27.5;
      p.leftArmX = -6.5;
      p.leftArmY = -13.5;
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.DRINKING: {
      const sip = Math.max(0, Math.sin(t * 2.1));
      p.headNod = -sip * 1.6;
      p.rightArmX = 4.2 + (1 - sip) * 3.5;
      p.rightArmY = -16.5 - sip * 8.5;
      p.heldItem = heldItem || 'cocktail';
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.EATING: {
      p.seated = 1;
      const bite = Math.max(0, Math.sin(t * 3.0));
      p.headNod = bite * 1.4;
      p.rightArmX = 3.5 + (1 - bite) * 3.5;
      p.rightArmY = -14.5 - bite * 8.0;
      p.leftArmX = -5.5;
      p.leftArmY = -13.0;
      p.heldItem = heldItem || 'fork';
      p.mouthOpen = bite * 0.55;
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.SITTING: {
      p.seated = 1;
      p.headTilt = Math.sin(t * 1.1) * 0.08;
      p.leftArmX = -6.5;
      p.leftArmY = -12.8;
      p.rightArmX = 6.5;
      p.rightArmY = -12.8;
      break;
    }
    case ANIM_STATES.STANDING_UP: {
      p.seated = 0.4;
      p.torsoLean = 0.14;
      p.rootY = -1.2;
      break;
    }
    case ANIM_STATES.ORDERING: {
      p.rightArmX = 8.5;
      p.rightArmY = -23.5 + Math.sin(t * 4) * 1.5;
      p.mouthOpen = 0.4;
      p.expression = 'neutral';
      break;
    }
    case ANIM_STATES.PAYING: {
      p.rightArmX = 8.8;
      p.rightArmY = -18.0;
      p.heldItem = 'cash';
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.TAKING_PHOTO: {
      p.leftArmX = -3.8;
      p.leftArmY = -22.5;
      p.rightArmX = 3.8;
      p.rightArmY = -22.5;
      p.headTilt = 0.1;
      p.heldItem = 'phone';
      p.expression = 'excited';
      break;
    }
    case ANIM_STATES.CHEERING: {
      p.rootY = -Math.abs(Math.sin(t * 7)) * 3.0;
      p.leftArmX = -8.5;
      p.leftArmY = -28.5 - Math.sin(t * 7) * 2.5;
      p.rightArmX = 8.5;
      p.rightArmY = -28.5 - Math.cos(t * 7) * 2.5;
      p.mouthOpen = 0.7;
      p.expression = 'excited';
      break;
    }
    case ANIM_STATES.CLAPPING: {
      const clap = Math.abs(Math.sin(t * 9.5));
      p.leftArmX = -2.0 - clap * 4.0;
      p.leftArmY = -18.5;
      p.rightArmX = 2.0 + clap * 4.0;
      p.rightArmY = -18.5;
      p.headNod = clap * 1.2;
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.CHECKING_PHONE: {
      p.headNod = 2.2;
      p.rightArmX = 3.2;
      p.rightArmY = -17.5;
      p.heldItem = 'phone';
      p.expression = 'neutral';
      break;
    }
    case ANIM_STATES.FLIRTING: {
      p.hipX = Math.sin(t * 2.2) * 1.8;
      p.headTilt = 0.18;
      p.rightArmX = 5.5;
      p.rightArmY = -22.5 + Math.sin(t * 3) * 1.0;
      p.expression = 'flirty';
      break;
    }
    case ANIM_STATES.DISAPPOINTED: {
      p.torsoLean = 0.08;
      p.headNod = 2.0;
      p.leftArmX = -5.8;
      p.leftArmY = -12.0;
      p.rightArmX = 5.8;
      p.rightArmY = -12.0;
      p.expression = 'annoyed';
      break;
    }
    case ANIM_STATES.ANGRY: {
      p.torsoLean = 0.12;
      p.leftArmX = -8.2;
      p.leftArmY = -17.5 + Math.sin(t * 9) * 2.0;
      p.rightArmX = 8.2;
      p.rightArmY = -17.5 - Math.sin(t * 9) * 2.0;
      p.mouthOpen = 0.5;
      p.expression = 'annoyed';
      break;
    }
    case ANIM_STATES.TIRED: {
      p.torsoLean = 0.14;
      p.headNod = 2.4 + Math.sin(t * 1.5) * 0.6;
      p.leftArmX = -5.5;
      p.leftArmY = -11.5;
      p.rightArmX = 5.5;
      p.rightArmY = -11.5;
      p.expression = 'tired';
      break;
    }
    case ANIM_STATES.CLEANING: {
      const sweep = Math.sin(t * 6.5);
      p.torsoLean = 0.15;
      p.leftArmX = -4.0 + sweep * 3.5;
      p.leftArmY = -15.0;
      p.rightArmX = 4.5 + sweep * 4.5;
      p.rightArmY = -14.0;
      p.heldItem = 'mop';
      break;
    }
    case ANIM_STATES.SERVING: {
      const shake = Math.sin(t * 12);
      if (carrying === 'tray' || carrying === 'food') {
        p.rightArmX = 8.5;
        p.rightArmY = -20.0;
        p.heldItem = 'tray';
      } else {
        p.leftArmX = -4.5;
        p.leftArmY = -20.0 + shake * 2.5;
        p.rightArmX = 4.5;
        p.rightArmY = -20.0 - shake * 2.5;
        p.heldItem = 'shaker';
      }
      p.expression = 'happy';
      break;
    }
    case ANIM_STATES.DJ_PERFORMING: {
      const b = beatPhase * Math.PI * 2;
      const dropHands = beatIntensity > 0.72;
      p.headNod = Math.sin(b) * 2.4;
      p.torsoTwist = Math.sin(b * 0.5) * 0.18;
      if (dropHands) {
        p.leftArmX = -9.0;
        p.leftArmY = -28.0 - beatIntensity * 3.5;
        p.rightArmX = 9.0;
        p.rightArmY = -28.0 - beatIntensity * 3.5;
      } else {
        p.leftArmX = -5.5 + Math.sin(t * 4) * 1.5;
        p.leftArmY = -17.5 + Math.cos(b) * 1.5;
        p.rightArmX = 5.5 + Math.cos(t * 5.2) * 2.2;
        p.rightArmY = -17.5 + Math.sin(b) * 1.8;
      }
      p.expression = 'excited';
      break;
    }
    case ANIM_STATES.SECURITY_ESCORT: {
      const stride = t * 10.5;
      p.leftLeg = Math.sin(stride) * 4.2;
      p.rightLeg = -Math.sin(stride) * 4.2;
      p.leftArmX = -7.8;
      p.leftArmY = -16.5;
      p.rightArmX = 9.2;
      p.rightArmY = -18.5;
      p.expression = 'annoyed';
      break;
    }
    case ANIM_STATES.LOOKING_AROUND: {
      p.headTilt = Math.sin(t * 1.8) * 0.24;
      p.hipX = Math.sin(t * 0.9) * 1.0;
      p.expression = 'surprised';
      break;
    }
    case ANIM_STATES.WAITING: {
      p.hipX = Math.sin(t * 1.3) * 1.2;
      p.headTilt = Math.sin(t * 0.8) * 0.1;
      p.leftArmX = -5.2;
      p.leftArmY = -14.5;
      p.rightArmX = 5.2;
      p.rightArmY = -14.5;
      break;
    }
    case ANIM_STATES.IDLE:
    default: {
      // Natural idle with micro-behaviors: weight shift, look around, phone check, hair/clothes adjust
      p.hipX = Math.sin(t * 0.9) * 1.1;
      p.headTilt = Math.sin(t * 0.7) * 0.08;
      if (idleVariant === 1) {
        p.headNod = 1.8;
        p.rightArmX = 3.2;
        p.rightArmY = -17.0;
        p.heldItem = 'phone';
      } else if (idleVariant === 2) {
        p.rightArmX = 4.8;
        p.rightArmY = -27.0;
        p.headTilt = -0.12;
      } else if (idleVariant === 3) {
        p.leftArmX = -4.2;
        p.leftArmY = -16.0;
        p.rightArmX = 4.2;
        p.rightArmY = -16.0;
      }
      break;
    }
  }
  return p;
}

export function blendPoses(current, target, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  const lerp = (x, y) => x + (y - x) * a;
  return {
    rootY: lerp(current.rootY, target.rootY),
    hipX: lerp(current.hipX, target.hipX),
    torsoLean: lerp(current.torsoLean, target.torsoLean),
    torsoTwist: lerp(current.torsoTwist, target.torsoTwist),
    headTilt: lerp(current.headTilt, target.headTilt),
    headNod: lerp(current.headNod, target.headNod),
    leftLeg: lerp(current.leftLeg, target.leftLeg),
    rightLeg: lerp(current.rightLeg, target.rightLeg),
    leftFootY: lerp(current.leftFootY, target.leftFootY),
    rightFootY: lerp(current.rightFootY, target.rightFootY),
    leftArmX: lerp(current.leftArmX, target.leftArmX),
    leftArmY: lerp(current.leftArmY, target.leftArmY),
    rightArmX: lerp(current.rightArmX, target.rightArmX),
    rightArmY: lerp(current.rightArmY, target.rightArmY),
    seated: lerp(current.seated, target.seated),
    breath: lerp(current.breath, target.breath),
    mouthOpen: lerp(current.mouthOpen, target.mouthOpen),
    expression: target.expression,
    heldItem: target.heldItem,
  };
}
