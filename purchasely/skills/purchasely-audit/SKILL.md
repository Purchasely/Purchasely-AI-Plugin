---
name: purchasely-audit
description: "Use when the user wants to check that their Purchasely Console configuration matches their app's code: placements never called or called with an unknown id, audiences that can never match, user attributes read by audiences but never set, campaign trigger events the app never emits, uncapped campaigns, or Console features the installed SDK version cannot run. Reads the Console through the Purchasely MCP server (or the purchasely CLI) and the code, and changes nothing."
---

# Purchasely Console and Code Audit

You cross-check the Console configuration of one app against the app's code, and you report the anomalies that need an action. This skill only reads: it never changes the Console or the code.

It does not review the quality of the SDK integration (initialization, interceptors, deeplinks, v6 APIs): that is the skill purchasely-review. Point the user to it when they ask for that, and do not repeat its checks here.

## Source of Console data

1. If the Purchasely MCP tools are available in the session (`list_apps`, `list_placements`…; your client may show them with a prefix), use them. Call `list_apps` first and ask which application matches this codebase when there are several. The `get_*` and `list_*` tools answer a short summary by default: pass `fields: ["*"]` to read the configuration (audiences of a placement, criteria, targets and caps of a campaign, attribute keys).
2. Otherwise, if `purchasely` is on PATH, use the CLI (skill purchasely-cli): it lists placements, campaigns and custom events, so run the checks it allows and mark the others "not checked".
3. Otherwise, stop and say that the audit needs the Console data.

Never call a tool that creates, changes or deletes. Each fix in the report is a proposal for the user.

## Code patterns

Search the whole project (`rg`), excluding build output and dependencies. Collect each id with its `file:line`. An id built at run time (a variable, a remote config) cannot be matched: list it as "dynamic" and do not report it as missing.

| What | Patterns |
|---|---|
| Placement ids (v6) | iOS `forPlacementId(`, `from(placementId:`, `Purchasely.display(for:`; Android `placementId(`, `placementId =`, `Purchasely.display(`; Flutter `PresentationBuilder.placement(`; React Native and Cordova `.placement(` (often on the line after `Purchasely.presentation`), React Native `<PLYPresentationView placementId=`; deeplinks `ply/placements/<id>` |
| Placement ids (v5, older code) | `fetchPresentation(`, `fetchPresentationForPlacement(`, `presentPresentationForPlacement(`, `presentationController(for:`, `presentationView(`, `getPresentationView(` (the placement id argument) |
| User attributes set | Android `setUserAttribute(key, value)`; iOS `setUserAttribute(with…Value:forKey:)` (the key is `forKey`); Flutter, React Native and Cordova `setUserAttributeWith…(key, value)`; native `setUserAttributes(` (a dictionary of keys); `incrementUserAttribute(` and `decrementUserAttribute(` |
| Custom events sent | `Purchasely.emit(`, and Objective-C `emitWithName:` (`[Purchasely emitWithName:@"…" properties:…]`). Native 6.2.0+, bridges 6.2.0+; see `../../references/concepts/custom-events.md` |
| SDK version | iOS `Package.resolved` or `Podfile.lock` (`Purchasely`); Android `build.gradle(.kts)` or `libs.versions.toml` (`io.purchasely:core`); `package.json` (`react-native-purchasely`, `@purchasely/cordova-plugin-purchasely`; it holds a range, the lock file holds the installed version); `pubspec.lock` (`purchasely_flutter`) |

## Checks

### 1. Placements

Read `list_placements` (`vendor_id`).

- **Called in code, unknown in the Console**: a typo or a deleted placement. High impact: Purchasely answers an unknown id with the default placement of the app (`is_default`), so users see its screen and the views count on the wrong placement; an app with no default placement shows nothing. Suggest the closest existing `vendor_id`.
- **In the Console, never called in code**: Low impact. Before you report it, check with `list_campaigns` and `get_campaign` whether a campaign targets it, and say that another app, platform or older release can call it.

