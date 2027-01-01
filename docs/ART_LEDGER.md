# Art ledger

Every sprite is being repainted, one step at a time. A picture is **integrated** only after someone looked at it at full size, zoomed into every hand, face and joint, and then saw it in the running game.

## How it works
- Pictures live in `web/art/*.webp`, are listed in `web/js/art/raster.js`, and replace the vector with the same id. `web/js/sprites.js` explains the entry types (vector, picture, layers).
- `tools/art-pack.py check|put|pair|full|cells` checks transparency, cuts, scales and registers. Characters: 3 px per sprite unit. People stand on y=250 (bosses y=290).
- `tools/boss-shots.mjs out WxH 10` takes the VS card, stare-down, fight and rage of the boss on that block. `EQUIP='{"head":"cap"}'` dresses Jay.
- Style: ink outline #1d1030, very thick; flat colour, one shadow shape; small highlights. Jay, Mo, crew face right; customers and bosses face left.

## Lessons from rejected pictures
- **Fists: always show the back of the hand.** Four separate fingers stacked in a row, thumb as one simple shape on top. The owner rejected fists seen from the front ("horrible"): the fingers melted into a second ball of palm.
- Open hands: ask for separately outlined fingers that can be counted, or they melt into the palm.
- Workers must redraw, never patch rectangles by script: the pasted patches left visible seams.
- A new body under an old outfit shows two pairs of hands. An outfit is repainted in all four bodies or not at all.
- Do not ask for "darker" skin on an angry figure: it came back as another person. Same base tone, slightly flushed.
- Before swapping a character, search the scenes for code that clips, erases or draws over them (a wheel cut out, a third hand, a torch beam): it is tied to the old drawing.
- No striped trainers: three stripes look like a real brand.
- Backdrops: the wall meets the ground at **79 %** of the height (y=410 of 520, feet at y=440). Say it in the brief; a wrong number moves everybody's feet.
- Homes: "matt cardboard" is right for a box, but the word MATT made the mansion faded and cracked. Name the condition of each home (new, worn, ruined).
- Judge icons at 24 and 40 px next to the old ones. Half chains, a flat cone, holes without a fill and black on dark purple all looked fine large and vanished small.
- When a picture replaces one in a finished scene, check that `w` and `h` stay the same: scenes place props by those numbers, not by the painted size.
- `ui/map.js` used to register all old home drawings again when the map opened. It now adds only what is missing. Do not register old art after `raster.js`.
- A white highlight on an empty sign ends up under the lettering. Ask for none, or move the text.
- Skin next to clothes of a similar colour needs its own tone and a crisp edge. No blurred blush.

## Jay is a paper doll (`web/js/art/jay.js`)
All layers share his 200x260 space: body `jb_*` or outfit `jf_<fit>_<body>` < shoes < chain < held thing < head `jh_*` < face item < hat < raised hands `*_cheer_hands`. Bodies: idle, offer, cheer, down.
Packing with `tools/art-pack.py fig in.png id 200x260 ppu dx dy`: bodies, outfits, chains and shoes are drawn on the 1122x1402 body canvas (5.35, -3, 4); hats and face items on the 1400x1400 head canvas (10.7, 20.36, 4); heads on the double-size body canvas (10.7, -3, 4).

## Memory
A finished scene frees every picture it decoded itself (`release` in `cutscene.js`); what the game had decoded before stays.
Measured at 412x915, 3x density (width x height x 4 over live canvases and pictures in the page), 4.3 / now: street 91 / 88 MB, map 128 / 108 MB, intro played over the street 258 / 220 MB (the heaviest scene). Street frames at 4x CPU slowdown are the same within the spread of the runs.
With the painted rooms (4.4 + sets), same measure: intro over the street 225 MB, still the heaviest; sofa ride and trap house 171 to 182, apartment 157 to 169, motel 153 to 165, DJ room 151, boxing ring 144. After a scene it falls back to 109 to 122 MB.
All story sets painted, same measure: intro 219 MB (still the heaviest), trap house 196, raid 176, motel 170, Flaco 169, DJ 164, apartment 161, all others under 158. After a scene 111 to 120 MB.

