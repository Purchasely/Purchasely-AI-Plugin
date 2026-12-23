# Subscription Status & Restore — Universal Patterns

Applies to: **iOS, Android, React Native, Flutter, Cordova**.

Two related concerns sit outside the paywall display flow but are essential for any production integration:

1. **Subscription status checks** — gating premium content based on whether the user has an active subscription.
2. **Restore purchases** — a user action (often a button in Settings) that pulls receipt state back from the store.

## When to check subscription status

| Trigger | Why |
|---------|-----|
| App launch (after `start()` resolves) | Hide/show premium UI before the user navigates. |
| User opens premium-gated content | Final gate check before showing or showing a paywall. |
| After a successful purchase | Refresh derived UI state. |
| After `synchronize()` succeeds | Receipt state may have changed. |
| Pull-to-refresh in account screens | User-initiated refresh. |

> The SDK caches subscription state. Use the platform's cache-busting parameter only when it exists and you need a forced re-pull — e.g. right after a known purchase or restore. iOS and Android expose `invalidateCache`; React Native exposes `{ invalidateCache }`; Flutter and Cordova do not expose this parameter in the inspected public bridge.

## `userSubscriptions` — code per platform

### iOS (Swift)

```swift
Purchasely.userSubscriptions(
    success: { subscriptions in
        let hasActive = subscriptions?.contains { sub in
            sub.plan.vendorId == "premium_monthly" ||
            sub.plan.vendorId == "premium_yearly"
        } ?? false
        completion(hasActive)
    },
    failure: { _ in completion(false) }
)
```

### Android (Kotlin)

```kotlin
Purchasely.userSubscriptions(
    false,
    object : SubscriptionsListener {
        override fun onSuccess(subscriptions: List<PLYSubscriptionData>) {
            val hasActive = subscriptions.any {
                it.plan?.vendorId in setOf("premium_monthly", "premium_yearly")
            }
            callback(hasActive)
        }
        override fun onFailure(error: PLYError) { callback(false) }
    }
)
```

### React Native (TypeScript)

```ts
const subs = await Purchasely.userSubscriptions();
const hasActive = subs.some(
  s => s.plan?.vendorId === 'premium_monthly' ||
       s.plan?.vendorId === 'premium_yearly',
);
```

### Flutter (Dart)

```dart
final subs = await Purchasely.userSubscriptions();
final hasActive = subs.any((s) =>
    s.plan?.vendorId == 'premium_monthly' ||
    s.plan?.vendorId == 'premium_yearly');
```

### Cordova (JavaScript)

```js
Purchasely.userSubscriptions(
  subs => {
    const hasActive = subs.some(
      s => s.plan?.vendorId === 'premium_monthly' ||
           s.plan?.vendorId === 'premium_yearly',
    );
    callback(hasActive);
  },
  err => callback(false),
);
```

## Subscription status listener (6.3.0+)

From SDK 6.3.0, the recommended way to react to a change of the subscription status is the **subscription status listener**. It works on iOS, Android, React Native, Flutter and Cordova, in Full mode and in Observer mode. Polling `userSubscriptions` stays valid for a one-off check (a gate before premium content, a pull-to-refresh).

The SDK sends a status object with three properties:

| Property | Meaning |
|----------|---------|
| `isActive` | `true` when the user has one or more active subscriptions. Non-consumable products do not count. `isActive` describes the user, not the subscription of the call. |
| `reason` | Why the SDK sends the call: `PURCHASED`, `RESTORED`, `EXPIRED` or `WEB_REDEEMED`. |
| `subscription` | The subscription of the call. It is empty only in a status call for a user with no subscription. |

There are two types of call:

- A **status call** tells the current status. It has no reason: `.none` on iOS, `null` on Android, React Native, Flutter and Cordova.
- A **change call** tells that a subscription changed. It carries one of the four reasons.

The SDK sends a status call at start, when it gets the first subscription list of a user, when you add a listener (to that listener only), and at a login or logout when the last call said `isActive` `true`. It sends a change call on a purchase, a restore, an expiration and a Web2App redemption. When a user changes from plan A to plan B, the listener gets `EXPIRED` for A with `isActive` `true`, then `PURCHASED` for B.

**Why use it:** the listener also covers restores, expirations and Web2App redemptions. The older purchase APIs tell your app about a purchase only. One listener keeps the premium UI in sync without a polling loop.

**Full and Observer mode.** In Observer mode your app makes the store purchases. The SDK sends only `EXPIRED`, `PURCHASED` for a web checkout, and `WEB_REDEEMED` as change calls. After a purchase of your app and `synchronize()`, the listener gets a status call with `isActive` `true` and no reason.

### iOS (Swift)

