# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- `LICENSE`: the copyright notice is open-ended (`2026-present`).

## [2.6.0] — 2026-12-23

### Added

- React Native, Flutter and Cordova 6.4.0: the form listener (`addFormListener`, `setFormListener`), the Piano visitor id and `component_name` in the platform references and in `references/concepts/forms.md`. React Native and Flutter: Custom Screens (`setCustomScreenProvider`) in `references/concepts/byos.md`, with their limits. Flutter: `androidGestureRecognizers` for an inline paywall in a scroll view.
- Native SDK 6.4.0 (iOS and Android): `references/concepts/forms.md` documents forms and text fields, with the listener (`PLYFormDelegate` on iOS, `FormListener` on Android), the type of each value, the consent rule and a troubleshooting table. The platform references, the campaigns, attributes, privacy, identity, Lottie and analytics pages have the other changes: `ply_campaigns` replaces `ply_experiments`, `userLogin` over another logged-in user clears the attributes, `pianoVisitorId` on iOS.
- `purchasely-review`: checks for the `Purchasely` pod, the attributes set before `userLogin`, the form listener, the replaced attributes, and the Custom Screens of React Native and Flutter. `purchasely-debug`: seven 6.4.0 symptoms.
- `antigravity/README.md`: the page that the Antigravity Marketplace shows before an install. It lists the skills, the sign-in steps and example requests.
- `gemini-extension.json`: the Purchasely MCP server (`https://mcp.purchasely.io/mcp`, Streamable HTTP). `gemini extensions install` now gives the skills and the MCP server; Gemini CLI signs you in with OAuth.
- `antigravity/`: an Antigravity plugin with the nine skills, an always-on rule, the Purchasely MCP server (OAuth with dynamic client registration), a logo and suggested prompts. Install it with `agy plugin install ./antigravity` from a clone.
- `.codex-plugin/plugin.json`: the OpenAI review test cases (`extensions["com.openai"].review.test_cases`, 5 positive and 3 negative), run on the OpenAI reviewer demo app. The OpenAI portal imports them from the ZIP and shows them read-only.

### Changed

- iOS install: Swift Package Manager (or Carthage) only. CocoaPods accepts no new version since December 2, 2026, and its last Purchasely version is 6.3.0. The skills no longer add `pod 'Purchasely'`, and explain the move to the Swift package.
- Version pins of native iOS, native Android, React Native, Flutter and Cordova: 6.4.0. On iOS, Flutter needs Swift Package Manager and Cordova needs `cordova-ios` 8 or later.
- `purchasely-integrate`, `purchasely-review`, `purchasely-migrate`, `purchasely-debug` and `purchasely-sdk-expert`: each `SKILL.md` is now a short entry file (10 to 21 KB, down from 26 to 76 KB). The long steps moved, unchanged, to a `references/` folder inside each skill. The agent reads a step's file before it does that step. Antigravity cut these five skills at 24,000 bytes; it now loads them whole. The instructions do not change.
- `AGENTS.md` and `GEMINI.md`: one line says where a skill's own `references/` files live.

### Fixed

- Observer mode: the references, the five SDK skills and the code samples now say who synchronizes a restore. After a `restore` interceptor returns success, the SDK synchronizes on Android only. On iOS (native, React Native, Flutter and Cordova, all 6.x versions), call `Purchasely.synchronize()` before you return success. The plugin said that the SDK did it on both platforms, and `purchasely-review` marked the call as redundant. It is now a FAIL when it is missing on iOS. `references/concepts/observer-mode-post-purchase.md` has the code for each platform.
- Observer mode: the table of `purchasely-integrate` gives the real minimum versions of the dismissal methods: 6.0.0 on iOS, Flutter, React Native and Cordova, 6.0.1 on Android. It asked for the latest version.
- Custom Screens and interceptor samples: the id of the screen is `presentation.screenId`. The iOS and Android samples used `presentation.id`, which v6 does not have.
- `antigravity/`: the plugin now ships real files instead of symlinks, so `agy plugin install ./antigravity` works. `npm run sync:antigravity` regenerates the copies from `purchasely/`, and CI fails if they drift.
- `.mcp.json`: no `description` on the `purchasely` server. The OpenAI plugin upload refuses it ("App setup does not support these MCP settings: description").

## [2.5.2] — 2026-12-08

### Changed

- `skills/purchasely-migrate` and `purchasely-sdk-expert`: wording that the agentskill.sh security scan read as urgency ("immediately") or as a command call (`cordova.exec()`). The instructions do not change.

## [2.5.1] — 2026-12-08

### Fixed

- `references/react-native/integration.md`: the logout example says that `closeAllScreens()` calls the native SDK, so the snippet guard of `npm test` passes again.
- `references/concepts/screen-resolution.md`: an unknown placement id gets the app's default placement, and no screen only when the app has none.
- `references/concepts/observer-mode-post-purchase.md`: React Native v6 has `closeAllScreens()`.

## [2.5.0] — 2026-12-08

### Added

- SDK 6.3.0 on every platform (native iOS and Android, Flutter, React Native, Cordova): the references and skills document the subscription status listener (`addUserSubscriptionStatusDelegate` on iOS, `addUserSubscriptionStatusListener` elsewhere, `userSubscriptionStatusFlow()` on Android), the `ply/restore` deeplink, campaign experiments (`EXPERIMENT_ASSIGNED` / `EXPERIMENT_EXPOSED` events, `ply_experiments` / `ply_holdout`, `exposed()`), the `supportInvestigation` consent purpose and the "Ignore device text size" screen setting.
- Public methods that the references did not name before, with their signatures: for example iOS `setEventCallback`, `addLogger`, `getUserAttribute(for:)` and the `PLYPlan` price members; Android `addLogger`, `setCustomScreenProvider`, the dynamic offering and built-in attribute methods; `closeAllScreens`, `getBuiltInAttribute(s)` and the array attribute setters on the bridges; a table of the other Cordova exports.
- `purchasely-review`: checks for the deprecated purchase listeners, the Android 6.3.0 restore error, the experiment variant without a screen and the inline paywall close. `purchasely-debug`: three 6.3.0 symptoms.
- `.mcp.json`: the plugin declares the Purchasely MCP server, `https://mcp.purchasely.io/mcp`. Claude Code, Copilot CLI and Codex install it with the plugin. You sign in with your Purchasely account the first time your assistant uses it.
- `README.md` in the plugin folder: what the plugin does, and what it runs, sends, and fetches. The plugin directories show it on the listing.
- `.claude-plugin/plugin.json`: `displayName` and `author.url`.
- Plugin icons with the Purchasely brand mark: `.claude-plugin/icon.png` (1280 px, for the Anthropic directory), and `logo` and `composerIcon` in the Codex manifest (`.codex-plugin/logo.png`, `.codex-plugin/composer-icon.png`).
- `.mcp.json`: the `purchasely` server declares its OAuth setup for the OpenAI plugin portal (`extensions["com.openai"].auth`: OAuth with dynamic client registration, on `https://mcp.purchasely.io/oauth/client`). Without it, the portal refuses the ZIP with `mcp_auth_incomplete`. Claude Code, Cursor and Codex sign in as before.
- `.codex-plugin/plugin.json`: `extensions["com.openai"]` with the review declaration (no commerce: the plugin sells nothing to the ChatGPT user) and the release notes of the first public version.
- `skills/purchasely-analytics/SKILL.md`: a read-only skill that answers questions about the metrics of an app with the dashboard tools of the Purchasely MCP server: MRR, paywall views and conversions, subscription starts, paying subscription movements, retention, MAU, A/B test variant stats, and running campaigns with the placement each one targets. It states the date range and the currency, reads `explain_dashboard` when a definition matters, and has a workflow to diagnose a conversion drop (compare periods, split by platform, placement, audience and screen, check recent changes to campaigns, placements, screens and A/B tests, check client errors and SDK versions).
- `skills/purchasely-paywall/SKILL.md`: a skill that creates and edits screens and flows with the Purchasely MCP server (`generate_screen`, `generate_screen_from_screenshots`, `edit_screen_with_ai`, `generate_flow` and their status tools), shows the preview and a screenshot, runs a store compliance checklist (App Store Guideline 3.1.2, Google Play subscription disclosures, restore purchases, terms and privacy links), and calls `publish_screen` only after the user approves a screenshot. It says that a screen generated from Claude gets placeholder pictures.
- `skills/purchasely-audit/SKILL.md`: a read-only skill that compares the Console configuration (through the Purchasely MCP server, or the `purchasely` CLI) with the app's code: placement ids called in code but unknown in the Console and placements never called, audiences that a broader audience above them makes unreachable, user attributes that audiences read but the code never sets, campaign trigger events that the code never emits, running trigger campaigns without a cap, and Console features that the installed SDK version cannot run. It reports a table of anomaly, evidence, impact and fix, sorted by impact, and leaves the SDK integration review to `purchasely-review`.