## Status
| asset | rounds | status | notes |
|---|---|---|---|
| b1 (Knuckles, calm) | 2 | integrated | round 1: catching hand unreadable. Open right hand redrawn, four ringed fingers on the fist |
| b1_mad (Knuckles, rage) | 3 | integrated | round 1: face too red, airbrushed. Round 2: rejected by the owner, lumpy fists. Round 3: new pose, both fists slammed together |
| jb_idle, jb_cheer, jb_down (Jay's bodies) | 1 | integrated | jb_cheer_hands = the raised hands cut from the same picture, drawn over the hair |
| jb_offer | 2 | integrated | round 1: thin paddle hand with hairline fingers |
| jh_idle, blink, sell, cheer, shock, sad, smug, chew (heads) | 1 | integrated | clean originals aligned to within a pixel; chew replaces the code-drawn cheeks in the intro |
| gear_own, cap, beanie, durag, cone, crown (hats) | 1 | integrated | gear_own is his everyday cap |
| gear_shades, patch, laser, skimask, grill (face) | 1 | integrated | grill has a second picture for the open mouth |
| gear_string, clock, goldchain, pretzel, disco (chains) | 1 | integrated | |
| gear_socks, crocs, kicks, skates, rockets (shoes) | 1 | integrated | |
| jf_puffer, jf_garbage (outfits, 4 bodies each) | 1 | integrated | |
| jf_tux, jf_apron, jf_goldsuit (outfits, 4 bodies each) | 1 | integrated | |
| jay_soot (jb_soot_down, jb_soot_offer, jh_soot, jh_soot_blink) | 1 | integrated | the crater scene uses the open-hand body; the burrito hops to his mouth, no code-drawn arm |
| jay_hide, jay_hide_blink, jay_hide_empty | 1 | integrated | replaces the code-drawn eyelids and empty hole in the box scene |
| b2 Red Vic | 1 | integrated | |
| b2_mad | 2 | integrated | round 1: skin too dark. Lost his gold tooth in the angry pose |
| b3 Saint / b3_mad | 1 / 2 | integrated | mad round 1: five equal sausage fingers, no thumb |
| b4 Big Mona / b4_mad | 1 / 2 | integrated | mad round 1: skin much darker than calm |
| b5 Duke / b5_mad | 2 | integrated | round 1: unclear anchor, brown skin when angry |
| b6 Grit / b6_mad | 2 | integrated | round 1: scalp and face in different colours |
| b7 The Judge / b7_mad | 1 / 2 | integrated | mad round 1: raised fist without a thumb |
| b8 Crown / b8_mad | 1 | integrated | |
| rival, rival_mad (Discount Dave) | 2 | integrated | round 1: three stripes on the shoes looked like a real brand |
| c1 Mo, c2 Grandma Pearl, c3 Flaco, c4 Terry, c5 DJ Static, c6 Officer Dirty, c7 Chad, c8 Hustle Bot | 1 | integrated | |
| c1_head ... c8_head (portraits) | - | integrated | layers cut from the pictures above, positions at the end of `raster.js` |
| cop, cop_look | 1 | integrated | the torch's glass is at (9,144); the beams in five_beam and boxes start there |
| pablo, pablo2 | 1 | integrated | both frames share one transform, so flapping does not jitter |
| pab, pab2 (no parcel), mo2_tow (no back wheel), mo_fork (no front wheel) | - | integrated | cut from the approved pictures along their outlines, nothing drawn. |
| k1 stoner, k2 biker, k4 office, k5 grandpa, k6 toga, k7 opera, k9 builder, k10 mime, k11 tourist, k12 raccoons, vip (calm + happy) | 1 | integrated | the mime lost his drawn glass wall, his palms stay |
| k3 yoga (calm + happy) | 2 | integrated | round 1: striped trainers looked like a real brand |
| k8 goth (calm + happy) | 2 | integrated | round 1: three fingers, a line like a crack in the face, outline too heavy |
| st_pigeon, st_pigeon2, st_wheel | 1 | integrated | |
| st_shake, st2_palm_jay, st2_palm_cop, st2_glove, st2_env, cs_chips, cs_chipbag (close-up hands and what they hold) | 1 | integrated | cs_chipbag = the bag alone, for the throw |
| st_flaco1, st_flaco2, st_cart (Flaco runs) | 2 | integrated | replaces the code-drawn legs. st_flaco2 is a low passing pose now, so the two strides differ |
| st_fists (dave_crack) | 3 | integrated | round 1: left fist a smooth lump. Round 2: palm side towards us. Round 3: back of the hand, four fingers. Skin tone corrected to Jay's own on the finished sheet |
| st3_moman, Mo holding the manual (unbox) | 1 | integrated | replaces st3_manual. MANUAL stays real lettering |
| st_sleep, st_bench2 (Jay asleep, bench_night) | 1 | integrated | one picture, breathes by scaling |
| mod_lamp, lampx, ring, fan, blades, timer, hand, ic_lamp | 1 | integrated | lamp hangers shortened by cutting. mod_hand is 68x106 now |
| mod_drip | 2 | integrated | round 1: hose hung too low. 62x152 now |
| p6, p7, p8 (4 stages, pot, bag) | 1 | integrated | p7 and p8 lost a few loose sparkles at the edge |
| icon_gear_* (drip tab tiles) | 1 | integrated | cone, patch, skimask, grill, string and clock: 2 rounds, round 1 did not read at 24 px |
| ic_*, sk_*, ing_*, fx_*, crate_* | 1 | integrated | ic_crew was drawn on its own: Mo and Grandma Pearl |
| home_* (bench, motel, apartment, trap, growhouse, warehouse, island) | 1 | integrated | home_motel has lettering by the image model (VACANCY with a dark N, 7), as in the old picture |
| home_box, home_mansion | 2 | integrated | box round 1: looked like orange plastic. Mansion round 1: faded and cracked |
| bg_* (nine backdrops) | 1 | integrated | bg_box: 2 rounds, round 1 had the ground too low. tent, van and trailer are not used by the game |
| shelf_* (nine shelves) | 1 | integrated |  |
| mapicon_*, siren, box_flap, map_cloud | 1 | integrated |  |
| story props: can, crate, button, lint, seed, duck, toilet, letter, envelope, trashcan, trashlid, cat, fr_*, lonedoor, mailbox, tree, rubble, burrito, burrito_bite, heli, sign, sticker, moon, sun, plate, burst, mushcap, mushstem, car (cs_*) | 1 | integrated | cs_car mirrored, the brief had the direction wrong |
| st2_cap, key7, lock, phone, receiver, speaker, van, st_table, st_bench, st_hat, st3_brick, half, candle, crate, container, forklift, statue, throne, truck, yacht | 1 | integrated |  |
| cs_alley, cs_kwall | 1 | integrated |  |
| cs_puff_*, kaboom, mushring, chip, twinkle, st2_vandoor, sofaback, sofafront, cs_barrier, cs_laundry | 0 | waiting | briefed (sp4, sp5, sg_laundry), not started |
| mod_tape, thermo, badge, chain, gem, flag, feed, soil, cooler, over, pull, ic_bottle | 1 | integrated | mod_flag is 54x76 and mod_chain 112x54 now, same anchors |
| p1, p3, p5 (4 stages, pot, bag) | 1 | integrated | the shoe pot got a smiling moon patch instead of a star |
| p2, p4 (4 stages, pot, bag) | 1 | integrated | round 1: too lime / too orange. Hue corrected on the finished sheet, no shape touched |
| app icon (launcher_fg, launcher_bg) | 2 | integrated | round 1: head too small, mean look. Built by `tools/icon.py` |
| boot (loading screen) | 2 | integrated | round 1: mean brows, thumb on the wrong side. Title is real text, bar follows real loading |
| cs_house, cs_micro, cs_boxfront, cs_boxback, cs_boxflap | 1 | integrated | openings were painted flat green and cut out |
| cs_micro_in, cs_kcounter, cs_kitchen, cs_counter | 1 | integrated | sauce stains in the microwave darkened, they were bright red |
| cs_yard, cs_street, cs_alleyfloor, cs_crater, cs_suburb, cs_skydawn, cs_skynight | 1 | integrated | sky of cs_yard cut away between the fence posts |
| cs_puff_dust, fire, smoke, cs_kaboom, mushring, chip, twinkle, st2_vandoor, st2_sofaback, st2_sofafront, cs_barrier, cs_laundry | 1 | integrated | cs_barrier tiles every 240 units, posts every 120 |
| map_city | upper 1, lower 2 | integrated | lower half round 1: everything but the road was blurred and dark. Halves joined on the district border at y 920; harbour water of the lower half toned to the upper; whole picture 12 % less saturated so labels stand out. Road within 1 unit of MAP_ROAD |
| map_pin, mh_flag | 1 | integrated | map_pin = painted pin with Jay's finished head laid on it |
| mh_b1 ... mh_b8, mh_rival (calm and mad) | - | integrated | small crops of the boss pictures for the map, made by cropping, saves 17 MB of picture memory there. Redo them if a boss picture or CROP in `ui/map.js` changes: `python3 tools/map-faces.py` |
| held_key, plug, note, cash | 1 | integrated | what Jay holds on his palm in the stories |
| logo (end of the intro) | 1 | integrated | lettering by the image model, spelling checked |
| ic_map, ic_phone, ui_pot, ui_spoon | 1 | integrated | the pot's opening is cut out, the liquid is a coloured ellipse under it |
| pr_bench, pr_can, pr_env, pr_chan | 1 | integrated | judge's bench, golden can, electric bill, chandelier; were drawn by story code |
| home_box / home_growhouse / bag_p7 | 3 / 2 / 2 | integrated | box: lantern instead of a flat tan half-disc. Grow house: clean bright colours, painted puffs. p7 bag: one big eye |
| set_lobby, set_seven, set_kitchen, set_upstairs, set_flat, set_den, set_stage, set_ring, set_mantel, set_ninewall (story rooms) | 1 | integrated | 533 x 800 units each, floor line at y 520, drawn by `scenery()` in `kit2.js`: the top rows stretch upwards, the floor is mirrored below on tall screens |
| set_sill | 2 | integrated | round 1: a hard pink wedge in the window |
| set_alleywall, set_hallwall, st_alleyedge | 1 | integrated | wall of the bench scene, stairwell wall (one per floor, tinted by code), dark alley edges |
| st_bench2 | 2 | integrated | repainted as a long version of st_bench so day and night match; its iron darkened to st_bench's grey on the finished sheet |
| st2_desk, bed, blanket, stain, leaf, sign, stairs, crowd | 1 | integrated | st2_desk has only 1.67 px per unit, slightly soft close up |
| st2_ninedoor, st2_ropes, st2_ninetop | - | integrated | cut from approved pictures: door on its own, ring posts and ropes, and the boards above the nine-lock door (its lintel is a door post turned on its side) |
| last story sets, 68 new pictures: jay_leg; set_ road, hill, exit, boxroom, roof, grow, lab, hall, redgate, mill, bridge, ballroom, bath, bathdoor, pent, post; st_ block, cornerhouse, sleeve; st2_ and st3_ props | 1, some 2 | integrated | round 2 because painted too small: gate, satellite, slab, lamps, switch, tub, fountain, wave, red gate, bath door, corner house, pavement, card. Round 2 because it looked like melted chocolate: the soaked cardboard |
| edits made on approved pictures, not painted | - | integrated | set_lab is set_grow with moved hues; st2_grow, set_post and set_roof are cuttings; set_redgate darkened is Duke's inner wall; sky of set_mill repainted as a smooth sunset behind the building outline (first recolour made the chimneys see-through); tiles and sand lightened; houses, road and gate toned down |

## Next
No object or place in the stories is drawn by code any more except: the two small legs of the folded bed, the jagged crack in the bridge, washing lines, lamp cords, crane cable, stage ropes and harness, plug cord, tow bar, the edge line of Duke's container, road dashes, plain colour under grounds on very tall screens, stars, water glints, the glass cracks in front of Mona.
Code by design: speech bubbles, name cards, all lettering, rays, light beams, rain, sparks, flashes, smoke rings, shadows, and the eyes and mouths that move (boxes, satellite, pot, houses).
Map: two control symbols (`mh_play`, `mh_me`) are plain button signs.
Check every changed shot against the previous version **at the same moment** before calling it done. A new floor or wall can cover a sign that was readable.
Registered but never shown: old gear overlays (`gear_*` for the outfits and the cheer, down and sell poses) and the tent, van and trailer homes.
