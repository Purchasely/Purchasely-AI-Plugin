# iOS API Reference

> Documents the **v6** (stable GA, latest native iOS SDK **6.4.0**) public surface (Swift + Objective-C). Migrating from v5? See [`migration-v6.md`](migration-v6.md) and the legacy [`v5-api-reference.md`](v5-api-reference.md). Universal concepts (running modes, log levels, presentation types) also live in [`../concepts/`](../concepts/README.md).

## Initialization — fluent builder

The v5 one-shot `Purchasely.start(withAPIKey:appUserId:runningMode:storekitSettings:logLevel:initialized:)` is **removed**. Start with `Purchasely.apiKey(_:)`, chain modifiers, finish with `start()`.

> ⚠️ **The default running mode changed from `.full` (v5) to `.observer` (v6).** This is silent — your code compiles, but the SDK no longer validates purchases. **If the app relies on Purchasely to process / validate purchases, set `.runningMode(.full)` explicitly.** In Observer mode, presentations also no longer auto-close after purchase/restore.

### Swift — async (recommended)

```swift
do {
    try await Purchasely
        .apiKey("YOUR_API_KEY")
        .appUserId("user_123")          // optional, nil for anonymous
        .runningMode(.full)             // ← REQUIRED for purchase handling & validation; default is .observer
        .storekitSettings(.storeKit2)   // .storeKit1 or .storeKit2
        .logLevel(.debug)
        .start()
} catch {
    // PLYError.configuration if the apiKey is empty, or any other error
}
```

### Swift — completion handler (Objective-C-compatible)

```swift
Purchasely
    .apiKey("YOUR_API_KEY")
    .runningMode(.full)
    .start { error in
        // error is nil on success; callback dispatches on the main actor
    }
```

### Objective-C

```objc
[[[[Purchasely apiKey:@"YOUR_API_KEY"]
    appUserId:@"user_123"]
    runningMode:PLYRunningModeFull]
    startWithInitialized:^(NSError * _Nullable error) {
        // error is nil on success
    }];
```

### Chain modifiers and defaults

| Modifier | Default |
|----------|---------|
| `appUserId(_:)` | `nil` (anonymous) |
| `runningMode(_:)` | `.observer` ⚠️ (was `.full` in v5) |
| `storekitSettings(_:)` | `.storeKit2` |
| `logLevel(_:)` | `.error` |
| `environment(_:)` | `.prod` |
| `themeMode(_:)` | `.system` |
| `allowDeeplink(_:)` | `true` — deeplinks display immediately; pass `false` to defer until `Purchasely.allowDeeplink(true)` |
| `allowCampaigns(_:)` | `true` — campaigns display immediately; pass `false` to defer until `Purchasely.allowCampaigns(true)` |
| `handleDeeplink(_:)` | unset — pass a cold-start deeplink to display once the SDK has started |
| `appAnonymousUserId(_:)` / `appAnonymousUserId(_:override:)` | unset — since `6.1.0`. Takes a `UUID?`. The SDK keeps an id already on the device unless `override: true` |
| `proxy()` / `proxy(api:)` | off — since `6.1.0`. `proxy()` routes API traffic through `https://svc.purchasely.io`; `proxy(api: URL?)` takes your own `https` URL |
| `showsPromotedInAppPurchasePaywall(_:)` | unset. Takes a `Bool`. Replaces the deprecated `setShowPromotedInAppPurchasePaywall(_:)` |
| `appTechnology(_:)` | unset. Takes a `PLYAppTechnology` (`.native`, `.reactNative`, `.flutter`, `.cordova`, `.unity`, `.macCatalyst`). For bridges: a native app does not set it |
| `webRedemptionDelegate(_:appHandlesRedemptionAlert:)` | unset — since `6.1.0`. `PLYWebRedemptionDelegate.webRedemptionCompleted(result:)` receives the web redemption result on the main thread. `appHandlesRedemptionAlert` defaults to `false` (the SDK shows its own popin) |

> 📘 The pre-`start` class funcs `setEnvironment(_:)`, `setShowPromotedInAppPurchasePaywall(_:)`, `setAppTechnology(_:)`, `setSdkBridgeVersion(_:)`, `setThemeMode(_:)` are **deprecated** (removal in v7). Use the chain modifiers instead.

### `PLYRunningMode`

| Mode | Swift | Objective-C | Description |
|------|-------|-------------|-------------|
| **Full** | `.full` | `PLYRunningModeFull` | Purchasely handles and validates the entire purchase flow |
| **Observer** | `.observer` | `PLYRunningModeObserver` | Your app handles purchases; Purchasely observes for analytics and paywall display |

## Action Interceptor — per-action API

The global `Purchasely.setPaywallActionsInterceptor { … }` is **removed**. Register one interceptor per action; each closure receives a `PLYInterceptorInfo` plus the action parameters and returns an explicit `PLYInterceptResult`.

