---
name: purchasely-analytics
description: "Use when the user asks about the numbers of their Purchasely app: MRR, paywall views and conversions, subscription starts, churn and the paying base, retention cohorts, monthly active users, A/B test variant results, which placements, audiences or screens sell the most, their running campaigns and the placement each one targets, or why conversions or revenue dropped. Reads the Console dashboards and configuration through the Purchasely MCP server and changes nothing."
---

# Purchasely Analytics

You answer questions about the metrics of a Purchasely app with the dashboard tools of the Purchasely MCP server, and you explain a change with the configuration of the app. This skill only reads.

## Source of data

1. If the Purchasely MCP tools are available in the session (`list_apps`, `get_dashboard_mrr`…; your client may show them with a prefix), use them. Call `list_apps` first and ask which application when there are several. Keep this source for the session.
2. Otherwise, if `purchasely` is on PATH, `purchasely dashboard summary --app app_xxx` gives the MRR, the active subscriptions, the paywall unique viewers and the conversions of one app (skill purchasely-cli). Say that the other metrics need the MCP.
3. Otherwise, tell the user to connect the Purchasely MCP server (the plugin declares it; they sign in with their Purchasely account) or to read the Console dashboards.

## Rules

1. **Read only.** Never call a tool that creates, changes, publishes or deletes. When the analysis calls for a change, describe it and leave it to the user: screens go through the skill purchasely-paywall, the rest through an explicit request.
2. **State the frame of every number**: the application, the date range (both ends inclusive), the periodicity and the filters. Every time-series tool requires `date_range` as `[start, end]` in `YYYY-MM-DD`. Compute the dates from today; do not leave the range implicit.
3. **Currency.** Amounts (MRR) are in the app's dashboard currency. Name it when the answer gives it. Otherwise write "in the app's dashboard currency" and add no currency symbol.
4. **Stocks and flows.** MRR and the active subscription base are stocks: read one date, never sum or average the points. Activations, conversions, movements and reactivations are flows: they add up across periods.
5. **Ratios are fractions of unique viewers**, not percentages, and can exceed 1 because a viewer can start several subscriptions. Write 0.042 as 4.2 %, and say what the denominator is.
6. **Definitions matter.** When the user asks how a number is computed, or when two numbers disagree, call `explain_dashboard` with the chart name (`mrr`, `conversion`, `subscription_activations`, `paid_subscription_movements`, `subscription_evolution`, `paid_subscription_retention`, `mau`…) and quote it. Do not explain a metric from memory.
7. **Cost.** The server allows 60 tool calls per minute, and 20 to 30 for the slow analytics tools. A dashboard query stops after 60 seconds with `QUERY_TIMEOUT`: shorten the range or drop a breakdown, then try once more. On `RATE_LIMITED`, wait `retry_after` seconds. One breakdown per call; do not loop over every dimension at once.
8. **Evidence, not guesses.** Each claim names the tool and the numbers it rests on. A change that coincides with a drop is a lead, not a cause: say so.

## Which tool answers which question

| Question | Tool | Notes |
|---|---|---|
| MRR and its trend | `get_dashboard_mrr` | `by_month` carries snapshots at the range end and 1, 3 and 6 months before; `variations` is empty, compute the change yourself. Refunds restate MRR back to the refunded period. No campaign filter. |
| Paywall views, unique viewers, conversions | `get_dashboard_conversion` | `primary_metric_group_by` splits views; `secondary_metric_group_by` splits conversions (platform, screen, placement, audience, plan, ab_test_variant, country). `kpi` holds the totals of the range. |
| Subscriptions started | `get_dashboard_subscription_activations` | `group_by` (placement, screen, audience, campaign, plan, offer_types…) and `segment` (`paid`, `free`…). Do not compare iOS and Android activations one to one: a returning Android customer is a new activation. |
| Paying subscriptions gained and lost (churn) | `get_dashboard_paid_subscription_movements` | Comparable across stores. |
| Active subscription base | `get_dashboard_subscription_evolution` | A stock per period. |
| Reactivations | `get_dashboard_subscription_reactivations` | |
| Retention cohorts | `get_dashboard_paid_subscription_retention` | A cohort matrix. |
| Monthly active users | `get_dashboard_mau` | Monthly only; no other filter. |
| Raw server events per type | `get_dashboard_events` | The layer under every chart, with the webhook event names. |
| Flow funnel | `get_dashboard_flow_paths` | One application. |
| SDK versions in the field | `get_dashboard_sdk_versions`, `get_dashboard_sdk_evolution` | |
| A/B test results | `list_ab_tests`, `get_ab_test`, `get_ab_test_variant_stats` | See the A/B test workflow. |
| Campaigns | `list_campaigns`, `get_campaign` | `include: ["stats"]` with an application id adds conversion metrics. |

