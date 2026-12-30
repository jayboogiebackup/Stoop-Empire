# Stoop Empire 3

Your house blows up. You live in a box. You own one tin can and one seed. Take over the city.

A cartoon idle clicker for Android: grow product, sell it by hammering the screen, out-hustle rival dealers, hide from the 5-0 in your own cardboard box, and skip town when it gets too hot. Fully offline, no ads, no purchases, no network permission.

**[Download Stoop-Empire.apk](Stoop-Empire.apk)** (Android 8.0+). It installs as its own app next to version 2; saves are not shared.

## How to play

- **Tap a pot** to plant, water and harvest. Swipe across ripe pots to harvest them all.
- **Tap the street** to sell. What you grow is your ammo: run dry and customers wait.
- Ten customers clear a **block**. Every fifth block is a **boss** with a 30 second timer, so stock up first.
- Tap fast to fill **HYPE** and set off **FEVER**. Tap **Pablo the pigeon** when he flies past.
- When the **5-0** shows up, hold **HIDE**. Do not sell while they are looking.
- Spend on pots, crew, auto-growers and bigger hideouts. Levels 25, 50, 100, 150… double output.
- **Market** opens with the tent, the **Lab** with the van, **Drip** with your first crate, and **Skip Town** at block 36.

## Build

`./build-apk.sh` builds, tests and signs the APK. Requirements are listed at the top of the script. No Gradle.

`android/debug.keystore` is a public debug key, committed so every build installs over the last one and keeps the save. Use a private key for any store release.

## Develop

| | |
|---|---|
| `npm run serve` | play in a browser at `http://127.0.0.1:8123` (`?nointro` skips the intro, `?debug` exposes `__game`) |
| `npm test` | engine tests |
| `node tools/sim.mjs 180 4 1 1 .4` | balance bot: minutes, taps/s, seed, prestige, attention |
| `node tools/playtest.mjs out 412x915 90` | plays the built APK's files with real touches and takes screenshots |
| `node tools/preview.mjs web/js/art/heroes.js out.png` | sprite contact sheet |

`DESIGN.md` has the design, the art rules and the module contracts. All art is SVG generated in `web/js/art`; all sound is synthesised in `web/js/audio.js`. Fonts: Lilita One and Nunito (SIL OFL, licences in `web/fonts`).