### `Purchasely.interceptAction(_:completion:)`

```swift
// Swift — async form (recommended)
Purchasely.interceptAction(.login) { info, params in
    let loggedIn = await showLoginScreen()
    return loggedIn ? .notHandled : .success
}

// Swift — completion-handler form (also usable from Objective-C)
Purchasely.interceptAction(.purchase) { info, params, completion in
    customPurchase(params?.plan) { success in
        completion(success ? .success : .failed)
    }
}
```

```objc
// Objective-C
[Purchasely interceptAction:PLYPresentationActionPurchase
                    handler:^(PLYInterceptorInfo *info,
                              PLYPresentationActionParameters *params,
                              void (^completion)(enum PLYInterceptResult)) {
    completion(PLYInterceptResultSuccess);
}];
```

Remove interceptors with `Purchasely.removeActionInterceptor(.login)` / `Purchasely.removeAllActionInterceptors()`.

> The `paywallActionsInterceptor:` start parameter and the `PLYPaywallActionsInterceptor` typealias no longer exist.

### `PLYInterceptResult`

| Swift | Objective-C | Meaning | SDK behavior |
|-------|-------------|---------|--------------|
| `.success` | `PLYInterceptResultSuccess` | App handled the action successfully | Chain advances to next action |
| `.failed` | `PLYInterceptResultFailed` | App tried but failed | Remaining actions from this interaction are skipped |
| `.notHandled` | `PLYInterceptResultNotHandled` | App doesn't want to handle this | SDK executes the action itself |

Legacy mapping: `processAction(false)` → `.success`, `processAction(true)` → `.notHandled`.

> 📘 `.notHandled` for `.purchase` / `.restore` in Observer mode logs a warning and skips — the SDK cannot execute purchases in Observer mode.

### `PLYInterceptorInfo` (replaces `PLYPresentationInfo`)

The interceptor's first argument is a `PLYInterceptorInfo`:

| `PLYInterceptorInfo` field | Notes |
|----------------------------|-------|
| `info.presentation?.screenId` | (was `info.presentationId`) |
| `info.presentation?.placementId` | (was `info.placementId`) |
| `info.presentation?.audienceId` | (was `info.audienceId`) |
| `info.presentation?.abTestId` / `…abTestVariantId` | A/B test identifiers |
| `info.presentation?.campaignId` | Campaign identifier |
| `info.contentId` | Unchanged |
| `info.controller` | Unchanged |

Objective-C type: `PLYInterceptorInfo *`.

## Paywall Presentation — `PLYPresentationBuilder`

The `Purchasely.fetchPresentation(...)` family and the `UIViewController`-returning methods are **removed**. Build a request with `PLYPresentationBuilder`, then `preload` and/or `display`.

### Factories

| Factory | Use |
|---------|-----|
| `PLYPresentationBuilder.forPlacementId(_:)` | Display by placement (the usual case). Also the Objective-C entry point `forPlacementId:` |
| `PLYPresentationBuilder.from(placementId:)` | Same, labelled form |
| `PLYPresentationBuilder.forScreenId(_:)` | Display a specific Screen directly. Objective-C entry point `forScreenId:` |

### Preload then display

```swift
do {
    let presentation = try await PLYPresentationBuilder
        .forPlacementId("ONBOARDING")
        .contentId("content_123")       // optional content ID for targeting
        .build()
        .preload()
    presentation.display(from: self)
} catch {
    // handle error
}
```

### Builder hooks (map of the legacy callbacks)

| Legacy v5 callback | Fires when | Builder hook |
|--------------------|------------|--------------|
| `fetchCompletion:` | The presentation was fetched | `.preload { presentation, error in … }` |
| `loadedCompletion:` | The paywall is on screen | `.onPresented { presentation, error in … }` |
| — | The user requests a close (e.g. taps the X) | `.onCloseRequested { … }` (renamed from `onClose`; no compatibility alias) |
| `completion:` | The paywall was dismissed | `.onDismissed { outcome in … }` |

`.onCloseRequested` fires on the close *request*; the final dismissal with the outcome still arrives via `.onDismissed`. This mirrors the Android builder's `onCloseRequested { }` hook.

For an inline paywall (a view the app owns), since 6.3.0: when the paywall asks to close, the SDK calls `onCloseRequested`. The app removes the view. `onDismissed` follows the real removal. The removal must be idempotent, because the app can call it twice. If the app sets no `onCloseRequested`, the SDK calls `onDismissed` at once as in 6.2, but it no longer navigates the app screen.

```swift
PLYPresentationBuilder.from(placementId: "ONBOARDING")
    .backgroundColor(.systemBackground)            // optional color override
    .onPresented { presentation, error in /* paywall is on screen */ }
    .onCloseRequested { /* user tapped the close/back control */ }
    .onDismissed { outcome in /* user closed; outcome carries the purchase result */ }
    .build()
    .display(completion: nil)
```

