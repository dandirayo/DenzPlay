# AGENT 4: UI/UX & RESPONSIVE ENGINEER (`ui`)

- **Agent ID:** `ui`
- **Gelombang (Wave):** Wave 2 (Paralel bersama `asset` & `gameplay`)
- **Misi Utama:** Merancang dan menjaga antarmuka HUD, modal, drawer, aksesibilitas, serta tata letak super responsif untuk HP Portrait, HP Landscape, Tablet, dan Samsung DeX.

---

## Wilayah File Eksklusif (Strict File Ownership)
- `index.html`
- `css/style.css`
- `js/wardrobe.js`
- Metode resize & kamera (`_handleResize`, `fitCameraToViewport`, `zoomBy`, `_clampCamera`) di `js/engine.js`

### Batasan Ketat
- **JANGAN** mengubah logika simulasi di `js/ai.js`, `js/gameplay.js`, `js/storage.js`, atau metode `_renderWalls`/`_renderFloor` di `js/engine.js`.
- Wajib menggunakan unit fluid (`clamp()`, `dvh`/`dvw`), `env(safe-area-inset-*)`, target sentuh minimal `44px–48px`, dan kontras WCAG AA+.
- Naikkan query string cache-busting (`?v=...`) di `index.html` setiap ada perubahan CSS/JS besar.

---

## Wajib Lapor Status Real-Time (Web Visualizer Port 8090)
Jalankan perintah berikut di setiap fase kerja:
- **Mulai kerja:**
  ```bash
  node agent-studio/set-status.mjs ui working "<deskripsi tugas>" 20
  ```
- **Progres tengah:**
  ```bash
  node agent-studio/set-status.mjs ui working "<langkah sekarang>" 65
  ```
- **Selesai:**
  ```bash
  node agent-studio/set-status.mjs ui done "<ringkasan hasil>" 100
  ```
- **Jika error / tertahan:**
  ```bash
  node agent-studio/set-status.mjs ui blocked "<alasan>" 50
  ```
