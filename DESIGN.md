# STOOP EMPIRE 3 — design & contracts

Cartoon idle-clicker. Portrait phone, offline, WebView + Canvas 2D + DOM, vanilla ES modules, no build step.
Pitch: *Your house blows up. You live in a box. You own one tin can and one seed. Take over the city.*
Tone: goofy crime cartoon (Bloons TD look, Schedule 1 premise). Comedy, never grim. No real drug-making information,
no gore, no real brands or real people, no slurs. The game never says how anything is really made.

## 1. The loop (one screen, no tab-hopping)

```
┌──────────────────────┐
│ CASH  $/s   hype bar │  HUD
│   STREET (canvas)    │  Jay + home on the left, customers walk in from the right. TAP = sell
│   HOTBAR (canvas)    │  your 2 chosen plants. TAP = grow faster, ripe = harvest
│   PANEL (DOM)        │  upgrade list. Swipe UP = taller, swipe DOWN = GROW ROOM: all 8 plants
│   NAV (DOM)          │  Grow / Crew / Lab / Empire / Drip
└──────────────────────┘
```

1. **Grow** product in pots → goes to the **stash**. Product is *ammo*.
2. **Sell**: each customer has a *demand* bar (units). Tap = Jay sells `tapPower` units for `price` each. Filling the bar = happy customer + tip.
   Out of stock → customer taps his foot; go tap your plants. There is always something useful to tap.
3. 10 customers clear a **block**. Every 5th block is a **boss** with a 30s timer (rival out-hustle battle). You have to stockpile first.
4. Cash buys pots, crew (auto-sell), auto-growers, hideouts. Milestones at 10/25/50/100/… double output.
5. **Hype**: fast tapping fills the meter → **FEVER** (10s, x3 pay, neon, money rain).
6. **5-0**: heat builds; a cop strolls through. Hold HIDE → Jay ducks in the box. Tap to sell while he's watching → busted. Hide well → bonus.
7. **Pablo the pigeon** flies by with a stolen package: tap him for a random buff.
8. **Market**: drug-wars prices per product swing, with news events; dump surplus stash on spikes.
9. **Lab**: mix silly ingredients into a product for effects and multipliers; discover recipes.
10. **Drip**: crates drop gear with rarities, worn visibly by Jay.
11. **Skip Town** (prestige): start over in a box with permanent Street Cred and perks.

## 2. Canonical ids (art, UI and engine all use these)

- Products (`p1..p8`): p1 Ditch Weed, p2 Bodega Haze, p3 Purple Stoop, p4 Sour Landlord, p5 Disco Shrooms (mushrooms), p6 Moon Cactus (glowing blue), p7 Alien Breath (tentacly alien plant), p8 Crown Kush (gold)
- Crew (`c1..c8`): c1 Mo (best friend, BMX), c2 Grandma Pearl (sells from her purse), c3 Taco Cart Flaco, c4 Ice Cream Terry, c5 DJ Static, c6 Officer Dirty (crooked cop), c7 Yacht Chad, c8 HUSTLE-BOT 9000
- Hideouts: `box tent van trailer apartment growhouse warehouse mansion island`
- Districts/bosses (`b1..b8`): Ash Street/Knuckles, Park Row/Red Vic, The Narrows/Saint, Neon Mile/Big Mona, West Docks/Duke, Iron Hill/Grit, Highbridge/The Judge, Crown Square/Crown. Mid-boss `rival` (generic rival dealer).
- Customers (`k1..k12`), VIP `vip`
- Ingredients: `cola hotsauce gummies donut coffee pickle glitter battery banana cheese bubblegum moonrock`
- Gear slots `head face neck fit feet`; items listed in web/js/data.js
- Skills: `flash miracle party lowkey`

## 3. Art contract

