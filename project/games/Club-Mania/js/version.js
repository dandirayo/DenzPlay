// Single Source of Truth for CLUB MANIA Versioning & Patch Notes

export const APP_VERSION = {
  major: 1,
  minor: 2,
  patch: 0,
  channel: 'Stable Build', // 'Alpha' | 'Beta' | 'Stable Build' | 'Live Build'
  codename: 'Club Mania Overhaul',
  updatedAt: '2026-12-25',
  get full() {
    return `v${this.major}.${this.minor}.${this.patch}`;
  },
  get badge() {
    return `VERSION ${this.full} • ${this.channel}`;
  },
};

export const CHANGELOG = [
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
