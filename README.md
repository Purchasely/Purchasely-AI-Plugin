# Purchasely AI Plugin

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Claude Code Plugin](https://img.shields.io/badge/Claude%20Code-Plugin-D97757)](https://docs.anthropic.com/en/docs/claude-code/plugins)
[![skills.sh](https://skills.sh/b/Purchasely/Purchasely-AI-Plugin)](https://skills.sh/Purchasely/Purchasely-AI-Plugin)
[![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android%20%7C%20React%20Native%20%7C%20Flutter%20%7C%20Cordova-lightgrey)](#supported-platforms)

> AI-powered assistant for integrating, reviewing, and debugging the [Purchasely](https://www.purchasely.com) SDK across **iOS**, **Android**, **React Native**, **Flutter**, and **Cordova**.

A cross-harness plugin with the richest experience on **Claude Code**, plus portable skills for other agents:

- **Claude Code full plugin**: 4 slash commands (`/purchasely:integrate`, `/purchasely:review`, `/purchasely:debug`, `/purchasely:migrate`), 9 auto-invoked skills, references, and the `purchasely-sdk-expert` agent for free-form Purchasely SDK questions.
- **9 portable skills**: `purchasely-sdk-expert`, `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, `purchasely-migrate`, `purchasely-cli`, `purchasely-analytics`, `purchasely-paywall`, `purchasely-audit` (installable with `npx skills add ...`; skills-only installs do **not** include slash commands or the Claude Code subagent).
- **Cross-vendor manifests** — `.claude-plugin/`, `.cursor-plugin/`, `.agents/plugins/`, `purchasely/.claude-plugin/`, `purchasely/.codex-plugin/`, `purchasely/.cursor-plugin/`, `AGENTS.md`, `GEMINI.md`, `gemini-extension.json`, `antigravity/`.

Works with **Claude Code**, **Codex CLI**, **Codex App**, **Cursor**, **Gemini CLI**, **Antigravity**, **OpenCode**, **GitHub Copilot CLI**, and **AGENTS.md-compatible harnesses**.

---

## Quickstart

Pick the block matching your harness. Each one is copy-paste-able as is.

### Claude Code — recommended full experience

Claude Code is the best-supported installation path. It installs the complete Purchasely plugin: skills, slash commands, bundled references, and the `purchasely-sdk-expert` agent. Use this if you want the strongest guidance and free-form Purchasely SDK questions to route to the expert automatically when relevant.

```text
/plugin marketplace add Purchasely/Purchasely-AI-Plugin
/plugin install purchasely@Purchasely-AI-Plugin
```

Claude reads `.claude-plugin/marketplace.json`, which points at the self-contained `purchasely/` plugin folder.

### Skills CLI (skills.sh) — portable skills only

The [`skills` CLI](https://www.skills.sh/docs) installs the nine Purchasely skills (`purchasely-sdk-expert`, `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, `purchasely-migrate`, `purchasely-cli`, `purchasely-analytics`, `purchasely-paywall`, `purchasely-audit`) into any AGENTS.md-compatible harness, Claude Code, Cursor, Codex, OpenCode, and 50+ others: pick where they go interactively, no marketplace setup required.

This is a **skills-only** installation path: it installs the portable `purchasely-sdk-expert` skill, but not the Claude Code `purchasely-sdk-expert` subagent, slash commands, or plugin manifests. Claude Code users should prefer the full plugin install above.

```bash
npx skills add Purchasely/Purchasely-AI-Plugin
```

Common variants:

```bash
# List the skills shipped by this repo without installing
npx skills add Purchasely/Purchasely-AI-Plugin --list

# Install one skill only (e.g. just the debug playbook)
npx skills add Purchasely/Purchasely-AI-Plugin --skill purchasely-debug

# Non-interactive — install all portable skills to Claude Code, globally
npx skills add Purchasely/Purchasely-AI-Plugin -g -a claude-code -y

# Update later (updates are not automatic)
npx skills update
```

The CLI discovers skills at [`skills/`](./skills) (a compatibility link to [`purchasely/skills/`](./purchasely/skills)). Skill names match their directory names: `purchasely-sdk-expert`, `purchasely-integrate`, `purchasely-review`, `purchasely-debug`, `purchasely-migrate`, `purchasely-cli`, `purchasely-analytics`, `purchasely-paywall`, `purchasely-audit`.

#### Updating Skills CLI installations

Skills installed through `npx skills add Purchasely/Purchasely-AI-Plugin` are not auto-updated by the agent or by `npx` itself. They stay at the version installed in the target agent until the developer runs an update command:

```bash
# Interactive update for the current scope
npx skills update

# Update global skills only
npx skills update -g

# Update project-local skills only
npx skills update -p

# Update only the Purchasely skills by name
npx skills update purchasely-sdk-expert purchasely-integrate purchasely-review purchasely-debug purchasely-migrate purchasely-cli purchasely-analytics purchasely-paywall purchasely-audit

# Non-interactive global update
npx skills update -g -y
```

To know when an update is available, watch this repository's [GitHub releases](https://github.com/Purchasely/Purchasely-AI-Plugin/releases) or [`CHANGELOG.md`](./CHANGELOG.md). We intentionally do not make the Purchasely skills check GitHub on every invocation: many agent environments run offline or with restricted network access, and automatic version checks would add latency and noise to normal SDK integration tasks. If you need an explicit check, run `npx skills update`.

### Codex CLI

```text
codex plugin marketplace add Purchasely/Purchasely-AI-Plugin
```

Start Codex, run `/plugins`, search for `purchasely`, and install it. Codex reads `.agents/plugins/marketplace.json` and `purchasely/.codex-plugin/plugin.json` from this repository.

### Codex App

Install the same marketplace first:

```bash
codex plugin marketplace add Purchasely/Purchasely-AI-Plugin
```

Then open **Plugins** in the Codex App, select the Purchasely marketplace, and install `purchasely`.

### Cursor

Add this repository as a Cursor plugin marketplace, then install the `purchasely` plugin. Cursor reads `.cursor-plugin/marketplace.json`, which points at the self-contained `purchasely/` plugin folder.

For local testing before marketplace publication:

```bash
mkdir -p ~/.cursor/plugins/local/purchasely
cp -R . ~/.cursor/plugins/local/purchasely
```

Restart Cursor or run **Developer: Reload Window**.

### Gemini CLI

```bash
gemini extensions install https://github.com/Purchasely/Purchasely-AI-Plugin
```

Backed by `gemini-extension.json` + `GEMINI.md` at the repository root. The extension also declares the Purchasely MCP server (`https://mcp.purchasely.io/mcp`); sign in with your Purchasely account when Gemini CLI asks, or run `/mcp auth purchasely`. To update later:

```bash
gemini extensions update purchasely
```

### Antigravity

The `antigravity/` folder is an Antigravity plugin: the nine skills, an always-on rule, and the Purchasely MCP server. Install it from a local clone:

```bash
git clone https://github.com/Purchasely/Purchasely-AI-Plugin
agy plugin install ./Purchasely-AI-Plugin/antigravity
```

Antigravity registers itself with the Purchasely MCP server (OAuth dynamic client registration) and asks you to sign in with your Purchasely account the first time a tool runs.

### OpenCode

See [`.opencode/INSTALL.md`](.opencode/INSTALL.md). TL;DR — add to your `opencode.json`:

```json
{ "plugin": ["purchasely@git+https://github.com/Purchasely/Purchasely-AI-Plugin.git"] }
```

### GitHub Copilot CLI

```bash
copilot plugin marketplace add Purchasely/Purchasely-AI-Plugin
copilot plugin install purchasely@Purchasely-AI-Plugin
```

Copilot CLI reads the repository marketplace and installs the self-contained `purchasely/` plugin folder, including the canonical `purchasely/skills/` playbooks.

### AGENTS.md-compatible harnesses

Tools that read the repository-level `AGENTS.md` should use this repository directly. `AGENTS.md` is intentionally only a bootstrap that points to the canonical `skills/` compatibility link.

## What It Does

| Trigger | Description |
|---------|-------------|
| Natural Purchasely SDK question | Free-form API / paywall / purchase / campaign guidance via `purchasely-sdk-expert` |
| `/purchasely:integrate` | Step-by-step SDK integration from scratch — installation, initialization, paywall display, action interceptor, user management |
| `/purchasely:review` | Automated checklist review of your existing integration — finds bugs, deprecated APIs, and missing best practices |
| `/purchasely:debug` | Diagnostic trees for common issues — blank paywalls, frozen UI, purchase failures, deeplink problems |
| `/purchasely:migrate` | Upgrade an existing native iOS, native Android, Flutter, React Native, or Cordova integration from SDK v5 to v6 |
| `purchasely` CLI on PATH | Fetch the placements, products, plans, campaigns, and custom events of your app, and its key metrics (`purchasely dashboard summary`), via `purchasely-cli` |
| Question about your app's numbers | MRR, paywall conversions, subscriptions, churn, retention, A/B test results, running campaigns, and the diagnosis of a conversion drop, read through the Purchasely MCP server, via `purchasely-analytics` (read-only) |
| Create or edit a paywall or a flow | Generate, copy from screenshots, or edit a screen with AI, check it against App Store and Google Play rules, and publish it after your OK on a screenshot, through the Purchasely MCP server, via `purchasely-paywall` |
| Check the Console against your code | Placements never called or called with an unknown id, unreachable audiences, attributes never set, campaign events never sent, uncapped trigger campaigns, and Console features your SDK version cannot run, via `purchasely-audit` (read-only) |

### Use with the purchasely CLI

The `purchasely` command line tool reads your Console configuration, so the agent uses the real placement ids, products, plans, and custom event names of your app.

```bash
curl -fsSL https://cli.purchasely.io/install.sh | sh   # native binary, no Node
purchasely auth login                                   # key at the prompt, never in the command
purchasely ai install                                   # set up this plugin in your coding agents
purchasely placements list --app app_xxx
```

The skill is read-only by default and runs `--dry-run` before any write. The SDK API key is not available from the CLI: copy it from the Console, in the App settings.

## Usage Examples

### Integrate the SDK into a new app

```
You: /purchasely:integrate ios
AI: Detects Swift project, adds CocoaPods dependency, writes initialization code
    in AppDelegate, sets up paywall display, configures the action interceptor,
    and verifies the integration.
```

### Review an existing integration

```
You: /purchasely:review
AI: Scans your codebase, runs 24 checks, reports:
    PASS  SDK initialized correctly
    FAIL  processAction() not called in LOGIN branch — UI will freeze
    WARN  Using deprecated presentationView() — use fetchPresentation() instead
    PASS  Deeplinks configured correctly
    ...
    Result: 20/24 passed, 2 critical, 2 warnings
```

### Debug an issue

```
You: /purchasely:debug my paywall shows briefly then disappears
AI: Searches for the presentation display code, identifies missing strong
    reference to the view controller, provides the fix.
```

### Ask a Purchasely SDK question

```
You: How do I display a Purchasely paywall in SwiftUI?
AI: Routes the question to the Purchasely SDK expertise when available and
    provides a complete SwiftUI example with presentation loading/display,
    presentation type handling, and action interceptor setup.
```

## Project Structure

```
Purchasely-AI-Plugin/
├── .claude-plugin/
│   ├── plugin.json              # Claude Code plugin manifest
│   └── marketplace.json         # Marketplace definition
├── .cursor-plugin/
│   ├── plugin.json              # Cursor plugin manifest
│   └── marketplace.json         # Cursor marketplace definition
├── .agents/plugins/
│   └── marketplace.json         # Codex repo marketplace definition
├── AGENTS.md                    # Cross-vendor agents.md (Codex, Cursor, Zed, Mistral, …)
├── GEMINI.md                    # Gemini CLI context (imports skills via @./skills/...)
├── gemini-extension.json        # `gemini extensions install` manifest (skills context + MCP server)
├── antigravity/                 # Antigravity plugin (plugin.json, mcp_config.json, rules/; skills and references are copies of purchasely/, kept in sync by `npm run sync:antigravity`)
├── skills -> purchasely/skills   # Root compatibility link for AGENTS.md/GEMINI.md users
├── agents -> purchasely/agents
├── commands -> purchasely/commands
├── references -> purchasely/references
├── purchasely/
│   ├── .claude-plugin/
│   │   └── plugin.json          # Claude Code plugin manifest
│   ├── .codex-plugin/
│   │   └── plugin.json          # OpenAI Codex plugin manifest
│   ├── .cursor-plugin/
│   │   └── plugin.json          # Cursor plugin manifest
│   ├── skills/                  # AI-invoked skills (automatic)
│   │   ├── purchasely-sdk-expert/   # SKILL.md + references/ (the long sections of the skill)
│   │   ├── purchasely-integrate/    # SKILL.md + references/
│   │   ├── purchasely-review/       # SKILL.md + references/
│   │   ├── purchasely-debug/        # SKILL.md + references/
│   │   ├── purchasely-migrate/      # SKILL.md + references/
│   │   ├── purchasely-cli/SKILL.md
│   │   ├── purchasely-analytics/SKILL.md
│   │   ├── purchasely-paywall/SKILL.md
│   │   └── purchasely-audit/SKILL.md
│   ├── agents/
│   │   └── purchasely-sdk-expert.md  # Claude Code subagent wrapper
│   ├── commands/                # User-invoked slash commands
│   │   ├── integrate.md
│   │   ├── review.md
│   │   ├── debug.md
│   │   └── migrate.md
│   └── references/              # SDK documentation (used by skills)
│       ├── concepts/            # Universal SDK concepts (all 5 platforms)
│       ├── testing/             # Sandbox setup (Apple, Google)
│       ├── troubleshooting/     # Common issues, error codes, debug mode
│       ├── ios/  android/  react-native/  flutter/  cordova/
│       ├── architecture-patterns.md
│       ├── cross-platform-subscriptions.md
│       ├── purchasely-architecture.md
│       └── sdk-versions.md      # Latest stable SDK versions (single source of truth)
├── package.json
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── CODE_OF_CONDUCT.md
├── LICENSE
└── README.md
```

### Skill vs slash command

| Trigger | Surface | Description |
|---------|---------|-------------|
| `/purchasely:integrate` | Slash command + matching `purchasely-integrate` skill | The command launches the skill; the skill is also auto-invoked when Claude detects an SDK integration task |
| `/purchasely:review` | Slash command + matching `purchasely-review` skill | Same as above |
| `/purchasely:debug` | Slash command + matching `purchasely-debug` skill | Same as above |
| `/purchasely:migrate` | Slash command + matching `purchasely-migrate` skill | Migrates native iOS, native Android, Flutter, React Native, and Cordova integrations from SDK v5 to v6 |
| Natural Purchasely SDK question | Portable `purchasely-sdk-expert` skill + Claude Code `purchasely-sdk-expert` agent when available | No slash command needed — ask normally and the expert guidance can be used directly for free-form Purchasely SDK Q&A |

## Supported Platforms

| Platform | SDK line | Init | Paywalls | Interceptor | Deeplinks | User Mgmt |
|----------|----------|------|----------|-------------|-----------|-----------|
| iOS (Swift / Obj-C) | v6 (`6.0.0`, GA) | `Purchasely.apiKey(...).runningMode(...).start()` | `PLYPresentationBuilder...build().preload()` → `display(from:)` | per-action `interceptAction` returning `PLYInterceptResult` | `handleDeeplink` / `allowDeeplink` | `userLogin` / `userLogout` |
| Android (Kotlin / Java) | v6 (`6.0.1`, GA) | `Purchasely { ... }` or `Purchasely.Builder(...)` | `PLYPresentation { ... }.preload()` → `display(context)` | per-action `interceptAction` returning `PLYInterceptResult` | auto-intercept + `handleDeeplink` / `allowDeeplink` | `userLogin` / `userLogout` |
| Flutter | v6 (`6.3.0`, stable on pub.dev) | `PurchaselyBuilder.apiKey(...).start()` | `PresentationBuilder...build()` → `preload()` / `display(...)` | per-action `interceptAction` returning `InterceptResult` | `handleDeeplink` / `allowDeeplink` | `userLogin` / `userLogout` |
| React Native | v6 (`6.3.0`, GA) | `Purchasely.builder(...).runningMode(...).start()` | `Purchasely.presentation.placement(...).build()` → `preload()` / `display(transition?)` | per-action `interceptAction` returning `'success' \| 'failed' \| 'notHandled'` | `handleDeeplink` / `allowDeeplink` | `userLogin` / `userLogout` |
| Cordova | v6 (`6.3.0`, GA) | `Purchasely.builder(apiKey).runningMode(...).start()` | `Purchasely.presentation.placement(...).build()` → `preload()` / `display()` | per-action `interceptAction(kind, handler)` returning `'success' \| 'failed' \| 'notHandled'` | `handleDeeplink` / `allowDeeplink` | `userLogin` / `userLogout` |

## Requirements

- A [Purchasely](https://www.purchasely.com) account with an API key
- An app configured in the Purchasely Console with at least one placement
- Products/plans configured in your store (App Store Connect, Google Play Console, …)

## Discoverability

This plugin is also published on:

- 🧠 **[skills.sh](https://skills.sh/Purchasely/Purchasely-AI-Plugin)** — open agent skills leaderboard powered by the `skills` CLI (`npx skills add Purchasely/Purchasely-AI-Plugin`)
- 🤖 **agentskill.sh** — individual skill pages, installable from any agent running the `/learn` command:
  - [`@purchasely/purchasely-sdk-expert`](https://agentskill.sh/@purchasely/purchasely-sdk-expert)
  - [`@purchasely/purchasely-integrate`](https://agentskill.sh/@purchasely/purchasely-integrate)
  - [`@purchasely/purchasely-review`](https://agentskill.sh/@purchasely/purchasely-review)
  - [`@purchasely/purchasely-debug`](https://agentskill.sh/@purchasely/purchasely-debug)
  - [`@purchasely/purchasely-migrate`](https://agentskill.sh/@purchasely/purchasely-migrate)
- 📦 **Claude Code marketplace** — `/plugin marketplace add Purchasely/Purchasely-AI-Plugin`

See [`docs/distribution.md`](docs/distribution.md) for the public roadmap of every official marketplace we're targeting (Anthropic, OpenAI Codex, Factory Droid, GitHub Copilot CLI, …) and how to help land each one.

## Contributing

Contributions welcome — bug reports, new troubleshooting recipes, platform improvements, and translations to other AI tools.

1. Fork the repository
2. Create a feature branch (`feat/my-improvement`)
3. Update the relevant files in `purchasely/skills/` or `purchasely/references/`
4. Test with Claude Code: `claude --plugin-dir ./Purchasely-AI-Plugin`
5. Submit a pull request

See [CONTRIBUTING.md](CONTRIBUTING.md) for full guidelines.

## Updating for New SDK Versions

When a new SDK version is released:

1. **Update `purchasely/references/sdk-versions.md`** — single source of truth for pinned versions.
2. Update version references in the whole `purchasely/skills/purchasely-integrate/` folder (`SKILL.md` and every file of `references/`) and each platform's `purchasely/references/<platform>/`.
3. Update `purchasely/references/` with new/changed APIs.
4. Bump `version` in **every** manifest:
   - `.claude-plugin/plugin.json`
   - `.claude-plugin/marketplace.json`
   - `.cursor-plugin/plugin.json`
   - `.cursor-plugin/marketplace.json`
   - `purchasely/.claude-plugin/plugin.json`
   - `purchasely/.cursor-plugin/plugin.json`
   - `purchasely/.codex-plugin/plugin.json`
   - `package.json`
   - `gemini-extension.json`
   - `antigravity/plugin.json`
5. Add an entry to [CHANGELOG.md](CHANGELOG.md).
6. Tag and release.

## Security

If you find a security issue, please follow the **responsible disclosure process in [SECURITY.md](SECURITY.md)** — do not open a public GitHub issue.

## Changelog

Notable changes to this plugin are tracked in [CHANGELOG.md](CHANGELOG.md). Every PR that adds, changes, or removes user-visible behaviour should update the `[Unreleased]` section.

## License

MIT — see [LICENSE](LICENSE).

## Resources

- [Purchasely Documentation](https://docs.purchasely.com)
- [Claude Code Plugins](https://docs.anthropic.com/en/docs/claude-code/plugins)
- [AGENTS.md spec](https://agents.md)
- [Gemini extensions](https://github.com/google-gemini/gemini-cli)
