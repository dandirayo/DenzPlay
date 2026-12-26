# MASTER PROMPT — SETUP MULTI-AGENT STUDIO + WEB VISUALIZER (TERMUX / ANTI-GRAVITY CLI)
**Target Proyek:** `nightclub-city-web`
**Direktori Proyek:** `/storage/emulated/0/AntigravityCLI/games/nightclub-city-web/`
**Folder Baru Khusus Agent & Docs:** `agent-studio/`

---

## 0. ATURAN KETAT
- **JANGAN** mengubah atau merusak kode game utama (`index.html`, `css/*`, `js/*`, `tests/*`, `start.sh`).
- Gunakan **100% Node.js murni (ESM)** dan **HTML5/CSS3/JS Vanilla** (0 dependensi `npm`, tanpa `npm install`).
- Semua sistem agent, dashboard web visual, dan seluruh dokumen `.md` core dipusatkan rapi di dalam folder **`agent-studio/`**.

---

## 1. CEK & INSTALL PAKET TERMUX
Periksa apakah `tmux`, `git`, dan `node` sudah terpasang. Jika ada yang belum terpasang, jalankan:
```bash
pkg install -y tmux git nodejs
```

---

## 2. BUAT STRUKTUR FOLDER `agent-studio/` & PINDAHKAN SEMUA `.md` CORE
Buat struktur folder berikut di dalam root proyek `nightclub-city-web/`:
```text
nightclub-city-web/
└── agent-studio/
    ├── docs/                  <-- Semua file .md core dipindahkan ke sini
    ├── roles/                 <-- 5 file identitas role agent
    │   ├── 01_PLANNER.md
    │   ├── 02_ASSET_DESIGNER.md
    │   ├── 03_GAMEPLAY_DEV.md
    │   ├── 04_UI_RESPONSIVE.md
    │   └── 05_QA_INTEGRATOR.md
    ├── web/
    │   └── index.html         <-- Web Visual Agent Studio (Port 8090)
    ├── SPRINT.md              <-- Papan komunikasi & kontrak antar agent
    ├── status.json            <-- Status real-time 5 agent
    ├── set-status.mjs         <-- Helper CLI update status (atomic write)
    ├── monitor-server.mjs     <-- Server HTTP Node.js (Port 8090)
    └── launch-studio.sh       <-- Peluncur sekali klik (tmux + 8090 + 8080)
```

### Langkah Migrasi File `.md` Core ke `agent-studio/docs/`:
1. Pindahkan `PROJECT_STATUS_AUDIT.md` (dari root proyek) ke `agent-studio/docs/PROJECT_STATUS_AUDIT.md`.
2. Pindahkan semua file `*.md` di dalam `docs/` (termasuk `UPGRADE_STATUS.md`) ke `agent-studio/docs/` (hapus folder `docs/` lama jika sudah kosong).
3. Jika di folder induk (`../`, yaitu `antigravityCli/Games/`) terdapat file spesifikasi `FASE_*.md` atau `PHASE_*.md`, **salin (`cp`)** semuanya ke `agent-studio/docs/` agar arsip lengkap ikut terbaca di Web Visualizer.

---

## 3. BUAT 5 FILE ROLE AGENT (`agent-studio/roles/`)
Buat 5 file berikut dengan aturan **Strict File Ownership** agar Wave 2 bisa jalan paralel tanpa saling timpa:

1. `agent-studio/roles/01_PLANNER.md` — **Agent 1: Game Planner & Architect**
   - **Wilayah eksklusif:** `agent-studio/docs/*.md`, `agent-studio/SPRINT.md`.
   - **Tugas:** Merancang fitur baru, menulis kontrak teknis (ID DOM, nama fungsi, schema `localStorage`), dan membagi tiket kerja di `agent-studio/SPRINT.md`. **Dilarang mengedit kode game.**
