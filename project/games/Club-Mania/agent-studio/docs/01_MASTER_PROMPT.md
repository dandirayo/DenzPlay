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
