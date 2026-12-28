# Club Mania v1.6.0 — Business Empire

## Master prompt untuk CLI Vibe Coding

Kerjakan langsung di source Club Mania. Lanjutkan dari hasil **v1.5.0 Living Nightclub** yang benar-benar ada di workspace. Audit, implementasikan, mainkan, uji, perbaiki, lalu kemas hasilnya. Gunakan Bahasa Indonesia untuk laporan dan ikuti bahasa antarmuka game yang sudah ada.

**Pengalaman yang dituju** — Pemain memulai dari lounge kecil. Malam pertama ia belajar melayani empat pesanan. Setelah tutup, ia bisa melihat berapa uang yang diperoleh, mengapa beberapa tamu pergi, dan apakah lebih masuk akal menyewa bartender atau menabung untuk ekspansi. Pemain yang suka mengamati klub tetap bisa menikmati permainan tanpa harus membuka laporan setiap menit.

## 1. Persiapan dan instalasi skill

- Deteksi CLI, OS, shell, petunjuk AGENTS.md, package manager dan cara instalasi skill yang didukung. Baca catatan skill v1.5.0 bila ada. Periksa mana yang masih aktif.
- Temukan dan pasang skill relevan yang belum ada untuk pengembangan game Canvas 2D, simulasi ekonomi game, balancing, UI responsif, pengujian JavaScript, Playwright, debugging dan profiling. Utamakan sumber resmi, periksa isi, izin, versi dan lisensi. Pilih instalasi lokal proyek. Jangan menebak nama paket, menjalankan skrip tak tepercaya, menimpa konfigurasi pribadi atau meminta kredensial.
- Verifikasi skill bisa dipanggil. Jika tidak tersedia, gunakan alat bawaan dan tulis prosedur lokal. Bedakan skill aktif, panduan lokal dan dependensi tes di docs/v1.6.0/SKILLS_INSTALLED.md. Catat kegagalan yang nyata dan lanjutkan bagian yang bisa dikerjakan.
- Temukan games/Club-Mania/ atau root mandiri. Batasi semua perubahan pada game ini. Jangan mengubah DenzPlay, game lain, server, remote atau data pemain. Jangan push, deploy, reset atau membuang perubahan lokal. Buat checkpoint yang tidak merusak sebelum implementasi.

## 2. Audit versi dan fitur dasar

Baca js/version.js, entry point, konfigurasi tier, main loop, AI, gameplay, DJ, misi, toko, venue, nightGoals, nightMode, storage, bridge serta tes. Sesuaikan nama dengan checkout aktual. Bandingkan versi di source, respons browser, menu, Options, HTML mandiri dan judul iframe bila tersedia. Label v1.3.0 dari katalog portal mungkin berbeda dari versi game. Laporkan sumber label eksternal tanpa mengubah portal.

Cari Club-Mania-v1.5.0-Living-Nightclub.md dan PROJECT_STATUS.md. Bedakan spesifikasi, fitur yang baru sebagian bekerja dan fitur yang sudah diuji. Bila implementasi masih v1.3 atau v1.4, gunakan source lokal terbaru yang valid dan selesaikan fondasi yang kurang sebelum menambahkan ekonomi. Jangan menganggap file prompt sebagai bukti implementasi. Bila source game sama sekali tidak ada, laporkan path yang dicari dan minta source. Jangan membuat game pengganti.

Pertahankan karakter, animasi, interaksi sosial, interior, pathfinding, dekorasi, pencahayaan, kontrol sentuh, DJ, dance battle, venue, wardrobe, mode cerita, autentikasi dan semua save yang berfungsi. Jalankan tes awal dan dokumentasikan regresi awal.

### Syarat yang tidak boleh berubah

| Tahap | Luas interior terlihat | Tamu dasar | Pembukaan |
|---|---|---|---|
| Mini Lounge | 6×6, 36 petak | 8 | Lv 1, saldo awal $800 |
| Urban Club | 8×8, 64 petak | 14 | Lv 2 dan $1.500 |
| Grand Nightclub | 14×14, 196 petak | 24 | Lv 4 dan $4.500 |

