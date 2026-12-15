# Purchasely for Antigravity

[Purchasely](https://www.purchasely.com) runs in-app subscriptions and paywalls for mobile apps. This plugin lets Antigravity integrate the Purchasely SDK into your app. It also works on your Purchasely Console: paywalls, placements, campaigns, audiences and metrics.

## What the plugin adds

- **Nine skills.** Antigravity loads one when your request matches it.
- **One always-on rule.** It tells the agent which skill fits which request.
- **The Purchasely MCP server** (`https://mcp.purchasely.io/mcp`). It reads and edits the configuration and the data of your apps.

| Skill | Use it to |
| --- | --- |
| `purchasely-integrate` | Add the SDK to an app: install, start, show a paywall, handle purchases |
| `purchasely-review` | Check an existing integration before a release |
| `purchasely-debug` | Find why a paywall, a purchase or the SDK start fails |
| `purchasely-migrate` | Move an app from SDK v5 to v6 |
| `purchasely-sdk-expert` | Ask how the SDK or the Console behaves |
| `purchasely-analytics` | Read MRR, conversions, retention, A/B tests and campaigns |
| `purchasely-paywall` | Create, edit, check and publish a paywall screen or a flow |
| `purchasely-audit` | Compare the Console configuration with the code of the app |
| `purchasely-cli` | Fetch Console data with the `purchasely` command line tool |

The SDK skills cover iOS, Android, React Native, Flutter and Cordova.

## Before you install

- A Purchasely account with access to at least one app. The Console skills and the MCP server need it.
- For the SDK skills, open Antigravity in the folder of your mobile app.

## Sign in

The MCP server uses OAuth. Antigravity registers itself with the server, so you create no key and no client.

1. Open the plugin list. In the Antigravity CLI, type `/plugin` in a session.
2. Select **Purchasely**, then **Sign in**.
3. Sign in with your Purchasely account. On the consent screen, choose the apps and the access level you give to the agent.

The SDK skills also work without signing in.

## Example requests

- "Summarize how my MRR and conversions moved over the last 30 days."
- "List my running campaigns and the placement each one targets."
- "Create an audience named "iOS users" for the iOS users of my app."
- "Integrate the Purchasely SDK into this app."
- "Review my Purchasely integration before the release."
- "My paywall stays blank on Android. Find why."

## Install from a clone

To install the plugin from its source instead of the Marketplace:

```bash
git clone https://github.com/Purchasely/Purchasely-AI-Plugin
agy plugin install ./Purchasely-AI-Plugin/antigravity
```

## Help

- Documentation: <https://docs.purchasely.com>
- Support: <https://www.purchasely.com/support>
- Source and issues: <https://github.com/Purchasely/Purchasely-AI-Plugin>
- Terms of service: <https://www.purchasely.com/terms-of-service>
- Privacy policy: <https://www.purchasely.com/privacy-policy>