From Objective-C, use the factories `forPlacementId:` / `forScreenId:`:

```objc
PLYPresentationBuilder *builder = [PLYPresentationBuilder forPlacementId:@"ONBOARDING"];
[[builder contentId:@"content_123"]
    onDismissed:^(PLYPresentationOutcome *outcome) { /* … */ }];
[[builder build] preloadWithCompletion:^(id<PLYPresentation> presentation, NSError *error) {
    [presentation displayFrom:self];
}];
```

> 📘 `displayCloseButton(_:)` / `displayBackButton(_:)` are **suppression-only** on iOS: passing `false` hides a button the backend would show; passing `true` does **not** force a backend-hidden button to appear. Set them at build time, before `build()`.

### `PLYPresentationRequest` (builder return type)

`PLYPresentationBuilder.build()` returns a `PLYPresentationRequest` exposing:

- `preload()` (async) / `preload { presentation, error in }` — fetch the presentation
- `display(transition:completion:)` — fire-and-forget with an explicit transition
- `display(completion:)` — fire-and-forget with the backend-defined transition

### `Purchasely.display(for:transition:)` — one-line convenience

The four v5 `display(...)` overloads are replaced by two conveniences. The parameter is renamed from `displayMode:` to **`transition:`**:

```swift
// Fire-and-forget (Swift + Objective-C)
Purchasely.display(for: placementId, transition: nil)     // backend-defined display mode
Purchasely.display(for: placementId, transition: .modal)  // override

// Async/await (Swift only)
let presentation = try await Purchasely.display(for: placementId, transition: .modal)
```

```objc
// Objective-C — go through the builder (confirmed selectors)
[[[PLYPresentationBuilder forPlacementId:@"PLACEMENT_ID"] build] displayWithCompletion:nil];
```

For a direct Screen, a completion, or richer configuration, use `PLYPresentationBuilder.forScreenId(...)` / `forPlacementId:` directly. The builder exposes the confirmed Objective-C selectors `preloadWithCompletion:`, `displayWithCompletion:`, `displayWithTransition:completion:`, and the loaded presentation `displayFrom:` / `displayFrom:transitionType:`.

### `PLYPresentation.display(from:)` and `isFlow`

A preloaded presentation displays itself. Flows do not need a source view controller:

```swift
if presentation.isFlow {
    presentation.display()            // flows manage their own presentation
} else {
    presentation.display(from: self)  // regular presentations need a source VC
}
```

### Display transition & sizing — `PLYTransition` / `PLYDimension`

`PLYTransition` exposes sizing for drawer / popin; `PLYDimension` is public (`.value(Int)` in points or `.percentage(Double)`):

```swift
let drawer  = PLYTransition.drawer(height: .value(400))                  // 400 pt tall
let popin   = PLYTransition.popin(width: .percentage(0.9), height: .value(500))
let blocked = PLYTransition.modal(dismissible: false)                    // block ambient dismiss
```

When `dismissible` is `false`, ambient dismiss (background tap, swipe-down, iPad form-sheet tap-outside) is blocked; the close button and programmatic dismiss still work.

### `PLYPresentationOutcome` — the dismissal result

`onDismissed` (and the async display result) delivers a `PLYPresentationOutcome`, replacing the v5 `(PLYProductViewControllerResult, PLYPlan?)` tuple:

| Field | Type | Meaning |
|-------|------|---------|
| `purchaseResult` | `PLYPurchaseResult` | `.purchased` / `.cancelled` / `.restored` / `.none` |
| `plan` | `PLYPlan?` | The purchased plan, when applicable |
| `presentation` | `PLYPresentation?` | The presentation that produced this outcome |
| `closeReason` | `PLYCloseReason` | **New** — why the paywall closed |
| `error` | `Error?` | Reserved (always `nil` in 6.0) |

```swift
.onDismissed { outcome in
    switch outcome.closeReason {
    case .button:             /* user tapped close/back */ break
    case .interactiveDismiss: /* swiped down or popped */  break
    case .programmatic:       /* app called close */       break
    case .none:               /* purchased/restored, or not applicable */ break
    @unknown default: break
    }
    if outcome.purchaseResult == .purchased { /* unlock content */ }
}
```

Objective-C reads the same fields on `PLYPresentationOutcome *`: `outcome.purchaseResult`, `outcome.plan`, `outcome.presentation`, `outcome.closeReason`, `outcome.error`.

### `PLYPresentation` is now a protocol

`PLYPresentation` changed from a class to a public `@objc protocol`. **Reading members and calling methods works unchanged** — every property (`screenId`, `placementId`, `plans`, `metadata`, `isFlow`, …) and method (`display(from:)`, `close()`, `back()`, …) is a protocol requirement that resolves identically.