```swift
final class EntitlementsObserver: NSObject, PLYUserSubscriptionStatusDelegate {
    func start() { Purchasely.addUserSubscriptionStatusDelegate(self) }
    func stop() { Purchasely.removeUserSubscriptionStatusDelegate(self) }

    func userSubscriptionStatusUpdated(_ status: PLYUserSubscriptionStatus) {
        let isPremium = status.isActive
        switch status.reason {
        case .none: break // status call
        case .purchased, .restored, .expired, .webRedeemed: break
        @unknown default: break
        }
    }
}
```

### Android (Kotlin)

```kotlin
val listener = UserSubscriptionStatusListener { status ->
    val isPremium = status.isActive
    // status.reason is null for a status call
}
Purchasely.addUserSubscriptionStatusListener(listener)
// Later: Purchasely.removeUserSubscriptionStatusListener(listener)

// Or collect a Flow (each collection adds a listener; cancel removes it)
lifecycleScope.launch {
    Purchasely.userSubscriptionStatusFlow().collect { status -> /* update UI */ }
}
```

### Flutter (Dart)

```dart
Purchasely.addUserSubscriptionStatusListener((PLYUserSubscriptionStatus status) {
  final isPremium = status.isActive;
  // status.reason: purchased, restored, expired, webRedeemed, or null
});
// Later: Purchasely.removeUserSubscriptionStatusListener();
```

### React Native (TypeScript)

```ts
const sub = Purchasely.addUserSubscriptionStatusListener((status) => {
  const isPremium = status.isActive;
  // status.reason: 'PURCHASED' | 'RESTORED' | 'EXPIRED' | 'WEB_REDEEMED' | null
});
// Later: sub.remove(); // or Purchasely.removeUserSubscriptionStatusListener(sub)
```

### Cordova (JavaScript)

```js
Purchasely.addUserSubscriptionStatusListener(
  status => {
    const isPremium = status.isActive;
    // status.reason: 'PURCHASED', 'RESTORED', 'EXPIRED', 'WEB_REDEEMED', or null
  },
  err => console.error(err),
);
// Later: Purchasely.removeUserSubscriptionStatusListener();
```

### Differences per platform

| Platform | Rule |
|----------|------|
| iOS | The SDK holds the delegate weakly: keep a strong reference to your delegate object. The SDK calls it on the main thread. |
| Android | Listeners run on the main thread. Adding the same instance twice has no effect. `Purchasely.close()` removes all listeners: add them again after the next start. |
| Flutter | One listener. A second `addUserSubscriptionStatusListener` replaces the first. `removeUserSubscriptionStatusListener()` takes no argument. |
| React Native | Several listeners are allowed. A listener added later gets the last status once. A replay can carry its original `reason`: deduplicate one-off purchase effects (a thank-you screen, a purchase event). A listener added before the first status arrives gets no replay: it waits for the next change. |
| Cordova | One callback. A second add replaces the first. |

### Deprecated APIs (still work)

| Platform | Deprecated API |
|----------|----------------|
| iOS | The `Notification.Name.ply_purchasedSubscription` notification (still posted in 6.3.0) |
| Android | `Purchasely.purchaseListener`, `PurchaseListener`, `Purchasely.livePurchase()` (removed in 7.0) |
| React Native | `addPurchasedListener`, `removePurchasedListener`, `listenToPurchases`, `stopListeningToPurchases` |
| Flutter | `listenToPurchases`, `stopListeningToPurchases` |
| Cordova | `purchasedSubscription()` |

Public docs: https://docs.purchasely.com/changelog/63-subscription-status-listener

## Gating + automatic paywall fallback

A common pattern: check subscription, gate content, fall back to a paywall on miss.

```text
checkSubscriptionAccess():
    hasAccess = await userSubscriptions has active premium plan
    if hasAccess:
        showPremiumContent()
    else:
        fetch and display "PREMIUM_UPSELL" placement
        on successful purchase:
            refresh access state
```

Build this on top of the [presentation-types.md](presentation-types.md) guard — never assume the fetched placement is displayable.

## Restore purchases

Restore is a user-initiated action (usually a "Restore Purchases" button in Settings). It pulls receipt state from the store and re-applies any active subscriptions to the current user.

> ⚠️ **Before adding an app-side Restore button, check the Purchasely paywall.** Most Screens built in the Purchasely Screen Composer expose a built-in "Restore" button — the Console operator can toggle it on. If the paywall already has one on every relevant screen, **an app-side button is duplicate work and confuses users with two paths**. Confirm with the customer / Console operator first. Add an app-side button only when (a) the Purchasely Screen does not have one, **and** (b) you need restore reachable outside the paywall — typically in Settings, which Apple requires for App Store review (Guideline 3.1.1).

