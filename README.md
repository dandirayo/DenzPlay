# DenzGames — Web Game Studio & Portal

**DenzGames** adalah studio game web independen karya Dandi Prayogatama. Seluruh koleksi game aktif kini **100% berbasis web** (langsung dimainkan di browser HP, tablet, maupun desktop tanpa Windows launcher).

## Struktur Repository

```text
DenzGames/
├── index.html          # Web Company Profile & Playable Game Portal
├── css/style.css       # Design system responsif (Light & Dark Mode)
├── js/main.js          # Loader katalog & player modal (<dialog>)
├── manifest/games.json # Katalog game web aktif & arsip karya klasik
├── games/
│   └── Club-Mania/     # Game HTML5 / Canvas 2D aktif (v1.2.0)
├── archive/            # Arsip ZIP 5 game Unity legacy
└── server.mjs          # Server statis Node.js (0 dependensi, port 8085)
```

## Game Web Aktif

| Game | Versi | Engine | Jalankan |
|---|---|---|---|
| **Club Mania** | `1.2.0` | HTML5 / Canvas 2D | `games/Club-Mania/index.html` |

## Menjalankan Secara Lokal

```bash
node server.mjs
```

Buka `http://127.0.0.1:8085` di browser (atau deploy langsung folder root ini ke GitHub Pages / Caddy VPS).