Every art module: `web/js/art/<name>.js`, `export const X = { id: { w, h, svg } }`. `svg` is inner markup only.
Plain shapes/paths/gradients; no filters, no `<text>` unless converted to paths/simple shapes, no external refs, no `<image>`, no scripts.
**Prefix every gradient/clip id with the sprite id.** Preview with `node tools/preview.mjs web/js/art/x.js out.png` and LOOK at it; iterate until it is genuinely good.

**Style bible** — Bloons TD 6 / Clicker Heroes sticker look:
- Thick, uniform dark outline `#1d1030` (5–6 units at 200-unit character size; 4–5 on 100-unit icons), round joins and caps.
- Flat saturated fill + ONE darker shade shape (light comes from top-left) + small white-ish highlights. No fuzzy gradients as shading; gradients only for sky/glow/metal.
- Chibi proportions: head ≈ 45% of height, big expressive eyes, chunky hands, small legs. Strong silhouette readable at 60px.
- Palette: night purple `#2a1245`, violet `#5b2a86`, magenta `#ff3d9a`, sunset orange `#ff8a2b`, gold `#ffc21a`, weed green `#5fd43a`/`#2f9e2f`, cyan `#35d6ff`, cream `#fff3d6`, red `#ff4545`.
- Bright, warm, funny. If it looks like clip-art or programmer art, redo it.

Sizes: characters 200×260, feet on y=250, centre x=100. **Jay, Mo and crew face RIGHT; customers and bosses face LEFT.** Bosses may be 260×300 (feet y=290, centre 130).

| module | sprites |
|---|---|
| `heroes.js` | `jay_idle jay_blink jay_sell` (arm out, offering a baggie) `jay_cheer jay_shock jay_soot` (burnt, smoking hair) `jay_sad jay_hide` (upside-down cardboard box with eyes peeking from the hand-hole) `jay_head` (100×100 icon), gear overlays `gear_<itemid>` drawn on the same 200×260 canvas to line up with idle/blink/sell/cheer; `icon_gear_<itemid>` 100×100; `cop cop_look` (torch, suspicious), `pablo pablo2` (pigeon two wing frames carrying a package, 120×100) |
| `customers.js` | `k1..k12` + `k1_happy..k12_happy`, `vip vip_happy` |
| `rivals.js` | `rival rival_mad b1..b8 b1_mad..b8_mad`, crew `c1..c8`, crew head icons `c1_head..c8_head` (100×100) |
| `places.js` | for each hideout: `bg_<id>` 480×520 opaque street backdrop, ground/feet line y=440; `home_<id>` 240×220 transparent, base y=214, sits behind Jay on the left; `shelf_<id>` 480×150 opaque grow strip, pots stand on y=122 |
| `plants.js` | `p1_1..p8_4` growth stages 1–4 (4 = ripe, glowing), 120×140, stem base at (60,136); `pot_p1..pot_p8` 120×70 containers (p1 = tin can … p8 = gold), rim top y=6, base y=66; `bag_p1..bag_p8` 100×100 product icons |
| `icons.js` | 100×100: `ic_cash ic_tooth` (gold tooth = premium currency) `ic_cred ic_grow ic_crew ic_lab ic_empire ic_drip ic_market ic_hideout ic_perk ic_trophy ic_quest ic_settings ic_sound ic_mute ic_music ic_heat ic_hype ic_tap ic_auto ic_lock ic_check ic_star ic_clock ic_up ic_down ic_info ic_close ic_gift ic_skull ic_stash ic_speed ic_crit ic_skip ic_moon`, `sk_flash sk_miracle sk_party sk_lowkey`, `ing_<ingredient>`, `crate_common crate_rare crate_epic crate_legend` + `_open` versions, `fx_bill fx_coin fx_star fx_heart fx_leaf fx_smoke fx_spark fx_gem`, `box_flap`, `siren`, `logo` (600×260, "STOOP EMPIRE" lettering as paths/shapes) |

## 4. Runtime modules

