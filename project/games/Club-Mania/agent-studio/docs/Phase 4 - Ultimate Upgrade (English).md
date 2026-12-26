# MASTER SPECIFICATION — PHASE 4 (ULTIMATE UPGRADE)
# PROJECT: "NIGHTCLUB CITY WEB" (HTML5 / CANVAS / VANILLA ES6)
# TARGET: Full feature upgrade on top of Phases 1–3 (Backward-Compatible with localStorage)

## 0. INTEGRATION & QUALITY RULES
- Maintain **100% Vanilla HTML5, CSS3, and ES6 Modules** with zero external runtime dependencies.
- **Backward-Compatible:** Existing save data (`nightclub_city_web_v1`) MUST NOT break. If new fields (`rotation`, `avatar`, `wardrobe`) are missing in older saves, auto-populate them with safe defaults.
- All new features must remain lightweight at 60 FPS on tablet browsers (served via Termux local server) and fully touch-friendly.
- Write complete, production-ready code with zero placeholders (`// TODO`).

---

## 1. PRECISION ASSETS, 4-WAY ROTATION & SHOP THUMBNAILS (METHOD 2)
Upgrade `js/assets.js`, `js/buildMode.js`, and `js/engine.js`:

### A. 4-Way Rotation (`rotation: 0 | 1 | 2 | 3`)
- Every placed grid item now stores a `rotation` property (default `0`):
  - `0`: Front-Right (Default)
  - `1`: Front-Left
  - `2`: Back-Left
  - `3`: Back-Right
- **Footprint Dimension Swap:** When `rotation === 1` or `rotation === 3`, automatically swap item width and height (`effectiveW = item.h`, `effectiveH = item.w`) for grid collision checks (`buildMode.js`) and pathfinding (`pathfinding.js`).
- **Uniform 2:1 Isometric Perspective:**
  - Ensure all drawing functions in `assets.js` (`dj_booth_*`, `bar_*`, `sofa_*`, `vip_*`, `speaker_stack`, etc.) accept `rotation` and render front/back faces, backrests, and turntables accurately in a consistent 2:1 isometric projection.
  - The `[↻ ROTATE]` button in the Build Mode confirm bar and Edit/Move menu rotates the ghost preview or selected item in real time (`(rot + 1) % 4`) and triggers `audio.sfxClick()`.

### B. Auto-Generated Shop Thumbnails (Offscreen Canvas)
- Implement `generateShopThumbnails()` in `js/assets.js`:
  - Use an `OffscreenCanvas` (or hidden `96x96` `<canvas>` scaled by `devicePixelRatio`) to render every item from `CATALOG_ITEMS` using the **exact same** isometric drawing function used on the club floor.
  - Cache the resulting `dataURL` strings inside a `Map` (`thumbnailCache.get(item.id)`).
- In `js/buildMode.js`, display the cached `dataURL` as `<img class="shop-item-thumb">` inside each Shop item card in `#drawer-shop`. This guarantees 100% identical perspective and visuals between the Shop and the club floor.

---

## 2. MAIN MENU & PAUSE SYSTEM
Update `index.html`, `css/style.css`, `js/engine.js`, and `js/main.js`:

### A. Main Menu (`#main-menu-overlay`)
- Replace the initial splash overlay with a sleek neon **Main Menu** layered over a subtly blurred live-animated club preview in the background.
- Available buttons:
  1. `CONTINUE CLUB` (visible if a `localStorage` save exists, showing summary info: Level & Cash).
  2. `NEW CLUB` (if a save exists, show a brief confirmation prompt before resetting).
  3. `SETTINGS` (opens audio/FPS/export save modal).
- Clicking `CONTINUE` or `NEW CLUB` unlocks the Web Audio API and enters gameplay.

### B. Pause Menu (`#pause-overlay`)
- Add a Pause button (`⏸`, `#btn-pause`) in the top-right corner of `#hud-top`.
- While paused (`engine.isPaused = true`):
  - Freeze simulation updates (`dt = 0` for AI, DJ cooldowns, event timers, and particles) while keeping the canvas rendered.
  - Pause/mute background music via `audio.setPaused(true)`.
  - Display `#pause-overlay` with:
    - `RESUME`
    - `SAVE NOW`
    - `WARDROBE`
    - `SETTINGS`
    - `BACK TO MAIN MENU` (auto-saves before returning to the Main Menu).

---

## 3. MAIN CHARACTER (OWNER / DJ AVATAR) & WARDROBE
Create a new module `js/wardrobe.js` and integrate it into `js/ai.js`, `js/assets.js`, and `js/gameplay.js`:

### A. Owner Avatar Inside the Club
- Spawn 1 special **Owner/Player Avatar** entity inside the club with a subtle crown/`"YOU"` indicator above their head.
- **Controls & Behavior:**
  - **Tap-to-Walk:** Tapping an empty floor tile (when not in Build Mode and not tapping a VIP/Troublemaker/Thirsty Clubber) walks the Avatar to that tile using A* pathfinding.
  - **Auto-Greet & Aura:** When idle or walking near patrons, the Avatar waves and grants a gentle `+Happiness` aura.
  - **DJ Mode:** Activating `HYPE DROP` on the DJ Deck automatically moves the Avatar behind the DJ Booth to perform a live DJ animation for the duration of the drop.

