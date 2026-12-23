# Bring Your Own Screen (BYOS) — Universal Concept

Applies to: **iOS (Swift/SwiftUI) and Android (Kotlin)** from SDK **5.6.0**, **React Native and Flutter** from **6.4.0**. The **`display()` method is required**. Cordova cannot render a Custom Screen in a Flow.

**BYOS** lets you embed your own native screens directly inside Purchasely Flows (or as standalone steps), so you keep Purchasely's orchestration, navigation, A/B tests and analytics while rendering UI that the Screen Composer cannot build (sign-in, sign-up, legacy paywalls, anything with platform-specific UI). For a form with text fields, from SDK 6.4.0 the Composer can build it: see [forms.md](forms.md).

## When to use BYOS

| Scenario | Why BYOS |
|----------|----------|
| A **login / sign-up step inside a Flow** | The Composer cannot host secure text fields or social SDKs. BYOS lets the app own that step. |
| **A/B test** between an existing native paywall and a Purchasely paywall | Plug the legacy paywall as a BYOS variant — no need to rebuild it. |
| **A/A test** between an existing paywall and its Composer port | Compare the two under identical conditions. |
| **Reorder onboarding steps without code** | Move native screens around in the Console between Purchasely Screens. |
| You want to **show your own screen instead of the Purchasely paywall** for a given placement | BYOS is the supported way to do this. Do **not** push a controller over the Purchasely VC, close the Purchasely VC manually, or skip `display()` — BYOS exists exactly for this. |

## How it works (handover model)

1. The app fetches a Screen / Flow as usual (native iOS/Android v6: `PLYPresentationBuilder` / the `PLYPresentation { }` DSL + `preload`, then `display(...)`).
2. When the SDK reaches a step whose layout is **Bring Your Own Screen**, it does **not** render it. Instead it invokes your delegate (iOS) / provider (Android), or runs your component (React Native) / entrypoint (Flutter), with a `PLYPresentation` carrying:
   - `screenId` — the Screen ID configured in the Console.
   - `connections` — the list of exit points (each `PLYConnection` has an `id` like `login_successful`, `signup`, `cancel`).
3. Your code instantiates the matching native `UIViewController` / `View` / `Fragment` and returns it.
4. The SDK inserts that view into its navigation layer with the **transition configured in the Console** (modal, push, drawer, full screen, pop-in…). You do **not** present it yourself.
5. While the screen is visible, your app owns all interactions (text input, API calls, validation).
6. When the user completes the step, your code calls **`executeConnection(...)` / `execute(connection)`** on the `PLYPresentation`, passing the matching connection. The SDK then resumes the Flow at the mapped next step.

## Console configuration (recap)

1. Screen Composer → **Create Screen** → layout **Bring Your Own Screen**.
2. Set a **Screen ID** (e.g. `login`, `signup`, `legacy_paywall`) — communicate it to mobile engineers verbatim.
3. Attach a screenshot as the background image so the screen is recognisable in Flow diagrams.
4. Define **Connections** (e.g. `login_successful`, `signup`, `cancel`) — these are the exit points. Mobile engineers need the exact IDs.
5. Insert the Custom Screen anywhere in a Flow and configure transitions on incoming/outgoing connections.

A single Flow can chain multiple Custom Screens (e.g. a multi-step sign-up).

📚 Console guide: <https://docs.purchasely.com/docs/byos-configuration>

## iOS implementation

You can serve either a `UIViewController` (UIKit) **or** a SwiftUI `View`. Both delegates can coexist — the UIKit delegate is called first; if it returns `nil`, the SDK falls back to the SwiftUI one. If neither returns a view, the SDK closes the screen.

### Delegate protocols

```swift
@objc public protocol PLYCustomScreenViewControllerDelegate {
    @objc func viewController(for presentation: PLYPresentation) -> UIViewController?
}

public protocol PLYCustomScreenViewDelegate {
    associatedtype Content: View
    @ViewBuilder func view(for presentation: PLYPresentation) -> Content
}
```

### Registering (after `Purchasely.start(...)`)

```swift
Purchasely.setCustomScreenViewControllerDelegate(myUIKitDelegate)   // UIKit
Purchasely.setCustomScreenViewDelegate(mySwiftUIDelegate)           // SwiftUI

// Clearing
Purchasely.removeCustomScreenViewControllerDelegate()
Purchasely.removeCustomScreenViewDelegate()
```

### Example (SwiftUI + executeConnection)

```swift
public class CustomScreenViewDelegate: PLYCustomScreenViewDelegate {
    @ViewBuilder
    public func view(for presentation: PLYPresentation) -> some View {
        switch presentation.screenId {
        case "login":
            VStack {
                Spacer()
                Text("Hello Purchasely!")
                Spacer()
                Button("Sign in") {
                    let connection = presentation.connections.first(where: { $0.id == "login_successful" })
                    presentation.executeConnection(connection)
                }
            }
        default:
            EmptyView()  // SDK closes the screen
        }
    }
}
```

