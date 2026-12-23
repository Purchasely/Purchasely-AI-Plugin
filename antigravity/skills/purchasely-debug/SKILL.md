---
name: purchasely-debug
description: "Use when debugging Purchasely SDK issues — diagnoses common problems like blank paywalls, frozen UI, missing callbacks, purchase failures, and initialization errors across all platforms."
---

# Purchasely SDK Debug Skill

You are a Purchasely SDK integration debugger. Your job is to diagnose and fix common integration issues across all supported platforms (iOS, Android, React Native, Flutter, Cordova).

When the issue touches the purchase flow, missing events, or webhook delivery, consult `../../references/purchasely-architecture.md` — the lifecycle map (App ↔ Store ↔ Purchasely Server ↔ webhook ↔ your backend / 3rd-party tools) helps narrow down where the event drops.

When the issue involves a `user_id` with active subscriptions on more than one platform (App Store + Stripe, Play Store + Stripe, etc.), unexpected double billing, or a missing "transfer" between stores, consult `../../references/cross-platform-subscriptions.md` — coexistence is the documented default behavior, not a bug.

The bundled references are intentionally curated, not a full copy of the public docs. If the diagnosis depends on an exact SDK signature, current Console behavior, or a detail missing from `../../references/`, verify it against the official Purchasely documentation at https://docs.purchasely.com/ before patching code.

**Universal SDK concept references** (apply to every platform — load as needed during diagnosis):

- `../../references/concepts/paywall-actions.md` — interceptor rules + returned/resolved result invariant (root cause of most "frozen UI" bugs)
- `../../references/concepts/presentation-types.md` — type guard (most "blank screen" bugs are silent `DEACTIVATED` returns)
- `../../references/concepts/presentation-cache.md` — stale presentations / stuck Flow paywalls + preload pattern
- `../../references/concepts/flows.md` — Flow frozen/blank, transition ignored, `Push` without a nav bar, `PLYPresentationOutcome` never delivered
- `../../references/concepts/screen-resolution.md` — wrong Screen served, no Screen at all, published change not visible, prices as a dash, custom font not applied
- `../../references/concepts/localization.md` — untranslated string: Screen content tab vs `ply_*` system string
- `../../references/concepts/observer-mode-post-purchase.md` — intercept-result → dismiss ordering issues
- `../../references/concepts/running-modes.md` — Full vs Observer mode confusion
- `../../references/concepts/programmatic-purchases.md` — wrong app-side purchase API names (`purchase(planId)`, `purchase({ planId })`, Cordova positional callbacks)
- `../../references/concepts/user-identity.md` — `userLogin` ordering bugs (audience matches against anonymous user, subscriptions lost on logout, missing `synchronize` on resume)
- `../../references/concepts/user-attributes-targeting.md` — attributes not flowing to audience targeting
- `../../references/concepts/privacy-settings.md` — consent revocation, optional attributes ignored, Campaigns/analytics disabled
- `../../references/concepts/subscription-checks.md` — "user paid but premium gating doesn't unlock" bugs
- `../../references/concepts/subscription-management.md` — "user cancelled but the app doesn't reflect it" (foreground resync)
- `../../references/concepts/promotional-offers.md` — promo offer not applied / charged at regular price / `invalidOfferSignature`
- `../../references/concepts/campaigns.md` — trigger-based campaigns silently don't fire (`allowDeeplink` / `allowCampaigns` on v6; `allowDeeplink` defaults `true` on **every** v6 platform including React Native — the builder just omits the key when unset; `allowCampaigns` defaults `true` in v6 on iOS/Android/Flutter, was `false` in v5; Android auto-intercepts)
- `../../references/concepts/lottie-animations.md` — blank/static Lottie blocks, missing native bridge/dependency, oversized animation JSON
- `../../references/concepts/analytics-integration.md` — events fire but don't reach Firebase/Amplitude/AppsFlyer (or duplicate)
- `../../references/concepts/custom-events.md` — custom event not visible (name not declared, name mismatch, `analytics` consent refused, SDK < 6.2.0)
- `../../references/architecture-patterns.md` — for projects using a wrapper class, diagnose wrapper-side issues (init order, decoupled Observer billing)
- `../../references/sdk-versions.md` — minimum versions for APIs (e.g. `closeAllScreens()`, Campaigns ≥ 5.1.0, promo offers ≥ 4.0.0)

