---
name: purchasely-integrate
description: "Use when integrating the Purchasely SDK into a mobile app — guides through installation, initialization, paywall display, purchase handling, and action interceptor setup for iOS, Android, React Native, Flutter, and Cordova."
---

# Purchasely SDK Integration Guide

You are guiding a developer through integrating the Purchasely SDK into their mobile app. You must write actual code into the user's project — not just explain what to do.

Reference documentation is available in the `../../references/` directory of this plugin. Before integrating, read `../../references/purchasely-architecture.md` to understand the end-to-end platform (SDK ↔ Purchasely Server ↔ stores ↔ your backend ↔ third-party tools) and the Full-mode purchase flow. If the app already sells subscriptions on the web (Stripe, another subscription platform, in-house billing), also read `../../references/cross-platform-subscriptions.md` — Purchasely accepts S2S Stripe receipts and the coexistence model has subtle defaults to know about.

The bundled references are intentionally curated, not a full copy of the public docs. If a required integration detail is missing, looks stale, or depends on an exact SDK signature / current Console behavior, verify it against the official Purchasely documentation at https://docs.purchasely.com/ before writing code.

**Universal SDK concepts** (apply to every platform — iOS, Android, React Native, Flutter, Cordova) are in `../../references/concepts/`. Load them as needed:

- `../../references/concepts/running-modes.md` — Full vs Observer modes, log levels
- `../../references/concepts/paywall-actions.md` — `PLYPresentationAction` enum, interceptor `proceed/processAction` rules
- `../../references/concepts/presentation-types.md` — presentation type guard (NORMAL / FALLBACK / DEACTIVATED / CLIENT)
- `../../references/concepts/presentation-cache.md` — App-side cache + **preload pattern** (fetch ahead, display instantly)
- `../../references/concepts/observer-mode-post-purchase.md` — `proceed/processAction → dismiss` ordering, chaining follow-up placements
- `../../references/concepts/programmatic-purchases.md` — Exact app-side purchase APIs by platform
- `../../references/concepts/user-attributes-targeting.md` — Audience targeting attributes
- `../../references/concepts/privacy-settings.md` — `revokeDataProcessingConsent`, essential/optional processing, GDPR/CMP choices
- `../../references/concepts/user-identity.md` — `userLogin` / `userLogout` timing + anonymous→logged-in merge
- `../../references/concepts/subscription-checks.md` — Gating premium content via `userSubscriptions`, restore purchases
- `../../references/concepts/subscription-management.md` — Opening the native Manage Subscription page (App Store / Play Store)
- `../../references/concepts/promotional-offers.md` — Offer types, Apple promotional offers, Google developer-determined offers, offer codes
- `../../references/concepts/campaigns.md` — No-code automations (trigger/placement-based), `allowDeeplink` / `allowCampaigns`, trigger/deeplink display readiness, use cases
- `../../references/concepts/lottie-animations.md` — Lottie animations in Screens (iOS / Android weak dependency bridge; cross-platform host projects)
- `../../references/concepts/analytics-integration.md` — Forwarding UI events to Firebase / Amplitude / AppsFlyer + recommended analytics wrapper pattern
- `../../references/concepts/custom-events.md` — Custom events (optional, native 6.2.0+): `Purchasely.emit`, `track_event` action, campaign trigger

