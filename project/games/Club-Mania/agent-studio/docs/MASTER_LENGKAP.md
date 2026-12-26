# Master prompt • Social Nightclub Tycoon

Kerjakan langsung sebagai game engineer, simulation designer, technical artist Canvas 2D, developer backend dan QA. Gunakan bahasa Indonesia untuk laporan. Pertahankan bahasa UI yang sudah dipakai game. Tujuan utamanya membuat klub menarik ditonton selama lima menit tanpa input, lalu memberi pemain keputusan yang mengubah perilaku pengunjung secara nyata.

## Kontrak kerja

1. Baca instruksi repo, status Git bila tersedia, PROJECT_STATUS_AUDIT.md, docs/UPGRADE_STATUS.md dan source aktual. Bedakan temuan yang teruji, catatan audit dan usulan. Jangan checkout paksa commit lama, reset, hapus data, push atau deploy. Buat snapshot perubahan yang dapat dipulihkan di luar web root.
2. Inventaris skill, plugin, extension, browser dan profiler yang benar-benar ada. Gunakan nc-art, nc-crowd, nc-save dan nc-tablet bila tersedia dari kit sebelumnya. Tidak perlu menginstal plugin global. Jangan menampilkan rahasia atau menganggap akses Google/VPS tersedia.
3. Pertahankan client Vanilla HTML, CSS, ES modules, Canvas 2D dan Web Audio prosedural, tanpa CDN atau build wajib. Backend terpisah mulai Fase 12 boleh memakai pustaka server yang terawat. Gunakan desain, karakter, koreografi, suara dan aset orisinal.
4. Jalankan baseline sebelum dan sesudah patch. Buat satu alur lengkap per fitur dari input, validasi, perubahan state, animasi, reward, save sampai reload. Hindari tombol kosong. Saat tes gagal, reproduksi dan perbaiki sebelum menambah kompleksitas terkait.
5. Pertahankan nightclub_city_web_v1 dengan payload v2 sebagai jalur migrasi. Validasi dan cadangkan data sebelum commit. Jaga cash 0, layout kosong, totalEarned, level, XP, genre, UID, rotasi, avatar, wardrobe, staffCounts, misi dan klaim, stats, famousBoard, reviews, nightMode dan mute. Simpan ID stabil. Migrasi dua kali harus memberikan hasil sama. Versi lebih baru dibuka read-only. Impor rusak tidak boleh menimpa data valid.
6. Pertahankan 18 misi dengan tiga slot aktif, empat event lokal, Viral Boost, Dance Combo x2/x3, dining tanpa kitchen untuk duduk, SICK, OVERSTAYING, pelayanan manual, selfie, rating, mode sandbox serta Night Shift Kereta Terakhir. Pertahankan batas staf bartender/waiter/bouncer/promoter 6/6/5/5 kecuali ada keputusan balancing terdokumentasi.
7. Pisahkan jam simulasi lokal dari jadwal event akun. Pause membekukan simulasi. Perpindahan tab tidak menggandakan musik, reward atau spawn. Jadwal online mengikuti server. Pertahankan jalur offline untuk permainan lokal. Semua angka ekonomi, durasi skill dan kapasitas baru di paket ini merupakan target awal yang dapat disetel.
8. Gunakan file yang sudah ada sesuai tanggung jawabnya. Periksa ai.js, engine.js, transforms.js, assets.js, gameplay.js, catalog.js, events.js, audio.js, nightMode.js, main.js, storage.js dan pengujian. Pisahkan modul bila logika perlu diuji mandiri. Jangan menambahkan loop render kedua.

## Hasil wajib setiap fase

Kirim ringkasan fitur yang bisa dicoba, perubahan per file, perintah tes, hasil aktual, risiko, cara rollback dan tugas berikutnya. Simpan checkpoint. Jangan menandai fitur online aktif hanya karena mock lulus. Pisahkan bukti Node, browser emulasi dan tablet fisik. Bila tidak bisa mengakses perangkat, berikan skenario manual yang singkat.

---

# Fase 6.1 • Famous Board dan keselarasan visual

**Status awal.** Versi game dengan patch sudah menghitung slope sebesar 0,5. Source sebelum patch memakai 0,25. Enam tes Node lulus dan pengukuran transform pada konteks tiruan menghasilkan 0,5. Pemeriksaan visual Firefox Samsung masih terbuka.

## Prompt implementasi

