# Purchasely SDK — Latest Versions

> **Single source of truth.** When pinning a Purchasely dependency, pin to these exact versions unless the user explicitly asks otherwise. If you find an outdated version in a project, recommend upgrading to the version below for that platform.

## Current supported versions

_Last updated: 2026-12-23._

| Platform | Latest version | Notes |
|----------|----------------|-------|
| **iOS** (native) | **6.4.0** | Stable (2026-12-22). 6.4.0 adds forms and text fields (`Purchasely.setFormDelegate(_:)`, see [concepts/forms.md](concepts/forms.md)), the `ply_campaigns` built-in attribute (replaces `ply_experiments`), `Purchasely.PLYAttribute.pianoVisitorId` (replaces `atInternetIdClient`) and animated WebP / APNG images. **Can need code in 6.4.0:** CocoaPods has no 6.4.0, move to SPM; set the attributes of a new user after `userLogin`; a Swift `switch` over `PLYEventProperty` / `PLYAttribute` without `default` must handle the new cases; a custom Lottie bridge must accept `file://` URLs. 6.3.0 adds the subscription status delegate (`Purchasely.addUserSubscriptionStatusDelegate(_:)`, see [concepts/subscription-checks.md](concepts/subscription-checks.md); `Notification.Name.ply_purchasedSubscription` is deprecated), campaign experiments (`PLYEvent.experimentAssigned` / `.experimentExposed`, `presentation.exposed()`, see [concepts/campaigns.md](concepts/campaigns.md)), the `purchasely://ply/restore` deeplink and `PLYDataProcessingPurpose.supportInvestigation`. **Can need code in 6.3.0:** an inline paywall is removed by the app in `onCloseRequested`; a Swift `switch` over `PLYEvent` / `PLYEventProperty` without `default` must handle the new cases. 6.2.0 adds custom events (`Purchasely.emit(name:properties:)`, see [concepts/custom-events.md](concepts/custom-events.md)), a `signPromotionalOffer` variant that returns a purchase context token, and `PLYDataProcessingPurpose.refundHandling`. **Behavior change:** `appAccountToken` / `applicationUsername` now carry a random purchase context token, no longer the anonymous user id. 6.1.x adds the web redemption result (`webRedemptionDelegate(_:appHandlesRedemptionAlert:)`), `appAnonymousUserId(_:)` and `proxy()` on the builder. From 6.0.0: fluent init builder, per-action `interceptAction` + `PLYInterceptResult`, `PLYPresentationBuilder`, `swiftUIView`, `closeAllScreens()`, `PLYPresentationOutcome` (with `closeReason`). **Default running mode is `.observer`** — set `.runningMode(.full)` for purchase handling. Install via SPM (`from: "6.4.0"`) or Carthage, from the `Purchasely/Purchasely-iOS` repo. CocoaPods accepts no new version since December 2, 2026: its last Purchasely version is `6.3.0`. Deployment target **13.4+** — inherited from the 5.x SDK, not a v6 change. |
| **Android** (native) | **6.4.0** | Stable (2026-12-22; no `6.0.0` tag was ever cut, the stable line starts at `6.0.1`). 6.4.0 adds forms and text fields (`Purchasely.formListener`, see [concepts/forms.md](concepts/forms.md)), the `ply_campaigns` built-in attribute (replaces `ply_experiments`) and keyboard navigation. **Can need code in 6.4.0:** set the attributes of a new user after `userLogin`. 6.3.0 adds the subscription status listener (`Purchasely.addUserSubscriptionStatusListener`, `userSubscriptionStatusFlow()`; `purchaseListener` and `livePurchase()` are deprecated), campaign experiments (`EXPERIMENT_ASSIGNED` / `EXPERIMENT_EXPOSED`, `presentation.exposed()`), the `ply/restore` deeplink and `PLYDataProcessingPurpose.SupportInvestigation`. **Changes in 6.3.0:** Google Play Billing Library **9.1.0**; the SDK starts only when a screen of the app is open; restore calls `onError` with `PLYError.BillingUnavailable` when Google Play Billing is unavailable; `PLYEvent`, `PLYDeepLink` and `PLYDataProcessingPurpose` have new subclasses (add an `else` to a `when`); `PLYTransition.backgroundColors?.color()` is removed. 6.2.1 (2026-11-13) fixes request timeouts after a network change. 6.2.0 adds custom events (`Purchasely.emit(name, properties)`, see [concepts/custom-events.md](concepts/custom-events.md)), `PLYPlan.dump()` and the `ply_active_subscriptions` / `ply_expired_subscriptions` built-in attributes. **Source-compat changes in 6.2.0:** new `PLYEvent` subclass (add an `else` to a `when (event)`), `StoreType.WEB_CHECKOUT_STRIPE` renamed `StoreType.STRIPE`, `PLYPurchaseResponse.expiredSubscriptions` is nullable. 6.1.x adds the web redemption result (`webRedemptionListener`), `anonymousUserId(id, override)` and `proxy(api)` on the builder. From 6.0.x: presentation builder API, `screenId`, typed action interceptors, `PLYPresentationOutcome`. **Default running mode is `Observer`** — set `PLYRunningMode.Full` for purchase handling. No `presentation-compose` artifact (use `AndroidView { buildView }` for Compose); `google-play` / `huawei-services` / `amazon` / `player` artifacts stay in lockstep at `6.4.0`. |
| **Flutter** | **6.4.0** | Stable. **iOS needs Swift Package Manager** (default from Flutter 3.44, else `flutter config --enable-swift-package-manager`). `purchasely_flutter`, `purchasely_google`, `purchasely_android_player` all `6.4.0`; embeds native iOS **6.4.0** + Android **`io.purchasely:core 6.4.0`**. Requires **Dart ≥ 3.0.0**. v6 builder API: `PurchaselyBuilder` fluent init, `PresentationBuilder` / `PresentationRequest`, per-action `interceptAction` + `InterceptResult`, `PresentationOutcome` (with `closeReason`). 6.1.0 adds `webRedemptionListener`, `anonymousUserId(id, override:)` and `proxy(api)` on the builder. 6.2.0 adds `Purchasely.emit`, `signPromotionalOfferWithToken` (iOS) and `PLYDataProcessingPurpose.refundHandling`. 6.3.0 adds `addUserSubscriptionStatusListener` (deprecates `listenToPurchases`), `exposed()`, the experiment events and `supportInvestigation`; on Android, restore throws a `PlatformException` when Google Play Billing is unavailable. 6.4.0 adds `setFormListener` / `clearFormListener` ([concepts/forms.md](concepts/forms.md)), Custom Screens (`setCustomScreenProvider`, [concepts/byos.md](concepts/byos.md)), `PLYAttribute.pianoVisitorId`, and `androidGestureRecognizers` on `PLYPresentationView`. **Default running mode is `RunningMode.observer`** — set `.runningMode(RunningMode.full)` for purchase handling. All three `purchasely_*` packages MUST be the same version. |
| **React Native** | **6.4.0** | Stable GA (npm `latest` tag). All five `react-native-purchasely*` packages at `6.4.0`; pulls the **native iOS 6.4.0 / Android 6.4.0 SDKs**. From 6.3.0 the iOS SDK comes from Swift Package Manager inside the `react-native-purchasely` pod: remove any `pod 'Purchasely'` or `Purchasely-iOS` package from the app; CocoaPods **1.13+**. v6 builder API: `Purchasely.builder` fluent init (string options), `Purchasely.presentation` (`PLYPresentationBuilder`) / `PLYPresentationRequest`, per-action `interceptAction` returning `'success' \| 'failed' \| 'notHandled'`, `PLYPresentationOutcome` (with `closeReason` = `button`/`backSystem`/`programmatic`). `isDeeplinkHandled` is **removed** — use `handleDeeplink(uri)`. `presentSubscriptions()` is **removed**. 6.1.0 adds `webRedemptionListener`, `anonymousUserId(id, override)` and `proxy(api)` on the builder. 6.2.0 adds `Purchasely.emit`, `signPromotionalOfferWithToken` (iOS) and `PLYDataProcessingPurpose.REFUND_HANDLING`. 6.3.0 adds `addUserSubscriptionStatusListener` (deprecates `addPurchasedListener` / `listenToPurchases`), `exposed()`, the experiment events and `SUPPORT_INVESTIGATION`; on Android, restore rejects when Google Play Billing is unavailable. 6.4.0 adds `addFormListener` / `removeFormListener` ([concepts/forms.md](concepts/forms.md)), Custom Screens (`setCustomScreenProvider`, [concepts/byos.md](concepts/byos.md)) and `Attributes.PIANO_VISITOR_ID`. Requires **`minSdk 23`** and iOS deployment target **15.1** (aligned with RN 0.86). **Default running mode is now `'observer'`** — set `.runningMode('full')` for purchase handling. All five packages MUST be the same version, pinned exactly. |
| **Cordova** | **6.4.0** | **Stable GA** (npm `latest` tag, not `@next`). Pulls native iOS `Purchasely 6.4.0` / Android `io.purchasely:core 6.4.0`. v6 builder API: `Purchasely.builder(apiKey)` fluent init (also keeps the v5-shaped `Purchasely.start({...}, ok, err)` options object, now a single object instead of positional args), `Purchasely.presentation` builder / request lifecycle (`preload()`/`display()`/`close()`/`back()`), per-action `interceptAction(kind, handler)` returning `'success' \| 'failed' \| 'notHandled'`, 5-field outcome (`presentation`, `purchaseResult` string, `plan`, `closeReason`, `error`). The v5 flat paywall API (`fetchPresentation*`, `presentPresentation*`, `setPaywallActionInterceptor` + `onProcessAction`) is **removed**. `isDeeplinkHandled` is **removed** — use `handleDeeplink(uri)`. `presentSubscriptions()` is **removed**. 6.1.0 adds `webRedemptionListener`, `anonymousUserId(id, override)` and `proxy(api)` on the builder. 6.2.0 adds `Purchasely.emit`, `signPromotionalOfferWithToken` (iOS) and `DataProcessingPurpose.refundHandling`. 6.3.0 adds `addUserSubscriptionStatusListener` (deprecates `purchasedSubscription()`), `exposed()`, `clientPresentationDisplayed` / `clientPresentationClosed`, the experiment events and `supportInvestigation`. 6.4.0 adds `addFormListener` / `removeFormListener` ([concepts/forms.md](concepts/forms.md)) and `Attribute.PIANO_VISITOR_ID`. **iOS needs Swift Package Manager from 6.4.0:** `cordova-ios` 8 or later, or Capacitor in SPM mode. Both `@purchasely/cordova-plugin-*` packages MUST be the same version, pinned exactly. |