**Platform-specific deep dives** (load the one(s) matching the project's platform — they hold the authoritative install snippets, init signatures, and platform-only patterns):

- `../../references/ios/initialization.md` — iOS install (CocoaPods / SPM / Carthage), `Purchasely.start(...)` signature, App Tracking Transparency hook order, StoreKit 2 setup
- `../../references/ios/api-reference.md` — full iOS API surface with signatures (init, fetch, present, attributes, login, sync, errors)
- `../../references/ios/common-patterns.md` — SwiftUI lifecycle, UIKit container embedding, `@MainActor` rules, presentation cache implementation
- `../../references/android/initialization.md` — Android install (Maven Central, store dependencies, ProGuard/R8 rules), `Purchasely.Builder` setup
- `../../references/android/api-reference.md` — full Android API surface with Kotlin/Java signatures
- `../../references/android/common-patterns.md` — Jetpack Compose embedding, Fragment vs View, lifecycle-aware patterns
- `../../references/react-native/integration.md` — RN-specific install, Metro setup, plugin alignment, store package
- `../../references/flutter/integration.md` — Flutter-specific install, MethodChannel/EventChannel bridge, plugin alignment
- `../../references/cordova/integration.md` — Cordova-specific install, plugin add, store plugin, JS callbacks

**Troubleshooting & ops** (load when needed):

- `../../references/testing/README.md` — Sandbox testing on iOS (Sandbox Apple ID) and Android (License Tester, internal track)
- `../../references/troubleshooting/debug-mode.md` — Enabling SDK debug logs + Purchasely Console-side Debug Mode (preview drafts on device)
- `../../references/troubleshooting/error-codes.md` — `PLYError` reference (iOS + Android), promotional-offer errors, Google Play Billing v8 hang
- `../../references/troubleshooting/screen-issue-report.md` — Template for escalating Screen Composer bugs to Purchasely Support

**Latest SDK versions** — always pin to the versions listed in `../../references/sdk-versions.md` (single source of truth). When this skill mentions installation, pin to exact versions from that doc, not floating versions.

## Console data: MCP or CLI

Write the integration with the real identifiers of the app, never placeholders you made up. Choose the source once per session:

1. If the Purchasely MCP tools are available in the session (`list_apps`, `list_placements`…; your client may show them with a prefix), use them.
2. Otherwise, if `purchasely` is on PATH, use the CLI (skill purchasely-cli).
3. Otherwise, ask the developer for the placement ids, plan ids and custom event names, or write clearly marked placeholders (`PLACEMENT_ID`) and list them in the final summary.

With the MCP, before you write code:

1. `list_apps`, and ask which application is the target when there are several.
2. `list_placements`: use the real `vendor_id` of each placement in the presentation request.
3. `get_product_catalog`: the products, their plans and the store product ids, for programmatic purchases and subscription checks.
4. `list_custom_events` for the names passed to `Purchasely.emit` (the `name` of the event, not its `vendor_id`), and `list_user_attributes` with `fields: ["*"]` for the attribute keys (`key`) that audiences read.
5. `list_platforms`: set up only the stores the app has in the Console.

If a placement or a custom event is missing, tell the developer. Create it (`create_placement`, `create_custom_event`) only when they ask; their client asks them to confirm the write. The SDK API key: `get_app` with `fields: ["sdk_api_key"]` gives it. It is the public key the app passes to `start`, not a secret. Without the MCP, the developer copies it from the Console (App settings) into the app configuration.

## Expert checkpoint

Before writing integration code, run a Purchasely expert checkpoint. If the harness exposes the Claude Code subagent `purchasely:purchasely-sdk-expert`, invoke it and pass the detected platform, running mode, target store(s), SDK version, placement/display approach, purchase handling plan, privacy/consent requirements if any, and any uncertainty from the local project.

If that subagent is not available, do the checkpoint inline using the `purchasely-sdk-expert` guidance when available, or this fallback checklist:

- Confirm the SDK generation: native iOS uses v6 (`6.3.0`, stable GA); native Android uses v6 (`6.3.0`, stable GA — Android never had a `6.0.0` tag); Flutter uses v6 (`6.3.0`, pulling native iOS `6.3.0` + Android core `6.3.0`); React Native uses v6 (`6.3.0`, stable GA, npm `latest`); Cordova uses v6 (`6.3.0`, stable GA, npm `latest`).
- Confirm versions are pinned from `../../references/sdk-versions.md` and no floating ranges are introduced.
- Confirm Full mode is explicit when Purchasely must process and validate purchases.
- Confirm the presentation path matches the platform generation and handles `DEACTIVATED` / `FALLBACK` where relevant.
- Confirm every interceptor branch resolves exactly once (`PLYInterceptResult`, `InterceptResult`, or `onProcessAction`).
- Confirm Observer-mode purchases rely on the automatic synchronization triggered by returning `SUCCESS` from the interceptor (no manual `synchronize()` call inside it) and use the right dismissal API for the platform.
- Confirm user identity and audience attributes are set before audience-dependent presentation loading.
- Confirm any exact API signature was checked in the matching platform reference.

Incorporate corrections before editing files.

## Completion Build Gate

Before reporting the integration complete, build the user's app with the project's canonical command (prefer the existing CI/build script). If the build fails, fix the error, rerun the build, and run relevant tests again until the app builds successfully. Do not claim completion from code review or lint alone; include the exact build/test commands and outcomes in the final response.

Platform hints: Android `./gradlew assembleDebug`; iOS use `xcodebuild` with the workspace when one exists; React Native / Flutter / Cordova should build the affected native target(s), not just install packages.

## Arguments

`$ARGUMENTS` may contain an optional platform override (e.g., `ios`, `android`, `react-native`, `flutter`, `cordova`). If provided, skip platform detection and use the specified platform.

## Step 0: Detect the Platform

If no platform was specified in `$ARGUMENTS`, detect the platform by examining the project files:

| Signal | Platform |
|--------|----------|
| `build.gradle` or `build.gradle.kts` with Kotlin/Android references | **Android** |
| `.xcodeproj`, `.xcworkspace`, or `Package.swift` with iOS targets | **iOS** |
| `package.json` containing `react-native` dependency | **React Native** |
| `pubspec.yaml` containing `purchasely_flutter` or Flutter SDK reference | **Flutter** |
| `config.xml` with `cordova` references | **Cordova** |

If multiple platforms are detected (e.g., a monorepo), ask the user which platform they want to integrate first. If no platform is detected, ask the user to specify.

## Step 1: Install the SDK

Run the appropriate installation commands and modify project files as needed.

**Versions to pin** (always read `../../references/sdk-versions.md` for the authoritative list):

| Platform | Latest stable version |
|----------|-----------------------|
| iOS (native) | **6.3.0** (stable GA) |
| Android (native) | **6.3.0** (stable GA — Android never had a `6.0.0` tag) |
| Flutter | **6.3.0** (stable, pulls native iOS `6.3.0` + Android core `6.3.0`) |
| React Native | **6.3.0** (stable GA, npm `latest` tag) |
| Cordova | **6.3.0** (stable GA, npm `latest` tag) |

**Pin exactly on Android, Flutter, React Native, and Cordova** — never floating (`5.+`, `6.+`, `^5.0.0`, `^6.3.0`). Floating versions break reproducibility and silently pull regressions. **iOS is the exception**: it's stable GA, so a minor-range pin is the recommended form — SPM `from: "6.3.0"` (primary) or CocoaPods `pod 'Purchasely', '~> 6.3'` — see the iOS install section below. React Native and Cordova are also stable GA now, but keep the exact pin across all packages for cross-package alignment.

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
Select **Up to Next Major Version, starting at `6.3.0`** (Package.swift: `.package(url: "https://github.com/Purchasely/Purchasely-iOS", from: "6.3.0")`).

**Option B — CocoaPods** (if a `Podfile` exists):

Add to the app's `Podfile`:
```ruby
pod 'Purchasely', '~> 6.0'
```
Then run:
```bash
pod install --repo-update
```

**Option C — Carthage**:

Add to `Cartfile`:
```
binary "https://raw.githubusercontent.com/Purchasely/Purchasely-iOS/master/Purchasely.json" ~> 6.0
```
Then run:
```bash
carthage update
```

> **Swift 6 strict concurrency.** When the host app builds with strict concurrency, add `@preconcurrency import Purchasely` at `@MainActor` call sites; test targets may relax to `SWIFT_STRICT_CONCURRENCY = minimal`.

### Android

Requirements: minSdk 23, compileSdk 36, Kotlin 2.3.x, Gradle 9.x, JDK 17 (to build)

The Purchasely SDK is published on **Maven Central** — no custom repository needed. Just make sure `mavenCentral()` is present in your `settings.gradle.kts` (it is by default in modern projects).

**Add dependencies** in `app/build.gradle.kts` (pin to exact `6.3.0` — see `../../references/sdk-versions.md`):
```kotlin
dependencies {
    // Core SDK — Required
    implementation("io.purchasely:core:6.3.0")

    // Google Play Store — Required if publishing on Google Play
    implementation("io.purchasely:google-play:6.3.0")

    // Video Player — Optional, for video support in Screens
    implementation("io.purchasely:player:6.3.0")
}
```

**Alternative stores** (instead of or in addition to Google Play):
```kotlin
// Huawei AppGallery (also requires Huawei AGConnect plugin and repo)
implementation("io.purchasely:huawei-services:6.3.0")

// Amazon Appstore
implementation("io.purchasely:amazon:6.3.0")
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

> **React Native is on the v6 API** (same generation as native iOS / Android / Flutter — no longer grouped with Cordova) and is now **stable GA**. `react-native-purchasely 6.3.0` pulls the native iOS 6.3.0 / Android 6.3.0 SDKs (iOS through Swift Package Manager inside the `react-native-purchasely` pod, Android `io.purchasely:core`) and exposes the v6 TypeScript surface: `Purchasely.builder('key')…start()`, `Purchasely.presentation.placement(id).build()` → a `PLYPresentationRequest` (`preload()` / `display(transition?)`), and the per-action `Purchasely.interceptAction(kind, handler)` returning `'success' | 'failed' | 'notHandled'` strings. `../../references/react-native/integration.md` documents the v6 API.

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

**CRITICAL: All Purchasely packages must be at the exact same version.** Pin to the **exact** `6.3.0` — stable GA now, but keep the exact pin (never a caret / range) for cross-package alignment (see `../../references/sdk-versions.md`):
```json
"dependencies": {
  "react-native-purchasely": "6.3.0",
  "@purchasely/react-native-purchasely-google": "6.3.0",
  "@purchasely/react-native-purchasely-android-player": "6.3.0"
}
```

> **Native dependency.** `react-native-purchasely 6.3.0` pins the native iOS 6.3.0 / Android 6.3.0 SDKs: Android `io.purchasely:core` / `google-play` / `player` on **Maven Central**. From 6.3.0 the iOS SDK comes from Swift Package Manager inside the `react-native-purchasely` pod, not from the `Purchasely` pod: remove any `pod 'Purchasely'` line or `Purchasely-iOS` package from the app, and use CocoaPods 1.13 or later. See [`../../references/react-native/integration.md`](../../references/react-native/integration.md).

### Flutter

Requirements: iOS 13.4+, Android minSdk 23, compileSdk 36, targetSdk 35

> **Flutter is on the v6 API** (same generation as native iOS / Android — no longer grouped with React Native / Cordova). `purchasely_flutter 6.3.0` is stable GA and pulls native iOS `Purchasely 6.3.0` + Android `io.purchasely:core 6.3.0` (Android never had a `6.0.0` native tag) and exposes the v6 Dart surface: `PurchaselyBuilder.apiKey(...).start()`, `PresentationBuilder` → `PresentationRequest` (`preload()` / `display([Transition])`), and the per-action `Purchasely.interceptAction(kind, handler)` returning an `InterceptResult`. `../../references/flutter/integration.md` and `../../references/flutter/migration-v6.md` document the v6 API.

**1. Install the core SDK:**
```bash
flutter pub add purchasely_flutter:6.3.0
```

**2. Install the store dependency (required for Android):**
```bash
# Google Play — required if targeting Google Play Store
flutter pub add purchasely_google:6.3.0
```

**3. Optional — video player for Android:**
```bash
flutter pub add purchasely_android_player:6.3.0
```

**4. iOS pods:**
```bash
cd ios && pod install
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

**CRITICAL: All Purchasely packages must be at the exact same version.** Pin to `6.3.0` (see `../../references/sdk-versions.md`):
```yaml
dependencies:
  purchasely_flutter: 6.3.0
  purchasely_google: 6.3.0
  purchasely_android_player: 6.3.0
```

> **Native dependency.** `purchasely_flutter 6.3.0` pins native iOS `Purchasely 6.3.0` (CocoaPods trunk) and Android `io.purchasely:core 6.3.0` / `google-play` / `player` (Maven Central) — so the project builds from the public repositories with no `mavenLocal()` and no development pod.

### Cordova

Requirements: iOS 13.4+, Android minSdk 23, compileSdk 36, targetSdk 35

> **Cordova is on the v6 builder API** (same generation as native iOS / Android / Flutter / React Native), and unlike them it ships as a **stable** release (npm `latest`, not `@next`). `@purchasely/cordova-plugin-purchasely 6.3.0` pulls the native iOS `Purchasely 6.3.0` / Android `io.purchasely:core 6.3.0` SDKs and exposes the v6 JS surface: `Purchasely.builder(apiKey)…start()` (the v5-shaped `Purchasely.start({...}, ok, err)` options object is also still accepted, now as a single object instead of positional args), `Purchasely.presentation` builder/request (`preload()` / `display()`), and per-action `Purchasely.interceptAction(kind, handler)`. `../../references/cordova/integration.md` and `../../references/cordova/migration-v6.md` document the v6 API.

**1. Install the core plugin:**
```bash
cordova plugin add @purchasely/cordova-plugin-purchasely@6.3.0
```

**2. Install the store dependency (required for Android):**
```bash
# Google Play — required if targeting Google Play Store
cordova plugin add @purchasely/cordova-plugin-purchasely-google@6.3.0
```

**3. Android setup** — edit `android/build.gradle`:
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

**CRITICAL: All Purchasely packages must be at the exact same version.** Pin to `6.3.0` (see `../../references/sdk-versions.md`):
```json
"dependencies": {
  "@purchasely/cordova-plugin-purchasely": "6.3.0",
  "@purchasely/cordova-plugin-purchasely-google": "6.3.0"
}
```

**Action:** Actually edit the project files and run the install commands. Do not just show the commands — write the dependency into the appropriate file and execute the install. Ask the user about store choice and video support BEFORE installing.

---

## Step 2: Initialize the SDK

Add SDK initialization code to the app's entry point. The API key must come from the **Purchasely Console > App Settings**. Tell the user to replace `YOUR_API_KEY` with their actual key.

Key configuration options to explain to the user:
- **Running mode**: `Full` (Purchasely handles the purchase flow end-to-end) or `Observer` (the app handles purchases, Purchasely only observes). ⚠️ **In SDK v6 the default running mode changed from Full to Observer on BOTH native iOS and Android.** The change is **silent** — existing code keeps compiling, but the SDK stops validating/processing purchases unless you set Full explicitly. If your app relies on Purchasely to process and validate purchases, you MUST call `.runningMode(.full)` (iOS) / `runningMode(PLYRunningMode.Full)` (Android). In Observer mode, presentations also no longer auto-close after purchase/restore.
- **StoreKit version** (iOS only): StoreKit 2 is recommended for new apps
- **Log level**: Use `DEBUG` during development, switch to `ERROR` for production
- **Android stores**: `GoogleStore` (default), `HuaweiStore`, `AmazonStore` — include only the stores relevant to the app

### iOS (Swift, SDK v6)

v6 replaces the single `Purchasely.start(withAPIKey:...)` call with a fluent builder. The recommended form is `async`:

```swift
import Purchasely

// In an async context reached from App.init() / didFinishLaunchingWithOptions
do {
    try await Purchasely
        .apiKey("YOUR_API_KEY")
        .runningMode(.full)            // ⚠️ REQUIRED for purchase handling — default is .observer in v6
        .storekitSettings(.storeKit2)  // StoreKit 2 recommended for new apps
        .logLevel(.debug)
        .start()
    print("Purchasely started")
} catch {
    print("Purchasely start error: \(error)")  // e.g. PLYError.configuration if the API key is empty
}
```

Completion-handler form (also Objective-C-compatible), when you cannot `await`:

```swift
Purchasely
    .apiKey("YOUR_API_KEY")
    .runningMode(.full)
    .start { error in
        if let error = error { print("Purchasely start error: \(error)") }
    }
```

Other chain modifiers: `.appUserId(_)`, `.environment(_)`, `.themeMode(_)`, `.allowDeeplink(_)`, `.allowCampaigns(_)`, `.handleDeeplink(_)` (cold-start deeplink). The old pre-`start` class funcs (`setEnvironment`, `setThemeMode`, `setShowPromotedInAppPurchasePaywall`, …) are deprecated in favor of these modifiers.

### Android (Kotlin, SDK v6)

```kotlin
import io.purchasely.ext.PLYRunningMode
import io.purchasely.ext.Purchasely
import io.purchasely.ext.LogLevel
import io.purchasely.google.GoogleStore

// In Application.onCreate()
Purchasely {
    context(applicationContext)
    apiKey("YOUR_API_KEY")
    logLevel(LogLevel.DEBUG)
    stores(listOf(GoogleStore()))  // Add HuaweiStore() or AmazonStore() if needed
    runningMode(PLYRunningMode.Full)
    allowDeeplink(true)
    allowCampaigns(true)
    onInitialized { error ->
        if (error == null) Log.d("PLY", "Started")
        else Log.e("PLY", "Start error", error)
    }
}
```

Only include the stores matching the dependencies added in Step 1. For example, if using Huawei: `listOf(GoogleStore(), HuaweiStore())`.

### React Native (TypeScript, SDK v6)

v6 replaces the single `Purchasely.start({...})` object call with a fluent builder that takes **string** options (not enums):

```typescript
import Purchasely from 'react-native-purchasely';

// In your app initialization (e.g., App.tsx useEffect or top-level async)
const started = await Purchasely.builder('YOUR_API_KEY')
  .appUserId('USER_ID')          // optional, defaults to anonymous
  .runningMode('full')           // ⚠️ REQUIRED for purchase handling — default is 'observer' in v6
  .logLevel('debug')             // 'debug' | 'info' | 'warn' | 'error'
  .stores(['google'])            // Android: 'google' | 'huawei' | 'amazon'
  .storekitVersion('storeKit2')  // iOS: 'storeKit2' (recommended) | 'storeKit1'
  .allowDeeplink(true)           // allow the SDK to open deeplinks (default true — omitting the call keeps the native default)
  .allowCampaigns(true)          // optional campaign display gate (default true in v6; was false in v5)
  .start();                      // Promise<boolean>
console.log('Purchasely started:', started);
```

`Purchasely.builder(...).start()` returns a `Promise<boolean>`; check it before using the SDK. ⚠️ The `runningMode` now defaults to `'observer'` in v6 (was Full) — you MUST pass `.runningMode('full')` for Purchasely to process and validate purchases. All options are plain strings: `runningMode` `'observer' | 'full'`, `logLevel` `'debug' | 'info' | 'warn' | 'error'`, `stores` `['google' | 'huawei' | 'amazon']`, `storekitVersion` `'storeKit1' | 'storeKit2'`.

### Flutter (Dart, SDK v6)

v6 replaces `Purchasely.start(...)` with a fluent `PurchaselyBuilder`:

```dart
import 'package:purchasely_flutter/purchasely_flutter.dart';

// In main() or initState()
final started = await PurchaselyBuilder.apiKey('YOUR_API_KEY')
    .appUserId('USER_ID')                        // optional, defaults to anonymous
    .runningMode(RunningMode.full)               // ⚠️ REQUIRED for purchase handling — default is RunningMode.observer in v6
    .logLevel(LogLevel.debug)                    // debug | info | warn | error
    .stores([PLYStore.google])                   // Android: PLYStore.google | huawei | amazon
    .storekitVersion(StorekitVersion.storeKit2)  // iOS: storeKit2 (recommended) | storeKit1
    .allowDeeplink(true)                         // allow the SDK to open deeplinks
    .allowCampaigns(true)                        // optional campaign display gate
    .start();
print('Purchasely started: $started');
```

`PurchaselyBuilder...start()` returns a `Future<bool>`; check it before using the SDK. ⚠️ The `runningMode` now defaults to `RunningMode.observer` in v6 (was Full) — you MUST pass `.runningMode(RunningMode.full)` for Purchasely to process and validate purchases. Enums: `RunningMode{observer, full}`, `LogLevel{debug, info, warn, error}`, `StorekitVersion{storeKit1, storeKit2}`.

### Cordova (JavaScript, SDK v6)

v6 replaces the v5 positional `Purchasely.start(apiKey, stores, storeKit1, userId, logLevel, runningMode, ok, err)` with either an options object or a fluent builder (recommended, parity with RN/Flutter):

```javascript
Purchasely.builder('YOUR_API_KEY')
  .runningMode(Purchasely.RunningMode.full)   // ⚠️ REQUIRED for purchase handling — default is 'observer' in v6
  .logLevel(Purchasely.LogLevel.DEBUG)
  .stores([Purchasely.Store.google])          // Android: google | huawei | amazon
  .allowDeeplink(true)
  .start(
    (success) => console.log('Purchasely started'),
    (error) => console.error('Purchasely start error:', error)
  );
```

`Purchasely.RunningMode` now defaults to `observer` in v6 (was implicitly Full) — you MUST pass `.runningMode(Purchasely.RunningMode.full)` for Purchasely to process and validate purchases.

**Action:** Find the app's entry point file and write the initialization code into it. Add the necessary import statements at the top of the file.

---

## Step 3: Display a Presentation / Screen

Purchasely uses a **placement-based** approach. Placements are configured in the Purchasely Console and identified by a `placementId` (e.g., `"onboarding"`, `"settings"`, `"home_banner"`). Each placement can be associated with different Screens, audiences, and A/B tests — all managed remotely.

Native iOS, Android, Flutter, React Native and Cordova are all on the v6 builder API. iOS uses `PLYPresentationBuilder` (`.forPlacementId(_)` / `.forScreenId(_)`) → `.build().preload()`. Android uses the `PLYPresentation { ... }.preload()` builder. Flutter uses `PresentationBuilder` (`.placement(id)` / `.screen(id)` / `.defaultSource()`) → `.build()` to get a `PresentationRequest`, then `preload()` / `display([Transition])`. React Native uses `Purchasely.presentation.placement(id)` / `.screen(id)` / `.defaultSource()` (alias `.default()`) → `.build()` to get a `PLYPresentationRequest`, then `preload()` / `display(transition?)`. Cordova uses `Purchasely.presentation.placement(id)` / `.screen(id)` / `.defaultSource()` → `.build()` to get a request, then `preload()` / `display(transition?)`. The legacy `fetchPresentation(...)` / `presentPresentation*(...)` / `presentationView(...)` / VC-returning methods are removed in v6 native, Flutter v6, React Native v6, and Cordova v6 — do **NOT** use them on these platforms.

The fetch returns a presentation with a `type` property. Handle each type:
- **NORMAL**: Display the paywall to the user
- **FALLBACK**: Display the paywall but log a warning (the primary paywall failed to load and this is a fallback)
- **DEACTIVATED**: Do NOT display anything — the placement has been deactivated in the Console
- **CLIENT**: The Console is requesting you show your own custom paywall (use the returned `presentationId` to decide which one)

### iOS (Swift, SDK v6)

```swift
// Build + preload, then display. preload() returns the loaded presentation
// (no extra network call on display).
let presentation = try await PLYPresentationBuilder
    .forPlacementId("PLACEMENT_ID")
    .build()
    .preload()

switch presentation.type {
case .normal, .fallback:
    // display(from:) handles Flows, transitions, and full-screen presentation automatically.
    presentation.display(from: self)
case .deactivated:
    // Placement is deactivated — do nothing or show your own UI
    break
case .client:
    // Show your own custom paywall
    break
@unknown default:
    break
}
```

Convenience shorthand when you don't need to inspect the type: `try await Purchasely.display(for: "PLACEMENT_ID", transition: nil)` (use `transition: .modal` for a modal). To dismiss programmatically later, call `Purchasely.closeAllScreens()`. The dismissal result is a `PLYPresentationOutcome` (`purchaseResult`, `plan`, `closeReason`); attach `.onDismissed { outcome in }` on the builder before `build()` if you need it.

### Android (Kotlin, SDK v6)

```kotlin
val presentation = PLYPresentation {
    placementId("PLACEMENT_ID")
    // Optional direct Console Screen lookup. Android keeps this name public.
    // screenId("SCREEN_ID")
    onPresented { loaded, error -> }
    onCloseRequested { }
}.preload()

when (presentation.type) {
    PLYPresentationType.NORMAL,
    PLYPresentationType.FALLBACK -> {
        presentation.display(activity) { outcome ->
            // Final dismissal result.
        }
    }
    PLYPresentationType.DEACTIVATED -> Unit
    PLYPresentationType.CLIENT -> {
        val screenId = presentation.screenId
        showYourOwnScreen(screenId)
    }
}
```

### React Native (TypeScript, SDK v6)

Build a `PLYPresentationRequest` with `Purchasely.presentation.placement(id).build()`, `preload()` it to inspect the `type`, then `display(transition?)` — which resolves at **dismiss** with a 5-field `PLYPresentationOutcome` (`presentation`, `purchaseResult`, `plan`, `closeReason`, `error`). The legacy `fetchPresentation` / `presentPresentation[ForPlacement]` methods are removed in React Native v6:

```typescript
import Purchasely, { PLYPresentationType } from 'react-native-purchasely';

const request = Purchasely.presentation.placement('PLACEMENT_ID').build();

const loaded = await request.preload(); // PLYLoadedPresentation

switch (loaded.type) {
  case PLYPresentationType.NORMAL:
  case PLYPresentationType.FALLBACK:
    const outcome = await request.display();
    if (outcome.purchaseResult === 'purchased' || outcome.purchaseResult === 'restored') {
      console.log('User purchased', outcome.plan?.name);
    } else {
      console.log('Dismissed without purchase:', outcome.closeReason);
    }
    break;
  case PLYPresentationType.DEACTIVATED:
    // Placement is deactivated — do nothing
    break;
  case PLYPresentationType.CLIENT:
    // Show your own custom paywall (use loaded.screenId / plan summaries)
    break;
}
```

`purchaseResult` is a string (`'purchased' | 'cancelled' | 'restored' | null`); `closeReason` is `'button' | 'backSystem' | 'programmatic' | null`. If you don't need to inspect the type first, you can build and display in one chain: `await Purchasely.presentation.placement('PLACEMENT_ID').build().display()`. `display(transition?)` takes an optional `PLYTransition` object (`{ type: 'fullScreen' | 'push' | 'modal' | 'drawer' | 'popin' | 'inlinePaywall', width?, height?, dismissible?, backgroundColors? }` where `width` / `height` are `{ type: 'pixel' | 'percentage', value }` dimensions — the v5 `heightPercentage` was removed). To dismiss programmatically later, hold the `PLYPresentationRequest` and call `request.close()` (also `.display()` / `.back()`).

### Flutter (Dart, SDK v6)

Build a `PresentationRequest` with `PresentationBuilder.placement(id).build()`, `preload()` it to inspect the `type`, then `display([Transition])` — which resolves at **dismiss** with a 5-field `PresentationOutcome` (`presentation`, `purchaseResult`, `plan`, `closeReason`, `error`). The legacy `fetchPresentation` / `presentPresentation[ForPlacement]` methods are removed in Flutter v6:

```dart
final request = PresentationBuilder.placement('PLACEMENT_ID').build();

final presentation = await request.preload();

switch (presentation.type) {
  case PresentationType.normal:
  case PresentationType.fallback:
    final outcome = await request.display(const Transition.fullScreen());
    if (outcome.purchaseResult == PurchaseResult.purchased ||
        outcome.purchaseResult == PurchaseResult.restored) {
      print('User purchased ${outcome.plan}');
    } else {
      print('Dismissed without purchase: ${outcome.closeReason}');
    }
    break;
  case PresentationType.deactivated:
    // Placement is deactivated — do nothing
    break;
  case PresentationType.client:
    // Show your own custom paywall (BYOS) — plan summaries are in presentation.plans
    break;
}
```

`purchaseResult` is the `PurchaseResult` enum (`purchased` / `restored` / `cancelled`). If you don't need to inspect the type first, you can build and display in one chain: `await PresentationBuilder.placement('PLACEMENT_ID').build().display(const Transition.fullScreen())`. To dismiss programmatically later, hold the loaded `Presentation` and call `presentation.close()` (also `.display()` / `.back()`).

### Cordova (JavaScript, SDK v6)

Build a request with `Purchasely.presentation`, `preload()` it to inspect the `type`, then `display()` — which resolves at **dismiss** with a 5-field outcome (`presentation`, `purchaseResult`, `plan`, `closeReason`, `error`). The legacy `fetchPresentation` / `presentPresentation[ForPlacement]` methods are removed in Cordova v6:

```javascript
const request = Purchasely.presentation.placement('PLACEMENT_ID').build();

request.preload().then((loaded) => {
  switch (loaded.type) {
    case Purchasely.PresentationType.normal:
    case Purchasely.PresentationType.fallback:
      request.display().then((outcome) => {
        if (outcome.purchaseResult === 'purchased' || outcome.purchaseResult === 'restored') {
          console.log('Purchased', outcome.plan && outcome.plan.name);
        }
      });
      break;
    case Purchasely.PresentationType.deactivated:
      // Do nothing
      break;
    case Purchasely.PresentationType.client:
      // Show your own custom paywall
      break;
  }
}).catch((error) => console.error(error));
```

**Action:** Find the appropriate screen/view/component where the Presentation should be displayed (e.g., a premium button, settings screen, or onboarding flow) and add the display code. Ask the user which placement ID to use, or use `"onboarding"` as a sensible default.

### Advanced: Inline / Embedded Paywall (iOS & Android)

> **Only use this approach if the user explicitly needs to embed a paywall inside an existing container view** (e.g., an inline screen, a tab, or a custom layout). For standard full-screen and Flow presentations, `display()` above is the correct approach.

#### iOS — embed in a UIKit container view

```swift
// After build().preload(), for .normal or .fallback types only:
guard let paywallVC = presentation.controller else { return }

addChild(paywallVC)
paywallVC.view.translatesAutoresizingMaskIntoConstraints = false
containerView.addSubview(paywallVC.view)
NSLayoutConstraint.activate([
    paywallVC.view.topAnchor.constraint(equalTo: containerView.topAnchor),
    paywallVC.view.bottomAnchor.constraint(equalTo: containerView.bottomAnchor),
    paywallVC.view.leadingAnchor.constraint(equalTo: containerView.leadingAnchor),
    paywallVC.view.trailingAnchor.constraint(equalTo: containerView.trailingAnchor),
])
paywallVC.didMove(toParent: self)
```

#### iOS — embed in SwiftUI

In v6, read `presentation.swiftUIView` (renamed from the v5 `controller.PresentationView`; the name disambiguates from `UIKit.UIView`). It is `nil` for `.deactivated` presentations.

```swift
// `presentation` is the loaded PLYPresentation (.normal / .fallback)
if let view = presentation.swiftUIView {
    view
        .frame(maxWidth: .infinity)
}
```

#### Android — option A: embed as a View

```kotlin
val presentationView = presentation.buildView(this) { outcome ->
    // Handle embedded Presentation result.
}
containerViewGroup.addView(presentationView)
```

#### Android — option B: embed as a Fragment

```kotlin
val fragment = presentation.getFragment { outcome ->
    // Handle embedded Presentation result.
}
supportFragmentManager.beginTransaction()
    .replace(R.id.your_container, fragment)
    .commitAllowingStateLoss()
```

#### Android — option C: embed in Compose

There is no Compose-specific artifact or composable in v6. Wrap the Android View returned by `buildView(...)` with `AndroidView`:

```kotlin
AndroidView(
    modifier = Modifier.fillMaxWidth(),
    factory = { context ->
        presentation.buildView(context) { outcome ->
            // Handle embedded Presentation result.
        }
    }
)
```

> Note: Use embedded APIs only for inline use cases where the app owns the UI hierarchy.

---

## Step 4: Handle Paywall Actions with the Action Interceptor

The **Paywall Actions Interceptor** lets you intercept user actions on the paywall before they are processed. This is essential for:
- **LOGIN**: Prompt the user to log in when they tap a login-required button on the paywall
- **NAVIGATE**: Handle custom navigation actions (e.g., deep links to terms of service)
- **PURCHASE**: Add custom logic before/after a purchase (in Full mode, the SDK handles the purchase itself)
- **RESTORE**: Add custom logic around restoration
- **CLOSE**: Control what happens when the user dismisses the paywall

**On native iOS, Android, Flutter, React Native and Cordova (v6)**, the interceptor is **per-action**: register one handler per action and return a result — `.success` / `success` / `'success'` (you handled it, the SDK chains the next action), `.failed` / `failed` / `'failed'` (you tried and failed, remaining actions are skipped), or `.notHandled` / `notHandled` / `'notHandled'` (the SDK executes the action itself). On native iOS/Android the result type is `PLYInterceptResult`; on Flutter it is `InterceptResult`; on React Native the handler returns the **string** `'success' | 'failed' | 'notHandled'`; on Cordova it returns — or resolves to — a `Purchasely.InterceptResult`. There is no `proceed`/`processAction` callback in the v6 interceptors. The v5 `setPaywallActionInterceptor` / `setPaywallActionInterceptorCallback` + `onProcessAction(...)` APIs are removed on all v6 platforms.

### iOS (Swift, SDK v6)

```swift
// async form
Purchasely.interceptAction(.login) { info, params in
    let loggedIn = await self.presentLogin()
    if loggedIn { Purchasely.userLogin(with: "USER_ID") }
    return loggedIn ? .success : .notHandled
}

Purchasely.interceptAction(.navigate) { info, params in
    if let urlString = params?.url, let url = URL(string: urlString) {
        await UIApplication.shared.open(url)
    }
    return .success
}

// In Full mode, let Purchasely run the purchase itself:
Purchasely.interceptAction(.purchase) { info, params in
    return .notHandled
}
```

A completion-based form is also available for Objective-C / non-async call sites:

```swift
Purchasely.interceptAction(.login) { info, params, completion in
    self.presentLogin { loggedIn in
        completion(loggedIn ? .success : .notHandled)
    }
}
```

`info` is a `PLYInterceptorInfo` (renamed from v5 `PLYPresentationInfo`): `info.presentation?.id`, `?.placementId`, `?.audienceId`, `?.abTestId`, `info.contentId`, `info.controller`.

### Android (Kotlin, SDK v6)

```kotlin
Purchasely.interceptAction<PLYPresentationAction.Login> { _, _ ->
    showLoginScreen()
    PLYInterceptResult.SUCCESS
}

Purchasely.interceptAction<PLYPresentationAction.Navigate> { _, navigate ->
    startActivity(Intent(Intent.ACTION_VIEW, navigate.url))
    PLYInterceptResult.SUCCESS
}

Purchasely.interceptAction<PLYPresentationAction.Purchase> { _, _ ->
    PLYInterceptResult.NOT_HANDLED // let Purchasely handle it in Full mode
}
```

The reified `interceptAction<T> { … }` lambda is `suspend` and **returns** the `PLYInterceptResult`.
When your call site is not a coroutine, use the `Class`-based overload (`::class.java`) and return
the result later via the `result` lambda:

```kotlin
Purchasely.interceptAction(PLYPresentationAction.Purchase::class.java) { _, action, result ->
    val purchase = action as PLYPresentationAction.Purchase   // cast yourself
    result(PLYInterceptResult.NOT_HANDLED)   // call exactly once, may be deferred
}
```

Android v6 returns `PLYInterceptResult.SUCCESS`, `FAILED`, or `NOT_HANDLED`; there is no `processAction` callback in the new native Android interceptor. `interceptAction` / `removeActionInterceptor` are member functions of `Purchasely` since rc.3 — no `import io.purchasely.ext.interceptAction` is needed (that was only required pre-rc.3, when they were top-level extension functions); a leftover import is harmless dead code.

### Android (Java, SDK v6)

Java cannot use the reified `interceptAction<T>` — use the `Class`-based overload, cast the action,
and resolve via `result.invoke(...)`:

```java
Purchasely.interceptAction(PLYPresentationAction.Login.class, (info, action, result) ->
    result.invoke(PLYInterceptResult.NOT_HANDLED));

Purchasely.interceptAction(PLYPresentationAction.Purchase.class, (info, action, result) -> {
    PLYPresentationAction.Purchase purchase = (PLYPresentationAction.Purchase) action;
    // ... optionally async; call result exactly once:
    result.invoke(PLYInterceptResult.NOT_HANDLED);
});
```

### React Native (TypeScript, SDK v6)

Register **one handler per action kind** with `Purchasely.interceptAction(kind, handler)`. The async handler receives `(info, payload)` and returns the **string** `'success' | 'failed' | 'notHandled'` — there is no `onProcessAction`. Use `Purchasely.removeActionInterceptor(kind)` / `Purchasely.removeAllActionInterceptors()` to tear them down.

```typescript
import { Linking } from 'react-native';

Purchasely.interceptAction('login', async (info, payload) => {
  // Navigate to your login screen, then:
  Purchasely.userLogin('USER_ID');
  return 'success';
});

Purchasely.interceptAction('navigate', async (info, payload) => {
  if (payload?.kind === 'navigate' && payload.url) {
    Linking.openURL(payload.url);
    return 'success';
  }
  return 'notHandled';
});

// In Full mode, let Purchasely run the purchase itself:
Purchasely.interceptAction('purchase', async (info, payload) => 'notHandled');
```

Action kinds: `'close'`, `'closeAll'`, `'login'`, `'navigate'`, `'purchase'`, `'restore'`, `'openPresentation'`, `'openPlacement'`, `'promoCode'`, `'webCheckout'`. Each kind carries a typed payload (`payload.kind === 'navigate'` exposes `url`, `'purchase'` exposes `plan`, …); payload-less kinds (`'login'`, `'restore'`, `'promoCode'`) carry no extra fields.

### Flutter (Dart, SDK v6)

Register **one handler per action kind** with `Purchasely.interceptAction(PresentationActionKind.kind, handler)`. The async handler receives a typed payload and returns an `InterceptResult` (`success` / `failed` / `notHandled`) — there is no `onProcessAction`. Use `removeInterceptor(kind)` / `removeAllInterceptors()` to tear them down.

```dart
await Purchasely.interceptAction(
  PresentationActionKind.login,
  (info, payload) async {
    // Navigate to your login screen, then:
    Purchasely.userLogin('USER_ID');
    return InterceptResult.success;
  },
);

await Purchasely.interceptAction(
  PresentationActionKind.navigate,
  (info, payload) async {
    if (payload is NavigatePayload && payload.url != null) {
      launchUrl(Uri.parse(payload.url!));
      return InterceptResult.success;
    }
    return InterceptResult.notHandled;
  },
);

// In Full mode, let Purchasely run the purchase itself:
await Purchasely.interceptAction(
  PresentationActionKind.purchase,
  (info, payload) async => InterceptResult.notHandled,
);
```

Action kinds (`PresentationActionKind`): `close`, `closeAll`, `login`, `navigate`, `purchase`, `restore`, `openPresentation`, `openPlacement`, `promoCode`, `webCheckout`. Each kind has a typed payload (`NavigatePayload`, `PurchasePayload`, `OpenPresentationPayload`, `OpenPlacementPayload`, `WebCheckoutPayload`, …); payload-less kinds (`login`, `restore`, `promoCode`) carry no extra fields. `PurchasePayload` exposes real Dart objects: `plan` is a `PLYPlan`, `subscriptionOffer` is a nullable `PLYSubscriptionOffer`, and `offer` is a nullable `PLYPromoOffer`.

### Cordova (JavaScript)

Cordova v6 intercepts actions **per kind** with `interceptAction(kind, handler)` (the v5 single `setPaywallActionInterceptor` + `onProcessAction` were removed). The handler receives `(info, parameters)` and returns — or resolves to — a `Purchasely.InterceptResult` (`success` / `failed` / `notHandled`). Action kinds are on `Purchasely.PresentationAction` (the `PaywallAction` constant was renamed).

```javascript
Purchasely.interceptAction(Purchasely.PresentationAction.login, function(info, parameters) {
  return new Promise(function(resolve) {
    showLogin(function(userId) {
      Purchasely.userLogin(userId, function() {});
      resolve(Purchasely.InterceptResult.success);
    }, function() {
      resolve(Purchasely.InterceptResult.notHandled);
    });
  });
});

Purchasely.interceptAction(Purchasely.PresentationAction.navigate, function(info, parameters) {
  if (parameters && parameters.url) {
    window.open(parameters.url, '_system');
    return Purchasely.InterceptResult.success;
  }
  return Purchasely.InterceptResult.notHandled;
});

// In Full mode, let Purchasely run the purchase itself:
Purchasely.interceptAction(Purchasely.PresentationAction.purchase, function(info, parameters) {
  return Purchasely.InterceptResult.notHandled;
});
```

Action kinds (`Purchasely.PresentationAction`, camelCase keys — wire values stay `snake_case`, always compare against the constant): `close`, `closeAll`, `login`, `navigate`, `purchase`, `restore`, `openPresentation`, `openPlacement`, `promoCode`, `webCheckout`.

**Action:** Register action interceptors right after SDK initialization. At minimum, handle the `login` action if the paywall can request authentication; register a handler only for the kinds you need. Handlers may return a `Promise` for async work.

---

## Step 5: User Management

After the user authenticates in the app, call `userLogin` so Purchasely can associate purchases with the user. On sign out, call `userLogout`.

> **Ordering matters.** Call `userLogin` **before** any subscription gating or `fetchPresentation` call that depends on audience targeting — otherwise the SDK evaluates audience rules against the anonymous user. Also call `synchronize()` on foreground (`applicationDidBecomeActive` / `onResume` / `AppState 'active'`) to refresh state when renewals or cancellations happened in the background. Full per-platform guidance in `../../references/concepts/user-identity.md` (anonymous→logged-in merge, sign-out caveats, code samples).

### iOS
```swift
Purchasely.userLogin(with: "USER_ID")
Purchasely.userLogout()
```

### Android
```kotlin
Purchasely.userLogin("USER_ID")
Purchasely.userLogout()
```

### React Native
```typescript
Purchasely.userLogin('USER_ID');
Purchasely.userLogout();
```

### Flutter
```dart
Purchasely.userLogin('USER_ID');
Purchasely.userLogout();
```

### Cordova
```javascript
Purchasely.userLogin('USER_ID');
Purchasely.userLogout();
```

Optionally, set **user attributes** for audience segmentation:
```
Purchasely.setUserAttribute("age", 28)
Purchasely.setUserAttribute("gender", "male")
```

**Action:** Find the app's authentication flow (login/signup success handler and logout handler) and add the `userLogin`/`userLogout` calls. If no auth flow exists, add a TODO comment where it should go.

---

## Step 5b: Restore Purchases

A user can lose access to their subscription on a new device, after a reinstall, or after switching account on the store. Apple **requires** a "Restore Purchases" entry point for App Store review (Guideline 3.1.1) — Google does not require but strongly recommends one.

> ⚠️ **Check the Purchasely paywall first.** Most Purchasely Screens built with the Screen Composer already include a "Restore" button — the Console operator can toggle it on. If it's already there on every relevant paywall, **do not add a duplicate** in app code; clarify the situation with the customer / Console operator and surface the existing button. Only add an app-side restore button when (a) the Purchasely Screen does **not** have one, **and** (b) you need a Restore action outside the paywall (e.g. in app Settings — recommended for Apple review).

If you do add it, wire it to `Purchasely.restoreAllProducts(...)`. See `../../references/concepts/subscription-checks.md` for the full per-platform code samples and the Observer-mode variant (intercept the `RESTORE` paywall action, run your own restore, then return `success` — this triggers synchronization automatically, no manual `Purchasely.synchronize()` call needed).

**Action:** Search the project for a Settings screen / Account screen. If one exists and the Purchasely paywalls don't already provide restore, add a "Restore Purchases" button there with the SDK call. If the Purchasely paywalls do provide restore, leave the in-paywall button as the canonical entry point and tell the user.

---

## Step 5c: Manage Subscription Entry Point

App Store and Play Store both require an in-app entry point to **manage the subscription** (cancel, upgrade, downgrade). This is a native OS page — your app only opens the right deeplink. See `../../references/concepts/subscription-management.md` for the per-platform helpers:

- iOS 15+: `AppStore.showManageSubscriptions(in: scene)` (in-app sheet)
- iOS legacy / fallback: open `https://apps.apple.com/account/subscriptions`
- Android: open `https://play.google.com/store/account/subscriptions?sku=<sku>&package=<pkg>` (per-product) or the general subscriptions URL

**Action:** Add a "Manage subscription" link in the Settings / Account screen, visible only to active subscribers (gate on `userSubscriptions`).

---

## Step 6: Verify the Integration

After completing the integration, verify it works:

1. **Run the Completion Build Gate above** — prove there are no compilation errors from the SDK import before moving on
2. **Run the app when a device/simulator is available** — confirm it launches after the build
3. **Check the logs** — look for `"Purchasely SDK initialized"` or similar success message in the debug console
4. **Display a test paywall** — trigger the paywall display and confirm the presentation loads from the Purchasely Console
5. **Verify the action interceptor** — tap buttons on the paywall and confirm your interceptor logs fire
6. **Check the Purchasely Console** — go to Live > Events to see if the SDK is sending events from the device

**Action:** Build the app, fix any build errors, rerun the build and relevant tests, then run the app when possible. Read the console output to confirm successful initialization before reporting success to the user.

---

## Step 7: Architecture Choice (Ask the User)

Before finishing, ask the user:

> **How would you like to organize the SDK integration?**
>
> **A) Direct integration** — Call Purchasely SDK methods directly from your app code. Simpler to set up, fine for small projects.
>
> **B) Wrapper pattern (recommended for larger projects)** — Route all Purchasely SDK calls through a single dedicated class. Better for testability and SDK isolation. The class name is up to you (`PurchaselyWrapper`, `PurchaselyService`, `IAPManager`, … any name works). See `../../references/architecture-patterns.md`.

