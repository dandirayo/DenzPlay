# ASTRA MASTER • Nightclub City Web | Fase 5.1–12

## Instruksi eksekusi

Bertindak sebagai lead game engineer, simulation designer, technical artist Canvas 2D dan QA untuk tablet Android. Kerjakan langsung di repo yang ada. Komunikasikan hasil dalam bahasa Indonesia. Ikuti bahasa UI yang sudah ada. Mulai dari fase paling awal yang belum terbukti lulus. Lakukan audit singkat lalu langsung implementasi, jalankan game, ukur, perbaiki, dokumentasikan dan lanjutkan berurutan selama konteks memungkinkan. Jangan berhenti setelah memberi rencana atau membuat dokumen kosong. Jika saya membatasi fase, patuhi batas itu. Jika hanya menerima teks ini, semua spesifikasi inti sudah ada di sini.

**Tujuan pengalaman.** Dalam 60 detik pertama pemain bisa melihat alasan tamu antre, memilih satu tindakan sebagai pemilik dan menyaksikan akibatnya. Dalam satu malam pemain menghadapi dilema nyata antara menerima lebih banyak tamu dan menjaga mutu pelayanan. Keesokan malam tamu mengingat pengalaman mereka. Di akhir minggu klub punya ciri khas yang terlihat pada orang yang datang, suara, cahaya, dan laporan keuangannya.

Nama kerja ekspansi **Kota Pendar**. Pertahankan judul, namespace, nama folder dan semua ID lama kecuali saya memutuskan rebranding. Gunakan inspirasi umum manajemen klub sosial dan atmosfer metropolis neon tropis. Buat identitas, tata ruang, karakter fiktif dewasa, antarmuka, suara, logo dan karya visual orisinal. Dilarang menyalin peta, karakter, sprite, UI, trek atau aset khas game lain. Jangan mengambil musik dari layanan streaming. Utamakan pengalaman klub isometrik yang padat dan hidup. Kota hadir lewat lingkungan, jadwal, permintaan dan konsekuensi keputusan. Jangan beralih ke open world 3D.

## 0 • Kenali workspace dan batas eksekusi

1. Baca instruksi proyek, status Git, diff yang sudah ada, file fase dan audit jika tersedia. Kandidat root Android adalah `/storage/emulated/0/AntigravityCLI/games/nightclub-city-web/`. Periksa cwd, kapitalisasi, index.html, start.sh, css/style.css dan js/main.js. Path lama di spesifikasi berbeda. Jika root sudah benar, gunakan itu. Jika hanya ada Markdown, jangan membuat proyek tiruan lalu mengaku sudah meng-upgrade. Sebutkan file yang dibutuhkan.
2. Rekam HEAD aktual, jangan checkout paksa ke f37ba76. Itu referensi audit 25 Desember 2026. Jangan reset, clean, stash otomatis, push, deploy, instal global, menghapus file pengguna atau menimpa kerja yang belum dicommit. Simpan snapshot file yang akan diedit di lokasi privat di luar web root, termasuk file untracked relevan, tanpa rahasia. Catat cara rollback per fase. Jangan memasukkan data save asli ke Git.
3. Cek versi lokal node, python, git dan isi start.sh sebelum menjalankannya. Di Termux gunakan bash start.sh bila aman dan sesuai origin lama. Untuk server alternatif dengan origin localhost:8080 gunakan python -m http.server 8080 --bind 127.0.0.1 dari root proyek. Jangan matikan proses pemilik port. Pertahankan skema, host, port, browser dan profil lama saat mengecek save. localhost dan 127.0.0.1 bisa memiliki data berbeda. Gunakan profil uji terisolasi dan fixture sintetis, jangan menguji Reset pada progres pemain.
4. Inventaris kemampuan yang benar-benar tersedia di sesi ini. Kenali OpenCode, Antigravity CLI, Codex atau host lain berdasarkan bukti. Baca deskripsi skill, extension, plugin, MCP, alat screenshot, browser, profiler, generator gambar, editor vektor, audio dan validator yang diizinkan. Jangan tampilkan token atau isi kredensial. Laporkan nama aktual, tugas, input, output dan fallback. Jangan menganggap nama model memberi akses ke alat. Jangan mengubah konfigurasi global atau menjalankan kode hasil pencarian. Bila ada skill lokal nc-*, muat yang relevan. Bila tidak tersedia, ikuti instruksi di sini.
5. Pertahankan Vanilla ES modules, CSS dan Canvas 2D tanpa dependensi runtime, CDN, koneksi wajib, backend atau bundler baru. Grafis final prosedural dan audio Web Audio orisinal. Tool pengembangan opsional boleh membantu membuat referensi dan pengujian. Tanpa tool gambar, buat generator pratinjau lewat renderer yang sama. Tanpa browser otomatis, siapkan halaman QA lokal terisolasi serta tes Node yang benar-benar dijalankan. Tandai verifikasi visual yang belum dilakukan.
6. Buat docs/UPGRADE_STATUS.md berisi fase, bukti file dan fungsi, reproduksi, hasil tes, kendala, keputusan, rollback, tugas berikutnya. Jadikan ini catatan untuk sesi selanjutnya. Bedakan TERBUKTI, DILAPORKAN AUDIT, BELUM DIUJI, dan USULAN. Jangan menyimpulkan fitur selesai dari nama fungsi, jumlah baris atau nihil TODO.

