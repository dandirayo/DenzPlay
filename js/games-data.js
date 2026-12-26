// Centralized DenzPlay Studio Games Catalog
// Adding a future title takes seconds: append a new object to `gamesData.upcoming` or `gamesData.featured`.

export const studioMeta = {
  name: 'DenzPlay',
  tagline: 'INDIE GAME STUDIO',
  founder: 'Dandi Prayogatama',
  githubUrl: 'https://github.com/dandirayo/DenzGames',
  email: 'hello@denzplay.studio',
  discordUrl: 'https://discord.com',
  socialUrl: 'https://x.com',
  year: 2026,
};

export const gamesData = {
  featured: {
    id: 'club-mania',
    title: 'Club Mania',
    subtitle: 'Nightclub Tycoon & DJ Simulator',
    status: 'AVAILABLE NOW',
    version: 'v1.2.0',
    engine: 'HTML5 Canvas 2D',
    genres: ['Simulasi', 'Tycoon', 'Isometric', 'Web Game'],
    pitch:
      'Build your dream neon nightclub from an empty floor to a three-district nightlife empire. Design isometric dance floors, hire active staff, upgrade 10-tier DJ booths, and keep the crowd moving at 60 FPS — right inside your browser.',
    playUrl: 'games/Club-Mania/index.html',
    githubUrl: 'https://github.com/dandirayo/DenzGames/tree/main/games/Club-Mania',
    screenshots: [
      {
        src: 'games/Club-Mania/assets/venues/atap_arunika.jpg',
        label: 'Venue 01 · Atap Arunika',
        caption: 'Rooftop skyline lounge with warm sunset lighting and open-air dancefloor.',
      },
      {
        src: 'games/Club-Mania/assets/venues/dermaga_kaca.jpg',
        label: 'Venue 02 · Dermaga Kaca',
        caption: 'Waterfront glass pavilion built for high-capacity VIP nights.',
      },
      {
        src: 'games/Club-Mania/assets/venues/peron_senja.jpg',
        label: 'Venue 03 · Peron Senja',
        caption: 'Industrial transit-hall mega club with custom sound rigs and crowd AI.',
      },
    ],
  },
  upcoming: [
    {
      id: 'project-02',
      code: 'CABINET #02',
      title: 'Project #02 — Top Secret',
      status: 'IN DEVELOPMENT',
      genre: 'Action Arcade · Browser',
      teaser: 'Fast-paced top-down wave survival with procedural synth audio and tight dodge-and-shoot combat.',
      progress: 42,
      eta: '2026',
    },
    {
      id: 'project-03',
      code: 'CABINET #03',
      title: 'Project #03 — In Concept',
      status: 'COMING SOON',
      genre: 'Cozy Management · Isometric',
      teaser: 'A bite-sized nocturnal street-food & arcade district builder crafted for mobile and desktop sessions.',
      progress: 18,
      eta: 'TBA',
    },
    {
      id: 'project-04',
      code: 'CABINET #04',
      title: 'Project #04 — Prototype Vault',
      status: 'COMING SOON',
      genre: 'Retro Multiplayer · Web',
      teaser: 'Classic couch-arcade rivalry reimagined for instant link-share browser duels.',
      progress: 10,
      eta: 'TBA',
    },
  ],
  roadmap: [
    {
      id: 'phase-1',
      phase: 'Phase 1',
      badge: 'LIVE',
      title: 'Club Mania Release & Ongoing Updates',
      summary: 'Club Mania v1.2.0 is playable directly on the web with 3 venues, DJ booth upgrades, active staff, missions, and auto-save.',
      items: [
        '100% browser-based isometric engine (mobile, tablet, desktop)',
        'Three unlockable venues: Atap Arunika, Dermaga Kaca, Peron Senja',
        'Continuous balance patches & performance tuning',
      ],
    },
    {
      id: 'phase-2',
      phase: 'Phase 2',
      badge: 'NEXT',
      title: 'New Features, Community Feedback & Polish',
      summary: 'Expanding Club Mania with player-requested events, deeper customization, and tighter visual polish.',
      items: [
        'Special seasonal club events & VIP guest chains',
        'Expanded wardrobe, decor sets & leaderboard challenges',
        'Player feedback loop directly shaping studio priorities',
      ],
    },
    {
      id: 'phase-3',
      phase: 'Phase 3',
      badge: 'TBA',
      title: 'Unannounced DenzPlay Titles Entering Development',
      summary: 'Unlocking Arcade Cabinets #02, #03, and #04 as DenzPlay grows into a multi-title indie web studio.',
      items: [
        'Playable web prototypes for Project #02 & #03',
        'Shared DenzPlay browser arcade profile & achievements',
        'Community playtests directly on the DenzPlay Hub',
      ],
    },
  ],
};
