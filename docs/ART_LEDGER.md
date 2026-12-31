# Art ledger

Every sprite is being repainted, one step at a time. A picture is **integrated** only after someone looked at it at full size, zoomed into every hand, face and joint, and then saw it in the running game.

## How it works
- Pictures live in `web/art/*.webp`, are listed in `web/js/art/raster.js`, and replace the vector with the same id. `web/js/sprites.js` explains the entry types (vector, picture, layers).
- `tools/art-pack.py check|put|full|cells` checks transparency, cuts, scales and registers. Characters: 3 px per sprite unit. People stand on y=250 (bosses y=290).
- `tools/boss-shots.mjs out WxH 10` takes the VS card, stare-down, fight and rage of the boss on that block. `EQUIP='{"head":"cap"}'` dresses Jay.
- Style: ink outline #1d1030, very thick; flat colour, one shadow shape; small highlights. Jay, Mo, crew face right; customers and bosses face left.

## Lessons from rejected pictures
- **Fists: always show the back of the hand.** Four separate fingers stacked in a row, thumb as one simple shape on top. The owner rejected fists seen from the front ("horrible"): the fingers melted into a second ball of palm.
- Open hands: ask for separately outlined fingers that can be counted, or they melt into the palm.
- Skin next to clothes of a similar colour needs its own tone and a crisp edge. No blurred blush.

## Status
| asset | rounds | status | notes |
|---|---|---|---|
| b1 (Knuckles, calm) | 2 | integrated | round 1: catching hand unreadable. Open right hand redrawn, four ringed fingers on the fist |
| b1_mad (Knuckles, rage) | 3 | integrated | round 1: face too red, airbrushed. Round 2: rejected by the owner, lumpy fists. Round 3: new pose, both fists slammed together |