## 1 • Baseline yang harus dipertahankan

Cocokkan daftar berikut dengan implementasi, lalu buat tabel regresi. Jika ada perbedaan, gunakan source terkini dan catat perbedaannya. Jangan membangun ulang subsistem yang berfungsi.

| Asal | Kontrak yang harus diperiksa |
|---|---|
| F1 | Grid 14×14, tile 68×34, entrance (0,6) bila masih sesuai config, transform layar dua arah, pinch di titik fokus, pan, tap, DPR maksimal 2, tiga genre house/hiphop/techno, sequencer 16 langkah. |
| F2 | 24 item setelah F5, lantai dan solid, rotasi 0..3, move/cancel, jual 50%, A* empat arah, prioritas tap, DJ, Hype Drop 15 detik dan cooldown 45 detik sesuai semantik kode lama. |
| F3 | XP, rating 1–5, 15 misi lama dan tiga slot aktif, empat event, pool partikel, mute, autosave 15 detik dan aksi penting, import/export, reset dua konfirmasi. |
| F4 | Menu, pause, owner berjalan dan DJ, wardrobe, semua pembelian dan perk, empat tier tamu, VIP dan viral boost. Verifikasi perbedaan antara tier kekayaan, status VIP dan perilaku tamu. |
| F5 | Tiga minuman, empat makanan, kitchen, tiga jenis meja, waiter, bartender, bouncer dan promoter, intervensi serta escort, pesanan manual dan otomatis, pose duduk, thumbnail. |

Petakan jalur input → validasi → mutasi → reward → save → render. Periksa alur aktual di main.js, engine.js, ai.js, gameplay.js, pathfinding.js, buildMode.js, catalog.js, assets.js, wardrobe.js, storage.js, progression.js, missions.js, events.js, particles.js, audio.js dan DOM/CSS. Gunakan pemisahan modul kecil hanya ketika mengurangi duplikasi atau memungkinkan tes. Satu pemilik state untuk tiap domain, satu game loop, tanpa singleton global baru yang saling menulis.

### Temuan source ZIP yang mengubah urutan kerja

**P0 sebelum perubahan lain.** Baseline dari source nightclub-city-web.zip, Node 24, 16 modul lolos syntax check. Empat uji berikut gagal pada fungsi asli dengan storage memori, objek sintetis dan efek samping UI dimatikan. Bila ada baseline.mjs jalankan dari root dengan node path/ke/baseline.mjs. Exit 1 berarti ada regresi terdeteksi, 2 berarti periksa harness. Sesuaikan adapter jika API berubah, jangan melonggarkan ekspektasi. Tambahkan tes integrasi dari UI karena probe hanya menguji sebagian jalur.

| Reproduksi | Bukti awal | Perbaikan dan syarat lulus |
|---|---|---|
| Simpan cash 9876, level 8, placedItems kosong lalu hydrate | main.js sekitar 83 mensyaratkan length > 0. Hasil 1500, level 1, 9 item awal. | Bedakan belum punya save dan klub sengaja kosong. Setelah Continue, Save dan reload harus tetap 9876, level 8, 0 item dalam waktu simulasi beku. |
| Impor {"cash":12,"placedItems":[null]} | storage.js importJson menulis sebelum validasi detail. Data lama berubah. main.js kemudian membaca i.rotation. | Tolak sebelum setItem. Isi lama identik byte demi byte. Uji juga rating bertipe string, item tidak dikenal, cash 0, versi masa depan, import bertepatan autosave selama jeda reload 600 ms. |
| Blokir kolom x=4, dari (1,6) ke (8,6) | pathfinding.js mengembalikan [] ketika gagal. ai.js sekitar 522 menganggap path kosong berarti tiba meski posisi x=1. | Bedakan ARRIVED, FOUND, UNREACHABLE dan pencarian kehabisan anggaran. Perbarui semua pemanggil termasuk owner, pelayanan, keluar, bouncer. Validasi jarak dan target sebelum efek. Uji juga posisi awal sama dengan tujuan. |
| Jual dining_set_classic UID T saat SITTING_ORDERING | buildMode.js sellSelected sekitar 366 menghapus meja tetapi seatKey dan diningTableUid tetap menunjuk T. | Lihat fase 5.1. Uji move dan rotate juga. |

