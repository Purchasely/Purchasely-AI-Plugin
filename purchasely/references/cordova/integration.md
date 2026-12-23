# Cordova Integration

> **Cross-platform reference.** This file covers Cordova-specific syntax. Many concepts (Observer-mode post-purchase flow, presentation type guard, presentation cache, programmatic purchases, audience-targeting attributes, GDPR consent, subscription checks) are **universal across iOS / Android / RN / Flutter / Cordova** and live in `../concepts/`. Load:
>
> - [`../concepts/running-modes.md`](../concepts/running-modes.md) — Full vs Observer + log levels
> - [`../concepts/paywall-actions.md`](../concepts/paywall-actions.md) — `PLYPresentationAction` enum + interceptor rules
> - [`../concepts/presentation-types.md`](../concepts/presentation-types.md) — `NORMAL` / `FALLBACK` / `DEACTIVATED` / `CLIENT` guard
> - [`../concepts/presentation-cache.md`](../concepts/presentation-cache.md) — app-side cache (recommended)
> - [`../concepts/observer-mode-post-purchase.md`](../concepts/observer-mode-post-purchase.md) — `synchronize → dismiss` ordering, chaining follow-up placements
> - [`../concepts/programmatic-purchases.md`](../concepts/programmatic-purchases.md) — exact `purchaseWithPlanVendorId` syntax
> - [`../concepts/user-attributes-targeting.md`](../concepts/user-attributes-targeting.md) — audience targeting + GDPR consent
> - [`../concepts/privacy-settings.md`](../concepts/privacy-settings.md) — `revokeDataProcessingConsent` and privacy purposes
> - [`../concepts/subscription-checks.md`](../concepts/subscription-checks.md) — gating premium content, restore purchases
> - [`../sdk-versions.md`](../sdk-versions.md) — latest stable versions (pin to **6.4.0** for Cordova)
> - [`./migration-v6.md`](./migration-v6.md) — full v5 → v6 API mapping if migrating an existing integration

**Cordova is on the v6 builder API** (`Purchasely.builder`, `Purchasely.presentation`, `Purchasely.interceptAction`) as a **stable** release (npm `latest`, not `@next`) — pulling native iOS `Purchasely 6.4.0` / Android `io.purchasely:core 6.4.0` at plugin 6.4.0 (6.3.0 pulled 6.3.0 / 6.3.0, 6.2.0 pulled 6.2.0 / 6.2.0, 6.1.0 pulled 6.1.0 / 6.1.0, 6.1.1 pulled iOS 6.1.2 / Android 6.1.1).

## Installation

Requirements: iOS 13.4+ (the native xcframework floor), Android minSdk 23, compileSdk 36, targetSdk 35, `cordova >=11.0.0`, `cordova-android >=12.0.0`. The bridge did not change these floors between 6.0.0 and 6.4.0. Pin all packages to **6.4.0** (see [`../sdk-versions.md`](../sdk-versions.md)).

```bash
# Core plugin
cordova plugin add @purchasely/cordova-plugin-purchasely@6.4.0

# Google Play — required if targeting Google Play Store
cordova plugin add @purchasely/cordova-plugin-purchasely-google@6.4.0
```

**CRITICAL: All Purchasely packages must be at the exact same version.**

### iOS Setup

**Plugin 6.4.0 needs Swift Package Manager on iOS.** CocoaPods accepts no new version since December 2, 2026, and its last `Purchasely` pod is `6.3.0`.

- Cordova: use `cordova-ios` 8 or later. `cordova-ios` 7 and earlier use CocoaPods: `pod install` cannot find `Purchasely` 6.4.0.
- Capacitor: use an iOS project in Swift Package Manager mode.
- An app that must stay on CocoaPods stays on plugin `6.3.0`.

### Android Setup

Edit `android/build.gradle`:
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

## Initialization

Cordova v6 supports **two** ways to start the SDK. The fluent builder is recommended (parity with RN/Flutter); the options-object form is also accepted.

**Fluent builder (recommended):**

