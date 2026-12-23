# Android Initialization

Native Android SDK v6 initializes with the Kotlin DSL (`Purchasely { … }`, recommended) or the fluent `Purchasely.Builder` (the only form Java callers can use). Both share one internal initialization and behave identically.

## Dependencies

```kotlin
dependencies {
    implementation("io.purchasely:core:6.4.0")
    implementation("io.purchasely:google-play:6.4.0")        // Google Play
    implementation("io.purchasely:player:6.4.0")             // optional video support
    // alternative stores:
    implementation("io.purchasely:huawei-services:6.4.0")    // Huawei AppGallery
    implementation("io.purchasely:amazon:6.4.0")             // Amazon Appstore
}
```

`io.purchasely:core` is published as a **fat AAR** — internal modules (`:common`, `:network`, `:storage`, …) are fused into it. There are no separate Maven coordinates for them, and their `io.purchasely.*` FQNs are stable across the fusion. There is **no** `presentation-compose` artifact and no Compose composable today; a Compose renderer is in active development for a future release. For Compose embedding now, wrap the Android `View` from `buildView(...)` in an `AndroidView` (see [common-patterns.md](common-patterns.md)).

`io.purchasely:core` also bundles a **lint.jar** (from an internal `:core-lint` module), so its checks run automatically for any consumer — no separate lint dependency to add. It flags: `context()` / `apiKey()` missing from the DSL/Builder, and `runningMode(PLYRunningMode.Full)` configured with no `stores(...)`.

## Toolchain

| Requirement | Version |
|-------------|---------|
| Gradle | ≥ 9.3 (floor; the SDK's own dev wrapper runs 9.6.1) |
| AGP | 9.0.1 |
| Kotlin | **2.3.21** (K2 compiler; fixes issues present in the 2.2.x line used by early v6 release candidates) |
| JDK (to build) | 17 |
| `minSdk` | 23 |
| `compileSdk` | 36 |
| `targetSdk` | 35 |
| Google Play Billing | 9.1.0 since `6.3.0` (via `io.purchasely:google-play`; `6.2.x` used 8.3.0) |

> **Google Play Billing 9 (6.3.0).** Gradle resolves the app to Billing `9.1.0`. Do not call the APIs that Billing 9 removed: `SkuDetails`, `SkuDetailsParams`, `BillingClient.SkuType` and `QueryPurchaseHistoryParams`. Do not force Billing `8.3.0` with `6.3.0` or later. `6.2.1` (network-change fix) needs the `ACCESS_NETWORK_STATE` permission and API 24+.

The reified entry points `interceptAction<T> { … }` / `removeActionInterceptor<T>()` are `inline` **member functions of `Purchasely`** (since `6.0.0-rc.3`) targeting JVM 11 — no separate import beyond `io.purchasely.ext.Purchasely` is needed. Compile your Kotlin module with `jvmTarget = 11`, or use the `Class`-based overload. With AGP 9, remove the explicit `org.jetbrains.kotlin.android` plugin and the `android { kotlinOptions { … } }` block (AGP provides Android Kotlin support directly).

> Before `6.0.0-rc.3`, `interceptAction<T>` / `removeActionInterceptor<T>()` were **top-level extension functions** requiring `import io.purchasely.ext.interceptAction`. If you integrated against `rc.1` or `rc.2`, remove that now-dead import when you upgrade — the member-function form resolves without it.

## When the SDK starts (6.3.0)

From `6.3.0` the SDK starts only when a screen of the app is open. A start from the background (a push, a job) waits for the next screen.

- User attributes and dynamic offerings that the app sets while the start waits are dropped. Set them again after `start()` succeeds.
- `APP_STARTED` is sent only after a successful start. The session count can be lower than before.
- Do not read the SDK as ready before the `onInitialized` / `start { error -> }` callback returns a `null` error.

## Default running mode is `Observer` ⚠️

> **The default `runningMode` changed from `Full` (v5) to `Observer` (v6).** This change is silent — code keeps compiling, but the SDK stops validating purchases. If your app relies on Purchasely to process and validate purchases, set `runningMode(PLYRunningMode.Full)` explicitly.
>
> **Behavioral consequence — no auto-close.** In Observer mode, presentations **no longer auto-close** after a purchase or restore. In v5, the implicit `Full` default auto-appended a `close_all` action after `purchase` / `restore`. If your app relied on auto-close, set `runningMode(PLYRunningMode.Full)` or close the presentation yourself in the outcome callback.
>
> When `Full` is not set, the SDK logs a DEBUG message at `build()` time reminding you of the change.

## Kotlin DSL (recommended)

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()

        Purchasely {
            context(this@App)
            apiKey("YOUR_API_KEY")
            userId("user-123")               // optional
            stores(listOf(GoogleStore()))
            runningMode(PLYRunningMode.Full)  // default is Observer
            themeMode(...)                    // optional, since 6.0.1 — system/light/dark (parity with iOS)
            logLevel(LogLevel.DEBUG)
            logcatEnabled(true)               // optional, independent of logLevel
            allowDeeplink(true)
            allowCampaigns(true)
            onInitialized { error ->
                if (error == null) {
                    // SDK ready
                }
            }
        }
    }
}
```

`context` and `apiKey` are mandatory; every setting is a method-style setter. Custom Lint checks (`PurchaselyMissingContext`, `PurchaselyMissingApiKey`, `PurchaselyFullModeWithoutStores`) flag common mistakes in the editor.

## Fluent Builder (Java + Kotlin)

Use this from Java, or when a Kotlin call site cannot use the DSL.

```kotlin
Purchasely.Builder(applicationContext)
    .apiKey("YOUR_API_KEY")
    .userId("user-123")
    .stores(listOf(GoogleStore()))
    .runningMode(PLYRunningMode.Full)
    .themeMode(...)                    // optional, since 6.0.1 — system/light/dark (parity with iOS)
    .logLevel(LogLevel.DEBUG)
    .logcatEnabled(true)
    .allowDeeplink(true)
    .allowCampaigns(true)
    .handleDeeplink(intent.data)       // optional cold-start deeplink
    .build()
    .start { error ->
        if (error == null) {
            // SDK ready
        }
    }