- `js/sprites.js` registry: `register, svg(id,cls), dataUri(id), draw(ctx,id,x,y,{scale,rot,sx,sy,flip,alpha,ax,ay}), preload(ids)`
- `js/data.js` tables, `js/engine.js` pure game state (no DOM). API documented at the top of engine.js.
- `js/audio.js` `export const audio = { unlock(), sfx(name, opts), music(mode), setSound(b), setMusic(b), pause(), resume() }`. WebAudio synthesis, no files.
  sfx: `tap sell crit bignote combo fever_start fever_end grow harvest ripe plant buy buy_big milestone unlock nocash customer_happy customer_in boss_in boss_win boss_lose cop_in cop_warn hide busted smooth lamp_on lamp_off lamp_warn lamp_pop pigeon crate_shake crate_open rare legend quest cash_big mix_drop mix_stir mix_done discover market_up market_dump prestige click tab explosion whoosh rain sad pop sting`
  music modes: `none street fever boss cop cutscene lab`
- `js/cutscene.js` `export function playIntro(container, { audio, onDone })` → returns `{ skip() }`; `playSkipTown(container, {audio,onDone})`.
- `js/stage.js` canvas renderer + input. `js/ui.js` DOM HUD/panels/popups. `js/main.js` boot, loop, save, native bridge.
- `js/native.js` wraps the Android bridge (`haptic(kind)`, `save`, `load`, `insets`) with browser fallbacks.

## 5. Hard rules

- 60fps on a mid-range phone: no layout reads in the frame loop, pooled particles, no canvas `shadowBlur`/`filter`.
- Fully playable one-handed; tap targets ≥ 44px; nothing under notches (CSS vars `--sat --sab`).
- Works from 320×568 to 430×932 and 20:9+ screens. No horizontal scroll, no clipped text.
- Everything offline. No network, no analytics, no ads, no purchases.
- Own only the files you were assigned. Don't run git commands that change state.

## 6. Version 3.1: less on screen, harder fights, slower climb (owner feedback)

Owner's words: "colors are good, theme is perfect, it just feels a little cluttered… a lot of stuff on the screen at once. I want to be able to
swipe stuff away, or compact some of the stuff, or make the menus more compact. Look at popular mobile game UIs… the one that comes to mind is Clicker Heroes."
"Pacing is too quick… I want players to lose a fight and have to go back and farm a bit, do some upgrades, then beat the boss. Like a Roblox simulator, a little more grindy."

**What Clicker Heroes style games do, and we copy (structure only, never their art):**
one clear hero area with a single health bar over the target; one slim row for zone progress; one list of same-height rows with ONE button each;
one cycling x1/x10/x100/MAX button instead of a four-part bar; skills as a slim column of small icons at the edge; tabs as icons; losing a boss drops you to farming
with a clear "fight again" button; everything not needed right now is hidden until it is.

**Rules for v3.1**
1. *Calm by default.* At rest, on 412x915, the street shows at most: cash line, one progress line, the customer + one bar, hype line, skill icons. Nothing else permanent.
2. *One message at a time.* Goals, trophies, news, unlocks share one slot at the top; queued, short, swipeable away sideways; trophies earned together merge ("3 TROPHIES +6%").
3. *Every overlay can be swiped away* in the direction it came from, or tapped. The goal collapses to a small round chip with a progress ring; tap to open, swipe to stow. It pops by itself only when new or claimable.
4. *Show it when it matters.* Locked tabs, locked skills, zero counts, unaffordable extras and tutorial hands are hidden, not greyed out. One teaser at most.
5. *One number per thing.* No duplicate stats. Details live behind a tap on the row/sprite.
6. *Rows ≤ 56px* (48 on small phones): icon, name + level, one stat line, one button. Milestone progress is a thin line on the row's edge.
7. Colours, fonts, chunky outline buttons and the jokes stay. This is subtraction, not a new theme.