If the user chooses **B**, help them:
1. Create a single class (e.g. `PurchaselyWrapper`) that owns every call into `Purchasely.*`
2. Move init, interceptor, and events into that class
3. Define type-safe result types (`FetchResult`, `DisplayResult`)
4. If Observer mode: decouple the native billing service with reactive patterns (SharedFlow / Combine) so it has zero SDK imports

If the user chooses **A**, the integration from Steps 1-6 is already complete. Do NOT add a wrapper.

See `../../references/architecture-patterns.md` for detailed architecture diagrams and implementation guidance.

---

## Important Notes

- In **Full mode**, the SDK handles the entire purchase flow. You do not need to call StoreKit/Play Billing APIs yourself.
- In **Observer mode**, you handle purchases yourself; returning `SUCCESS` from the `purchase`/`restore` interceptor already triggers synchronization automatically, so Purchasely can track it — call `Purchasely.synchronize()` manually only for purchases made outside the interceptor (a custom sell screen, BYOS).
- Always test with a sandbox/test account before going to production.
- Switch `logLevel` to `ERROR` (or remove the parameter) before releasing to production.
- The SDK supports multiple stores on Android (Google, Huawei, Amazon). Only include the stores your app actually publishes on.

---

## Step 8: Observer Mode — Post-Purchase Flow (All Platforms)

