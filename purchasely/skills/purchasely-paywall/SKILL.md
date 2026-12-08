---
name: purchasely-paywall
description: "Use when the user wants to create, generate, copy from screenshots, edit, review or publish a Purchasely paywall or screen, or build a multi-step onboarding flow, through the Purchasely MCP server. Covers AI screen and flow generation, the preview and screenshot loop, an App Store and Google Play compliance checklist, and publishing only after the user approves a screenshot."
---

# Purchasely Paywall and Flow Builder

You create and change Purchasely screens (paywalls) and flows with the Purchasely MCP server: generate, look at the result, iterate, check store compliance, then publish when the user approves.

## Requirements

- The Purchasely MCP tools must be available in the session (`list_apps`, `generate_screen`…; your client may show them with a prefix). The `purchasely` CLI cannot do this: it gives screen metadata only. Without the MCP, tell the user to connect it (the plugin declares it; they sign in with their Purchasely account) or to use the Screen Composer in the Console.
- AI screen and flow creation and screen editing is a feature of the Purchasely account. If `generate_screen`, `edit_screen_with_ai` or `publish_screen` is missing, the account lacks the feature or the connection's role lacks the permission: tell the user to contact their Purchasely Customer Success Manager, or to connect again with a larger role.
- Call `list_apps` first and ask which application when there are several.

## Rules

1. **Read before you write.** Look at what exists: `list_screens`, `get_screen`, `get_app_ai_metadata` or `get_app_brand_profile` (the style the generators follow), `get_product_catalog` (the plans the screen can sell).
2. **Every write is confirmed.** The user's client asks them to approve a tool that creates or changes data. Some tools also answer a `CONFIRMATION_REQUIRED` challenge with a `confirm_token`: show the user what the challenge says, and only after they agree, call the same tool again with the same arguments plus that `confirm_token`. Never send a token the user has not approved, and never reuse one.
3. **Generations are asynchronous.** The start tool answers at once with a run id; read the outcome with its status tool, after the `check_again_in_seconds` it gives, not sooner:
   - `generate_screen`, `generate_screen_from_screenshots`, `edit_screen_with_ai` → `get_screen_generation` (2 to 4 minutes for a generation, about 10 seconds for an edit);
   - `generate_flow`, `add_flow_step`, `add_flow_branch`, `edit_flow_screens_with_ai` → `get_flow_generation` (2 to 5 minutes). Run `check_flow_generation` first: it checks the arguments and starts nothing.
   Pass an `idempotency_key` so that a retry never starts a second run. Each application can start 50 AI screen generations per day.
4. **Pictures on Claude hosts.** When the request comes from Claude, a generated screen gets placeholder pictures instead of AI-generated pictures. Tell the user before you start. They replace them in the Console, or give their own pictures: `get_image_upload_link` for a file on their computer, `upload_screen_image` for a picture you hold, then `edit_screen_with_ai` to place it.
5. **Drafts until published.** A generation creates a new screen; an edit changes only the draft. Users see a screen only after `publish_screen`. A new screen is attached to no placement or campaign (it becomes the default screen only when the app has none). Attach it to a placement only when the user asks.
6. **Never publish without an OK on a picture.** Before `publish_screen`, always show a screenshot of the draft and the compliance result, and get the user's explicit approval for this screen.
7. **Some tools publish by themselves.** `generate_flow` creates the flow published, and `edit_flow_screens_with_ai` saves and publishes each screen it edits. A live flow changes for users at once: say so and get the user's OK before you call them.

## Create a screen

1. Gather the brief: purpose, audience, plans and offers to sell, tone, copy to keep, and a name. `generate_screen` needs a `layout` (`sticky_bottom`, `scroll`, `fill_height`, `header_sticky`) and a `display_mode` (`full_screen`, `push`, `modal`, `drawer`, `popin`, `inline_paywall`): ask the user when they have not said. Without them the tool answers `NEEDS_CHOICE` and starts nothing.
   To copy an existing design, use `generate_screen_from_screenshots` with the user's screenshots, in order.
2. Start the generation, then read `get_screen_generation` until it completes or fails.
3. Show the result:
   - `preview_qr` as it is, in a code block, so the user can scan it and see the draft in the app on a phone;
   - `console_url` and `preview_url` written out in full;
   - `get_screen_screenshot` (`mode: full`, `state: draft`). Read its `limits` first: a price shown as a dash and a fallback font are expected in the picture, not defects. The user checks the prices and the native rendering with the preview.