```javascript
document.addEventListener('deviceready', function() {
  Purchasely.builder('YOUR_API_KEY')
    .runningMode(Purchasely.RunningMode.full)                 // ⚠️ default is 'observer' in v6 — set 'full' explicitly if Purchasely should own the purchase flow
    .logLevel(Purchasely.LogLevel.DEBUG)
    .stores([Purchasely.Store.google])                        // Android: google | huawei | amazon
    .storekitVersion(Purchasely.StorekitVersion.storeKit2)     // iOS only
    .allowDeeplink(true)
    .allowCampaigns(true)
    .start(
      function(success) { console.log('Purchasely started:', success); },
      function(error) { console.error('Purchasely init failed:', error); }
    );
}, false);
```

**Options object (also supported):**

```javascript
Purchasely.start(
  {
    apiKey: 'YOUR_API_KEY',
    stores: [Purchasely.Store.google],
    storeKit1: false,                       // iOS only
    appUserId: null,
    logLevel: Purchasely.LogLevel.DEBUG,
    runningMode: Purchasely.RunningMode.full, // ⚠️ default is 'observer' in v6
    allowDeeplink: true,
  },
  function(success) { console.log('Purchasely started:', success); },
  function(error) { console.error('Purchasely init failed:', error); }
);
```

> **⚠️ Breaking change vs v5.** The default `runningMode` is now `Purchasely.RunningMode.observer` (v5 effectively defaulted to Full). If the app expects Purchasely to process and validate purchases, set `.runningMode(Purchasely.RunningMode.full)` explicitly.

## Display a Paywall

Build a request with `Purchasely.presentation`, then `.preload()` it to inspect the `type` and/or `.display()` it. The v5 `fetchPresentation*` / `presentPresentation*` / `presentPresentationForPlacement` methods are **removed**.

```javascript
var request = Purchasely.presentation
  .placement('PREMIUM')  // or .screen('SCREEN_ID') / .defaultSource()
  .build();

request.preload().then(function(loaded) {
  switch (loaded.type) {
    case Purchasely.PresentationType.normal:
    case Purchasely.PresentationType.fallback:
      request.display().then(handlePurchaseResult).catch(function(error) {
        console.error('Presentation error:', error);
      });
      break;
    case Purchasely.PresentationType.deactivated:
      // No screen for this user (for example the variant of a campaign experiment).
      // Option 1: call request.display(). It opens no screen, returns no error, does not
      // call onPresented, and resolves once with an empty outcome. The SDK records the exposure.
      // Option 2: do not call display(). Call Purchasely.exposed(loaded) once instead
      // (see "Experiments and exposure (6.3.0)").
      break;
    case Purchasely.PresentationType.client:
      // Use your own UI with Purchasely plan data, then report it with
      // Purchasely.clientPresentationDisplayed(loaded) and
      // Purchasely.clientPresentationClosed(loaded) (see "CLIENT presentations (6.3.0)").
      // display() on a CLIENT presentation opens nothing and resolves once.
      showCustomPaywall(loaded.plans);
      break;
  }
}).catch(function(error) {
  console.error('Fetch error:', error);
});
```

If you don't need to inspect the type first, build and display in one chain:

```javascript
Purchasely.presentation.placement('ONBOARDING').build().display()
  .then(handlePurchaseResult)
  .catch(function(error) { console.error('Presentation error:', error); });
```

`display(transition?)` takes an optional `Purchasely.TransitionType` (`fullScreen`, `modal`, `drawer`, `popin`, `push`, `inlinePaywall`) or a full object for drawer/popin sizing. There is no per-request `close()` on Cordova — `request.close()` always dismisses every displayed Purchasely screen (the native bridge’s `closeAllScreens()` action under the hood); `request.back()` navigates back inside a multi-step (Flow) presentation.

## Action Interceptor

Register **one handler per action kind** with `Purchasely.interceptAction(kind, handler)`. The handler returns — or resolves to — a `Purchasely.InterceptResult` (`success` / `failed` / `notHandled`) instead of calling `onProcessAction`. The v5 `setPaywallActionInterceptor` + `onProcessAction` are **removed**.

