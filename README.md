# Stoop Empire

A single-player portrait idle game about Jay, 21, rising from Ash Street to the Heights. Tap the street or the gold button to earn cash. Every ten consecutive taps increases your multiplier up to 5×. Buy upgrades, hire runners for up to eight hours of offline earnings, and recruit bodyguards before facing the six rivals. Strike repeatedly and block in the green zone to counter. At Kingpin you can start a new dynasty for a permanent income bonus.

## Android

Build with `./build-apk.sh`. See [Android setup and signing](android/BUILD.md) for prerequisites and installation. Test builds store progress locally. Clearing app data or uninstalling erases it.

## Development

- Serve the web game with `python3 -m http.server 8123 --bind 127.0.0.1 --directory web`.
- Run `node --test tests/engine.test.js` for simulated gameplay, combat, saves and campaign balance.
- After building, run `python3 tests/mobile.py` with Python Playwright and Chromium installed. It serves the APK's assets to a Chromium page using the app origin. It does not execute the native activity.

The illustrations are original AI-generated pixel art. Barlow and Barlow Condensed are bundled under the [SIL Open Font License](web/OFL.txt).
