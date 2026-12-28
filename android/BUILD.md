# Stoop Empire for Android

From the repository root run `./build-apk.sh` on x86-64 Linux with Java 21 (including keytool), curl, zip, unzip and sha256sum. The script downloads Android build tools 35, the Android 35 platform JAR and the Eclipse compiler on first use, verifying SHA-256 checksums. Use of Android SDK components is subject to the [Android SDK license](https://developer.android.com/studio/terms). The default cache is `../stoop-sdk`. Set `STOOP_SDK` to choose a different directory.

The script packages `web/` as offline assets, compiles the native activity, aligns the APK and checks its signature before writing `Stoop-Empire.apk`. The manifest requests no permissions. The local asset origin is intercepted by the WebView client. No web server is required.

This is a sideloadable test build for Android 8.0 or newer with an up-to-date Android System WebView. Transfer the APK to your phone, open it, and allow installation from that source if prompted. Alternatively, use `adb install -r Stoop-Empire.apk` on a connected development phone. Verify that tapping earns cash, the game saves through a restart, and the game loads in airplane mode.

For in-place updates keep the generated `stoop-test.p12` in the SDK cache. It uses the standard public test password. Never use it for store distribution. A fresh cache produces a different signing key. Android may require uninstalling the old app first, which deletes local progress.