```javascript
Purchasely.interceptAction(Purchasely.PresentationAction.login, function(info, parameters) {
  return new Promise(function(resolve) {
    showLoginScreen(function(userId) {
      if (userId) {
        Purchasely.userLogin(userId);
        resolve(Purchasely.InterceptResult.success);
      } else {
        resolve(Purchasely.InterceptResult.failed);
      }
    });
  });
});

Purchasely.interceptAction(Purchasely.PresentationAction.navigate, function(info, parameters) {
  var url = parameters && parameters.url;
  if (url) {
    window.open(url, '_system');
  }
  return Purchasely.InterceptResult.success;
});

// In Full mode, let Purchasely run the purchase itself:
Purchasely.interceptAction(Purchasely.PresentationAction.purchase, function(info, parameters) {
  return Purchasely.InterceptResult.notHandled;
});
```

`Purchasely.PresentationAction` (camelCase keys, `snake_case` wire values): `close`, `closeAll`, `login`, `navigate`, `purchase`, `restore`, `openPresentation`, `openPlacement`, `promoCode`, `webCheckout`. Handlers may return a value directly or a `Promise` resolving one — each intercepted call resolves independently.

**Important:** Every registered handler must resolve to a `Purchasely.InterceptResult` on every code path (success, error, cancellation). A path that never resolves freezes the paywall.

## Programmatic Purchases

Unchanged from v5. For an app-side purchase button in Full mode:

```javascript
Purchasely.purchaseWithPlanVendorId(
  'premium_yearly',
  null, // offerId
  null, // contentId
  function(plan) {
    console.log('Purchased plan:', plan);
  },
  function(error) {
    console.error('Purchase failed:', error);
  }
);
```

Do not use `Purchasely.purchase(...)` on Cordova; it is not exposed by the public JS bridge.

## Purchase Result Handling

`display()` resolves at **dismiss** with a 5-field **outcome** — there is no legacy `result` field:

| Field | Description |
|-------|--------------|
| `presentation` | The presentation that was displayed |
| `purchaseResult` | `'purchased'` \| `'cancelled'` \| `'restored'` \| `null` (string, not the old int enum) |
| `plan` | The purchased/restored plan, if any |
| `closeReason` | `Purchasely.CloseReason.button` \| `.backSystem` \| `.programmatic` \| `null` (always compare against the constant) |
| `error` | Populated on failure |

```javascript
function handlePurchaseResult(outcome) {
  if (outcome.error) {
    console.error(outcome.error.message);
    return;
  }
  switch (outcome.purchaseResult) {
    case 'purchased':
      unlockPremium(outcome.plan);
      break;
    case 'restored':
      restorePremium();
      break;
    default:
      // Dismissed without purchase — check outcome.closeReason if needed
      break;
  }
}
```

## User Management

### Login

```javascript
Purchasely.userLogin(
  'user_123',
  function(success) {
    console.log('User logged in:', success);
  }
);
```

### Logout

```javascript
Purchasely.userLogout(); // optional bool: clearUserAttributes (default true)
```

## User Attributes

```javascript
// String attribute
Purchasely.setUserAttributeWithString('first_name', 'John');

// Numeric attributes
Purchasely.setUserAttributeWithInt('age', 30, Purchasely.DataProcessingLegalBasis.optional);
Purchasely.setUserAttributeWithDouble('score', 4.5, Purchasely.DataProcessingLegalBasis.optional);

// Boolean attribute
Purchasely.setUserAttributeWithBoolean('is_premium', true);
```

## Subscriptions

Fetch the user's active subscriptions (now accepts an optional `invalidateCache` boolean to force a fresh fetch):

```javascript
Purchasely.userSubscriptions(
  function(subscriptions) {
    subscriptions.forEach(function(sub) {
      console.log('Plan:', sub.plan.vendorId);
      console.log('Store:', sub.subscriptionSource);
    });
  },
  function(error) {
    console.error('Failed to fetch subscriptions:', error);
  },
  false // invalidateCache
);
```

`Purchasely.presentSubscriptions()` is **removed entirely** in v6 (not a no-op) — build your own subscriptions screen from `userSubscriptions()` / `userSubscriptionsHistory()`.

## Deeplinks

### Allow Deeplinks (replaces `readyToOpenDeeplink`)

```javascript
Purchasely.allowDeeplink(true);
Purchasely.allowCampaigns(true); // gate automatic campaign display
```

