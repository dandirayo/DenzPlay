# Fase 13 • Daily login dan Weekly Exclusive Event

## Prompt implementasi

Pisahkan event kalender akun dari empat event gameplay lokal 30 detik dan Viral Boost. Rancangan awal memakai zona Asia/Jakarta, satu tema per minggu dengan dua kesempatan bermain. Jumat malam adalah malam Sabtu dan Minggu malam adalah malam Senin. Kedua sesi mulai 19.00 WIB dan berakhir tepat 00.00 hari berikutnya, sehingga pukul 23.59 masih termasuk. Gunakan interval awal inklusif dan akhir eksklusif. Jadwal dapat diubah dari konfigurasi server.

### Hadiah harian

| Hari klaim | Hadiah |
|---:|---|
| 1 | $500 |
| 2 | 200 XP |
| 3 | Mystery Furniture Box |
| 4 | $2.000 |
| 5 | Random Dance Emote |
| 6 | DJ Training Ticket |
| 7 | Exclusive Accessory Box |

Maksimal satu klaim per tanggal WIB per akun. Hari terlewat tidak menghapus progres. Setelah ketujuh, mulai siklus berikutnya pada hari klaim selanjutnya. Rotasi katalog bulanan boleh berubah tanpa menghapus koleksi. Daily box tidak boleh menjatuhkan item Limited milik event. Tampilkan isi pool, mekanisme duplikat dan peluang sebelum klaim.

### Kalender delapan minggu

| Minggu | Tema | Contoh tantangan | Hadiah Limited |
|---:|---|---|---|
| 1 | Cyber Neon Festival | Ajak 5 penari ikut serentak | Animated LED Glasses |
| 2 | Golden Midnight | Layani 3 grup tanpa komplain | Golden Crown |
| 3 | Retro Disco Night | Selesaikan koreografi 3 gerakan | Animated Afro Hair |
| 4 | Galaxy Invasion | Ikuti set DJ tamu | Floating Galaxy Halo |
| 5 | Underground Rave | Pertahankan dua combo | Reactive Cyber Mask |
| 6 | Tropical Paradise | Layani tamu saat hujan | Animated Flower Necklace |
| 7 | Phantom Night | Temukan 3 penampakan di venue | Ghost Companion |
| 8 | Royal Celebrity Party | Selesaikan sesi foto tamu kehormatan | Diamond Wings |

Tentukan eventId stabil per edisi, dua sessionId, tanggal mulai aktual, syarat kelayakan dan itemId unik. Jangan mengulang hadiah Limited secara otomatis ketika kalender habis. Tampilkan Coming Soon hingga jadwal baru tersedia. Sediakan DJ tamu atau venue pinjaman bila tujuan mustahil dicapai pemain pemula.

### Klaim dan koleksi

Akumulasikan progress Jumat dan Minggu dengan eventId sama. Satu hadiah utama per akun per event. Jika pemain selesai Jumat, Minggu tetap bisa ikut untuk skor atau aktivitas biasa. Saat target tercapai di dalam sesi, berikan hadiah otomatis lewat satu transaksi server yang mencatat klaim dan kepemilikan. Permintaan ulang mengembalikan hasil sama. Setelah sesi tutup, pemain boleh melihat dan memakai hadiah yang sudah diperoleh. Tidak ada klaim baru di luar jendela, toko, hadiah acak, trade, gift atau impor lokal yang membuka Limited.

| Rarity | Identitas |
|---|---|
| Common | Putih, bentuk standar |
| Rare | Biru, detail khusus |
| Epic | Ungu, efek visual |
| Legendary | Emas, animasi khusus |
| Mythic | Merah, efek interaktif |
| Limited | Pelangi, emblem edisi event |

Tampilkan album dengan siluet terkunci, syarat, tanggal diperoleh, nama event, serta jumlah pemilik unik dari server. Sediakan label teks di samping warna. Pastikan aksesori mengikuti pivot karakter dan wardrobe empat arah. Benefit Limited diutamakan kosmetik agar pemain baru tetap kompetitif.

### Syarat lulus

Uji Jumat dan Minggu pukul 18.59.59, 19.00, 23.59.59 dan 00.00 berikutnya. Uji Sabtu siang, perubahan jam perangkat, pergantian bulan/tahun, pengguna beda zona, dua perangkat bersamaan, server restart, retry setelah timeout dan progres setengah pada Jumat. Hasil harus satu kepemilikan dan satu klaim. Pastikan hadiah tak muncul di hari lain lewat semua jalur pemberian item.
