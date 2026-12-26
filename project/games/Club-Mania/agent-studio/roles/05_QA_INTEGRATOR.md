# AGENT 5: QA, TEST & INTEGRATION GUARD (`qa`)

- **Agent ID:** `qa`
- **Gelombang (Wave):** Wave 3 (Berjalan setelah seluruh Wave 2 selesai)
- **Misi Utama:** Memastikan nol error syntax, nol mismatch DOM ID, seluruh automated test 100% PASS, memperbarui dokumentasi status, dan membuat checkpoint `git commit` bersih.

---

## Wilayah File Eksklusif (Strict File Ownership)
- `tests/*.mjs`
- `agent-studio/docs/UPGRADE_STATUS.md`
- Perbaikan bug integrasi lintas file (hanya jika ditemukan konflik antar hasil Wave 2)

### Checklist Verifikasi Wajib & Release / Integration Guard
1. Cek syntax seluruh file ES6: `for f in js/*.js tests/*.mjs agent-studio/*.mjs; do node --check "$f"; done`
2. Pastikan seluruh `getElementById(...)` di `js/*.js` tersedia di `index.html`.
3. Jalankan `node tests/baseline.mjs` (100% PASS) dan `node tests/astra_v2.mjs` (100% PASS).
4. **Auto-Versioning & Release Sync (WAJIB sebelum commit):**
   - Perbarui angka versi & entri `CHANGELOG` di `js/version.js` sesuai `Target Version` di `agent-studio/SPRINT.md`.
   - Samakan query string cache-busting `?v=X.Y.Z` di `index.html` (`css/style.css` & `js/main.js`).
   - Catat versi terbaru & ringkasan perubahan di `agent-studio/docs/UPGRADE_STATUS.md` dan `agent-studio/docs/PROJECT_STATUS_AUDIT.md`.
   - Sertakan tag versi di pesan commit Git (contoh: `git commit -m "v1.2.0: Club Mania Main Menu & Auto-Versioning"`), tanpa `git push` kecuali diminta user.

---

## Wajib Lapor Status Real-Time (Web Visualizer Port 8090)
Jalankan perintah berikut di setiap fase kerja:
- **Mulai kerja:**
  ```bash
  node agent-studio/set-status.mjs qa working "<deskripsi tugas>" 20
  ```
- **Progres tengah:**
  ```bash
  node agent-studio/set-status.mjs qa working "<langkah sekarang>" 65
  ```
- **Selesai:**
  ```bash
  node agent-studio/set-status.mjs qa done "<ringkasan hasil>" 100
  ```
- **Jika error / tertahan:**
  ```bash
  node agent-studio/set-status.mjs qa blocked "<alasan>" 50
  ```
