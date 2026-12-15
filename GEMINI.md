# Purchasely SDK Integration Assistant (Gemini)

Use the canonical Purchasely skills instead of duplicating SDK guidance in this file. Load the matching skill whenever the user asks for that workflow.

- Free-form SDK questions: @./skills/purchasely-sdk-expert/SKILL.md
- Integration from scratch or step-by-step: @./skills/purchasely-integrate/SKILL.md
- Review an existing integration: @./skills/purchasely-review/SKILL.md
- Debug a runtime issue: @./skills/purchasely-debug/SKILL.md
- Migrate native iOS, native Android, Flutter, React Native, or Cordova from SDK v5 to v6: @./skills/purchasely-migrate/SKILL.md
- Fetch the placements, products, plans, campaigns, and custom events of an app, or its key metrics, with the `purchasely` CLI: @./skills/purchasely-cli/SKILL.md
- Answer questions about the app's metrics (MRR, conversions, subscriptions, retention, A/B tests, campaigns) or diagnose a conversion drop with the Purchasely MCP server: @./skills/purchasely-analytics/SKILL.md
- Create, edit, check and publish a paywall screen or a flow with the Purchasely MCP server: @./skills/purchasely-paywall/SKILL.md
- Cross-check the Console configuration with the app's code and report the anomalies (placements, audiences, attributes, campaign events, SDK version): @./skills/purchasely-audit/SKILL.md

## References

Platform-specific guides, concept references, and troubleshooting recipes live under `references/`. The skills link to the exact files they need; consult those references on demand rather than preloading or duplicating them here.

A skill writes its paths from its own folder, `skills/<skill>/`. `references/<file>.md` is a file of that skill: `skills/<skill>/references/<file>.md`. `../../references/<file>.md` is the shared `references/` folder above.