### B. Wardrobe System (Free & Paid)
- Add a `WARDROBE` (`#btn-wardrobe`) button to `#hud-bottom` that opens `#modal-wardrobe`.
- Show a live Avatar preview (mini `120x120` canvas) inside the modal that updates instantly as items are selected.
- Customization Categories:
  1. **Skin Tone & Hair** (6 skin tones, 6 hairstyles + hair colors — **Free**).
  2. **Outfits** — Mix of **Free** and **Paid (Cash + Unlock Level)**:
     - *Free (Unlocked from start):*
       - `outfit_casual`: Street Tee & Jeans ($0)
       - `outfit_clubber`: Neon Hoodie ($0)
       - `outfit_classic`: Black Shirt & Vest ($0)
     - *Paid (Purchased with Cash, grants small passive perks):*
       - `outfit_dj_cyber`: Cyber LED Jacket ($450, Lv 2, `+5% Hype`)
       - `outfit_suit_gold`: Gold Trim Tuxedo ($1,200, Lv 3, `+10% Tips`)
       - `outfit_popstar`: Holo Popstar Fit ($2,500, Lv 5, `+15% VIP Chance`)
       - `outfit_sultan`: Diamond Crown Suit ($5,000, Lv 7, `+15% All Income`)
  3. **Accessories** (Free: None, Classic Shades; Paid: Neon Headphones `$300`, Gold Chain `$800`, Neon Crown `$2,000`).
- Purchased items are saved permanently in `unlockedWardrobe` and can be swapped freely at any time.

---

## 4. PATRON TIERS & CELEBRITIES (FOLLOWERS & VIRAL SYSTEM)
Upgrade `js/ai.js`, `js/assets.js`, `js/gameplay.js`, and `js/events.js`:

### A. 4 Patron Tiers (`tier`)
Every spawning patron belongs to one of 4 tiers with distinct visuals and economic behavior:
1. **Budget / Poor (`tier: 'poor'`)**:
   - **Visual:** Simple casual clothing in muted tones, no aura.
   - **Economy:** `0.7x` entry fee, rarely buys expensive drinks (spends more time dancing to keep the floor lively), small tips (`$2–$5`).
   - **Role:** Essential for keeping the dance floor active and lively in early levels.
2. **Regular / Middle (`tier: 'regular'`)**:
   - **Visual:** Standard neon/clubwear outfits.
   - **Economy:** `1.0x` entry fee, balanced dancing, bar orders, and seating. Standard tips (`$8–$15`).
3. **Rich / High-Roller (`tier: 'rich'`)**:
   - **Visual:** Luxury suits/dresses with gold/purple accents, sunglasses, and subtle sparkles.
   - **Economy:** `2.0x` entry fee, prioritizes high-end bars & VIP booths, pays `2.5x` for drinks, generous tips (`$35–$80`).
   - **Spawn:** Probability increases with higher Star Rating and Club Hype.
4. **Celebrity / Artist (`tier: 'celebrity'`)**:
   - **Visual:** Flashy star outfit, rotating neon/gold star aura at their feet, and a floating **Follower Badge** above their head (e.g., `★ 120K`, `★ 850K`, `★ 2.4M`, `★ 12M`).
   - **Name & Follower Generator:** Include a roster of stylized artist names (e.g., *DJ Nova, Luna V, Lil Kairo, Zara X, Raka Beats, Chloe Lux, Axel Prime*) across follower tiers:
     - *Rising Influencer:* `50K – 250K` Followers
     - *Pop Star:* `500K – 2.5M` Followers
     - *Mega Superstar:* `5M – 20M` Followers (spawns when Star Rating >= 3.5 & VIP Booth is placed).

### B. Celebrity "VIRAL POST" Mechanic
- When a Celebrity enters, trigger a Toast notification: `"⭐ CELEBRITY ARRIVED! DJ Nova (2.4M Followers) entered your club!"` + `audio.sfxVipArrive()`.
- The Celebrity heads to a `vip_booth` (or dance floor if full) and displays a pulsing **Camera / Gold Star** icon.
- When the player taps to serve them (or the Owner Avatar greets them) before patience runs out:
  - Awards a massive tip (`$150` to `$600` scaled by follower tier).
  - Triggers a **VIRAL BOOST** for 25–40 seconds:
    - Renders brief camera-flash effects and floating heart/fire particles on the canvas.
    - Displays a special event banner: `"🔥 VIRAL! DJ Nova (2.4M) posted your club! Crowd & Hype EXPLODING!"`
    - Boosts patron spawn rate by `2.5x`, dramatically increases Rich patron odds, and grants temporary bonus Hype (`+30` to `+150` based on follower count).

---

## 5. PERSISTENCE UPDATE (`js/storage.js`) & QA CHECKLIST
1. Ensure `storage.js` saves and restores:
   - `rotation` for every item in `placedItems`.
   - `avatar` (`skin`, `hair`, `hairColor`, `outfit`, `accessory`, `unlockedWardrobe`).
   - `stats.celebritiesServed` and `stats.viralCount`.
2. Ensure `PAUSE`, `WARDROBE`, `ROTATE`, and `MAIN MENU` buttons are cleanly laid out on both landscape and portrait tablet viewports without overlapping.
3. Final verification: zero console errors, all Shop thumbnails render with uniform isometric perspective, 4-way rotation works on all furniture, and the Owner Avatar walks and swaps outfits smoothly.