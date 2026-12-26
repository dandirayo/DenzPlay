# SUPER MASTER SPECIFICATION — PHASE 5 (REALISM, DINING, ACTIVE STAFF & DETAILED CHARACTERS)
# PROJECT: "NIGHTCLUB CITY WEB" (HTML5 / CANVAS / VANILLA ES6)
# TARGET: Visual & simulation upgrade on top of Phases 1–4 (100% Vanilla ES6, 60 FPS, Backward-Compatible with localStorage)

## 0. MANDATORY RULES
- Maintain **100% Vanilla HTML5, CSS3, and ES6 Modules** with zero external runtime dependencies.
- **Backward-Compatible:** Existing save data (`nightclub_city_web_v1`) MUST load without errors; all new properties must fall back to safe defaults.
- All new assets must support **4-way rotation (`rotation: 0..3`)** and automatically integrate into the **Offscreen Canvas Shop Thumbnails** system (`generateShopThumbnails()`).
- Write complete, production-ready code with zero placeholders (`// TODO`).

---

## 1. REALISTIC SOFAS & FURNITURE UPGRADE (NO BOXY SHAPES!)
Overhaul furniture rendering in `js/assets.js`. Do NOT render sofas or chairs as rigid isometric blocks/boxes.

### Realistic Canvas 2D Rendering Techniques:
1. **Curved & Plush Geometry (`bezierCurveTo` / `quadraticCurveTo`):**
   - Create helpers `drawRoundedIsoShape()`, `drawCushion()`, and `drawAmbientShadow()`.
   - **Lounge Sofa (`sofa_lounge`), LED Sectional (`sofa_cyber`), & Gold VIP Booth (`vip_booth`):**
     - Render short **sofa legs** (dark wood or metallic gold) at the base corners with soft radial-gradient ambient occlusion shadows touching the floor.
     - Render **distinct plush seat cushions** (2–3 rounded individual cushions instead of a single flat block).
     - Render **curved armrests** and an ergonomically angled backrest.
     - **Leather/Velvet Sheen:** Use multi-stop `createLinearGradient` on each cushion to simulate highlights on top surfaces and dark creases between cushions.
     - **Tufted Button Details:** Add subtle diamond tufting dots/creases on VIP & Lounge sofa backrests.
     - **Throw Pillows:** Add 1–2 angled accent pillows in contrasting colors (gold/magenta/cyan) tucked into the corners.
2. **Realistic Dining Tables & Chairs:**
   - Tabletops with subtle glossy diagonal reflections, beveled edges, slender legs with floor shadows, and chairs with curved backrests.
   - When patrons are dining at a table, **render actual food plates and drink glasses on top of the table surface**.

---

## 2. DINING SYSTEM (DINING AREA, TABLES, CHAIRS & KITCHEN BAR)
Update `js/catalog.js`, `js/buildMode.js`, `js/pathfinding.js`, and `js/ai.js`:

### A. Add New Items to `CATALOG_ITEMS` (New `dining` category or inside `Seating & Dining` tab):
1. `kitchen_bar` — **Neon Tapas & Food Bar** ($650, 2x1, Lv 1, +25 Hype, `isKitchen: true`, `incomeBonus: 30`): Open kitchen counter with food warmers, stacked plates, and illuminated glass display.
2. `dining_set_classic` — **Bistro Table & 2 Chairs** ($280, 2x1, Lv 1, +14 Hype, `isDining: true`, `seats: 2`, `capacityBonus: 2`): Elegant dining table with 2 facing chairs & an LED centerpiece candle.
3. `dining_booth_luxe` — **Plush Dining Booth** ($620, 2x2, Lv 2, +32 Hype, `isDining: true`, `seats: 4`, `capacityBonus: 4`): Curved plush dining sofa wrapping around a dark marble round table.
4. `dining_vip_table` — **Royal VIP Dining Table** ($1,500, 2x2, Lv 4, +85 Hype, `isDining: true`, `isVip: true`, `seats: 4`, `capacityBonus: 4`): Luxury dining table with dark cloth, gold trim, and champagne ice bucket.