## How to pin

### iOS — Swift Package Manager (primary)

In Xcode → File → Add Packages → enter `https://github.com/Purchasely/Purchasely-iOS` and select **Up to Next Major Version**, `from: "6.4.0"`:

```swift
.package(url: "https://github.com/Purchasely/Purchasely-iOS", from: "6.4.0")
```

### iOS — CocoaPods (stops at 6.3.0)

CocoaPods accepts no new version since December 2, 2026: its last Purchasely version is `6.3.0`. A `pod 'Purchasely', '~> 6.3'` line installs `6.3.0`, and never a later version. To get `6.4.0`, remove the pod and add the Swift package. A `Podfile` line that asks for `6.4.0` fails with "None of your spec sources contain a spec satisfying the dependency".

### iOS — Carthage

```
# Cartfile
binary "https://raw.githubusercontent.com/Purchasely/Purchasely-iOS/master/Purchasely.json" ~> 6.4
```

Then run `carthage update`.

### Android — Gradle (Kotlin DSL)

```kotlin
// app/build.gradle.kts
dependencies {
    implementation("io.purchasely:core:6.4.0")
    implementation("io.purchasely:google-play:6.4.0")          // if Google Play
    implementation("io.purchasely:player:6.4.0")               // optional video support
    // alt stores
    implementation("io.purchasely:huawei-services:6.4.0")      // Huawei AppGallery
    implementation("io.purchasely:amazon:6.4.0")               // Amazon Appstore
}
```

