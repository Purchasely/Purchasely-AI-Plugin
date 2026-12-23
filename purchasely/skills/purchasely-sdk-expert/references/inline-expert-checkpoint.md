<!-- Part of the purchasely-sdk-expert skill. Read SKILL.md first. -->

## Inline expert checkpoint

Use this checklist when another Purchasely workflow asks for expert validation and no Claude Code subagent is available:

1. Platform and SDK generation are correct: iOS / Android / Flutter / React Native / Cordova v6.
2. SDK version is pinned from `../../../references/sdk-versions.md`.
3. Running mode is explicit when Purchasely must process purchases.
4. Presentation path matches the platform generation and handles `DEACTIVATED` / `FALLBACK` where relevant.
5. Interceptor completion is guaranteed on every branch.
6. Observer-mode purchases that go through the interceptor rely on the SDK's automatic post-`SUCCESS` synchronization. `synchronize()` is called manually in the `restore` interceptor on iOS (native and bridges), and for purchases made outside the interceptor (custom sell screen, BYOS). Dismissal uses the correct platform API.
7. User identity (`userLogin`) and attributes are set before audience-dependent presentation loading.
8. Deeplinks / campaigns use the correct readiness and handling API for the platform.
9. Programmatic purchases use exact platform APIs, never invented `purchase(planId)` forms.
10. Any uncertain signature is checked in the platform reference before answering.
