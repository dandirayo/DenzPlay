# Endless Runner — Lari Cahaya

Game 2D Endless Runner karya Dandi Prayogatama, bagian dari DenzGames. Karakter berlari otomatis melalui tiga rute sambil melompati lubang, melewati bayangan, dan mengumpulkan pecahan cahaya.

## Bermain

Jalankan `endlessrunner_standalone/endlessrunner_fileproject.exe` atau buka melalui launcher DenzGames. Tidak diperlukan Unity Editor untuk memainkan build Windows yang disertakan.

- `Space` atau tombol A gamepad: lompat (dapat lompat dua kali).
- `Shift` atau tombol X gamepad: dash singkat untuk menerobos musuh; lubang tetap harus dilompati. Dash memiliki jeda tiga detik.
- `Esc` atau tombol Cancel gamepad: jeda/lanjut. Tombol Jeda juga tersedia di HUD.
- Tabrakan musuh atau jatuh mengurangi satu nyawa. Malaikat cahaya mengangkat karakter ke tanah aman setelah jatuh. Permainan berakhir saat tiga nyawa habis.
- Menu utama menyediakan rute, empat skin yang langsung tersedia, cerita, dan pengaturan. Prolog tampil sebelum run pertama dan bisa diputar ulang melalui menu Cerita.

Skor, rekor per rute, total koin, pilihan skin, prolog yang sudah dilihat, dan pengaturan disimpan lokal melalui `PlayerPrefs`.

## Source dan build

Source Unity 2019.4.41f2 berada di `endlessrunner_fileproject/` dan salinannya di `endlessrunner_fileproject.zip`. Gameplay tambahan, musuh, ornamen, musik, dan menu dibuat saat runtime agar standalone lama dapat diperbarui tanpa mengedit aset build Unity secara manual.

Standalone Windows memakai Unity 2018.3.3f1. Versi 2.0.1 memulai menu melalui komponen karakter yang sudah ada di scene dan mempertahankan urutan field yang dibaca dari data scene lama.

Dari folder `DenzGames/project`, `.\scripts\build-endless-runner-standalone-code.ps1` mengompilasi DLL ke `artifacts/endless-runner-hotfix/`. Jalankan dengan `-Apply` untuk memasangnya pada standalone; skrip menyimpan salinan DLL asli di folder artefak sebelum pemasangan pertama. Lihat [SETUP_GUIDE.md](SETUP_GUIDE.md) untuk rincian dan batasan build.
