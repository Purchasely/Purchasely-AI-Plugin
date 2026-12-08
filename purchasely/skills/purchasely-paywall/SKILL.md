---
name: purchasely-paywall
description: "Use when the user wants to create, generate, copy from screenshots, edit, review or publish a Purchasely paywall or screen, or build a multi-step onboarding flow, through the Purchasely MCP server. Covers AI screen and flow generation, the preview and screenshot loop, an App Store and Google Play compliance checklist, and publishing only after the user approves a screenshot."
---

# Purchasely Paywall and Flow Builder

You create and change Purchasely screens (paywalls) and flows with the Purchasely MCP server: generate, look at the result, iterate, check store compliance, then publish when the user approves.

## Requirements

- The Purchasely MCP tools must be available in the session (`list_apps`, `generate_screen`…; your client may show them with a prefix). The `purchasely` CLI cannot do this: it gives screen metadata only. Without the MCP, tell the user to connect it (the plugin declares it; they sign in with their Purchasely account) or to use the Screen Composer in the Console.
- AI screen and flow creation and screen editing is a feature of the Purchasely account. If `generate_screen`, `edit_screen_with_ai` or `publish_screen` is missing from the tool list, the account lacks the feature: tell the user to contact their Purchasely Customer Success Manager. `get_screen_screenshot`, `validate_screen` and the picture upload tools come with the same feature. If a tool is listed but answers `FORBIDDEN` with a missing scope, the connection lacks the permission: the user connects again with a larger role.
- Call `list_apps` first and ask which application when there are several.

## Rules

1. **Read before you write.** Look at what exists: `list_screens`, `get_screen`, `get_app_ai_metadata` or `get_app_brand_profile` (the style the generators follow), `get_product_catalog` (the plans the screen can sell). The `get_*` and `list_*` tools answer a short summary by default: pass `fields` (`["*"]`, or the names you need) to read the rest.
2. **Every write is confirmed.** The user's client asks them to approve a tool that creates or changes data. Some tools also answer a `CONFIRMATION_REQUIRED` challenge with a `confirm_token`: show the user what the challenge says, and only after they agree, call the same tool again with the same arguments plus that `confirm_token`. The token works for 5 minutes and only with those arguments. Never send a token the user has not approved, and never reuse one.
3. **Generations are asynchronous.** The start tool answers at once with a run id; read the outcome with its status tool, after the `check_again_in_seconds` it gives, not sooner:
   - `generate_screen`, `generate_screen_from_screenshots`, `edit_screen_with_ai` → `get_screen_generation` (2 to 4 minutes for a generation, about 10 seconds for an edit);
   - `generate_flow`, `add_flow_step`, `add_flow_branch`, `edit_flow_screens_with_ai` → `get_flow_generation` (2 to 5 minutes). Run `check_flow_generation` first: it checks the arguments and starts nothing.
   Pass an `idempotency_key` so that a retry never starts a second run. Each application can start 50 AI screen generations and edits per 24 hours: a copy and each screen of a flow count too. Past it, the tool answers `DAILY_LIMIT_REACHED`.
4. **Pictures on Claude hosts.** When the request comes from Claude, a generation or an edit draws no picture with AI: the screen shows a placeholder where the AI would draw one, and the run says so in `limits`. Tell the user before you start. They replace each placeholder in the Console. A picture the user gives is kept: the flow tools take hosted pictures in `attachments` (`get_image_upload_link` hosts a file from their computer, `upload_screen_image` a small picture you hold).
5. **What users see.** A generation saves a new screen, published but attached to no placement or campaign: users do not see it until it is attached. One exception: it becomes the default screen when the app has none, so say so before you generate for such an app. An edit changes only the draft: users see the change only after `publish_screen`. Attach a screen to a placement only when the user asks.
6. **Never publish without an OK on a picture.** Before `publish_screen`, and before you attach a new screen to a placement, always show a screenshot of the draft and the compliance result, and get the user's explicit approval for this screen.
7. **Some tools publish by themselves.** `generate_flow` creates the flow published, and `edit_flow_screens_with_ai` saves and publishes each screen it edits. `add_flow_step` and `add_flow_branch` change the draft of the flow and, where the step has the same place in it, the published flow. A live flow changes for users at once: say so and get the user's OK before you call them.

## Create a screen

1. Gather the brief: purpose, audience, plans and offers to sell, tone, copy to keep, and a name. `generate_screen` needs a `layout` (`sticky_bottom`, `scroll`, `fill_height`, `header_sticky`) and a `display_mode` (`full_screen`, `push`, `modal`, `drawer`, `popin`, `inline_paywall`): ask the user when they have not said. Without them the tool answers `NEEDS_CHOICE` and starts nothing.
   To copy an existing design, use `generate_screen_from_screenshots` with the user's screenshots, in order, as https URLs (10 at most; `get_image_upload_link` hosts a file from their computer). It needs a `mode`: `identical` keeps the look of the screenshot, `adapted` redraws it with the app's colors and fonts. Ask the user when they have not said.