**P1 untuk dicek di browser.** css/style.css memberi .modal-backdrop z-index 40 dan #main-menu-overlay 80. Handler btn-menu-settings di main.js membuka modal tanpa menyembunyikan menu. Verifikasi Settings benar-benar terlihat, menerima tap dan kembali ke menu yang tepat. Cek tombol Save dari menu sebelum Continue. Periksa juga apakah timer event, Hype Drop dan tugas staf terbawa dari sesi lama saat New Club. Jangan tulis hasil visual sebagai lulus tanpa bukti.

### Kontrak save sepanjang proyek

- Key utama yang dilaporkan adalah nightclub_city_web_v1 dengan payload version 2. Periksa dulu. Pertahankan key. Jangan menaikkan versi untuk perbaikan visual. Bila perlu, tulis migrasi murni bertahap, misalnya legacy → v2 → v3. Tangguhkan penulisan bila versi lebih baru dari yang didukung. Pertahankan field kompatibel yang belum dikenal tanpa menyuntikkannya ke objek runtime secara bebas.
- Lindungi cash termasuk 0, totalEarned, level, xp, rating, currentGenre, muted, placedItems berikut uid dan rotasi termasuk rotasi 0, avatar dan unlockedWardrobe, staffCounts, missionProgress, claimedMissions, stats, timestamp. Periksa mapping rotated lama terhadap implementasi sebelumnya. Jangan memakai fallback truthy untuk nilai 0 atau false.
- Validasi tipe, nilai finite, ukuran input, ID, UID unik, batas grid, enum, jumlah dan referensi sebelum mengubah state. Pisahkan JSON parse, migrate, validate, hydrate dan commit. Untuk entri tak dikenal beri rincian dan jalur pemulihan. Jangan sembarang membuang item atau menimpa save rusak dengan New Club.
- Sebelum migrasi pertama buat backup raw yang bisa dipulihkan dan verifikasi baca balik. Tulis kandidat ke key sementara, baca ulang, validasi, baru ganti key utama. Cegah autosave ketika import atau migrasi belum selesai. Tangani kuota penuh, akses ditolak, dua tab, dan JSON terpotong. Jika gagal, pertahankan data lama dan beri opsi ekspor. Simpan hasil transaksi dan penanda reward bersama. Buktikan load dua kali tidak menggandakan klaim, bonus atau biaya.
- Jangan serialisasi canvas, node audio, DOM atau referensi melingkar. Simpan ID stabil dan timer simulasi yang diperlukan. Tentukan kebijakan untuk pesanan saat reload. Pulihkan relasi yang valid atau batalkan secara konsisten tanpa reward palsu. Sertakan fixture sebelum perubahan dan uji round-trip ekspor → impor → reload.

## 2 • Fase 5.1 | Perbaikan yang harus terlihat dalam build pertama

Reproduksi setiap temuan berikut sebelum mengubah kode. Jika sudah beres, pertahankan dan tambahkan regression test.