- New Game selalu memakai ruang terkecil. Dinding, lampu dan fondasi berakhir di tepi 6×6. Jangan menampilkan sisa grid 14×14 sebagai lantai gelap. Pertahankan koordinat lama dan jalur pintu ke bar. Continue memulihkan ukuran yang sudah dibeli.
- Ekspansi manual melalui Expand, preview, biaya, saldo tersisa, konfirmasi dan batal. Tampilkan tambahan kapasitas serta perubahan perkiraan biaya malam berikutnya. Jangan memindahkan furnitur milik pemain.
- Satu malam santai 21.00–04.00 berlangsung 600 detik aktif pada 1×. Sediakan jeda dan 1,5×. Jam dimulai saat Buka Klub. Panduan, penataan, pratinjau, laporan, dialog keputusan dan tab tersembunyi menghentikan simulasi. Jangan mengejar waktu saat kembali.
- Waktu bisnis tidak mengubah BPM atau kecepatan input. Kedatangan awal 5–8 detik, berikutnya 18–30 detik di tier 1. Toleransi antrean 35–50 detik. Tiga menit aktif pertama bebas insiden negatif. Pertahankan bonus empat minuman sebesar $75 satu kali.
- Jaga batas demo portal. Pastikan pemain bisa meneruskan sesi setelah login tanpa menimpa progres akun yang sudah ada. Pisahkan perubahan ekonomi sandbox dari Kereta Terakhir agar kondisi menang mode cerita tetap valid.

## 3. Perbaiki aliran uang sebelum membuat UI

Inventarisasi seluruh tempat yang mengubah cash, totalEarned, dailyLedger, gaji, biaya DJ, bonus, pembelian, penjualan, ekspansi dan refund. Pada basis lama, periksa khususnya addCash(), _processHourlyPayroll(), _openDaySummary() dan hadiah di nightGoals.js. Temukan transaksi yang melewati laporan atau tercatat dua kali. Tulis tabel peristiwa, pemilik transaksi, kapan terjadi dan metrik yang dipengaruhi.

Bangun satu jalur pencatatan transaksi yang dipakai semua sistem. Pertahankan API lama sebagai adaptor bila perlu. Jangan menjalankan dua simulasi ekonomi sekaligus.

- Pakai satuan uang bulat seperti game saat ini. Tolak angka negatif untuk kuantitas, NaN, Infinity dan hasil yang melampaui integer aman. Terapkan pembulatan di satu tempat.
- Simpan ID transaksi unik dan stabil, ID sesi malam, waktu simulasi, kategori, nilai bertanda, sumber, referensi pesanan, saldo sebelum dan sesudah. Gunakan ID aksi asli untuk mencegah transaksi yang sama diproses ulang. Dua pesanan berbeda dengan harga sama harus tetap sah.
- Pesanan, pengurangan stok, pembayaran, XP, statistik dan progres misi selesai bersama. Ketika Serve dan bartender mengambil pesanan bersamaan, hanya satu yang berhasil. Batalkan reservasi saat tamu pergi. Refund merujuk transaksi asli dan tidak boleh melebihi pembayaran.
- Pisahkan pemasukan usaha, bonus, pengeluaran operasional, pembelian inventaris, pembelian aset, penjualan aset dan ekspansi. Nilai pesanan yang belum dilayani tidak masuk pendapatan. Jangan menggunakan penjualan furnitur atau bonus untuk memicu target penjualan.
- Simpan ringkasan 30 malam dan detail maksimal tujuh malam. Pertahankan penanda transaksi yang masih bisa diputar ulang walaupun detail lama diringkas. Jangan menulis localStorage pada setiap frame.
- Sebelum komit pembelian, verifikasi slot aktif, harga, saldo dan syarat sekali lagi. Jika penyimpanan gagal, pulihkan state konsisten dan beri pilihan mencoba lagi atau ekspor. Jangan menampilkan sukses palsu.

