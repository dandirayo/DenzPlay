# Fase 9 • Dance Collection, Follow My Dance dan battle

## Prompt implementasi

Tambahkan menu Dance lewat avatar YOU atau panel aksi kontekstual. Jangan menambah kepadatan enam tombol dock tablet. Tampilkan pratinjau loop, persyaratan, equip, favorit dan empat slot gerakan cepat. Pertahankan Dance Combo lama saat beberapa NPC berbagi ubin.

| Gerakan | Pose utama | Buka |
|---|---|---|
| Basic Groove | Badan memantul dan ayunan tangan | Default |
| Shuffle | Kaki bergantian dan berat badan berpindah | Level 3 |
| Robot Dance | Siku patah dan berhenti di beat | Level 5 |
| Disco Point | Telunjuk diagonal dan pinggul berlawanan | Level 7 |
| Moon Slide | Langkah mundur dengan kaki tumpu | Level 10 |
| Breakdance | Turun, tumpu tangan, putar dan bangkit | Level 15 |
| Cyber Wave | Gelombang tangan dengan jejak neon | Event |
| Gravity Spin | Putaran dan hologram | Legendary |

Buat pose per ketukan untuk kepala, torso, bahu, siku, tangan, pinggul dan kaki. Gunakan interpolasi lokal dan kontak kaki. Periksa empat arah, kostum dan aksesori. Hindari mengayun seluruh sprite seperti papan. Pergerakan terjadi dalam batas ruang yang tersedia.

### Follow My Dance

Owner mencari dance tile yang terhubung. Jika tidak ada, beri alasan dan jangan mulai cooldown. NPC terdekat memperhatikan lalu bergabung berdasarkan selera, mood, stamina, ruang dan kedekatan dengan owner. Sebagian menonton, merekam atau tetap menari sendiri. Sebarkan ajakan bertahap per frasa dengan variasi timing kecil. Hanya hitung ID peserta unik aktif di chain yang sama.

| Peserta | Milestone |
|---:|---|
| 3 | Dance Combo |
| 5 | Crowd Favorite |
| 10 | Dance Leader |
| 15 | Viral Dance |
| 20+ | Mass Synchronization |

Jika semua penari yang memenuhi syarat ikut dan jumlahnya minimal tiga, kamera dapat sedikit menjauh, lampu berubah dan DJ merespons. Kembalikan kamera semula bila pemain tidak mengubahnya. Jangan memaksa tamu yang sedang dilayani. Batasi bonus satu kali per ambang per chain dan hindari pembayaran ganda dengan combo ubin.

### Koreografi dan Dance Battle

Pemain memilih hingga lima gerakan terbuka, misalnya Shuffle → Robot → Spin → Disco Point → Finishing Pose. Gunakan Spin sebagai transisi bebas atau substitusi gerakan terkunci yang jelas. Simpan nama, moveId, urutan dan durasi beat. Sediakan preview, edit, duplikat dan bagikan lewat fitur sosial setelah tersedia.

Dance Master menawarkan battle opsional. Penonton membentuk lingkaran tanpa menutup akses keluar. Gunakan empat zona tap, latihan singkat, jendela timing yang dapat dikalibrasi dan pola ritme orisinal. Pisahkan penilaian timing, variasi dan respons penonton. Tampilkan hasil, XP, reputasi dan peluang unlock. Menolak tantangan tidak menghentikan game.

### Syarat lulus

Uji 0, 3, 5, 10, 15, 20 dan 25 pengikut, owner meninggalkan area, battle dibatalkan, pause, rotasi layar, mute, dua kali tap dan wardrobe berganti. Pastikan tidak ada NPC dihitung dua kali. Rekam satu contoh dari ajakan sampai crowd kembali ke aktivitas normal.