### Android — Gradle (Groovy)

```groovy
implementation "io.purchasely:core:6.4.0"
implementation "io.purchasely:google-play:6.4.0"
```

### React Native — package.json

Stable GA — pin **exactly** (`6.4.0`, `npm install … --save-exact`) for alignment across all five packages; a floating constraint (`^6.4.0`, `6.x`) now resolves fine, but exact pins keep every package in lockstep.

```json
{
  "dependencies": {
    "react-native-purchasely": "6.4.0",
    "@purchasely/react-native-purchasely-google": "6.4.0",
    "@purchasely/react-native-purchasely-android-player": "6.4.0",
    "@purchasely/react-native-purchasely-amazon": "6.4.0",
    "@purchasely/react-native-purchasely-huawei": "6.4.0"
  }
}
```

### Flutter — pubspec.yaml

```yaml
dependencies:
  purchasely_flutter: ^6.4.0
  purchasely_google: ^6.4.0
  purchasely_android_player: ^6.4.0
```

Now stable — a caret range is fine for reproducible builds; pin exactly (`6.4.0`) if you prefer to control upgrades manually.

### Cordova — package.json

Stable GA — pin **exactly** (`6.4.0`) for alignment across both packages:

```json
{
  "dependencies": {
    "@purchasely/cordova-plugin-purchasely": "6.4.0",
    "@purchasely/cordova-plugin-purchasely-google": "6.4.0"
  }
}
```