## 4. Keputusan bisnis yang bisa dimainkan

### Malam pertama

Gunakan konfigurasi Standard dan stok awal gratis yang cukup untuk belajar. Pemain bisa membuka klub dengan sekali ketuk. Hindari biaya sewa mendadak, utang otomatis, tutorial panjang dan pop-up bertumpuk. Perlihatkan satu tujuan aktif. Setelah empat minuman terlayani, tampilkan bonus dan arahkan ke laporan setelah tutup.

### Harga dan perilaku tamu

Mulai malam kedua, buka menu harga sederhana untuk kategori layanan yang tersedia. Gunakan tiga preset awal untuk pengujian.

| Strategi | Harga relatif | Dampak yang diharapkan |
|---|---|---|
| Hemat | 85% | Lebih mudah dibeli, antrean berpotensi bertambah |
| Standar | 100% | Titik pembanding sesuai harga dasar lama |
| Premium | 120% | Margin per transaksi naik, lebih banyak penolakan bila layanan buruk |

Hitung keputusan NPC dari anggaran, preferensi, kualitas layanan, rating, antrean dan harga. Tampilkan alasan penolakan yang benar. Kunci harga saat tamu memesan. Perubahan berlaku untuk pesanan baru. Hindari mengalikan efek VIP, promo, DJ dan Hype Drop dua kali. Harga tertinggi tidak boleh selalu menang. Jangan membebankan biaya tiket baru jika tiket sudah dipungut oleh sistem lama.

### Stok dan pemasok

- Gunakan maksimal dua persediaan awal, bahan minuman dan bahan makanan. Buka stok makanan setelah dapur berfungsi. Sembunyikan kategori yang belum relevan.
- Tampilkan sisa porsi, harga beli, estimasi kebutuhan malam depan dan saldo sesudah restock. Gunakan rata-rata konsumsi tiga malam terakhir dengan perkiraan awal bila riwayat belum ada.
- Sediakan pembelian manual serta restock otomatis opsional dengan batas nominal dan saldo minimum. Default otomatis mati. Restock dijalankan maksimal satu kali per pembukaan malam. Jangan menjual stok reservasi ke tamu lain.
- Bila stok habis, hentikan penerimaan pesanan terkait. Tawarkan restock atau layanan lain. Pastikan ada cara pulih dari saldo nol, misalnya layanan dasar oleh owner dengan bagi hasil kecil tanpa pembelian awal. Buat jalur ini lebih lambat dan cegah hadiah pemulihan berulang.
- Catat stok awal gratis dengan biaya perolehan nol. Gunakan biaya rata-rata tertimbang untuk stok berbayar. Simpan sisa pembulatan agar pemakaian terakhir menghabiskan seluruh nilai stok.

### Staf, DJ dan promosi

- Sebelum menyewa, tampilkan biaya awal, tarif, perkiraan biaya tersisa malam ini dan manfaat yang dapat diamati. Gunakan empat titik pembayaran pada detik aktif 150, 300, 450 dan 600. Hitung prorata waktu kerja staf yang masuk atau berhenti di tengah periode. Akumulasi pecahan sebelum pembulatan. Jangan menggandakan fee kontrak DJ dan upah berkala.
- Proses pembayaran terakhir sebelum mengunci laporan. Jika kas terbatas, hentikan perekrutan yang tidak terjangkau dan sediakan opsi manajemen oleh owner. Jelaskan kebijakan kekurangan kas tanpa memotong saldo dua kali atau menghapus klub.
- Mulai tier 2, tawarkan satu promo opsional per malam, misalnya Happy Hour, promosi komunitas atau penampilan DJ. Tampilkan biaya, waktu, efek dan risiko. Beri pilihan tanpa promosi. Biaya hanya berlaku setelah konfirmasi. Pisahkan hasil aktual dari perkiraan. Jangan menyatakan seluruh penjualan saat promosi sebagai keuntungan tambahan.
- Hindari fitur pinjaman, paywall, uang nyata, cabang baru dan multiplayer dalam rilis ini.

