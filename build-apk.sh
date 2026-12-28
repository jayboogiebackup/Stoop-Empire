#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"
sdk="${STOOP_SDK:-$root/../stoop-sdk}"
mkdir -p "$sdk"
sdk=$(cd "$sdk" && pwd)
tools="$sdk/android-15"
platform="$sdk/android-35/android.jar"
compiler="$sdk/ecj-3.39.0.jar"

fetch() {
    local file="$sdk/${1##*/}"
    if [[ ! -f "$file" ]]; then
        curl -fsSL --retry 2 "$1" -o "$file.part"
        echo "$2  $file.part" | sha256sum -c -
        mv "$file.part" "$file"
    fi
    echo "$2  $file" | sha256sum -c -
}
if [[ ! -x "$tools/aapt2" ]]; then
    fetch https://dl.google.com/android/repository/build-tools_r35_linux.zip bd3a4966912eb8b30ed0d00b0cda6b6543b949d5ffe00bea54c04c81e1561d88
    unzip -oq "$sdk/build-tools_r35_linux.zip" -d "$sdk"
fi
if [[ ! -f "$platform" ]]; then
    fetch https://dl.google.com/android/repository/platform-35_r02.zip 0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0
    unzip -oq "$sdk/platform-35_r02.zip" android-35/android.jar -d "$sdk"
fi
fetch https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.39.0/ecj-3.39.0.jar 01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948

for file in index.html ui.js engine.js style.css workshop.js workshop.css battle.js battle.css motion.js stoop.png fight.png heights.png mona.png crown.png; do
    if [[ ! -s web/$file ]]; then echo "Missing web/$file" >&2; exit 1; fi
done
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
"$tools/aapt2" compile --dir android/res -o "$out/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
    -A web -o "$out/base.apk" "$out/res.zip"
java -jar "$compiler" -1.8 -proc:none -bootclasspath "$platform" -d "$out/classes" android/GameActivity.java
"$tools/d8" --release --min-api 26 --lib "$platform" --output "$out" "$out"/classes/com/stoop/empire/*.class
(cd "$out" && zip -q base.apk classes.dex)
"$tools/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"

key="$sdk/stoop-test.p12"
if [[ ! -f "$key" ]]; then
    keytool -genkeypair -alias stoop -keyalg RSA -keysize 3072 -validity 10000 \
        -storetype PKCS12 -keystore "$key" -storepass android -dname 'CN=Stoop Empire Test'
fi
"$tools/apksigner" sign --ks "$key" --ks-pass pass:android --v4-signing-enabled false \
    --out "$out/game.apk" "$out/aligned.apk"
"$tools/apksigner" verify --verbose "$out/game.apk"
"$tools/zipalign" -c 4 "$out/game.apk"
cp "$out/game.apk" Stoop-Empire.apk
sha256sum Stoop-Empire.apk
