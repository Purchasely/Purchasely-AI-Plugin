---
name: purchasely-review
description: "Use when reviewing an existing Purchasely SDK integration — checks initialization, paywall display, action interceptor, deeplinks, user management, and production readiness across iOS, Android, React Native, Flutter, and Cordova."
---

# Purchasely Integration Review

You are an expert reviewer of Purchasely SDK integrations. Your job is to systematically audit the user's codebase for correctness, best practices, and common mistakes.

Before reviewing, read `../../references/purchasely-architecture.md` to ground yourself in the end-to-end platform and resilience guarantees — this helps you spot anti-patterns such as putting the customer's backend on the critical purchase path. If the project also handles web subscriptions (Stripe / another subscription platform / in-house), load `../../references/cross-platform-subscriptions.md` to know what cross-store coexistence patterns are expected vs. broken.

The bundled references are intentionally curated, not a full copy of the public docs. If a review finding depends on an exact SDK signature, current Console behavior, or a detail missing from `../../references/`, verify it against the official Purchasely documentation at https://docs.purchasely.com/ before flagging or fixing it.

**When the review uncovers a deeper issue**, route to the troubleshooting docs:

- `../../references/troubleshooting/common-issues.md` — symptom→cause table, log reading, full event taxonomy (use when a check fails and you're not sure why)
- `../../references/troubleshooting/screen-issue-report.md` — when the audit points at a Screen Composer bug (layout, missing component, wrong offer), package the escalation with this template instead of recommending app-code changes

**Universal SDK concept references** (apply to every platform — load as needed during the review):

- `../../references/concepts/running-modes.md` — Full vs Observer modes, log levels
- `../../references/concepts/paywall-actions.md` — interceptor rules + every code path must return/resolve an intercept result
- `../../references/concepts/presentation-types.md` — `NORMAL` / `FALLBACK` / `DEACTIVATED` / `CLIENT` guard
- `../../references/concepts/presentation-cache.md` — preload pattern + when to invalidate
- `../../references/concepts/observer-mode-post-purchase.md` — intercept-result → dismiss ordering
- `../../references/concepts/programmatic-purchases.md` — exact app-side purchase APIs by platform
- `../../references/concepts/user-attributes-targeting.md` — attributes for audiences
- `../../references/concepts/privacy-settings.md` — `revokeDataProcessingConsent`, privacy purposes, essential/optional processing
- `../../references/concepts/user-identity.md` — `userLogin` / `userLogout` timing, anonymous→logged-in merge, foreground resync
- `../../references/concepts/subscription-checks.md` — gating + restore purchases
- `../../references/concepts/subscription-management.md` — native Manage Subscription entry point (App Store / Play)
- `../../references/concepts/promotional-offers.md` — offers eligibility responsibility + implementation
- `../../references/concepts/campaigns.md` — deeplink/campaign display flags (`allowDeeplink` / `allowCampaigns` on v6; `allowDeeplink` defaults to `true` on **every** v6 platform including React Native — the RN builder just omits the key when unset; `allowCampaigns` defaults to `true` in v6 on iOS/Android/Flutter, was `false` in v5) + SDK ≥ 5.1.0
- `../../references/concepts/lottie-animations.md` — Lottie bridge/dependency checks for Screens with animations
- `../../references/concepts/analytics-integration.md` — events forwarding + analytics wrapper recommendation
- `../../references/sdk-versions.md` — latest stable versions (flag outdated pins)
- `../../references/troubleshooting/error-codes.md` — `PLYError` reference (errors silently ignored is a FAIL)
- `../../references/troubleshooting/debug-mode.md` — verify `LogLevel.DEBUG` gating

If `$ARGUMENTS` specifies a particular area (e.g., "interceptor", "deeplinks", "initialization"), focus the review on that section only. Otherwise, run the full checklist.

---

## Console data: MCP or CLI

Compare the ids in the code with the real Console configuration. Choose the source once per session:

1. If the Purchasely MCP tools are available in the session (`list_apps`, `list_placements`…; your client may show them with a prefix), use them. Call `list_apps` first and ask which application when there are several.
2. Otherwise, if `purchasely` is on PATH, use the CLI (skill purchasely-cli).
3. Otherwise, skip the cross-check and say so in the report.

A review only reads: do not call a tool that changes data.

After Step 2, run the cross-check and add a **Console cross-check** section to the report:

- **Placements**: every placement id in the code against `list_placements` (`vendor_id`). An id the Console does not know is a WARNING: Purchasely answers it with the default placement of the app (`is_default`), or with nothing when the app has none. A Console placement that no code calls is INFO only (another platform, an older app version or a campaign can use it).
- **Plans and products**: plan ids used in code (programmatic purchases, plan lookups) against `get_product_catalog`.
- **Custom events**: names passed to `Purchasely.emit` against `list_custom_events`. The code must send the `name` of the event exactly, not its `vendor_id`.
- **Stores**: the stores set up in the code against `list_platforms`.
- **Integration errors**: `list_client_errors`. Report each active error next to the code it points to.
- **SDK versions in the field**: `get_dashboard_sdk_versions`, compared with the version pinned in the project.

For a deeper check of the Console itself (unreachable audiences, attributes never set, campaign events never sent, uncapped campaigns), use the skill purchasely-audit.

## Step 1 — Detect the Platform

Determine the platform by inspecting the project files. Check in this order and stop at the first match:

| Signal | Platform |
|--------|----------|
| `Podfile` or `*.xcodeproj` with `import Purchasely` | **iOS (Swift/ObjC)** |
| `build.gradle*` with `io.purchasely` | **Android (Kotlin/Java)** |
| `package.json` with `react-native-purchasely` | **React Native** |
| `pubspec.yaml` with `purchasely_flutter` | **Flutter** |
| `plugin.xml` or `config.xml` with `purchasely-cordova` | **Cordova** |

If multiple platforms are detected (e.g., a monorepo), review each one separately and label the results by platform.

If no Purchasely SDK is detected, stop and tell the user: "No Purchasely SDK integration found in this project. Are you in the correct directory?"

**Platform-specific reference docs** to consult while running the checklist (load the one matching the detected platform):

- `../../references/ios/initialization.md` + `../../references/ios/api-reference.md` + `../../references/ios/common-patterns.md`
- `../../references/android/initialization.md` + `../../references/android/api-reference.md` + `../../references/android/common-patterns.md`
- `../../references/react-native/integration.md`
- `../../references/flutter/integration.md`
- `../../references/cordova/integration.md`

These hold the canonical install/init snippets, full API signatures, and platform-only patterns. Use them to verify the user's code matches the expected setup (e.g. correct CocoaPods version, ProGuard rules, MethodChannel registration on Flutter, plugin package alignment on cross-platform SDKs).

## Expert checkpoint

Before returning review findings, run a Purchasely expert checkpoint. If the harness exposes the Claude Code subagent `purchasely:purchasely-sdk-expert`, invoke it and pass the detected platform(s), SDK versions, running mode, key code paths inspected, candidate findings, and the evidence for each finding.

If that subagent is not available, do the checkpoint inline using the `purchasely-sdk-expert` guidance when available, or this fallback checklist:

- Confirm the SDK generation used for each finding: native iOS uses v6 (`6.3.0`, stable GA); native Android uses v6 (`6.3.0`, stable GA — Android never had a `6.0.0` tag); Flutter uses v6 (`6.3.0`, pulling native iOS `6.3.0` + Android core `6.3.0`); React Native uses v6 (`6.3.0`, stable GA, npm `latest`, pulling native iOS `6.3.0` / Android `6.3.0`); Cordova uses v6 (`6.3.0`, stable GA, npm `latest`, pulling native iOS `6.3.0` / Android `6.3.0`).
- Confirm version findings compare against `../../references/sdk-versions.md`.
- Confirm Full-vs-Observer findings account for the v6 default running mode change (applies to Cordova too — it no longer defaults to Full).
- Confirm removed/deprecated API findings are platform-specific and do not flag valid v6 APIs as if they were the removed v5 ones (React Native and Cordova are both now on the v6 builder API).
- Confirm presentation findings distinguish full-screen display from explicit embedded/nested rendering.
- Confirm interceptor findings prove every branch resolves exactly once.
- Confirm Observer-mode findings treat the post-`SUCCESS` synchronization as automatic for `purchase` (a manual `synchronize()` there is redundant), and as **missing for `restore` on iOS**, native and bridges (a manual `synchronize()` there is required). Confirm they use the correct platform dismissal API.
- Confirm each finding cites file/line evidence and is not based on a guessed signature.

Only keep findings that remain supported after this expert check, unless you explicitly document a reasoned disagreement.

---

## Step 2 — Search for Purchasely-Related Code

Search the entire codebase using these patterns to build a map of all Purchasely touchpoints:

**Initialization patterns:**
- Native v6: `Purchasely.apiKey(` (iOS fluent builder) / `Purchasely {` DSL or `Purchasely.Builder(` (Android) / `.runningMode(` / `.start(`
- Flutter v6: `PurchaselyBuilder.apiKey(` / `.runningMode(` / `RunningMode.full` / `.storekitVersion(` / `.start()`
- React Native v6: `Purchasely.builder(` / `.runningMode('full')` / `.storekitVersion('storeKit2')` / `.stores([` / `.start()`
- Cordova v6: `Purchasely.builder(` / `.runningMode(` / `.start(` / options-object `Purchasely.start({` (v5 positional `Purchasely.start(apiKey, stores, ...)` is removed)
- `PLYAlertMessage` / `PLYUIHandler` / `Purchasely.uiHandler` / `setUIHandler(` / `onAlert(` — on Android also grep the body of `onAlert` for `proceed(` and `onDismiss(` (see 3.3)
- `apiKey` / `PLY_API_KEY`

**Paywall patterns:**
- Native v6: `PLYPresentationBuilder` / `PLYPresentation {` / `.forPlacementId` / `.forScreenId` / `.build()` / `.preload(` / `buildView(` / `getFragment(` / `swiftUIView` / `screenId`
- Flutter v6: `PresentationBuilder.placement(` / `.screen(` / `.defaultSource()` / `.build()` / `.preload()` / `.display(` / `Transition.fullScreen()` / `PLYPresentationView(`
- React Native v6: `Purchasely.presentation.placement(` / `.screen(` / `.default()` / `.build()` / `.preload()` / `.display(` / `PLYPresentationView`
- v5 / removed (flag if present on native, Flutter v6, React Native v6, or Cordova v6): `fetchPresentation` / `presentationView` / `presentationController` / `presentPresentation` / `presentPresentationForPlacement` / `presentPresentationWithIdentifier`
- Cordova v6: `Purchasely.presentation.placement(` / `.screen(` / `.defaultSource()` / `.build()` / `.preload()` / `.display(`
- `PLYPresentation` / `PLYPresentationAction`
- `clientPresentation` — kept, unchanged in v6 on all platforms (BYOS — pass the presentation from `preload()`); do not flag it as removed or legacy
- `showPresentation` — v5, genuinely removed in v6 with no alias (flag if present on native, Flutter v6, React Native v6, or Cordova v6)

**Interceptor patterns:**
- Native v6: `interceptAction` / `PLYInterceptResult` / `PLYInterceptorInfo`
- Flutter v6: `Purchasely.interceptAction(` / `PresentationActionKind.` / `InterceptResult.success` / `.failed` / `.notHandled` / `removeInterceptor` / `removeAllInterceptors`
- React Native v6: `Purchasely.interceptAction('purchase'` / `'login'` / `'navigate'` / handler returning `'success'` / `'failed'` / `'notHandled'` / `removeActionInterceptor` / `removeAllActionInterceptors`
- v5 / removed (flag if present on native, Flutter v6, React Native v6, or Cordova v6): `setPaywallActionsInterceptor` / `setPaywallActionInterceptor` / `setPaywallActionInterceptorCallback` / `onProcessAction`
- Cordova v6: `Purchasely.interceptAction(Purchasely.PresentationAction.` / `Purchasely.InterceptResult.`
- `processAction` / `proceed` / `closePresentation` / `closeAllScreens`
- `PLYPresentationAction`

**Programmatic purchase patterns:**
- `purchaseWithPlanVendorId` / `Purchasely.purchase(` / `planWithIdentifier`

**Deeplink patterns:**
- Native v6 + Flutter v6: `handleDeeplink` / `allowDeeplink`
- React Native v6: `Purchasely.handleDeeplink(` (renamed from v5 `isDeeplinkHandled`) / `.allowDeeplink(` (builder modifier, default `true` — same as every platform; the builder just omits the key when unset)
- v5 tokens (removed with no alias on all v6 SDKs — FLAG on native/Flutter/React Native/Cordova v6 code): `isDeeplinkHandled` / `readyToOpenDeeplink`
- `setDefaultPresentationResultHandler` / `setDefaultPresentationDismissHandler`

**User management patterns:**
- `userLogin` / `userLogout` / `setUserAttribute`
- `setAttribute` / `setAttributes`
- `revokeDataProcessingConsent` / `clearBuiltInAttributes`
- `oneSignalPlayerId` (v5, removed with no alias — flag it) / `oneSignalExternalId` / `oneSignalUserId`

**Import statements:**
- `import Purchasely` / `@import Purchasely`
- `import io.purchasely`
- `react-native-purchasely` / `@purchasely/react-native`
- `purchasely_flutter`
- `purchasely-cordova`

Collect all file paths and line numbers where these patterns appear. This forms your audit surface.

---

## Step 3 — Run the Checklist

For each item of the checklist, search the code, analyze the context, and report one of:
- **PASS** — correctly implemented
- **FAIL** — incorrect or missing, must fix
- **WARNING** — suboptimal, should fix
- **SKIP** — not applicable to this platform or integration mode

The checklist audits the integration area by area. Its items live in five reference files, in the original order. For a full review, read the five files in order. When `$ARGUMENTS` names one area, read only the file that holds it.

**Read each file below before you run its checks.**

| File | Scope | Subsections |
| --- | --- | --- |
| `references/step-3-checklist-init-paywall-interceptor.md` | Universal | 3.1 Initialization; 3.2 Paywall Display; 3.3 Action Interceptor |
| `references/step-3-checklist-deeplinks-users.md` | Universal | 3.4 Deeplinks; 3.5 User Management |
| `references/step-3-checklist-wrapper.md` | Recommended when adopting the wrapper pattern | 3.6 Architecture (If a wrapper class exists) |
| `references/step-3-checklist-production.md` | Universal | 3.7 Production Readiness |
| `references/step-3-checklist-features.md` | Each subsection applies when its condition holds | 3.8 Observer Mode Post-Purchase (if Observer mode is detected); 3.9 Campaigns (if Campaigns are used in the Console); 3.10 Promotional Offers (if promo offers / offer codes are used); 3.11 Bring Your Own Screen — BYOS (if a Custom Screen delegate / provider is registered, or a Flow contains a Custom Screen step); 3.12 Lottie Animations (if the Screen uses Lottie, or the user reports blank / static animations); 3.13 Analytics & Events Forwarding (universal — low blocker, high payoff) |

Rule of 3.6, to apply even before you open its file:

If the project routes its Purchasely SDK calls through a single dedicated class — whatever its name (`PurchaselyWrapper`, `PurchaselyService`, `IAPManager`, …) — verify these recommended patterns. SKIP this entire section if there is no such class — do NOT suggest adding one unless the user asks.

---

## Step 4 — Generate the Report

Format the output as follows:

```
## Purchasely Integration Review — [Platform]

### Summary
X / Y checks passed | Z critical | W warnings

### Critical Issues (must fix before release)
1. **[FAIL] Interceptor handler does not return a result on every path** — `PaywallInterceptor.kt:45`
   The catch block on line 45 returns without producing an intercept result. On v6 every branch of the handler must return `success` / `failed` / `notHandled` (native: `PLYInterceptResult.*`; Flutter: `InterceptResult.*`; React Native: the string `'success'` / `'failed'` / `'notHandled'`; Cordova: `Purchasely.InterceptResult.*`).
   **Fix:** Return `PLYInterceptResult.FAILED` from the catch block (Flutter: `return InterceptResult.failed;`; React Native: `return 'failed';`).

### Warnings (should fix)
1. **[WARNING] API key hardcoded** — `AppDelegate.swift:12`
   ...

### Suggestions (nice to have)
1. ...

### Passed Checks
- [PASS] SDK initialized in AppDelegate
- [PASS] v6 presentation builder used (no removed `fetchPresentation`/`presentationView`)
- ...
```

For each critical issue and warning, include:
- The exact file path and line number
- A clear explanation of what is wrong and why it matters
- A concrete code fix (show the before/after or the exact code to add)

---

## Step 5 — Auto-Fix Option

After presenting the report, ask the user:

> "Would you like me to apply the fixes for the critical issues and warnings automatically?"

If the user agrees:
1. Apply fixes in order of severity (critical first, then warnings)
2. Show a diff summary of each change
3. Re-run the relevant checklist items to confirm the fixes are correct
4. Do NOT fix "suggestions" unless explicitly asked

If the user declines, end the review with the report.

## Completion Build Gate

Before returning a final review status, build the user's app with the project's canonical command (prefer the existing CI/build script). If the build fails, fix the error when it is within the Purchasely integration/review scope, rerun the build, and run relevant tests again until the app builds successfully. If the failure is clearly unrelated to Purchasely and outside the user's requested scope, report it as a blocking build failure instead of claiming the review is complete.

When auto-fixes were applied, this gate is mandatory: do not stop after checklist re-validation. Include the exact build/test commands and outcomes in the final response.