2. `agent-studio/roles/02_ASSET_DESIGNER.md` — **Agent 2: Visual & Asset Designer**
   - **Wilayah eksklusif:** `js/assets.js`, `js/particles.js`, `js/transforms.js`, `assets/sprites/*`, serta metode `_renderWalls` / `_renderFloor` di `js/engine.js`.
   - **Tugas:** Grafis isometrik 2:1, animasi karakter, DJ Booth 10 tier, furnitur HD, sprite cache, dan hybrid PNG loader.
3. `agent-studio/roles/03_GAMEPLAY_DEV.md` — **Agent 3: Core Gameplay & Systems Dev**
   - **Wilayah eksklusif:** `js/ai.js`, `js/buildMode.js`, `js/gameplay.js`, `js/catalog.js`, `js/config.js`, `js/djSystem.js`, `js/danceSystem.js`, `js/socialSystem.js`, `js/venueSystem.js`, `js/events.js`, `js/missions.js`, `js/nightMode.js`, `js/progression.js`, `js/pathfinding.js`, `js/audio.js`, `js/storage.js`, `js/main.js`.
   - **Tugas:** Logika simulasi, AI, ekonomi, audio Web-API, dan backward-compatible `localStorage`.
4. `agent-studio/roles/04_UI_RESPONSIVE.md` — **Agent 4: UI/UX & Responsive Engineer**
   - **Wilayah eksklusif:** `index.html`, `css/style.css`, `js/wardrobe.js`, serta metode resize/kamera di `js/engine.js`.
   - **Tugas:** Tampilan super responsif HP Portrait/Landscape, Tablet, dan Samsung DeX.
5. `agent-studio/roles/05_QA_INTEGRATOR.md` — **Agent 5: QA, Test & Integration Guard**
   - **Wilayah eksklusif:** `tests/*.mjs`, `agent-studio/docs/UPGRADE_STATUS.md`, dan perbaikan integrasi lintas file.
   - **Tugas:** Cek syntax ES6 semua `js/*.js`, sinkronisasi ID DOM, jalankan `node tests/baseline.mjs` & `node tests/astra_v2.mjs` sampai 100% PASS, lalu buat checkpoint `git commit`.

**WAJIB cantumkan perintah lapor status di setiap file role (01 s/d 05):**
- Mulai kerja: `node agent-studio/set-status.mjs <agentId> working "<deskripsi tugas>" 20`
- Progres tengah: `node agent-studio/set-status.mjs <agentId> working "<langkah sekarang>" 65`
- Selesai: `node agent-studio/set-status.mjs <agentId> done "<ringkasan hasil>" 100`
- Jika error/tertahan: `node agent-studio/set-status.mjs <agentId> blocked "<alasan>" 50`

---

## 4. BUAT SISTEM STATUS & PAPAN SPRINT
1. `agent-studio/SPRINT.md`: Template papan sprint (Goal Sprint, Kontrak API/DOM, Checklist Wave 1 / Wave 2 / Wave 3).
2. `agent-studio/status.json`: State awal untuk 5 agent (`planner`, `asset`, `gameplay`, `ui`, `qa`) berisi `id`, `name`, `role`, `wave` (`1`, `2`, `2`, `2`, `3`), `color`, `status` (`idle`), `task`, `progress` (`0`), `updatedAt`, dan array `logs` (maks 30 log terakhir).
3. `agent-studio/set-status.mjs`: Script Node.js ESM untuk memperbarui `agent-studio/status.json` secara aman (*atomic write* via file `.tmp` lalu `renameSync`) dan menambahkan log ber-timestamp.

---

## 5. BUAT SERVER VISUAL MONITOR (`agent-studio/monitor-server.mjs`)
Buat HTTP server Node.js murni (port `8090`) dengan endpoint:
- `GET /` -> Melayani `agent-studio/web/index.html`.
- `GET /api/state` -> Mengembalikan JSON real-time:
  - Isi `agent-studio/status.json`
  - Isi `agent-studio/SPRINT.md`
  - Daftar file berubah dari `git status --porcelain` (dikelompokkan otomatis ke agent pemiliknya)
  - Cuplikan 15 baris terakhir output terminal tiap pane jika sesi tmux `nc-studio` aktif (`tmux capture-pane -pt nc-studio:0.<index> -S -15`, dengan fallback aman jika tmux belum jalan)
  - Status server game (`http://localhost:8080` aktif/tidak).
