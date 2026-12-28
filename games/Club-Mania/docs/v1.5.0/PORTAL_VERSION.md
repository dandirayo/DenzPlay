# PORTAL VERSION AUDIT — Club Mania v1.5.0

**Tanggal Audit:** 2026-12-28  
**Prinsip Lingkup:** Portal DenzPlay **tidak dimodifikasi** dalam upgrade ini. Dokumen ini mencatat lokasi persis label versi lama di luar `games/Club-Mania/` agar tim portal dapat menyinkronkannya secara terpisah.

## 1. Sumber Versi di Dalam Game (`games/Club-Mania/`)
- **Single Source of Truth:** `games/Club-Mania/js/version.js` → `APP_VERSION` = **`v1.5.0 Preview`** (`Living Nightclub`).
- **Badge UI & Cache-Busting:** `index.html` memuat `css/style.css?v=1.5.0` dan `js/main.js?v=1.5.0`; Menu Utama, Options, dan Patch Notes disinkronkan langsung dari `APP_VERSION`.
- **Metadata Save DenzPlay:** `js/storage.js` mengirim `gameVersion: '1.5.0'` ke `DenzPlaySaveManager`.

## 2. Label Versi Lama di Portal DenzPlay (Belum Diubah)

| File Portal | Baris | Field / Konteks | Nilai Sekarang | Usulan Perubahan Minimum |
|---|---|---|---|---|
| `js/games-data.js` | `21` | `GAMES[0].version` (`id: 'club-mania'`) | `'v1.3.0'` | Ubah menjadi `'v1.5.0 Preview'` |
| `js/games-data.js` | `84` | `ROADMAP` summary | `'Club Mania v1.2.0 is playable...'` | Opsional: perbarui ke `'Club Mania v1.5.0 Preview...'` |
| `js/games-data.js` | `124` | `NEWS` entry `news-club-mania-120` | `'Club Mania v1.2.0: ...'` | Pertahankan sebagai arsip berita lama atau tambah entri baru v1.5.0 |

## 3. URL Verifikasi Build Baru
- **Lewat Portal DenzPlay:** `http://127.0.0.1:8085/games/Club-Mania/`
- **Standalone Server:** `http://127.0.0.1:8080/`
- **File Mandiri (tanpa server):** `games/Club-Mania/dist/Club-Mania-v1.5.0.html`

> Untuk memeriksa build baru dari browser dengan cache lama, lakukan hard-reload (`Ctrl+Shift+R` / tutup-buka tab) tanpa menghapus `localStorage` pemain.