Or via the Cordova CLI:

```bash
cordova plugin add @purchasely/cordova-plugin-purchasely@6.4.0
cordova plugin add @purchasely/cordova-plugin-purchasely-google@6.4.0
```

## Cross-platform plugin → native dependency mapping

When you install a cross-platform plugin, it internally pulls a specific native SDK version. React Native, Flutter, and Cordova are all stable GA:

| Cross-platform plugin | Pulls iOS native | Pulls Android native |
|-----------------------|------------------|----------------------|
| `react-native-purchasely 6.4.0` | iOS SDK 6.4.0 | Android SDK 6.4.0 |
| `purchasely_flutter 6.4.0` | iOS SDK 6.4.0 | Android SDK 6.4.0 |
| `@purchasely/cordova-plugin-purchasely 6.4.0` | iOS SDK 6.4.0 | Android SDK 6.4.0 |

Earlier bridge releases (same for the three bridges): `6.3.0` pulls iOS 6.3.0 / Android 6.3.0, `6.2.0` pulls iOS 6.2.0 / Android 6.2.0, `6.1.0` pulls iOS 6.1.0 / Android 6.1.0, `6.1.1` pulls iOS 6.1.2 / Android 6.1.1, `6.0.0` pulls iOS 6.0.0 / Android 6.0.1.

The bridges at `6.2.0` carry the native 6.2.0 features: custom events (`emit`, see [concepts/custom-events.md](concepts/custom-events.md)), the web redemption listener, `anonymousUserId`, `proxy`, `signPromotionalOfferWithToken` (iOS only) and the `refundHandling` consent purpose. The minimum bridge version is `6.1.0` for the web redemption listener, `anonymousUserId` and `proxy`, and `6.2.0` for the rest.

The bridges at `6.3.0` add the native 6.3.0 features: the subscription status listener (`addUserSubscriptionStatusListener`, see [concepts/subscription-checks.md](concepts/subscription-checks.md)), campaign experiments (`EXPERIMENT_ASSIGNED` / `EXPERIMENT_EXPOSED` events and `exposed()`, see [concepts/campaigns.md](concepts/campaigns.md)) and the `supportInvestigation` consent purpose. Cordova 6.3.0 also adds `clientPresentationDisplayed` / `clientPresentationClosed`. The minimum bridge version for these features is `6.3.0`.

The bridges at `6.4.0` add the native 6.4.0 features: the form listener (see [concepts/forms.md](concepts/forms.md)), the `ply_campaigns` built-in attribute, the Piano visitor id and `component_name` on `OPTIONS_VALIDATED`. React Native and Flutter also get Custom Screens (see [concepts/byos.md](concepts/byos.md)). Cordova does not. **Can need code in 6.4.0, on the three bridges:** set the attributes of a new user after `userLogin`, and read `ply_campaigns` instead of `ply_experiments`.

**iOS and CocoaPods at `6.4.0`.** The `Purchasely` pod stops at `6.3.0`. React Native is not affected: the `react-native-purchasely` pod gets the iOS SDK from Swift Package Manager. Flutter needs Swift Package Manager on. Cordova needs `cordova-ios` 8 or later, and Capacitor needs its SPM mode. An app that must stay on CocoaPods stays on the bridge `6.3.0`.

