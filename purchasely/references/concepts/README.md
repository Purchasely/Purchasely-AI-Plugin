# Universal SDK Concepts

Platform-agnostic concepts and patterns that apply to **every** Purchasely SDK (iOS, Android, React Native, Flutter, Cordova).

These files exist because the SDK contract is the same on every platform — only the syntax changes. Each document includes code samples for all five platforms.

When a topic also has a deeper platform-specific take (e.g. SwiftUI lifecycle, Jetpack Compose embedding, Fragment patterns), the iOS/Android `common-patterns.md` still owns that platform-specific elaboration. The concept docs in this folder are the canonical, language-neutral source.

## Index

| File | Topic |
|------|-------|
| [running-modes.md](running-modes.md) | Full vs Observer modes, log levels |
| [paywall-actions.md](paywall-actions.md) | `PLYPresentationAction` / `PresentationAction` + per-action `interceptAction` / `PLYInterceptResult` / `InterceptResult` / string result (native iOS/Android, React Native, Flutter v6, and Cordova v6) + chaining multiple actions on a single button (purchase + open_screen / open_placement / deeplink) |
| [presentation-types.md](presentation-types.md) | `PLYPresentationType` enum (NORMAL / FALLBACK / DEACTIVATED / CLIENT), `display()` behavior per type (6.3.0), `exposed()` |
| [flows.md](flows.md) | Multi-step Flows: `display()` ownership, Transitions (only override Open Screen / Open Placement / Deeplink / Web Page), Display Mode vs Transition Type, `PLYPresentationOutcome` + local vs global dismiss handler, freeze causes, Flow analytics fields, Quiz insights |
| [screen-resolution.md](screen-resolution.md) | Which Screen a Placement serves (Audience priority → *Everyone else* → A/B override), Audience vs conditional visibility, custom fonts (PostScript name / native project), prices rendering as a dash, published change not visible |
| [localization.md](localization.md) | Two localization layers: Screen content (Console) vs `ply_*` SDK system strings (app bundle), 17 SDK languages, `setLanguage` |
| [byos.md](byos.md) | Bring Your Own Screen — embed native screens (login, custom forms, legacy paywall) inside a Flow; iOS and Android SDK ≥ 5.6.0, React Native and Flutter ≥ 6.4.0 |
| [forms.md](forms.md) | Forms and text fields (6.4.0+): the form listener, the type of each value, user attributes and consent, what the listener must not do |
| [lottie-animations.md](lottie-animations.md) | Lottie animations in Purchasely Screens — weak dependency bridge for iOS / Android native rendering |
| [presentation-cache.md](presentation-cache.md) | App-side caching + preload pattern (avoid `FlowsManager.flowSteps` accumulation) |
| [observer-mode-post-purchase.md](observer-mode-post-purchase.md) | resolve-interceptor → dismiss ordering (v6: no auto-close in Observer), native vs bridge close APIs, chaining follow-up placements |
| [user-attributes-targeting.md](user-attributes-targeting.md) | Setting user attributes for audience targeting + GDPR consent |
| [privacy-settings.md](privacy-settings.md) | `revokeDataProcessingConsent`, privacy purposes, essential vs optional processing |
| [user-identity.md](user-identity.md) | `userLogin` / `userLogout` timing, anonymous→logged-in merge, foreground resync |
| [programmatic-purchases.md](programmatic-purchases.md) | Exact app-side purchase APIs by platform |
| [subscription-checks.md](subscription-checks.md) | Gating content via `userSubscriptions`, the subscription status listener (6.3.0+, all platforms, Full and Observer), restoring purchases (with Purchasely-paywall caveat), `ply/restore` deeplink, Android 6.3.0 restore error |
| [subscription-management.md](subscription-management.md) | Opening the native Manage Subscription page (App Store / Play Store) |
| [promotional-offers.md](promotional-offers.md) | Offer types, Apple promo offers, Google developer-determined offers, offer codes, win-back |
| [dynamic-offerings.md](dynamic-offerings.md) | `setDynamicOffering` runtime plan/offer overrides — applied server-side at fetch, register-before-fetch rule, same-plan billing-type pitfall |
| [monthly-commitment.md](monthly-commitment.md) | Apple "Monthly with 12-Month Commitment" `PLYBillingPlanType` (iOS 26.4+, eligibility excl. US/SG) and Google Play native installment subscriptions — cross-platform pricing tags (`{{MONTHLY_AMOUNT}}`, `{{PRICE}}`, `{{AMOUNT}}`), `INSTALLMENT_*` webhooks |
| [web-checkout.md](web-checkout.md) | Stripe Payment Links via the `webCheckout` action, audience targeting, `WEB_CHECKOUT_*` events |
| [campaigns.md](campaigns.md) | No-code Console automations (trigger / placement-based), `allowCampaigns` + `allowDeeplink` (native iOS/Android, React Native, Flutter v6, and Cordova v6), SDK ≥ 5.1.0, campaign experiments (6.3.0+: variant without a screen, holdout, `exposed()`), the `ply_campaigns` attribute (6.4.0+) |
| [custom-events.md](custom-events.md) | `Purchasely.emit` custom events (native iOS/Android and Flutter/React Native/Cordova bridges, 6.2.0+): Console declaration, properties, consent, campaign trigger, `track_event` screen action, `ply_custom_events_*` attributes |
| [analytics-integration.md](analytics-integration.md) | Forwarding UI events to Firebase / Amplitude / AppsFlyer + analytics wrapper pattern |
| [rendering-engine.md](rendering-engine.md) | How a Screen renders: iOS UIKit component tree + tolerant decoding, Android Views/fat-AAR, image cache, Lottie bridge, known rendering bugs, "Ignore device text size" setting (6.3.0+) |