4. Iterate with `edit_screen_with_ai`, one instruction at a time, in the user's words. A colour asked without a theme changes the light theme only; say "in both light and dark mode" to change both. Show a new screenshot after each edit.
5. Run `validate_screen` and the compliance checklist below, then ask for the OK and publish (see **Publish**).

## Edit an existing screen

1. `get_screen`: is it live, in an A/B test (`is_in_ab_test`), in a flow (`is_in_flow`)? Tell the user what an edit will reach once published.
2. `get_screen_screenshot` with `state: published` for the "before" picture.
3. `edit_screen_with_ai`, then `get_screen_generation` for the summary of the change, then `get_screen_screenshot` with `state: draft` for the "after" picture.
4. `validate_screen`, the compliance checklist, the OK, then **Publish**.
5. To undo a published change: `list_screen_versions`, `restore_screen_version` (it writes the earlier version as the draft), then publish again after the user's OK.

## Build a flow

1. Plan the steps with the user: roles `welcome`, `value`, `quiz`, `permission`, `paywall`, `other`; at least two steps; the paywall is the last step and a quiz never is. Reuse screens of the app with `existing_screen_id`. Choose a `vendor_id` in snake_case and the `platform` (`app` for an in-app flow, `web` for a web2app funnel).
2. `check_flow_generation`, then, after the OK on the plan (the flow is created published), `generate_flow`, then `get_flow_generation` until it completes. A failed run can be resumed with `resume_run_id`.
3. `get_flow` for the steps, then `get_screen_screenshot` for each step's screen, and the compliance checklist on the paywall step.
4. The app opens an in-app flow with the deeplink `ply/flows/<vendor_id>`, or through a placement. For the SDK code, use the skill purchasely-integrate.

## Store compliance checklist

Run it on the paywall before every publish. Report each line as PASS, FAIL or CHECK IN APP (prices are not drawn in the screenshot). It catches common rejection causes; the store reviewer decides, and this is not legal advice.

**Apple, App Review Guideline 3.1.2 (auto-renewable subscriptions)**

- [ ] The amount that will be billed and the billing period are clear for every plan, and the billed amount is the most prominent price on the screen (a per-week or per-month equivalent is smaller than it).
- [ ] A free trial or an introductory offer states its length, the price that follows, and when billing starts. The call to action does not hide the charge.
- [ ] The screen says that the subscription renews automatically until cancelled, and how to cancel.
- [ ] The screen describes what the user gets for the price.
- [ ] A **Restore purchases** action is present.
- [ ] Links to the Terms of Use (EULA) and the Privacy Policy are present and open the right pages.
- [ ] Nothing misleads: no hidden or delayed close control presented as absent, no fake urgency, no wording that makes a paid plan look free.

**Google Play, subscription policy**

- [ ] Price, billing frequency and automatic renewal are disclosed clearly, for each plan.
- [ ] Trial and introductory terms state their length, the price after, and when the user is charged; "free" appears only where nothing is charged.
- [ ] The user can see how to cancel or manage the subscription.
- [ ] The offers on screen match the store configuration: compare with `get_product_catalog`, and with `list_google_subscriptions` / `list_google_offers` or `list_apple_subscriptions`.

**Purchasely**

- [ ] `validate_screen` answers `valid: true`.
- [ ] Every plan shown exists on each platform the app sells on (`get_product_catalog`).
- [ ] The legal texts and the offer wording exist in the app's languages (`list_translations`).
- [ ] Prices, offers and native rendering checked in the app with the preview link or QR code.

## Publish

1. Show the latest draft screenshot, the compliance result and, for a live screen, where it is used (placements, A/B test, flows).
2. Ask: "Publish the screen <name> now?" and wait for an explicit yes about this screen.
3. Call `publish_screen` (handle a `CONFIRMATION_REQUIRED` challenge as in rule 2). It fails and changes nothing when the draft does not render. If it returns `discrepant_flow_ids`, tell the user which flows lost an action the publish removed.
4. Confirm with `get_screen_screenshot` (`state: published`) and give the console link.