This means a cross-platform plugin gets its pinned native SDKs transitively (all three bridges at `6.4.0` → iOS `6.4.0` / Android `6.4.0`). You do not need to bump the native packages/gradle dependencies yourself; the plugin's pinning is correct.

> If a user is on a Cordova plugin version older than `6.0.0`, the v5 flat paywall API (`fetchPresentation*`, `presentPresentation*`, `setPaywallActionInterceptor` + `onProcessAction`) is what's bridged, not the v6 builder. Upgrade the plugin first, then verify the public bridge method name in that platform's integration reference.

> **React Native is on the v6 API** (same generation as native iOS / Android) and is now **stable GA**. All five `react-native-purchasely*` packages at `6.4.0` pull the **native iOS 6.4.0 / Android 6.4.0 SDKs** and expose the v6 JS surface: `Purchasely.builder` fluent init with string options (replacing `Purchasely.start({...})`), `Purchasely.presentation` (`PLYPresentationBuilder`) / `PLYPresentationRequest` (replacing `fetchPresentation` / `presentPresentation[ForPlacement]`), per-action `Purchasely.interceptAction` returning `'success' \| 'failed' \| 'notHandled'` (replacing `setPaywallActionInterceptorCallback` + `onProcessAction`), and `request.close()` to dismiss. `isDeeplinkHandled(uri)` / `readyToOpenDeeplink(bool)` are **removed** — use `Purchasely.handleDeeplink(uri)` and `.allowDeeplink(true)`. `Purchasely.presentSubscriptions()` is **removed** (breaking) — build your own screen from `userSubscriptions()` / `userSubscriptionsHistory()`. Requires Android `minSdk 23` and iOS deployment target **15.1**. See [`react-native/migration-v6.md`](react-native/migration-v6.md) and [`react-native/integration.md`](react-native/integration.md). Pin all packages to `6.4.0` exactly (`--save-exact`) for cross-package alignment.

> **Flutter is on the v6 API** (same generation as native iOS / Android) and is now **stable**. `purchasely_flutter 6.4.0` pulls native iOS **`6.4.0`** + Android **`io.purchasely:core 6.4.0`** and exposes the v6 Dart surface: `PurchaselyBuilder` fluent init, `PresentationBuilder` / `PresentationRequest` (replacing `fetchPresentation` / `presentPresentation[ForPlacement]`), per-action `interceptAction` + `InterceptResult` (replacing `setPaywallActionInterceptorCallback` + `onProcessAction`), and `presentation.close()` to dismiss one screen (`Purchasely.closeAllScreens()` closes every Purchasely screen; there is no `closePresentation()` in Flutter v6). `Purchasely.presentSubscriptions()` is **removed** (breaking) — build your own screen from `userSubscriptions()` / `userSubscriptionsHistory()`. Requires **Dart ≥ 3.0.0**. See [`flutter/migration-v6.md`](flutter/migration-v6.md) and [`flutter/integration.md`](flutter/integration.md). Pin `purchasely_flutter: 6.4.0` (or `^6.4.0`).

> **Cordova is on the v6 API** — and, unlike React Native / Flutter, as a **stable** release (npm `latest`, not `@next`). `@purchasely/cordova-plugin-purchasely 6.4.0` pulls native iOS `Purchasely 6.4.0` / Android `io.purchasely:core 6.4.0` and exposes the v6 JS surface: `Purchasely.builder(apiKey)` fluent init (the v5-shaped `Purchasely.start({...}, ok, err)` options object is also still accepted, now as a single object instead of positional args), `Purchasely.presentation` builder / request lifecycle (`preload()` / `display()`) (replacing `fetchPresentation*` / `presentPresentation*`), per-action `interceptAction(kind, handler)` returning `'success' \| 'failed' \| 'notHandled'` (replacing `setPaywallActionInterceptor` + `onProcessAction`), and `request.close()` (→ `closeAllScreens()`) to dismiss. `isDeeplinkHandled` / `readyToOpenDeeplink` are **removed** — use `handleDeeplink(uri)` and `.allowDeeplink(true)`. `Purchasely.presentSubscriptions()` is **removed** (breaking) — build your own screen from `userSubscriptions()` / `userSubscriptionsHistory()`. There is **no inline/embedded presentation view** on Cordova (still absent in `6.3.0`; `TransitionType.inlinePaywall` is a display transition, not an embedded view). See [`cordova/migration-v6.md`](cordova/migration-v6.md) and [`cordova/integration.md`](cordova/integration.md). Pin both `@purchasely/cordova-plugin-*` packages to `6.4.0` exactly.