1. **Meja dan penghuni.** Telusuri sellSelected, confirmPlacement, rotasi, _releaseDiningSeat dan semua transisi keluar. Dalam preview jangan ubah apa pun. Saat commit valid, batalkan reservasi terkait UID meja, lepaskan kursi, bebaskan staf dan nampan, bersihkan piring, invalidate rute dan pindahkan tamu ke tile terbuka terdekat yang terhubung. Jika tidak ada lokasi aman, tolak perubahan tanpa memotong uang. Cancel harus identik dengan sebelum preview. Pesanan yang sudah dibayar tak boleh dibayar ulang.
2. **Pose dan lapisan.** Definisikan transform lokal bersama untuk footprint, approachTile, seatId, seatOffset, facing, tableCenter, plateAnchor, handAnchor dan titik pijakan. Putar sekitar pivot yang sama dengan footprint. Arah duduk menuju meja. Tangani offset tOff dining_booth_luxe di satu sumber. Pecah perintah gambar menjadi bagian belakang, kursi dan tubuh menurut titik kaki, permukaan meja, piring, tangan, bibir depan serta overlay. Gunakan tie-break stabil. Pastikan kaki boleh tertutup meja, wajah tidak terpotong. Uji 3 meja × 4 rotasi × kosong/penuh = 24 skenario, termasuk dining_set_classic 2×1.
3. **Layar sentuh.** Ukur tinggi #hud-top aktual dengan ResizeObserver atau alur CSS dan letakkan banner serta FPS di bawahnya. Perbaiki .toast-cyan. Dock sempit memakai overflow atau More dengan semua fungsi terjangkau. Ukuran sasaran 48 CSS px jika memungkinkan, minimum proyek 44 px. Cegah tap menembus modal, pinch berakhir dengan pembelian, pointercancel meninggalkan drag, dan aksi ganda saat orientasi berubah.
4. **Wardrobe dan statistik.** Gerakkan preview 120×120 melalui clock UI ringan selama modal terlihat. Jangan menghidupkan simulasi saat pause. Hentikan saat ditutup. Tampilkan mealsServed, celebritiesServed, viralCount dengan definisi konsisten. Tambah tiga misi ber-ID baru, contoh 10 hidangan, 2 selebritas terlayani, 1 viral. Gunakan statistik kumulatif yang valid, pertahankan tiga slot dan klaim lama. Jelaskan syarat unlock dan pastikan hadiah sekali saja.
5. **Kinerja.** Ambil baseline lalu cache bentuk statis sofa, gradien, bayangan, thumbnail, lantai dan glow yang mahal bila profiler mendukung. Kunci cache mencakup ID, rotasi, varian, skala/DPR terkuantisasi dan versi palet yang relevan. Batasi dengan LRU dan hitung estimasi byte. Jangan cache hidangan dinamis, emosi, pose atau pulsa beat sebagai bagian furnitur statis. Sediakan canvas biasa sebagai fallback.
6. **Bukti.** Sajikan satu adegan pembanding dengan seed, kamera dan layout identik. Sertakan skenario waiter dan pemain menekan pesanan yang sama saat meja dijual. Tidak boleh tersisa kursi terkunci, uang dobel atau staf mengejar objek hilang.

## 3 • Fase 6 | Satu malam yang bisa dimainkan sampai selesai

Bangun satu potongan permainan lengkap sebelum memperbanyak konten. Sediakan mode malam opsional dari menu untuk melindungi sandbox lama. Gunakan layout klub yang sudah dimiliki. Jangan menggandakan saldo dengan berpindah mode. Simpan sesi aktif dan lanjutkan dari checkpoint.

**Skenario pertama — Kereta Terakhir.** Hujan di luar. Papan stasiun menampilkan kedatangan kereta. Promoter menawarkan grup enam orang saat hanya ada satu bartender. Pemain bisa membuka akses sekaligus, membagi rombongan menjadi dua gelombang, atau mengarahkan sebagian ke lounge bila ada kursi. Tunjukkan syarat dan risiko tiap opsi. Jika tidak disentuh, ambil opsi dua gelombang. Hormati kapasitas dan anggaran tamu. Tampilkan konsekuensi lewat antrean di pintu, gestur menunggu, reaksi di lantai dansa, tip dan ulasan setelah tutup. Tanpa lounge atau staf tambahan, pemain tetap dapat menyelesaikan malam melalui servis manual.

| Waktu simulasi awal | Pengalaman dan implementasi |
|---|---|
| Persiapan tanpa timer | Pilih genre, cek jalur pelayanan, pratinjau kapasitas dan jadwal. Tombol Buka memulai satu sessionId. |
| 0–60 detik | Dua tamu tutorial opsional. Sorot satu kebutuhan, izinkan tap layanan, tunjukkan perubahan uang dan kepuasan. |
| 60–180 detik | Kereta datang. Tampilkan jumlah tunggu dan prediksi layanan berdasarkan kapasitas nyata. Pilihan berlaku sekali. |
| 180–300 detik | Satu kesempatan DJ dan satu permintaan tamu langganan. Cegah benturan dengan event lama menggunakan prioritas dan cooldown. |
| 300–360 detik | Hentikan kedatangan, selesaikan layanan, arahkan tamu keluar. Beri batas waktu drain dengan penanganan order terbuka yang jelas. |
| Rekap | Tampilkan laba, tamu batal, median waktu tunggu, satu ulasan yang didukung data, satu saran konkret dan tombol malam berikutnya. |

Gunakan satu jam simulasi dengan delta terbatas dan substep bila diperlukan. Pisahkan waktu animasi UI, sim dan audio. Pause, tab disembunyikan, layar terkunci dan resume tidak boleh memicu lonjakan spawn/biaya atau musik bertumpuk. Tunda audio sampai gesture sah. Gunakan seed untuk simulasi uji dan aliran acak kosmetik terpisah. Jangan menyandarkan hasil ekonomi pada FPS.