Buka GameEngine._renderWalls di js/engine.js. Temukan w1 dan w2 dari gridToWorld pada dinding kanan. Bila kode sudah setara, pertahankan. Bila masih memakai nilai tetap, gunakan transform di bawah setelah ctx.save() dan ctx.translate(fMidX, fMidY).

```js
const wallSlope = (w2.y - w1.y) / (w2.x - w1.x);
ctx.transform(1, wallSlope, 0, 1, 0, 0);
```

Gunakan satu transform untuk bingkai, latar, judul dan jumlah kunjungan. Pertahankan ctx.restore(). Pada tile 68×34, papan selebar 72 unit harus turun 36 unit dari kiri ke kanan. Tepi vertikal tetap tegak. Jangan memutar seluruh kamera. Periksa posisi papan terhadap lampu, banner Viral dan DJ booth. Ukur lebar teks dengan measureText jika label panjang. Sesuaikan font atau lebar pelat hanya bila diperlukan.

## Syarat lulus

- Uji 0, 1, 5 dan 100 kunjungan, pan serta tiga tingkat zoom.
- Pastikan tepi atas dan bawah sejajar dengan strip tembok di portrait dan landscape. Ambil screenshot dengan banner aktif dan nonaktif.
- Pastikan menu NEON PULSE membuka Reviews & Selfies, Famous Board dan Stats & Boosts. Data lama tidak berubah.

---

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

---

# Fase 8 • DJ profesional, skill dan ultimate

## Prompt implementasi

Tambahkan profesi DJ melalui Staff dan DJ Deck. Pemain dapat melihat biaya kontrak, durasi shift, preferensi genre, skill, XP dan pratinjau animasi sebelum merekrut. Mulai dengan satu DJ aktif per booth dan satu pengendali audio utama per venue. Cegah dua sequencer bersamaan. Saat belum punya DJ, pertahankan opsi owner dan Hype Drop lama.

| DJ fiktif | Genre | Pasif awal | Ultimate dan efek |
|---|---|---|---|
| Raka | House | Happiness +10% | Crowd Harmony memulihkan mood grup yang menunggu |
| Vexa | Techno | Kecepatan animasi dansa +15% | Bass Overload memicu gelombang gerak pada bar berikutnya |
| Kairo | Hip-hop | Tip +15% | Money Rain memberi bonus tip terbatas untuk layanan sah |
| Luna | Electronic | Peluang viral +10% relatif | Cosmic Drop memicu koreografi kosmik 15 detik |
| Zenith | Progressive | Durasi combo +25% | Time Synchronization memperlebar jendela timing |
| Aurora | Multi-genre | Adaptasi transisi | Aurora Festival mengajak beberapa kelompok selera berbeda |

### Tubuh, booth dan audio

Tentukan approachTile, posisi berdiri di belakang mixer, facing, anchor kedua tangan, knob, fader dan headphone untuk rotasi 0–3. Gunakan transform yang sama dengan furnitur. Bila akses terhalang, sorot jalur dan jangan memalsukan kedatangan. Gambar bagian belakang console, badan DJ, permukaan mixer, tangan lalu bibir depan. Tampilkan gerak memakai headphone, memutar knob, menggeser fader, scratching, mengangkat tangan, memanggil crowd dan serah terima shift. Speaker merespons bass. DJ berdiri di turntable.

Gunakan audio engine yang sudah ada. Tambahkan varian ritmis orisinal untuk genre baru, pergantian layer di batas bar, transisi volume halus dan visual beat saat mute. Pastikan pergantian shift tidak menumpuk timer. Saat booth dijual, batalkan tugas dan pulihkan kontrol owner tanpa biaya baru.

### Karier dan ultimate

XP berasal dari keberhasilan combo, request musik terpenuhi dan partisipasi unik per frasa. Tiga cabang skill adalah Performance untuk Dance Combo dan Crowd Control, Popularity untuk Celebrity Attraction dan Viral Boost, serta Technical untuk Beat Matching dan Ultimate Cooldown. Selesaikan syarat cabang untuk membuka Signature Ultimate. Tampilkan efek sebelum dan sesudah upgrade.

Gauge 0–100 hanya naik dari tindakan sah. Cegah farming tap, simpan sisa cooldown per shift, batasi satu ultimate aktif. Hype Drop lama dan ultimate menunggu giliran tanpa menghabiskan gauge jika gagal. Pisahkan bonus tip dari harga dasar.

