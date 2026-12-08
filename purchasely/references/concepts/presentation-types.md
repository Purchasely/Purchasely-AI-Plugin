# Presentation Type — Universal Type Guard

Applies to: **iOS, Android, React Native, Flutter, Cordova**.

Every fetched/preloaded presentation carries a `type` field telling you what the dashboard returned. **Check the type before you act on it.** A `CLIENT` presentation isn't a real paywall at all. **Before 6.3.0**, calling `display(...)` on a `DEACTIVATED` presentation is undefined behaviour: guard it. **From 6.3.0**, `display()` on a `DEACTIVATED` presentation is safe on every platform: no screen opens, there is no error, `onPresented` is not called, and the dismiss callback or outcome is called once with an empty outcome (no plan, no error). The SDK records the exposure of a campaign experiment itself at that `display()` call (see [campaigns.md](campaigns.md#campaign-experiments-630)). Keep the type guard anyway: it avoids a pointless dismiss callback and lets you call `exposed()` for an inline placement. Native iOS/Android, React Native, Flutter and Cordova v6 all obtain the presentation with `PLYPresentationBuilder` / the `PLYPresentation { }` DSL / `Purchasely.presentation....build()` + `preload`; the v5 `fetchPresentation` / `fetchPresentationForPlacement` methods are removed in v6.

## The four types

| Type | Meaning | Action |
|------|---------|--------|
| `NORMAL` | A real paywall returned by the dashboard. | Display it. |
| `FALLBACK` | A fallback paywall (network issue, original not found, or audience targeting fell through). | Display it — fallbacks exist to ensure the user always sees something. |
| `DEACTIVATED` | The presentation was disabled on the dashboard for this user / audience / placement, or the user is in the variant without a screen of a campaign experiment (6.3.0+). | Before 6.3.0: **do not display**, skip silently or send the user elsewhere. From 6.3.0: `display()` opens nothing and returns once with an empty outcome. For an **inline** placement that you do not `display()`, call `exposed()` once (see below). |
| `CLIENT` | Client-side presentation — the dashboard returned **only the data** (plans, products, metadata) but expects **your own UI**. | Build your own paywall with `presentation.plans`. Report it with `clientPresentationDisplayed` / `clientPresentationClosed` (see below). `display()` on a `CLIENT` presentation without a custom screen provider opens nothing and returns once (6.3.0). |

> **Naming gotcha:** the placement ID string must match the Console exactly. Typos silently return a `DEACTIVATED` presentation.

## Casing reference

| Platform | Enum |
|----------|------|
| iOS | `PLYPresentationType.normal` / `.fallback` / `.deactivated` / `.client` |
| Android | `PLYPresentationType.NORMAL` / `.FALLBACK` / `.DEACTIVATED` / `.CLIENT` |
| React Native | `PLYPresentationType.NORMAL` / `.FALLBACK` / `.DEACTIVATED` / `.CLIENT` |
| Flutter | `PLYPresentationType.normal` / `.fallback` / `.deactivated` / `.client` |
| Cordova | String values: `'NORMAL'`, `'FALLBACK'`, `'DEACTIVATED'`, `'CLIENT'` |

## Fetch + guard pattern

### iOS (Swift)

```swift
let presentation = try await PLYPresentationBuilder
    .forPlacementId("PREMIUM_PAYWALL")
    .onDismissed { outcome in /* purchase outcome via outcome.purchaseResult */ }
    .build()
    .preload()

guard let presentation = presentation else { return }
switch presentation.type {
case .normal, .fallback:
    presentation.display(from: self)
case .deactivated:
    // Disabled, or the variant without a screen of an experiment (6.3.0+).
    // Inline placement, no display(): call presentation.exposed() once, at the point
    // where the user would have seen the screen. Never call it after display().
    presentation.exposed()
    return
case .client:
    // Build your own UI from presentation.plans
    showCustomPaywall(plans: presentation.plans)
@unknown default:
    break
}
```

If the app explicitly needs to own the container (embedded `UIViewController`, custom `UIWindow`, nested inline Screen in an article/list, or push inside an existing navigation stack), use `presentation.controller` (UIKit) or `presentation.swiftUIView` (SwiftUI) instead of `display(from:)`. For regular modal/full-screen Flow display, prefer `display(from:)` so the SDK owns Flow close controls and step transitions.

### Android (Kotlin)

```kotlin
PLYPresentation { placementId("PREMIUM_PAYWALL") }.preload { loaded, error ->
    if (loaded == null) return@preload
    when (loaded.type) {
        PLYPresentationType.NORMAL,
        PLYPresentationType.FALLBACK -> loaded.display(activity)
        PLYPresentationType.DEACTIVATED -> loaded.exposed() // 6.3.0+, inline only, once; skip otherwise
        PLYPresentationType.CLIENT -> showCustomPaywall(loaded.plans)
    }
}
```

### React Native (TypeScript)

```ts
import Purchasely, { PLYPresentationType } from 'react-native-purchasely';

const request = Purchasely.presentation.placement('PREMIUM_PAYWALL').build();
const presentation = await request.preload();

if (!presentation) {
  return;
}

switch (presentation.type) {
  case PLYPresentationType.NORMAL:
  case PLYPresentationType.FALLBACK: {
    // request.display() shows the preloaded screen and resolves at dismiss
    // with a PLYPresentationOutcome (required for Flows).
    const outcome = await request.display();
    handleResult(outcome);
    break;
  }
  case PLYPresentationType.DEACTIVATED:
    await presentation.exposed(); // 6.3.0+, inline only, once
    return;
  case PLYPresentationType.CLIENT:
    showCustomPaywall(presentation.plans);
    break;
}
```

