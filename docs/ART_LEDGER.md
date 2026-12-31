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
- Skin next to clothes of a similar colour needs its own tone and a crisp edge. No blurred blush.

## Jay is a paper doll (`web/js/art/jay.js`)
All layers share his 200x260 space: body `jb_*` or outfit `jf_<fit>_<body>` < shoes < chain < held thing < head `jh_*` < face item < hat < raised hands `*_cheer_hands`. Bodies: idle, offer, cheer, down.
Packing with `tools/art-pack.py fig in.png id 200x260 ppu dx dy`: bodies, outfits, chains and shoes are drawn on the 1122x1402 body canvas (5.35, -3, 4); hats and face items on the 1400x1400 head canvas (10.7, 20.36, 4); heads on the double-size body canvas (10.7, -3, 4).

## Memory
A finished scene frees every picture it decoded itself (`release` in `cutscene.js`); what the game had decoded before stays.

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
| pab, pab2 (no parcel), mo2_tow (no back wheel), mo_fork (no front wheel), flaco_top (no cart) | - | integrated | cut from the approved pictures along their outlines, nothing drawn. Flaco's running legs and apron skirt on the hill are still code |
| k1 stoner, k2 biker, k4 office, k5 grandpa, k6 toga, k7 opera, k9 builder, k10 mime, k11 tourist, k12 raccoons, vip (calm + happy) | 1 | integrated | the mime lost his drawn glass wall, his palms stay |
| k3 yoga (calm + happy) | 2 | integrated | round 1: striped trainers looked like a real brand |
| k8 goth (calm + happy) | 2 | integrated | round 1: three fingers, a line like a crack in the face, outline too heavy |
| st_pigeon, st_pigeon2, st_wheel | 1 | integrated | |
| st_shake, st_fists, st2_palm_*, the paws in unbox and mo_deal (close-up hands) | 0 | to do | old, or drawn in code |
| icon_gear_* (drip tab tiles) | 0 | to do | old vectors, do not match the new gear exactly |
| app icon (launcher_fg, launcher_bg) | 2 | integrated | round 1: head too small, mean look. Built by `tools/icon.py` |
| boot (loading screen) | 2 | integrated | round 1: mean brows, thumb on the wrong side. Title is real text, bar follows real loading |

## Next
b4_mad skin, customers k1-k12 and vip, park pigeons and wheel, homes and backdrops, plants and icons, story scenes (close-up hands such as st_fists and st2_palm_* first).
