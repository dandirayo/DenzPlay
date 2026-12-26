// Phase 10/11: Playable Club Venues / Maps (Peron Senja, Dermaga Kaca, Atap Arunika)

export const VENUES = [
  {
    id: 'peron_senja',
    name: 'Peron Senja',
    subtitle: 'Neon Commuter District',
    backdropUrl: 'assets/venues/peron_senja.jpg',
    worldBackdrop: { worldW: 1660, anchorU: 0.50, anchorV: 0.565 },
    unlockLevel: 1,
    unlockCost: 0,
    perkLabel: 'Balanced + Fast Commuter Waves',
    perkType: 'balanced',
    perkValue: 0,
    palette: {
      bgTop: '#140c29',
      bgBottom: '#05030a',
      wallLeftTop: '#241942',
      wallLeftBot: '#130c26',
      wallRightTop: '#1d1436',
      wallRightBot: '#0f091f',
      floorA: '#1b1630',
      floorB: '#221c3b',
      accent: '#00f0ff',
    },
    description: 'Your original electric underground hub right beside the elevated evening train line.',
  },
  {
    id: 'dermaga_kaca',
    name: 'Dermaga Kaca',
    subtitle: 'Waterfront Glass Pier',
    backdropUrl: 'assets/venues/dermaga_kaca.jpg',
    worldBackdrop: { worldW: 2150, anchorU: 0.50, anchorV: 0.56 },
    unlockLevel: 3,
    unlockCost: 2500,
    perkLabel: '+20% Drink & Dining Revenue',
    perkType: 'diningBonus',
    perkValue: 0.20,
    palette: {
      bgTop: '#0b2236',
      bgBottom: '#040b14',
      wallLeftTop: '#163854',
      wallLeftBot: '#0b1e30',
      wallRightTop: '#122f47',
      wallRightBot: '#081826',
      floorA: '#13273a',
      floorB: '#183148',
      accent: '#5ff4d2',
    },
    description: 'Sleek glass-walled harbor club with shimmering teal water reflections and upscale dining.',
  },
  {
    id: 'atap_arunika',
    name: 'Atap Arunika',
    subtitle: 'Skyline Rooftop Lounge',
    backdropUrl: 'assets/venues/atap_arunika.jpg',
    worldBackdrop: { worldW: 2150, anchorU: 0.50, anchorV: 0.56 },
    unlockLevel: 5,
    unlockCost: 6000,
    perkLabel: '+25% VIP & Celebrity Tips',
    perkType: 'vipBonus',
    perkValue: 0.25,
    palette: {
      bgTop: '#2d1436',
      bgBottom: '#0d0614',
      wallLeftTop: '#471e4c',
      wallLeftBot: '#240f2b',
      wallRightTop: '#3b1840',
      wallRightBot: '#1c0b22',
      floorA: '#281733',
      floorB: '#321d40',
      accent: '#ff697d',
    },
    description: 'High-altitude rooftop club bathed in coral twilight & golden skyline glow.',
  },
];

export const VENUE_MAP = new Map(VENUES.map((v) => [v.id, v]));

export function getDefaultVenueState() {
  return {
    activeVenueId: 'peron_senja',
    unlockedVenueIds: ['peron_senja'],
  };
}

export class VenueManager {
  constructor(app) {
    this.app = app;
  }

  getState() {
    if (!this.app.state.venues) this.app.state.venues = getDefaultVenueState();
    return this.app.state.venues;
  }

  getActiveVenue() {
    const id = this.getState().activeVenueId;
    return VENUE_MAP.get(id) || VENUES[0];
  }

  getDiningMultiplier() {
    const v = this.getActiveVenue();
    return v.perkType === 'diningBonus' ? 1 + v.perkValue : 1;
  }

  getVipMultiplier() {
    const v = this.getActiveVenue();
    return v.perkType === 'vipBonus' ? 1 + v.perkValue : 1;
  }

  unlockOrSwitch(venueId) {
    const def = VENUE_MAP.get(venueId);
    if (!def) return false;
    const st = this.getState();
    const owned = st.unlockedVenueIds.includes(venueId);

    if (!owned) {
      if (this.app.state.level < def.unlockLevel) {
        this.app.audio.sfxError();
        this.app.showToast(`Reach Level ${def.unlockLevel} to unlock ${def.name}.`, 'toast-error');
        return false;
      }
      if (this.app.state.cash < def.unlockCost) {
        this.app.audio.sfxError();
        this.app.showToast(`Need $${def.unlockCost.toLocaleString()} to unlock ${def.name}.`, 'toast-error');
        return false;
      }
      this.app.state.cash -= def.unlockCost;
      st.unlockedVenueIds.push(venueId);
      this.app.audio.sfxLevelUp();
      this.app.particles.spawnConfetti(6.5, 6.5, 40);
    } else {
      this.app.audio.sfxClick();
    }

    st.activeVenueId = venueId;
    this.app.showToast(`Relocated club to ${def.name}! (${def.perkLabel})`, 'toast-cyan', 3000);
    this.app.updateHud();
    this.app.storage.save(true);
    return true;
  }
}
