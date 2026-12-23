<!-- Part of the purchasely-integrate skill. Read SKILL.md first. -->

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

`info` is a `PLYInterceptorInfo` (renamed from v5 `PLYPresentationInfo`): `info.presentation?.screenId`, `?.placementId`, `?.audienceId`, `?.abTestId`, `info.contentId`, `info.controller`.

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
