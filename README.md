# DENZPLAY — Indie Game Studio & Web Arcade Portal

**DenzPlay** (`dandirayo/DenzGames`) adalah company profile & web game portal bergaya cyberpunk-arcade untuk studio game independen karya **Dandi Prayogatama** — **100% berbasis web**, tanpa Windows launcher.

## Fitur Utama

- **Interactive "Click to Enter" Portal Hero**: Marquee neon **DENZPLAY / INDIE GAME STUDIO**, lentera menyala, siluet gamer, efek parallax mouse, dan animasi pintu terbuka menuju *The Arcade Floor*.
- **Sticky Glassmorphic Navbar**: Navigasi cepat, tombol **SFX Toggle** (Web Audio API, muted by default), dan tombol CTA **Play Club Mania**.
- **The Arcade Floor (`js/games-data.js`)**:
  - Flagship live: **Club Mania v1.2.0** ([README](games/Club-Mania/README.md)) lengkap dengan carousel preview 3 venue asli (`Atap Arunika`, `Dermaga Kaca`, `Peron Senja`) dan modal live player (`<dialog>`) + tombol layar penuh.
  - 3 *Locked Arcade Cabinets* (*Project #02*, *#03*, *#04*) dengan progress bar & glitch hover.
- **Studio Pillars, About & Interactive Roadmap** (`Phase 1 Live` → `Phase 2 Next` → `Phase 3 TBA`).
- **Easter Egg**: Klik logo **DENZPLAY** 5× atau masukkan **Konami Code** (`↑↑↓↓←→←→BA`) untuk mode *Arcade Overdrive* & konfeti neon.

## Arsip & Paket ZIP (`archive/`)

- **Web Game:**
  - `archive/Club-Mania-v1.2.0.zip` — Paket arsip **Club Mania v1.2.0** (source live tetap aktif di `games/Club-Mania/`).
- **Legacy Unity Games:**
  - `archive/Survival-Shooter.zip`
  - `archive/Endless-Runner.zip`
  - `archive/PONG.zip`
  - `archive/Tower-Defense.zip`
  - `archive/AngryBirdsGame.zip`

## Menjalankan Secara Lokal

```bash
node server.mjs
```

Buka `http://127.0.0.1:8085` (atau `http://<IP-LAN>:8085` dari HP di Wi-Fi yang sama).