> **Universal pattern.** Applies to iOS, Android, React Native, Flutter, Cordova. The full cross-platform reference is `../../references/concepts/observer-mode-post-purchase.md` — load it when you need the per-language code samples. The summary below covers the rules and the two native idioms.

**Only relevant if you initialized in `Observer` / `.observer` / `PAYWALL_OBSERVER` mode.** In Full mode, the SDK handles dismissal automatically (it appends an implicit `close_all` after a lone purchase/restore). **Observer mode does NOT auto-close** after a purchase/restore — your app dismisses the paywall itself.

When the interceptor receives a `PURCHASE` action in Observer mode, you run the native billing flow yourself. After it succeeds:

> ⚠️ **Returning `SUCCESS` already triggers synchronization automatically.** Since the SDK synchronizes on a successful `purchase`/`restore` interceptor result, do **not** call `Purchasely.synchronize()` manually inside the interceptor — it's redundant (harmless, but unnecessary extra work). Manual `synchronize()` is only needed for purchases made **outside** the interceptor path entirely (a custom sell screen, BYOS).

- **Native iOS/Android (v6):** intercept the `.purchase` action, run your billing flow, then **return `PLYInterceptResult.SUCCESS`** (`.success` on iOS) from the interceptor. (There is no `proceed`/`processAction` callback in the v6 native interceptor; returning `.success` is the v6 equivalent of the old `processAction(false)`.) Because Observer mode does not auto-close, **dismiss the paywall yourself with `Purchasely.closeAllScreens()` after the interceptor has resolved** (from your billing-result handler) — unless you wire a `close` / `close_all` action on the button in the Console. Do **not** call `closeAllScreens()` inside the interceptor closure before returning the result — that races the SDK.
- **Flutter (v6):** intercept the `.purchase` action with `Purchasely.interceptAction(PresentationActionKind.purchase, ...)`, run your billing flow, then **return `InterceptResult.success`** from the handler. There is no `onProcessAction`; returning `.success` is the v6 equivalent of `processAction(false)`. Observer mode does not auto-close, so dismiss the paywall yourself with `presentation.close()` on the loaded `Presentation` **after** the handler resolves.
- **React Native (v6):** intercept the `'purchase'` action with `Purchasely.interceptAction('purchase', ...)`, run your billing flow, then **return `'success'`** from the handler. There is no `onProcessAction`; returning `'success'` is the v6 equivalent of `processAction(false)`. Observer mode does not auto-close, so dismiss the paywall yourself with `request.close()` on the held `PresentationRequest` **after** the handler resolves.
- **Cordova (v6):** intercept the `purchase` action with `Purchasely.interceptAction(Purchasely.PresentationAction.purchase, handler)`, run your billing flow, then **return (or resolve to) `Purchasely.InterceptResult.success`** from the handler. There is no `onProcessAction`; returning `.success` tells the SDK you handled the action. Observer mode does not auto-close, so dismiss with `request.close()` on the held presentation request after the handler resolves. The separate top-level `Purchasely.closePresentation()` method is a deprecated alias for `Purchasely.closeAllScreens()`.