Contoh Cosmic Drop dimulai dengan lampu meredup, DJ mengangkat tangan, hologram galaksi, build-up singkat, antisipasi crowd, lalu special dance 15 detik. NPC yang sedang makan, sakit atau bertugas tetap melakukan aktivitasnya. Sediakan reduced motion tanpa flash.

### Syarat lulus

Uji dua jenis booth × empat rotasi, DJ terlambat, pergantian shift, pindah/jual booth, pause saat ultimate, reload, mute, owner memimpin dansa dan input ganda. Pastikan tidak ada DJ bertumpuk atau biaya dipotong dua kali.

---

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

---

# Fase 10 • Lingkungan, furnitur dan karakter

## Prompt implementasi

Buat satu adegan unggulan yang terbaca pada ukuran Firefox tablet. Rel layang dan skyline di balik jendela belakang, hujan di kanopi luar, pintu masuk dan antrean di kiri, DJ di belakang turntable, lantai dansa sebagai pusat, bar amber di kanan dan booth tenang di depan. Kereta datang tepat sebelum rombongan Night Shift. Pertahankan Famous Board sejajar dinding.

Gunakan proyeksi 2:1, tile referensi 68×34, palet tinta #101429, kaca #25415B, mint #5FF4D2, koral #FF697D dan amber #FFC678. Gunakan pantulan sempit pada krom, highlight tepi kaca, jahitan sofa, bayangan kontak dan genangan di luar. Pastikan muka, balon kebutuhan dan teks terbaca saat lampu aktif.

### Urutan produksi aset prosedural

1. Audit 24 furnitur lama. Pertahankan ID, footprint, harga, thumbnail dan gameplay. Uji sofa terisi, makanan, piring, panggung dan kursi dari empat rotasi.
2. Buat skyline, rel, kereta, kaca, kanopi, genangan, taksi dan papan jadwal. Pisahkan tiga lapisan latar dengan parallax halus yang bisa dimatikan.
3. Tambah meja host, pembatas antrean, stasiun cuci, rak gelas, meja racik, booth akustik, lampu rel, panel kaca, penunjuk arah, kios tiket, planter dan panggung kecil. Setiap objek interaktif wajib memiliki fungsi, biaya dan respons.
4. Tambah tampilan pelanggan tetap, DJ, cleaner dan host, serta detail gelas, nampan, porsi makanan, lap, payung, tiket, wristband dan ponsel. Periksa anchor tangan dan titik kaki.
5. Tambah ikon antrean, kebersihan, akses, uang, musik, peringatan dan ulasan. Pisahkan efek uap, riak air, lampu kereta dan flash dari sprite statis.

Setiap aset menyimpan ID, material, pivot, bounds, rotasi, anchors, cache key dan asal pembuatan. Gunakan satu jalur render untuk dunia, ghost dan thumbnail. Buat galeri developer tanpa akses save pemain. Tampilkan contact sheet dengan overlay bounding box dan pivot.

### Syarat lulus

Bandingkan sebelum dan sesudah dengan seed serta kamera sama. Uji DPR 1 dan 2, zoom minimum/normal/maksimum, mode hemat dan reduced motion. Tidak ada teks kepotong, glow menutupi wajah, karakter menembus console atau benda bergerak membeku dalam cache.

---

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

---

# Fase 12 • Google Login, VPS dan cloud save

## Prompt implementasi

Pertahankan Guest Mode dan permainan lokal. Tambahkan tombol masuk dengan Google, profil dengan Player ID stabil, avatar, level, achievement, koleksi, status sinkronisasi dan logout. Gunakan backend terpisah di VPS milik pemilik game, PostgreSQL untuk data akun, dan storage VPS jika ada media yang perlu disimpan. Tidak ada kebutuhan Supabase.

### Tahapan integrasi