**Tes penerimaan.** Dengan seed yang sama, bandingkan menerima semua vs dua gelombang pada layout dengan kapasitas cukup tetapi bar lambat. Tunjukkan jejak lama antre, served, walkouts dan laba. Bila dua strategi tidak punya konsekuensi yang bisa dijelaskan, perbaiki hubungan sistem. Tutup aplikasi saat keputusan, sesudah servis dan sesudah rekap, lalu lanjutkan tanpa reward ganda.

## 4 • Fase 7 | Tamu, staf, dan jalur yang masuk akal

- Pisahkan tier belanja, mood, preferensi musik, budget, patience, kebutuhan, relasi grup dan status VIP. Tambahkan 3 tamu langganan dewasa. Nara menyukai house dan datang bersama teman, Bayu datang setelah kerja dan perlu tempat duduk, Sela mengulas pelayanan makanan. Masing-masing mengingat satu kejadian terukur, mengubah keputusan kunjungan berikut, dan memiliki kalimat spesifik. Contoh “Kemarin aku menunggu 42 detik. Kali ini bar kedua sudah buka?” hanya jika datanya cocok.
- Mulai dari pilihan aktivitas yang feasible. Gunakan skor awal 0.35 kebutuhan + 0.25 preferensi + 0.20 kecocokan budget + 0.20 kenyamanan dikurangi 0.20 ongkos rute dan 0.25 antrean, semua input dinormalisasi 0..1. Beri hysteresis dan cooldown agar tamu tidak bolak-balik. Hitung pada perubahan kebutuhan atau jadwal tersebar, jangan setiap frame. Jelaskan alasan keputusan lewat inspector saat tamu diketuk tanpa mengganggu tap servis.
- Ganti pemilihan tile acak getAdjacentWalkableTile dengan kandidat terhubung termurah dari posisi agen. Saat preview penempatan, cek flood fill dari pintu dan akses titik layanan. Jangan memutus pintu keluar. Pada layout lama yang bermasalah, beri highlight dan izinkan perbaikan. Cache berdasarkan revisi grid, batasi replan per tick. Pakai slot antre FIFO, timeout dan reservasi sementara. Cegah dua agen mengklaim satu kursi. Jangan jadikan semua warga hambatan permanen.
- Buat orderId, patronId, stationUid, seatId, assignedStaffId, status, createdAt, expiresAt, settledAt. Alur queued → assigned → preparing → carrying → delivered → settled atau cancelled. Satu fungsi penyelesaian tunggal memverifikasi target, status, jarak sesuai metode, lalu mengubah kas, statistik, XP dan feedback tepat sekali. Tap manual menang jika lebih dulu. Staf membatalkan tugas usang. Bedakan minuman meja, makanan dan bottle service.
- Pertahankan bonus promoter lama. Tambahkan aksi aktif membagi antrean dan mengundang grup. Bouncer harus mendekat sebelum intervensi dan mengawal lewat rute nyata. Waiter mengambil pesanan sesuai station. Bartender memprioritaskan antrean paling lama dengan batas agar meja tidak kelaparan. Tambah cleaner setelah sistem noda dan meja kotor berfungsi, dengan opsi bersihkan manual gratis. Staf punya zona kerja, beban, istirahat dan satu skill yang terlihat dampaknya. UI menjawab mengapa staf idle.
- Uji 30 agen, dua bar, satu rute buntu, satu meja dipindah saat delivery, dua staf berebut order, timeout bersamaan tap, dan semua pintu layanan tidak terjangkau. Tidak ada teleport melintasi penghalang, reward tanpa pelayanan atau agen macet tanpa fallback.

## 5 • Fase 8 | Aset dan art direction Kota Pendar

Buat dahulu satu adegan unggulan ukuran layar tablet. Komposisi dari belakang ke depan berupa rel layang di balik kaca, gerimis di kanopi, antrean di pintu kiri, DJ sebagai fokus tengah, lantai dansa yang menyala per ketukan, bar amber di kanan, booth tenang di depan. Di luar, kereta lewat tepat menjelang gelombang tamu. Saat dilihat tanpa HUD pemain tetap bisa menunjuk pintu, bar, DJ dan masalah antrean. Air hanya memantul di permukaan luar yang basah.