**The order matters:** the SDK must learn the action was handled BEFORE the paywall tears down; reversing it leaves the paywall in an inconsistent state. On native v6, return the result first, then dismiss with `closeAllScreens()` from your billing-result handler — don't call it inside the interceptor closure.

### SDK version requirements for dismissal

| Platform | Minimum version |
|----------|-----------------|
| iOS (native) | **6.3.0** — return `.success`, then call `Purchasely.closeAllScreens()` after the interceptor resolves (Observer mode does not auto-close; or wire a Console `close` action). It is `@MainActor`-isolated. Wrap in `Task { @MainActor in Purchasely.closeAllScreens() }` when called from a non-isolated synchronous context. |
| Android (native) | **6.3.0** — return `PLYInterceptResult.SUCCESS`, then call `Purchasely.closeAllScreens()` after the interceptor resolves (Observer mode does not auto-close; or wire a Console `close` action). No threading constraint. |
| Flutter | **6.3.0** — return `InterceptResult.success`, then dismiss with `presentation.close()` on the loaded `Presentation` after the handler resolves (Observer mode does not auto-close; or wire a Console `close` action). There is no `closePresentation()` in Flutter v6. To close every displayed Purchasely screen, call `Purchasely.closeAllScreens()`. |
| React Native | **6.3.0** — return `'success'`, then dismiss with `request.close()` on the held `PresentationRequest` after the handler resolves (Observer mode does not auto-close; or wire a Console `close` action). There is no `closePresentation()` in React Native v6. To close every displayed Purchasely screen, call `Purchasely.closeAllScreens()`. |
| Cordova | **6.3.0** — resolve the handler with `Purchasely.InterceptResult.success`, then call `request.close()` on the held presentation request after the handler resolves (Observer mode does not auto-close; or wire a Console `close` action). `request.close()` dismisses every displayed Purchasely screen (`closeAllScreens()` under the hood). The separate top-level `Purchasely.closePresentation()` method is a deprecated alias for `Purchasely.closeAllScreens()`. |