- `GET /api/docs` -> Mengembalikan daftar semua file `.md` di `agent-studio/docs/`, `agent-studio/roles/`, dan `agent-studio/SPRINT.md`.
- `GET /api/doc?file=<relativePath>` -> Membaca isi file `.md` tertentu secara aman (validasi path traversal agar hanya bisa membaca file di dalam `agent-studio/`).
- `POST /api/reset` -> Mereset status semua agent kembali ke `idle` untuk sprint baru.

---

## 6. BUAT WEB VISUAL AGENT STUDIO (`agent-studio/web/index.html`)
Buat 1 file HTML+CSS+JS lengkap bertema **Cyberpunk Neon** (serasi dengan Nightclub City, super responsif untuk HP & Tablet) dengan polling `/api/state` tiap `1500ms`:
- **Header:** Judul `"NIGHTCLUB AGENT STUDIO"`, status Live, tombol buka Game (`http://localhost:8080`), dan tombol `Reset Sprint`.
- **Pipeline Bar (3 Gelombang):** `WAVE 1: PLANNER` → `WAVE 2: ASSET + GAMEPLAY + UI (PARALEL)` → `WAVE 3: QA GUARD` yang menyala otomatis sesuai status agent.
- **5 Kartu Karakter Agent Interaktif:**
  - Avatar SVG animasi (saat `working`, avatar memantul/mengetik dengan aura neon & indikator aktif; saat `done`, centang hijau; saat `blocked`, peringatan merah; saat `idle`, mode santai).
  - Menampilkan Role, Wave, status badge, tugas terkini, progress bar animasi, jumlah file yang sedang diubah, dan tombol **`Copy Prompt`** (1-tap menyalin prompt siap tempel untuk Anti-Gravity CLI, contoh: `Bertindak sesuai agent-studio/roles/02_ASSET_DESIGNER.md, baca agent-studio/SPRINT.md, kerjakan tugasmu, dan update status via node agent-studio/set-status.mjs`).
- **4 Tab Panel Bawah:**
  1. **Activity Logs:** Stream log aktivitas real-time dari semua agent.
  2. **Modified Files:** Daftar file berubah dari `git status` per agent.
  3. **Live Terminal:** Cuplikan output langsung dari 5 pane `tmux`.
  4. **Core Docs (.md):** Daftar seluruh file `.md` di `agent-studio/docs/`, `roles/`, dan `SPRINT.md` yang bisa diklik dan langsung dibaca rapi di dalam browser.

---

## 7. BUAT PELUNCUR SEKALI KLIK (`agent-studio/launch-studio.sh`)
Buat skrip executable (`chmod +x agent-studio/launch-studio.sh`, shebang `#!/data/data/com.termux/files/usr/bin/bash`) yang:
1. Menjalankan `node agent-studio/monitor-server.mjs` di background (jika port `8090` belum aktif).
2. Menjalankan `./start.sh` (port `8080`) di background jika port `8080` belum aktif.
3. Membuka atau menyambung ke sesi `tmux` bernama `nc-studio` dengan 5 pane berlabel (`1:PLANNER`, `2:ASSET`, `3:GAMEPLAY`, `4:UI/UX`, `5:QA`) di direktori proyek.
4. Menampilkan URL:
   - Visual Agent Studio: `http://localhost:8090`
   - Game Nightclub City: `http://localhost:8080`

---

## 8. VERIFIKASI AKHIR
1. Pastikan seluruh `.md` core sudah rapi di `agent-studio/docs/`.
2. Cek syntax `node --check agent-studio/set-status.mjs` dan `node --check agent-studio/monitor-server.mjs`.
3. Tes `node agent-studio/set-status.mjs planner done "Studio ready" 100` lalu reset kembali ke `idle`.
4. Jalankan `node tests/baseline.mjs` dan `node tests/astra_v2.mjs` — pastikan 100% PASS.