<!-- Part of the purchasely-sdk-expert skill. Read SKILL.md first. -->

## Reference map

References live at `../../../references/` relative to this file.

### Universal concepts

Load as needed:

- `../../../references/purchasely-architecture.md` — SDK ↔ Purchasely Server ↔ stores ↔ backend ↔ third-party map
- `../../../references/cross-platform-subscriptions.md` — one user with App Store / Play Store / Stripe / other stores
- `../../../references/sdk-versions.md` — current versions and minimum API versions
- `../../../references/concepts/running-modes.md` — Full vs Observer
- `../../../references/concepts/paywall-actions.md` — actions, interceptors, multi-action buttons
- `../../../references/concepts/presentation-types.md` — NORMAL / FALLBACK / DEACTIVATED / CLIENT
- `../../../references/concepts/presentation-cache.md` — preload and invalidation
- `../../../references/concepts/observer-mode-post-purchase.md` — post-purchase ordering and dismissal
- `../../../references/concepts/user-identity.md` — `userLogin` / `userLogout`
- `../../../references/concepts/user-attributes-targeting.md` — audience attributes
- `../../../references/concepts/privacy-settings.md` — consent, privacy purposes, optional attributes
- `../../../references/concepts/programmatic-purchases.md` — exact app-side purchase APIs
- `../../../references/concepts/subscription-checks.md` — premium gating / restore
- `../../../references/concepts/subscription-management.md` — native subscription management pages
- `../../../references/concepts/promotional-offers.md` — Apple promos, Google offers, offer codes
- `../../../references/concepts/dynamic-offerings.md` — `setDynamicOffering` runtime plan/offer overrides (server-side at fetch); same-plan billing-type pitfall
- `../../../references/concepts/monthly-commitment.md` — Apple advance commitment (12-month billed monthly), `PLYBillingPlanType`, iOS 26.4+ eligibility (excl. US/SG), and Google Play native installment subscriptions
- `../../../references/concepts/flows.md` — Flows: `display()` ownership, Transitions, Display Mode vs Transition Type, `PLYPresentationOutcome`, Quiz insights
- `../../../references/concepts/screen-resolution.md` — Placement → Audience priority → A/B override, custom fonts, prices not resolving
- `../../../references/concepts/localization.md` — Screen content vs `ply_*` SDK system strings, `setLanguage`
- `../../../references/concepts/campaigns.md` — trigger / placement campaigns
- `../../../references/concepts/byos.md` — Bring Your Own Screen: iOS, Android, and React Native / Flutter from 6.4.0
- `../../../references/concepts/forms.md` — forms and text fields, form listener (6.4.0+)
- `../../../references/concepts/lottie-animations.md` — Lottie weak dependency bridge
- `../../../references/concepts/analytics-integration.md` — forwarding SDK events
- `../../../references/concepts/custom-events.md` — `Purchasely.emit` custom events, `track_event` action, custom-event campaign trigger (native 6.2.0+)
- `../../../references/concepts/rendering-engine.md` — UIKit / Android Views rendering engine and gotchas
- `../../../references/concepts/web-checkout.md` — Web Checkout action/flow
- `../../../references/architecture-patterns.md` — optional wrapper / gateway architecture
- `../../../references/console-and-data.md` — **non-SDK client questions**: environments and API keys, moving a Screen between apps, Plan deletion, roles, A/B test reading and constraints, dashboard vs own-query discrepancies, gross revenue vs store payout, webhooks / exports / Client API, subscriber base import

### Platform references

Load the matching platform before giving exact setup or API signatures:

- iOS: `../../../references/ios/initialization.md`, `../../../references/ios/api-reference.md`, `../../../references/ios/common-patterns.md`
- Android: `../../../references/android/initialization.md`, `../../../references/android/api-reference.md`, `../../../references/android/common-patterns.md`
- React Native: `../../../references/react-native/integration.md`
- Flutter: `../../../references/flutter/integration.md`
- Cordova: `../../../references/cordova/integration.md`

### Troubleshooting references

- `../../../references/troubleshooting/common-issues.md` — logs, symptom → cause table
- `../../../references/troubleshooting/debug-mode.md` — SDK logs and Console Debug Mode
- `../../../references/troubleshooting/error-codes.md` — `PLYError` meanings
- `../../../references/troubleshooting/support-known-issues.md` — support-derived edge cases
- `../../../references/troubleshooting/screen-issue-report.md` — escalation template
- `../../../references/testing/README.md` — sandbox / license tester setup
