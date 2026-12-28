# CHANGELOG & PROJECT STATUS — Club Mania v1.6.0 (Business Empire)

**Branch:** `feat/club-mania-v1.6.0`  
**Versi:** `v1.6.0 Preview` — *Business Empire*  
**Tanggal:** 2026-12-28

## Perubahan Utama v1.6.0
- **Unified EconomyEngine (`js/economySystem.js`):** ledger transaksi tunggal bertanda dengan `txId`, `actionKey` idempoten, pemisahan ketat `sales`, `refund` (berbatas), `bonus`, `cogs`, `payroll`, `dj_fee`, `promo`, `inventory_buy`, `asset_buy`, `asset_sell`, dan `expansion`.
- **Persediaan Rata-Rata Tertimbang:** bahan minuman & makanan dengan stok awal gratis ($0), restock manual & auto-restock opsional maks 1×/pembukaan malam, reservasi stok, remainder preservation, serta jalur pemulihan kas `$0` oleh owner (maks 5×/malam).
- **Strategi Harga & Promo Malam:** Hemat 85% / Standar 100% / Premium 120% (Malam 2+) dengan evaluasi penolakan NPC nyata, serta promo malam opsional Tier 2+ (`Happy Hour`, `Promosi Komunitas`, `DJ Showcase`).
- **Panel Bisnis (`#modal-business`):** tombol `BISNIS` di dock bawah dengan 3 tab (**Ringkasan**, **Kelola**, **Riwayat**), grafik 7 malam, ringkasan hingga 30 malam, rekomendasi berbasis data, dan jeda simulasi otomatis saat dibuka.
- **Integrasi & Save:** migrasi save v1.3/v1.4/v1.5 aman dengan penanda `partialHistory`, tanpa transaksi fiktif.

## Status Tahapan
- Tahap 1 (Skill, Audit, Branch Checkpoint): **SELESAI**
- Tahap 2 (Unified EconomyEngine): **SELESAI**
- Tahap 3 (Integrasi Game, Storage & Versi): **SELESAI**
- Tahap 4 (Panel Bisnis 3-Tab): **SELESAI**
- Tahap 5 (Simulasi 20-Seed & 36/36 Tes): **SELESAI**
- Tahap 6 (Dokumentasi, Packaging ZIP/HTML & Commit): **SELESAI**
