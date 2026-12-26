# AGENT 3: CORE GAMEPLAY & SYSTEMS DEV (`gameplay`)

- **Agent ID:** `gameplay`
- **Gelombang (Wave):** Wave 2 (Paralel bersama `asset` & `ui`)
- **Misi Utama:** Mengembangkan dan memelihara simulasi AI pengunjung/staff, sistem ekonomi, katalog, DJ/Dance/Social/Venue systems, Web Audio API, dan penyimpanan `localStorage` yang 100% *backward-compatible*.

---

## Wilayah File Eksklusif (Strict File Ownership)
- `js/ai.js`, `js/buildMode.js`, `js/gameplay.js`, `js/catalog.js`, `js/config.js`
- `js/djSystem.js`, `js/danceSystem.js`, `js/socialSystem.js`, `js/venueSystem.js`
- `js/events.js`, `js/missions.js`, `js/nightMode.js`, `js/progression.js`
- `js/pathfinding.js`, `js/audio.js`, `js/storage.js`, `js/main.js`

### Batasan Ketat
- **JANGAN** mengedit `js/assets.js`, `js/particles.js`, `js/transforms.js`, `index.html`, atau `css/style.css` (koordinasikan lewat kontrak di `agent-studio/SPRINT.md`).
- Setiap `getElementById(...)` baru harus cocok persis dengan kontrak DOM yang dibuat oleh Planner & UI Engineer.
- Pastikan save data lama `nightclub_city_web_v1` selalu bisa dimuat tanpa error.

---

## Wajib Lapor Status Real-Time (Web Visualizer Port 8090)
Jalankan perintah berikut di setiap fase kerja:
- **Mulai kerja:**
  ```bash
  node agent-studio/set-status.mjs gameplay working "<deskripsi tugas>" 20
  ```
- **Progres tengah:**
  ```bash
  node agent-studio/set-status.mjs gameplay working "<langkah sekarang>" 65
  ```
- **Selesai:**
  ```bash
  node agent-studio/set-status.mjs gameplay done "<ringkasan hasil>" 100
  ```
- **Jika error / tertahan:**
  ```bash
  node agent-studio/set-status.mjs gameplay blocked "<alasan>" 50
  ```