### Handle Incoming Deeplink (replaces `isDeeplinkHandled` — renamed, no alias)

```javascript
Purchasely.handleDeeplink(
  'purchasely://your-deeplink-url',
  function(handled) {
    if (handled) {
      console.log('Deeplink handled by Purchasely');
    }
  },
  function(error) {
    console.error('Deeplink error:', error);
  }
);
```

### Default Presentation Dismiss Handler

For paywalls the SDK opens itself (campaigns, deeplinks, Promoted IAP) — your app never calls `display()` for these, so register the global handler instead:

```javascript
Purchasely.setDefaultPresentationDismissHandler(
  function(outcome) { console.log('SDK paywall dismissed:', outcome.purchaseResult, outcome.closeReason); },
  function(error) { console.error(error); }
);
```

## Synchronize Purchases

`synchronize()` now reports completion (v5 was fire-and-forget):

```javascript
Purchasely.synchronize(
  function(ok) { console.log('Synchronized', ok); },
  function(error) { console.error('Synchronize failed', error); }
);
```

Fire-and-forget calls (`Purchasely.synchronize()`, no args) still work.

In Observer mode, a `purchase` interceptor that returns `Purchasely.InterceptResult.success` auto-synchronizes. A `restore` interceptor does it on Android only: on iOS, call `Purchasely.synchronize()` in the handler before you return success (see [Restore on iOS](../concepts/observer-mode-post-purchase.md#restore-on-ios-synchronize-yourself)).

## What 6.1.0, 6.1.1, 6.2.0, 6.3.0 and 6.4.0 add

Plugin 6.1.0, 6.1.1, 6.2.0, 6.3.0 and 6.4.0 remove no public API. An existing 6.0.0 integration needs no code change, except for one value change (see [SubscriptionSource value change](#subscriptionsource-value-change-610)) and the behavior changes of 6.4.0 (see [Other changes (6.4.0)](#other-changes-640)). Native pins: 6.1.0 = iOS `6.1.0` / Android `6.1.0`, 6.1.1 = iOS `6.1.2` / Android `6.1.1`, 6.2.0 = iOS `6.2.0` / Android `6.2.0`, 6.3.0 = iOS `6.3.0` / Android `6.3.0`, 6.4.0 = iOS `6.4.0` / Android `6.4.0`. The plugin has no inline or embedded presentation view in 6.4.0. Do not promise one.

### Web redemption listener (6.1.0)

Set the listener on the builder. The builder subscribes the callback before the native `start()` call, so a redemption that settles during `start()` is not missed. The second argument is `appHandlesRedemptionAlert`. Pass `false` (default) to keep the SDK popin. Pass `true` to show your own result screen.

```javascript
Purchasely.builder('YOUR_API_KEY')
  .webRedemptionListener(function(result) {
    if (result.isSuccess) {
      // replay = a link that was already redeemed. Unlock, but do not thank the user twice.
      unlockContent(result.context && result.context.subscription, result.replay);
    } else {
      showError(result.errorCode, result.errorMessage);
    }
  }, true)
  .start();
```

The result is one flat object on both platforms: `{ isSuccess, context, replay, errorCode, errorMessage }`. `errorCode` is `'EXPIRED_REDEMPTION_TOKEN'`, `'INVALID_REDEMPTION_TOKEN'` or `null`. `context` and `context.subscription` can each be `null`, and both stay a success. A failure reports `replay: false` and `context: null`. For a subscription, `purchaseToken`, `nextRenewalDate` and `cancelledDate` can be absent: Android sends `null`, iOS omits the key. Use a truthiness check, not `!== undefined`.

`Purchasely.addWebRedemptionListener(success, error)` and `Purchasely.removeWebRedemptionListener()` also exist, for an app that changes the listener while the SDK runs. A redemption that settles during `start()` is then missed. Both paths share one native slot: the last caller wins. The `REDEMPTION_CONSUMED` and `REDEMPTION_FAILED` events arrive through `Purchasely.addEventListener`. Rules:

- A redemption deeplink does not obey `allowDeeplink`.
- `errorMessage` for an expired link can contain a masked email address. Show it to the user. Do not send it to analytics, a crash reporter or a log, on any platform.

### Anonymous user id (6.1.0)

The parameter is a **string**, not a native `UUID`. The bridge parses it. A value that is not a canonical UUID is refused with a log, the option is skipped, and `start()` still succeeds. The SDK keeps an id already on the device unless `override` is `true`, and `override: true` splits the user history. The SDK stores the id you pass in uppercase and an id it generates in lowercase, so compare ids case-insensitively.

```javascript
Purchasely.builder('YOUR_API_KEY')
  .anonymousUserId('3f2504e0-4f89-11d3-9a0c-0305e82c3301', false)
  .start();
// Options object form: { anonymousUserId: '...', anonymousUserIdOverride: false }
```

### API proxy (6.1.0)

`proxy(api)` routes the API traffic through your own `https` URL. It works on iOS and Android. The paywall and tracking hosts stay on production. There are three states: a string routes, `null` clears a proxy set earlier, and a key that is absent leaves the setting unchanged. `proxy()` with no argument, or with `undefined`, is refused with a log, because the no-argument native modifiers differ between the platforms.

```javascript
Purchasely.builder('YOUR_API_KEY')
  .proxy('https://api-proxy.example.com')
  .start();
// Options object form: { proxy: 'https://...' } or { proxy: null } to clear
```

### Custom events: `emit` (6.2.0)

`Purchasely.emit(name, properties, success, error)`. The `properties`, `success` and `error` arguments are optional. Declare the event in the Console first: the SDK sends only the declared names, matched exactly, and ignores an undeclared name. Pass a date as an ISO 8601 string. The call works before `start()`. Custom events never reach `addEventListener`. An empty name calls `error` with `name is required`. See [`../concepts/custom-events.md`](../concepts/custom-events.md).

```javascript
Purchasely.emit('recipe_viewed', { recipe_id: 42, title: 'Ratatouille' });
Purchasely.emit('checkout_started');
```

### Promotional offer signing (6.2.0, iOS only)

`signPromotionalOfferWithToken(storeProductId, storeOfferId, purchaseContextToken, success, error)` is for Observer mode on iOS. The purchase must carry the same token: `applicationUsername` with StoreKit 1, or `appAccountToken` with StoreKit 2. Pass `null` to let the SDK make the token. A string that is not a UUID calls `error` with no signing. The success value is the signature object (`planVendorId`, `identifier`, `signature`, `keyIdentifier`, `nonce`, `timestamp`) plus `purchaseContextToken`, a lowercase UUID string. See [`../concepts/promotional-offers.md`](../concepts/promotional-offers.md).

```javascript
Purchasely.signPromotionalOfferWithToken('product_id', 'offer_id', null,
  function(signature) { console.log(signature.purchaseContextToken); },
  function(error) { console.error(error); }
);
```

`signPromotionalOffer(storeProductId, storeOfferId, success, error)` is **deprecated** since 6.2.0. It signs over the anonymous user id, so Apple rejects a purchase that carries another value. On Android both methods call `success` with no value and sign nothing, so shared code can call them on both platforms.

### `refundHandling` consent purpose (6.2.0, iOS only)

The value is `Purchasely.DataProcessingPurpose.refundHandling`, which is the string `'REFUND_HANDLING'`. It is not part of `allNonEssentials`. Android ignores it. `revokeDataProcessingConsent` replaces the whole list on each call, so pass every refused purpose together. An empty list `[]` grants every purpose back. The bridge does not add any logic for the empty list: it forwards an empty set to the native SDK. A string that the bridge does not know is ignored. See [`../concepts/privacy-settings.md`](../concepts/privacy-settings.md).

```javascript
Purchasely.revokeDataProcessingConsent([
  Purchasely.DataProcessingPurpose.analytics,
  Purchasely.DataProcessingPurpose.refundHandling
]);
```

### SubscriptionSource value change (6.1.0)

`Purchasely.SubscriptionSource.none` changed from `4` to `5`, and `webCheckoutStripe: 4` is new. The values now equal the native raw values on both platforms (iOS `stripe = 4, none = 5`). Code that uses the constant `Purchasely.SubscriptionSource.none` keeps working. Code that compares the raw number `4`, or stores it, must change. On iOS the wire value did not change. Before 6.1.0, a Stripe subscription matched `none` in JavaScript.

| Subscription source | Android wire before 6.1.0 | Android wire from 6.1.0 | iOS wire (unchanged) |
| --- | --- | --- | --- |
| Web checkout (Stripe) | `4`, named `none` in JS | `4`, named `webCheckoutStripe` | `4` |
| No source | `4` | `5` | `5` |

### Subscription status listener (6.3.0)

`Purchasely.addUserSubscriptionStatusListener(success, error)` reports the subscription status of the user. It works in Full mode and in Observer mode. The `success` callback receives `{ isActive, reason, subscription }`:

- `isActive` is `true` when the user has one or more active subscriptions.
- `reason` is `'PURCHASED'`, `'RESTORED'`, `'EXPIRED'` or `'WEB_REDEEMED'`. It is `null` for a status call.
- `subscription` has the same shape as one item of `userSubscriptions()`. It is `null` in a status call for a user with no subscription.

The SDK calls `success` once with the current status when the SDK knows it, then at each change, and on login and logout. A second call to `addUserSubscriptionStatusListener` replaces the first callback. There is one listener at a time.

```javascript
Purchasely.addUserSubscriptionStatusListener(
  function(status) {
    updatePremiumUi(status.isActive);
    if (status.reason === 'PURCHASED') {
      showThankYou(status.subscription);
    }
  },
  function(error) {
    console.error('Subscription status error:', error);
  }
);

// Later, to stop receiving the status:
Purchasely.removeUserSubscriptionStatusListener();
```

`Purchasely.purchasedSubscription(success, error)` is **deprecated** since 6.3.0 and logs one warning. Use the status listener instead: it reports the status and the reason, not only a purchase or a restore.

### Experiments and exposure (6.3.0)

A campaign can run an experiment. One variant of the experiment shows no screen. The SDK serves that variant as a presentation of type `Purchasely.PresentationType.deactivated`. Two new events carry the experiment: `EXPERIMENT_ASSIGNED` and `EXPERIMENT_EXPOSED`. They have the properties `experiment_id` and `experiment_variant_id`. Two new built-in attributes exist: `ply_experiments` (a list, replaced by `ply_campaigns` in 6.4.0) and `ply_holdout`.

- `display()` on a `deactivated` presentation opens no screen and returns no error. It does not call `onPresented`. It resolves once with an empty outcome (the presentation, no plan, no error). The SDK records the exposure at that `display()`.
- If the app preloads a `deactivated` presentation and does not call `display()`, call `Purchasely.exposed(presentation, success, error)` once, at the point where the user would have seen the screen. Pass the object that `preload()` returned. Do not call `exposed()` after `display()`: the exposure would count twice. The SDK ignores `exposed()` for other presentation types. Another value than a `preload()` object fails with `ARG_INVALID`.

```javascript
request.preload().then(function(loaded) {
  if (loaded.type === Purchasely.PresentationType.deactivated) {
    // The user reaches the place where the paywall would show.
    Purchasely.exposed(loaded, function() {}, function(error) {
      console.error('exposed failed:', error);
    });
  }
});
```

### CLIENT presentations (6.3.0)

For a presentation of type `Purchasely.PresentationType.client` (Build Your Own Screen), `display()` opens nothing when no custom screen exists, and resolves once. The app shows its own screen. Report it to Purchasely with the object that `preload()` returned:

```javascript
Purchasely.clientPresentationDisplayed(loaded, onOk, onError); // the screen appears
Purchasely.clientPresentationClosed(loaded, onOk, onError);    // the screen goes away
```

Both calls fail with `ARG_INVALID` for a value that `preload()` did not return.

### `supportInvestigation` consent purpose (6.3.0)

`Purchasely.DataProcessingPurpose.supportInvestigation` is the string `'SUPPORT_INVESTIGATION'`. The user objects to user-level support investigations. `allNonEssentials` includes it. On iOS, `allNonEssentials` is now: analytics, identifiedAnalytics, campaigns, personalization, thirdPartyIntegrations, supportInvestigation. It does not include `refundHandling`. iOS consent now follows the Android rules: a revoked `analytics` also revokes `identifiedAnalytics`, and the integration ids (Adjust, AppsFlyer and others) clear only when `thirdPartyIntegrations` is revoked. On Android, to send a refusal that an older SDK stored, call `revokeDataProcessingConsent` again with `allNonEssentials`.

### Platform notes (6.3.0)

- Android: `restoreAllProducts` and `silentRestoreAllProducts` call the `error` callback when Google Play Billing is unavailable. 6.2.0 called `success`. Handle the `error` callback.
- Android: 6.3.0 uses Google Play Billing Library 9.1.0. Do not force Billing 8.3.0.
- Android: the SDK starts only when a screen of the app is open. A start in the background (push, job) waits for the next screen. User attributes and dynamic offerings that you set while the start waits are dropped: set them again after `start()` succeeds.
- iOS: `cordova-ios` 8 uses SwiftPM. A Capacitor app can use SwiftPM or CocoaPods with 6.3.0. From 6.4.0, SwiftPM is required (see [iOS Setup](#ios-setup)).
- The `ply/restore` deeplink (`{your_scheme}://ply/restore`) restores purchases like the paywall Restore button. It works in Full mode only, and needs deeplinks allowed.

### Form listener (6.4.0)

`addFormListener` gives the answers of a form when the user submits it. The guide, with the type of each value, is [`../concepts/forms.md`](../concepts/forms.md).

```javascript
Purchasely.addFormListener(
  function(form) {
    if (form.formId !== 'onboarding_profile') return;
    // form.values: { email: 'a@b.co', newsletter: true, goals: ['run', 'swim'] }
    // form.presentation: the screen that sent the form, or null
    saveProfile(form.values);
  },
  function(error) { console.error('Form listener error:', error); }
);

// Later
Purchasely.removeFormListener();
```

A second call replaces the callback.

### Other changes (6.4.0)

- `Purchasely.Attribute.PIANO_VISITOR_ID` replaces `AT_INTERNET_ID_CLIENT`, which is deprecated and still works.
- `userLogin` with another user while one is logged in logs the first user out and clears their attributes. Set the attributes of the new user after `userLogin`.
- `getBuiltInAttributes()` returns `ply_campaigns`. It no longer returns `ply_experiments` and the four `ply_*campaigns*` display attributes. See [`../concepts/campaigns.md`](../concepts/campaigns.md#the-ply_campaigns-attribute-640).
- The SDK does not save the answers of a screen as user attributes when the user refuses `personalization`.
- iOS: closing a flow sends one `PRESENTATION_CLOSED`, not one for each step. A campaign that an SDK event triggers no longer depends on `analytics`: revoke `campaigns` to stop it.
- `OPTIONS_VALIDATED` has `component_name` in its properties.
- Custom Screens (BYOS) rendered by the app exist on React Native and Flutter only. On Cordova, keep the [CLIENT presentations](#client-presentations-630) calls.

### Other behavior changes

- 6.1.0: a listener that is removed or replaced now closes its Cordova callback, and all listener handles clear when the WebView reloads (`onReset`).
- 6.1.1: native fixes only (iOS 6.1.2, Android 6.1.1), with no JavaScript change.
- 6.3.0: native pins iOS 6.3.0 / Android 6.3.0. New JavaScript API: the status listener, `exposed`, `clientPresentationDisplayed`, `clientPresentationClosed`.
- 6.2.0: every purchase is attributed to the paywall, placement, campaign and A/B test that started it. Audience targeting sees active and expired subscriptions, including web subscriptions.

## Other API

Exported functions that the sections above do not cover. Signatures come from `www/Purchasely.js` at 6.4.0. A callback that is not shown does not exist.

| Function | Notes |
| --- | --- |
| `addEventListener(success, error)` / `removeEventListener()` | SDK events. `addEventsListener` and `removeEventsListener` are deprecated older aliases. |
| `addUserAttributeListener(success, error)` / `removeUserAttributeListener()` | Called when a user attribute changes. |
| `allProducts(success, error)` | All products with their plans. |
| `productWithIdentifier(productId, success)` | One product. No `error` argument. |
| `planWithIdentifier(planId, success)` | One plan. No `error` argument. |
| `isEligibleForIntroOffer(planId, success, error)` | Intro offer eligibility of a plan. |
| `getAnonymousUserId(success, error)` | The anonymous user id. |
| `isAnonymous(success, error)` | `true` before any `userLogin`. |
| `restoreAllProducts(success, error)` | Restore with the SDK UI flow. On Android 6.3.0, `error` is called when Google Play Billing is unavailable. |
| `silentRestoreAllProducts(success, error)` | Restore without UI. Same Android error rule. |
| `userDidConsumeSubscriptionContent()` | Tell the SDK that the user consumed subscription content. |
| `closeAllScreens(success, error)` | Close every displayed Purchasely screen. `closePresentation(success, error)` is a deprecated alias. |
| `removeActionInterceptor(kind, success, error)` | Stop intercepting one `Purchasely.PresentationAction`. |
| `removeAllActionInterceptors(success, error)` | Stop intercepting every action kind. |
| `removeDefaultPresentationDismissHandler()` | Remove the handler set with `setDefaultPresentationDismissHandler`. |
| `setDynamicOffering(reference, planVendorId, offerVendorId, billingPlanType, success, error)` | Force a plan (and an offer) for a reference. `billingPlanType` is `Purchasely.BillingPlanType` (iOS 26.4+, Apple only). |
| `getDynamicOfferings(success, error)` | List the dynamic offerings. |
| `removeDynamicOffering(reference)` / `clearDynamicOfferings()` | Remove one, or all. |
| `getBuiltInAttributes(success, error)` / `getBuiltInAttribute(key, success, error)` | Read the SDK-collected attributes. |
| `clearBuiltInAttributes()` | Clear the built-in attributes. |
| `userAttribute(key, success, error)` / `userAttributes(success, error)` | Read one attribute, or all. |
| `clearUserAttribute(key)` / `clearUserAttributes()` | Clear one attribute, or all. |
| `incrementUserAttribute(key, value)` / `decrementUserAttribute(key, value)` | `value` defaults to `1`. |
| `setUserAttributeWithDate(key, value, processLegalBasis)` | Same shape as the `String`, `Boolean`, `Int` and `Double` setters. |
| `setUserAttributeWithStringArray`, `...IntArray`, `...DoubleArray`, `...BooleanArray` `(key, value, processLegalBasis)` | Array attributes. |
| `setAttribute(attribute, value)` | Set a third-party integration id. `attribute` is a `Purchasely.Attribute` value. |
| `setDebugMode(enabled)` | Turn the SDK debug mode on or off. |
| `setLanguage(language)` | Force the SDK language. |
| `setLogLevel(logLevel)` | `logLevel` is a `Purchasely.LogLevel` value. |
| `setThemeMode(mode)` | Set the theme mode of the screens. |

## Complete Integration Example

```javascript
var app = {
  initialize: function() {
    document.addEventListener('deviceready', this.onDeviceReady.bind(this), false);
  },

  onDeviceReady: function() {
    Purchasely.builder('YOUR_API_KEY')
      .runningMode(Purchasely.RunningMode.full)
      .logLevel(Purchasely.LogLevel.DEBUG)
      .stores([Purchasely.Store.google])
      .allowDeeplink(true)
      .start(function() {
        console.log('Purchasely ready');

        // Set up action interceptors (one per kind)
        Purchasely.interceptAction(Purchasely.PresentationAction.login, function(info, parameters) {
          return new Promise(function(resolve) {
            app.showLogin(function(userId) {
              if (userId) {
                Purchasely.userLogin(userId);
                resolve(Purchasely.InterceptResult.success);
              } else {
                resolve(Purchasely.InterceptResult.failed);
              }
            });
          });
        });
      }, function(error) {
        console.error('Purchasely failed:', error);
      });
  },

  showPaywall: function() {
    Purchasely.presentation.placement('ONBOARDING').build().display()
      .then(function(outcome) {
        console.log('Result:', outcome.purchaseResult);
      })
      .catch(function(error) {
        console.error('Presentation error:', error);
      });
  },

  showLogin: function(callback) {
    // Your login logic here
    var userId = prompt('Enter user ID:');
    callback(userId);
  }
};

app.initialize();
```
