# Fase 14 • Teman dan multiplayer asinkron

## Prompt implementasi

Mulai dari dua akun uji yang bisa berteman dan mengunjungi klub berdasarkan snapshot yang sudah dipublikasikan pemilik. Tidak perlu simulasi real-time bersama pada tahap awal. Ambil hanya profil publik, layout, avatar dan koreografi yang diizinkan. Jangan membagikan email, token, data pembayaran atau isi save privat.

| Fitur | Perilaku dan batas |
|---|---|
| Visit Friend | Tur read-only, tidak mengubah kas atau layout tuan rumah |
| Like Club | Satu like aktif per pasangan pemain dan venue |
| Guest Book | Pesan pendek dengan report, hapus, mute dan block |
| Friend Avatar | Avatar teman menjadi NPC hanya dengan izin |
| Gift System | Item yang diizinkan saja, ledger dua sisi dan batas harian |
| DJ Exchange | Kontrak pinjam berversi dengan masa berlaku dan pengembalian |
| Club Battle | Bandingkan hasil tantangan dengan aturan dan periode sama |
| Weekly Ranking | Skor mingguan dan bulanan tervalidasi server |
| Dance Challenge | Bagikan urutan moveId dan target skor tanpa mentransfer hak item |
| Club Union | Grup dengan undangan, peran, keluar dan misi bersama |

Definisikan privasi privat, teman dan publik. Beri pilihan untuk menonaktifkan kunjungan serta menarik snapshot. Gunakan validasi server untuk kepemilikan, batas, izin per akun dan skor. Bersihkan tampilan konten teks pemain. Tentukan tie-break konsisten dan arsipkan hasil leaderboard setelah periode berakhir.

### Syarat lulus

Uji akun A, B dan C. A dan B berteman, C tidak. Verifikasi akses sesuai privasi, blokir setelah publikasi, kunjungan ketika pemilik offline, kirim gift ganda, percobaan hadiah Limited, DJ dipinjam dua kali, undangan kedaluwarsa, rename koreografi dan refresh papan skor. Tidak ada duplikasi atau mutasi state tuan rumah akibat kunjungan.
