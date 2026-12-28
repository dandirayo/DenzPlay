# VERSION SYNC AUDIT & INSTALLATION GUIDE — Club Mania v1.7.0

## 1. Sumber Versi Tunggal (Single Source of Truth)
- **File:** `games/Club-Mania/js/version.js` (`APP_VERSION`: `semver = '1.7.0'`, `full = 'v1.7.0'`, `channel = 'Preview'`, `codename = 'Celebrity Lifestyle'`).
- **Perintah Sinkronisasi:** `node games/Club-Mania/scripts/sync-version.mjs --sync`
- **Perintah Pemeriksaan (tanpa menulis):** `node games/Club-Mania/scripts/sync-version.mjs --check`

## 2. File Portal & Game yang Diperbarui (Perbaikan P0 `/profile`)
1. `js/main.js` (Portal): menghapus literal `CLUB MANIA · v1.2.0` di `renderPlayerProgressHub()`, membaca versi rilis dinamis dari `gamesData.featured.version`, menampilkan riwayat penulis save secara terpisah tanpa memutasi save, memperbaiki fallback kapasitas Tier 1 (`0 / 8`), dan menampilkan chip **Fame & Artis** bila tersedia.
2. `js/games-data.js` (Portal): mengimpor langsung `APP_VERSION` dari `../games/Club-Mania/js/version.js` sehingga katalog dan kartu profil otomatis mengikuti satu sumber versi.
3. `manifest/games.json` (Portal): disinkronkan dari `1.2.0` → `1.7.0` via `sync-version.mjs`.
4. `shared/denzplay-bridge.js` (Portal/Game): memisahkan `schemaVersion` numerik (`2`) dari `gameVersion` semver (`"1.7.0"`), serta fallback kapasitas per tier (`8`/`14`/`24`).
5. `games/Club-Mania/js/celebritySystem.js`, `js/main.js`, `js/storage.js`, `js/version.js`, `index.html`: implementasi Celebrity Lifestyle (8 artis orisinal, Fame 0–100, 3 acara khusus, Famous Board 3 tab).

## 3. Panduan Pemasangan Paket Update (`DenzPlay-Club-Mania-v1.7.0-Update.zip`)
> **PENTING:** Mengganti folder `games/Club-Mania/` saja **tidak** memperbarui template `/profile` milik portal. Gunakan `DenzPlay-Club-Mania-v1.7.0-Update.zip` untuk memperbarui portal + game secara bersamaan.

1. **Backup:** salin `js/main.js`, `js/games-data.js`, `manifest/games.json`, `shared/denzplay-bridge.js`, dan `games/Club-Mania/`.
2. **Ekstrak:** ekstrak `DenzPlay-Club-Mania-v1.7.0-Update.zip` tepat di root repository `DenzPlay`.
3. **Verifikasi:** jalankan `node games/Club-Mania/scripts/sync-version.mjs --check`, lalu restart `node server.mjs` (port `8085`) jika perlu.
4. **Cek Profil:** buka `http://127.0.0.1:8085/profile` dan lakukan hard-refresh (`Ctrl+Shift+R`) — kartu progres harus menampilkan **`CLUB MANIA · v1.7.0`** sementara saldo dan progres save lama tetap utuh.
5. **Rollback:** kembalikan 5 target dari folder backup langkah 1.