### Removed

- The `SessionStart` hook and its `hooks/` folder (`hooks.json`, `hooks-cursor.json`, `run-hook.cmd`, `session-start`, `intro.md`), and the root `hooks` link. Plugin directories do not accept hooks or scripts from every publisher, and the hook only repeated the list of skills at the start of a session. The skills still load through their `description`.

### Changed

- `skills/purchasely-paywall`, `purchasely-analytics`, `purchasely-audit` and the **Console data: MCP or CLI** sections: facts checked against the backend and the MCP tool schemas. A created screen is published at once. The daily limit of 50 counts AI generations and edits per app. The workflows ask for `fields: ["*"]` to read targets, variants and audiences.
- `skills/purchasely-audit`: a campaign trigger event that no code sends is reported as "not sent from code, unverified". A screen can send it with the `track_event` action, which the code search cannot see.
- `references/sdk-versions.md`, the platform references and the skills pin native iOS, native Android, Flutter, React Native and Cordova to `6.3.0`. The `purchasely-migrate` description names the new target pins.
- Android: the references say that 6.3.0 uses Google Play Billing 9.1.0. The advice to force Billing `8.3.0` is removed.
- React Native: from 6.3.0 the iOS SDK comes from Swift Package Manager inside the `react-native-purchasely` pod (no `pod 'Purchasely'`, CocoaPods 1.13+).
- A `DEACTIVATED` presentation: from 6.3.0, `display()` opens nothing and returns once with an empty outcome. The references no longer say "do not display" or "undefined behaviour".
- `skills/purchasely-debug`, `purchasely-review`, `purchasely-integrate` and `purchasely-sdk-expert`: a **Console data: MCP or CLI** section. When the Purchasely MCP tools are available, the skill reads the real Console data with them, otherwise with the `purchasely` CLI, otherwise it asks. Debug reads the placement, its audiences, the screen and its published picture, the campaigns, the client errors, the user and the webhook deliveries; review compares the placements, plans, custom events and stores of the code with the Console; integrate fetches the real placement ids, plans, custom events and stores before it writes code.
- `skills/purchasely-review` and `purchasely-sdk-expert`: point to `purchasely-audit` for a Console audit.
- `skills/purchasely-cli/SKILL.md`: prefers the MCP tools when they are available, and points to `purchasely-analytics` and `purchasely-paywall`.
- `README.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, the plugin `README.md` and `.claude-plugin/marketplace.json` list the nine skills.
- `.codex-plugin/plugin.json`: `mcpServers` points to `.mcp.json`. `shortDescription` is `Purchasely SDK and Console`, within the 30-character limit of the OpenAI directory. The descriptions mention the MCP server.
- `.claude-plugin/marketplace.json`: the plugin description mentions the MCP server.
- `skills/purchasely-sdk-expert/SKILL.md`: the description names custom events, a keyword that only the removed session-start text carried.
- `references/purchasely-architecture.md`: the two architecture diagrams are links to their SVG files in `docs/diagrams/`, outside the plugin folder. The plugin folder holds no image: the Anthropic directory refuses a plugin that cites an image when its organization is not Verified.
- `README.md` and `skills/purchasely-cli/SKILL.md`: the `purchasely` CLI 1.0.0 is a native program. It does not need Node any more.
- Codex manifest, for the OpenAI directory listing: `longDescription` describes the MCP server and the SDK skills in 435 characters, and two of the three `defaultPrompt` entries ask about Console data instead of the SDK.
- Codex manifest: `brandColor` moves to the new brand green, `#002420`, and `brandColorDark` is `#EEF3E9` (OpenAI asks for a 2:1 contrast against `#212121`).
- Codex manifest: `capabilities` lists what the plugin does in words (`Read your app monetization setup`, `Read revenue analytics`, `Create and update campaigns and A/B tests`) instead of `read` and `write`. The second `defaultPrompt` is `List my running campaigns and the placement each one targets.`
- `.codex-plugin/composer-icon.png`: the brand mark now fills the whole square, edge to edge on a transparent background (512 px, brand green `#002420`). The previous icon kept a margin, so the waves disappeared at the small size of the Codex and ChatGPT composer.

### Fixed

- Cordova: `clientPresentationDisplayed` and `clientPresentationClosed` exist from 6.3.0. The references said they were not available.
- Flutter and React Native: `Purchasely.closeAllScreens()` exists in v6. `sdk-versions.md`, `purchasely-debug`, `purchasely-review` and `purchasely-sdk-expert` said it did not.
- `concepts/analytics-integration.md`: the Flutter event API is `Purchasely.listenToEvents` (alias `addEventListener`). The file named `purchaseListener` and `eventStream`, which do not exist.
- `purchasely-review`: the removed `intro*` / `introductory*` plan methods concern Android only. The iOS `PLYPlan` keeps them.
- `.codex-plugin/plugin.json`: `supportURL` points to https://www.purchasely.com/support. The OpenAI directory requires it.
- `.codex-plugin/plugin.json`: `termsOfServiceURL` points to https://www.purchasely.com/terms-of-service. The previous address, `/terms-and-conditions`, answers 404.

## [2.4.1] — 2026-10-23

### Security