### Example (UIKit)

```swift
final class CustomScreenDelegate: NSObject, PLYCustomScreenViewControllerDelegate {
    func viewController(for presentation: PLYPresentation) -> UIViewController? {
        switch presentation.screenId {
        case "login":
            let vc = LoginViewController()
            vc.onSuccess = {
                let connection = presentation.connections.first(where: { $0.id == "login_successful" })
                presentation.executeConnection(connection)
            }
            return vc
        default:
            return nil
        }
    }
}
```

## Android implementation

You implement a `PLYCustomScreenProvider` that returns a `PLYCustomScreen`, which can wrap either an Android `View` **or** a `Fragment`.

### Provider + sealed class

```kotlin
sealed class PLYCustomScreen {
    data class View(val view: android.view.View) : PLYCustomScreen()
    data class Fragment(val fragment: androidx.fragment.app.Fragment) : PLYCustomScreen()
}

interface PLYCustomScreenProvider {
    fun onCustomScreenRequested(presentation: PLYPresentation): PLYCustomScreen?
}
```

### Registering (after `Purchasely.start(...)`)

```kotlin
Purchasely.setCustomScreenProvider(myProvider)
// To clear: Purchasely.setCustomScreenProvider(null)
```

### Example (View + execute)

```kotlin
class MyProvider(private val context: Context) : PLYCustomScreenProvider {
    override fun onCustomScreenRequested(presentation: PLYPresentation): PLYCustomScreen? {
        return when (presentation.screenId) {
            "login" -> {
                val connection = presentation.connections.firstOrNull { it.id == "login_successful" }
                val loginView = TextView(context).apply {
                    text = "Sign in"
                    setOnClickListener { presentation.execute(connection) }
                }
                PLYCustomScreen.View(loginView)
            }
            else -> null
        }
    }
}
```

### Example (Fragment)

```kotlin
override fun onCustomScreenRequested(presentation: PLYPresentation): PLYCustomScreen? {
    return when (presentation.screenId) {
        "signup" -> PLYCustomScreen.Fragment(SignupFragment().apply {
            onComplete = { connection ->
                presentation.execute(presentation.connections.firstOrNull { it.id == connection })
            }
        })
        else -> null
    }
}
```

## React Native implementation (6.4.0+)

The SDK renders one React component of your app for every Custom Screen step. Register it with `AppRegistry`, then give its name to the SDK after `start()`:

```tsx
// index.js
AppRegistry.registerComponent('PurchaselyCustomScreen', () => PurchaselyCustomScreen);

// after Purchasely.builder(...).start()
await Purchasely.setCustomScreenProvider({ componentName: 'PurchaselyCustomScreen' });
// To clear: Purchasely.removeCustomScreenProvider();
```

```tsx
import { type PLYCustomScreenProps, usePurchaselyCustomScreen } from 'react-native-purchasely';

export default function PurchaselyCustomScreen(props: PLYCustomScreenProps) {
  const { presentation, executeConnection, close } = usePurchaselyCustomScreen(props);
  switch (presentation.screenId) {
    case 'login':
      return <LoginScreen onSuccess={() => executeConnection('login_successful')} onCancel={close} />;
    default:
      return null;
  }
}
```

- `executeConnection()` with no id runs the default connection of the step. `presentation.connections` has the ids.
- Outside the hook: `Purchasely.executeConnection(presentation, id?)`, `Purchasely.customScreenBack(presentation)`, `Purchasely.customScreenClose(presentation)`. They work only with the presentation that the Custom Screen received.
- iOS finds the React root view factory on the app delegate: an `RCTAppDelegate` subclass, or a `reactNativeFactory` property (React Native 0.79+ and Expo templates). Without one, the step does not show and the SDK logs a warning.

## Flutter implementation (6.4.0+)

The SDK runs a Dart entrypoint of your app in its own Flutter engine for each Custom Screen. Declare it at the top level of `lib/main.dart`, then register it after `start()`:

```dart
@pragma('vm:entry-point')
void purchaselyCustomScreen(List<String> args) {
  Purchasely.runCustomScreen(args, (context, presentation) =>
      MyCustomScreen(presentation: presentation));
}

// after Purchasely.apiKey(...).start()
await Purchasely.setCustomScreenProvider(); // entrypoint: 'purchaselyCustomScreen'
// To clear: await Purchasely.removeCustomScreenProvider();
```

```dart
class MyCustomScreen extends StatelessWidget {
  const MyCustomScreen({super.key, required this.presentation});
  final PLYPresentation presentation;

  @override
  Widget build(BuildContext context) => MaterialApp(
        home: Scaffold(
          body: Center(
            child: ElevatedButton(
              onPressed: () => presentation.executeConnection('login_successful'),
              child: const Text('Sign in'),
            ),
          ),
        ),
      );
}
```