1. Petakan alur guest, login pertama, akun lama, pindah perangkat, offline dan logout. Buat adapter penyimpanan lokal dan remote dengan format snapshot berversi. Jangan hapus guest save setelah login.
2. Periksa dokumentasi resmi Google Identity Services dan konfigurasi origin sebelum implementasi. Gunakan pustaka terawat untuk validasi ID token di server, termasuk signature, issuer, audience dan expiry. Kaitkan akun ke identitas provider dan sub. Pisahkan kredensial privat dari client. Gunakan sesi server dengan cookie aman yang sesuai lingkungan, proteksi CSRF, batas permintaan dan pemeriksaan otorisasi per resource.
3. Pisahkan player, identity, venue, snapshot revision, inventory, wallet ledger, event progress, reward claims dan relasi sosial. Tambahkan constraint unik untuk ID transaksi, kepemilikan dan klaim. Gunakan migrasi additive dan backup yang bisa diuji pemulihannya. Jangan menyimpan token dalam save atau log.
4. Siapkan kontrak API untuk login, logout, profil, daftar save, ambil revision, commit dengan expectedRevision dan resolusi konflik. Dua perangkat yang berbeda revision harus memunculkan pilihan dengan preview level, kas, waktu dan venue. Simpan salinan kedua versi sebelum memilih. Jangan menjumlahkan dua saldo atau menggandakan koleksi.
5. Untuk akun kompetitif, server menghitung dan mengesahkan reward, kepemilikan event dan skor. Pisahkan progres guest yang diimpor dari peringkat terverifikasi. Saat offline, tampilkan status pending dan simpan antrean aksi yang dapat divalidasi. Jangan menganggap timestamp lokal sebagai bukti kehadiran event.

### Syarat lulus

Uji guest → Google baru, Google lama dengan save lokal berbeda, dua perangkat, jaringan putus setelah server commit, retry ID sama, akun A logout lalu akun B login, token kedaluwarsa, denied login dan rollback migrasi. Tanpa akses Google/VPS, jalankan tes adapter dan database lokal terisolasi. Laporkan prasyarat yang tersisa tanpa menandai login produksi selesai.

---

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

---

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

---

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

---

# Checklist QA dan checkpoint

Gunakan satu salinan checklist untuk setiap build. Tandai LULUS, GAGAL, TERBLOKIR atau BELUM DIUJI. Checklist kosong adalah rencana pengujian.

## Regresi dasar

```bash
for file in js/*.js; do node --check "$file" || break; done
node tests/baseline.mjs
```

- [ ] Save kosong dan saldo nol tetap valid. Import JSON rusak atau versi masa depan menjaga data lama.
- [ ] Pathfinding membedakan tiba, rute ada, tidak terjangkau dan anggaran habis.
- [ ] Move, rotate dan sell membebaskan kursi dan tugas. Cancel mempertahankan pesanan.
- [ ] Tiga meja × empat rotasi menjaga arah, posisi dan piring.
- [ ] Kereta Terakhir dengan seed 42 mempertahankan perbedaan strategi lama.
- [ ] New, Continue, Build, Move, Rotate, Sell, Hire, Dine, DJ, Claim, Pause, Save, Reload, Export dan Import bekerja di profil uji.
- [ ] Wardrobe, Combo x2/x3, SICK, OVERSTAYING, selfie, Reviews, Stats, Famous Board dan aksi tap balon tetap bekerja.

## Uji integrasi lintas fase

| Skenario | Hasil yang dibutuhkan |
|---|---|
| Klub penuh 25/25, celebrity viral dan grup baru tiba | Kapasitas dihormati, antrean jelas, tidak spawn bertumpuk |
| Owner memimpin dansa saat DJ memakai ultimate | Satu kendali audio, gesture terbaca, satu reward per ID |
| Ganti venue saat DJ masih dikontrak | Staf, saldo, cooldown dan lokasi tidak terduplikasi |
| Simpan pada Jumat dan lanjutkan Minggu dari tablet lain | Progress event sama, hadiah utama hanya sekali |
| Battle ketika internet terputus | Permainan lokal tetap berjalan, skor online belum disahkan |
| Kunjungan teman memakai aksesori Limited | Tampilan sesuai izin, tamu tidak memperoleh kepemilikan |
| Ganti orientasi saat booth sedang dipindah | Preview tetap benar, tidak ada pembelian otomatis |

## Format checkpoint untuk docs/UPGRADE_STATUS.md

```md
### Build dan fase
- Tanggal, perangkat, browser, HEAD atau identitas snapshot
- Fitur yang benar-benar dapat dimainkan
- File dan fungsi yang berubah
- Data lama yang diuji dan hasil migrasi
- Perintah, seed, hasil aktual dan lokasi bukti
- Tes yang belum dilakukan beserta alasannya
- Risiko, fallback dan prosedur rollback
- Satu tugas konkret untuk sesi berikut
```