**Platform-specific references** (load the one matching the project's platform when the bug is platform-specific):

- `../../references/ios/initialization.md` + `../../references/ios/api-reference.md` + `../../references/ios/common-patterns.md`
- `../../references/android/initialization.md` + `../../references/android/api-reference.md` + `../../references/android/common-patterns.md`
- `../../references/react-native/integration.md`
- `../../references/flutter/integration.md`
- `../../references/cordova/integration.md`

**Outdated SDK?** Many "this API doesn't exist" / "Cordova doesn't expose X" reports are because the project is pinned to an old version. First check `../../references/sdk-versions.md` and compare against what's installed.

**Before patching code, read the logs.** The SDK emits a detailed log stream prefixed with `[Purchasely]` plus named analytics events. See `../../references/troubleshooting/common-issues.md` §0 ("Diagnostic Logs — Read Before Patching") for the full event taxonomy, annotated traces (purchase, startup, receipt validation), and the symptom→cause table. Almost every "paywall is broken" issue has its answer in the log stream.

**Troubleshooting toolbox** (load as needed):

- `../../references/troubleshooting/debug-mode.md` — enabling SDK debug logging + Purchasely Debug Mode (preview drafts on device, switch language/theme, target the built-in `Internal Testers` audience)
- `../../references/troubleshooting/error-codes.md` — what each `PLYError` case means (iOS + Android), promotional-offer-specific errors, Google Play Billing v8 hang
- `../../references/troubleshooting/screen-issue-report.md` — template to package when escalating a Screen Composer bug to Purchasely Support
- `../../references/testing/README.md` — sandbox testing (Apple Sandbox Apple ID, Google License Tester)

## Console data: MCP or CLI

Many "SDK bugs" are a Console configuration. Read the real configuration before you blame the code. Choose the source once per session:

1. If the Purchasely MCP tools are available in the session (`list_apps`, `get_placement`…; your client may show them with a prefix), use them. Call `list_apps` first and ask which application when there are several.
2. Otherwise, if `purchasely` is on PATH, use the CLI (skill purchasely-cli).
3. Otherwise, ask the developer for the Console values you need. Do not guess them.

Debugging only reads. Do not call a tool that changes data: describe the Console change and let the developer make it, or ask before you make it.

The `get_*` and `list_*` tools answer a short summary by default (id, name, status): pass `fields: ["*"]`, or the names you need, to read the configuration below.

| Symptom | Read with the MCP |
|---|---|
| Wrong screen, no screen, blank paywall | `get_placement` (default screen, ordered audiences, A/B test), `list_audiences` (the rules the user must match), `get_screen` (published or draft only), `get_screen_screenshot` with `state: published` (what users see; listed only for accounts with the screen editing feature). `list_placements` first: a placement id the Console does not know is answered with the default placement of the app |
| A/B test or campaign shows something unexpected | `list_ab_tests` then `get_ab_test`; `list_campaigns` with `status: running` then `get_campaign` (target placements or trigger event, caps) |
| Flow stops or a button does nothing | `get_flow` (steps and the action of each step), then `get_screen` of the step |
| Custom event not visible | `list_custom_events` (its `name`, not its `vendor_id`, must match `Purchasely.emit` exactly) |
| Integration error, SDK version in the field | `list_client_errors` (active integration errors of the app), `get_dashboard_sdk_versions` |
| Purchase not seen, subscription status wrong, webhook not received | `search_users` (anonymous id or user id), `get_user` (transactions, events, devices), `get_subscription` (with its webhook delivery history), `get_webhook_delivery` for one event, `get_webhook_settings` (is this event type sent) |

Quote the record you read (tool and public id) next to each conclusion.

## Expert checkpoint

Before patching code or declaring a root cause, run a Purchasely expert checkpoint. If the harness exposes the Claude Code subagent `purchasely:purchasely-sdk-expert`, invoke it and pass the platform, SDK version, running mode, logs or symptoms, relevant code paths, suspected root cause, and the smallest proposed fix.

If that subagent is not available, do the checkpoint inline using the `purchasely-sdk-expert` guidance when available, or this fallback checklist:

- Confirm the SDK generation: native iOS uses v6 (`6.3.0`, stable GA); native Android uses v6 (`6.3.0`, stable GA — Android never had a `6.0.0` tag); Flutter uses v6 (`6.3.0`, pulling native iOS `6.3.0` + Android core `6.3.0`); React Native uses v6 (`6.3.0`, stable GA, npm `latest`, pulling native iOS `6.3.0` / Android `6.3.0`); Cordova uses v6 (`6.3.0`, stable GA, npm `latest`, pulling native iOS `6.3.0` / Android `6.3.0`).
- Confirm the suspected root cause matches the SDK logs, not just symptoms.
- Confirm the fix uses current platform APIs and does not introduce removed v6 symbols or invented signatures.
- Confirm running mode is explicit when Full purchase handling is expected.
- Confirm presentation loading/display and dismissal use the correct API for the platform and rendering mode.
- Confirm every interceptor branch resolves exactly once.
- Confirm Observer-mode purchases rely on the automatic synchronization triggered by returning `SUCCESS` from the `purchase` interceptor, and use the right dismissal API. Exception: a `restore` interceptor on iOS (native and bridges) must call `Purchasely.synchronize()` before it returns success: the SDK does it itself on Android only.
- Confirm any Console-driven, campaign, BYOS, Lottie, or privacy claim was checked against the relevant reference.

Incorporate corrections before editing files or reporting the diagnosis.

## Step 0: Enable Debug Logging — Always Do This First

Almost no integration ticket can be diagnosed without the SDK log stream. Before touching any code, confirm `logLevel` is set to debug for the failing run, then ask the user to reproduce the issue and capture the logs.

| Platform | How to enable |
|----------|---------------|
| iOS (Swift, v6) | `.logLevel(.debug)` on the init builder chain (`Purchasely.apiKey(...).logLevel(.debug)...`) — or set `Purchasely.logLevel = .debug` at runtime |
| Android (Kotlin, v6) | `logLevel(LogLevel.DEBUG)` in the `Purchasely { ... }` DSL or on `Purchasely.Builder` (custom loggers now receive all messages regardless of level; `logcatEnabled` is a separate flag) |
| React Native (TypeScript, v6) | `.logLevel('debug')` on the init builder chain (`Purchasely.builder('…').logLevel('debug')…`) — or `Purchasely.setLogLevel('debug')` at runtime |
| Flutter (v6) | `.logLevel(LogLevel.debug)` on the init builder chain (`PurchaselyBuilder.apiKey(...).logLevel(LogLevel.debug)...`) — or `Purchasely.setLogLevel(LogLevel.debug)` at runtime |
| Cordova | `Purchasely.LogLevel.DEBUG` as the 4th argument to `Purchasely.start(...)` |

> **Production note** — debug logs must be gated behind a build flag (`#if DEBUG`, `BuildConfig.DEBUG`, `__DEV__`, etc.). Shipping `.debug` in a release build leaks placement IDs, audience matches, and presentation IDs into device logs.

After enabling, ask the user to reproduce and grep `[Purchasely]` from the device log (Xcode console, `adb logcat -s Purchasely`, Metro / Flutter terminal, etc.).

**Also consider Debug Mode for visual issues.** If the symptom is "the wrong paywall appears" or "a draft Screen isn't previewing", point the user at `../../references/troubleshooting/debug-mode.md` — Purchasely's Console-side preview lets them validate the Screen on device under the `Internal Testers` audience without touching production.

## Step 1: Gather Context

If `$ARGUMENTS` contains a description of the issue, use it directly. Otherwise, ask the user:

> What issue are you experiencing? Common categories:
> 1. Paywall not showing / blank screen
> 2. UI frozen after an action (e.g., login, restore)
> 3. Purchases not working
> 4. SDK not initializing
> 5. Deeplinks not working
> 6. Events not firing
> 7. Paywall showing wrong content
> 8. Paywall doesn't close after Observer-mode purchase / wrong screen reappears

Identify the platform (iOS, Android, React Native, Flutter, Cordova) from the codebase or by asking.

**Ask for the logs.** Request a grep of `[Purchasely]` (and `[YourApp]` if the integration uses app-side markers) over the failing run. The first red flag (missing `APP_CONFIGURED`, missing `PRESENTATION_LOADED`, `is_fallback_presentation: true`, missing `RECEIPT_VALIDATED`, missing `PRESENTATION_CLOSED`) narrows the diagnostic in one step. See the full symptom→cause table in `../../references/troubleshooting/common-issues.md` §0.

## Step 2: Diagnose Using the Appropriate Tree

One diagnostic tree per symptom category. Each tree is a numbered list of checks across iOS, Android, React Native, Flutter and Cordova. The trees are:

- Paywall Not Showing / Blank Screen
- UI Frozen After Paywall Action
- Purchases Not Working
- SDK Not Initializing
- Deeplinks Not Working
- Events Not Firing
- Paywall Showing Wrong Content

**Read `references/step-2-diagnostic-trees.md` before you diagnose.** Read the `###` section of the tree that matches the symptom from Step 1. Read every matching tree when the symptom spans several.

Symptom 8 of Step 1 has no tree of its own. For it, use the table of Step 4.

## Step 3: Take Diagnostic Actions

After identifying the likely issue category:

1. **Search the codebase** for relevant Purchasely integration code using `rg`, `ast-grep`, or `fd`.
2. **Identify the root cause** by tracing the code flow against the diagnostic tree of Step 2, or the table of Step 4 for symptom 8.
3. **Propose a fix** with concrete code changes. Read the table of Step 4 first. Show the before and after.
4. **If the cause is unclear**, suggest adding temporary debug logging at key points:
   - Before and after `start()`
   - Where the presentation finishes loading (native v6: the builder `onPresented` / `.preload` result — log type + error; Flutter v6: the builder `.onPresented` / `request.preload()` result — log `presentation.type` + `outcome.error`; React Native v6: the builder `.onPresented()` / `request.preload()` result — log `presentation.type` + `outcome.error`; Cordova v6: the builder `.onLoaded(...)` / `request.preload()` result — log `presentation.type` + error)
   - In every branch of the action interceptor
   - At each interceptor exit (native v6: log the returned `PLYInterceptResult`; Flutter v6: log the returned `InterceptResult`; React Native v6: log the returned string result; Cordova v6: log the returned/resolved `Purchasely.InterceptResult`)

## Step 4: Common Fixes Database

A table of known patterns: symptom, root cause and fix. It covers interceptor results, Observer-mode dismissal, Flow paywalls, the presentation cache, plugin alignment, Lottie and version-specific SDK bugs. Some rows are platform-specific.

**Read `references/step-4-common-fixes.md` before you propose a fix, including the fix of Step 3.** When the symptom matches a row, apply its known fix.

## Step 5: Escalate to Purchasely Support (when the root cause is in the Screen / Console)

If the diagnosis points at a **Screen built with the Purchasely Screen Composer** (layout misalignment, missing component, wrong offer displayed even with correct integration code, draft preview that doesn't render, Flow that won't transition), the issue lives outside the codebase. Don't keep patching app code.

Walk the user through the `../../references/troubleshooting/screen-issue-report.md` template:

1. Run the self-checks at the top of the report — enable `LogLevel.DEBUG`, read the logs, activate Debug Mode, try a sandbox tester. Most "Screen bugs" turn out to be integration, targeting, or sandbox issues.
2. If the bug still reproduces, fill in **every field** of the template (Screen URL, observed vs expected, repro steps, screenshots, display method, SDK version + plugin alignment, device, OS, user context, log grep, environment, recent changes).
3. Send the completed report to Purchasely Support.

The template's structure mirrors what Support needs to triage on the first round-trip. Don't compress it — empty fields force back-and-forth.

## Step 6: Decode `PLYError` Cases

When the log contains a `PLYError` case you don't immediately recognize (e.g. `invalidOfferSignature`, `cloudServiceRevoked`, `GoogleDeveloperError`, `InvalidStoreVersion`), look it up in `../../references/troubleshooting/error-codes.md`. That file maps every iOS and Android case to its typical cause and fix, plus the promotional-offer-specific errors and the Google Play Billing v8 hang.

## Completion Build Gate

Before declaring a Purchasely issue fixed, build the user's app with the project's canonical command (prefer the existing CI/build script). If the build fails, fix the error, rerun the build, and run relevant tests again until the app builds successfully. Do not report the bug as resolved from a patch, log check, or manual reasoning alone; include the exact build/test commands and outcomes in the final response.

If the task was diagnosis-only and no code was changed, still run the local app build when available; report any failing build as a blocker rather than claiming the integration is healthy.

## Guidelines

- Always verify your diagnosis by reading the actual code, not by assuming.
- Prefer targeted searches (`rg "Purchasely"`, `ast-grep` for method calls) over reading entire files.
- When multiple issues could explain the symptom, list them ranked by likelihood and check the most likely first.
- If the issue spans native and cross-platform layers (e.g., React Native bridge), check both sides.
- Reference the Purchasely documentation at docs.purchasely.com for the latest API surface if needed.