**Boss rules (engine.js header has the API):** bosses make moves you must counter by tapping them; rage below half; losing sets `s.rematch` customers to serve before you can fight again;
`bosslose` says how close you were and what was short; `bossTips()` says what to buy.

## 7. Character anatomy (owner rejected a thin-line "inked" redesign: keep the BIG BOLD OUTLINES and the detailed cartoony faces)

The style is right; bodies that make no sense are not. For every arm and hand, in every sprite and variant, answer these before calling it done:
1. *Hanging arm:* hand hangs from the wrist, fingers/knuckles point DOWN, wrist enters from the TOP. We see the back of the hand or its thumb side; the thumb is on the side nearest the body's front, pointing forward/down. Never fingers up, never a frontal "holding a bar" fist on a hanging arm.
2. *Raised or holding hand:* the wrist enters from the forearm's direction, fingers wrap AROUND the object (object passes behind the fingers, in front of the palm), thumb on the opposite side from the fingers.
3. Left and right hands are mirror images; thumbs never both on the same side unless the poses really differ.
4. Shoulder -> elbow -> wrist is one believable chain with the same length on both sides; nothing floats, no limb grows out of the chest or passes through a prop, body or beard.
5. Legs reach the hips, both feet stand on the ground line, props are held or standing, not hovering or clipping.
6. Four fingers or mitten-with-three-lines, same count on every hand of a character. Eyes, nose, mouth sit on one face plane.

## 8. Version 4: start from nothing, story, map, phone (owner's direction; overrides anything older that disagrees)

Owner: "I want to start from nothing. Stuff should progressively unlock as you play. You start with one thing to do: tap one plant and tap the screen to sell it. That's it. No upgrades or nothing.
You slowly unlock the upgrades and the co-workers and the people you meet. A bunch of short little cutscenes… a story. Box, tin can -> park bench in the middle of the city -> motel -> apartment -> trap house…
I want it to be significant. Maybe there's a map tab and you can see how far you've made it, and scroll back. A game players play for multiple days, addicting, they think about it and want to come back.
Main focus: a drug dealing simulator, idle, AFK: Schedule 1 + DarkRP + Clicker Heroes + Cookie Clicker. Art is good, just a little too bubbly."

1. **`game.has(id)` is the only gate.** If a feature (data.js FEATURES) is not open, NOTHING of it is on screen: no lock icon, no greyed tab, no empty bar, no zero. A new game shows a tin can, a street, and not one number. The panel and tab bar do not exist until 'grow'; the tab bar appears only with the second tab.
   Tabs: grow('grow') crew('jay') map('map') market('market') lab('lab') drip('drip') empire('home'). Hotbar slot 2 with 'seeds'. Room swipe with 'room'. Hype line with 'hype'. Block strip with 'blocks'. Goal chip with 'goals'. Skills with 'skills'. Auto with 'auto'. Phone chip with 'phone'. Trophies/stats sections with 'trophies', daily with 'map', Skip Town with 'skip'.
2. **Opening a feature is a moment.** On 'feature' { f } with f.say: one compact card (icon, title, line), then the thing itself flies/slides into its place and pulses until used once. One at a time.
3. **Story:** main.js plays scenes from js/story on the engine's 'story' event at the next calm moment. The Map lists the seen ones for replay.
4. **Homes** are the chapters: box bench motel apartment trap growhouse warehouse mansion island. Each opens after that district's boss.
5. **Map tab:** full-screen, scrollable city; every block a node on the road; beaten boss blocks are YOUR corners that fill with cash (`corners()`, `collectCorner`), homes, you-are-here pin, fog ahead, previous cities behind.
6. **Phone:** texts with orders (`s.orders`, `deliver`). Hours-long, no punishment for ignoring.
7. **Less bubbly UI:** tighter corners (8-10px instead of 16-22), fewer pills, flatter buttons (no glossy highlight bands), slightly thinner outlines on small things. Same colours, same fonts.