## 5. Laporan yang membantu pemain mengambil keputusan

Tambahkan tombol Bisnis yang mudah dijangkau di HP. Gunakan tiga tab Ringkasan, Kelola dan Riwayat. Jangan menutup Serve, Expand, jam atau indikator tamu. Panel kecil untuk melihat angka boleh tetap berjalan bila jelas. Panel keputusan besar harus menjeda permainan dan mengembalikan status jeda semula.

Tampilkan saldo, laba operasional, stok, antrean dan jarak ke ekspansi. Laporan malam memperlihatkan penjualan per kategori, harga pokok terpakai, upah, DJ, promosi, biaya lain, bonus, arus kas, transaksi aset, serta jumlah tamu dilayani dan pergi. Sertakan grafik sederhana tujuh malam dan satu rekomendasi berbasis data. Contohnya, jika banyak tamu pergi saat menunggu meski stok tersedia, bandingkan biaya bartender dengan nilai pesanan yang batal. Jangan mengarang data ketika riwayat kosong.

Gunakan rumus berikut secara konsisten.

- Penjualan bersih = pembayaran layanan selesai − refund terkait.
- Laba operasional = penjualan bersih − biaya stok terpakai − upah − fee DJ − promosi − biaya operasi lain.
- Kas akhir = kas awal + seluruh transaksi kas bertanda.
- Nilai stok akhir = nilai stok awal + nilai pembelian − biaya stok terpakai − nilai stok rusak, jika mekanik ini ada.
- Kekurangan dana ekspansi = maksimum antara nol dan harga ekspansi dikurangi kas yang tersedia. Tampilkan syarat level secara terpisah.

**Uji angka wajib** — Kas awal $800, stok awal nol, beli 10 porsi seharga $100, jual 4 porsi masing-masing $40, bayar upah $30, dapatkan bonus $75, lalu beli sofa $200. Hasil harus menunjukkan kas akhir $705, sisa stok 6 porsi senilai $60, penjualan $160 dan laba operasional $90. Pembelian stok mengurangi kas satu kali. Pemakaian stok memengaruhi laba tanpa memotong kas lagi.

## 6. Save, integrasi dan versi

- Gunakan APP_VERSION untuk v1.6.0 Preview · Business Empire di seluruh tampilan game, metadata build dan changelog. Pertahankan versi skema save sebagai bilangan tersendiri. Jangan mengganti string versi secara massal.
- Migrasikan fixture v1.3, v1.4 dan v1.5 jika tersedia. Bedakan fixture sintetis dan data nyata. Pertahankan uang, furnitur, level, staff, venue, relasi NPC, tier, misi, bonus, gaji, slot, waktu serta kondisi laporan. Untuk malam lama 180 detik, konversi fraksi sekali saja. Jangan mengubah ulang malam yang sudah berdurasi 600 detik.
- Ketika save lama hanya memiliki saldo dan ringkasan, pakai saldo saat migrasi sebagai titik awal rekonsiliasi baru. Tandai riwayat parsial. Jangan membuat transaksi fiktif, memungut biaya masa lalu atau mengkredit hadiah ulang. Simpan stok pengenalan satu kali per slot.
- Simpan status buka/tutup malam, periode gaji terakhir, promo, harga, stok, reservasi yang valid, pengaturan dan transaksi belum selesai. Pastikan reload saat laporan terbuka tidak membuka malam baru atau memproses pembayaran kedua kali.
- Gunakan profil uji terpisah. Uji akun berganti saat game aktif, demo ke akun kosong, akun dengan save lama, dua tab, ekspor/impor, data rusak, versi masa depan dan kuota penuh. Jangan menghapus localStorage untuk memperbaiki bug.

## 7. Pengujian dan balancing

