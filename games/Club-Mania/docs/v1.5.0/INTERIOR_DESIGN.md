# INTERIOR DESIGN & LIGHTING — Club Mania v1.5.0

## Palet Warna Baru (Living Nightclub)
- **Background:** `#080B18`, `#101329`
- **Interior:** `#211D38`, `#31274A`, `#493558`
- **Primary Neon:** `#28E9F5` | **Secondary Neon:** `#F34CB5` | **Premium Accent:** `#FFC666` | **Positive:** `#64E8AA`

## Batas Tier & Ekspansi Progresif
- **Tier 1 — Mini Lounge (6×6):** Ruang awal intim dengan batas partisi neon/kaca yang jelas dan area luar berpola ubin teras arsitektural (bukan kekosongan hitam polos), lengkap dengan lencana ekspansi `EXPAND TIER 2`.
- **Tier 2 — Urban Club (8×8):** Ruang lebih lega untuk lounge sofa, bar, dan disco ball.
- **Tier 3 — Grand Nightclub (14×14):** Ruang penuh untuk VIP lounge, zona makan, dan photo booth.
- **Preset Tata Ruang Opsional (`js/layoutPresets.js`):** Tidak pernah memindahkan furnitur pemain secara otomatis; menyediakan `previewPreset()`, rincian biaya item yang kurang, `confirmPreset()`, `cancelPreview()`, dan `undoLastPreset()`.

## 15 Item Katalog Dekorasi Baru
`indoor_plant`, `neon_wall_sign`, `led_wall_strip`, `acoustic_panel`, `glass_partition`, `velvet_rope`, `decor_column`, `hanging_lamp`, `lounge_rug`, `cocktail_display`, `vip_sign`, `photo_booth`, `wall_screen`, `ambient_floor_light` (+ `disco_ball`). Item lantai seperti `lounge_rug`, `hanging_lamp`, `led_wall_strip`, dan `ambient_floor_light` bertanda `isFloor: true` agar tidak menghalangi jalur NPC.

## 8 Preset Pencahayaan Dinamis (`js/lightingSystem.js`)
`Neon Pulse`, `Sunset Lounge`, `Midnight Blue`, `Cyber Purple`, `Tropical Party`, `Golden VIP`, `Underground Red`, dan `Crystal Ice` — merespons BPM, energi kerumunan, Hype Drop, serta opsi `reducedLighting` dan `reducedMotion`.
