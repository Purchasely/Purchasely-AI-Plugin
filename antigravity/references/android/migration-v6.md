# Android SDK v5.x -> v6 Migration

This guide is Android-only. Do not apply it to iOS, React Native, Flutter, or Cordova until their v6 migrations are ready.

To recognize legacy v5 code in a project before rewriting it, see [v5-api-reference.md](v5-api-reference.md) — a compact snapshot of the v5 public API with a `-> v6` pointer for each entry.

## Build And Dependency Changes

Pin every native Android Purchasely artifact to `6.4.0` (latest stable; the v6 chronology was `rc.1` → `rc.2` → `rc.3` → `6.0.1` → … → `6.2.0` → `6.2.1` → `6.3.0` → `6.4.0`; no `6.0.0` tag was ever cut):

```kotlin
implementation("io.purchasely:core:6.4.0")
implementation("io.purchasely:google-play:6.4.0")      // Google Play
implementation("io.purchasely:player:6.4.0")           // optional video support
// alternative stores (only if used):
implementation("io.purchasely:huawei-services:6.4.0")  // Huawei AppGallery
implementation("io.purchasely:amazon:6.4.0")           // Amazon Appstore
```

`io.purchasely:core` is a **fat AAR** — internal modules (`:common`, `:network`, `:storage`, …) are fused into it, so there are no separate Maven coordinates to add for them and their `io.purchasely.*` FQNs are unaffected. There is **no** `presentation-compose` artifact and no Compose composable (a Compose renderer is in active development for a future release). For Compose embedding today, wrap the Android `View` from `buildView(...)` in an `AndroidView`.

`io.purchasely:core` bundles a `lint.jar` (an internal `:core-lint` module) — it runs automatically for any consumer and flags missing `context()` / `apiKey()` in the DSL/Builder, and `runningMode(PLYRunningMode.Full)` configured without `stores(...)`.

If `6.4.0` is only installed on the developer machine, add `mavenLocal()` in `dependencyResolutionManagement.repositories` before `google()` and `mavenCentral()`.

