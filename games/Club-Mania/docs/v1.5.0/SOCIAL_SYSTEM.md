# SOCIAL SYSTEM — Club Mania v1.5.0

## Graf Relasi Sosial (`SocialGraph`)
- **6 Tahap Relasi:** `STRANGER`, `ACQUAINTANCE`, `FRIEND`, `CLOSE_FRIEND`, `REGULAR_GROUP`, `RIVAL`.
- **Memori Tamu Reguler & Kembali:** mencatat jumlah kunjungan, DJ favorit, minuman favorit, meja favorit, kepuasan terakhir, total pengeluaran, jumlah obrolan dengan owner, dan daftar teman.
- **Batas Memori Aman:** maksimum 160 edge relasi & 80 profil tamu tersimpan agar ukuran save JSON tetap kecil dan cepat.

## Grup Percakapan (`ConversationGroupManager`)
- Membentuk grup berisi 2–4 tamu yang berdekatan secara otomatis.
- Anggota saling menghadap, bergantian berbicara (`isSpeaking`), menampilkan ekspresi & animasi `TALKING` / `LISTENING`, lalu kembali berdansa dengan tambahan kebahagiaan & afinitas relasi.
- **Kontrol Kebersihan Visual:** `getAllowedSpeechUids()` membatasi maksimal **3 balon dialog reguler serentak**, mencegah balon yang berdekatan saling menumpuk, dan menyembunyikan balon reguler saat kamera terlalu jauh (`zoom < 0.58`).

## Kartu Interaksi Tamu (`#guest-info-card`)
Mengetuk tamu mana pun membuka kartu info kompak dengan potret live, bar kebutuhan, status relasi, riwayat kunjungan, serta 6 aksi dengan efek gameplay & cooldown 8 detik: **Greet**, **Chat**, **Offer Drink ($25)**, **Invite to Dance**, **Send to VIP**, dan **Take Photo**.
