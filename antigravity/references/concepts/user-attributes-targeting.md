# User Attributes & GDPR Consent — Universal Patterns

Applies to: **iOS, Android, React Native, Flutter, Cordova**.

User attributes are key-value pairs the SDK forwards to Purchasely servers. They power **audience targeting**, **paywall personalization**, and **flow gating** on the dashboard. Set them whenever your app learns something about the user. For SDK-level processing consent and revocation, use [privacy-settings.md](privacy-settings.md).

## When to set attributes

| Trigger | Reason |
|---------|--------|
| User signs up / logs in | Identify the user (`first_name`, `email`, `tier`, `signup_date`). |
| User updates their profile | Keep attributes fresh (`is_power_user`, `articles_read`). |
| User passes an in-app milestone | Trigger placement targeting (`completed_onboarding`, `created_first_project`). |
| User grants/revokes consent | `gdpr_consent`, `consent_date`. |

> **Attribute changes can change which audience matches** → invalidate any [presentation cache](presentation-cache.md) after setting attributes.

## When an attribute change takes effect (timing)

Setting an attribute is **not** an event the SDK reacts to. `setUserAttribute(...)` saves the value immediately (and persists it across sessions in the SDK's own disk cache, so you only have to set it once), but it does **not** re-run, re-fetch, or re-evaluate any placement or campaign on its own. The new value is applied to audience matching only on the **next call** that resolves a screen:

- **Placements:** the next presentation fetch/build picks up the value (native v6 `PLYPresentationBuilder.forPlacementId(...).build()` / `.preload()`, React Native v6 `Purchasely.presentation.placement(...).build()` → `preload()` / `display(...)`, Flutter v6 `PLYPresentationBuilder.placement(...).build()` → `preload()` / `display(...)`, Cordova v6 `Purchasely.presentation.placement(...).build()` → `preload()` / `display(...)`). So set the attribute **before** you fetch the placement.
- **Campaigns:** the audience is evaluated when the campaign trigger resolves — for the default `APP_STARTED` trigger this happens **shortly after SDK start** (or when you flip [`allowCampaigns(true)`](campaigns.md#sdk-setup--gating-campaign-display) if you gated it). Setting the attribute afterwards has no effect on that already-resolved trigger.

**Consequence for a campaign whose audience is built on a custom attribute:** if the attribute is set *after* the SDK has already evaluated campaigns at start, the audience will **not** match on the **first launch**. Because the value is persisted, it is present at the next cold start, so the campaign matches **from the next session** onward — which is why this kind of bug looks intermittent ("it worked once").

To make it reliable on the **first** launch, set the attribute before campaigns are evaluated. The recommended ordering is **start SDK → set user attributes → allow campaigns**, gating campaigns until your attributes are set:

```swift
// iOS — defer campaigns, set attributes, then release
Purchasely.apiKey("YOUR_API_KEY").allowCampaigns(false).start { _ in }
Purchasely.setUserAttribute(withStringValue: campaignId, forKey: "appsflyer_last_campaign_id")
Purchasely.allowCampaigns(true)   // the campaign trigger now resolves with the attribute present
```

See [campaigns.md](campaigns.md#custom-attribute-audiences-set-the-attribute-before-campaigns-are-evaluated) for the per-platform `allowCampaigns` API and the full recipe.

## Supported attribute types

Same on every platform; only the method signatures differ:

| Type | Use for |
|------|---------|
| String | Names, IDs, opaque tags. |
| Int (long) | Counters, ages. |
| Double | Scores, ratios. |
| Bool | Feature flags, consent. |
| Date | Signup date, last-active date. |
| String array | Tags, segments. |

## Code per platform

### iOS (Swift)

```swift
Purchasely.setUserAttribute(withStringValue: user.firstName,  forKey: "first_name")
Purchasely.setUserAttribute(withStringValue: user.email,      forKey: "email")
Purchasely.setUserAttribute(withIntValue:    user.age,        forKey: "age")
Purchasely.setUserAttribute(withDateValue:   user.signupDate, forKey: "signup_date")
Purchasely.setUserAttribute(withBoolValue:   user.isPowerUser,forKey: "is_power_user")
```

### Android (Kotlin)

```kotlin
Purchasely.setUserAttribute("first_name",   user.firstName)
Purchasely.setUserAttribute("email",        user.email)
Purchasely.setUserAttribute("age",          user.age)         // Int
Purchasely.setUserAttribute("signup_date",  user.signupDate)  // Date
Purchasely.setUserAttribute("is_power_user",user.isPowerUser) // Boolean
```

### React Native (TypeScript)

```ts
Purchasely.setUserAttributeWithString('first_name', user.firstName);
Purchasely.setUserAttributeWithString('email', user.email);
Purchasely.setUserAttributeWithNumber('age', user.age);
Purchasely.setUserAttributeWithDate('signup_date', user.signupDate);
Purchasely.setUserAttributeWithBoolean('is_power_user', user.isPowerUser);
```

### Flutter (Dart)

```dart
Purchasely.setUserAttributeWithString('first_name',   user.firstName);
Purchasely.setUserAttributeWithString('email',        user.email);
Purchasely.setUserAttributeWithInt('age',             user.age);
Purchasely.setUserAttributeWithDouble('score',        user.score);
Purchasely.setUserAttributeWithDate('signup_date',    user.signupDate);
Purchasely.setUserAttributeWithBoolean('is_power_user', user.isPowerUser);
```

### Cordova (JavaScript)

```js
Purchasely.setUserAttributeWithString('first_name',   user.firstName);
Purchasely.setUserAttributeWithString('email',        user.email);
Purchasely.setUserAttributeWithInt('age',             user.age);
Purchasely.setUserAttributeWithDouble('score',        user.score);
Purchasely.setUserAttributeWithDate('signup_date',    user.signupDate.toISOString());
Purchasely.setUserAttributeWithBoolean('is_power_user', user.isPowerUser);
```

## v6 gotcha: OneSignal built-in attribute renamed

If the app forwards a OneSignal player/subscription id to Purchasely for audience targeting, the built-in attribute was **renamed in v6** — the old key is gone, not aliased:

| | v5 | v6 |
|---|-----|-----|
| SDK-side attribute | `oneSignalPlayerId` | `oneSignalExternalId` / `oneSignalUserId` |
| Backend / dashboard key | `onesignal_player_id` | `onesignal_external_id` |

**The gotcha:** any audience or paywall-targeting rule still built on the old `onesignal_player_id` key **stops receiving data silently** after upgrading — there's no error, no warning, the attribute simply stops updating and the audience quietly goes stale. If OneSignal-based targeting used to work and now looks "frozen" post-v6-upgrade, this rename is the first thing to check: update both the SDK call site (`oneSignalExternalId` / `oneSignalUserId`) and the Console audience rule (`onesignal_external_id`).

## Answers that a Screen saves as attributes (6.4.0+)

A text field, a switch, radio buttons or a quiz can save its answer in a custom user attribute. This is a Console setting and needs no code: see [forms.md](forms.md). From 6.4.0, the SDK does not save these answers when the user refuses the `personalization` purpose.

## Reading and removing attributes

| Action | iOS | Android | RN | Flutter | Cordova |
|--------|-----|---------|----|---------|---------|
| Read all | `Purchasely.userAttributes` | `Purchasely.userAttributes` | `Purchasely.userAttributes()` | `Purchasely.userAttributes()` | `Purchasely.userAttributes(cb)` |
| Read one | `Purchasely.userAttribute(for:)` | `Purchasely.userAttribute(key)` | `Purchasely.userAttribute(key)` | `Purchasely.userAttribute(key)` | `Purchasely.userAttribute(key, cb)` |
| Remove | `Purchasely.clearUserAttribute(forKey:)` | `Purchasely.clearUserAttribute(key)` | `Purchasely.clearUserAttribute(key)` | `Purchasely.clearUserAttribute(key)` | `Purchasely.clearUserAttribute(key)` |
| Remove all | `Purchasely.clearUserAttributes()` | `Purchasely.clearUserAttributes()` | `Purchasely.clearUserAttributes()` | `Purchasely.clearUserAttributes()` | `Purchasely.clearUserAttributes()` |

## New built-in attributes (native 6.2.0)

Built-in attributes are set by the SDK, not by your code. Use them in Console audiences.

| Attribute | Shape | Platforms |
|-----------|-------|-----------|
| `ply_custom_events_tracked` | Map: event name to the number of custom events sent | native iOS + Android 6.2.0 |
| `ply_custom_events_last_tracked` | Map: event name to the time of the last one | native iOS + Android 6.2.0 |
| `ply_active_subscriptions` | List: one entry per active subscription | native iOS + Android 6.2.0 |
| `ply_expired_subscriptions` | List: one entry per expired subscription (iOS: subject to data processing consent) | native iOS + Android 6.2.0 |

- **Campaigns (6.4.0+):** `ply_campaigns` is a list, one item per campaign that served the user (`campaign_id`, `experiment_variant_id`, `first_exposed_at`, `last_exposed_at`, `exposure_count`, `is_active`, `in_attribution_window`…). It replaces `ply_experiments` and the four `ply_*campaigns*` display attributes. See [campaigns.md](campaigns.md#the-ply_campaigns-attribute-640).
- **Experiments (6.3.0+, all platforms):** in 6.3.x only, `ply_experiments` is a list, one item per experiment of the user (`experiment_id`, `experiment_variant_id`, `assigned_at`, `is_active`). `ply_holdout` holds `in_holdout` and `version`: a user in the holdout gets no campaign. The SDK clears these attributes at a logout of a logged-in user, at a login from one identified user to another, and on `clearBuiltInAttributes()`. A login from an anonymous user keeps them. See [campaigns.md](campaigns.md#campaign-experiments-630).
- The two custom event counters count what the SDK sent, not what your code called. See [custom-events.md](custom-events.md).
- Audiences now see the active and expired subscriptions of the user on every request, including subscriptions bought on the web (Stripe, web-to-app). Use them to target on the details of a subscription.
- On iOS, `clearBuiltInAttributes()` also clears the cached subscriptions used for audience targeting.

## Android 6.3.0: attributes set while `start()` waits are dropped

On Android, the SDK starts only when a screen of the app is open. A start in the background (a push, a job) waits for the next screen. User attributes and dynamic offerings that you set while the start waits are dropped. Set them again after `start()` succeeds. `APP_STARTED` is sent only after a successful start, so the session count can drop.

## GDPR consent pattern

Initialize the SDK **always** (paywall display and subscription operations require it). Set consent-related attributes only after the user grants consent, and call `revokeDataProcessingConsent(...)` for processing categories the user declines.

### iOS

```swift
Purchasely
    .apiKey("YOUR_API_KEY")
    .runningMode(.full)          // default is .observer in v6 — set .full for purchase handling
    .storekitSettings(.storeKit2)
    .logLevel(.warn)
    .start { _ in }

if hasUserConsent() {
    enableTracking()
} else {
    showConsentDialog { granted in if granted { enableTracking() } }
}

func enableTracking() {
    Purchasely.setUserAttribute(withBoolValue: true, forKey: "gdpr_consent")
    Purchasely.setUserAttribute(withDateValue: Date(),  forKey: "consent_date")
}
```

### Android / RN / Flutter / Cordova

Same shape — initialize unconditionally, then set `gdpr_consent` (Bool) and `consent_date` (Date / ISO string) once the user opts in. If consent is revoked later, call `revokeDataProcessingConsent(...)` for the declined processing purposes, clear consent marker attributes if you store them, and reset any PII attributes you stored.

## Anti-patterns

- ❌ Skipping `Purchasely.start()` until consent is granted — paywalls won't display, fetch errors propagate.
- ❌ Treating `clearUserAttributes()` as GDPR revocation — use [privacy-settings.md](privacy-settings.md) and `revokeDataProcessingConsent(...)` for SDK processing control.
- ❌ Setting all attributes once at app start with stale values — refresh on login and profile updates.
- ❌ Forgetting to invalidate the [presentation cache](presentation-cache.md) after attribute changes — audiences resolve against old state.
- ❌ Storing very large strings as attributes — the dashboard truncates and audience rules misfire.

## See also

- [presentation-cache.md](presentation-cache.md) — when to invalidate after attribute changes
- [privacy-settings.md](privacy-settings.md) — data processing purposes, revocation, essential vs optional processing
- [subscription-checks.md](subscription-checks.md) — gating content based on subscription, not just attributes