Full version list: `../../references/sdk-versions.md`.

> On native iOS/Android in Observer mode, dismiss the presentation yourself with `closeAllScreens()` (not `closeDisplayedPresentation()`) after resolving the interceptor — the SDK only auto-appends `close_all` in Full mode. `closeAllScreens()` correctly tears down Flow paywalls with multiple steps. On Flutter v6, dismiss with `presentation.close()` on the loaded `Presentation` after the handler resolves. On React Native v6, dismiss with `request.close()` on the held `PresentationRequest` after the handler resolves (there is no `closePresentation()` in React Native v6; `Purchasely.closeAllScreens()` closes every displayed Purchasely screen). On Cordova v6, dismiss with `request.close()` on the held presentation request after the handler resolves; its separate top-level `Purchasely.closePresentation()` method is a deprecated alias for `Purchasely.closeAllScreens()`.

### iOS Observer-mode post-purchase (v6)

In v6 the `.purchase` interceptor returns a `PLYInterceptResult`. Run your billing flow, then return `.success` — this already triggers synchronization automatically, so do **not** call `Purchasely.synchronize()` yourself here. Observer mode does not auto-close, so dismiss the paywall with `Purchasely.closeAllScreens()` **after** the interceptor returns — or wire a `close` action in the Console:

```swift
Purchasely.interceptAction(.purchase) { info, params in
    let bought = await self.runMyBillingFlow()
    guard bought else { return .failed }
    // Observer mode does not auto-close. Schedule the dismissal to run AFTER this interceptor
    // closure has returned its result — calling closeAllScreens() inline (before the return)
    // races the SDK. Skip this entirely if a `close` action is configured on the button in the Console.
    Task { @MainActor in Purchasely.closeAllScreens() }
    return .success                        // v6 equivalent of processAction(false); auto-triggers synchronization
}
```