## Universal rules

1. **All plugin packages on the same version.** Mixing `react-native-purchasely 6.4.0` with `@purchasely/react-native-purchasely-google 5.7.3`, or `@purchasely/cordova-plugin-purchasely 6.4.0` with `@purchasely/cordova-plugin-purchasely-google 5.7.3`, causes runtime crashes.
2. **Use exact versions, not floating ranges, until you've verified compatibility.** iOS native `6.4.0`, Android native `6.4.0`, Flutter `6.4.0`, React Native `6.4.0`, and Cordova `6.4.0` are all **stable GA** and can safely use a semver-compatible range (`from: "6.4.0"`, `^6.4.0`) so patch fixes flow automatically; pin exactly instead if you prefer to control upgrades manually (recommended for React Native and Cordova, to keep every package in lockstep).
3. **iOS deployment target: 13.4+** for native, Flutter, and Cordova — this floor is inherited from the 5.x SDK, not a v6-specific change. Older targets break the install. **React Native requires 15.1** (set by the `react-native-purchasely` podspec, aligned with RN 0.86) — higher than the universal floor.
4. **Android toolchain (native 6.0.1 to 6.4.0, and the AGP/Kotlin floor for React Native v6 / Cordova v6 host apps):** Gradle **≥ 9.3** (the SDK's own dev wrapper runs 9.9.4 in 6.4.0), AGP **9.0.1**, **Kotlin 2.3.21** (fixes issues present in the 2.2.x line used by early v6 release candidates), JDK 17 to build, `minSdk 23`, `compileSdk 36`, `targetSdk 35`, Google Play Billing **9.1.0** from 6.3.0 (**8.3.0** in 6.0.1 to 6.2.1). Gradle resolves your app to the Billing version of the SDK: do not force an older one, and do not call the APIs that Billing 9 removes (`SkuDetails`, `SkuDetailsParams`, `BillingClient.SkuType`, `QueryPurchaseHistoryParams`). The bridge module settings did not change from `6.0.0` to `6.4.0` (the host app still needs the native floor above): Flutter builds its Android module with Kotlin 2.3.21, `compileSdk 36`, `minSdk 23` and AGP 9.4.0 (from 6.1.0); React Native uses `minSdk 23` and AGP 8.7.3 in its module; Cordova needs `cordova-android` 12.0.0 or later.
5. **Run a fresh install after pinning** — `pod install --repo-update` (iOS), `./gradlew --refresh-dependencies` (Android), `flutter clean && flutter pub get` (Flutter), `rm -rf node_modules && npm i` (RN / Cordova).

## When to upgrade

Always recommend upgrading to the versions above when:

- The native Android project pins a v6 release candidate (`rc.1` / `rc.2` / `rc.3`) — jump straight to the stable `6.4.0` (no `6.0.0` tag was ever cut for Android).
- The native iOS project pins a pre-`6.0.0` release candidate — move to the stable `6.4.0` tag.
- The iOS project gets Purchasely from CocoaPods (native, Flutter without Swift Package Manager, `cordova-ios` 7 or earlier) — move to Swift Package Manager, because the pod stops at `6.3.0`.
- The project uses floating versions (`5.+`, `^5.0.0`) — pin to exact stable for reproducible builds.
- The user is debugging issues that match a known fixed-in-5.7.x bug — see the platform changelog.

## Updating this document

This document is the canonical version source. When a new SDK ships:

1. Update the version table at the top.
2. Update the pinned snippets.
3. Update `_Last updated_` date.
4. The `purchasely-integrate` skill reads from here; no further sync needed for that skill.

## See also

- [concepts/observer-mode-post-purchase.md](concepts/observer-mode-post-purchase.md) — per-platform dismissal APIs after Observer-mode purchases
- [concepts/running-modes.md](concepts/running-modes.md) — initialization examples (use the versions from this doc when pinning)
