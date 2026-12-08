# Purchasely

Purchasely helps mobile apps grow their in-app revenue with native paywalls, A/B tests, and analytics, on iOS, Android, React Native, Flutter, and Cordova.

This plugin gives your AI assistant two things:

- **Skills for the Purchasely SDK.** They answer SDK questions and guide the integration, the review, the debugging, and the migration from SDK v5. When the MCP server is connected, they read your real Console configuration first.
- **Skills for your Console.** `purchasely-analytics` answers questions about your metrics and diagnoses a conversion drop, read-only. `purchasely-paywall` generates and edits screens and flows, checks them against the App Store and Google Play rules, and publishes only after you approve a screenshot. `purchasely-audit` compares your Console configuration with your app's code and lists what to fix, read-only.
- **The Purchasely MCP server**, at `https://mcp.purchasely.io/mcp`. After you sign in with your Purchasely account, your assistant can read and update your Console configuration and data: apps, placements, screens, campaigns, A/B tests, and subscriptions.

## What the plugin runs, sends, and fetches

- **No script, no hook.** The skills are Markdown instructions. The plugin installs no program.
- **The MCP server is remote.** Your assistant connects to it with OAuth: you sign in to Purchasely and approve the access. Tool calls and their results travel between your assistant and `mcp.purchasely.io`. The plugin stores no credential.
- **Public pages.** When a detail is missing from the bundled references, a skill can tell your assistant to read the Purchasely documentation (`docs.purchasely.com`) or the SDK repositories on GitHub.
- **The `purchasely` CLI.** The `purchasely-cli` skill uses this command line tool when you have installed it yourself from `https://cli.purchasely.io`. You sign in to it with your own key. The skill never asks for the key and never puts it in a command or a file.

## Learn more

- Documentation: https://docs.purchasely.com
- Source and changelog: https://github.com/Purchasely/Purchasely-AI-Plugin
- Privacy policy: https://www.purchasely.com/privacy-policy
