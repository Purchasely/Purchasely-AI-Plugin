# CLAUDE.md — Purchasely-AI-Plugin

Repository conventions for anyone (human or LLM) editing this plugin.

## CHANGELOG must be kept up to date

Every PR that adds, changes, removes, or deprecates anything user-visible **must** update `CHANGELOG.md`:

1. Add the entry under the top-level `## [Unreleased]` section, in the appropriate sub-section: `Added`, `Changed`, `Removed`, `Deprecated`, `Fixed`, `Security`.
2. Keep entries short, factual, and user-facing. Example: `Added references/concepts/promotional-offers.md — covers Apple promo offers, Google developer-determined offers, offer codes` — not `Reworked the references directory`.
3. When cutting a release, rename `[Unreleased]` to `[X.Y.Z] — YYYY-MM-DD` and add a fresh empty `[Unreleased]` section at the top — see **Release process** below for the full, authoritative list of manifests to bump.
4. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning follows [SemVer](https://semver.org/spec/v2.0.0.html).

**Rule of thumb:** if you wouldn't write the change in the release notes a client reads, you probably don't need a CHANGELOG entry. Otherwise, write one.

## Antigravity copy

Edit skills and references in `purchasely/`, never in `antigravity/`. Then run `npm run sync:antigravity`. `antigravity/skills`, `antigravity/references` and `antigravity/assets/logo.png` are real copies, because `agy plugin install` refuses symlinks that point outside the plugin folder. CI fails if they drift.

## Long skills

Keep the body of each `SKILL.md` (the file minus its front matter) under 24,000 bytes. Antigravity loads only the first 24,000 bytes, and every other tool loads the whole body when the skill starts. CI fails above that size.

When a skill grows past it, move whole sections to `purchasely/skills/<skill>/references/<file>.md`:

1. Keep in `SKILL.md` the rules that apply to the whole run, the `## Completion Build Gate` section and every step heading.
2. Under each heading whose body moved, write what the step is for. Add a bold line that tells the agent to read `references/<file>.md` first.
3. Put the content inside the skill folder, not in `purchasely/references/`. `npx skills add` copies the skill folder only.

Paths start at the folder of the file that holds them. `SKILL.md` names a file of its skill as `references/<file>.md` and a plugin file as `../../references/<file>.md`. A file of a skill's `references/` folder names a plugin file as `../../../references/<file>.md`. CI checks both forms, and that `SKILL.md` names every file of its `references/` folder.

## Release process

Releases go through a release PR to `main`, titled `chore(release): X.Y.Z`.

1. In `CHANGELOG.md`, rename `[Unreleased]` to `[X.Y.Z] — YYYY-MM-DD` and add a fresh empty `[Unreleased]` section above it.
2. Bump `version` in **every** manifest (this list is complete):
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
3. Open the PR `chore(release): X.Y.Z` to `main`. Tag only after the merge, on the commit of `main`.
4. Tag and release: `git tag X.Y.Z && gh release create X.Y.Z`. Tags are **bare SemVer, no `v` prefix**.
5. **Versioning**: never bump a major version without explicit sign-off from the user; default to a minor (or patch) bump.
6. If the release changed a `name:` or `description:` field in any `SKILL.md` frontmatter, trigger the agentskill.sh re-scan described below.

## Wrapper pattern: name and scope

The "wrapper" pattern (a single dedicated class that owns every call into the Purchasely SDK) is a **recommendation**, not a requirement. The Purchasely SDK is fully usable when called directly from ViewModels, UI code, or anywhere else.

**Rules for any documentation, skill, command, or agent prompt in this repo:**

1. **Mention the wrapper pattern only as a recommendation.** Never present it as mandatory and never frame a direct integration as "wrong" or "broken".
2. **Mention the `PurchaselyWrapper` name only in the dedicated recommendation section** of `references/architecture-patterns.md` (and in similarly explicit "if you adopt the wrapper pattern" contexts). Make it clear the name is just an example — `PurchaselyService`, `PurchaselyGateway`, `IAPManager`, `BillingService`, … any name works. The **concept** is what matters.
3. **Outside those recommendation sections, refer to Purchasely SDK APIs directly** (`Purchasely.setUserAttribute(...)`, `Purchasely.synchronize(...)`, `PLYPresentation`, etc.). Do not write `purchaselyWrapper.X(...)` or `wrapper.X(...)` in code samples or prose.
4. **Checklists must split** "universal" items (apply regardless of architecture) from "recommended when adopting the wrapper pattern" items. Adoption-conditional items must never appear in the universal section.
5. **The same rule applies to the optional reactive Observer-mode flow and the in-memory presentation cache** — recommendations only, never required.
6. **Code reviewers (the `purchasely-review` skill) must skip wrapper-related checks when the project does not use a wrapper class** and must not suggest adding one unless the user explicitly asks for an architecture review.

When in doubt, lean on the language: "recommended", "optional pattern", "consider", "best practice for testability and SDK isolation". Avoid: "rule", "must", "always", "required".

## Publishing / refreshing on agentskill.sh

The nine skills are published on [agentskill.sh](https://agentskill.sh) as `@purchasely/purchasely-sdk-expert`, `@purchasely/purchasely-integrate`, `@purchasely/purchasely-review`, `@purchasely/purchasely-debug`, `@purchasely/purchasely-migrate`, `@purchasely/purchasely-cli`, `@purchasely/purchasely-analytics`, `@purchasely/purchasely-paywall`, and `@purchasely/purchasely-audit`.

**Force a re-scan** (after a push, a skill rename, or a description change) — agentskill.sh runs a daily background sync, but you can trigger it on demand by POSTing the GitHub repo URL to the public submit endpoint:

```bash
curl -sS -X POST https://agentskill.sh/api/skills/submit \
  -H 'content-type: application/json' \
  -d '{"url":"https://github.com/Purchasely/Purchasely-AI-Plugin"}'
```

The call is idempotent: first import returns `status: imported`, subsequent calls return `status: updated`. Response shape:

```json
{
  "success": true,
  "data": {
    "owner": "Purchasely",
    "repo": "Purchasely-AI-Plugin",
    "skills": [
      { "slug": "purchasely/purchasely-sdk-expert", "status": "updated", "securityScore": 100 },
      { "slug": "purchasely/purchasely-debug",      "status": "updated", "securityScore": 95 },
      { "slug": "purchasely/purchasely-integrate",  "status": "updated", "securityScore": 100 },
      { "slug": "purchasely/purchasely-migrate",    "status": "updated", "securityScore": 100 },
      { "slug": "purchasely/purchasely-review",     "status": "updated", "securityScore": 100 },
      { "slug": "purchasely/purchasely-cli",        "status": "updated" }
    ],
    "summary": { "found": 6, "imported": 0, "updated": 6, "failed": 0 }
  }
}
```

The endpoint only accepts the key `url` — not `githubUrl`, `repo`, or `owner+repo`. Anything else returns 400 *"A URL is required"*.

**Don't rerun this for every commit.** Only call it when:
- A skill is added, renamed, or removed (directory rename or new `SKILL.md`).
- A `name:` or `description:` field changes in a `SKILL.md` frontmatter.
- The body of a `SKILL.md` has a substantial update you want surfaced before the next daily sync (≤ 24h).

For push-time sync without manual calls, set up a GitHub webhook → `https://agentskill.sh/api/webhooks/github`, content type `application/json`, events `push` only (Settings → Webhooks → Add webhook on the GitHub repo).

**Public pages** — verify after a re-scan:
- https://agentskill.sh/@purchasely/purchasely-sdk-expert
- https://agentskill.sh/@purchasely/purchasely-integrate
- https://agentskill.sh/@purchasely/purchasely-review
- https://agentskill.sh/@purchasely/purchasely-debug
- https://agentskill.sh/@purchasely/purchasely-migrate
- https://agentskill.sh/@purchasely/purchasely-cli

## Publishing / refreshing on skills.sh

The same nine skills are also installable through the [`skills` CLI](https://www.skills.sh/docs):

```bash
npx skills add Purchasely/Purchasely-AI-Plugin
```

skills.sh has **no submission step** — the leaderboard is populated automatically from anonymous install telemetry collected by the CLI. The badge `https://skills.sh/b/Purchasely/Purchasely-AI-Plugin` increments on real installs only.

To **validate the repo layout** locally before pushing (catches frontmatter / directory-name mismatches the CLI would reject):

```bash
npx --yes skills add . --list
```

Should report `Found 9 skills` with names `purchasely-analytics`, `purchasely-audit`, `purchasely-cli`, `purchasely-debug`, `purchasely-integrate`, `purchasely-migrate`, `purchasely-paywall`, `purchasely-review`, `purchasely-sdk-expert`. The CLI auto-discovers `skills/` and the `.claude-plugin/` manifests — no extra config needed.

<!-- rtk-instructions v2 -->
# RTK

`rtk <command>` filters long command output, and passes a command that it does not know through unchanged. Use it for commands with long output (tests, builds, `git log`, `gh run view`).
<!-- /rtk-instructions -->
