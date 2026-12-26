# Fase 11 • Bisnis dan ekspansi venue

## Prompt implementasi

Saat snapshot awal pemain sudah mencapai level 12, saldo $195.060 dan kapasitas 25/25. Berikan tujuan investasi baru tanpa mengurangi saldo atau menghapus klub terdahulu. Tampilkan delapan tempat dalam peta progres. Gunakan ambang di bawah sebagai parameter awal, bukan hasil balancing final. Level membuka penawaran dan harga dibayar sekali setelah konfirmasi.

| Venue | Level | Harga | Kapasitas target | Tantangan |
|---|---:|---:|---:|---|
| Neon Pulse | 1 | Awal | 25 | Pelajari pelayanan dan DJ |
| Underground Station | 10 | $100.000 | 40 | Gelombang penumpang kereta |
| Tropical Beach Club | 20 | $500.000 | 60 | Area luar terganggu hujan |
| Skyline Rooftop | 30 | $1.500.000 | 80 | Batas kebisingan dan tuntutan VIP |
| Luxury Yacht | 40 | $5.000.000 | 100 | Persediaan selama perjalanan |
| Cyber District | 50 | $15.000.000 | 125 | Pengunjung cepat bosan pada genre sama |
| International Festival | 70 | $50.000.000 | 200 | Beberapa panggung dan pembagian staf |
| Orbital Nightclub | 100 | $150.000.000 | 300 | Animasi gravitasi rendah dan fasilitas khusus |

Pertahankan nama distrik dari rancangan lama sebagai latar cerita bila dipakai. Peron Senja menaungi Underground Station, Dermaga Kaca dapat menaungi Yacht dan Atap Arunika menaungi Rooftop. Bedakan distrik dan ID tempat usaha.

### Progres dan ekonomi

Simpan venueId, layout, kapasitas, staf, reputasi, kontrak, riwayat dan sesi lokal per tempat. Satu wallet pemain untuk semua tempat. Transaksi pembelian harus idempoten. Gunakan prompt konfirmasi dengan harga dan sisa saldo. Jangan menggandakan inventaris atau menggeser koordinat klub awal. Jangan mensimulasikan semua cabang secara penuh di latar.

Buat buku kas per malam yang memisahkan tiket, menu, tip, sponsor, stok, upah, promosi, refund, pembelian dan penjualan aset. Pisahkan laba operasi dari arus kas investasi. Saldo akhir harus sesuai seluruh transaksi. Tampilkan waktu tunggu, tamu batal, biaya dan satu tindakan perbaikan berdasarkan data. Jangan membebankan biaya shift baru ke sandbox lama tanpa pilihan. Sediakan pemulihan gratis saat kas habis.

Mulai dari satu cabang berikutnya yang bisa dimainkan. Uji grid 14, 16 dan 18 sebelum memperbesar. Periksa batas A*, pintu, kamera, ukuran tile serta akses meja. Target 200–300 NPC baru boleh diaktifkan sesudah benchmark. Untuk kapasitas besar pakai pembagian zona dan simulasi berfrekuensi rendah untuk agen di luar layar tanpa mengubah hasil transaksi.

### Syarat lulus

Dengan fixture level 12 dan $195.060, beli Underground Station satu kali. Saldo menjadi $95.060. Ulangi permintaan yang sama dan pastikan saldo tetap. Pindah ke Neon Pulse, verifikasi isi, reload dan kunjungi kedua tempat. Uji level kurang, saldo kurang, refund gagal dan dua klik cepat. Jalankan minimal 30 seed per strategi volume, dining dan DJ. Laporkan distribusi laba serta waktu menuju venue berikutnya.
