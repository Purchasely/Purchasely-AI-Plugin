<!-- Part of the purchasely-integrate skill. Read SKILL.md first. -->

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
