# Fase 7 • Perilaku NPC dan kehidupan sosial

## Prompt implementasi

Mulai dari satu malam yang mempertemukan tiga pelanggan tetap. Nara menyukai house dan datang bersama teman, Bayu mencari sofa selepas kerja, Sela memperhatikan kebersihan serta waktu tunggu makanan. Simpan satu pengalaman spesifik per kunjungan dengan venueId, penyebab, nilai terukur dan dampak pada keputusan berikut. Ulasan harus berasal dari kejadian nyata. Contoh Sela mengatakan “Aku menunggu 42 detik kemarin” hanya jika catatan mendukung.

### Kepribadian

| Tipe | Perilaku yang bisa dilihat | Respons pemain |
|---|---|---|
| Party Animal | Langsung mencari dance floor | Tambah ruang dansa |
| Introvert | Duduk dan mengamati sebelum ikut | Siapkan lounge |
| Influencer | Mencari spot foto dan siaran langsung | Atur dekorasi |
| Food Lover | Membandingkan menu dan antrean | Tingkatkan servis |
| Big Spender | Memilih layanan premium sesuai budget | Sediakan meja VIP |
| Music Critic | Menilai transisi genre | Perbaiki urutan set |
| Social Butterfly | Menyapa dan memperkenalkan teman | Sediakan ruang grup |
| Loyal Customer | Mengingat kunjungan dan mengajak teman | Pertahankan mutu |
| Dance Master | Menawarkan dance battle | Terima atau tunda |
| Photographer | Memburu momen langka | Ciptakan momen panggung |

Pisahkan personality dari tier pengeluaran, status VIP, budget, stamina, hunger, thirst, patience dan mood. Singkirkan tujuan yang tak terjangkau atau terlalu mahal sebelum memberi skor. Mulai dengan 35% kebutuhan, 25% preferensi, 20% kecocokan harga, 20% kenyamanan, lalu kurangi biaya perjalanan dan antrean. Normalisasi input 0–1, beri cooldown agar NPC tidak bolak-balik. Inspector tekan lama menjelaskan alasan pilihannya. Pertahankan prioritas tap pelayanan.

### Grup dan hubungan

Buat groupId, leaderId, daftar anggota dan toleransi menunggu. Pasangan bisa duduk bersama, bertukar kontak fiktif, berdansa, berfoto dan kembali sebagai rombongan. Anggota yang kecewa bisa mengajak sebagian grup pulang. Hindari satu pelanggan otomatis mengosongkan klub.

Kembangkan hubungan artis per ID fiktif. Stranger berkunjung acak, Acquaintance membuka selfie, Friend kembali lebih sering, Close Friend membawa grup, Ambassador mempromosikan klub, Partner mengadakan event. Pertahankan selfie dan koleksi lama. Jangan mengunci kembali fitur yang sudah dimiliki pemain.

### Pelayanan dan insiden

Terapkan reservasi kursi, antrean FIFO per station dan orderId unik. Alur queued → assigned → preparing → carrying → delivered → settled atau cancelled. Validasi UID, jarak dan status sebelum pembayaran. Lepaskan semua relasi saat meja berubah atau tamu pergi. Tambah cleaner dengan animasi lap dan sistem antrean noda. Tetap sediakan tap bersih manual. Jangan bayar dua kali saat cleaner dan pemain menyelesaikan noda bersamaan.

Buat tabel insiden berisi trigger, indikator, pilihan, batas waktu, fallback dan konsekuensi. Isi dengan DJ terlambat, speaker bermasalah, bartender kewalahan, kehilangan barang, privasi artis, ulang tahun, lantai terlalu padat, permintaan genre, live streaming dan klub pesaing. Aktifkan hanya ketika sistem pendukung siap. Satu insiden besar aktif pada satu waktu.

NPC dapat merekam DJ, menyalakan flashlight saat drop, selfie, memotret makanan, mengecek pesan dan posting sosial simulasi. Gunakan pose tangan dan ponsel sesuai arah. Hindari aktivitas telepon saat membawa nampan, sakit atau sedang dikawal.

### Syarat lulus

Uji dua malam dengan seed sama dan keputusan pelayanan berbeda. Tunjukkan perubahan ulasan dan kunjungan ulang. Uji penjualan meja saat delivery, dua staf berebut order, grup kehilangan kursi, rute buntu, cleaner bersamaan tap dan jam pause. Tidak ada NPC teleport, pembayaran ganda atau referensi UID usang.