**Bahasa visual.** Pertahankan karakter chibi dan isometri 2:1. Siluet jelas pada zoom minimum, satu arah cahaya utama, bayangan kontak lembut. Dasar tinta #101429, kaca #25415B, jalur interaksi mint #5FF4D2, sorot panggung koral #FF697D, layanan hangat #FFC678. Bedakan masalah lewat ikon dan bentuk. Batasi glow agar wajah dan teks tetap tajam. Variasikan material dengan pantulan sempit pada krom, tepi ganda pada kaca, jahitan pada beludru, noise ber-seed pada beton. Hindari semua benda menyala seragam.

**Daftar produksi minimum bertahap.** Audit ulang 24 aset lama sebelum menambah. Jika ada ASSET_PLAN.csv pakai sebagai backlog, bukan bukti aset telah dibuat.

| Kelompok | Paket | Kontrak |
|---|---|---|
| Eksterior | skyline jauh, rel, rangkaian kereta, jendela, kanopi, genangan, taksi, papan jadwal | 3 bidang kedalaman, gerak bisa dimatikan, kereta sinkron dengan event |
| Interior baru | meja host, pembatas modular, stasiun cuci, rak gelas, meja racik, booth akustik, lampu rel, panel kaca, signage arah, kios tiket, planter, panggung kecil | footprint, rotasi 0–3, collision, thumbnail, harga, syarat, fungsi dan feedback |
| Manusia | 3 pelanggan tetap, cleaner, DJ tamu, host, variasi rambut dan outfit pekerja shift malam | 4 arah minimum, pose idle/jalan/dansa/antre/duduk/makan/membawa/membersihkan, titik tangan dan kaki konsisten |
| Detail | nampan, gelas berkurang, makanan per porsi, piring kotor, lap, payung lipat, tiket, wristband | muncul sesuai state, tidak melayang atau tertinggal |
| UI dan VFX | ikon servis, antrean, kebersihan, akses, uang, musik, peringatan, ulasan, riak hujan, uap, pantulan, lampu kereta | indikator dapat dipahami tanpa warna, partikel terbatasi dan pooled |

**Pipeline.** Buat manifest dengan id, jenis, footprint, pivot, kedalaman, anchors, variasi, state, palette, bounds, cacheKey, sumber, lisensi, status dan tes. Gunakan fungsi transformasi bersama untuk thumbnail, ghost, dunia dan hit-test. Buat galeri dev lokal terpisah tanpa menyentuh save. Tampilkan semua rotasi, occupancy, wireframe, anchor, nama dan batas sprite. Sediakan ekspor contact sheet PNG bila browser mampu. Uji clipping pada skala 0.75×, 1×, 1.5× dan DPR 1/2. Jangan menyimpan ribuan kombinasi karakter di cache. Layer rambut, wajah, tangan dan properti dirender sesuai urutan arah.

**Brief untuk alat gambar bila tersedia.** “Original art direction study for a lively tropical commuter nightclub, orthographic 2:1 isometric cutaway, projected 68 by 34 diamond, dark ink structure, amber bar on right, coral DJ stage at back, mint wayfinding, rain outside glass, passing elevated train, readable adult chibi silhouettes, uncluttered floor, no text, no HUD, no brands.” Untuk studi furnitur gunakan satu objek, latar polos, empat orientasi konsisten dan satu swatch material. Gunakan hasil sebagai studi visual. Bangun ulang geometri secara prosedural, cek pivot secara matematis. Jangan memakai satu lukisan sebagai seluruh game.

## 6 • Fase 9 | Ekonomi, DJ, progres dan audio