### B. Food & Drink Menu (`FOOD_MENU` in `js/catalog.js`):
- Drinks: *Neon Mojito* ($25), *Cyber Martini* ($45), *Gold Champagne* ($120 - Rich/Celebrity).
- Food: *Loaded Nachos* ($35), *Club Burger* ($50), *Neon Sushi Platter* ($85), *Wagyu Steak VIP* ($160 - Rich/Celebrity).

### C. Patron Dining AI Flow (`js/ai.js`):
- Patrons can now roll a **`HUNGRY`** need (in addition to `DANCING`, `THIRSTY`, `TIRED`) whenever the club has at least 1 `kitchen_bar` and 1 dining table (`isDining: true`).
- **New Patron FSM States:**
  1. `SEEKING_TABLE`: Pathfinds to an open chair at a dining table (`dining_*`). Each seat defines exact sitting coordinates and facing direction (`seatOffset`, `facing`) synced with table rotation.
  2. `SITTING_ORDERING`: Patron switches to a **seated pose** in the chair and displays a **Fork & Knife / Burger** thought bubble (or **Glass** bubble if ordering a drink at the table).
  3. `EATING`: Once served (by a Waiter/Bartender carrying a tray or via quick player tap), the food/drink appears on the table in front of them. Patron plays an eating animation for `8–12 seconds`, sharply boosts `happiness`, pays menu price + generous tip (`+$50` to `+$200`) + XP, then leaves the table.

---

## 3. ACTIVE STAFF: TRAY-CARRYING BARTENDERS/WAITERS & INTERVENING BOUNCERS
Upgrade `js/ai.js`, `js/assets.js`, `js/gameplay.js`, and `js/catalog.js`:

### A. Visible Food & Drink Carrying (Bartenders & Waiters)
- Update `STAFF_CATALOG`:
  - `bartender`: Serves drinks at bars AND can deliver drinks to nearby tables.
  - `waiter` (New Staff, hire cost `$450`, max 3): Dedicated to picking up food/drink orders from `kitchen_bar` / `bar_*` and delivering them to seated diners (`SITTING_ORDERING`) or VIP Booths.
- **Visual Staff Delivery Flow (`carryingItem`):**
  1. Staff detects a patron needing a drink (`WAITING_BAR`) or food (`SITTING_ORDERING`).
  2. Staff walks to `kitchen_bar` (food) or `bar_*` (drink) for `0.8s` (prep animation).
  3. Sets `staff.carrying = { type: 'food' | 'drink' | 'champagne', color }`.
  4. **Visual Tray in Hand:** In `assets.js`, while `staff.carrying` is active, render the staff's raised arm holding a **round silver serving tray** carrying a **steaming food plate** (food) or **glowing cocktail glasses / gold champagne bottle** (drink/VIP).
  5. Staff pathfinds to the patron's table, places the order on the table (`table.servedItems.push(...)`), plays `audio.sfxFoodServe()` / `sfxCash()`, spawns floating `+$XX` text, clears `staff.carrying = null`, and moves to the next order.

### B. Bouncer Breaking Up Disputes & Escorting Troublemakers Out
- **Dispute / Argument Event (`DISPUTE`):**
  - When a `TROUBLEMAKER` nears another patron, they can trigger an **active argument**:
    - The target patron stops dancing and enters `ANNOYED` (shocked/stressed icon).
    - The Troublemaker enters `CAUSING_TROUBLE` (animated red clash/lightning icon & exclamation marks between them + `audio.sfxArgue()`).