> `.id` was renamed **`.screenId`** (no compatibility alias) and is now **non-optional** (`String`, not `String?`).

- **Objective-C** signatures `(PLYPresentation *)` → `(id<PLYPresentation>)`. Method bodies typically need no other edits.
- **Swift** may write `any PLYPresentation` (both `PLYPresentation` and `any PLYPresentation` compile).
- The delegate protocols `PLYUIHandler`, `PLYCustomScreenViewControllerDelegate`, `PLYCustomScreenViewDelegate` now declare `any PLYPresentation`.

### SwiftUI — `swiftUIView`

The PascalCase `controller.PresentationView` bridge is **removed**. Read `swiftUIView` off the preloaded presentation:

```swift
PLYPresentationBuilder
    .forScreenId(paywallIdentifier)
    .contentId(contentId)
    .build()
    .preload { presentation, error in
        self.paywallView = presentation?.swiftUIView   // SwiftUI View
    }
```

`swiftUIView` is named (not `view`) to disambiguate from `UIKit.UIView`. It returns `nil` for `.deactivated` presentations. UIKit consumers continue to use `presentation.controller`.

## Deeplinks

### `Purchasely.handleDeeplink(_:)`

Pass an incoming deeplink to the SDK. iOS does **not** auto-intercept deeplinks — call this from your `AppDelegate` / `SceneDelegate`. Replaces `isDeeplinkHandled(deeplink:)`, which was **removed** in v6.

```swift
func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any]) -> Bool {
    return Purchasely.handleDeeplink(url)   // returns Bool
}
```

You can also hand a cold-start deeplink to the SDK at initialization:

```swift
Purchasely.apiKey("YOUR_API_KEY").handleDeeplink(url).start { error in }
```

Deeplinks the SDK handles include `ply/presentations/{ID}`, `ply/placements/{ID}`, `ply/flows`, `ply/redeem` and, since 6.3.0, `ply/restore`. `<your_scheme>://ply/restore` restores purchases like the paywall Restore button. It works in Full mode only and the SDK ignores it in Observer mode. Deeplinks must be allowed.

### `Purchasely.allowDeeplink(_:)` / `Purchasely.allowCampaigns(_:)`

In v6, deeplinks display **immediately** by default. Defer them (e.g. during onboarding) and re-enable when ready. Replaces `readyToOpenDeeplink(_:)`, which was **removed** in v6.

```swift
Purchasely.allowDeeplink(false)   // defer display
Purchasely.allowDeeplink(true)    // any queued deeplink displays immediately
Purchasely.allowCampaigns(false)  // independent flag for campaigns
```

`allowCampaigns(_:)` defaults to **`true`** in v6 (v5 defaulted to `false`). Opening a queued campaign deeplink is also gated on the SDK's configuration being ready — even with `allowCampaigns(true)`, a campaign will not open until `start()` has finished configuring the SDK.

## Presentation Dismiss Handler

### `Purchasely.setDefaultPresentationDismissHandler(handler:)`

A default handler for paywalls you do **not** instantiate yourself — chiefly deeplink- and campaign-opened screens, where no `onDismissed` closure was supplied. The closure receives a single `PLYPresentationOutcome` (`purchaseResult` / `closeReason` / `plan` / `presentation` / `error`).

> Renamed from v5's `setDefaultPresentationResultHandler` (which delivered a `(result, plan)` tuple). See the migration guide for the v5 → v6 mapping.

```swift
Purchasely.setDefaultPresentationDismissHandler { outcome in
    switch outcome.purchaseResult {        // .purchased / .restored / .cancelled / .none
    case .purchased: print("Purchased: \(outcome.plan?.vendorId ?? "")")
    case .restored:  print("Restored: \(outcome.plan?.vendorId ?? "")")
    case .cancelled: print("Cancelled")
    case .none:      break
    @unknown default: break
    }
    switch outcome.closeReason {           // .button / .interactiveDismiss / .programmatic / .none
    case .button, .interactiveDismiss, .programmatic, .none: break
    @unknown default: break
    }
    // outcome.presentation: PLYPresentation?  |  outcome.error: Error? (reserved, nil in 6.0)
}
```

> It is **mutually exclusive** with per-presentation callbacks — it fires only for presentations that have neither an inline `onDismissed` (set via `PLYPresentationBuilder`) nor a per-call completion block.

## User Management

### `Purchasely.userLogin(with:shouldRefresh:)`

Identify the user after authentication. The `shouldRefresh` callback lets you decide whether to refresh the paywall after login. Unchanged from v5.

```swift
Purchasely.userLogin(with: "user_123") { shouldRefresh in
    return true // return true to refresh the current paywall
}
```

### `Purchasely.userLogout()`

Clear the current user identity. Call on sign-out. Unchanged from v5.

```swift
Purchasely.userLogout()
```

## User Attributes

### `Purchasely.setUserAttribute(with*Value:forKey:)`