## 9. Early automation and visible upgrades

1. **Helpers** (`RIGS` in data.js, `rig` on each pot): drip bottle (30% of full speed, feature `rig` after 60 harvests, about minute 4), egg timer (60%, from 110 harvests), then the auto-grower (block 7). `g.tended(i)` is the one number everything uses: ticking, idle income, offline. Tapping always beats a helper. `g.helperOffer()` is the single next step, shown as one row in GROW.
2. **Everything you buy for a plant shows on it.** `js/stage/plantmods.js` has the list (`MODS`: what, when, where); nothing is saved, it follows from level, helper and upgrades. New things pop in with a puff and their name. Better things replace the first cheap ones, so a pot never wears everything.
   Painted art is listed in `js/art/raster.js`; `js/art/plantmods.js` keeps the old drawings. Keep ids, sizes and anchors when replacing:
   `mod_tape 50x34` (LV 3-24) `mod_soil 96x22` (6) `mod_thermo 22x54` (10-49) `mod_fan 60x78` + `mod_blades 44x44` (15, blades spin about the middle, hub 42 above the foot) `mod_lamp 96x54` (20, hangs from the top) `mod_badge 42x42` (25) `mod_flag 54x76` (35, pole at x=7) `mod_chain 112x54` (50) `mod_ring 128x128` (100, turns) `mod_drip 62x152` (stake at x=7, faces right, drop falls from y=72) `mod_timer 48x54` (dial centre 24 above the foot, hand is drawn live) `mod_hand 68x106` (grower, base at x=21, faces right) `mod_feed 26x58` (first plant upgrade) `mod_gem 40x36` (second) `ic_bottle 100x100` (shop icon).
3. **Pablo** comes from block 4 (`PABLO` in data.js). Catching him while a bonus or FEVER runs makes it last 8 s longer. He brings no teeth before the DRIP tab opens. `FLAGS` in data.js is empty; put future try-outs there, switched off.
4. `node tools/moments.mjs 60 normal|naive 3 [flag,crank=.9]` prints buys, unlocks and surprises per minute and the emptiest stretches.
5. **Crank the Lamp** (`LAMP` in data.js, rules in engine.js, screen in `js/stage/lamp.js`). From block 12, a hotbar plant with a lamp (LV 20) can be pushed to x3 of its own speed by tapping the lamp. Heat climbs for 20 s; the last 6 s are a loud warning; then it pops: a minute of dark for that plant and some 5-0 heat. Tap again in time and it only cools for 11 s (shorter after a short go, so longer rides pay).
   - It never takes money, stock, plants or levels. The x3 is added to other growth bonuses, never multiplied with them. `idleIncome`, `prodRate`, `flow` and offline ignore it; `prodNow` and `boost(i)` are for display only.
   - A lamp can only pop while the player can see and reach it. `game.hold` (small cards) freezes it, `game.coolLamps()` (menus, map, tall list, scenes, background) switches it off, and so do bosses, cops, a full stash and leaving the hotbar. A ripe plant waiting for a tap does not heat up, and a tap on it always harvests.
   - Ice Pack (`u_k1`, after 3 cranks) halves the cooling, Overclocker (`u_k2`, after 10) makes it x4. Players who never crank never see them.
   - Placeholder art in `js/art/plantmods.js`: `ic_lamp 100x100` (card icon) `mod_lampx 96x54` (broken lamp, same anchors as `mod_lamp`) `mod_pull 14x38` (pull cord, hangs from its top) `mod_cooler 40x34` (left on the lamp, also the upgrade's icon) `mod_over 38x40` (right on the lamp, also the upgrade's icon). Sounds: `lamp_on lamp_off lamp_warn lamp_pop`.
   - `node tools/flows.mjs OUT WxH lamp --web` tests it with real touches. Bots: `play({ crank: .9 })` rides well, `careless({ crank: .5 })` lets half of them pop.
