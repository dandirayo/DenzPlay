# ANIMATION SYSTEM — Club Mania v1.5.0

## State Machine (31 State)
Diimplementasikan di `js/characters/characterPoses.js` dan `js/characters/characterAnimator.js`:
`IDLE`, `WALKING`, `RUNNING`, `ENTERING`, `LOOKING_AROUND`, `WAITING`, `TALKING`, `LISTENING`, `LAUGHING`, `GREETING`, `WAVING`, `DANCING`, `DRINKING`, `EATING`, `SITTING`, `STANDING_UP`, `ORDERING`, `PAYING`, `TAKING_PHOTO`, `CHEERING`, `CLAPPING`, `CHECKING_PHONE`, `FLIRTING`, `DISAPPOINTED`, `ANGRY`, `TIRED`, `LEAVING`, `CLEANING`, `SERVING`, `DJ_PERFORMING`, `SECURITY_ESCORT`.

## Karakteristik Teknis
- **Frame-rate independent:** seluruh transisi memakai `alpha = 1 - Math.exp(-12 * clampedDt)` (`dt <= 0.1`) sehingga tidak ada snapping antar state.
- **Orientasi 8 Arah:** `resolveDirection8(dx, dy)` memetakan gerak grid isometrik ke 8 arah (`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`) dan profil pandangan `front`, `side`, serta `back`.
- **12+ Rutinitas Dansa Sinkron BPM:** `basic_groove`, `side_step`, `disco_point`, `shuffle`, `hip_swing`, `body_wave`, `hands_up`, `spin_move`, `robot`, `two_step`, `party_jump`, `freestyle` (+ 4 alias klasik).
- **Mikro-perilaku Idle:** napas halus, kedipan acak, perpindahan berat badan, cek ponsel, dan merapikan rambut/pakaian.
- **Aksesibilitas:** saat `reducedMotion` aktif, amplitudo gerak beat dan partikel diredam otomatis.