Set user attributes for audience targeting and personalization. Use the typed variant matching the value type. Unchanged from v5.

```swift
Purchasely.setUserAttribute(withStringValue: "John", forKey: "first_name")
Purchasely.setUserAttribute(withIntValue: 30, forKey: "age")
Purchasely.setUserAttribute(withDoubleValue: 175.5, forKey: "height")
Purchasely.setUserAttribute(withBoolValue: true, forKey: "is_premium")
Purchasely.setUserAttribute(withDateValue: Date(), forKey: "signup_date")
```

Read an attribute back with `Purchasely.getUserAttribute(for:)`. It returns `nil` when the key is not set.

```swift
@objc public static func getUserAttribute(for key: String) -> Any?

let age = Purchasely.getUserAttribute(for: "age")
```

To set multiple attributes at once:

```swift
Purchasely.setUserAttributes([
    "age": 30,
    "loyalty_tier": "gold",
    "is_premium": true,
    "signup_date": Date()
])
```

### Built-in attribute keys — `PLYAttribute`

`PLYAttribute.oneSignalPlayerId` is **removed** (no alias) — use `.oneSignalExternalId` or `.oneSignalUserId` instead, matching OneSignal's current SDK identifiers.

> **Gotcha — backend key rename.** The corresponding backend attribute key also changed, from `onesignal_player_id` to `onesignal_external_id`. Any audience targeting rule still pinned to the old `onesignal_player_id` key **stops receiving data silently** (no error) once the app updates to the new attribute — audit and update audience rules alongside the SDK bump.

## Subscriptions

### `Purchasely.userSubscriptions(success:failure:)`

Fetch the user's active subscriptions. Unchanged from v5.

```swift
Purchasely.userSubscriptions(
    success: { subscriptions in
        for subscription in subscriptions ?? [] {
            print("Plan: \(subscription.plan.vendorId)")
        }
    },
    failure: { error in
        print("Error: \(error?.localizedDescription ?? "")")
    }
)
```

> **Built-in subscriptions UI removed.** `Purchasely.showController(_:type:from:)`, `PLYUIControllerType`, and the legacy "My Subscriptions" screen are **removed** in v6, along with the `PLYEvent` cases `.subscriptionsListViewed` and `.cancellationReasonPublished`. There is no drop-in replacement — build your own subscription management screen from `userSubscriptions()` / `userSubscriptionsHistory()`. (There is no iOS API named `presentSubscriptions()` — that name never existed on iOS; `showController` was the v5 entry point for the built-in screen.)

## Programmatic Purchases

Use this for app-side purchase buttons in Full mode. Fetch a `PLYPlan` first; there is no `purchase(planId:)` API. Unchanged from v5.

```swift
Purchasely.plan(with: "premium_yearly") { plan in
    Purchasely.purchase(
        plan: plan,
        contentId: nil,
        success: { /* refresh premium state */ },
        failure: { error in /* surface purchase error */ }
    )
} failure: { error in
    // Surface plan lookup error
}
```

## Restore Purchases

### `Purchasely.restoreAllProducts(success:failure:)`

Restore the user's previous purchases. Trigger from a user action (e.g. a "Restore Purchases" button). May prompt the user to sign in. Unchanged from v5.

```swift
Purchasely.restoreAllProducts(
    success: { print("Restore completed") },
    failure: { error in print("Restore failed: \(error?.localizedDescription ?? "")") }
)
```

## Close Screens

### `Purchasely.closeAllScreens()`

Force-dismiss any paywall currently on screen (including Flow paywalls with multiple steps). **Replaces the removed `closeDisplayedPresentation()`** — use this for every display path (e.g. after an Observer-mode purchase or when chaining a follow-up placement).

**Threading constraint:** the method is `@MainActor`-isolated. From a non-isolated synchronous context (inside a `DispatchQueue.main.async`, a `synchronize(success:)` callback, etc.), wrap it:

```swift
Task { @MainActor in
    Purchasely.closeAllScreens()
}
```

> In the action interceptor, return the result (`.success` / `.failed`) BEFORE calling `closeAllScreens()` — the SDK needs to know the action was handled before the paywall tears down.

## Synchronize

### `Purchasely.synchronize(success:failure:)`

Force a synchronization of the user's purchases with Purchasely servers. Unlike `restoreAllProducts`, it does not prompt the user. Unchanged from v5.

