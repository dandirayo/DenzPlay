# ECONOMY AUDIT — Club Mania v1.6.0 (Business Empire)

**Tanggal Audit:** 2026-12-28  
**Basis Kode:** `feat/club-mania-v1.5.0` (`db8646d`) → bercabang ke `feat/club-mania-v1.6.0`

## 1. Inventarisasi Mutasi Kas Sebelum v1.6.0

| Peristiwa / Lokasi Lama | Pemilik | Sebelum v1.6.0 | Masalah Ditemukan | Perbaikan v1.6.0 (`EconomyEngine`) |
|---|---|---|---|---|
| Penjualan minuman/makanan/VIP/tiket (`ai.js`) | `CrowdManager` | `addCash(payout, true)` | Tercampur dengan bonus & hadiah misi di `grossIncome` | Kategori `sales` + pengurangan stok tertimbang (`cogs`) + `actionKey` unik per pesanan |
| Bonus Malam 1 (`ai.js:846`), Misi (`missions.js:203`), Dance (`danceSystem.js`) | `CrowdManager` / `MissionManager` / `DanceManager` | `addCash(bonus, true)` | Masuk ke `grossIncome` sehingga memicu/menggelembungkan laporan penjualan | Kategori `bonus` terpisah dari `sales` (tidak memicu target penjualan) |
| Gaji staf (`main.js:_processHourlyPayroll`) | `NightclubApp` | `state.cash = Math.max(0, cash - paid)` | Tidak prorata & tidak tercatat sebagai transaksi bertanda | Kategori `payroll` pada 4 titik (150/300/450/600s) + dukungan prorata |
| Fee DJ (`djSystem.js:174`) | `DJManager` | `state.cash -= def.hourlyRate` | Tidak tercatat di ledger terpadu | Kategori `dj_fee` tanpa penggandaan kontrak vs berkala |
| Beli/jual furnitur & upgrade DJ (`buildMode.js`) | `BuildManager` | `state.cash -= cost` / `addCash(sellValue, false)` | Tidak tercatat di arus kas aset | Kategori `asset_buy` / `asset_sell` (terpisah dari laba operasional) |
| Ekspansi klub (`buildMode.js:expandClub`) | `BuildManager` | `state.cash -= nextDef.cost` | Tidak tercatat di ledger | Kategori `expansion` dengan validasi ulang & rollback bila save gagal |
| Beli stok minuman/makanan (Baru v1.6.0) | `EconomyEngine` | Belum ada | — | Kategori `inventory_buy` (mengurangi kas 1×; pemakaian dicatat sebagai `cogs` tanpa memotong kas lagi) |
| Promo malam opsional Tier 2+ (Baru v1.6.0) | `EconomyEngine` | Belum ada | — | Kategori `promo` (dipotong 1× saat konfirmasi, hasil aktual terpisah dari proyeksi) |

## 2. Rumus Rekonsiliasi Baku
- `Penjualan Bersih = sales - refunds`
- `Laba Operasional = Penjualan Bersih - cogs - payroll - dj_fee - promo - opex`
- `Kas Akhir = Kas Awal + Σ(seluruh transaksi kas bertanda)`
- `Nilai Stok Akhir = Nilai Stok Awal + Pembelian Stok - COGS Terpakai`
- `Kekurangan Dana Ekspansi = max(0, Harga Ekspansi - Kas Tersedia)`
