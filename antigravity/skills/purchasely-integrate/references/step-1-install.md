<!-- Part of the purchasely-integrate skill. Read SKILL.md first. -->

## Step 1: Install the SDK

Run the appropriate installation commands and modify project files as needed.

**Versions to pin** (always read `../../../references/sdk-versions.md` for the authoritative list):

| Platform | Latest stable version |
|----------|-----------------------|
| iOS (native) | **6.4.0** (stable GA) |
| Android (native) | **6.4.0** (stable GA — Android never had a `6.0.0` tag) |
| Flutter | **6.4.0** (stable, pulls native iOS `6.4.0` + Android core `6.4.0`) |
| React Native | **6.4.0** (stable GA, npm `latest` tag) |
| Cordova | **6.4.0** (stable GA, npm `latest` tag) |

**Pin exactly on Android, Flutter, React Native, and Cordova** — never floating (`5.+`, `6.+`, `^5.0.0`, `^6.4.0`). Floating versions break reproducibility and silently pull regressions. **iOS is the exception**: it's stable GA, so a minor-range pin is the recommended form — SPM `from: "6.4.0"` — see the iOS install section below. React Native and Cordova are also stable GA now, but keep the exact pin across all packages for cross-package alignment.

**Before installing, ask the user these questions (adapt per platform):**

For **Android, React Native, Flutter, Cordova** — ask:
1. **Which store(s) do you target?** Google Play is the most common. Huawei AppGallery and Amazon Appstore are also supported (Android native only). The store dependency is REQUIRED and separate from the core SDK.
2. **Do you need video support in Screens?** If yes, an optional video player dependency is needed (not available on Cordova).

For **iOS** — no extra questions needed (App Store is the only store, video is included).

### iOS

Requirements: iOS 13.4+ (unchanged from 5.x — not a v6-specific bump), Xcode 13.0+, Swift 5.0+ (Swift 6 strict concurrency supported)

**Option A — Swift Package Manager** (primary / preferred):

In Xcode: File > Add Packages, then enter the repository URL:
```
https://github.com/Purchasely/Purchasely-iOS
```
Select **Up to Next Major Version, starting at `6.4.0`** (Package.swift: `.package(url: "https://github.com/Purchasely/Purchasely-iOS", from: "6.4.0")`).

> **Do not use CocoaPods for a new integration.** CocoaPods accepts no new version since December 2, 2026: its last Purchasely version is `6.3.0`. An app with a `Podfile` for its other pods adds Purchasely as a Swift package next to them: SPM and CocoaPods work together in one Xcode project.

**Option B — Carthage**:

Add to `Cartfile`:
```
binary "https://raw.githubusercontent.com/Purchasely/Purchasely-iOS/master/Purchasely.json" ~> 6.4
```
Then run:
```bash
carthage update
```

> **Swift 6 strict concurrency.** When the host app builds with strict concurrency, add `@preconcurrency import Purchasely` at `@MainActor` call sites; test targets may relax to `SWIFT_STRICT_CONCURRENCY = minimal`.

### Android

Requirements: minSdk 23, compileSdk 36, Kotlin 2.3.x, Gradle 9.x, JDK 17 (to build)

The Purchasely SDK is published on **Maven Central** — no custom repository needed. Just make sure `mavenCentral()` is present in your `settings.gradle.kts` (it is by default in modern projects).

**Add dependencies** in `app/build.gradle.kts` (pin to exact `6.4.0` — see `../../../references/sdk-versions.md`):
```kotlin
dependencies {
    // Core SDK — Required
    implementation("io.purchasely:core:6.4.0")

    // Google Play Store — Required if publishing on Google Play
    implementation("io.purchasely:google-play:6.4.0")

    // Video Player — Optional, for video support in Screens
    implementation("io.purchasely:player:6.4.0")
}
```

**Alternative stores** (instead of or in addition to Google Play):
```kotlin
// Huawei AppGallery (also requires Huawei AGConnect plugin and repo)
implementation("io.purchasely:huawei-services:6.4.0")

// Amazon Appstore
implementation("io.purchasely:amazon:6.4.0")
```

