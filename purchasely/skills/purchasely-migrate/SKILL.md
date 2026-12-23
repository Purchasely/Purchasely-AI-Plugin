---
name: purchasely-migrate
description: "Use when migrating an existing Purchasely SDK integration between major SDK versions. Supports native Android (Kotlin & Java), native iOS (Swift & Objective-C), Flutter, React Native, and Cordova v5.x to v6 — handles every v5→v6 breaking change so a project can be upgraded in a single prompt. Target pins: native iOS 6.3.0 (latest stable); native Android 6.3.0 (latest stable — Android never had a 6.0.0 tag); Flutter 6.3.0 (stable); React Native 6.3.0 (stable GA); Cordova 6.3.0 (stable GA)."
---

# Purchasely SDK Migration Guide

You are migrating an existing Purchasely SDK integration. You must edit the user's project and verify each migration phase with the platform build/test commands. **Native Android (Kotlin & Java), native iOS (Swift & Objective-C), Flutter, React Native, and Cordova v5.x → v6 are supported** (native iOS pins `6.3.0`, latest stable; native Android pins `6.3.0`, latest stable — Android never had a `6.0.0` tag, the line went rc.1 → rc.2 → rc.3 → `6.0.1`; Flutter pins `6.3.0`, stable; React Native pins `6.3.0`, stable GA; Cordova pins `6.3.0`, stable GA).

The goal is a **one-prompt upgrade**: detect the platform and call-site language, rewrite every v5 API to its v6 form, and leave the project building with no v5-only symbols remaining.

## ⚠️ The change you must surface first: default running mode is now Observer

This is the single most impactful v6 change and it is **silent** — the project keeps compiling.

- v5 defaulted to **Full** mode (Purchasely processes and validates purchases).
- v6 defaults to **Observer** mode (Purchasely only observes transactions).

**If the app relies on Purchasely to handle and validate purchases, you MUST set the running mode to Full explicitly during the init rewrite:**

```swift
// iOS — Swift
Purchasely.apiKey("API_KEY").runningMode(.full).start { error in }
```
```kotlin
// Android — Kotlin
Purchasely { context(applicationContext); apiKey("API_KEY"); runningMode(PLYRunningMode.Full); /* … */ onInitialized { error -> } }
```
```typescript
// React Native — TypeScript (string options)
await Purchasely.builder('API_KEY').runningMode('full').start()
```
```javascript
// Cordova — JavaScript (builder API, or the options object)
await Purchasely.builder('API_KEY').runningMode(Purchasely.RunningMode.full).start()
```

Determine the project's intended mode before rewriting init: if the v5 code did not pass a running mode (or passed Full / did not pass `.paywallObserver`), it was running in **Full** — so the v6 rewrite **must add `.runningMode(.full)` / `runningMode(PLYRunningMode.Full)` / `.runningMode('full')` / `runningMode: Purchasely.RunningMode.full`**. Only omit it when the app genuinely runs its own billing and was already in Observer mode. In Observer mode, presentations also **no longer auto-close** after purchase/restore (v5 Full auto-appended a `close_all`); if the app relied on auto-close, that is another reason to set Full.

## Reference files

- `../../references/android/migration-v6.md` — authoritative Android v5.x → v6 migration checklist and API mapping (target `6.3.0`, latest stable).
- `../../references/ios/migration-v6.md` — authoritative iOS v5.x → v6 migration checklist and API mapping (target `6.3.0`, latest stable).
- `../../references/flutter/migration-v6.md` — authoritative Flutter v5.x → v6 migration checklist and API mapping (target `6.3.0`, stable).
- `../../references/react-native/migration-v6.md` — authoritative React Native v5.x → v6 migration checklist and API mapping (target `6.3.0`, stable GA).
- `../../references/cordova/migration-v6.md` — authoritative Cordova v5.x → v6 migration checklist and API mapping (target `6.3.0`, stable GA).
- `../../references/android/v5-api-reference.md` / `../../references/ios/v5-api-reference.md` / `../../references/react-native/v5-api-reference.md` / `../../references/cordova/v5-api-reference.md` — the **v5** API surface, used to recognize the legacy code you are replacing.
- `../../references/android/api-reference.md` / `../../references/ios/api-reference.md` — the **v6** API surface to migrate to.
- `../../references/concepts/running-modes.md` — running modes and the default-mode change.
- `../../references/sdk-versions.md` — current supported SDK versions.

**Always fact-check against the official documentation when a detail is uncertain or not covered by these references.** Same source, two mirrors — use whichever is easier:
- GitHub: `https://github.com/Purchasely/Documentation/` on the branch matching the target version (`v6.0`).
- Online: `https://docs.purchasely.com` on the version matching the target (the v6 docs). The v5→v6 guides live under "Migrating to Purchasely → Migrating from SDK 5 to 6".

Never invent a signature: if the references and the official docs disagree, the official docs win; if neither is conclusive, say so rather than guessing.

## Expert checkpoint

Before rewriting code, run a Purchasely expert checkpoint. If the harness exposes the Claude Code subagent `purchasely:purchasely-sdk-expert`, invoke it and pass the detected platform, source SDK version, target SDK version, current running mode, legacy symbols found, intended mode after migration, and any uncertainty from the local project.