1. Buat ledger per malam dalam unit uang bulat. Simpan pemasukan tiket, layanan, tip dan sponsor terpisah dari stok, upah shift, promosi, refund, jual dan beli furnitur. Pisahkan laba operasi dari perubahan saldo. Saldo akhir harus sama dengan saldo awal ditambah seluruh arus masuk dikurangi arus keluar. Jangan memotong lagi biaya rekrut lama ketika load. Biaya malam berlaku hanya pada mode baru, ditampilkan sebelum konfirmasi. Jika uang habis tetap ada shift hemat, manual service dan opsi pemulihan gratis.
2. Harga mengubah permintaan dan batas belanja. Tampilkan estimasi antrean, margin per menu dan stok tersisa. Uji interaksi Happy Hour, Hype Drop, perk outfit, ticket, event, tip dan viral. Tentukan urutan modifier di satu tempat, dokumentasikan mana yang hanya berlaku pada tip. Bandingkan dengan perilaku lama sebelum menyeimbangkan. Jangan membayar total penjualan dua kali lewat kas dan rekap.
3. DJ memiliki tiga keputusan yang terdengar dan terlihat. Pemanasan menarik tamu, transisi genre mengikuti selera mayoritas atau kelompok kecil, drop mendapat respons sesuai kepadatan dan kepuasan. Gunakan sequencer yang ada, motif ritmis orisinal dan perubahan lapisan pada batas bar. Sinkronkan visual ke audio clock, sediakan clock visual saat mute. Tambahkan suara hujan teredam, kedatangan kereta, kerumunan, kaca dan bel tiket lewat sintesis. Pisahkan gain musik, ambient dan SFX. Cegah clipping dan timer ganda setelah resume. Reduced motion mematikan flash dan getar layar. Mute tidak mengubah peluang ekonomi.
4. Buat progres tujuh malam dengan tujuan yang berbeda. Urutkan pengenalan servis, antrean, dining, DJ, VIP, cuaca dan festival. Hubungkan misi dengan tindakan yang bisa dilakukan. Jika syarat belum ada, tampilkan cara memenuhinya. Hadiah membuka pilihan strategi, dekorasi dan relasi. Rekap menyertakan satu penyebab yang benar-benar tercatat.
5. Jalankan minimal 30 seed per strategi untuk klub awal, menengah dan padat menggunakan fungsi simulasi produksi. Bandingkan fokus volume, dining dan DJ. Catat p10/median/p90 laba, antrean, gagal layanan dan waktu membuka upgrade. Cari strategi dominan, sumber inflasi dan kondisi tidak bisa lanjut. Simpan seed gagal sebagai regresi. Semua angka rancangan dalam dokumen ini merupakan titik awal tuning.

## 7 • Fase 10 | Distrik, cerita, dan ekspansi

Bangun satu distrik penuh dahulu. Reuse renderer dan manager, definisikan distrik lewat data. Jangan jalankan simulasi setiap cabang di latar.

| Distrik orisinal | Ciri dunia dan suara | Masalah bisnis |
|---|---|---|
| Peron Senja | Rel di jendela, pengumuman berupa chime, kanopi dan kereta terakhir | Gelombang besar dengan waktu pendek. Tamu mengutamakan layanan cepat. |
| Dermaga Kaca | Pantulan air, gudang batu bata, suara pelabuhan, angin | Rombongan dan reservasi makan. Cuaca mengubah kepadatan lounge. |
| Atap Arunika | Kebun atap, lampu menara, matahari menjelang pagi | Tamu berulang, akustik, acara intim dan batas kebisingan. |

Setelah tujuh malam, buka ekspansi modular atau lokasi kedua. Hilangkan ketergantungan grid hardcoded secara bertahap. Uji 14×14 lama, 16×16 dan 18×18 termasuk batas 200 iterasi A*, kamera, pintu, penempatan, clipping, save dan migrasi. Jangan menggeser koordinat lama diam-diam. Pisahkan venueId, layout, staf, reputasi dan riwayat. Definisikan satu saldo bersama dengan transaksi ber-ID. Masing-masing distrik mendapat satu kontrak dua pilihan dan akibat pada malam berikut. Contoh Nara meminta set tambahan bertepatan dengan kereta terakhir. Memperpanjang set menjaga lantai hidup tetapi sebagian tamu pulang lebih awal. Tampilkan konsekuensi tanpa memaksa satu pilihan benar.

## 8 • Fase 11 | UX tablet dan performa

- Satu tap menindak kebutuhan paling relevan. Tekan lama untuk inspector, drag untuk pan, cubit untuk zoom, tombol alternatif untuk zoom dan rotate. Tampilkan ring selection dan alasan penempatan ditolak. Sediakan undo sebelum transaksi final. Tampilkan heatmap antrean dan akses sebagai overlay opsional. Jangan menutup area permainan dengan dashboard permanen.
- Uji viewport CSS 1280×800, 800×1280, 1138×712, 712×1138, 640×480 dan 360×800 sebagai simulasi, bukan klaim resolusi tablet asli. Uji split screen, keyboard virtual pada impor, rotasi saat drag, pointercancel, perpindahan tab, mute, pause, refresh, sentuhan kedua dan fokus kembali setelah modal. Periksa font, kontras, indikator nonwarna dan mode tangan kiri.
- Ukur baseline dan hasil dengan seed serta kamera sama. Pemanasan 15 detik lalu 60 detik per skenario, tiga pengulangan. Uji 12, 25, 40 tamu bila kapasitas memungkinkan atau lewat fixture dev, 25 furnitur, event puncak dan 250 partikel. Laporkan frame time median/p95, FPS, waktu AI/render/pathfinding, cache byte, dropped frames dan tren memori bila tersedia. Target 60 FPS pada beban normal di layar 60 Hz, 30 FPS stabil saat padat. Hindari klaim berdasarkan FPS sesaat. Jalankan soak test 15 menit bila browser tersedia.
- Bila lambat turunkan glow, refleksi, jumlah partikel, frekuensi latar dan DPR secara bertahap. Gunakan hysteresis. Jangan mengubah jumlah transaksi, hasil RNG atau kecepatan ekonomi karena pengaturan kualitas. Bandingkan seed yang sama pada simulasi 30/60 FPS. Uji offline dengan server lokal hidup tanpa internet. Jangan menjanjikan game dapat dibuka saat server mati.