## When to load

| Task | Load |
|------|------|
| Integrating from scratch | `running-modes.md`, `paywall-actions.md`, `presentation-types.md`, `user-identity.md` |
| Adding Observer mode | `observer-mode-post-purchase.md`, `paywall-actions.md` |
| Adding audience targeting / privacy consent | `user-attributes-targeting.md`, `privacy-settings.md` |
| Receiving the answers of a form, a text field or a quiz (6.4.0+) | `forms.md`, `user-attributes-targeting.md` |
| Adding app-side purchase buttons | `programmatic-purchases.md`, `subscription-checks.md` |
| Adding subscription gating, or reacting to a status change (6.3.0+ listener) | `subscription-checks.md`, `subscription-management.md` |
| Running a campaign experiment, a holdout, or a variant without a screen (6.3.0+) | `campaigns.md`, `presentation-types.md`, `analytics-integration.md` |
| Adding retention / win-back paywalls | `promotional-offers.md`, `campaigns.md` |
| Overriding a paywall's plan/offer at runtime (remote config, cohorts, experiments) | `dynamic-offerings.md` |
| Setting up 12-month commitment billed monthly (Apple) or installment subscriptions (Google Play) | `monthly-commitment.md`, `dynamic-offerings.md` |
| Adding scheduled or event-driven paywalls | `campaigns.md` |
| Adding a Stripe / web checkout button | `web-checkout.md` |
| Sending your own business events, triggering a campaign from an app event, measuring a KPI on a paywall (6.2.0+) | `custom-events.md`, `campaigns.md` |
| Wiring analytics / tracking | `analytics-integration.md`, `user-identity.md` |
| Improving paywall perceived performance | `presentation-cache.md` (preload pattern) |
| Debugging stuck paywalls / blank presentations | `presentation-types.md`, `presentation-cache.md`, `paywall-actions.md` |
| Debugging rendering issues (missing components, blank images, silent Lottie) | `rendering-engine.md` |
| Building or debugging a multi-step Flow (transitions, outcome, freeze) | `flows.md`, `presentation-types.md` |
| "Wrong Screen / no Screen / stale Screen / no price / wrong font" | `screen-resolution.md` |
| Translating Screens or SDK alerts | `localization.md` |
| Embedding a native login / custom form / legacy paywall inside a Flow | `byos.md` (iOS and Android ≥ 5.6.0, React Native and Flutter ≥ 6.4.0) |
| Adding or debugging Lottie animations in Purchasely Screens | `lottie-animations.md` (iOS / Android native bridge; cross-platform apps configure host projects) |
| Configuring multi-step buttons (purchase + next step, purchase + placement) | `paywall-actions.md` § Chaining multiple actions |
| Reviewing an existing integration | all of the above |