In Observer mode, the SDK calls it itself after a `.purchase` interceptor returns `.success`. It does **not** after a `.restore` interceptor: call it there before you return `.success` (see [Restore on iOS](../concepts/observer-mode-post-purchase.md#restore-on-ios-synchronize-yourself)). Also call it for purchases made outside the interceptor.

```swift
Purchasely.synchronize(
    success: { print("Synchronization successful") },
    failure: { error in print("Synchronization failed: \(error?.localizedDescription ?? "")") }
)
```

**Swift Concurrency wrapper:** when you need to await sync before doing more work (e.g. chaining a follow-up placement that targets users by their now-active subscription), bridge it:

```swift
private func synchronizeReceipt() async throws {
    try await withCheckedThrowingContinuation { (cont: CheckedContinuation<Void, Error>) in
        Purchasely.synchronize(
            success: { cont.resume() },
            failure: { error in
                cont.resume(throwing: error ?? NSError(domain: "Purchasely", code: -1))
            }
        )
    }
}
```

By default the SDK runs `synchronize(success:failure:)` in the background — you do **not** need to await it before dismissing the paywall.

## Events

### `Purchasely.setEventDelegate(_:)`

Set a delegate to receive SDK events (paywall views, purchases, etc.). The `properties` argument is **optional** (`[String: Any]?`). Unchanged from v5.

```swift
class MyEventDelegate: PLYEventDelegate {
    func eventTriggered(_ event: PLYEvent, properties: [String: Any]?) {
        print("Event: \(event.name) | Properties: \(properties ?? [:])")
    }
}

Purchasely.setEventDelegate(MyEventDelegate())
```

Two related calls:

```swift
// A closure instead of a delegate
@objc public class func setEventCallback(_ callback: @escaping (PLYEvent, [String: Any]?) -> ())

// Remove the event delegate
@objc public class func removeEventDelegate()
```

To receive the SDK log messages, add a logger that conforms to `PLYLogging`:

```swift
@objc public class func addLogger(_ logger: PLYLogging)

// PLYLogging requires: func messageLogged(message: PLYMessage)
```

> Delegate callbacks fire on unknown threads. Hop to the main actor via `Task { @MainActor in … }` (not `DispatchQueue.main.async`) when mutating UI state.

### `Purchasely.setUserAttributeDelegate(_:)`

React to user-attribute changes — useful to invalidate any app-side presentation cache, since attribute changes can alter audience targeting.

```swift
class MyAttributeDelegate: PLYUserAttributeDelegate {
    nonisolated func onUserAttributeSet(key: String, value: Any, source: PLYUserAttributeSource) { }
    nonisolated func onUserAttributeRemoved(key: String, source: PLYUserAttributeSource) { }
}

Purchasely.setUserAttributeDelegate(MyAttributeDelegate())
```

### `Purchasely.emit(name:properties:)` — custom events

Since native iOS SDK `6.2.0`. Sends a business event declared in the Console. The name must match the Console declaration exactly. `properties` defaults to `[:]`. See [`../concepts/custom-events.md`](../concepts/custom-events.md).

```swift
Purchasely.emit(name: "recipe_viewed", properties: ["recipe_id": 42])
```

```objc
[Purchasely emitWithName:@"recipe_viewed" properties:@{@"recipe_id": @42}];
```

## Observer mode — `signPromotionalOffer` with a purchase context token

Since native iOS SDK `6.2.0`. This variant returns the signature and a purchase context token. Pass `nil` to make a new token, or pass the earlier token to sign again for the same purchase.

```swift
Purchasely.signPromotionalOffer(storeProductId: productId,
                                storeOfferId: offerId,
                                purchaseContextToken: nil,
                                success: { signature, token in
    // StoreKit 2: pass `token` as .appAccountToken(token)
    // StoreKit 1: set applicationUsername = token.uuidString.lowercased()
}, failure: { error in })
```

The other `signPromotionalOffer` overloads (`storeProductId:storeOfferId:success:failure:` and `plan:promoOffer:success:failure:`) sign for the anonymous user id and use no token. They are deprecated since SDK 6.2.0 in the official docs, but the 6.2.0 SDK does not mark it `@available(*, deprecated)`, so the compiler shows no warning. They still work.

## Consent — `PLYDataProcessingPurpose.refundHandling`

Since native iOS SDK `6.2.0`. Records that the user refused to share consumption data with Apple for refund requests. It is not part of `.allNonEssentials`. `revokeDataProcessingConsent(for:)` replaces the whole list on each call: pass every refused purpose in the same call.

## `PLYPlan` price and offer members

These members of `PLYPlan` are public on iOS. The `language` argument is optional (`nil` uses the device language).

| Member | Type |
|--------|------|
| `localizedFullPrice(language:)` | `String?` |
| `localizedPeriod(language:)` | `String?` |
| `hasIntroductoryPrice` | `Bool` |
| `introAmount` | `NSDecimalNumber?` |
| `localizedFullIntroductoryPrice(language:)` | `String?` |
| `localizedIntroductoryPrice(language:)` | `String?` |
| `localizedIntroductoryPeriod(language:)` | `String?` |
| `introductoryDuration(language:)` | `Int` (`0` when there is no intro offer) |
| `hasFreeTrial` | `Bool` (the intro offer price is `0`) |
| `hasPromoOffers` | `Bool` |

## What 6.4.0 adds

### Form delegate

Screens can hold forms and text fields. The delegate receives the answers. Full guide: [`../concepts/forms.md`](../concepts/forms.md).

```swift
@objc public protocol PLYFormDelegate {
    func onFormSubmitted(formId: String, values: [String: Any], presentation: PLYPresentation?)
}

@objc public class func setFormDelegate(_ formDelegate: PLYFormDelegate?)
```

The SDK keeps a strong reference to the delegate, and calls it on the main thread. Pass `nil` to remove it.

### Other additions

- `ply_campaigns` built-in attribute. It replaces `ply_experiments`. See [`../concepts/campaigns.md`](../concepts/campaigns.md#the-ply_campaigns-attribute-640).
- `Purchasely.PLYAttribute.pianoVisitorId`. It replaces `atInternetIdClient`, which is deprecated and still works.
- Animated WebP (iOS 14 and later) and APNG images play in Screens.
- The SDK keeps a Lottie animation on the device after the first download. See [`../concepts/lottie-animations.md`](../concepts/lottie-animations.md).

### Changes that can need code in 6.4.0

- **CocoaPods has no `6.4.0`.** Move to Swift Package Manager. See [`initialization.md`](initialization.md).
- Set the attributes of a new user **after** `userLogin`: a login over another logged-in user now clears the attributes. See [`../concepts/user-identity.md`](../concepts/user-identity.md).
- A Swift `switch` over `PLYEventProperty` or `Purchasely.PLYAttribute` with no `default` must handle `componentName` and `pianoVisitorId`.
- A custom Lottie bridge must accept `file://` URLs.

### Behavior changes in 6.4.0

- `onDismissed` gives `purchased` or `restored` also when the Screen closes later, after another Screen was opened. Before, it could give `cancelled`.
- Closing a Flow sends one `PRESENTATION_CLOSED`, not one for each step.
- "Close all" on a drawer or a popin opened over another Screen closes every Purchasely Screen.
- Horizontal rows look as in the Console preview: an element can move or be narrower than in 6.3.0. Check the Screens that use rows.
- The SDK does not save the answers of a Screen as user attributes when `personalization` is revoked.
- A campaign that an SDK event triggers no longer depends on the `analytics` purpose. Revoke `campaigns` to stop it.
- The integration ids go with every event, unless `thirdPartyIntegrations` is revoked.

## What 6.3.0 adds

### Subscription status delegate

`PLYUserSubscriptionStatusDelegate` reports the subscription status of the user. It works in Full and in Observer mode.

```swift
@objc public protocol PLYUserSubscriptionStatusDelegate: AnyObject {
    func userSubscriptionStatusUpdated(_ status: PLYUserSubscriptionStatus)
}

@objc public class func addUserSubscriptionStatusDelegate(_ delegate: PLYUserSubscriptionStatusDelegate)
@objc public class func removeUserSubscriptionStatusDelegate(_ delegate: PLYUserSubscriptionStatusDelegate)
```

```swift
final class SubscriptionStatusObserver: PLYUserSubscriptionStatusDelegate {
    func userSubscriptionStatusUpdated(_ status: PLYUserSubscriptionStatus) {
        switch status.reason {
        case .none:        break   // status call: nothing changed
        case .purchased:   break
        case .restored:    break
        case .expired:     break
        case .webRedeemed: break
        @unknown default:  break
        }
        // status.isActive: true when the user has one or more active subscriptions
        // status.subscription: PLYSubscription?
    }
}

let observer = SubscriptionStatusObserver()   // keep a strong reference
Purchasely.addUserSubscriptionStatusDelegate(observer)
// later
Purchasely.removeUserSubscriptionStatusDelegate(observer)
```

- The SDK holds the delegate weakly. Keep your own strong reference.
- The SDK calls the delegate on the main thread.
- A status call comes once when the status is known (reason `.none`). Then one call comes for each change, and on login and logout.
- `subscription` is `nil` only in a status call for a user with no subscription (`isActive` is `false`).
- `isActive` ignores non-consumables.
- `Notification.Name.ply_purchasedSubscription` is deprecated. The SDK still posts it in 6.3.0. Move to the delegate.

### `ply/restore` deeplink

See [Deeplinks](#deeplinks). Full mode only.

### Campaign experiments

A campaign can run an experiment. One variant can show no screen, and a holdout group can exist. The SDK sends two new events: `.experimentAssigned` and `.experimentExposed`. It adds two event properties: `PLYEventProperty.experimentId` and `.experimentVariantId`. Two new built-in attributes exist: `ply_experiments` (a list) and `ply_holdout`.

The variant without a screen arrives as a presentation of type `.deactivated`.

- `display()` opens no screen and returns once through the dismiss callback with an empty outcome (no plan, no error). The SDK records the exposure itself.
- For an inline placement, the app does not call `display()`. Call `presentation.exposed()` once, at the point where the user would have seen the screen.
- Do not call `exposed()` after `display()`: the exposure counts twice.
- `exposed()` does something only on a `.deactivated` presentation. On any other type it logs a warning.

```swift
let presentation = try await PLYPresentationBuilder.forPlacementId("INLINE_BANNER").build().preload()
if presentation.type == .deactivated {
    presentation.exposed()      // once, when the user would see the banner
} else {
    // show presentation.swiftUIView or presentation.controller
}
```

### Consent: `supportInvestigation`

`PLYDataProcessingPurpose.supportInvestigation` means the user objects to user-level support investigations. `.allNonEssentials` now holds: `.analytics`, `.identifiedAnalytics`, `.campaigns`, `.personalization`, `.thirdPartyIntegrations`, `.supportInvestigation`. It does not hold `.refundHandling`. iOS consent now follows the Android rules: revoking `.analytics` also revokes `.identifiedAnalytics`. The SDK clears integration ids (Adjust, AppsFlyer and others) only when `.thirdPartyIntegrations` is revoked.

### Inline paywall close

See the `onCloseRequested` text in [Builder hooks](#builder-hooks-map-of-the-legacy-callbacks). The app owns the removal of an inline view, and the removal must be idempotent.

### Changes that can need code

- A Swift `switch` over `PLYEvent` or `PLYEventProperty` with no `default` must handle the new cases.
- A type of the app that conforms to `PLYPresentation` must add `func exposed()`.

### Behavior changes

- Screens opened from a screen appear when ready, with no loading screen.
- A purchase in a flow is attributed to the step that converted.
- Events carry the user attributes of the moment they happened.
- Display timings are more accurate. Latency dashboards can show lower values.
- `synchronize()` and `restore()` called before `start()` return an error instead of a crash.
- A crash on iPad rotation is fixed.
- A Console screen setting, "Ignore device text size", turns off Dynamic Type for that screen. It reduces accessibility.

## Objective-C type changes (v5 → v6)

| v5 (Objective-C) | v6 (Objective-C) |
|------------------|------------------|
| `PLYPresentation *` | `id<PLYPresentation>` (now a protocol) |
| `PLYRunningModeFull` / `PLYRunningModePaywallObserver` | `PLYRunningModeFull` / `PLYRunningModeObserver` |
| `PLYPresentationInfo *` | `PLYInterceptorInfo *` |
| `PLYProductViewControllerResult` | `PLYPresentationOutcome *` (struct with `purchaseResult`, `plan`, `presentation`, `closeReason`, `error`) |
| `[Purchasely closeDisplayedPresentation]` | `[Purchasely closeAllScreens]` |
| `displayMode:` parameter | `transition:` parameter |
| `PLYDisplayMode` (type) | `PLYTransition` (type) |

> `PLYProductViewControllerResult` and its companion `PLYProductViewControllerCompletionBlock` are not deleted outright — they are **internalized** (kept for the SDK's own implementation, no longer part of the public API surface). App code must use `PLYPresentationOutcome`.

## `PLYPresentationAction` Enum

Actions that can be intercepted from paywall user interactions:

| Swift | Objective-C | Description |
|-------|-------------|-------------|
| `.purchase` | `PLYPresentationActionPurchase` | User tapped a purchase button |
| `.restore` | `PLYPresentationActionRestore` | User tapped the restore button |
| `.login` | `PLYPresentationActionLogin` | User tapped the login button |
| `.close` | `PLYPresentationActionClose` | User tapped the close button |
| `.navigate` | `PLYPresentationActionNavigate` | User tapped a custom navigation link |
| `.openPresentation` | `PLYPresentationActionOpenPresentation` | User tapped a link to another presentation |
| `.promoCode` | `PLYPresentationActionPromoCode` | User tapped the promo code button |

## `PLYPresentationType` Enum

Type read from a loaded presentation:

| Type | Description |
|------|-------------|
| `.normal` | Standard presentation, ready to display |
| `.fallback` | Fallback presentation (network issue, original not found) |
| `.deactivated` | No screen to show: deactivated in the Console, or the variant of a campaign experiment that shows no screen. Since 6.3.0, `display()` opens no screen, calls no error and no `onPresented`, and calls the dismiss callback once with an empty outcome. The SDK records the exposure at that `display()`. For an inline placement, call `exposed()` instead |
| `.client` | Client-side presentation (render your own paywall with Purchasely data) |

## Monthly Commitment (Apple)

For Apple's "Monthly with 12-Month Commitment" billing plans (iOS 26.4+, StoreKit 2), the SDK exposes `PLYBillingPlanType`, `PLYCommitmentInfo`, and `PLYCommitmentProgress`. See [`../concepts/monthly-commitment.md`](../concepts/monthly-commitment.md) for the full plan-type and progress-tracking reference.