- `skills/purchasely-cli/SKILL.md`: no `curl | sh` install command (the skill points to https://cli.purchasely.io), and the agent never asks for a key: the developer types the Management API key at the `purchasely auth login` prompt and puts the SDK API key in the app configuration. The agentskill.sh scan scored the skill 35/100.

## [2.4.0] — 2026-10-23

### Changed

- `skills/purchasely-cli/SKILL.md`: a **Key metrics of an app** section for `purchasely dashboard summary` (CLI 0.3.0 or later): MRR, active subscriptions, paywall unique viewers and conversions of one app, as JSON, or as a sparkline per metric with `--output table`. The skill description, the session-start intro, `README.md`, `AGENTS.md` and `GEMINI.md` mention it.

## [2.3.0] — 2026-10-22

### Added

- `skills/purchasely-cli/SKILL.md`: a skill that teaches an agent to use the public `purchasely` CLI to fetch the placements, products, plans, campaigns, custom events and applications of an app before it writes SDK code. Read-only first, `--dry-run` before any write, no API key in a command or an output, and the SDK API key is asked from the developer (Console, App settings). `purchasely-sdk-expert`, `purchasely-integrate`, `purchasely-review` and `purchasely-debug` point to it when `purchasely` is on PATH. Listed in the session-start intro, `README.md`, `AGENTS.md` and `GEMINI.md`.

## [2.2.0] — 2026-10-09

### Added

- `references/concepts/custom-events.md`: custom events on native iOS and Android 6.2.0. Covers `Purchasely.emit` (Swift, Objective-C, Kotlin, Java), the exact-name Console declaration, property types, the `ply_custom_events_tracked` / `ply_custom_events_last_tracked` built-in attributes, the `analytics` consent purpose, the separate delivery queue, the custom-event campaign trigger, the `track_event` screen action, and a troubleshooting list. Aligned with docs.purchasely.com 6.2: Console setup (Targeting > Events, properties), trigger property filters (AND/OR) and `allowCampaigns`, and the experiment Primary KPI. Indexed in `concepts/README.md`, the `purchasely-sdk-expert` routing index, the `purchasely-debug` and `purchasely-integrate` reference maps, and the session-start routing sentence.
- Native 6.1.x APIs: the web redemption result (`webRedemptionDelegate` on iOS, `webRedemptionListener` on Android) in `concepts/web-checkout.md`, the app-provided anonymous user id (`appAnonymousUserId` on iOS, `anonymousUserId` on Android) in `concepts/user-identity.md`, `proxy` in both `initialization.md` files, and the `REDEMPTION_CONSUMED` / `REDEMPTION_FAILED` events in `concepts/analytics-integration.md`.
- iOS 6.2.0: the `signPromotionalOffer(storeProductId:storeOfferId:purchaseContextToken:success:failure:)` variant and purchase attribution (the two older signing variants are deprecated in the docs, with no compiler annotation in 6.2.0) in `concepts/promotional-offers.md`, `concepts/programmatic-purchases.md` and `concepts/observer-mode-post-purchase.md`; the `PLYDataProcessingPurpose.refundHandling` purpose and the 6.1.0 `PrivacyInfo.xcprivacy` data types in `concepts/privacy-settings.md`.
- Android 6.2.0: `PLYPlan.dump()` and the 200-line `retrieveLogs()` in `troubleshooting/debug-mode.md`; the `ply_active_subscriptions` / `ply_expired_subscriptions` built-in attributes (also on iOS 6.2.0) in `concepts/user-attributes-targeting.md`; an "Upgrading to 6.2.0" block in `android/migration-v6.md` and `android/api-reference.md` with the source-compatibility changes (`PLYEvent` subclass, `StoreType.STRIPE`, nullable `expiredSubscriptions`).
- `skills/purchasely-review/SKILL.md`: review items for a server that reads `appAccountToken` / `applicationUsername` to identify the user (iOS 6.2.0+), for Observer-mode promotional offers signed without the purchase context token, and for the Android 6.2.0 source-compatibility changes.
- `purchasely/references/ios/action-dispatch.md`: documented the evidenced iOS gesture behavior for component and ancestor actions, with a concrete `get_screen` action-inventory lookup path and explicit limits on inferred dispatch order.
- `references/android/api-reference.md`: a **UI Handler — Alerts** section. An `onAlert` implementation that displays its own dialogs must end every branch with `proceed()` or `alert.onDismiss()`; the paywall action that raised the alert stays open until then, so a branch calling neither leaves the Screen displayed and unresponsive, close button included. Covers the `PLYAlertMessage` base-class helpers (`onDismiss()`, `getTitleContent()`, `getContentMessage()`, `getButtonContent()`) and the order/exclusivity rules.
- `references/android/migration-v6.md`: a `PLYUIHandler` section and a verification-checklist item — the signature is unchanged, but early v5 releases did not wait for the alert dismissal, so a missing call is a latent v5 bug the migration surfaces.
- `references/android/common-patterns.md`: a **Custom alert dialogs (`PLYUIHandler`)** pattern dismissing from `setOnDismissListener`.
- `references/troubleshooting/common-issues.md`: §2 "UI Frozen / Paywall Stuck" now lists the custom `PLYUIHandler` as Cause A alongside the unresolved interceptor (Cause B), plus a row in the symptom → likely cause table.
- `references/concepts/paywall-actions.md`: an Android anti-pattern for an `onAlert` that dismisses neither way.
- `skills/purchasely-review/SKILL.md`: check 3.3 flags an `onAlert` branch that can skip both calls, both calls made for the same alert, and `onDismiss()` called before the custom dialog closes. Skipped on iOS and the cross-platform bridges — the contract is Android-specific.
- `skills/purchasely-debug/SKILL.md`: "UI Frozen After Paywall Action" names the UI handler as the second Android cause and adds a step to audit it, plus a symptom-table row.
- `skills/purchasely-migrate/SKILL.md`: a **UI handler alerts** step in the Android workflow.
- `skills/purchasely-sdk-expert/SKILL.md`: a routing-index row for `PLYUIHandler` / custom alert dialog questions.
- Bridges 6.1.0 to 6.2.0 (Flutter, React Native, Cordova): `webRedemptionListener` / `addWebRedemptionListener` / `removeWebRedemptionListener`, `anonymousUserId(id, override)`, `proxy(api)` and `appHandlesRedemptionAlert` on the builder (6.1.0); `Purchasely.emit` (6.2.0; Flutter returns a `Future` and fails on a `DateTime`, React Native returns `void`, Cordova takes optional success and error callbacks); `signPromotionalOfferWithToken` (6.2.0, iOS only, resolves empty on Android; `signPromotionalOffer` is deprecated); the `refundHandling` consent purpose (Flutter `refundHandling`, React Native `REFUND_HANDLING`, Cordova `DataProcessingPurpose.refundHandling`, ignored on Android); the `REDEMPTION_CONSUMED` / `REDEMPTION_FAILED` events.
- Bridge behavior changes: `SubscriptionSource` gains `webCheckoutStripe` and `none` moves from 4 to 5 on Flutter and Cordova (an exhaustive `switch` or a raw `4` comparison breaks); React Native adds `WEB_CHECKOUT_STRIPE`. `purchaseToken`, `nextRenewalDate` and `cancelledDate` are `null` on Android and absent on iOS (a strict TypeScript build can break on React Native). A redemption deeplink ignores `allowDeeplink`.
- `skills/purchasely-review/SKILL.md`: a review item for the deprecated bridge `signPromotionalOffer`.

### Changed

- Latest native SDK versions are now iOS **6.2.0** and Android **6.2.0** (were 6.0.0 and 6.0.1) in `references/sdk-versions.md`, the install snippets, the migration targets and the skills. The `purchasely-migrate` skill `description:` changed (native target pins). Flutter, React Native and Cordova are now on **6.2.0** (iOS 6.2.0 / Android 6.2.0, were 6.0.0 with iOS 6.0.0 / Android 6.0.1): `sdk-versions.md` rows, install snippets, the bridge-to-native table, the skills and the `purchasely-migrate` bridge targets. The rule that said the bridges do not expose the 6.1 and 6.2 features is removed.
- Bridge pins: 6.1.0 embeds iOS 6.1.0 / Android 6.1.0, 6.1.1 embeds iOS 6.1.2 / Android 6.1.1, 6.2.0 embeds iOS 6.2.0 / Android 6.2.0, the same on the three bridges. The `sdk-versions.md` Android toolchain rule lists the bridge floors, which did not change from 6.0.0 to 6.2.0. The Cordova note no longer names a tracker: Cordova still has no inline view in 6.2.0.
- `references/concepts/` (`user-identity.md`, `web-checkout.md`, `promotional-offers.md`, `privacy-settings.md`, `programmatic-purchases.md`, `observer-mode-post-purchase.md`, `custom-events.md`, `README.md`): "native only" notes now name the bridge versions that expose each API.
- `references/concepts/privacy-settings.md`: `revokeDataProcessingConsent([])` grants every purpose back because native replaces the stored set. Flutter and Cordova pass an empty list through. React Native dropped an empty array from 6.0.0 to 6.1.1, so it works from 6.2.0. On Android, an array that holds only `refundHandling` is ignored and so also becomes an empty set.
- `skills/purchasely-review/SKILL.md`: the "SDK version is current" item reads the versions from `references/sdk-versions.md` instead of hardcoded numbers.
- `references/troubleshooting/` and the `common-patterns.md` files: symptoms fixed in native 6.1.x or 6.2.0 now say so and recommend the upgrade first (invisible window after a dismissal, `onDismissed` lost on an app-presented controller, paywall freeze after two purchase attempts, `closeAllScreens()` with stacked screens, deeplinks after the first one, and others). Workarounds stay for older versions only.
- `references/ios/migration-v6.md`: iOS 6.2.0 puts a per-purchase context token in `appAccountToken` / `applicationUsername` instead of the anonymous user id.
- `purchasely/agents/purchasely-sdk-expert.md`: the Claude Code agent now sets `effort: medium`. The `sonnet` alias resolves to Sonnet 5.5, whose default effort is `high`; `medium` is sufficient for a question answered from the references, and the answer comes faster and costs less.
- Clarified Cordova dismissal semantics across the migration/integration guides, post-purchase reference, and debug/integrate skills: `request.close()` and `Purchasely.closeAllScreens()` both dismiss all displayed screens, while `closePresentation()` is a deprecated alias.

## [2.1.1] — 2026-09-02

A marketplace install of the Claude Code plugin reported `failed to load` since `2.0.0`. The plugin's own manifest declared a hooks file that Claude Code already loads by convention, so the `SessionStart` hook never reached the session.

### Fixed

- `purchasely/.claude-plugin/plugin.json`: removed the redundant `"hooks": "./hooks/hooks.json"` key. Claude Code loads `hooks/hooks.json` on its own, so the manifest entry made the plugin fail to load with `Hook load failed: Duplicate hooks file detected`. The skills, the agent and the commands loaded, the session-start hook did not. `2.0.0-rc.6` removed the same key from the root `.claude-plugin/plugin.json`, but the marketplace installs `./purchasely`, so the nested manifest is the one that reaches the harness.

## [2.1.0] — 2026-09-02

The `purchasely-sdk-expert` skill now verifies and cites a source before it answers a behavior question, and it routes a topic to the right reference instead of guessing. A support investigation had spent a day reading SDK and backend source code to rediscover a documented product rule.

### Added

- `skills/purchasely-sdk-expert/SKILL.md` and `agents/purchasely-sdk-expert.md`: a **Source of truth** rule. Search the bundled `references/` first and cite `path:line`, then check https://docs.purchasely.com/ when a detail is missing, dated, or depends on an exact signature or on current Console behaviour, and say "I do not know" plus where to look rather than answer a product behaviour rule from memory. Source code never defines expected behaviour.
- `skills/purchasely-sdk-expert/SKILL.md`: a **Routing index** table at the top of the file (topic to reference file) covering every file in `references/concepts/` plus the cross-store, versions, Console and architecture references.
- `skills/purchasely-sdk-expert/SKILL.md`: the campaign capping rule in the Campaigns section, with its source. Capping applies to trigger-based delivery only, never to a campaign served through a Placement.

### Changed

- `skills/purchasely-sdk-expert/SKILL.md` and `agents/purchasely-sdk-expert.md`: the `description:` now covers product and Console behaviour questions (campaign triggers and capping, audiences, placements and screen resolution, A/B tests, running modes, cache, offer eligibility, localization), questions asked by another agent, and "how does X work" / "why does X happen" / "X does not work" reports. The previous wording only described SDK questions, so a product behaviour question did not reliably invoke the skill.
- `hooks/intro.md`: the session-start routing sentence lists the same concept keywords, and states that a report of something not working goes to the skill and to `references/concepts/` before any source code.
- `skills/purchasely-sdk-expert/SKILL.md`: the answering workflow now looks up the documented behaviour before it classifies the question. A report that something does not work is no longer routed straight to `purchasely-debug`; it goes there only when the observed behaviour diverges from the documented one.
- `references/concepts/campaigns.md`: the trigger-only capping rule is now also stated in the opening summary, so it is visible without reading the whole file.

## [2.0.1] — 2026-07-27

Documentation FAQ (docs.purchasely.com Help Center) and the bundled references were cross-checked in both directions; this release imports the FAQ knowledge that had no reference coverage.

### Added

- `references/concepts/flows.md` — Flows: `display()` must own the presentation or navigation is lost, Transitions only override Open Screen / Open Placement / Deeplink / Web Page, Display Mode vs Transition Type (`Push` needs a nav bar, else Modal on iOS / Full screen on Android), `PLYPresentationOutcome` fields and local-vs-global dismiss handler, freeze/blank causes, Flow analytics fields, Quiz answers via the custom user attribute listener.
- `references/concepts/screen-resolution.md` — Placement resolution order (Audience priority → *Everyone else* → A/B override), Audience vs conditional visibility, expired-subscription attribute caveat, no-Screen-at-all checklist, published-change-not-visible, custom fonts (native project + iOS PostScript name), prices rendering as a dash, expected cross-platform rendering differences.
- `references/concepts/localization.md` — the two localization layers (Screen content in the Console vs `ply_*` system strings in the app bundle), 17 SDK languages with English fallback, no per-component fallback, store-formatted prices/durations, `setLanguage` per platform.
- `references/console-and-data.md` — Console and data answers the SDK expert gets asked in the same thread: environments and per-app API keys, duplicating a Screen across apps, why a Plan cannot be deleted, roles and access, A/B test reading (26 variants, deterministic bucketing, weights, control-group structures, constraints, when to read), Server vs UI/SDK events, webhook/forwarding/Client API/CSV channels, dashboard-vs-own-query discrepancies, gross revenue vs store payout, subscriber base import.
- `references/troubleshooting/common-issues.md` §13–15 — prices rendering as a dash, published Console change not visible, custom font not applied / text clipped on one platform.
- `references/concepts/user-identity.md` — pseudonymous-by-design section (no PII required, never use an email as user ID), anonymous user lifecycle table (reinstall, logout, multi-device), unknown users (causes, no webhook by default, self-resolution), one-subscription-two-accounts and family sharing.
- `references/concepts/privacy-settings.md` — GDPR roles and DPA, certifications and Trust Center, DPIA/TOMs on request, the four-entry processing register with legal basis and revocability, children-oriented app mode and its trade-off, `POST /user_deletion_requests` (HMAC signature, coverage, 50 req/10 min throttle).
- `references/architecture-patterns.md` §6 — inline paywall rules: Cordova unsupported, preload required, height configured in the Composer and exposed as `PLYPresentation.height`, view removal on `onCloseRequested` is app-side, unbounded container caveat, Console preview is not a size reference.

### Changed

- `references/concepts/user-identity.md` — `userLogin` completion documented as `shouldRefreshCredentials` (a subscription was transferred → refresh rights from your backend) instead of an "is new user" flag; transfer emits `DEACTIVATE` on the anonymous ID and `ACTIVATE` on the connected one; only subscriptions transfer, not consumables/non-consumables.
- `skills/purchasely-sdk-expert/SKILL.md` and `skills/purchasely-debug/SKILL.md` reference maps updated with the new files.

## [2.0.0] — 2026-07-24

First stable release of the v6-generation plugin. All five SDK platforms — native iOS, native Android, Flutter, React Native, and **Cordova** — are now on the SDK v6 line at GA, with aligned migration, integration, review, and debug guidance.

### Added

- `references/concepts/dynamic-offerings.md` — covers `setDynamicOffering` across platforms, server-side application at fetch time, one-plan-one-billing-type pitfall.
- `references/concepts/monthly-commitment.md` — covers Apple 12-month advance commitment (iOS 26.4+), `PLYBillingPlanType`, eligibility rules.
- `references/concepts/rendering-engine.md` — UIKit/Android Views rendering engines, image cache, Lottie bridge, known rendering bugs.
- `references/concepts/web-checkout.md` — Stripe payment links, `WEB_CHECKOUT_*` events.
- New debug known-issues: Lottie silent-nothing, stuck spinner after purchase cancel, Flutter `display()` hang, Indonesian locale pre-6.0.1, `PRESENTATION_VIEWED` eviction pre-rc.3, iPad campaign-close freeze, iOS 18.4/18.5 DEBUG image-cache bypass, video autoplay bug.
- New review checks: stale rc-era `interceptAction` import, Android `close()`-closes-all semantics, `oneSignalPlayerId` removal, `allowCampaigns` default flip.
- Android v6 additions documented: zero-code automatic deeplink handling, `themeMode()` at init, structured `PLYTransitionDimension`, bundled lint checks.
- Release process section in `CLAUDE.md`.

### Changed

- **SDK pins updated to GA** across all skills and references: native iOS **6.0.0** (SPM install now primary), Android **6.0.1**, Flutter **6.0.0** (stable on pub.dev), React Native **6.0.0** (GA, npm `latest`), Cordova **6.0.0** (GA, npm `latest`; pulls native iOS `6.0.0` / Android `6.0.1`).
- **Cordova finalized to the v6 builder API (GA).** Corrected the earlier pre-release framing that described Cordova as staying method-based: the `@purchasely/cordova-plugin-purchasely` `6.0.0` plugin exposes the same builder surface as React Native / Flutter — `Purchasely.builder(apiKey)…start()` (the options-object `start(...)` is also accepted), the `Purchasely.presentation.placement/screen/defaultSource().build()` request builder with `preload()` / `display(transition)` / `close()` / `back()` and `onLoaded`/`onPresented`/`onCloseRequested`/`onDismissed` callbacks, per-kind `interceptAction` with camelCase `PresentationAction` kinds + `InterceptResult`, and the 5-field presentation outcome (`purchaseResult` as a string). The v5 flat methods (`fetchPresentation*`, `presentPresentation*`, `presentSubscriptions`, `setPaywallActionInterceptor` + `onProcessAction`, `readyToOpenDeeplink` / `isDeeplinkHandled`) are **removed**. `references/cordova/migration-v6.md` and `references/cordova/integration.md` rewritten onto the builder API; `sdk-versions.md`, the five skills, and the shared concept references realigned; Android host requirements bumped to minSdk 23 / compileSdk 36 / targetSdk 35.
- Android toolchain updated (Kotlin 2.3.x).
- Action-interceptor guidance updated: returning success on purchase/restore in Observer mode auto-synchronizes — no manual `synchronize()` inside the interceptor.
- Expanded `references/concepts/monthly-commitment.md` — added Google Play native installment subscriptions, cross-platform scope (SDK 6.0+ on iOS/Flutter/RN/Cordova) for the Apple advance-commitment fields, `INSTALLMENT_PAID` / `INSTALLMENT_REFUNDED` webhooks, `commitment_*` attributes.
- React Native guidance realigned from `6.0.0-rc.3` to **6.0.0 GA**, pulling native iOS `6.0.0` / Android `6.0.1`; React Native's iOS deployment target raised to **15.1** (set by the `react-native-purchasely` podspec, aligned with RN 0.86 — was 13.4 during the pre-release).
- React Native `PurchaselyPlan` type renamed to `PLYPlan`; `setUserAttributeWithInt`/`WithDouble` documented as distinct native overloads, not aliases of the `Number` variants.
- React Native 6.0.0 GA new API surface documented: `PLYPlan` offer-phase fields (`hasOfferPrice`/`offerPrice`/`offerAmount`/`offerDuration`/`offerPeriod`/`basePlanId`), `PLYPromoOffer.publicId`, 8 new `PLYEventName` values, `userSubscriptionsHistory({ invalidateCache })`, `restoreAllProducts`/`silentRestoreAllProducts({ timeout })`, Android-only `automaticDeeplinkHandling(bool)`, and the embedded `PLYPresentationView` unmount-eviction behavior of a preloaded `request` prop.

### Fixed

- React Native `allowDeeplink` default corrected (native default `true`, no RN exception).
- Removed-API names corrected per platform: iOS `showController` / `PLYUIControllerType` (`presentSubscriptions()` never existed on iOS); Android `subscriptionsFragment()`; `displaySubscriptionCancellationInstruction()` is removed, not a no-op.
- Android default dismiss handler name corrected (`setDefaultPresentationDismissHandler`).
- Native iOS requirement corrected to 13.4+ (inherited from 5.x).
- Flutter concept pages updated to `PLY`-prefixed Dart types.
- Dead anchor in `debug-mode.md`.
- Migrate-skill platform coverage now lists all 5 platforms in README, AGENTS.md, GEMINI.md, and the hooks intro.
- `gemini-extension.json` version aligned with the other manifests.
- React Native `clientPresentationDisplayed` / `clientPresentationClosed` corrected — they are **kept, unchanged** in v6 (docs previously listed them as removed with no replacement).
- React Native embedded `PLYPresentationView.onPresentationClosed` corrected to emit the 5-field `PLYPresentationOutcome` (the 2-field `PLYPresentationViewResult` type was removed at GA).
- React Native `getConstants()` corrected — not exposed on the public API surface.
- Review-skill grep list corrected: `clientPresentation` is a kept/valid v6 API on all platforms and must not be flagged as removed or legacy; `showPresentation` remains genuinely removed.

## [2.0.0-rc.6] — 2026-07-07

Cordova joins the **v6 line**. The plugin now treats native iOS, native Android, Flutter, React Native, and Cordova as SDK v6 platforms. Cordova guidance targets **`@purchasely/cordova-plugin-purchasely` `6.0.0-rc.1`**, which pulls the **`6.0.0-rc.2`** native SDKs.

### Added

- **`references/cordova/migration-v6.md`** — Cordova v5 → v6 migration mapping: options-object `start()`, per-action `interceptAction` + `InterceptResult`, `isFullscreen` → display mode, running mode Observer default, `allowDeeplink` / `handleDeeplink` (+ `allowCampaigns`), `setDefaultPresentationDismissHandler`, `synchronize(success, error)`, `closePaywall()` → `closePresentation()`, and removed `presentSubscriptions` / `presentProductWithIdentifier` / `presentPlanWithIdentifier` / `showPresentation` / `hidePresentation`.
- **`references/cordova/v5-api-reference.md`** — legacy v5 Cordova tokens so `purchasely-migrate` can recognize and map them forward.

### Changed

- **`references/cordova/integration.md` rewritten as a v6 reference** — pins `6.0.0-rc.1` (iOS 13.4 / Android minSdk 23 / compileSdk 36; pulls the `6.0.0-rc.2` native SDKs), options-object `Purchasely.start(...)`, default running mode Observer, per-action `interceptAction` + `InterceptResult`, display-mode / `TransitionType` presentation, v6 deeplinks (`allowDeeplink` / `handleDeeplink` + `allowCampaigns`), `setDefaultPresentationDismissHandler`, `synchronize(success, error)`, removed `present*` / `show` / `hidePresentation` methods, and the new `PresentationAction` / `InterceptResult` / `TransitionType` / `DimensionType` / `Store` / `StorekitVersion` / `CloseReason` constants.
- **`references/sdk-versions.md`** — Cordova row, package pins, and the transitive-version table move to the v6 generation (`6.0.0-rc.1` plugin → `6.0.0-rc.2` native SDKs).
- **Shared references and skills updated for Cordova v6.** Cordova is now grouped with v6 platforms for options-object init, Observer default, per-action `interceptAction` + `InterceptResult`, display modes, `allowDeeplink` / `handleDeeplink` (+ `allowCampaigns`), and awaitable/callback `synchronize`.
- **`purchasely-migrate`** now migrates Cordova v5.x → `6.0.0-rc.1`, alongside native iOS, native Android, Flutter, and React Native.
- **`scripts/guard-known-bad-snippets.mjs`** — the Cordova `start` guard is inverted for v6: positional `Purchasely.start('APIKEY', …)` is flagged outside v5 migration examples, while the options-object form is allowed.
- Marketplace/plugin manifests and `package.json` bumped to `2.0.0-rc.6`.

### Fixed

- `.claude-plugin/plugin.json` no longer declares `hooks: "./hooks/hooks.json"`. Claude Code loads `hooks/hooks.json` automatically by convention, so the explicit reference caused a "duplicate hooks file" load error on install.
- Android references (`api-reference.md`, `migration-v6.md`, `concepts/paywall-actions.md`) no longer show a separate `import io.purchasely.ext.interceptAction` / `removeActionInterceptor`. As of SDK `6.0.0-rc.2`, both are inline member functions of `Purchasely` — importing `io.purchasely.ext.Purchasely` is enough.
- iOS references (`api-reference.md`, `migration-v6.md`) align with the SDK v6 API renames: the interceptor presentation identifier is `info.presentation?.screenId` (was `.id`), and `readyToOpenDeeplink(_:)` / `isDeeplinkHandled(deeplink:)` are documented as **removed** in v6 (→ `allowDeeplink(_:)` / `handleDeeplink(_:)`) rather than deprecated-until-v7.

## [2.0.0-rc.5] — 2026-07-03

React Native joins the **v6 line**. The plugin now treats native iOS, native Android, Flutter, and React Native as SDK v6 platforms, while **Cordova stays on v5 (`5.7.3`)**. React Native guidance targets the published **`react-native-purchasely` `6.0.0-rc.2`** packages and their native **`6.0.0-rc.2`** dependencies.

### Added

- `references/react-native/migration-v6.md` — dedicated React Native v5 → v6 migration guide covering the builder start API, presentation request/preload/display flow, action interceptors, deeplink changes, removed APIs, and verification commands.
- `references/react-native/v5-api-reference.md` — compact v5 API snapshot so migration/review guidance can identify legacy React Native symbols precisely.

### Changed

- React Native integration guidance now uses `Purchasely.builder('key')`, `Purchasely.presentation` / `PLYPresentationRequest`, per-action `Purchasely.interceptAction(...)` returning `'success' | 'failed' | 'notHandled'`, `request.close()`, `setDefaultPresentationDismissHandler`, awaitable `synchronize()`, and exact `6.0.0-rc.2` npm pins for all five RN packages.
- `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, `purchasely-migrate`, and `purchasely-sdk-expert` now classify React Native as v6 and reserve v5 bridge guidance for Cordova.
- Shared concept and troubleshooting references now use React Native v6 examples where applicable: running modes, observer-mode post-purchase dismissal, paywall actions, presentation cache/types, campaigns, promotional offers, subscription checks, architecture, common issues, and debug mode.
- Marketplace/plugin manifests and `package.json` bumped to `2.0.0-rc.5`.

### Fixed

- React Native is no longer guarded as a v5-only platform for `allowDeeplink`; Cordova remains guarded on the v5 `readyToOpenDeeplink` API.
- Removed stale Flutter/iOS symbols from the v6 references (`displaySubscriptionCancellationInstruction()` in Flutter v6, `PLYDisplayMode` in iOS v6 examples).

## [2.0.0-rc.4] — 2026-06-29

The Flutter SDK reaches a published release candidate and the skill's Flutter v6 guidance is fully `PLY`-aligned. The Flutter packages ship as **`purchasely_flutter` / `purchasely_google` / `purchasely_android_player` `6.0.0-rc.1`** on pub.dev (pulling the **`6.0.0-rc.2`** native SDKs), and every Flutter v6 reference now uses the `PLY`-prefixed Dart API (`Purchasely.apiKey(...)`, `PLYPresentationBuilder`, `PLYInterceptResult`, …). This release also folds in the iOS default-dismiss-handler rename, the iOS `*View` factory / `ply/products`–`ply/plans` deeplink removals, and the user-attribute → campaign targeting timing guidance. **React Native and Cordova stay on v5 (`5.7.3`).**

### Added

- Documented the Flutter v6 **cold-start deeplink** builder modifier in `references/flutter/integration.md`: `Purchasely.apiKey(...).handleDeeplink(launchDeeplink).start()` resolves a launch deeplink automatically (no separate `Purchasely.handleDeeplink(...)` call), mirroring native iOS/Android builders. Also documented the deeplink-open event sequence (`DEEPLINK_OPENED` → `PRESENTATION_LOADED` → `PRESENTATION_VIEWED`; `PRESENTATION_OPENED` is not emitted for deeplinks).
- `references/concepts/user-attributes-targeting.md` — new "When an attribute change takes effect (timing)" section: `setUserAttribute` saves the value (persisted across sessions) but does not re-evaluate placements/campaigns; the value is applied only on the next placement fetch or campaign trigger.
- `references/concepts/campaigns.md` — new "Custom-attribute audiences: set the attribute before campaigns are evaluated" section explaining why a custom-attribute campaign misses on first launch (matches from the next session once the value is persisted) and the `allowCampaigns(false)` → set attribute → `allowCampaigns(true)` recipe for reliable first-launch matching.

### Changed

- Flutter v6 references now use the **`PLY`-prefixed Dart types** (2026-06-24 rename): `PLYPresentationBuilder`, `PLYPresentationRequest`, `PLYPresentation`, `PLYPresentationOutcome`, `PLYTransition` / `PLYTransitionDimension`, `PLYRunningMode`, `PLYPresentationActionKind`, `PLYInterceptResult`, `PLYPurchaseResult`, typed `PLY*Payload`, etc. SDK init is still accessed via `Purchasely.apiKey(...)` (returns `PurchaselyBuilder`). `PLYRunningMode` has only `observer` / `full`; interceptor cleanup is `removeActionInterceptor` / `removeAllActionInterceptors`; the default dismiss handler is `Purchasely.setDefaultPresentationDismissHandler`.
- **Native SDK pin → `6.0.0-rc.2`.** `references/sdk-versions.md` and the Flutter references now reflect the published `6.0.0-rc.2` native SDKs (iOS `Purchasely`, Android `io.purchasely:core`); the Flutter Dart packages stay `6.0.0-rc.1` and pull rc.2 transitively.
- iOS & Android skill references and `purchasely-migrate` / `purchasely-review` / `purchasely-debug` checklists updated for the v6 rename of the global handler `Purchasely.setDefaultPresentationResultHandler` → `setDefaultPresentationDismissHandler` (delivers a `PLYPresentationOutcome`). The `display()` dismissal callback is referred to as the "dismiss callback". Flutter references unchanged.
- **iOS v6 references and skills track the latest `PLYPresentationBuilder` cleanup.** Documented two breaking removals that landed in the iOS SDK: the SwiftUI embedded-view factories (`Purchasely.productView(...)` / `planView(...)` / `presentationView(...)`, the SwiftUI counterpart to the removed UIKit `*Controller` factories) and the `ply/products/*` / `ply/plans/*` deeplink formats (→ `ply/presentations/<id>` or `ply/placements/<id>`). Updated `references/ios/migration-v6.md`, `references/ios/v5-api-reference.md`, and the `purchasely-migrate`, `purchasely-review`, and `purchasely-sdk-expert` skills (recognition tokens, removed-API checks, and replacement guidance).
- `purchasely-sdk-expert` and `purchasely-debug` now state the user-attribute → campaign timing rule: setting an attribute does not re-trigger targeting, and custom-attribute audiences are gated with `allowCampaigns` (ordering: start → set attributes → allow campaigns).
- `references/troubleshooting/common-issues.md` §7 now covers the "campaign on a custom-attribute audience is hit-or-miss on first launch" symptom and its fix.

### Fixed

- **Corrected the iOS default presentation handler across the v6 references and skills.** iOS v6 **renamed** `setDefaultPresentationResultHandler { result, plan in }` to `setDefaultPresentationDismissHandler { outcome in }` (now delivers `PLYPresentationOutcome`, mutually exclusive with per-presentation `onDismissed`). `references/ios/api-reference.md` documented the old name as a valid v6 API and `references/ios/v5-api-reference.md` listed it as "unchanged in v6"; fixed both, plus the `purchasely-migrate`, `purchasely-review`, and `purchasely-debug` skills. The fix is **platform-aware**: Android v6 keeps the `setDefaultPresentationResultHandler` name and only changes the callback to a single `outcome`, so the cross-platform skills no longer imply the iOS rename applies to Android.
- Corrected Flutter v6 snippets to use `PLYPresentationType`, pass `PLYTransition.fullScreen()` directly to `display(...)`, and avoid calling `presentation.close()` inside the purchase interceptor before returning `PLYInterceptResult.success`.

## [2.0.0-rc.3] — 2026-06-17

Flutter joins the **v6 line**, and skills-only installs gain first-class expert Q&A. Flutter guidance moves off v5 to match native iOS & Android — the published Flutter SDK now targets **Purchasely v6.0.0-rc.1** with the builder API. A new portable `purchasely-sdk-expert` skill brings free-form SDK Q&A to harnesses without the Claude Code subagent. **React Native and Cordova stay on v5 (`5.7.3`).**

### Added

- Added the portable `purchasely-sdk-expert` skill for free-form Purchasely SDK questions. Skills-only installs now get expert Q&A guidance without requiring the Claude Code subagent.

### Changed

- **All skills updated for Flutter v6.** `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, `purchasely-migrate`, and the `purchasely-sdk-expert` agent now document the **Flutter v6 builder API**: `PurchaselyBuilder` fluent init (default `RunningMode.observer`), `PresentationBuilder` / `PresentationRequest` (replacing `fetchPresentation` / `presentPresentation[ForPlacement]`), per-action `Purchasely.interceptAction` + `InterceptResult` (replacing `setPaywallActionInterceptorCallback` + `onProcessAction`), `presentation.close()` to dismiss (there is no `closePresentation()` / `closeAllScreens()` in Flutter v6), `allowDeeplink` / `handleDeeplink`, and awaitable `synchronize()`. Flutter is carved out of the former "v5 cross-platform" grouping; React Native and Cordova keep their v5 guidance.
- **`references/flutter/integration.md` and `references/flutter/migration-v6.md`** rewritten as shippable v6 docs (dropped the "preview / not published / use 5.7.3 today" framing); pin `purchasely_flutter` / `purchasely_google` / `purchasely_android_player` to `6.0.0-rc.1`.
- **`references/sdk-versions.md`** — the Flutter row, pubspec pins, and transitive-version notes move to the v6 generation (`6.0.0-rc.1`, which pulls the `6.0.0-rc.1` native SDKs). React Native / Cordova rows kept on `5.7.3`.
- **`purchasely-migrate`** now migrates Flutter v5.x → `6.0.0-rc.1` (alongside native iOS & Android), with a dedicated Flutter workflow and `flutter analyze` / `flutter test` / `flutter build` verification. React Native and Cordova remain out of scope.
- Concept references (running modes, observer-mode post-purchase, paywall actions, presentation types/cache, promotional offers, campaigns, architecture, troubleshooting) updated so Flutter examples use the v6 API.
- Renamed the Claude Code expert agent from `sdk-expert` to `purchasely-sdk-expert` and made it a wrapper around the portable skill to avoid duplicate guidance.
- README now presents Claude Code as the recommended full-plugin install path and documents `npx skills add` as a skills-only installation that installs five portable skills (`purchasely-sdk-expert`, `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, `purchasely-migrate`) but not the Claude Code subagent, hooks, or slash commands.
- `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, and `purchasely-migrate` now use `purchasely:purchasely-sdk-expert` when the Claude Code subagent is available and fall back to an inline expert checkpoint in skills-only environments.

### Fixed

- Corrected Flutter v6 snippets to use `PresentationType`, pass `Transition.fullScreen()` directly to `display(...)`, and avoid calling `presentation.close()` inside the purchase interceptor before returning `InterceptResult.success`.
- Corrected login action interceptor examples so successful app-owned login returns `.success` / `InterceptResult.success` (or `onProcessAction(false)` on v5 bridges), not `.notHandled`.
- Updated troubleshooting guidance for frozen paywalls to show v6 return-value interceptors alongside v5 bridge callbacks.
- Aligned marketplace and plugin manifest versions to `2.0.0-rc.3`.
- Made the Flutter promotional-offer Observer-mode snippet safe to copy by running app-side billing before `synchronize()` and returning `InterceptResult.failed` when no purchase occurred.

### Removed

- Flutter docs no longer present `Purchasely.presentSubscriptions()` or `displaySubscriptionCancellationInstruction()` — both are **removed** in Flutter v6 (the native subscriptions screen was dropped on both platforms; build your own from `userSubscriptions()` / `userSubscriptionsHistory()`).
- Removed the `/purchasely:question` slash command. Free-form Purchasely SDK questions should be asked naturally and routed to `purchasely-sdk-expert` guidance when available.

## [2.0.0-rc.2] — 2026-06-16

### Changed

- **`migrate` skill renamed to `purchasely-migrate`** — for consistency with `purchasely-integrate` / `purchasely-review` / `purchasely-debug` and to disambiguate the skill when installed alongside other repos via the [`skills` CLI](https://www.skills.sh/docs). The slash command keeps its name (`/purchasely:migrate`) since it is already namespaced by the Claude Code plugin prefix. Migration: re-run `npx skills update` (or `npx skills add Purchasely/Purchasely-AI-Plugin` again) to pick up the new name.

### Fixed

- Corrected the native SDK version string to **`6.0.0-rc.1`** (was `6.0.0-rc1`) across every reference, skill, and pinning snippet — the published tag uses the SemVer dot separator, and **iOS and Android are both on `6.0.0-rc.1`**.

## [2.0.0-rc1] — 2026-06-15

First release candidate of the **v6 line**. The plugin now targets the **Purchasely SDK v6.0.0-rc.1** on **native iOS (Swift / Objective-C)** and **native Android (Kotlin / Java)**. Flutter, React Native and Cordova guidance stays on v5 in this RC and will move to v6 for the final `2.0.0`.

### Added

- **`migrate` skill — native v5.x → v6.0.0-rc.1 migration.** A dedicated skill that upgrades an existing Purchasely integration in a single prompt: it leads with the silent default-running-mode change (Observer in v6 — set Full explicitly for purchase handling & validation), covers **Kotlin, Java, Swift and Objective-C**, detects legacy code via the new v5 API snapshots, applies every v5→v6 breaking change (init builder, per-action interceptor, presentation builder/preload/display, deeplink renames, removed APIs), and verifies with the platform build/test commands. **iOS and Android only for now**; Flutter, React Native and Cordova will be added for the final `2.0.0`. Fact-checks uncertain details against the official v6 docs (`docs.purchasely.com` / the `v6.0` branch of `Purchasely/Documentation`).
- `references/ios/v5-api-reference.md` and `references/android/v5-api-reference.md` — compact snapshots of the v5 public API (legacy symbols, signatures, and a `→ v6` pointer for each) so the `migrate` skill can recognize the code it is replacing.
- `references/concepts/lottie-animations.md` — covers Purchasely Screen Lottie setup with the iOS `PLYLottieBridge`, Android `PLYLottieInterface` / `Purchasely.lottieView`, cross-platform host-project notes, and troubleshooting for missing bridges, file size, and Console template availability.

### Changed

- **All skills updated for SDK v6.** `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, the new `migrate` skill, and the `sdk-expert` agent now document the **v6 native API** for iOS & Android. Cross-platform (Flutter / React Native / Cordova) guidance is intentionally kept on v5 until their v6 migrations ship in the final `2.0.0`.
- **Native iOS and Android references fully aligned with the published SDK v6.0.0-rc.1 API.** Reworked `references/ios/*` and `references/android/*` (`api-reference`, `initialization`, `common-patterns`, `migration-v6`) around the fluent init builder, per-action `interceptAction` + `PLYInterceptResult`, the `PLYPresentationBuilder` / `PLYPresentation { }` builder→preload→display model, `PLYPresentationOutcome` (with `closeReason`), `screenId`, SwiftUI `swiftUIView`, `StateFlow<PLYPresentationState>`, Android deeplink auto-interception, `synchronize(onSuccess, onError)`, and the v6 removals — covering Swift, Objective-C, Kotlin and Java.
- `references/concepts/running-modes.md` — documents the v6 default-mode change (Observer) with v6 initialization for iOS (Swift/Obj-C) and Android (Kotlin/Java); cross-platform examples kept on v5.
- `references/concepts/*` — concept references updated to the v6 native API (paywall-actions, observer-mode-post-purchase, presentation-types/-cache, promotional-offers, campaigns, byos, user identity/attributes, subscription-checks); cross-platform sections kept on v5.
- `references/sdk-versions.md` — native iOS bumped to `6.0.0-rc.1`; iOS pinning snippets updated.
- `purchasely-integrate`, `purchasely-review`, and `purchasely-debug` now require a final app build; build failures must be fixed and rechecked before reporting success.

### Fixed

- Removed the non-existent `io.purchasely:presentation-compose` artifact and `PLYPresentationView` composable from the Android docs — `buildView(...)` returns an Android `View`; for Jetpack Compose, wrap it in an `AndroidView`.
- Removed `flowId(...)` / `productId(...)` / `planId(...)` from the Android `PLYPresentation { }` builder examples — they are not exposed in v6; display a Flow via its `app_scheme://ply/flows/FLOW_ID` deeplink.
- Corrected the Observer-mode post-purchase dismissal guidance (`concepts/observer-mode-post-purchase.md`, `android/common-patterns.md`, `architecture-patterns.md`, and the integrate/review/debug skills): in **Observer** mode the SDK does **not** auto-close after a purchase/restore — the implicit `close_all` is appended only in **Full** mode (verified in the iOS/Android SDK source: Android `runningMode == PLYRunningMode.Full`, iOS `appendCloseIfNeeded` `validatesTransactions` guard). Apps must call `Purchasely.closeAllScreens()` after resolving the interceptor (from the async billing-result handler, not inside the interceptor closure), unless a `close` action is configured on the button in the Console. Also hardened the Observer-mode bridge with an orphan-guard + `invokeOnCancellation`.
- `references/concepts/campaigns.md` iOS Swift snippet: corrected `allowCampaigns` from property-assignment syntax (`= false/true`) to the documented method-call form (`allowCampaigns(false/true)`), consistent with the iOS v6 API reference.
- `skills/migrate/SKILL.md` Android step 3: removed `screenId` from the v5-symbol detection list — `screenId` is the v6 target name (step 9 renames `PLYPresentation.id` → `screenId`), not a v5 symbol to replace.

## [1.1.0] — 2026-05-25

### Changed

- **Skills renamed to `purchasely-integrate` / `purchasely-review` / `purchasely-debug`** (was `integrate` / `review` / `debug`) — disambiguates the skills when installed alongside other repos via the [`skills` CLI](https://www.skills.sh/docs) (`npx skills add Purchasely/Purchasely-AI-Plugin`). The matching slash commands keep their existing names (`/purchasely:integrate`, `/purchasely:review`, `/purchasely:debug`) since they're already namespaced by the Claude Code plugin prefix. Migration: re-run `npx skills update` (or `npx skills add Purchasely/Purchasely-AI-Plugin` again) to pick up the new names.

### Added

- **skills.sh distribution** — the three renamed skills can now be installed in any AGENTS.md-compatible harness via `npx skills add Purchasely/Purchasely-AI-Plugin`. README gains a top-level Skills CLI section, a [skills.sh](https://skills.sh/Purchasely/Purchasely-AI-Plugin) install-count badge, and a Discoverability entry. The `skills` CLI picks up the existing `skills/` symlink and `.claude-plugin/` manifests automatically — no on-disk layout change beyond the directory rename.
- `references/concepts/byos.md` — Bring Your Own Screen reference: when to use it (native login step in a Flow, A/B against an existing paywall, reordering onboarding), Console configuration (Screen ID + connections), iOS implementation (`PLYCustomScreenViewControllerDelegate` / SwiftUI `PLYCustomScreenViewDelegate`), Android implementation (`PLYCustomScreenProvider` + `PLYCustomScreen.View` / `.Fragment`), `executeConnection(...)` / `execute(connection)` contract for resuming a Flow or running a standalone action, `Purchasely.synchronize()` requirement for in-screen purchases, analytics behaviour, and a list of anti-patterns BYOS replaces (custom VC over Purchasely, manual close-then-push, skipping `display()`). iOS + Android only, SDK ≥ 5.6.0.
- `references/concepts/paywall-actions.md` § **Chaining multiple actions on a single button** — documents how a Composer button can carry several actions (purchase + open_screen / open_placement / deeplink / close, login + purchase, etc.) executed sequentially, the default behaviour when no second action is configured (close in Full mode, stay open in Observer mode), how the interceptor sees each action separately, and the fact that `proceed(false)` short-circuits the chain.
- `sdk-expert` agent: new response rule for BYOS / "show my own screen inside a paywall or Flow" / "native login step inside a Flow" — forces loading `references/concepts/byos.md`, gates the answer on SDK ≥ 5.6.0 + iOS/Android platform, and steers users away from anti-patterns (presenting a custom VC over the Purchasely controller, `Purchasely.close()` then push, skipping `display()`).
- `purchasely-review` skill: new section **3.12 BYOS** — conditional checklist (platform support, SDK version, `display()` usage, delegate/provider completeness, `executeConnection` on every exit, connection ID consistency, `synchronize()` after in-screen purchases, no manual navigation around the SDK controller, in-screen analytics instrumentation).
- `purchasely-review` skill § 3.3: new checkpoint flagging interceptors that try to override the post-purchase flow (holding the interceptor open, skipping `proceed`, manual `Purchasely.close()`) — recommends configuring a second Composer action instead, or BYOS for a custom next step.
- `purchasely-integrate` skill § Step 9 (Beyond the Basics): two new entries — BYOS and chained Composer actions — so they surface during onboarding when the user's roadmap matches.

## [1.0.1] — 2026-05-20

### Changed

- `sdk-expert` agent: forces loading `references/concepts/campaigns.md` whenever a question mentions *campaign / campagne / trigger / `APP_STARTED` / `readyToOpenDeeplink` / "afficher au lancement"*, and explicitly distinguishes trigger-based (SDK-managed, only `readyToOpenDeeplink(true)` required) from placement-based delivery.
- `sdk-expert` agent: for any Console-driven topic (campaigns, audiences, A/B tests, placement configuration, Screens, Flows, surveys), the agent now fetches the current official documentation via `ctx_fetch_and_index(https://docs.purchasely.com/docs/<topic>)` before answering, and reconciles with the bundled references.

### Fixed

- `sdk-expert` agent no longer conflates Campaigns with the manual `fetchPresentation` / `presentPresentation` flow when the user asks about displaying a campaign at app launch.

## [1.0.0] — 2026-05-20

Initial release of the Purchasely AI Plugin for Claude Code, GitHub Copilot CLI, and Codex.

### Added

- Cross-harness plugin support for Claude Code, GitHub Copilot CLI, Codex, and compatible AI coding agents.
- Purchasely SDK skills for integration, code review, debugging, and SDK Q&A.
- Purchasely SDK expert agent and slash-command entry points for guided assistance.
- Reference documentation for Purchasely SDK setup, paywall display, purchases, subscriptions, privacy/GDPR, promotional offers, campaigns, and troubleshooting across iOS, Android, React Native, Flutter, and Cordova.
- Installation and marketplace metadata for supported agent environments.

[2.0.0]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0
[2.0.0-rc.6]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0-rc.6
[2.0.0-rc.5]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0-rc.5
[2.0.0-rc.4]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0-rc.4
[2.0.0-rc.3]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0-rc.3
[2.0.0-rc.2]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0-rc.2
[2.0.0-rc1]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/2.0.0-rc1
[1.1.0]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/1.1.0
[1.0.1]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/1.0.1
[1.0.0]: https://github.com/Purchasely/Purchasely-AI-Plugin/releases/tag/1.0.0
