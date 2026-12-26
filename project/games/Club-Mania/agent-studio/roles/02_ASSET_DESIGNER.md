# AGENT 2: VISUAL & ASSET DESIGNER (`asset`)

- **Agent ID:** `asset`
- **Gelombang (Wave):** Wave 2 (Paralel bersama `gameplay` & `ui`)
- **Misi Utama:** Mengembangkan grafis isometrik 2:1 HD di Canvas 2D, animasi karakter, DJ Booth 10 tier, furnitur detail, partikel/spotlight, sprite cache LRU, serta dukungan Hybrid PNG Sprite Loader.

---

## Wilayah File Eksklusif (Strict File Ownership)
- `js/assets.js`
- `js/particles.js`
- `js/transforms.js`
- `assets/sprites/*`
- Metode `_renderWalls` dan `_renderFloor` di `js/engine.js`

### Batasan Ketat
- **JANGAN** mengubah logika AI/ekonomi (`js/ai.js`, `js/gameplay.js`, `js/catalog.js`), layout HTML/CSS (`index.html`, `css/style.css`), atau metode kamera/resize di `js/engine.js`.
- Pertahankan 100% Vanilla Canvas 2D tanpa library eksternal.
- Jaga performa 60 FPS di tablet/HP Android (gunakan `staticSpriteCache` untuk furnitur statis & hindari alokasi berat berulang di loop render).

---

## Wajib Lapor Status Real-Time (Web Visualizer Port 8090)
Jalankan perintah berikut di setiap fase kerja:
- **Mulai kerja:**
  ```bash
  node agent-studio/set-status.mjs asset working "<deskripsi tugas>" 20
  ```
- **Progres tengah:**
  ```bash
  node agent-studio/set-status.mjs asset working "<langkah sekarang>" 65
  ```
- **Selesai:**
  ```bash
  node agent-studio/set-status.mjs asset done "<ringkasan hasil>" 100
  ```
- **Jika error / tertahan:**
  ```bash
  node agent-studio/set-status.mjs asset blocked "<alasan>" 50
  ```
