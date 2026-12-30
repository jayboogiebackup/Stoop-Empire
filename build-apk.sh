#!/usr/bin/env bash
# Builds and signs Stoop-Empire.apk from web/ and android/. No Gradle.
# Needs: JDK 17+, node, zip, and aapt2 + zipalign + apksigner (Debian/Ubuntu: apt install aapt zipalign apksigner,
# or an Android SDK build-tools folder via ANDROID_BUILD_TOOLS=/path/to/build-tools/35.0.0).
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"; cache="${STOOP_CACHE:-$root/.build-cache}"; mkdir -p "$cache"
[[ -n "${ANDROID_BUILD_TOOLS:-}" ]] && PATH="$ANDROID_BUILD_TOOLS:$PATH"
for t in java javac node zip aapt2 zipalign apksigner; do command -v $t >/dev/null || { echo "Missing tool: $t (see header of build-apk.sh)" >&2; exit 1; }; done
fetch() { # url sha256 file
    if ! echo "$2  $cache/$3" | sha256sum -c --status - 2>/dev/null; then
        curl -fsSL --retry 3 "$1" -o "$cache/$3.part"; echo "$2  $cache/$3.part" | sha256sum -c --quiet -; mv "$cache/$3.part" "$cache/$3"
    fi
}
# Android 14 framework classes/resources (compile-time only) and Google's D8 dexer.
fetch https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar 6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977 android-34.jar
fetch https://storage.googleapis.com/r8-releases/raw/8.7.18/r8lib.jar 58366f77067207c39a17d469de7b05701d2877212a9c55201bcb0af43e59e903 r8.jar

for f in web/js/*.js web/js/*/*.js; do node --input-type=module --check < "$f" || { echo "Syntax error in $f" >&2; exit 1; }; done
node --test tests/*.test.mjs >/dev/null || { echo "Tests failed; run: npm test" >&2; exit 1; }

out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
aapt2 compile --dir android/res -o "$out/res.zip"
aapt2 link -I "$cache/android-34.jar" --manifest android/AndroidManifest.xml -A web -o "$out/base.apk" "$out/res.zip" --auto-add-overlay
mkdir "$out/classes"
javac -nowarn -Xlint:-options --release 11 -cp "$cache/android-34.jar" -d "$out/classes" $(find android/src -name '*.java')
(cd "$out/classes" && zip -qr ../classes.jar .)
java -cp "$cache/r8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$cache/android-34.jar" --output "$out" "$out/classes.jar"
(cd "$out" && zip -q base.apk classes.dex)
zipalign -f 4 "$out/base.apk" "$out/aligned.apk"
# Debug key, committed on purpose so every build installs over the last one and keeps the save. Not for store releases.
apksigner sign --ks android/debug.keystore --ks-pass pass:android --v4-signing-enabled false --out "$out/game.apk" "$out/aligned.apk"
apksigner verify --min-sdk-version 26 "$out/game.apk"
zipalign -c 4 "$out/game.apk"
cp "$out/game.apk" Stoop-Empire.apk
sha256sum Stoop-Empire.apk; ls -la Stoop-Empire.apk
