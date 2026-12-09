# DenzGames

DenzGames adalah monorepo dan launcher Windows untuk lima game Unity karya Dandi Prayogatama. Launcher membaca katalog dari JSON, memeriksa prasyarat Windows, mengekstrak build yang masih berupa ZIP, lalu menjalankan game dari satu antarmuka.

## Game

| Game | Engine | Build Windows | Lokasi source |
|---|---|---|---|
| Tower Defense | Unity 2018.3.3 | ZIP, diekstrak launcher saat pertama dimainkan | `games/Tower-Defense` |
| Survival Shooter | Unity 2018.3.3f1 | Siap dimainkan | `games/Survival-Shooter` |
| PONG | Unity 2018.3.3f1 | Siap dimainkan | `games/PONG` |
| Endless Runner | Unity 2018.3.3f1 (Windows), 2019.4.41f2 (source) | Siap dimainkan (Lari Cahaya) | `games/Endless-Runner` |
| Angry Birds Game | Unity 2018.3.3f1 | Siap dimainkan | `games/AngryBirdsGame` |

Setiap folder game diimpor dengan `git subtree`, sehingga riwayat repository asal tetap tersedia di monorepo ini.

## Menjalankan launcher

Cukup klik dua kali **`DenzGames.bat`** di folder utama DenzGames atau gunakan shortcut yang menunjuk ke file tersebut.

Perintah pengembangan berikut dijalankan dari folder `project`.

```powershell
dotnet build .\DenzGames.sln
dotnet run --project .\launcher\DenzGames.Launcher\DenzGames.Launcher.csproj
```

Launcher menemukan root repo secara otomatis melalui folder `manifest`. Build hasil ekstraksi disimpan di `%LOCALAPPDATA%\DenzGames\games` agar source repo tidak berubah.

### Kontrol Survival Shooter

- `WASD` untuk bergerak, mouse untuk mengarahkan karakter, dan klik kiri untuk menembak.
- Musuh mengejar dan menyerang pemain; health bar di atas musuh menunjukkan sisa darahnya.
- Skor bertambah saat monster dikalahkan: Zombunny/ZomBear 10 poin dan Hellephant 50 poin.
- Main menu menyediakan pilihan kualitas grafik, fullscreen, volume, dan brightness. Tekan `Esc` untuk membuka atau menutup menu saat bermain.
- Build menggunakan default 1280×720, kualitas Medium, target 60 FPS, dan batas 40 musuh aktif untuk menjaga stabilitas sesi panjang.
- Standalone 2.1.1 memuat perbaikan posisi menu dan menyembunyikan HUD saat menu terbuka. Tutup jendela game yang masih terbuka sebelum membuka versi terbaru.
- Standalone 2.2.0 menambahkan prolog Misi Kamar Mini, Gudang Senjata, tiga skin dengan preview, dan Gelombang Balik. Tekan `1–3` saat bermain untuk mengganti senjata terbuka dan `F` saat meter Gelombang Balik penuh.
- Beli senjata permanen dengan suku cadang yang diberikan di layar hasil. Saat dijeda, gunakan **Upgrade Sesi** untuk membeli damage atau laju tembak dengan energi. Energi dan upgrade dimulai ulang pada sesi berikutnya.

Untuk menghasilkan ulang DLL hotfix Survival Shooter dari source dengan .NET SDK yang sudah tersedia, jalankan `.\scripts\build-survival-standalone-code.ps1`. Gunakan `-Apply` untuk memasangnya ke build yang dibuka launcher. Build Unity penuh tetap diperlukan untuk membawa aset dan konfigurasi Input Manager terbaru.

### Kontrol Endless Runner 2.0 — Lari Cahaya

- Karakter berlari otomatis. Tekan `Space`/A untuk lompat dua kali dan `Shift`/X untuk dash melewati musuh. Dash tidak melindungi dari lubang.
- Tabrakan musuh atau jatuh mengurangi satu dari tiga nyawa. Malaikat cahaya menyelamatkan karakter dari lubang selama masih ada nyawa.
- Menu menyediakan cerita pembuka, tiga rute, skin warna yang langsung tersedia, pengaturan, dan jeda (`Esc`).
- Build Windows saat ini menggunakan DLL hotfix tanpa membutuhkan Unity Editor. Jalankan `.\scripts\build-endless-runner-standalone-code.ps1 -Apply` dari folder `project` untuk memasang ulang kode pada standalone.

### Kontrol PONG 2.0

- Pilih Local 2 Player atau Player vs AI dari main menu.
- Player 1 menggunakan `W/S`; Player 2 menggunakan panah atas/bawah.
- Tekan `Esc` untuk pause atau resume.
- Tema, warna dan efek bola, audio, brightness, fullscreen, quality, serta target skor dapat diatur dari menu.

## Struktur

```text
DenzGames/
├─ DenzGames.bat                 # buka launcher
└─ project/
   ├─ launcher/DenzGames.Launcher/  # aplikasi WPF .NET 8
   ├─ games/                        # source dan build lima game
   ├─ manifest/                     # katalog game dan prasyarat
   ├─ scripts/                      # build, publish, dan verifikasi
   ├─ docs/
   └─ DenzGames.sln
```

## Publish launcher

```powershell
.\scripts\publish.ps1
```

Hasil self-contained dan file SHA256 dibuat di `artifacts/`. Game tidak disalin ke paket launcher; pada rilis berikutnya, `downloadUrl` di manifest dapat diarahkan ke aset GitHub Releases agar game diunduh on-demand.

## Persiapan Unity LTS

Source seluruh game disiapkan untuk migrasi bertahap ke Unity 2022.3.74f1 LTS. Tidak ada Unity Editor yang diinstal atau dijalankan pada tahap persiapan ini, dan versi project lama sengaja tetap tercatat sampai Unity melakukan konversi asset. Ikuti [panduan migrasi Unity LTS](docs/UNITY_LTS_MIGRATION.md) pada mesin non-kantor.

Upgrade menu, progression, settings, gamepad, dan mode permainan dijelaskan dalam [panduan upgrade interaktif](docs/INTERACTIVE_GAMES_UPGRADE.md). Standalone Survival Shooter memakai hotfix DLL. Aset dan pengaturan project terbaru masih memerlukan build Unity penuh.

## Catatan distribusi

- Pastikan lisensi seluruh aset game mengizinkan distribusi ulang.
- File ZIP dan Unity package dikelola melalui Git LFS.
- Installer tanpa code-signing dapat memunculkan peringatan Windows SmartScreen.
- Jangan menghapus repository game lama sampai hasil migrasi dan rilis DenzGames sudah diverifikasi.