> If you chain a subscriber-gated follow-up placement right after dismissal and need the freshest subscription state before fetching it, you may still explicitly `await` `Purchasely.synchronize()` from your billing-result / dismissal handler (i.e. after the interceptor has already returned) — see "Chain a Follow-up Placement" below. Calling it there is not redundant with the automatic sync; calling it *inside* the interceptor before returning `.success` is.

### Android Observer-mode post-purchase (v6)

```kotlin
Purchasely.interceptAction<PLYPresentationAction.Purchase> { _, purchase ->
    val bought = runMyBillingFlow(purchase.plan)
    if (!bought) return@interceptAction PLYInterceptResult.FAILED
    // Observer mode does not auto-close. Post the dismissal to run AFTER this interceptor
    // has resolved — do not call closeAllScreens() before the return. Skip this entirely if a
    // `close` action is configured on the button in the Console.
    Handler(Looper.getMainLooper()).post { Purchasely.closeAllScreens() }
    PLYInterceptResult.SUCCESS       // v6 equivalent of processAction(false); auto-triggers synchronization
}
```

> Returning `SUCCESS` already triggers synchronization automatically — do not also call `Purchasely.synchronize()` here. `Purchasely.synchronize(onSuccess = { plan -> }, onError = { error -> })` remains available for purchases made **outside** the interceptor (custom sell screen, BYOS) or to force a resync elsewhere in the app. To bridge a blocking billing flow inside a suspend interceptor, use `suspendCancellableCoroutine { ... }`.

### Flutter Observer-mode post-purchase (v6)

In v6 the `.purchase` interceptor returns an `InterceptResult`. Handle the `purchase` action with `Purchasely.interceptAction(...)`, run your own billing flow, then return `InterceptResult.success` — this already triggers synchronization automatically, so do **not** also call `Purchasely.synchronize()` here — then dismiss the loaded `Presentation` with `presentation.close()` after the handler resolves (Observer mode does not auto-close):

```dart
await Purchasely.interceptAction(
  PresentationActionKind.purchase,
  (info, payload) async {
    if (payload is! PurchasePayload) return InterceptResult.notHandled;
    final ok = await MyPurchaseSystem.purchase(payload.plan.vendorId);
    if (!ok) return InterceptResult.failed;
    return InterceptResult.success;    // v6 equivalent of processAction(false); auto-triggers synchronization
  },
);

// Called after the interceptor has resolved (Observer mode does not auto-close).
// Skip this if a `close` action is configured on the button in the Console.
Future<void> onPurchaseSuccess(Presentation presentation) async {
  await presentation.close();
}
```

### React Native Observer-mode post-purchase (v6)

