# Flutter — Migrating to the Purchasely 6.0 API

> **GA / stable.** The Flutter v6 API shipped in `6.0.0`. The install target is
> now `purchasely_flutter: 6.4.0` (and the matching `purchasely_google` /
> `purchasely_android_player` packages, also `6.4.0`), which pulls native iOS
> `Purchasely 6.4.0` and Android `io.purchasely:core 6.4.0`. The v5 to v6 mapping
> below is unchanged since 6.0.0. See [After 6.0.0](#after-600) for 6.1.0, 6.1.1, 6.2.0,
> 6.3.0 and 6.4.0. The builder-based API documented below
> (`Purchasely.apiKey(...)`, `PLYPresentationBuilder`, `Purchasely.interceptAction`)
> is the current published surface — the v5 API (`Purchasely.start(...)`,
> `fetchPresentation` / `presentPresentation[ForPlacement]`,
> `setPaywallActionInterceptorCallback` + `onProcessAction`, `closePresentation()`)
> is gone.

> **In-repo migration guide.** This is the Flutter-specific old→new mapping for the
> Purchasely 6.0 plugin. The companion integration reference is
> [`integration.md`](./integration.md); cross-platform concepts live in
> [`../concepts/`](../concepts/).

This release **adapts the Purchasely Flutter plugin to the Purchasely 6.0 native
SDKs** (iOS `Purchasely 6.0.0`, Android `io.purchasely:core 6.0.1`).

Three areas are breaking changes: **starting the SDK**, **displaying / preloading /
closing a presentation**, and the **action interceptor**. Everything else on the
`Purchasely` class — purchases, restore, identity, catalog, subscriptions, user
attributes, events, dynamic offerings, consent and config — is source-compatible
except for removed v5 aliases. Deeplinks use the v6 names (`allowDeeplink`,
`handleDeeplink`).

A paywall is now called a **Presentation** (or *Screen*).

---

## TL;DR

- Start the SDK via `Purchasely.apiKey('…').runningMode(PLYRunningMode.full).start()`.
- Build a presentation with `PLYPresentationBuilder`
  (`.placement(id)`, `.screen(id)`, `.defaultSource()`), then `.build()` to get
  a **`PLYPresentationRequest`** with a lifecycle (`preload()`,
  `display([PLYTransition])`).
- `display([PLYTransition])` resolves at **dismiss** with a 5-field
  **`PLYPresentationOutcome`** (`presentation`, `purchaseResult`, `plan`,
  `closeReason`, `error`).
- A loaded `PLYPresentation` exposes `display()`, `close()` and `back()` for
  programmatic control.
- The interceptor is now `Purchasely.interceptAction(kind, handler)`, where
  `handler` returns a `PLYInterceptResult` (`success` / `failed` / `notHandled`).
- Inline rendering uses the `PLYPresentationView` widget.
- Other `Purchasely.*` methods are source-compatible; deeplinks use the v6 names — see
  [What's unchanged](#whats-unchanged).

---

## Breaking type renames (v5 → v6)

These v5 types have been renamed or restructured. Update all usages.

| Old (v5) | New (v6) |
|---|---|
| `PresentPresentationResult` | `PLYPresentationOutcome` |
| `PLYPaywallAction` | `PLYPresentationActionKind` |
| `PLYPaywallInfo` | `PLYInterceptorInfo` |
| `PLYPaywallActionParameters` | `PLYActionPayload` (+ typed `PLY*Payload` subclasses) |
| `PaywallActionInterceptorResult` | callback split into `(PLYInterceptorInfo, PLYActionPayload?, PLYActionInterceptorHandler)` — see [Action interceptor](#action-interceptor) |

**`PLYRunningMode` values changed.** The old (v5-era) `PLYRunningMode` had four
values: `transactionOnly`, `observer`, `paywallObserver`, `full`. The new enum
only has `observer` (index 0, default) and `full` (index 1). Any reference to
`PLYRunningMode.transactionOnly` or `PLYRunningMode.paywallObserver` must be
removed.

---

## Removed / changed API → new equivalent

These were the paywall-related entry points on the `Purchasely` class. They have
been removed in favour of the builder API.

| Old (`Purchasely.*`, removed) | New |
|-------------------------------|-----|
| `Purchasely.start(apiKey: …, androidStores: …, storeKit1: …, logLevel: …, runningMode: …, userId: …)` | `await Purchasely.apiKey('…').appUserId(userId).runningMode(PLYRunningMode.full).logLevel(PLYLogLevel.error).stores([PLYStore.google]).storekitVersion(PLYStorekitVersion.storeKit2).start()` |
| `Purchasely.fetchPresentation(placementId: id)` | `PLYPresentationBuilder.placement(id).build().preload()` |
| `Purchasely.presentPresentationForPlacement(id, isFullscreen: …)` | `PLYPresentationBuilder.placement(id).build().display(const PLYTransition.fullScreen())` |
| `Purchasely.presentPresentationWithIdentifier(presentationId, …)` | `PLYPresentationBuilder.screen(id).build().display(const PLYTransition.modal())` |
| `Purchasely.presentPresentation(presentation)` | preload then display: `final req = PLYPresentationBuilder.placement(id).build(); final p = await req.preload(); await p.display();` |
| `Purchasely.presentProductWithIdentifier(productId, …)` | `PLYPresentationBuilder.screen(id).contentId(contentId).build().display()` |
| `Purchasely.presentPlanWithIdentifier(planId, …)` | `PLYPresentationBuilder.screen(id).build().display()` |
| `Purchasely.getPresentationView(...)` | the `PLYPresentationView(request: …)` widget |
| `Purchasely.closePresentation()` / `hidePresentation()` / `close()` | `presentation.close()` (on the loaded `PLYPresentation`) |
| `Purchasely.showPresentation()` | `presentation.display()` (on the loaded `PLYPresentation`) |
| `Purchasely.clientPresentationDisplayed(...)` / `clientPresentationClosed(...)` | handled via the `PLYPresentationRequest` lifecycle (`preload` → inspect `PLYPresentationType.client` → render your own UI) |
| `Purchasely.setDefaultPresentationResultHandler(cb)` / `setDefaultPresentationResultCallback(cb)` | `Purchasely.setDefaultPresentationDismissHandler((outcome) => …)` — receives `PLYPresentationOutcome` |
| `Purchasely.setPaywallActionInterceptorCallback(cb)` + `Purchasely.onProcessAction(bool)` | `Purchasely.interceptAction(kind, handler)` — handler returns `PLYInterceptResult.success` / `.failed` / `.notHandled` (no more `onProcessAction`) |

> **Reminder.** Everything *not* in this table — purchases, restore, login,
> attributes, subscriptions, products, events, offerings, consent and config —
> keeps the exact same `Purchasely.*` signatures. Only the paywall surface moved.

---

## Initialization

### Before (v5)

```dart
import 'package:purchasely_flutter/purchasely_flutter.dart';

bool configured = await Purchasely.start(
  apiKey: '<YOUR_API_KEY>',
  androidStores: ['Google'],
  storeKit1: false,
  logLevel: PLYLogLevel.error,
  runningMode: PLYRunningMode.full,
  userId: 'user_id',
);

Purchasely.readyToOpenDeeplink(true); // removed in v6; use allowDeeplink
```

### After (6.0)

```dart
import 'package:purchasely_flutter/purchasely_flutter.dart';

final bool configured = await Purchasely.apiKey('<YOUR_API_KEY>')
    .appUserId('user_id')                          // optional, defaults to anonymous
    .runningMode(PLYRunningMode.full)              // PLYRunningMode.observer (default) | full
    .logLevel(PLYLogLevel.error)                   // debug | info | warn | error
    .allowDeeplink(true)                           // allow the SDK to open deeplinks
    .allowCampaigns(true)                          // optional campaign display gate
    .stores([PLYStore.google])                     // Android only: google | huawei | amazon
    .storekitVersion(PLYStorekitVersion.storeKit2) // iOS only: storeKit2 (default) | storeKit1
    .start();
```

> **Default running mode changed.** With the 6.0 native SDK the default
> `PLYRunningMode` is `PLYRunningMode.observer` — the host app keeps control of the
> purchase flow unless it opts into `PLYRunningMode.full`. Pass
> `.runningMode(PLYRunningMode.full)` to keep the previous behaviour where Purchasely
> owns the purchase flow.

> **`PLYRunningMode` values.** The v6 enum has exactly **two** values: `PLYRunningMode.observer` (index 0, default) and `PLYRunningMode.full` (index 1). Remove any reference to `transactionOnly` or `paywallObserver`.

> **`allowDeeplink` replaces `readyToOpenDeeplink`.** Allowing deeplinks is now part
> of the builder. `readyToOpenDeeplink` was **removed** in v6.

---

## Displaying a presentation

### Before (v5)

```dart
final result = await Purchasely.presentPresentationForPlacement(
  '<YOUR_PLACEMENT_ID>',
  contentId: 'my_content_id',
  isFullscreen: true,
);

switch (result.result) {
  case PLYPurchaseResult.purchased:
  case PLYPurchaseResult.restored:
    print('Purchased ${result.plan?.name}');
    break;
  case PLYPurchaseResult.cancelled:
    break;
}
```

### After (6.0)

`PLYPresentationBuilder.placement(id).build()` returns a `PLYPresentationRequest`.
Calling `display([PLYTransition])` shows the screen and resolves at **dismiss** with
a `PLYPresentationOutcome`.

```dart
final outcome = await PLYPresentationBuilder.placement('<YOUR_PLACEMENT_ID>')
    .contentId('my_content_id')
    .build()
    .display(const PLYTransition.fullScreen());

// outcome: presentation, purchaseResult, plan, closeReason, error
if (outcome.error != null) {
  print('Display error: ${outcome.error!.message}');
} else if (outcome.purchaseResult == PLYPurchaseResult.purchased ||
    outcome.purchaseResult == PLYPurchaseResult.restored) {
  print('Purchased ${outcome.plan?.name}');
} else {
  print('Dismissed: ${outcome.closeReason}'); // button | backSystem | programmatic
}
```

`purchaseResult` is the `PLYPurchaseResult` enum
(`purchased` / `cancelled` / `restored`) and is `null` when the user dismissed the
screen without a purchase action.

`plan` is a fully-typed **`PLYPlan?`** — the same model returned by
`planWithIdentifier`. Access fields directly (`outcome.plan?.vendorId`,
`outcome.plan?.name`, `outcome.plan?.amount`).

### Targeting a specific screen / product

```dart
// A specific presentation by screen id (was presentPresentationWithIdentifier)
await PLYPresentationBuilder.screen('SCREEN_ID').build().display(const PLYTransition.modal());

// A specific product / content inside a screen (was presentProductWithIdentifier)
await PLYPresentationBuilder.screen('SCREEN_ID').contentId('CONTENT_ID').build().display();
```

---

## Sized transitions (`drawer` / `popin`)

`Transition.heightPercentage` was **removed**. Use the named factory constructors
with `PLYTransitionDimension`, mirroring Android's `PLYTransitionDimension`:

```dart
// Before (v5 / removed):
// Transition(type: TransitionType.drawer, heightPercentage: 0.5);

// After — factory constructors:
const PLYTransition.drawer(height: PLYTransitionDimension.percentage(0.5));
const PLYTransition.drawer(height: PLYTransitionDimension.pixel(300));

const PLYTransition.popin(
  width: PLYTransitionDimension.pixel(320),
  height: PLYTransitionDimension.percentage(0.6),
  dismissible: false,
);
```

`PLYTransitionDimension` is either `.percentage(value)` (0.0–1.0) or `.pixel(value)`. Leave a dimension `null` to size to content ("hug").

Available factory constructors on `PLYTransition`:

| Constructor | Description |
|---|---|
| `PLYTransition.fullScreen()` | Full-screen (default) |
| `PLYTransition.modal({bool? dismissible})` | Modal sheet |
| `PLYTransition.push()` | Push / navigation |
| `PLYTransition.drawer({PLYTransitionDimension? height, bool? dismissible, PLYTransitionColors? backgroundColors})` | Bottom drawer with optional height |
| `PLYTransition.popin({PLYTransitionDimension? width, PLYTransitionDimension? height, bool? dismissible, PLYTransitionColors? backgroundColors})` | Floating pop-in with optional dimensions |

---

## Preloading (pre-fetch)

### Before (v5)

```dart
final presentation = await Purchasely.fetchPresentation(placementId: '<YOUR_PLACEMENT_ID>');
final result = await Purchasely.presentPresentation(presentation);
```

### After (6.0)

Build a `PLYPresentationRequest`, `preload()` it to fetch the screen from the
network, then `display()` the loaded `PLYPresentation` when you are ready.

**Pattern A — separate preload and display** (preload early, display later):

```dart
final request = PLYPresentationBuilder.placement('<YOUR_PLACEMENT_ID>').build();

final presentation = await request.preload(); // resolves when the screen is loaded

if (presentation.type == PLYPresentationType.deactivated) {
  return; // The variant has no screen. display() would open nothing (see integration.md, 6.3.0)
}
if (presentation.type == PLYPresentationType.client) {
  return; // Display your own paywall (BYOS) — plan summaries are in presentation.plans
}

// Later, when ready to show it; resolves at dismiss
final outcome = await presentation.display(const PLYTransition.fullScreen());
```

**Pattern B — chained preload and display** (preload + display in one expression):

```dart
final outcome = await PLYPresentationBuilder.placement('<YOUR_PLACEMENT_ID>')
    .build()
    .preload()
    .display(const PLYTransition.drawer(height: PLYTransitionDimension.percentage(0.5)));
```

> `preload()` on `PLYPresentationRequest` returns `Future<PLYPresentation>`. The
> `display([PLYTransition?])` method is available both on `PLYPresentation`
> directly (Pattern A) and via a `Future<PLYPresentation>` extension (Pattern B).

---

## Presentation lifecycle (display / close / back)

The imperative `showPresentation` / `hidePresentation` / `closePresentation`
methods are replaced by methods on the loaded `PLYPresentation` handle (the one you
get from `preload()`, or from `outcome.presentation`):

```dart
final presentation = await PLYPresentationBuilder.placement('ONBOARDING').build().preload();

presentation.display();  // show (returns a future that resolves at dismiss)
presentation.close();    // dismiss programmatically
presentation.back();     // navigate back inside a multi-step (Flow) presentation
```

---

## Action interceptor

`setPaywallActionInterceptorCallback` + `onProcessAction` are replaced by
`Purchasely.interceptAction(kind, handler)`. Register **one handler per action
kind**; the handler returns a `PLYInterceptResult` (`success` / `failed` /
`notHandled`) instead of calling `onProcessAction(true/false)`.

### Before (v5)

```dart
Purchasely.setPaywallActionInterceptorCallback((info, action, parameters, processAction) {
  if (action == PLYPaywallAction.purchase) {
    MyPurchaseSystem.purchase(parameters.plan.productId);
    Purchasely.onProcessAction(false);
  } else {
    Purchasely.onProcessAction(true);
  }
});
```

### After (6.0)

```dart
import 'package:purchasely_flutter/purchasely_flutter.dart';

await Purchasely.interceptAction(
  PLYPresentationActionKind.purchase,
  (info, payload) async {
    if (payload is PLYPurchasePayload) {
      final ok = await MyPurchaseSystem.purchase(payload.plan.productId);
      return ok ? PLYInterceptResult.success : PLYInterceptResult.failed;
    }
    return PLYInterceptResult.notHandled;
  },
);

await Purchasely.interceptAction(
  PLYPresentationActionKind.navigate,
  (info, payload) async {
    if (payload is PLYNavigatePayload) {
      // open payload.url with your router / url_launcher
      return PLYInterceptResult.success;
    }
    return PLYInterceptResult.notHandled;
  },
);

// Cleanup
await Purchasely.removeActionInterceptor(PLYPresentationActionKind.purchase);
await Purchasely.removeAllActionInterceptors();
```

Action kinds (`PLYPresentationActionKind`): `close`, `closeAll`, `login`,
`navigate`, `purchase`, `restore`, `openPresentation`, `openPlacement`,
`promoCode`, `webCheckout`. Each kind has a typed payload
(`PLYNavigatePayload`, `PLYPurchasePayload`, `PLYClosePayload`,
`PLYCloseAllPayload`, `PLYOpenPresentationPayload`, `PLYOpenPlacementPayload`,
`PLYWebCheckoutPayload`); payload-less kinds (`login`, `restore`, `promoCode`)
carry no extra fields.

---

## Deeplinks & default dismiss handler

```dart
// Allow deeplinks and campaigns at start:
await Purchasely.apiKey('<YOUR_API_KEY>')
    .allowDeeplink(true)
    .allowCampaigns(true)
    .start();

// These runtime gates are independent.
await Purchasely.allowDeeplink(true);
await Purchasely.allowCampaigns(false);

// Default dismiss handler (replaces setDefaultPresentationResultHandler).
// Receives results for presentations opened by the SDK: campaigns, deeplinks,
// promoted in-app purchases.
await Purchasely.setDefaultPresentationDismissHandler((outcome) {
  print('SDK presentation dismissed: ${outcome.presentation?.screenId} / '
      '${outcome.purchaseResult} / ${outcome.closeReason}');
});

// v6 deeplink handler:
final handled = await Purchasely.handleDeeplink('app://ply/presentations/');
```

> **`readyToOpenDeeplink` and `isDeeplinkHandled` were removed in v6.** Use `allowDeeplink` / `handleDeeplink` instead. Deeplink handling is actually **three distinct mechanisms** (authorisation via `allowDeeplink`, cold-start replay via the builder's `handleDeeplink(String?)`, and the runtime `Purchasely.handleDeeplink(String)`), plus the Android-only `automaticDeeplinkHandling(bool)` (default `true`, no-op on iOS) — see [`integration.md`](./integration.md#deeplinks) for the full breakdown, including the iOS/Android event-order gotcha.

---

## Inline (embedded) presentations

To render a presentation inline inside your widget tree, use the
`PLYPresentationView` widget with a `PLYPresentationRequest`. The widget preloads
the request and hands the result to the native inline view.

```dart
import 'package:purchasely_flutter/native_view_widget.dart';
import 'package:purchasely_flutter/purchasely_flutter.dart';

final request = PLYPresentationBuilder.placement('onboarding')
    .onDismissed((outcome) => print('inline dismissed: ${outcome.purchaseResult}'))
    .build();

// In your build():
PLYPresentationView(request: request);
```

---

## What's unchanged

Only the **paywall surface** (start, display / preload / close / back, and the
action interceptor) changed. Every other `Purchasely.*` method keeps the same
name, signature and behaviour:

- **Purchases**: `purchaseWithPlanVendorId`, `signPromotionalOffer`.
- **Restore**: `restoreAllProducts`, `silentRestoreAllProducts`,
  `userDidConsumeSubscriptionContent`. On Android with 6.3.0, both restore
  methods throw a `PlatformException` (code `-1`) when Google Play billing is
  unavailable. Earlier versions returned `false`. Wrap the call in `try/catch`.
- **Identity**: `userLogin`, `userLogout` (new optional `{bool clearUserAttributes = true}` parameter — pass `false` to keep custom attributes across logout), `isAnonymous`, `anonymousUserId`.
- **Catalog**: `allProducts`, `productWithIdentifier`, `planWithIdentifier`,
  `isEligibleForIntroOffer`.
- **Subscriptions data**: `userSubscriptions`, `userSubscriptionsHistory`
  (`displaySubscriptionCancellationInstruction` is **not** in this unchanged
  list — see the removal callout below).
- **User attributes**: `setUserAttributeWithString` / `WithInt` / `WithDouble` /
  `WithBoolean` / `WithDate` / `WithStringArray` / `WithIntArray` /
  `WithDoubleArray` / `WithBooleanArray`, `incrementUserAttribute`,
  `decrementUserAttribute`, `userAttribute`, `userAttributes`,
  `clearUserAttribute`, `clearUserAttributes`, `clearBuiltInAttributes`,
  `setAttribute`, `setUserAttributeListener` / `clearUserAttributeListener`.
- **Events**: `listenToEvents` / `stopListeningToEvents`. `listenToPurchases` /
  `stopListeningToPurchases` still work, but they are deprecated since 6.3.0.
  Use `addUserSubscriptionStatusListener` (see [After 6.0.0](#after-600)).
- **Dynamic offerings**: `setDynamicOffering`, `getDynamicOfferings`,
  `removeDynamicOffering`, `clearDynamicOfferings`.
- **Consent**: `revokeDataProcessingConsent`.
- **Config / misc**: `setLanguage`, `setThemeMode`, `setLogLevel`, `setDebugMode`,
  `allowDeeplink`, `allowCampaigns`, `handleDeeplink`.

> **`synchronize()` now reports completion (BREAKING signature).** The 6.0
> native SDKs expose success/error callbacks on `synchronize()`.
> `Purchasely.synchronize()` now returns **`Future<bool>`** (was `Future<void>`):
> it **resolves with `true` when synchronization actually completes** and
> **throws a `PlatformException` on failure**, instead of the previous
> fire-and-forget behaviour. A resolved **`false` means the receipt is still
> pending store-side validation — it is not a failure**, so don't treat it as
> one. `await` it (and optionally `try/catch`) before chaining a follow-up
> presentation that targets subscribers.
>
> **Do not call `synchronize()` from inside the `purchase` action
> interceptor.** Returning a success result from it in Observer mode already
> auto-synchronizes with Purchasely. **A `restore` interceptor auto-synchronizes
> on Android only:** on iOS, call `synchronize()` in the handler before you
> return success — see
> [Restore on iOS](../concepts/observer-mode-post-purchase.md#restore-on-ios-synchronize-yourself).
> Purchases handled entirely outside the interceptor (a custom sale screen, or
> BYOS) also need a manual `synchronize()`.

> **Removed `presentSubscriptions()` (BREAKING).** The native subscriptions
> screen was removed from the 6.0 SDKs on both platforms.
> `Purchasely.presentSubscriptions()` has therefore been **removed entirely**
> from the Flutter API — it is no longer a no-op, the method no longer exists.
> Build your own subscriptions screen with `userSubscriptions()` /
> `userSubscriptionsHistory()`.
>
> `Purchasely.displaySubscriptionCancellationInstruction()` is also **removed** from Flutter v6.

> **Removed deeplink helpers.** `readyToOpenDeeplink` and `isDeeplinkHandled`
> were **removed** in v6. Use `allowDeeplink` / `handleDeeplink` instead.

> **Native dependency.** The current Flutter release targets the Purchasely native
> SDKs iOS `Purchasely 6.4.0` and Android `io.purchasely:core 6.4.0`, published as
> stable GA releases (Swift Package Manager for iOS, Maven Central for Android) — see
> [`../sdk-versions.md`](../sdk-versions.md) for the canonical pins. The published
> **Flutter** package is `purchasely_flutter: 6.4.0`, which pulls those native
> versions transitively. The 6.0.0 package pulled iOS `6.0.0` and Android `6.0.1`.

## After 6.0.0

The code samples are in [`integration.md`](./integration.md). The five releases remove no public API. 6.4.0 needs Swift Package Manager on iOS, and changes `userLogin` and the campaign attributes.

| Version | Native iOS / Android | What it adds |
|---------|----------------------|--------------|
| 6.1.0 | `6.1.0` / `6.1.0` | `webRedemptionListener`, `anonymousUserId`, `proxy`, `PLYSubscriptionSource.webCheckoutStripe`, events `REDEMPTION_CONSUMED` and `REDEMPTION_FAILED` |
| 6.1.1 | `6.1.2` / `6.1.1` | No Dart API change. iOS fix: a closed drawer, popin or modal now removes the SDK window and sends `PRESENTATION_CLOSED` |
| 6.2.0 | `6.2.0` / `6.2.0` | `emit`, `signPromotionalOfferWithToken`, `PLYDataProcessingPurpose.refundHandling`, `signPromotionalOffer` deprecated |
| 6.3.0 | `6.3.0` / `6.3.0` | `addUserSubscriptionStatusListener`, experiment events, `presentation.exposed()`, `PLYDataProcessingPurpose.supportInvestigation`, `listenToPurchases` deprecated |
| 6.4.0 | `6.4.0` / `6.4.0` | `setFormListener` / `clearFormListener`, Custom Screens (`setCustomScreenProvider`), `PLYAttribute.pianoVisitorId`, `androidGestureRecognizers` on `PLYPresentationView`, `ply_campaigns` |

Behavior changes to check:

- **iOS install (6.4.0).** The `Purchasely` pod stops at `6.3.0`. Use Swift Package Manager: default from Flutter 3.44, else `flutter config --enable-swift-package-manager`.
- **`userLogin` (6.4.0).** A login over another logged-in user logs the first one out and clears their attributes. Set the attributes of the new user after `userLogin`.
- **Campaign attributes (6.4.0).** `ply_campaigns` replaces `ply_experiments` and the four campaign display attributes. The SDK no longer returns them.
- **`PLYSubscriptionSource` changed (6.1.0).** `webCheckoutStripe` is a new case at index 4, and `none` moves from index 4 to index 5. An exhaustive `switch` without a `default` stops compiling until you add an arm. A value persisted as `.index` now decodes one case off for `none`. Persist `.name`.
- **`PLYSubscription` fields (6.1.0).** `purchaseToken` is Android only. iOS omits the key. `nextRenewalDate` and `cancelledDate` are null when the native value is empty.
- **Redemption data (6.1.0).** `errorMessage` can hold a masked email address on both platforms. Do not send it to analytics. `PLYEventProperties.redemption.token` is the raw token. Exclude it when you forward events.
- **iOS-only methods on Android (6.2.0).** `signPromotionalOffer` and `signPromotionalOfferWithToken` resolve with an empty map and never reject. Android ignores `refundHandling`.
- **`signPromotionalOffer` is deprecated (6.2.0).** It signs over the anonymous user id. In Observer mode on iOS, use `signPromotionalOfferWithToken` and put the returned `purchaseContextToken` in the purchase.
- **Consent (6.2.0).** `allNonEssentials` does not include `refundHandling`. `revokeDataProcessingConsent` replaces the whole list. On iOS, `allNonEssentials` combined with other purposes no longer drops the other purposes.
- **Purchases and audiences (6.2.0).** A purchase is linked to the paywall, placement, campaign and A/B test that started it. Audience targeting sees web subscriptions.
- **Listener (6.3.0).** `listenToPurchases` / `stopListeningToPurchases` are deprecated. Use `addUserSubscriptionStatusListener`.
- **Restore on Android (6.3.0).** `restoreAllProducts` and `silentRestoreAllProducts` throw a `PlatformException` (code `-1`) when Google Play billing is unavailable.
- **Deactivated presentations (6.3.0).** `display()` on a `deactivated` presentation opens no screen and resolves once with an empty outcome.
- **Toolchain.** The floors did not change: Dart ≥ 3.0.0, iOS 13.4, `minSdk 23`, `compileSdk 36`.
