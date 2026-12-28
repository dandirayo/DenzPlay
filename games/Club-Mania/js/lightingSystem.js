// Club Mania v1.5.0 — Dynamic Layered Lighting, 8 Presets & Graphics/Accessibility Settings

export const LIGHTING_PRESETS = {
  neon_pulse: {
    id: 'neon_pulse',
    name: 'Neon Pulse',
    ambient: 'rgba(16, 19, 41, 0.20)',
    primary: '#28E9F5',
    secondary: '#F34CB5',
    accent: '#FFC666',
    hazeAlpha: 0.08,
  },
  sunset_lounge: {
    id: 'sunset_lounge',
    name: 'Sunset Lounge',
    ambient: 'rgba(42, 20, 38, 0.22)',
    primary: '#FF8A5B',
    secondary: '#F34CB5',
    accent: '#FFC666',
    hazeAlpha: 0.10,
  },
  midnight_blue: {
    id: 'midnight_blue',
    name: 'Midnight Blue',
    ambient: 'rgba(8, 16, 40, 0.28)',
    primary: '#28E9F5',
    secondary: '#3B82F6',
    accent: '#93C5FD',
    hazeAlpha: 0.09,
  },
  cyber_purple: {
    id: 'cyber_purple',
    name: 'Cyber Purple',
    ambient: 'rgba(28, 14, 48, 0.25)',
    primary: '#A855F7',
    secondary: '#F34CB5',
    accent: '#28E9F5',
    hazeAlpha: 0.10,
  },
  tropical_party: {
    id: 'tropical_party',
    name: 'Tropical Party',
    ambient: 'rgba(12, 34, 38, 0.20)',
    primary: '#64E8AA',
    secondary: '#28E9F5',
    accent: '#FFC666',
    hazeAlpha: 0.08,
  },
  golden_vip: {
    id: 'golden_vip',
    name: 'Golden VIP',
    ambient: 'rgba(32, 24, 14, 0.22)',
    primary: '#FFC666',
    secondary: '#F59E0B',
    accent: '#FFFBEB',
    hazeAlpha: 0.09,
  },
  underground_red: {
    id: 'underground_red',
    name: 'Underground Red',
    ambient: 'rgba(38, 10, 20, 0.28)',
    primary: '#FF3355',
    secondary: '#F34CB5',
    accent: '#FFC666',
    hazeAlpha: 0.11,
  },
  crystal_ice: {
    id: 'crystal_ice',
    name: 'Crystal Ice',
    ambient: 'rgba(14, 28, 44, 0.20)',
    primary: '#BAE6FD',
    secondary: '#28E9F5',
    accent: '#E0F2FE',
    hazeAlpha: 0.07,
  },
};

export const LIGHTING_PRESET_LIST = Object.values(LIGHTING_PRESETS);

export const GRAPHICS_PRESETS = Object.freeze({
  LOW: { id: 'LOW', maxDpr: 1.0, particles: false, spotlights: 1, reflections: false, haze: false },
  MEDIUM: { id: 'MEDIUM', maxDpr: 1.5, particles: true, spotlights: 2, reflections: true, haze: true },
  HIGH: { id: 'HIGH', maxDpr: 1.75, particles: true, spotlights: 4, reflections: true, haze: true },
  AUTO: { id: 'AUTO', maxDpr: 1.5, particles: true, spotlights: 3, reflections: true, haze: true },
});

export function getDefaultVisualSettings() {
  return {
    lightingPreset: 'neon_pulse',
    graphicsPreset: 'AUTO',
    reducedMotion: false,
    reducedLighting: false,
    disableScreenShake: false,
    disableParticles: false,
    lowPower: false,
  };
}

export class LightingSystem {
  constructor(app) {
    this.app = app;
  }

  getSettings() {
    if (!this.app?.state) return getDefaultVisualSettings();
    if (!this.app.state.visualSettings) {
      this.app.state.visualSettings = getDefaultVisualSettings();
    }
    return this.app.state.visualSettings;
  }

  setPreset(presetId) {
    if (!LIGHTING_PRESETS[presetId]) return false;
    this.getSettings().lightingPreset = presetId;
    return true;
  }

  setGraphicsPreset(level) {
    if (!GRAPHICS_PRESETS[level]) return false;
    this.getSettings().graphicsPreset = level;
    return true;
  }

  getActivePreset() {
    const id = this.getSettings().lightingPreset || 'neon_pulse';
    return LIGHTING_PRESETS[id] || LIGHTING_PRESETS.neon_pulse;
  }

  getEffectiveQuality() {
    const s = this.getSettings();
    if (s.lowPower) return GRAPHICS_PRESETS.LOW;
    const base = GRAPHICS_PRESETS[s.graphicsPreset] || GRAPHICS_PRESETS.AUTO;
    if (s.graphicsPreset === 'AUTO' && typeof window !== 'undefined') {
      const small = Math.min(window.innerWidth || 1024, window.innerHeight || 768) < 480;
      return small ? GRAPHICS_PRESETS.MEDIUM : GRAPHICS_PRESETS.HIGH;
    }
    return base;
  }

  renderAtmosphereOverlay(ctx, width, height, state) {
    const settings = this.getSettings();
    const preset = this.getActivePreset();
    const quality = this.getEffectiveQuality();
    if (settings.reducedLighting) return;

    const time = state.time || 0;
    const beat = settings.reducedMotion ? 0 : (state.beatIntensity || 0);
    const crowdEnergy = (this.app?.dance?.crowdEnergy || 25) / 100;
    const hypeBoost = state.hypeDropActive ? 1.4 : 1.0;

    ctx.save();
    // 1. Soft atmospheric haze
    if (quality.haze) {
      const alpha = Math.min(0.22, preset.hazeAlpha * (0.7 + crowdEnergy * 0.6) * hypeBoost);
      const grad = ctx.createRadialGradient(width * 0.5, height * 0.42, 40, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
      grad.addColorStop(0, preset.primary + '1a');
      grad.addColorStop(0.55, preset.secondary + '0d');
      grad.addColorStop(1, `rgba(8, 11, 24, ${alpha.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Subtle disco ball reflections when a disco ball is placed
    const hasDisco = this.app?.state?.placedItems?.some((i) => i.id === 'disco_ball');
    if (hasDisco && quality.reflections && !settings.reducedMotion) {
      const count = quality.id === 'HIGH' ? 14 : 8;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const ang = time * 0.45 + (i * Math.PI * 2) / count;
        const rx = width * 0.5 + Math.cos(ang) * (width * 0.24 + Math.sin(time + i) * 35);
        const ry = height * 0.48 + Math.sin(ang * 1.2) * (height * 0.16);
        const r = 2.0 + beat * 1.6;
        ctx.fillStyle = i % 2 === 0 ? `${preset.primary}44` : `${preset.accent}44`;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
