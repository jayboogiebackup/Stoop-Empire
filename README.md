# Stoop Empire 2.0

A portrait idle game about Jay, a 21-year-old trying to move off his aunt’s couch. Play offline, starting with empty pockets and one rooftop crop.

## First run

- **Grow** — Drop a seed into the pot and tap to tend the plant. The first timer lasts 12 seconds and subsequent timers last 30 seconds. Tending can shorten either to eight seconds. Swipe the three targets, brush away the leaves, drag the pieces into the bag and close the seal. Every target also accepts taps.
- **Street** — Tap the scene or gold button to sell one bag. Every ten quick sales raises the multiplier by one, up to 5×. A 1.4 second pause breaks the streak. When inventory runs out the same button opens your workspace.
- **Crew** — Fast Talk raises the price. Backpack expands inventory and batch yield. Bodyguards increase damage and health. Win the first two fights to unlock growers, packers and runners. Workers advance the same stages and sell actual stock for up to eight hours away. Finish the first batch yourself in each tier before workers take over.
- **Turf** — Spending cash never lowers progress toward a fight. Strike repeatedly and block in the green zone to counter. Each victory doubles base prices. After Big Mona your remaining weed bags cash out at base price. The second tier uses fictional arcade puzzles called Orbit, Pulse and Frost. Defeat Crown to reach Kingpin and unlock an optional dynasty reset for a permanent multiplier.

## Android

Build with `./build-apk.sh`. See [setup and signing](android/BUILD.md). Install this test APK over the original build to retain your local save. Clearing app data or uninstalling erases progress. On the first v2 launch, cash and earnings carry over, legacy ranks map to the new ladder, and club and motorcade levels become growers and packers. The new inventory starts empty.

## Development

- Serve the game with `python3 -m http.server 8123 --bind 127.0.0.1 --directory web`.
- Run `node --test tests/engine.test.js` for simulated production, inventory limits, combat, migration, offline time and campaign balance.
- After building, run `python3 tests/mobile.py` with Python Playwright and Chromium installed. It loads assets directly from the APK into mobile Chromium under the app origin. It advances the clock for growth and uses staged saves for boss and second-tier checks. The native activity still needs on-device testing.

The original AI-generated illustrations are supplemented by animated Canvas pixel art. Barlow and Barlow Condensed are bundled under the [SIL Open Font License](web/OFL.txt).
