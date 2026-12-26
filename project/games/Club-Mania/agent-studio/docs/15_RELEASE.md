# Fase 15 • Optimasi, balancing dan persiapan rilis

## Prompt implementasi

Gunakan benchmark berulang, lalu optimalkan hambatan yang terukur. Uji di Firefox tablet Samsung dengan dan tanpa DeX bila perangkat tersedia. Catat ukuran viewport CSS, DPR aktual, versi browser, seed, kamera, mode daya dan status emulasi.

1. Uji 12, 25, 40 dan 80 tamu. Tambahkan 100, 125, 200 dan 300 secara bertahap hanya untuk venue yang mendukung. Uji dengan 25 furnitur, meja terisi, hujan, ultimate, viral dan partikel puncak. Pemanasan 15 detik, pengukuran 60 detik, tiga kali per skenario dan soak test 15 menit.
2. Laporkan median dan p95 frame time, FPS, waktu AI, render, pathfinding, cache serta tren memori jika tersedia. Target 60 FPS pada beban normal dan 30 FPS stabil saat padat. Jangan melabeli target sebagai hasil. Catat kapasitas stabil terakhir tiap perangkat.
3. Pisahkan cache statis dari gesture, pose, makanan dan beat. Terapkan batas memori, viewport culling, pooling, jadwal AI tersebar dan batas replan. Turunkan glow, pantulan, detail latar dan DPR sebelum mengubah kualitas simulasi. Uji hasil ekonomi seed tetap pada 30 dan 60 FPS.
4. Uji portrait, landscape, split screen, virtual keyboard, ukuran sempit, pinch, drag, pointercancel, modal, banner dan rotasi saat edit. Pertahankan tombol minimum 44 CSS px dengan target 48 bila muat. Pastikan alternatif input untuk aksi penting, mute, reduced motion dan label yang tidak bergantung warna.
5. Uji putus jaringan, restart server, pemulihan backup, migrasi save lama, konflik antarperangkat, klaim bersamaan dan rollback versi klien. Jangan mencampur tes dengan akun produksi.
6. Siapkan build lokal, changelog, panduan konfigurasi tanpa rahasia, daftar fitur yang dibatasi flag, matriks tes dan langkah rollback. Rilis publik hanya setelah ada instruksi pemilik.

### Kriteria rilis

Tidak ada bug kehilangan data, pembayaran ganda, klaim Limited di luar jadwal, bypass akses akun lain atau crash alur utama. Semua keterbatasan harus dicantumkan. Fitur online yang belum memiliki konfigurasi terverifikasi tetap nonaktif pada build produksi.
