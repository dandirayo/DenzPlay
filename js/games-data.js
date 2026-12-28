// Centralized DenzPlay Studio Games Catalog
// Adding a future title takes seconds: append a new object to `gamesData.upcoming` or `gamesData.featured`.
import { APP_VERSION as CLUB_MANIA_VERSION } from '../games/Club-Mania/js/version.js';

export const studioMeta = {
  name: 'DenzPlay',
  tagline: 'INDIE GAME STUDIO',
  founder: 'Dandi Prayogatama',
  githubUrl: 'https://github.com/dandirayo/DenzPlay',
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
    version: CLUB_MANIA_VERSION?.full || 'Club Mania',
    semver: CLUB_MANIA_VERSION?.semver || '',
    channel: CLUB_MANIA_VERSION?.channel || '',
    codename: CLUB_MANIA_VERSION?.codename || '',
    engine: 'HTML5 Canvas 2D',
    genres: ['Simulasi', 'Tycoon', 'Isometric', 'Web Game'],
    pitch:
      'Build your dream neon nightclub from an empty floor to a three-district nightlife empire. Design isometric dance floors, hire active staff, upgrade 10-tier DJ booths, and keep the crowd moving at 60 FPS — right inside your browser.',
    playUrl: 'games/Club-Mania/',
    githubUrl: 'https://github.com/dandirayo/DenzPlay/tree/main/games/Club-Mania',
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
  news: [
    {
      id: 'news-club-mania-120',
      category: 'Club Mania',
      badge: 'PATCH v1.2.0',
      badgeTone: 'cyan',
      date: '2026-12-25',
      image: 'games/Club-Mania/assets/venues/peron_senja.jpg',
      title: 'Club Mania v1.2.0: Cinematic Main Menu, 3 Distrik & Auto-Save Akun',
      excerpt:
        'Rebrand resmi menjadi CLUB MANIA dengan menu sinematik, DJ Booth 10-tier kompak, serta sinkronisasi progres langsung ke DenzPlay Hub.',
      body: [
        'Club Mania v1.2.0 kini hadir dengan tampilan Main Menu sinematik berlatar animasi lantai dansa live, navigasi sentuh & keyboard penuh, serta modal Patch Notes yang dapat diakses kapan saja.',
        'Semua 10 tier DJ Booth kini dikompakkan menjadi 2×1 dengan efek CO2, laser, dan kosmik yang tetap ringan di 60 FPS pada HP, tablet, maupun desktop.',
        'Pembaruan terbaru ini juga menghadirkan sistem save per-akun DenzPlay, tombol Manual Save instan di HUD atas, serta tombol Exit to DenzPlay yang langsung menyinkronkan Level, XP, Cash, dan Day ke dashboard profilmu.',
      ],
      highlights: [
        'Cinematic Main Menu + live animated club backdrop',
        'Per-account auto-save & real-time progress sync ke DenzPlay Hub',
        'Sweet floating glass bottom dock & tombol Save / Exit di HUD atas',
      ],
    },
    {
      id: 'news-denzplay-hub',
      category: 'Studio',
      badge: 'STUDIO NEWS',
      badgeTone: 'magenta',
      date: '2026-12-26',
      image: 'games/Club-Mania/assets/venues/dermaga_kaca.jpg',
      title: 'DenzPlay Hub Resmi Hadir: Akun Pemain, Verify Email & Progress Dashboard',
      excerpt:
        'DenzGames resmi berevolusi menjadi DenzPlay — portal game web cyberpunk-arcade dengan akun lokal, verifikasi OTP, dan dashboard progres.',
      body: [
        'Kami meresmikan DenzPlay sebagai rumah baru bagi seluruh game web independen karya Dandi Prayogatama. Semua judul bisa langsung dimainkan di browser tanpa launcher maupun instalasi.',
        'Kini pemain dapat membuat akun cepat (cukup 3 field), memverifikasi email dengan kode OTP 6 digit untuk membuka badge Verified ✓, dan berpindah akun dalam 1 klik lewat Quick Switch.',
        'Guest tetap dapat bermain bebas kapan saja — dan saat siap mendaftar, progres Guest akan otomatis dipindahkan ke akun baru tanpa kehilangan data.',
      ],
      highlights: [
        'Simple Login, Quick Account Switch & Guest-to-Account migration',
        'Verifikasi Email 6-digit OTP + badge Verified ✓ & micro-confetti',
        'Player Progress Hub real-time untuk memantau perkembangan klub',
      ],
    },
    {
      id: 'news-project-02-teaser',
      category: 'Upcoming',
      badge: 'UPCOMING',
      badgeTone: 'amber',
      date: '2026-12-26',
      image: 'games/Club-Mania/assets/venues/atap_arunika.jpg',
      title: 'Teaser Cabinet #02: Action Arcade Survival 60 FPS di Browser',
      excerpt:
        'Intip proyek kedua DenzPlay yang sedang mencapai 42% progres pengembangan — aksi top-down cepat dengan audio synth prosedural.',
      body: [
        'Setelah fondasi Club Mania stabil, tim studio mulai memanaskan Arcade Cabinet #02: sebuah game aksi top-down wave survival yang dirancang khusus untuk sesi cepat 5–10 menit di browser.',
        'Seperti Club Mania, Project #02 akan memanfaatkan HTML5 Canvas 2D murni dan Web Audio API synth tanpa aset berat agar tetap mulus 60 FPS di perangkat mobile.',
        'Seluruh pencapaian dan progres Project #02 nantinya akan langsung terhubung ke Player Progress Hub akun DenzPlay yang kamu buat hari ini.',
      ],
      highlights: [
        'Target 60 FPS Canvas 2D + procedural synth Web Audio',
        'Kontrol responsif untuk layar sentuh & keyboard/mouse',
        'Terintegrasi dengan akun & progress DenzPlay Hub',
      ],
    },
  ],
};
