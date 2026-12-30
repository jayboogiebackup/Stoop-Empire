# Stoop Empire 3

Your house blows up. You live in a box. You own one tin can and one seed. Take over the city.

A cartoon idle clicker for Android: grow product, sell it by hammering the screen, out-hustle rival dealers, hide from the 5-0 in your own cardboard box, and skip town when it gets too hot. Fully offline, no ads, no purchases, no network permission.

**[Download Stoop-Empire.apk](Stoop-Empire.apk)** (Android 8.0+). It installs as its own app next to version 2; saves are not shared.

## How to play

You start with one plant and one thing to do. Everything else opens as you go.

- **Tap the can** to plant, water and harvest. **Tap the street** to sell. What you grow is your ammo.
- Ten customers clear a **block**. Every fifth block is a **boss**: 30 seconds, and he fights back. Tap the ring in time to block his moves. You will lose. Farm, upgrade, come back.
- Beat the boss of a district to move up: **box, park bench, motel, apartment, trap house**, and on. Every chapter has its own short story scenes.
- **Crew** and **growers** keep earning while the app is closed. Beaten corners fill with cash on the **Map**, and customers **text** you big orders.
- When the **5-0** shows up, hold **HIDE**. Do not sell while they are looking.
- Later: hype, better seeds, drip, the market, the kitchen, and skipping town for a permanent boost.

## Build

`./build-apk.sh` builds, tests and signs the APK. Requirements are listed at the top of the script. No Gradle.

`android/debug.keystore` is a public debug key, committed so every build installs over the last one and keeps the save. Use a private key for any store release.

## Develop

| | |
|---|---|
| `npm run serve` | play in a browser at `http://127.0.0.1:8123` (`?nointro` skips the intro, `?debug` exposes `__game`) |
| `npm test` | engine tests |
| `node tools/days.mjs 600 normal 2` | balance bot over several days: active minutes, player type, seeds |
| `node tools/calibrate.mjs 16 900 state.json` | solves the difficulty tables for the target pace; `node tools/bake.mjs state.json` writes them into the engine |
| `node tools/cutscene-shots.mjs out.png bench` | contact sheet of a story scene |
| `node tools/playtest.mjs out 412x915 90` | plays the built APK's files with real touches and takes screenshots |
| `node tools/sheet.mjs $PWD/web/js/art/heroes.js out.png 2 jay_idle` | large sprite sheet |

`DESIGN.md` has the design, the art rules and the module contracts; `STORY.md` has the story. All art is SVG generated in `web/js/art`; all sound is synthesised in `web/js/audio.js`. Fonts: Lilita One and Nunito (SIL OFL, licences in `web/fonts`).
