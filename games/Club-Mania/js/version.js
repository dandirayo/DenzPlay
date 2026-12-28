// Single Source of Truth for CLUB MANIA Versioning & Patch Notes (pure, side-effect-free)

export const APP_VERSION = {
  major: 1,
  minor: 7,
  patch: 0,
  prerelease: '', // e.g. 'test.1' for anti-hardcode build verification
  channel: 'Preview', // 'Alpha' | 'Beta' | 'Preview' | 'Stable Build' | 'Live Build'
  codename: 'Celebrity Lifestyle',
  buildId: '20261228',
  updatedAt: '2026-12-28',
  get semver() {
    const base = `${this.major}.${this.minor}.${this.patch}`;
    return this.prerelease ? `${base}-${this.prerelease}` : base;
  },
  get full() {
    return `v${this.semver}`;
  },
  get badge() {
    return `VERSION ${this.full} • ${this.channel}`;
  },
};

export const CHANGELOG = [
  {
    version: 'v1.7.0',
    date: '2026-12-28',
    title: 'Celebrity Lifestyle — DenzPlay Version Sync, Fame 0–100, 8 Original Artists & 3 Special Events',
    highlights: [
      'Single Source of Truth versioning synced across DenzPlay Profile, Games Catalog, manifest/games.json, bridge, game menus & standalone HTML (fixes stale v1.2.0 / v1.3.0 labels).',
      'Fame 0–100 reputation system (5 tiers) with normalized per-night clamped deltas (-3..+6) and concrete accounting reasons.',
      '8 original fictional adult artists (Naya Lazu, Raka Orbit, Mira Sora, Juno Karsa, Vela Arum, Bima Senja, Keira Nala, Arga Rona) with 5-stage relationships & organic/invited visit lifecycle.',
      '3 playable special events (Lounge Sessions, Guest DJ Night, Spotlight Dinner) routed through v1.6 EconomyEngine + upgraded Famous Board 3-tab UI (Artis, Agenda, Kenangan).',
    ],
  },
  {
    version: 'v1.6.0',
    date: '2026-12-28',
    title: 'Business Empire — Unified Ledger, Weighted-Average Inventory, Pricing, Promos & Business Panel',
    highlights: [
      'Unified single-ledger EconomyEngine separating Operating Sales, Refunds, Bonuses, COGS, Payroll, DJ Fees, Promos, Inventory Purchases, Asset Buy/Sell & Expansion.',
      'Weighted-average Drink & Food Inventory with free starter stock, manual & optional 1x/night auto-restock, stock reservations, and $0-cash Owner Recovery Service.',
      'Night 2+ Pricing Strategies (Hemat 85% / Standar 100% / Premium 120%) with real NPC acceptance/rejection reasons and Tier 2+ optional Nightly Promos.',
      'Accessible Business Panel (Ringkasan, Kelola, Riwayat) with 7-night profit chart, data-driven recommendations, and zero-discrepancy cash reconciliation.',
    ],
  },
  {
    version: 'v1.5.0',
    date: '2026-12-28',
    title: 'Living Nightclub — Layered Characters, 31 Procedural Animations, Social Graph & Dynamic Lighting',
    highlights: [
      'Layered 2.5D character architecture (js/characters/*) with 16 hairstyles, 10 hair colors, 8 skin tones, 20 outfits, 8 footwear styles, 12 accessories, 8 expressions & 4 adult silhouettes.',
      'Delta-time animation state machine covering 31 states, 8-direction orientation, smooth pose blending & 12+ BPM-synced dance routines with personal space reservations.',
      'Living NPC Utility AI with 14 guest categories, full needs, persistent Social Graph (STRANGER → REGULAR_GROUP / RIVAL), 2–4 guest conversation groups & max-3 non-overlapping speech bubbles.',
      '8 Dynamic Lighting Presets, 15 decorative catalog items, architectural tier boundaries, optional Layout Presets with Undo, 5 Camera Presets (including Cinematic Tour), Graphics/Accessibility settings & compact Guest Info Card.',
    ],
  },
  {
    version: 'v1.3.0',
    date: '2026-12-26',
    title: 'Progressive Club Expansion, Live DJ on Deck, Soft Spotlights & Demo Gate',
    highlights: [
      'Progressive 3-tier Club Expansion: start in Mini Lounge (6×6, 8 guests) → Urban Club (8×8, 14 guests) → Grand Nightclub (14×14, 24 guests).',
      'Live animated DJ character stands and performs behind the DJ booth with beat head-bob, turntable hands, neon aura & musical notes.',
      'Soft feathered 4-zone moving spotlights (Dance Floor, DJ Backlight, Club Door & Bar/VIP) tuned for 60 FPS mobile comfort.',
      'DenzPlay Demo Mode (5 min / Day 1 / LV 2) with seamless Login/Register gate & automatic progress migration.',
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-12-25',
    title: 'CLUB MANIA Rebrand, Cinematic Main Menu & Auto-Versioning',
    highlights: [
      'Global rebrand to CLUB MANIA — Nightclub Tycoon & DJ Simulator.',
      'Cinematic Main Menu with live animated club backdrop, neon glass frame, [ ▸ ] selector brackets, and full touch + keyboard navigation.',
      'Centralized SemVer versioning (js/version.js) synced across UI, Settings, Agent Studio & cache-busting.',
      'Review & Patch Notes modal accessible directly from the Main Menu.',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-12-25',
    title: 'Visual Polish, Compact 2×1 10-Tier DJ Booth & True 2:1 Exterior Maps',
    highlights: [
      'Recessed 3D double glass club door, aligned neon CLUB sign, and acoustic wall paneling.',
      'All 10 DJ Booth tiers compacted to 2×1 with distinct visuals, live 140×90 preview, and CO2/laser/cosmic effects.',
      'Super responsive multi-breakpoint UI (Phone Portrait/Landscape, Tablet, Samsung DeX) + 1-tap fit camera button (⌖).',
      'True orthographic 2:1 isometric exterior district map & Multi-Agent Studio on port 8090.',
    ],
  },
  {
    version: 'v1.0.5',
    date: '2026-12-25',
    title: 'Astra V2 Social Life, 6 Pro DJs, Dance Battles & 3 Districts',
    highlights: [
      '10 guest personalities, 3 regulars with persistent memory (Nara, Bayu, Sela), Cleaner staff & Club Incidents.',
      '6 Pro DJs with portraits & hourly rates, 5 music genres, Ultimate Gauge, and 8 Dance Moves + Rhythm Battle.',
      'Day Cycle (21:00–04:00) Night Report, hourly staff payroll (HIRE / FIRE -1), and 3 playable districts.',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026-12-25',
    title: 'Core Isometric Engine, Dining, Wardrobe & Night Shift Mode',
    highlights: [
      '14×14 isometric nightclub canvas, Web Audio synthesizer, A* pathfinding, and localStorage persistence.',
      'Plush furniture, Kitchen & Dining service, Owner Wardrobe with perks, and Night Shift: Kereta Terakhir.',
    ],
  },
];