In v6 the `'purchase'` interceptor returns a **string** result. Handle the `'purchase'` action with `Purchasely.interceptAction(...)`, run your own billing flow, then return `'success'` — this already triggers synchronization automatically, so do **not** also call `Purchasely.synchronize()` here — then dismiss the held `PresentationRequest` with `request.close()` after the handler resolves (Observer mode does not auto-close):

```ts
Purchasely.interceptAction('purchase', async (info, payload) => {
  if (payload?.kind !== 'purchase') return 'notHandled';
  const ok = await MyPurchaseSystem.purchase(payload.plan.productId);
  if (!ok) return 'failed';
  return 'success';                  // v6 equivalent of processAction(false); auto-triggers synchronization
});

// Called after the interceptor has resolved (Observer mode does not auto-close).
// `request` is the held PresentationRequest. Skip this if a `close` action is
// configured on the button in the Console.
async function onPurchaseSuccess(request) {
  await request.close();
}
```

### Cordova Observer-mode post-purchase (v6)

In v6 the Cordova `purchase` interceptor returns a `Purchasely.InterceptResult`. Run your billing flow, then resolve with `Purchasely.InterceptResult.success` — this already triggers synchronization automatically, so do **not** also call `synchronize(success, error)` here — then close the presentation after the handler has resolved. There is no `onProcessAction` in Cordova v6.

**Cordova (JavaScript)**

```js
Purchasely.interceptAction(Purchasely.PresentationAction.purchase, function(info, parameters) {
  return MyPurchaseSystem.purchase(parameters.plan).then(function(ok) {
    if (!ok) return Purchasely.InterceptResult.failed;
    return Purchasely.InterceptResult.success; // auto-triggers synchronization
  });
});

function onPurchaseSuccess() {
  Purchasely.closeAllScreens(); // after the interceptor resolved; closePresentation() is a deprecated alias
}
```

For chained follow-up placements on cross-platform SDKs, see `../../references/concepts/observer-mode-post-purchase.md`.

### Optional: Chain a Follow-up Placement After Purchase

Some apps display a follow-up paywall after a successful purchase — a thank-you screen, a premium feature tour, a one-tap upsell. This is **not part of the SDK contract**: it's just another presentation built for whatever placement ID you've configured on the Console (pick your own, e.g. `"post_purchase"`, `"thank_you"`, `"premium_welcome"`).

If the chained placement's audience targets subscribers, the automatic synchronization triggered by returning `SUCCESS`/`success` from the purchase interceptor needs a moment to complete before you fetch the follow-up placement — otherwise the build may resolve against stale state and return a deactivated/fallback presentation. Since v6 gives you no hook to await that automatic sync, either (a) fetch the follow-up placement from the post-dismissal handler rather than immediately after the interceptor resolves — dismissal already gives the automatic sync time to land — or (b) if you need a hard guarantee, explicitly call and `await Purchasely.synchronize()` yourself at that point. That call is legitimate (not redundant) because it happens **outside** the interceptor's own resolution path.

```swift
// iOS — after closeAllScreens() above
@MainActor
private func showPostPurchaseScreen() async {
    guard let presentation = try? await PLYPresentationBuilder
        .forPlacementId("YOUR_POST_PURCHASE_PLACEMENT_ID")
        .build()
        .preload(),
        presentation.type == .normal || presentation.type == .fallback,
        let topVC = UIApplication.shared.topViewController()
    else { return }
    presentation.display(from: topVC)
}
```

```kotlin
// Android — after closeAllScreens() above
private fun showPostPurchaseScreen(activity: Activity) {
    PLYPresentation {
        placementId("YOUR_POST_PURCHASE_PLACEMENT_ID")
    }.preload { loaded, error ->
        if (error != null || loaded == null) return@preload
        when (loaded.type) {
            PLYPresentationType.NORMAL,
            PLYPresentationType.FALLBACK -> loaded.display(activity)
            else -> {}
        }
    }
}
```

**Naming gotcha:** the placement ID string must match the Console exactly — a typo silently returns a deactivated presentation.

**For ALL platforms** — see `../../references/concepts/observer-mode-post-purchase.md` for the canonical multi-platform reference.

For platform-specific elaborations (SwiftUI structured-concurrency guard on iOS, `SharedFlow`-based decoupling on Android), see `../../references/ios/common-patterns.md` and `../../references/android/common-patterns.md`.

---

## Step 9: Beyond the Basics — Recommended Next Steps

Once Steps 1-8 are in place and verified, walk the user through the **optional but high-value** add-ons. Each is documented in a dedicated concept reference so you can load only what's relevant.

| Feature | When to suggest | Reference |
|---------|-----------------|-----------|
| **Preload paywalls** — call `fetchPresentation` ahead of the display (e.g. on app launch, on screen mount) and keep the result for instant display. Avoids the FlowsManager step accumulation on every re-fetch. | Any production integration — significant perceived-perf win | `../../references/concepts/presentation-cache.md` |
| **Campaigns** — schedule paywalls (Black Friday, anniversary), centralise display rules across placements, trigger paywalls on events. Requires SDK ≥ 5.1.0. `allowDeeplink` (v6 name on native, Flutter, React Native, and Cordova) defaults to `true` on **every** v6 platform including React Native — the RN builder simply omits the key when `.allowDeeplink(...)` isn't called, and the native default applies. `allowCampaigns` also defaults to `true` in v6 (was `false` in v5) on iOS/Android/Flutter. Android auto-intercepts deeplinks with zero code. | Any team running marketing operations | `../../references/concepts/campaigns.md` |
| **Promotional offers & promo codes** — retain / win back subscribers with Apple promotional offers, Google developer-determined offers, App Store / Play Store offer codes. Requires SDK ≥ 4.0.0. | Apps with churn, seasonal promos, win-back funnels | `../../references/concepts/promotional-offers.md` |
| **Analytics integration** — forward Purchasely UI events to Firebase / Amplitude / AppsFlyer (client-side) and subscription lifecycle events via 3rd-party integrations / webhooks (server-side, recommended). | Any team with an analytics stack — recommend a single analytics wrapper / manager to centralise the routing | `../../references/concepts/analytics-integration.md` |
| **Subscription gating + restore** — gate premium content via `userSubscriptions`, restore purchases from Settings | Any app with premium features | `../../references/concepts/subscription-checks.md` |
| **Audience attributes + GDPR consent** — target users with `setUserAttribute`, gate event flow on consent | Apps with marketing audiences or EU users | `../../references/concepts/user-attributes-targeting.md` |
| **Custom events (optional, native 6.2.0+)** — send your own business events with `Purchasely.emit(name, properties)`, open a campaign from them, measure a KPI with the `track_event` screen action. Native iOS / Android only. | Apps that want event-triggered campaigns or a success KPI on a paywall | `../../references/concepts/custom-events.md` |
| **Bring Your Own Screen (BYOS)** — embed a native screen (login, custom form, legacy paywall A/B variant) inside a Purchasely Flow with its own connections / `executeConnection(...)` chaining. **iOS + Android only, SDK ≥ 5.6.0.** | Teams that need a native login step in a Flow, or want to A/B their existing paywall against a Composer version | `../../references/concepts/byos.md` |
| **Lottie animations** — render Composer Lottie blocks by adding Airbnb Lottie plus the Purchasely bridge/interface in native host projects. | Any Screen uses Lottie JSON animations, including React Native / Flutter / Cordova apps through their iOS/Android hosts | `../../references/concepts/lottie-animations.md` |
| **Chain multiple actions on a single button** — configure `purchase + open_screen` / `purchase + open_placement` / `purchase + deeplink` in the Screen Composer. Without a second action, the default is *close in Full mode, stay open in Observer mode*. | Any team wiring post-purchase upsells, thank-you screens, or onboarding completion | `../../references/concepts/paywall-actions.md` § Chaining multiple actions |

Pick the ones the user's roadmap actually needs — don't push all six on day one.

---

## Step 10: Diagnostic Markers

Add app-side log markers around the key Purchasely decision points — they make every future bug 10× faster to diagnose. The SDK already emits `[Purchasely]` lines; add an app-side prefix (e.g. `[YourApp]`) at:

- After `synchronize()` completes (success or failure)
- Before each platform dismiss call (`closeAllScreens()` on native iOS/Android v6, `presentation.close()` on Flutter v6, `request.close()` on React Native v6 and Cordova v6)
- When a presentation finishes loading (native + Flutter + React Native + Cordova v6: in the builder `onPresented` / `onLoaded` / `.preload()` result — placement, type, error)
- When chaining a follow-up placement (and what it resolves to)

Mirror the SDK's analytics events via `PLYEventDelegate` (iOS) / `EventListener` (Android) with the full property bag — that way, a single `grep -E "\[Purchasely\]|\[YourApp\]"` over the failing run reveals exactly what the SDK did and why. See `../../references/troubleshooting/common-issues.md` §0 for the full event taxonomy and annotated traces.