```

The init callback is now `{ error -> }` (single nullable `PLYError`); the v5 `{ isConfigured, error -> }` two-argument form was removed. `themeMode(...)` is settable on **both** the DSL and the fluent Builder since `6.0.1`, matching the iOS `themeMode(_:)` chain modifier.

## Optional settings added in 6.1.0

Available on both the DSL and the fluent `Purchasely.Builder`. Native Android SDK 6.1.0+ (the dependency block above already uses 6.4.0).

| Setting | Notes |
|---------|-------|
| `anonymousUserId(id, override = false)` | `id` is a `java.util.UUID`. The SDK keeps an anonymous id already on the device unless `override = true`. It stores an id you pass in uppercase and a generated id in lowercase: compare case-insensitively. See [`../concepts/user-identity.md`](../concepts/user-identity.md) |
| `proxy(api)` | For a region where `api.purchasely.io` is unreachable. `api` is an `https` base URL, `https://svc.purchasely.io` or your own. Anything else is ignored with an error log. `proxy(api = null)` clears a proxy set by an earlier build. Only the API host moves: the paywall and tracking hosts stay on production |
| `webRedemptionListener(appHandlesRedemptionAlert = false) { result -> }` | Receives the Web-to-app redemption result (`PLYWebRedemptionResult.Success` / `Failure`) on the main thread. The SDK holds the listener until `Purchasely.close()`: do not capture an `Activity`. See [`../concepts/web-checkout.md`](../concepts/web-checkout.md) |

```kotlin
Purchasely.Builder(applicationContext)
    .apiKey("YOUR_API_KEY")
    .stores(listOf(GoogleStore()))
    .anonymousUserId(myInstallUuid)                       // optional
    .proxy(api = "https://svc.purchasely.io")             // optional
    .webRedemptionListener(appHandlesRedemptionAlert = false) { result -> /* ... */ }
    .build()
    .start()
```

## `apiKey` validation

The SDK validates `apiKey` at `start()`. When null/blank, the callback fires with `PLYError.Configuration` ("API key not set") and the SDK stays inert (no crash). If you source the key dynamically (RemoteConfig, feature flags), make sure it is non-blank before calling `start()`.

## Storeless start

Starting **without any store** is a first-class path: screens, analytics, campaigns, deeplinks and user attributes all work. In Full mode, purchase APIs return `PLYError.NoStoreConfigured` when no store is configured (was `PLYError.Unknown` with message `"No store found"` in v5).

## Modes

| Mode | Purpose |
|------|---------|
| `PLYRunningMode.Full` | Purchasely runs purchases and validation, and auto-closes the presentation after purchase/restore. |
| `PLYRunningMode.Observer` | App runs purchases; Purchasely observes transactions and displays Screens. No auto-close. |

Default in v6 is `Observer`. Set `Full` explicitly when Purchasely should execute store purchases.

## Deeplinks and campaigns

The SDK auto-intercepts its own deeplinks (zero code) by reading the foreground activity's intent on create and resume. `allowDeeplink` and `allowCampaigns` are two independent flags (default `true`).

```kotlin
Purchasely.allowDeeplink = true     // deeplink presentations
Purchasely.allowCampaigns = false   // campaigns stay queued (e.g. during onboarding)
Purchasely.allowCampaigns = true    // queued campaigns display immediately
Purchasely.handleDeeplink(uri, activity) // still works; deduped against auto-interception
```

For a cold start from a deeplink, pass it to the builder with `.handleDeeplink(intent.data)`. Opt out of auto-interception with `.automaticDeeplinkHandling(false)`.

> **Pitfall — `singleTask` / `singleTop` activities.** If the deeplink arrives in `onNewIntent` and you do not call `setIntent(intent)`, the URI is hidden from auto-interception. Call `setIntent(intent)` in `onNewIntent`, or keep a manual `Purchasely.handleDeeplink(intent.data, activity)` call.

```kotlin
override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent) // required for deeplink auto-interception on singleTask/singleTop
}
```

See the full v5→v6 migration in [migration-v6.md](migration-v6.md).