SDK v6 uses the modern Android toolchain: Gradle **≥ 9.3** (floor; the SDK's own dev wrapper runs 9.6.1), AGP **9.0.1**, Kotlin **2.3.21** (K2 compiler — fixes issues present in the 2.2.x line used by early v6 release candidates), JDK 17 to build, `minSdk 23`, `compileSdk 36`, `targetSdk 35`.

The reified entry points `interceptAction<T> { … }` / `removeActionInterceptor<T>()` are `inline` **member functions of `Purchasely`** (since `6.0.0-rc.3`) targeting JVM 11 — no separate import beyond `io.purchasely.ext.Purchasely` is needed. Compile your Kotlin module with `jvmTarget = 11`, or use the `Class`-based overload.

> If you integrated against `6.0.0-rc.1` or `6.0.0-rc.2`, `interceptAction<T>` / `removeActionInterceptor<T>()` were **top-level extension functions** requiring `import io.purchasely.ext.interceptAction`. Remove that now-dead import when you upgrade to `6.0.1` — the member-function form resolves without it.

With AGP 9, remove the explicit `org.jetbrains.kotlin.android` plugin; AGP provides Android Kotlin support directly. Keep specialized Kotlin plugins such as Compose or Serialization when the app uses them. Also remove `android { kotlinOptions { ... } }` once `kotlin-android` is gone.

Google Play Billing resolves to v9.1.0 through Purchasely Google Play (`6.2.x` used 8.3.0). If the app directly uses BillingClient, update direct Billing dependencies to `com.android.billingclient:billing:9.1.0`, migrate `queryProductDetailsAsync` to read `queryResult.productDetailsList`, and remove the APIs that Billing 9 removed (`SkuDetails`, `SkuDetailsParams`, `BillingClient.SkuType`, `QueryPurchaseHistoryParams`). Do not force Billing `8.3.0` with `6.3.0`.

## Initialization

> **⚠️ The default running mode changed from `Full` (v5) to `Observer` (v6).** This is silent — your code keeps compiling, but the SDK stops validating purchases. If your app relies on Purchasely to process and validate purchases, set `runningMode(PLYRunningMode.Full)` explicitly.
>
> **Behavioral consequence — no auto-close.** In Observer mode, presentations **no longer auto-close** after a purchase or restore. In v5, the implicit `Full` default auto-appended a `close_all` action after `purchase` / `restore`. If your app relied on auto-close, set `runningMode(PLYRunningMode.Full)`, or close the presentation yourself in the outcome callback.
>
> When `Full` is not set, the SDK logs a DEBUG message at `build()` time.

```kotlin
// V5 — running mode was implicitly Full (auto-closed after purchase)
Purchasely.Builder(this).apiKey(apiKey).stores(listOf(GoogleStore())).build().start()

// V6 default is Observer — stays open after purchase, no validation
Purchasely { context(application); apiKey(apiKey); stores(listOf(GoogleStore())) }

// V6 — same behavior as v5 (validation + auto-close)
Purchasely { context(application); apiKey(apiKey); stores(listOf(GoogleStore())); runningMode(PLYRunningMode.Full) }
```

Preferred for Kotlin projects:

```kotlin
Purchasely {
    context(application)
    apiKey(apiKey)
    stores(listOf(GoogleStore()))
    runningMode(PLYRunningMode.Full)  // default is Observer
    themeMode(...)                    // optional, since 6.0.1 — system/light/dark (parity with iOS)
    logLevel(LogLevel.DEBUG)
    logcatEnabled(true)               // optional, independent of logLevel
    allowDeeplink(true)
    allowCampaigns(true)
    onInitialized { error ->
        if (error == null) {
            // configured
        }
    }
}
```

Java projects, or Kotlin call sites that must stay fluent:

```kotlin
Purchasely.Builder(applicationContext)
    .apiKey(apiKey)
    .stores(listOf(GoogleStore()))
    .runningMode(PLYRunningMode.Full)
    .themeMode(...)                  // optional, since 6.0.1 — system/light/dark (parity with iOS)
    .logLevel(LogLevel.DEBUG)
    .logcatEnabled(true)
    .allowDeeplink(true)
    .allowCampaigns(true)
    .handleDeeplink(intent.data)      // optional cold-start deeplink
    .build()
    .start { error -> }
```

Changes that apply to both init paths:
- `PLYRunningMode.PaywallObserver` -> `PLYRunningMode.Observer`.
- Default running mode is now `Observer`; set `PLYRunningMode.Full` explicitly when Purchasely must validate purchases.
- `start { isConfigured, error -> }` -> `start { error -> }` (single nullable `PLYError`).
- `readyToOpenDeeplink(...)` -> `allowDeeplink(...)` (now defaults to `true`).
- `Purchasely.readyToOpenDeeplink` -> `Purchasely.allowDeeplink`.
- `Purchasely.isDeeplinkHandled(uri, activity)` -> `Purchasely.handleDeeplink(uri, activity)`.
- Campaign display is controlled separately with `allowCampaigns`.

### apiKey validation

The SDK validates `apiKey` at `start()`. When null/blank, the callback fires with `PLYError.Configuration` ("API key not set") and the SDK stays inert (no crash). Ensure a dynamically sourced key is non-blank before `start()`.

### Storeless start

Starting without any store is a first-class path: screens, analytics, campaigns, deeplinks and user attributes all work. In Full mode, purchase APIs return `PLYError.NoStoreConfigured` when no store is configured.

> If you previously caught `PLYError.Unknown` with message `"No store found"`, switch to matching `PLYError.NoStoreConfigured`.

### Logging

- Custom loggers now receive **all** log messages regardless of `logLevel`.
- New flag `Purchasely.logcatEnabled` controls Logcat output independently; set it at init with `.logcatEnabled(false)`.

## Presentation API

Presentation types moved from `io.purchasely.ext` to `io.purchasely.ext.presentation`:

```kotlin
import io.purchasely.ext.presentation.PLYPresentation
import io.purchasely.ext.presentation.PLYPresentationAction
import io.purchasely.ext.presentation.PLYPresentationState
import io.purchasely.ext.presentation.PLYPresentationType
import io.purchasely.ext.presentation.PLYPurchaseResult
import io.purchasely.ext.presentation.preload
```

Replace `Purchasely.fetchPresentation(...)` and `PLYPresentationProperties` with the builder DSL:

```kotlin
val presentation = PLYPresentation {
    placementId("onboarding")          // required unless screenId is set
    screenId("screen_abc123")          // optional, direct Screen lookup
    contentId("article_42")            // optional
    backgroundColor(0xFF101820.toInt())
    progressColor(0xFFFFC857.toInt())
    displayCloseButton(true)
    displayBackButton(true)
    onPresented { loaded, error -> }
    onCloseRequested { }
    onDismissed { outcome -> }
}.preload()

when (presentation.type) {
    // DEACTIVATED (6.3.0): display() opens nothing, returns one empty outcome and records the exposure.
    // For an inline view that you do not display, call presentation.exposed() instead.
    PLYPresentationType.CLIENT -> showClientScreen(presentation)
    else -> presentation.display(activity) { outcome ->
        when (outcome.purchaseResult) {
            PLYPurchaseResult.PURCHASED -> refreshAccess()
            PLYPurchaseResult.RESTORED -> refreshAccess()
            PLYPurchaseResult.CANCELLED, null -> Unit
        }
    }
}
```

> `flowId`, `productId` and `planId` are **no longer** exposed on the public builder. Remove any `flowId(...)` / `productId(...)` / `planId(...)` builder calls. To display a Flow, use its deeplink `app_scheme://ply/flows/FLOW_ID`. `flowId` remains read-only on the loaded `PLYPresentation`.

Other Presentation changes:
- `PLYPresentation.id` -> `screenId`. `toMap()["id"]` -> `toMap()["screenId"]`.
- `screenId` is the canonical Android public name; do not rename Android code to `presentationId`.
- `onClose` -> `onCloseRequested` (fires on close *request*; the dismissal outcome arrives via `onDismissed` / the `display` result / `PLYPresentationState.Dismissed`).
- `display` callbacks now receive `PLYPresentationOutcome`.
- `PLYProductViewResult` is replaced by `PLYPurchaseResult` inside `outcome.purchaseResult`.
- `buildView(context, callback)` also receives `PLYPresentationOutcome`.
- `presentationView(...)` is removed. Use `PLYPresentation { ... }.preload { loaded, error -> loaded?.buildView(context) }`.

### `PLYPresentationOutcome` structure

```kotlin
data class PLYPresentationOutcome(
    val presentation: PLYPresentation?,
    val purchaseResult: PLYPurchaseResult?,   // PURCHASED / RESTORED / CANCELLED / null
    val plan: PLYPlan?,
    val closeReason: PLYCloseReason? = null,
    val error: PLYError? = null,
)
```

### `display()` is non-suspend and returns a session

`display(context)` / `display(context, transition)` are **non-suspend** (Java-callable). Each overload returns a `PLYPresentationSession` you can `await()`:

```kotlin
lifecycleScope.launch {
    try {
        val outcome = presentation.display(activity).await()
        // react to outcome.purchaseResult / outcome.plan / outcome.closeReason
    } catch (e: PLYError) {
        // failed to launch or render
    }
}
```

### Preload early, display later (no extra network call)

```kotlin
var loaded: PLYPresentation? = null

lifecycleScope.launch {
    loaded = PLYPresentation { placementId("onboarding") }.preload()
}

button.setOnClickListener { loaded?.display(context) }
```

### Prepared display helper

```kotlin
PLYPresentation { placementId("onboarding") }.display(
    context = activity,
    presentation = { loaded ->
        // Loaded and display triggered.
    },
    callback = { outcome ->
        // Final dismissal.
    }
)
```

`display(context) { outcome }` fires on final dismissal.

### Observable state

Every Builder/Prepared/Loaded Presentation exposes `state: StateFlow<PLYPresentationState>`:

```kotlin
prepared.state.collect { state ->
    when (state) {
        PLYPresentationState.Idle -> Unit
        PLYPresentationState.Loading -> showLoading()
        PLYPresentationState.Loaded -> hideLoading()
        PLYPresentationState.Displayed -> Unit
        is PLYPresentationState.Dismissed -> handle(state.outcome)
        is PLYPresentationState.Error -> showError(state.error)
    }
}
```

### Embedded Compose

There is **no** `presentation-compose` artifact and **no** `PLYPresentationView` composable. `buildView(...)` returns a `PLYPresentationView?` (an Android `View`). Wrap it in an `AndroidView`:

```kotlin
AndroidView(factory = { context ->
    loaded.buildView(context) { outcome -> } ?: FrameLayout(context)
})
```

## Action Interceptor

The global `setPaywallActionsInterceptor` API was removed. Use typed interceptors:

```kotlin
import io.purchasely.ext.PLYInterceptResult
import io.purchasely.ext.presentation.PLYPresentationAction

Purchasely.interceptAction<PLYPresentationAction.Login> { _, _ ->
    showLogin()
    PLYInterceptResult.SUCCESS
}

Purchasely.interceptAction<PLYPresentationAction.Purchase> { info, action ->
    if (observerMode) {
        launchBilling(info?.activity, action.plan.store_product_id, action.subscriptionOffer?.offerToken)
        PLYInterceptResult.SUCCESS
    } else {
        PLYInterceptResult.NOT_HANDLED
    }
}
```

The reified lambda above is `suspend` (return the result directly). If your Kotlin call site is
**not** a coroutine, use the `Class`-based overload — select it with `::class.java` and return the
result later via the `result` lambda (call it exactly once):

```kotlin
Purchasely.interceptAction(PLYPresentationAction.Purchase::class.java) { info, action, result ->
    val purchase = action as PLYPresentationAction.Purchase   // not cast for you here
    result(PLYInterceptResult.NOT_HANDLED)   // may be deferred after async work
}
```

Java callers cannot use the reified `interceptAction<T>`. Use the same `Class`-based overload, cast the action, and resolve with `result.invoke(...)`:

```java
Purchasely.interceptAction(PLYPresentationAction.Purchase.class, (info, action, result) -> {
    PLYPresentationAction.Purchase purchase = (PLYPresentationAction.Purchase) action;
    // use purchase.getPlan(), purchase.getSubscriptionOffer(), purchase.getOffer()
    result.invoke(PLYInterceptResult.NOT_HANDLED);
});
```

Java callers must use the concrete nested type names (`PLYPresentationBase.Loaded`, `PLYPresentationBase.Builder`, `PLYPresentationBase.Prepared`) — the Kotlin typealiases (`PLYPresentation`, …) are not visible in Java.

Result mapping:
- Old `processAction(false)` meaning "app handled it" -> `PLYInterceptResult.SUCCESS`.
- Old `processAction(true)` meaning "let SDK continue" -> `PLYInterceptResult.NOT_HANDLED`.
- New failure path -> `PLYInterceptResult.FAILED`.

`PLYPresentationAction` is now a sealed class. Replace enum constants and `PLYPresentationActionParameters` with typed action data:

| v5 (enum) | v6 (sealed) | Parameters |
| --- | --- | --- |
| `PLYPresentationAction.PURCHASE` | `PLYPresentationAction.Purchase` | `plan`, `subscriptionOffer`, `offer` |
| `PLYPresentationAction.RESTORE` | `PLYPresentationAction.Restore` | — |
| `PLYPresentationAction.LOGIN` | `PLYPresentationAction.Login` | — |
| `PLYPresentationAction.CLOSE` | `PLYPresentationAction.Close` | `closeReason` |
| `PLYPresentationAction.CLOSE_ALL` | `PLYPresentationAction.CloseAll` | `closeReason` |
| `PLYPresentationAction.NAVIGATE` | `PLYPresentationAction.Navigate` | `url`, `title` |
| `PLYPresentationAction.OPEN_PRESENTATION` | `PLYPresentationAction.OpenPresentation` | `presentationId` |
| `PLYPresentationAction.OPEN_PLACEMENT` | `PLYPresentationAction.OpenPlacement` | `placementId` |
| `PLYPresentationAction.PROMO_CODE` | `PLYPresentationAction.PromoCode` | — |
| `PLYPresentationAction.WEB_CHECKOUT` | `PLYPresentationAction.WebCheckout` | `url`, `clientReferenceId`, … |

Parameters that were on `PLYPresentationActionParameters` are now fields on each action subclass (e.g. `purchase.plan`, `purchase.subscriptionOffer`, `purchase.offer`).

Remove interceptors by type or all at once:

```kotlin
Purchasely.removeActionInterceptor<PLYPresentationAction.Purchase>() // Kotlin, typed
Purchasely.removeAllActionInterceptors()
```

```java
Purchasely.removeActionInterceptor(PLYPresentationAction.Purchase.class); // Java
Purchasely.removeAllActionInterceptors();
```

## `PLYUIHandler` — custom alert dialogs must dismiss the alert

The signature of `PLYUIHandler.onAlert` is unchanged, but the contract is now enforced: an implementation that displays its own dialogs must end **every** branch with `proceed()` (the SDK displays its dialog and dismisses the alert) or `alert.onDismiss()` (the alert is dismissed with no SDK dialog).

In v6 every paywall action goes through a single queue, and the action that raised the alert — a purchase, a restore, a plan change — stays open until the alert is dismissed. A branch that calls neither leaves it pending: the Screen remains displayed and stops reacting to taps, close button included. Early v5 releases did not wait for that dismissal, so the missing call went unnoticed.

```kotlin
Purchasely.uiHandler = object : PLYUIHandler {
    override fun onAlert(alert: PLYAlertMessage, purchaselyView: View, activity: Activity?, proceed: () -> Unit) {
        val context = activity ?: return alert.onDismiss() // no activity: the SDK cannot show a dialog either, so release the action
        showMyDialog(context, alert.getTitleContent(), alert.getContentMessage()) {
            alert.onDismiss() // dismisses the alert once your dialog is closed, no SDK dialog
        }
    }
}
```

`onDismiss()` is declared on the `PLYAlertMessage` base class, so it covers every alert type without a `when` branch. Call it **after** your dialog is closed, not before: on a success alert the SDK resumes the flow and closes the Screen. Never call both `proceed()` and `onDismiss()` for the same alert. See [api-reference.md](api-reference.md) § UI Handler — Alerts.

## Observer-mode bridge: callback -> suspend

```kotlin
private var pendingResult: ((PLYInterceptResult) -> Unit)? = null

Purchasely.interceptAction<PLYPresentationAction.Purchase> { info, purchase ->
    if (!observerMode) return@interceptAction PLYInterceptResult.NOT_HANDLED
    awaitPendingResult { resolve ->
        pendingResult = resolve
        scope.launch {
            purchaseRequests.emit(
                PurchaseRequest(info?.activity, purchase.plan.store_product_id, purchase.subscriptionOffer?.offerToken)
            )
        }
    }
}

private suspend fun awaitPendingResult(
    register: ((PLYInterceptResult) -> Unit) -> Unit
): PLYInterceptResult = suspendCancellableCoroutine { continuation ->
    pendingResult?.invoke(PLYInterceptResult.NOT_HANDLED)
    val cb: (PLYInterceptResult) -> Unit = { if (continuation.isActive) continuation.resume(it) }
    register(cb)
    continuation.invokeOnCancellation { if (pendingResult === cb) pendingResult = null }
}
```

Resolve `pendingResult` with `SUCCESS`, `NOT_HANDLED`, or `FAILED` when the native billing flow returns. In `close()` / `restart()`, invoke any outstanding `pendingResult` with `NOT_HANDLED` before calling `Purchasely.removeAllActionInterceptors()`.

## Deeplinks

| v5 | v6 |
| --- | --- |
| `isDeeplinkHandled(uri, activity)` | `handleDeeplink(uri, activity)` |
| `readyToOpenDeeplink` | `allowDeeplink` (now defaults to `true`) |
| `Builder().readyToOpenDeeplink(...)` | `Builder().allowDeeplink(...)` |

**Automatic interception (zero code).** The SDK reads the foreground activity's intent on create and resume and routes its own URIs to the deeplink handler. You no longer need to call `handleDeeplink(uri)` yourself — existing manual calls keep working and are deduped. Opt out with `.automaticDeeplinkHandling(false)`.

```kotlin
// V5 — manual call required
override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    Purchasely.handleDeeplink(intent.data) // ← no longer needed in v6
}
```

**Cold start.** Pass the launch deeplink to the builder: `.handleDeeplink(intent.data)`.

> **Pitfall — `singleTask` / `singleTop` activities.** When the deeplink arrives in `onNewIntent` and you do not call `setIntent(intent)`, the URI is hidden from auto-interception. Call `setIntent(intent)` or keep the manual `handleDeeplink` call:
>
> ```kotlin
> override fun onNewIntent(intent: Intent) {
>     super.onNewIntent(intent)
>     setIntent(intent) // required for auto-interception
> }
> ```

`allowDeeplink` defaults to `true` in v6 (was `false`). Preview deeplinks (`?preview=1`) always display, bypassing the flag. `allowDeeplink` and `allowCampaigns` are independent (default `true`):

```kotlin
Purchasely.allowDeeplink = true     // deeplink presentations
Purchasely.allowCampaigns = false   // campaigns stay queued (e.g. during onboarding)
Purchasely.allowCampaigns = true    // queued campaigns display immediately
```

## synchronize() now accepts callbacks (Observer mode)

`Purchasely.synchronize()` gains optional callbacks and refreshes the subscriptions cache before firing `onSuccess`. Both default to `null`, so existing fire-and-forget calls keep working.

```kotlin
// Fire-and-forget (still valid)
Purchasely.synchronize()

// With callbacks (new in v6)
Purchasely.synchronize(
    onSuccess = { plan -> /* plan is the validated PLYPlan or null; refresh UI */ },
    onError = { error -> /* surface failure */ }
)
```

> Resolving a `.purchase` / `.restore` interceptor with `PLYInterceptResult.SUCCESS` **auto-synchronizes** the receipt — do not call `Purchasely.synchronize()` from inside the interceptor. Reserve manual `synchronize()` calls for transactions processed **outside** the interceptor flow (a "Restore Purchases" button, a client-side presentation with its own purchase button).

## User Attributes

User attribute mutation methods now return `Deferred<Boolean>`:

```kotlin
Purchasely.setUserAttribute("favorite_spirit", "gin")
val success = Purchasely.incrementUserAttribute("cocktails_viewed").await()
```

Affected: `setUserAttribute(s)`, `clearUserAttribute(s)`, `incrementUserAttribute`, `decrementUserAttribute`. The internal `PLYUserAttributeManager` was removed (managed by `PLYUserDataStorage`).

## Removed APIs

Remove or replace:
- `Purchasely.setPaywallActionsInterceptor(...)` -> per-action `interceptAction<T>` / `interceptAction(Class, …)`.
- `PLYPresentationInfo` -> `PLYInterceptorInfo`.
- `PLYPresentationActionParameters` -> parameters on each action subclass.
- `PLYPaywallActionHandler`, `PLYCompletionHandler`, `PLYPaywallActionListener`, `PLYProcessActionListener`.
- `Purchasely.fetchPresentation(...)` -> `PLYPresentation { … }.preload()`.
- `Purchasely.presentationView(...)` -> `loaded.buildView(context) { outcome -> }`.
- `PLYPresentationProperties`.
- `PLYProductViewResult` -> `PLYPurchaseResult` (inside `PLYPresentationOutcome`).
- `Purchasely.purchaseHistory()` -> `Purchasely.userSubscriptionsHistory()` (suspend, backend).
- `Purchasely.isPastSubscriber()` -> derive from `userSubscriptionsHistory()`.

### Subscription list & cancellation survey UI removed

`Purchasely.subscriptionsFragment()`, all `PLYSubscriptions*` / `PLYSubscriptionDetail*` / `PLYSubscriptionCancellation*` fragments/views, the deeplinks `ply/subscriptions` and `ply/cancellation_survey[/PRODUCT_VENDOR_ID]`, and their `PLYEvent` subclasses (`SubscriptionListViewed`, `SubscriptionDetailsViewed`, `SubscriptionPlanTapped`, `SubscriptionCancelTapped`, `CancellationReasonPublished`) were removed. Build your own UI from `Purchasely.userSubscriptions { … }` / `Purchasely.userSubscriptionsHistory { … }`.

`Purchasely.displaySubscriptionCancellationInstruction()` is **also removed**, dropped between `6.0.0-rc.2` and `6.0.0-rc.3`. It is not called out in the upstream `MIGRATION_V6.md` — this plugin is currently the only documentation flagging the removal. There is no `presentSubscriptions()` on Android (that name belongs to React Native / Cordova, not native Android).

### Plan offers — `intro*` / `INTRO_*` / `TRIAL_*` removed

All `intro*` / `introductory*` methods and `INTRO_*` / `TRIAL_*` tags were removed in favor of unified `offer*` / `OFFER_*` equivalents (direct renames, identical behavior):

| Removed (v5) | Replacement (v6) |
| --- | --- |
| `hasIntroductoryPrice()` | `hasOfferPrice()` |
| `isEligibleToIntroOffer()` | `isEligibleToOffer()` |
| `localizedIntroductoryPrice()` | `localizedOfferPrice()` |
| `PLYPlanTags.INTRO_PRICE` / `PLYPlanTags.TRIAL_PRICE` | `PLYPlanTags.OFFER_PRICE` |

## Upgrading from 6.0.x / 6.1.x to 6.2.0

6.2.0 has four source-compatibility changes. Binary behavior is otherwise additive.

- `PLYEvent` has a new subclass. A `when (event)` on `PLYEvent` without an `else` branch no longer compiles: add an `else` branch.
- `StoreType.WEB_CHECKOUT_STRIPE` is renamed `StoreType.STRIPE`.
- `PLYPurchaseResponse.expiredSubscriptions` is now `List<PLYSubscription>?`. `null` means the answer says nothing about expired subscriptions.
- A paywall fetch without an API key now fails with `PLYError.Configuration` (was `PLYError.Network`). The SDK sends no request.

## Upgrading to 6.3.0

6.3.0 adds the subscription status listener, the `ply/restore` deeplink and the campaign experiment events. It moves Google Play Billing to 9.1.0 and has three source-compatibility changes (new subclasses of `PLYEvent`, `PLYDeepLink` and `PLYDataProcessingPurpose`, and `PLYTransition.backgroundColors?.color()` removed). The SDK also starts only when a screen of the app is open. See [api-reference.md](api-reference.md) (sections "What `6.3.0` adds" and "Source-compatibility changes in `6.3.0`") and [initialization.md](initialization.md).

## Upgrading to 6.4.0

6.4.0 has no source-compatibility change. It adds forms (`Purchasely.formListener`) and the `ply_campaigns` built-in attribute. One change can need code: **set the attributes of a new user after `userLogin`, not before**, because a login over another logged-in user now clears the attributes. See [api-reference.md](api-reference.md) (section "What `6.4.0` adds").

## Verification Checklist

Mechanical, in order:

1. **Dependencies** pinned to `6.4.0`; no `presentation-compose` artifact; alt-store artifacts use `huawei-services` / `amazon`.
2. **Toolchain**: Gradle ≥ 9.3, AGP 9.0.1, Kotlin 2.3.21, JDK 17 to build, `minSdk 23`, `compileSdk 36`, `targetSdk 35`; `org.jetbrains.kotlin.android` plugin and `kotlinOptions {}` removed under AGP 9; Kotlin module on `jvmTarget = 11` (or interceptors use the `Class`-based overload).
3. **Init**: `runningMode(PLYRunningMode.Full)` set if the app needs purchase validation / auto-close; `PaywallObserver` -> `Observer`; init callback is `start { error -> }`.
4. **Imports** moved to `io.purchasely.ext.presentation.*`.
5. **Builder** has no `flowId(...)` / `productId(...)` / `planId(...)`; Flows shown via `app_scheme://ply/flows/FLOW_ID`.
6. **Interceptor**: `setPaywallActionsInterceptor` replaced by typed `interceptAction` (Kotlin reified or Java `Class`-based); `PLYPresentationAction` enum constants -> sealed subclasses; `PLYPresentationInfo` -> `PLYInterceptorInfo`.
7. **Outcome**: callbacks read `PLYPresentationOutcome`; `PLYProductViewResult` -> `PLYPurchaseResult`; StateFlow handles `is PLYPresentationState.Dismissed`.
8. **Deeplinks**: redundant `handleDeeplink(intent.data)` removed (auto-intercepted) unless on `singleTask`/`singleTop` without `setIntent(intent)`. `ply/restore` (6.3.0+) restores purchases in Full mode; the `when (deeplink)` blocks of the app need an `else` branch for `PLYDeepLink.Restore`.
9. **Offers**: `intro*` / `INTRO_*` / `TRIAL_*` -> `offer*` / `OFFER_*`.
10. **Removed UI**: `subscriptionsFragment()`, `purchaseHistory()`, `isPastSubscriber()` replaced.
11. **UI handler**: if `PLYUIHandler.onAlert` displays custom dialogs, every branch ends with `proceed()` or `alert.onDismiss()` — otherwise the Screen stays displayed and unresponsive.

Build and test:

```bash
./gradlew :app:assembleDebug
./gradlew :app:testDebugUnitTest
```

Search must return no v5-only API usages in app source/tests:

```bash
rg "readyToOpenDeeplink|isDeeplinkHandled|PLYPresentationProperties|PLYPresentationActionParameters|PLYPresentationInfo|PLYProductViewResult|fetchPresentation|presentationView|setPaywallActionsInterceptor|PaywallObserver|presentation-compose|PLYPresentationView|subscriptionsFragment|purchaseHistory|isPastSubscriber|hasIntroductoryPrice|isEligibleToIntroOffer|localizedIntroductoryPrice|INTRO_PRICE|TRIAL_PRICE" android/app/src
```

Also confirm the builder DSL contains no `flowId(`, `productId(`, or `planId(` calls. Legacy identifiers such as `setPaywallActionsInterceptor` and `PaywallObserver` may remain in migration notes only because those are the names being replaced.

Then manually verify:

1. The init callback receives `null` error.
2. A placement-based presentation displays; a direct `screenId` presentation displays.
3. `onPresented`, `onCloseRequested` and the final `display` / `onDismissed` outcome fire in the expected order.
4. In Observer mode, purchase and restore paths resolve `PLYInterceptResult` exactly once.
5. In Full mode, purchases validate and screens auto-close after purchase.