| Platform | API |
|----------|-----|
| iOS | `Purchasely.restoreAllProducts(success:failure:)` |
| Android | `Purchasely.restoreAllProducts(onSuccess:onError:)` |
| React Native | `Purchasely.restoreAllProducts()` (async) |
| Flutter | `Purchasely.restoreAllProducts()` (async) |
| Cordova | `Purchasely.restoreAllProducts(success, error)` |

### iOS (Swift)

```swift
Purchasely.restoreAllProducts(
    success: { /* restored */ },
    failure: { error in /* surface to UI */ }
)
```

### Android (Kotlin)

```kotlin
Purchasely.restoreAllProducts(
    onSuccess = { plan -> /* restored */ },
    onError = { error -> /* surface */ }
)
```

### React Native / Flutter / Cordova

React Native and Flutter return a boolean; Cordova uses positional callbacks.

```ts
try {
  const restored = await Purchasely.restoreAllProducts();
} catch (err) { /* surface */ }
```

```js
Purchasely.restoreAllProducts(
  () => { /* restored */ },
  err => { /* surface */ },
);
```

**Restore by deeplink (6.3.0+).** The deeplink `your_scheme://ply/restore` restores purchases like the paywall Restore button. It works in Full mode only (the SDK ignores it in Observer mode), and it needs deeplinks to be allowed (`allowDeeplink`). On Android the public type is `PLYDeepLink.Restore`. See [paywall-actions.md](paywall-actions.md).

**Android 6.3.0: restore error when Google Play Billing is unavailable.** `restoreAllProducts` and `silentRestoreAllProducts` now fail with an error when Google Play Billing is unavailable. SDK 6.2 returned false or success. Add error handling on each platform:

| Platform | How the error arrives |
|----------|-----------------------|
| Android (native) | `onError` receives `PLYError.BillingUnavailable` |
| Flutter | `PlatformException` with code `"-1"` |
| React Native | The promise rejects (a `BillingUnavailable` error; do not rely on an exact `error.code`) |
| Cordova | The error callback runs |

> On iOS, restore may prompt the user to sign in to the App Store. On Android, it queries Google Play Billing locally (no prompt). The user experience differs; account for that in your UI copy.

> **Observer mode:** if you handle restores yourself, intercept the `restore` action in the [paywall actions interceptor](paywall-actions.md), run your own restore flow, then resolve the interceptor (iOS: return `PLYInterceptResult.success` / `.failed`; Android: `PLYInterceptResult.SUCCESS` / `.FAILED`; Flutter: `PLYInterceptResult.success` / `.failed`; React Native v6: return `'success'` / `'failed'`; Cordova v6: return or resolve `Purchasely.InterceptResult.success` / `.failed`). On **Android**, a success result makes the SDK synchronize with Purchasely's servers. On **iOS** (native and bridges) it does not: call `Purchasely.synchronize()` in the `restore` interceptor before you return success (code per platform: [Restore on iOS](observer-mode-post-purchase.md#restore-on-ios-synchronize-yourself)). A restore handled entirely outside the interceptor (e.g. a custom sale screen or [BYOS](byos.md)) needs `synchronize()` on both platforms.

## Close paywalls programmatically

After a manual gate-then-purchase flow, dismiss the paywall after resolving the action interceptor. Native iOS/Android use `Purchasely.closeAllScreens()`; React Native v6 dismisses via `request.close()` on the `PLYPresentationRequest` you built; Flutter v6 dismisses via `presentation.close()` on the loaded `PLYPresentation`; Cordova v6 dismisses via `request.close()` on the held presentation request (`closePresentation()` is kept as a deprecated alias). See [observer-mode-post-purchase.md](observer-mode-post-purchase.md) for exact per-platform ordering.

## Anti-patterns

- ❌ Polling `userSubscriptions` in a loop. On 6.3.0+, use the [subscription status listener](#subscription-status-listener-630). On older SDKs, use `synchronize()` + event delegate (Full mode) or your billing layer (Observer mode) to know when to recheck.
- ❌ Hardcoding `vendorId` strings in many places — keep them in a single constants file; they must match the Console exactly.
- ❌ Calling `restoreAllProducts()` automatically on every launch — restore is a user-triggered action. Auto-restore on launch produces redundant App Store prompts on iOS.
- ❌ Showing a "no subscription found" error if `userSubscriptions` is empty after restore — empty is the correct state for users who never paid. Show the paywall instead.

## See also

- [running-modes.md](running-modes.md) — Full vs Observer mode affects who runs the restore
- [paywall-actions.md](paywall-actions.md) — intercepting the `RESTORE` action in Observer mode
- [observer-mode-post-purchase.md](observer-mode-post-purchase.md) — per-platform Observer-mode dismissal APIs
- [troubleshooting/error-codes.md](../troubleshooting/error-codes.md): `BillingUnavailable`