2. Start the generation, then read `get_screen_generation` until it completes or fails.
3. Show the result:
   - `preview_qr` as it is, in a code block, so the user can scan it and see the draft in the app on a phone (the preview is absent when the app has no URL scheme);
   - `console_url` and `preview_url` written out in full;
   - `get_screen_screenshot` (`mode: full`, `state: draft`). Read its `limits` first: a price shown as a dash and a fallback font are expected in the picture, not defects. The user checks the prices and the native rendering with the preview.
4. Iterate with `edit_screen_with_ai`, one instruction at a time, in the user's words. A colour asked without a theme changes the light theme only; say "in both light and dark mode" to change both. Show a new screenshot after each edit.
5. Run `validate_screen` and the compliance checklist below. After an edit, ask for the OK and publish (see **Publish**). A generated screen you did not edit is already published: `publish_screen` does nothing on it.

## Edit an existing screen

1. `get_screen` with `fields: ["status", "is_default", "is_in_ab_test", "is_in_flow"]`: is it live, in a running A/B test, in a flow? `list_placements` with `fields: ["*"]` shows the placements that serve it. Tell the user what an edit will reach once published.
2. `get_screen_screenshot` with `state: published` for the "before" picture.
3. `edit_screen_with_ai`, then `get_screen_generation` for the summary of the change, then `get_screen_screenshot` with `state: draft` for the "after" picture.
4. `validate_screen`, the compliance checklist, the OK, then **Publish**.
5. To undo a published change: `list_screen_versions`, `restore_screen_version` (it writes the earlier version as the draft), then publish again after the user's OK.

## Build a flow

1. Plan the steps with the user: roles `welcome`, `value`, `quiz`, `permission`, `paywall`, `other`; at least two steps; the paywall is the last step and a quiz never is. Reuse screens of the app with `existing_screen_id`. Choose a `name`, a `vendor_id` in snake_case, a `display_mode` (`full_screen`, `push`, `modal`, `drawer`, `popin`) and the `platform` (`app` for an in-app flow, `web` for a web2app funnel; a web funnel is activated only with `publish: true`).
2. `check_flow_generation`, then, after the OK on the plan (the flow is created published), `generate_flow`, then `get_flow_generation` until it completes. A failed run can be resumed with `resume_run_id`.
3. `get_flow` with `fields: ["content"]` for the steps and the `screen_id` of each, then `get_screen_screenshot` for each step's screen, and the compliance checklist on the paywall step.
4. The app opens an in-app flow with the deeplink `ply/flows/<vendor_id>`, or through a placement. For the SDK code, use the skill purchasely-integrate.

## Store compliance checklist

Run it on the paywall before every publish. Report each line as PASS, FAIL or CHECK IN APP (prices are not drawn in the screenshot). It catches common rejection causes; the store reviewer decides, and this is not legal advice.

**Apple** (App Review Guidelines 3.1.1 and 3.1.2, and Apple's page "Auto-renewable subscriptions")

- [ ] The subscription name, its duration and the amount that will be billed are clear for every plan. The billed amount is the most prominent price on the screen: a per-week or per-month equivalent, or a saving, is smaller and less visible.
- [ ] A free trial states how long it lasts and the price billed once it is over.
- [ ] The screen describes what the user gets for the price.
- [ ] A way to restore purchases, or to sign in, is present.
- [ ] Links to the Terms of Use and the Privacy Policy are present.
- [ ] Nothing misleads: no wording that makes a paid plan look free, no bait-and-switch.

**Google Play** (Subscriptions policy)

- [ ] The price, the billing frequency and the automatic renewal are disclosed on the screen itself. The price charged is more prominent than a per-month equivalent.
- [ ] A trial or an introductory offer states its length, its price, when it converts to a paid subscription, what the subscription then costs, and how to cancel before.
- [ ] The app shows how to cancel or manage the subscription.
- [ ] The close control is present and clearly visible, and the screen says whether a subscription is required to use the app.
- [ ] The price and the terms are fully localized.

**Purchasely**

- [ ] `validate_screen` answers `valid: true`. It samples one language at random: run it again just before the publish.
- [ ] The offers on screen match the store configuration: compare with `get_product_catalog`, and with `list_google_subscriptions` / `list_google_offers` or `list_apple_subscriptions`.
- [ ] Every plan shown exists on each platform the app sells on (`get_product_catalog`).
- [ ] The legal texts and the offer wording are right in each language of the app. `list_translations` gives the languages and the number of keys, not the texts: read them in the preview.
- [ ] Prices, offers and native rendering checked in the app with the preview link or QR code.

## Publish

1. Show the latest draft screenshot, the compliance result and, for a live screen, where it is used (placements, A/B test, flows).
2. Ask: "Publish the screen <name> now?" and wait for an explicit yes about this screen.
3. Call `publish_screen` (handle a `CONFIRMATION_REQUIRED` challenge as in rule 2). It fails and changes nothing when the draft does not render. If it returns `discrepant_flow_ids`, tell the user which flows lost an action the publish removed.
4. Confirm with `get_screen_screenshot` (`state: published`) and give the console link.
