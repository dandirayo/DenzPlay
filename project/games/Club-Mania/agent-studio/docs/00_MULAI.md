# Nightclub City Web • Astra V2

Paket spesifikasi dan prompt pengembangan Fase 6.1–15 untuk tablet Samsung, Termux dan coding agent. Basis dokumen adalah source versi 25 Desember 2026 dengan referensi commit audit 444bc33. Gunakan urutan baru ini untuk pekerjaan setelah Fase 6. Jangan menjalankan dua roadmap yang nomor fasenya berbeda secara bersamaan.

**Status.** Fase 6 dan fitur sosial awal sudah ada pada source referensi. Patch sudut Famous Board ada di arsip game Nightclub-Famous-Fix.zip yang diberikan terpisah. Pengecekan visual tablet masih diperlukan. Fase 7–15 di sini merupakan desain dan instruksi implementasi. ZIP dokumentasi ini tidak mengubah kode, akun, database atau save pemain.

## Cara pakai

Ekstrak folder ASTRA_V2 sejajar dengan index.html di dalam repo. Gunakan file MASTER_LENGKAP.md bila ingin mengirim satu dokumen ke agen. Isinya menggabungkan aturan, seluruh fase dan QA. Kalau konteks agen terbatas, gunakan 01_MASTER_PROMPT.md bersama satu dokumen fase dan 16_QA.md.

Sebelum menjalankan agen, buka game lewat browser, profil dan alamat yang biasa dipakai. Lakukan Save Now dan Export Save. Simpan JSON di luar folder web. ZIP source tidak menyimpan localStorage browser.

```bash
cd /storage/emulated/0/AntigravityCLI/games/nightclub-city-web
ls index.html js/engine.js tests/baseline.mjs ASTRA_V2
node tests/baseline.mjs
```

Gunakan path aktual bila berbeda. Untuk menjalankan server uji lokal dari root proyek, gunakan perintah berikut bila port tersedia.

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Buka http://localhost:8080 di Firefox bila itu origin lama. Jangan mengganti hostname atau port saat mencari progres lama. Gunakan profil terpisah untuk uji destruktif.

## Prompt pertama

> Baca ASTRA_V2/01_MASTER_PROMPT.md, ASTRA_V2/06_1_FAMOUS_BOARD.md, ASTRA_V2/07_NPC.md dan ASTRA_V2/16_QA.md. Periksa source dan checkpoint saat ini. Verifikasi Fase 6.1 dan terapkan koreksi hanya jika diperlukan. Lanjutkan implementasi Fase 7 sampai dapat dimainkan dan dites. Jangan mengulang fitur yang sudah berfungsi. Catat perubahan, bukti tes dan langkah berikutnya dalam docs/UPGRADE_STATUS.md.

## Prompt semua fase

> Baca ASTRA_V2/MASTER_LENGKAP.md. Implementasikan secara berurutan dari fase terawal yang belum lulus. Kerjakan langsung pada repo, jaga data pengguna, dan uji setiap fase. Lanjutkan pekerjaan lokal yang aman selama konteks memungkinkan. Jangan melakukan deployment, pembelian, atau perubahan produksi. Bila konfigurasi eksternal belum tersedia, buat jalur uji terisolasi dan catat bagian yang belum terverifikasi.

## Prompt lanjutan

> Baca docs/UPGRADE_STATUS.md, ASTRA_V2/01_MASTER_PROMPT.md, dokumen fase yang belum selesai dan ASTRA_V2/16_QA.md. Periksa diff terbaru dan jalankan ulang tes relevan. Perbaiki kegagalan lalu lanjutkan dari checkpoint, tanpa reset atau menimpa perubahan yang sudah benar.

## Daftar dokumen

- [Seluruh prompt dan QA dalam satu file](MASTER_LENGKAP.md)
- [Master prompt • Social Nightclub Tycoon](01_MASTER_PROMPT.md)
- [Fase 6.1 • Famous Board dan keselarasan visual](06_1_FAMOUS_BOARD.md)
- [Fase 7 • Perilaku NPC dan kehidupan sosial](07_NPC.md)
- [Fase 8 • DJ profesional, skill dan ultimate](08_DJ.md)
- [Fase 9 • Dance Collection, Follow My Dance dan battle](09_DANCE.md)
- [Fase 10 • Lingkungan, furnitur dan karakter](10_ART.md)
- [Fase 11 • Bisnis dan ekspansi venue](11_VENUE.md)
- [Fase 12 • Google Login, VPS dan cloud save](12_ACCOUNT.md)
- [Fase 13 • Daily login dan Weekly Exclusive Event](13_EVENTS.md)
- [Fase 14 • Teman dan multiplayer asinkron](14_SOCIAL.md)
- [Fase 15 • Optimasi, balancing dan persiapan rilis](15_RELEASE.md)
- [Checklist QA dan checkpoint](16_QA.md)