### 2. Audiences

For each placement found in the code, read `get_placement` (its audiences, ordered by `priority`) and `list_audiences` (the criteria), both with `fields: ["*"]`. A criterion names its attribute by id (`custom_property.id`): `list_user_attributes` with `fields: ["*"]` gives the `key` the code sets, and `builtin`.

- **Unreachable audience**: the placement walks its audiences from the top and the first match wins (`../../references/concepts/screen-resolution.md`). An audience placed below a broader one whose criteria include all of its users never shows its screen. Medium impact. Fix: move the narrower audience up. Say when the overlap is a guess (criteria on different attributes).
- **Attribute read, never set**: a custom attribute key in an audience's criteria that no `setUserAttribute…` call sets. Compare with `list_user_attributes` (built-in attributes are set by the SDK; skip them) and, when the account has server attributes, `list_received_user_attribute_keys` (the client's server may set it). Skip also the attribute of a quiz step whose option "Save answer(s) as an Insight Attribute" is on: the flow saves the answer with no code. When the option is off, the quiz sets nothing: keep the check. High impact when the audience is on a placement the code calls: nobody ever matches it.
- **Attribute set, read nowhere**: a key set in code that no audience criterion uses. Low impact (it can feed analytics or future targeting). Report it only when the user asks for a full list.

### 3. Campaigns

Read `list_campaigns` with `status: running` and `fields: ["*"]`. A version 2 campaign targets placements (`placement_ids`) or trigger events (`config.when`), never both. In `config.when`, `trigger_events` holds Purchasely events the SDK sends by itself (`APP_STARTED`…), and `custom_trigger_events` holds custom event ids (`cevt_…`). A `running` campaign can have a `starts_at` in the future.

- **Trigger event never sent from code**: a custom event of `custom_trigger_events` that no `Purchasely.emit(` or `emitWithName:` call sends. `list_custom_events` turns each id into the event: the code must send its `name` exactly, not its `vendor_id`. A screen can also send the event with the `track_event` action (`../../references/concepts/custom-events.md`), which the code search cannot see. Report the event as "not sent from code, unverified", not as a broken campaign. High impact when no screen sends it either: the campaign never starts.
- **Uncapped trigger campaigns**: several running campaigns on the same trigger event whose caps in `config.when` (`frequency_cap`, `impression_cap`, `exposure_window`) have `enabled: false`. Medium impact: the user can see one at almost every occurrence of the event. Capping exists only on trigger campaigns; a campaign served through a placement is evaluated at every call and takes no cap (`../../references/concepts/campaigns.md`). Do not report a placement campaign as uncapped; report two running campaigns on the same placement as an ordering question instead (`reorder_campaigns` is the Console fix).

### 4. SDK version against Console features

Read the version from the dependency files, and `get_dashboard_sdk_versions` for the versions in use in the field (a count of events per version, not of users). Compare with the features the Console uses, using the minimum versions of the concept files (`../../references/sdk-versions.md` gives the latest version of each SDK):

- campaigns need SDK 5.1.0 or later (`concepts/campaigns.md`);
- custom events, campaigns triggered by a custom event and the `track_event` screen action need 6.2.0 or later, on native and on the bridges (`concepts/custom-events.md`); an older SDK ignores those campaigns;
- flows (`list_flows`): check `concepts/flows.md` for the APIs the code uses.

High impact when the code's version is below the minimum of a feature in use. Medium when only older releases in the field are below it (they ignore the feature until users update).

## Report

One table, sorted by impact (High, then Medium, then Low):

| Anomaly | Evidence | Impact | Fix |
|---|---|---|---|
| What is wrong, in one line | Tool and record id (`get_placement` and the placement id), and `file:line` | High / Medium / Low, and who is affected | The Console or code change to make |

Then list what was not checked and why (no MCP, a feature missing from the account, dynamic ids). End with the next step: purchasely-review for the SDK integration itself, purchasely-debug for a runtime symptom.