If that subagent is not available, do the checkpoint inline using the `purchasely-sdk-expert` guidance when available, or this fallback checklist:

- Confirm the migration is in scope: native iOS, native Android, Flutter, React Native, or Cordova v5.x → v6 (native iOS `6.3.0`, latest stable; native Android `6.3.0`, latest stable — Android never had a `6.0.0` tag; Flutter `6.3.0`, stable; React Native `6.3.0`, stable GA; Cordova `6.3.0`, stable GA).
- Confirm the current v5 running mode and whether v6 must set Full explicitly.
- Confirm every package / pod / Gradle artifact is pinned exactly to the target version.
- Confirm legacy presentation APIs are replaced by the v6 builder / preload / display path for the platform.
- Confirm global v5 interceptors are replaced by per-action v6 interceptors returning the right result type.
- Confirm Observer-mode purchase flows rely on the automatic synchronization triggered by returning `SUCCESS` from the `purchase` interceptor, and use the right dismissal API. Exception: a `restore` interceptor on iOS (native and bridges) must call `Purchasely.synchronize()` before it returns success: the SDK does it itself on Android only.
- Confirm removed subscription UI and history APIs are replaced with supported v6 APIs.
- Confirm any uncertain signature was checked in the platform migration and API references.

Incorporate corrections before editing files.

## Arguments

`$ARGUMENTS` may contain:
- `android` / `ios` / `flutter` / `react-native` / `cordova` — target platform. If omitted, detect it from the project files.
- `from:5.x` / `from:5.7.4` — optional source version.
- `to:6.3.0` — optional target version. Default per platform (native iOS `6.3.0`; native Android `6.3.0`; Flutter `6.3.0`; React Native `6.3.0`; Cordova `6.3.0`).
- `mavenLocal` — Android only. Add `mavenLocal()` when the native SDK `6.3.0` artifact is only available locally.

## Mandatory Workflow — Android (Kotlin & Java)

The ordered v5 → v6 steps for the native Android project (Gradle pins and toolchain, init, per-action interceptors, presentation and embedded UI, Observer mode, UI handler alerts, renames and removals, tests). This workflow is MANDATORY when this is the detected platform; skip it for any other platform.

**Read `references/workflow-android.md` in full before you edit any file, then follow every step in order.**

## Mandatory Workflow — iOS (Swift & Objective-C)

The ordered v5 → v6 steps for the native iOS project (SPM / CocoaPods pin, Swift 6 imports, init, interceptors, presentation loading, SwiftUI / UIKit embedding, the `PLYPresentation` protocol, deeplinks, tests). This workflow is MANDATORY when this is the detected platform; skip it for any other platform.

**Read `references/workflow-ios.md` in full before you edit any file, then follow every step in order.**

## Mandatory Workflow — Flutter

The ordered v5 → v6 steps for a Flutter app or plugin (package pins, Android host build config, init, interceptors, presentation display / lifecycle / inline view, deeplinks, `synchronize()`, removed APIs, tests). This workflow is MANDATORY when this is the detected platform; skip it for any other platform.

**Read `references/workflow-flutter.md` in full before you edit any file, then follow every step in order.**

## Mandatory Workflow — React Native

The ordered v5 → v6 steps for a React Native app or library (package pins, Android host build config, init, interceptors, presentation display / lifecycle / inline view, deeplinks, dismiss handler, `synchronize()`, removed APIs, tests). This workflow is MANDATORY when this is the detected platform; skip it for any other platform.

**Read `references/workflow-react-native.md` in full before you edit any file, then follow every step in order.**

## Mandatory Workflow — Cordova

The ordered v5 → v6 steps for a Cordova app (plugin pins, init options object, interceptors, presentation builder, dismiss outcome and removed APIs, deeplinks, default dismiss handler, Cordova-only gaps, tests). This workflow is MANDATORY when this is the detected platform; skip it for any other platform.

**Read `references/workflow-cordova.md` in full before you edit any file, then follow every step in order.**

## Completion Build Gate

Before declaring the migration complete, build the user's app with the project's canonical command (Android: `./gradlew :app:assembleDebug` then `:app:testDebugUnitTest`; iOS: `xcodebuild build` then `xcodebuild test` on the `.xcworkspace`; Flutter: `flutter analyze` then `flutter test` then `flutter build ios --simulator` and `flutter build apk --debug`; React Native: `yarn install` then `yarn typecheck && yarn lint && yarn test` then build the example app's native target with `yarn example:ios` and/or `yarn example:android`; Cordova: `npx jest` then rebuild the example app's native targets with `./ios.sh` and/or `./android.sh` under `example/`). If the build fails, fix the error, rerun the build, and run the tests again until the app builds successfully with no v5-only Purchasely symbols left. Do not report the migration as done from edits or reasoning alone; include the exact build/test commands and their outcomes in the final response.

## Output Requirements

In the final answer, list:
- Every file changed.
- The v6 API migrations applied (group by area: init / interceptor / presentation / deeplinks / removed APIs).
- Whether the running mode was set to Full explicitly, and why (or why Observer was kept).
- Every verification command run and whether it passed.
- Any warnings left for the user, especially local-only `mavenLocal()` dependency resolution (Android), removed UI you replaced with custom screens, or any detail you had to confirm against the official documentation.