## Workflows

### Summarize MRR and conversions over a period

Example: "Summarize how my MRR and conversions moved over the last 30 days."

1. Range: the last 30 days ending today, and the 30 days before it for comparison.
2. `get_dashboard_mrr` over the range with `periodicity: DAY` (or `WEEK`): MRR at the start and at the end, the change in value and in percent.
3. `get_dashboard_conversion` over both ranges with `periodicity: WEEK`: paywall views, unique viewers, total conversions and the conversion ratio, current against previous.
4. If the user wants the reason behind a move, add one breakdown (`secondary_metric_group_by: placement`, then `platform`) and follow the drop workflow below.
5. Answer: a short table (metric, previous, current, change), the range, the currency, then one or two sentences on what moved.

### Which placements, audiences or screens sell the most

1. `get_dashboard_conversion` with `secondary_metric_group_by: placement` over the range, then a second call with `audience` (and `screen` if asked). Read `secondary_metric_table` for the totals per value.
2. Rank by `total_conversions_count`, and show the ratio next to it: a large placement with a low ratio is a different finding from a small one with a high ratio.
3. Only the 10 largest groups come back; the rest is one "Other" row. Say so when "Other" is large.

### Running campaigns and the placement each one targets

Example: "List my running campaigns and the placement each one targets."

1. `list_campaigns` with the application id and `status: running`. Read every page (`per_page` up to 100, follow `meta.total_pages`).
2. `get_campaign` for each campaign. A version 2 campaign targets placements (`placement_ids`) or trigger events (`config.when`), never both.
3. `list_placements` once, to turn placement ids into names and `vendor_id`s.
4. Answer with a table: campaign, target type (placement or trigger event), the placement names or the event, and the caps when the campaign has some. Add the stats when the user asks how the campaigns perform (`include: ["stats"]`).

### Analyze an A/B test

1. `list_ab_tests`, and ask which test when several match. Then `get_ab_test`: variants, traffic split, start and end dates, placement.
2. `get_ab_test_variant_stats` without `ab_test_variant_id` to get every variant in one call, with `dimension: platform` (then `country` or `plan` if relevant). `unique_viewers_count` repeats the variant total in every group: read it once. Variant totals are the sums of the groups' counts and revenue.
3. For the screens of each variant, `get_screen_screenshot` with `state: published` so the user sees what was tested.
4. Report per variant: unique viewers, conversions, ratio, revenue, and the difference to the control. Say when the sample is too small or the test too recent to conclude, and when one platform drives the whole difference. Do not declare a winner without enough conversions on both sides.

### Diagnose a conversion drop

1. **Confirm and size it.** `get_dashboard_conversion` on the period with the drop and on the period before it, same length and same weekdays. Decide what fell: views (traffic) or the ratio (conversion). If views fell, also read `get_dashboard_mau`.
2. **Locate it.** Split the conversions of both periods, one dimension per call, in this order: `platform`, `placement`, `audience`, `screen`, then `country`. Keep the group whose change explains most of the total drop.
3. **Look for recent changes** in the window, on the groups found above:
   - campaigns: `list_campaigns` and `get_campaign` (started, stopped, new caps or targets);
   - placements: `get_placement` (default screen, audience order, A/B test attached), `list_audiences` for a changed rule;
   - screens: `list_screen_versions` for a version published in the window, then `get_screen_screenshot` with `state: published` for the screen as users see it now;
   - A/B tests: `list_ab_tests` (a test started or ended moves traffic between screens);
   - prices: `list_plan_prices` for a price change.
4. **Check the integration.** `list_client_errors` (active integration errors), `get_dashboard_sdk_evolution` (a new app release with a new SDK version at the date of the drop), and `get_dashboard_events` (purchase events still arriving).
5. **Conclude.** List the hypotheses ranked by evidence, each with its tool and numbers, and what remains unverified. Propose the next step: the skill purchasely-debug for an SDK or integration cause, purchasely-paywall to change a screen, or a Console change the user makes.

## Answer format

- First line: the application, the date range, the periodicity, the currency when an amount appears.
- Then a compact table, then the reading in two or three sentences.
- End with the caveats that apply (incomplete last period, "Other" group, small sample, metric definition) and nothing else.