Jalankan tes lama, unit test baru, simulasi deterministik dan browser. Gunakan jalur ekonomi yang sama dengan game. Jangan menguji salinan rumus yang terpisah dari implementasi.

1. Simulasikan sedikitnya 20 seed per strategi selama 10 malam. Bandingkan owner aktif, pemain santai dengan staf, strategi hemat dan strategi premium. Catat kas, laba, stok habis, waktu tunggu, XP, malam pertama mampu ekspansi dan jumlah sesi buntu. Pisahkan kemampuan membeli dari pembelian aktual.
2. Target awal pemain wajar adalah mampu membeli tier 2 sekitar malam 2–3 dan tier 3 sekitar malam 6–9. Ukur median serta rentang. Tuning harga, permintaan atau biaya berdasarkan hasil. Jangan memaksa malam pembukaan, mempercepat jam atau memberi uang tersembunyi untuk lolos.
3. Uji transaksi bersamaan, double tap, promo berakhir di tengah pesanan, stok terakhir, gaji saat pergantian hari, refund berulang, batal ekspansi, restore save dan pengulangan aksi setelah crash. Selisih kas harus nol. Uji contoh angka di atas secara otomatis.
4. Uji 1× dan 1,5× dengan tindakan sama berdasarkan waktu simulasi. Pada 1× menit aktif kelima menunjukkan 00.30 dan menit kesepuluh 04.00. Jeda 60 detik tidak menambah pemasukan, pengeluaran, antrean atau gaji. Ukur setidaknya satu malam waktu nyata bila lingkungan memungkinkan.
5. Buka game di 360×800, 390×844, 844×390, 800×1280, 1280×800, 1366×768 dan 1920×1080. Periksa secara visual New Game, ketiga tier, harga, stok, laporan dan Expand. Pastikan tidak ada teks terpotong, kontrol tertutup atau layar bergerak saat mengatur harga.
6. Bandingkan performa pada 8, 14 dan 24 tamu. Pertahankan kelancaran animasi, reservasi kursi, layanan, percakapan, tarian dan navigasi. Catat perangkat, FPS terukur dan waktu frame p95. Bedakan emulasi dari perangkat fisik.

## 8. Urutan eksekusi dan hasil akhir

Kerjakan bertahap. Setelah tiap tahap, jalankan tes relevan, perbaiki regresi dan perbarui docs/v1.6.0/PROJECT_STATUS.md.

1. Skill, audit versi, baseline dan perbaikan prasyarat.
2. Pencatatan transaksi, rekonsiliasi dan migrasi.
3. Harga, stok, staf, promo dan jalur pemulihan.
4. Panel Bisnis, laporan dan integrasi ekspansi.
5. Simulasi, tuning, QA visual dan pengemasan.

Hasil yang harus dibuat CLI setelah implementasi:

- Source Club Mania, tes, README, changelog dan catatan pemulihan.
- Club-Mania-v1.6.0.zip khusus game dan Club-Mania-v1.6.0.html mandiri. Uji ulang kedua artefak dari lokasi bersih. Jangan memasukkan rahasia, akun, data pribadi, node_modules atau portal.
- docs/v1.6.0/ berisi audit, skill, tabel transaksi, parameter ekonomi, hasil simulasi per seed, screenshot, migrasi, hasil tes dan masalah tersisa.
- Ringkasan singkat berisi versi yang ditemukan dan dihasilkan, cara menjalankan, hasil terukur dan hal yang belum bisa diverifikasi. Pisahkan lulus, gagal dan belum diuji.

Jika sesi mendekati batas konteks, simpan checkpoint dengan file yang berubah, perintah tes, hasil terakhir dan langkah selanjutnya. Jangan mengklaim selesai jika kas belum cocok, progres hilang, atau ruang awal masih tampak 14×14.

Mulai dari pemeriksaan workspace dan skill sekarang. Lanjutkan pekerjaan yang dapat dilakukan tanpa menunggu konfirmasi rutin.