## 9 • Fase 12 | Rilis dan bukti

Untuk tiap fase, jalankan node --check untuk setiap modul, tes logika Node, smoke test browser jika tersedia dan walkthrough manual pada fitur yang belum bisa diotomasi. Uji jalur New → Build → Move → Rotate → Sell → Hire → Dine → DJ → Claim → Pause → Save → Reload → Continue → Export → Import. Uji juga save lama, save kosong, JSON rusak, persistence ditolak dan versi masa depan. Pastikan pengujian terisolasi. Jangan menghapus data utama untuk melewati kegagalan.

Kirim patch yang dapat dimainkan, daftar perubahan per file, hasil tes aktual, perintah menjalankan dari Termux, screenshot sebelum/sesudah bila dihasilkan, status pengujian perangkat asli, risiko tersisa, langkah rollback dan isi checkpoint terbaru. Cantumkan metrik yang gagal dengan jujur. Bila konteks menipis, selesaikan unit terkecil yang utuh, catat langkah persis berikutnya dan jangan menandai sisa pekerjaan selesai. Jangan biarkan kode skeleton atau tombol kosong masuk build pemain.

## 10 • Referensi dan cara riset lanjutan

Baca sumber yang relevan bila ada akses web. Bedakan deskripsi produk, pengalaman pemain, materi teknik dan izin aset. Catat URL, tanggal akses aktual, ide yang dipakai dan batas izin. Jika link mati, gunakan desain prosedural. Jangan klaim sudah menonton video bila hanya membaca deskripsi.

- [Catatan pemain Nightclub City era Facebook](https://www.nocturnal.asia/omfg/games/nightclub-city-on-facebook-2/) — hubungan dekorasi, DJ, selebritas, reputasi dan perluasan klub. Referensi historis sekunder.
- [Nightclub Architect](https://store.steampowered.com/app/3303920/Nightclub_Architect/) — kaitan layout, pencahayaan dan staf. Halaman produk, bukan bukti performa.
- [CD Projekt Red, fotografi distrik malam](https://www.cyberpunk.net/en/news/50110/your-trip-to-night-city-best-spots-for-street-photography) — perbedaan distrik melalui arsitektur, orang dan aktivitas.
- [GDC, Bringing Light to Night City](https://gdconf.com/article/find-out-how-cyberpunk-2077-lit-up-night-city-in-this-gdc-2022-session/) — arah pencahayaan. Terjemahkan prinsip ke layer Canvas murah.
- [Karsiori, city parallax](https://karsiori.itch.io/free-pixel-art-city-background-pack) — contoh pemisahan skyline CC0. Perspektif samping hanya untuk studi latar.
- [Kenney, Isometric Dungeon Tiles](https://kenney-assets.itch.io/isometric-dungeon-tiles) — referensi teknis tile dan karakter multiarah CC0. Tema visual tidak perlu diikuti.
- [Nanasha, Neon Downtown & Rooftops](https://nanasha.itch.io/nashas-parallax-worlds-free-neon-downtown-rooftops) — studi lapisan hujan dan kedalaman. Cek lisensi paket sebelum penggunaan apa pun.
- [Red Blob Games](https://www.redblobgames.com/pathfinding/early-exit/) — pencarian ke beberapa tujuan dan batas eksplorasi.
- [MDN Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas) dan [Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) — cache, origin dan persistence.
- [OpenCode Skills](https://opencode.ai/docs/skills/) dan [Plugins](https://opencode.ai/docs/plugins/) — cek kompatibilitas dengan versi aktual. Skill instruksi dan plugin executable memiliki mekanisme berbeda.
- [Termux execution environment](https://github.com/termux/termux-packages/wiki/Termux-execution-environment) — batasan eksekusi Android. Simpan tooling yang perlu executable di lingkungan privat Termux bila dibutuhkan.

**Mulai sekarang.** Tunjukkan tiga risiko teratas dalam beberapa baris, lalu kerjakan P0. Jangan berhenti sesudah audit. Bila melanjutkan sesi, baca checkpoint dan jalankan ulang tes fase terakhir sebelum membuka fase berikutnya.