- **2-Stage Bouncer Action (No Instant Poof!):**
  1. **Stage 1 — Intervening (`INTERVENING`):**
     - Bouncer sprints (`1.6x` speed) to the dispute.
     - Stands directly between the Troublemaker and the victim for `1.2 seconds` with a **break-up animation** (both arms extended firmly, `"STOP!"` / shield bubble + `audio.sfxBouncerStep()`).
     - The victim immediately calms down (`happiness +15`) and resumes clubbing.
  2. **Stage 2 — Escorting Out (`ESCORTING_OUT`):**
     - Troublemaker enters `ESCORTED` state, walking right alongside/in front of the Bouncer.
     - Bouncer physically escorts the Troublemaker across the floor to `ENTRANCE_TILE`.
     - Upon reaching the exit: knockback push animation, red dust/star particles, `audio.sfxKickOut()`, floating text `"EJECTED! +$45"`, then the Troublemaker despawns and the Bouncer resumes patrolling.
  - *Note:* Tapping a Troublemaker manually dispatches the nearest Bouncer at boost speed (or ejects immediately if no Bouncer is hired yet).

---

## 4. DETAILED LAYERED CHARACTERS (PROCEDURAL CHARACTER RENDERER)
Upgrade `drawCharacter()` in `js/assets.js` for all characters (Owner Avatar, 4 Patron Tiers, Celebrities, and Staff):

### Mandatory Character Details:
1. **Layered, Proportional Body:**
   - Soft elliptical floor shadow.
   - **Legs & Footwear:** Pants/shorts/skirts with distinct shoes (sneakers/boots/heels) swinging naturally during walk cycles.
   - **Layered Torso & Outfits:** Rounded shoulders, collars/V-necks, open jackets over inner shirts, belts/neon trims, and bow ties/aprons for Bartenders & Waiters.
   - **Separate Arms & Hands:** Distinct left/right arms with skin-toned hands capable of holding drinks, forks, trays, waving, or extending to break up fights.
2. **Expressive Faces & Blinking:**
   - Smooth oval head with subtle chin/neck shading.
   - **Eyes & Auto-Blink:** Eyes with white specular highlights that **blink automatically** every 3–5 seconds (`blinkTimer`).
   - **Dynamic Eyebrows & Mouth by State:**
     - `DANCING` / `EATING` / Happy: Wide smile + relaxed brows.
     - `HUNGRY` / `WAITING_BAR`: Flat/slightly frowning mouth.
     - `TROUBLEMAKER` / `CAUSING_TROUBLE`: Sharp angry brows + open shouting mouth.
     - `VIP` / `Bouncer`: Dark sunglasses with diagonal white reflection streaks.
3. **Voluminous Layered Hair:**
   - Render back hair layer (long hair/ponytails) behind the head, and front hair/bangs/spiky/pompadour on top with a curved specular highlight for volume.
4. **Seated Pose & Props:**
   - During `RESTING`, `SITTING_ORDERING`, `EATING`, or `VIP_LOUNGING`: lower body `yOffset` with bent forward legs so characters genuinely **sit on sofas/chairs** instead of standing on them.
   - While drinking or eating: animate right hand holding a small glass or lifting food toward mouth.

---

## 5. NEW AUDIO SFX (`js/audio.js`) & FINAL QA CHECKLIST
1. Add 3 new synthesized SFX in `js/audio.js`:
   - `sfxFoodServe()`: Soft restaurant service bell (*ding* warm `1760Hz` harmonic).
   - `sfxArgue()`: Quick low dissonant chatter/buzz when a troublemaker starts a dispute.
   - `sfxBouncerStep()`: Firm low bass thump + short *whoosh* when a bouncer steps in.
2. **Mandatory QA Checklist:**
   - All sofas (`sofa_lounge`, `sofa_cyber`, `vip_booth`, `dining_booth_luxe`) look plush, curved, shaded, and non-boxy—both on the floor and in Shop thumbnails.
   - Patrons sit at dining tables, order food, get served by tray-carrying Waiters/Bartenders, and plates visibly appear on tables.
   - Bouncers sprint to break up disputes and physically escort Troublemakers out the entrance door.
   - All characters feature expressive blinking faces, layered hair/outfits, and proper seated poses at 60 FPS on tablet screens.