### Flutter (Dart)

```dart
final request = PLYPresentationBuilder
    .placement('PREMIUM_PAYWALL')
    .build();

final presentation = await request.preload();

if (presentation == null) {
  return;
}

switch (presentation.type) {
  case PLYPresentationType.normal:
  case PLYPresentationType.fallback:
    // display(...) resolves at dismiss with a PLYPresentationOutcome (required for Flows).
    final outcome = await request.display(const PLYTransition.fullScreen());
    handleResult(outcome);
    break;
  case PLYPresentationType.deactivated:
    await presentation.exposed(); // 6.3.0+, inline only, once
    return;
  case PLYPresentationType.client:
    showCustomPaywall(presentation.plans);
    break;
}
```

### Cordova (JavaScript)

```js
const request = Purchasely.presentation.placement('PREMIUM_PAYWALL').build();

request.preload().then(presentation => {
  switch (presentation.type) {
    case Purchasely.PresentationType.normal:
    case Purchasely.PresentationType.fallback:
      // request.display() shows the preloaded screen and resolves at dismiss
      // with a 5-field outcome (required for Flows).
      request.display().then(outcome => handleResult(outcome));
      break;
    case Purchasely.PresentationType.deactivated:
      // 6.3.0+, inline only, once
      Purchasely.exposed(presentation, () => {}, err => console.error(err));
      return;
    case Purchasely.PresentationType.client:
      showCustomPaywall(presentation.plans);
      break;
  }
}).catch(err => console.error(err));
```

## `exposed()` for a `DEACTIVATED` presentation (6.3.0+)

A campaign experiment can serve a variant without a screen as a `DEACTIVATED` presentation. When you call `display()`, the SDK records the exposure. When you embed an **inline** placement and do not call `display()`, call `exposed()` once, at the point where the user would have seen the screen. The SDK then sends `EXPERIMENT_EXPOSED`.

- Call it **once**. Never call it after `display()`: the exposure counts twice.
- Call it on a `DEACTIVATED` presentation only. The SDK ignores other types, and Flutter and React Native reject an object that did not come from `preload()` with `ARG_INVALID`.
- iOS `presentation.exposed()`. Android `presentation.exposed()`. Flutter `await presentation.exposed()`. React Native `await presentation.exposed()` (or `request.exposed()` for the latest preload). Cordova `Purchasely.exposed(presentation, success, error)`.
- An iOS type of your app that conforms to `PLYPresentation` must add `exposed()`.

Details and the events: [campaigns.md](campaigns.md#campaign-experiments-630).

## `CLIENT` presentations: report display and close

When you show your own screen for a `CLIENT` presentation, tell the SDK when it appears and when it goes away, with the object from `preload()`:

| Platform | Calls |
|----------|-------|
| iOS | `Purchasely.clientPresentationDisplayed(with:)` / `clientPresentationClosed(with:)` |
| Android | `Purchasely.clientPresentationDisplayed(presentation)` / `clientPresentationClosed(presentation)` |
| Flutter | `Purchasely.clientPresentationDisplayed(presentation)` / `clientPresentationClosed(presentation)` |
| React Native | `Purchasely.clientPresentationDisplayed(presentation)` / `clientPresentationClosed(presentation)` |
| Cordova (6.3.0+) | `Purchasely.clientPresentationDisplayed(presentation, success, error)` / `clientPresentationClosed(presentation, success, error)` |

See [byos.md](byos.md) for custom screens inside a Flow.

## Why this matters

The dashboard can disable a placement for an audience without redeploying the app. Apps that don't guard the type will:

- Display a deactivated placement on an SDK older than 6.3.0 (visible to users you wanted to exclude), or miss the `exposed()` call of an inline placement on 6.3.0+.
- Crash or show a blank screen when the SDK returns `CLIENT` and they call `display()` on it.
- Mis-attribute analytics events when a fallback fires silently.

## Display vs embedded container

Use `display()` (or the Cordova request's `.display(...)`) by default. Switch to container APIs only when the app explicitly needs to embed or control the Purchasely UI:

| Platform | Default display | Embedded / nested API |
|----------|-----------------|-----------------------|
| iOS | `presentation.display(from:)` | `presentation.controller` (UIKit) / `presentation.swiftUIView` (SwiftUI) |
| Android | `loaded.display(activity)` | `loaded.buildView(context) { outcome -> }` or `loaded.getFragment { outcome -> }` |
| React Native | `request.display()` (on the built `PLYPresentationRequest`) | `<PLYPresentationView placementId=… />` component |
| Flutter | `request.display(const PLYTransition.fullScreen())` | `PLYPresentationView(request: ...)` widget |
| Cordova | `request.display(transition?)` (on the built presentation request) | no general-purpose inline bridge in the public JS API |

## See also

- [presentation-cache.md](presentation-cache.md) — caching fetch results to avoid stuck-paywall issues
- [paywall-actions.md](paywall-actions.md) — what happens when the user interacts with the displayed presentation
