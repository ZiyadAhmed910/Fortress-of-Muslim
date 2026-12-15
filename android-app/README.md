# Fortress of Muslim for Android

A native Android app (Kotlin, Jetpack Compose, Material 3) that sits beside the PWA in
`pwa-website/`. Both apps read the same content: the duas, the Quran text, translation, tajweed
and word-by-word data are copied from `pwa-website/data/` into the APK at build time, and audio
comes from the same media host.

## Layout

- `core/` is plain Kotlin with no Android code: the data models, search, tajweed parsing, prayer
  times, qibla and Hijri region rules. Its tests run against the real files in
  `pwa-website/data/`, so a data change that would break the app fails here first.
- `app/` is the Android app: Compose screens, a Media3 service for background recitation with
  lock-screen controls, WorkManager downloads for offline audio, and exact alarms for prayer and
  adhkar reminders.

## Build

You need JDK 17 and the Android SDK (`ANDROID_HOME` or `local.properties`).

```
./gradlew :core:test            # shared code, no SDK needed
./gradlew :app:assembleDebug    # app/build/outputs/apk/debug/
```

Without an SDK the build only includes `:core`.

## CI

`.github/workflows/android.yml` runs on pushes to `android/**` branches and on pull requests that
touch this folder. It runs the core tests, builds a debug APK and uploads it as a workflow
artifact. It deploys nothing, and the website's deploy workflows ignore this folder.

## Before publishing

- Confirm that the tajweed markup (Quran.com), the Saheeh International translation and each
  reciter's audio may be used in an app store release.
- Release signing and the Play Console listing are not set up yet.