For **Huawei**, also add to the project-level build.gradle:
```groovy
buildscript {
    repositories {
        maven { url 'https://developer.huawei.com/repo/' }
    }
    dependencies {
        classpath 'com.huawei.agconnect:agcp:1.6.0.300'
    }
}
allprojects {
    repositories {
        maven { url 'https://developer.huawei.com/repo/' }
    }
}
```
And apply the plugin in `app/build.gradle`: `apply plugin: 'com.huawei.agconnect'`

Then sync Gradle.

### React Native

Requirements: iOS 15.1+ (set by the `react-native-purchasely` podspec, aligned with RN 0.86), Android minSdkVersion 23, compileSdk 35 (align compileSdk/targetSdk on the existing app, 35+). Built and tested against React Native 0.86 / Node 22.

> **React Native is on the v6 API** (same generation as native iOS / Android / Flutter — no longer grouped with Cordova) and is now **stable GA**. `react-native-purchasely 6.4.0` pulls the native iOS 6.4.0 / Android 6.4.0 SDKs (iOS through Swift Package Manager inside the `react-native-purchasely` pod, Android `io.purchasely:core`) and exposes the v6 TypeScript surface: `Purchasely.builder('key')…start()`, `Purchasely.presentation.placement(id).build()` → a `PLYPresentationRequest` (`preload()` / `display(transition?)`), and the per-action `Purchasely.interceptAction(kind, handler)` returning `'success' | 'failed' | 'notHandled'` strings. `../../../references/react-native/integration.md` documents the v6 API.

**1. Install the core SDK:**
```bash
npm install react-native-purchasely
```

**2. Install the store dependency (required for Android):**
```bash
# Google Play — required if targeting Google Play Store
npm install @purchasely/react-native-purchasely-google
```

**3. Optional — video player for Android (videos in Screens):**
```bash
npm install @purchasely/react-native-purchasely-android-player
```

**Alternative Android stores** (instead of or in addition to Google Play):
```bash
npm install @purchasely/react-native-purchasely-amazon
npm install @purchasely/react-native-purchasely-huawei
```

**4. iOS pods:**
```bash
cd ios && pod install
```

**5. Android setup** — Android uses autolinking; just make sure `mavenCentral()` is present (default in modern projects) and `minSdkVersion` is at least 23 in `android/build.gradle`:
```groovy
buildscript {
    ext {
        minSdkVersion = 23    // SDK minimum (v6)
        // align compileSdk/targetSdk on the existing app (35+)
    }
}
allprojects {
    repositories {
        mavenCentral()
    }
}
```

**CRITICAL: All Purchasely packages must be at the exact same version.** Pin to the **exact** `6.4.0` — stable GA now, but keep the exact pin (never a caret / range) for cross-package alignment (see `../../../references/sdk-versions.md`):
```json
"dependencies": {
  "react-native-purchasely": "6.4.0",
  "@purchasely/react-native-purchasely-google": "6.4.0",
  "@purchasely/react-native-purchasely-android-player": "6.4.0"
}
```

> **Native dependency.** `react-native-purchasely 6.4.0` pins the native iOS 6.4.0 / Android 6.4.0 SDKs: Android `io.purchasely:core` / `google-play` / `player` on **Maven Central**. From 6.3.0 the iOS SDK comes from Swift Package Manager inside the `react-native-purchasely` pod, not from the `Purchasely` pod: remove any `pod 'Purchasely'` line or `Purchasely-iOS` package from the app, and use CocoaPods 1.13 or later. See [`../../../references/react-native/integration.md`](../../../references/react-native/integration.md).

### Flutter

Requirements: iOS 13.4+, Android minSdk 23, compileSdk 36, targetSdk 35

> **Flutter is on the v6 API** (same generation as native iOS / Android — no longer grouped with React Native / Cordova). `purchasely_flutter 6.4.0` is stable GA and pulls native iOS `Purchasely 6.4.0` + Android `io.purchasely:core 6.4.0` (Android never had a `6.0.0` native tag) and exposes the v6 Dart surface: `PurchaselyBuilder.apiKey(...).start()`, `PresentationBuilder` → `PresentationRequest` (`preload()` / `display([Transition])`), and the per-action `Purchasely.interceptAction(kind, handler)` returning an `InterceptResult`. `../../../references/flutter/integration.md` and `../../../references/flutter/migration-v6.md` document the v6 API.