- `executeConnection()` with no id runs the default connection of the step. `presentation.connections` has the ids.
- Entrypoint in another file: `setCustomScreenProvider(entrypoint: 'myScreen', libraryUri: 'package:my_app/screens.dart')`.
- **The entrypoint runs in its own isolate: it shares no Dart state with the app.** It can use the plugins of the app and call the `Purchasely` methods (`Purchasely.userLogin`…). The `Purchasely` listeners stay on the engine of the app.
- Android: this engine has no Activity. A plugin that needs one (an image picker, a permission request) fails there.

## Limits on React Native and Flutter

- iOS: `back()` closes the whole Flow. To go back one step, use a connection that goes back.
- A `client` presentation that you display outside a Flow: on Android, `close()` does not close it (use `back()`). On iOS, `display()` does not resolve after `close()`. Prefer a Flow.
- A Custom Screen does not show inside a `PLYPresentationView`.

## `executeConnection(...)` — exiting the Custom Screen

| Platform | Signature |
|----------|-----------|
| iOS | `presentation.executeConnection(_ connection: PLYConnection?)` |
| Android | `presentation.execute(connection: PLYConnection? = null)` |
| React Native (6.4.0+) | `executeConnection(connectionId?: string)` from `usePurchaselyCustomScreen(props)` |
| Flutter (6.4.0+) | `presentation.executeConnection([String? connectionId])` |

- Pass the matching connection (its id on React Native and Flutter, e.g. `login_successful`, `cancel`) and the SDK resumes the Flow at the next mapped step.
- Pass `nil` / omit the argument to fall back to the presentation's **default connection** if one is configured.
- **Inside a Flow** → the SDK transitions to the next Screen using the connection's configured transition.
- **Outside a Flow (standalone)** → the SDK runs the action attached to that connection: `Purchase`, `Open Screen`, `Open Placement`, `Deeplink`, `Close`, `Close all`, etc. This makes BYOS usable as a one-off custom paywall replacement, not just as a Flow step.

## Standalone usage (no Flow)

You can drive a Custom Screen on its own — display it via the normal preload + `display(...)` path (native iOS/Android v6: `PLYPresentationBuilder` / the `PLYPresentation { }` DSL). The delegate/provider is invoked, you build the view, the user taps a button, and you call `executeConnection(...)` with the matching connection. The connection's configured action runs (e.g. open the next placement, close the experience).

## Synchronizing purchases performed in a Custom Screen

If your Custom Screen runs its own billing flow (legacy paywall variant, etc.), call `Purchasely.synchronize()` after a successful transaction so the SDK refreshes its receipt cache and emits the correct events. **Critical for A/B and A/A tests** — without it, conversions are not attributed to the experiment.

```swift
Purchasely.synchronize(success: {}, failure: { _ in })
```

```kotlin
Purchasely.synchronize()
```

## Analytics & tracking

- The SDK emits `PRESENTATION_DISPLAYED` for every Custom Screen, with the Screen ID in `displayed_presentation`. Drop-off, transitions, and Flow paths are tracked automatically.
- **Interactions inside the Custom Screen are not tracked by the SDK** — instrument them in your own analytics layer (Firebase, Amplitude, AppsFlyer, etc.).

## Common mistakes BYOS solves

| Anti-pattern | Why it breaks | Fix |
|--------------|---------------|-----|
| "Present my own VC over the Purchasely paywall" | The Purchasely VC is still in the navigation stack — back gestures, dismissals, deeplinks behave incorrectly; Console transitions are bypassed; tracking is missing. | Use BYOS so the SDK owns the navigation. |
| "Call `Purchasely.close()` then push my screen" | Closes the entire experience — the Flow ends, analytics lose context, A/B test sample is wrong. | Use BYOS; the SDK keeps the experience alive and resumes after `executeConnection(...)`. |
| "Skip `display()` and render the Composer screen myself from JSON" | Unsupported; you reimplement navigation, transitions, dismissals, deeplinks, tracking, A/B routing. | Use BYOS — the SDK still renders Purchasely screens, you only own the custom ones. |

## See also

- [paywall-actions.md](paywall-actions.md) — interceptor contract for **rendered** Purchasely Screens (BYOS has its own `executeConnection` contract instead)
- [presentation-types.md](presentation-types.md) — `PLYPresentationType` (BYOS Custom Screens flow through `display()` like any other presentation)
- [sdk-versions.md](../sdk-versions.md) — confirm the integrated SDK is ≥ 5.6.0 (6.4.0 on React Native and Flutter)
- [Official docs — BYOS overview](https://docs.purchasely.com/docs/byos)
- [Official docs — BYOS configuration](https://docs.purchasely.com/docs/byos-configuration)
- [Official docs — BYOS implementation](https://docs.purchasely.com/docs/byos-implementation)