**1. Install the core SDK:**
```bash
flutter pub add purchasely_flutter:6.4.0
```

**2. Install the store dependency (required for Android):**
```bash
# Google Play — required if targeting Google Play Store
flutter pub add purchasely_google:6.4.0
```

**3. Optional — video player for Android:**
```bash
flutter pub add purchasely_android_player:6.4.0
```

**4. iOS: use Swift Package Manager.** The `Purchasely` pod stops at `6.3.0`, so CocoaPods cannot install `purchasely_flutter 6.4.0`. Flutter 3.44 and later use Swift Package Manager by default. On an older version:
```bash
flutter config --enable-swift-package-manager
flutter clean && flutter pub get
```

**5. Android setup** — edit `android/build.gradle`:
```groovy
buildscript {
    ext {
        minSdkVersion = 23
        compileSdkVersion = 36
        targetSdkVersion = 35
    }
}
allprojects {
    repositories {
        mavenCentral()
    }
}
```

**CRITICAL: All Purchasely packages must be at the exact same version.** Pin to `6.4.0` (see `../../../references/sdk-versions.md`):
```yaml
dependencies:
  purchasely_flutter: 6.4.0
  purchasely_google: 6.4.0
  purchasely_android_player: 6.4.0
```

> **Native dependency.** `purchasely_flutter 6.4.0` pins native iOS `Purchasely 6.4.0` (Swift Package Manager) and Android `io.purchasely:core 6.4.0` / `google-play` / `player` (Maven Central) — so the project builds from the public repositories with no `mavenLocal()` and no development pod.

### Cordova

Requirements: iOS 13.4+, Android minSdk 23, compileSdk 36, targetSdk 35

> **Cordova is on the v6 builder API** (same generation as native iOS / Android / Flutter / React Native), and unlike them it ships as a **stable** release (npm `latest`, not `@next`). `@purchasely/cordova-plugin-purchasely 6.4.0` pulls the native iOS `Purchasely 6.4.0` / Android `io.purchasely:core 6.4.0` SDKs and exposes the v6 JS surface: `Purchasely.builder(apiKey)…start()` (the v5-shaped `Purchasely.start({...}, ok, err)` options object is also still accepted, now as a single object instead of positional args), `Purchasely.presentation` builder/request (`preload()` / `display()`), and per-action `Purchasely.interceptAction(kind, handler)`. `../../../references/cordova/integration.md` and `../../../references/cordova/migration-v6.md` document the v6 API.

**1. Install the core plugin:**
```bash
cordova plugin add @purchasely/cordova-plugin-purchasely@6.4.0
```

**2. Install the store dependency (required for Android):**
```bash
# Google Play — required if targeting Google Play Store
cordova plugin add @purchasely/cordova-plugin-purchasely-google@6.4.0
```

**3. iOS: use Swift Package Manager.** Plugin 6.4.0 needs `cordova-ios` 8 or later, or a Capacitor project in SPM mode. The `Purchasely` pod stops at `6.3.0`.

**4. Android setup** — edit `android/build.gradle`:
```groovy
buildscript {
    ext {
        minSdkVersion = 23
        compileSdkVersion = 36
        targetSdkVersion = 35
    }
}
allprojects {
    repositories {
        mavenCentral()
    }
}
```

**CRITICAL: All Purchasely packages must be at the exact same version.** Pin to `6.4.0` (see `../../../references/sdk-versions.md`):
```json
"dependencies": {
  "@purchasely/cordova-plugin-purchasely": "6.4.0",
  "@purchasely/cordova-plugin-purchasely-google": "6.4.0"
}
```

**Action:** Actually edit the project files and run the install commands. Do not just show the commands — write the dependency into the appropriate file and execute the install. Ask the user about store choice and video support BEFORE installing.
