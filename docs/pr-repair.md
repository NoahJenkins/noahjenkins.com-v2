# pr-repair

`.github/workflows/pr-repair.yml` calls the shared controller
[`NoahJenkins/.github/pr-repair`](https://github.com/NoahJenkins/.github/tree/main/pr-repair)
at a pinned commit. Repository policy is `.github/pr-repair.json` on `main`;
pull requests cannot change it for themselves.

## What it does here

- Triggers: failed `CI` runs on `dependabot/**` branches, finished `CI` runs on its own `pr-repair/**` replacement branches, a daily sweep, manual dispatch, and a self-test when its own files change. Anything else is skipped before any job starts.
- Scope: every npm update, including semver majors, and GitHub Actions updates. `securityMajors` still allows a security major if an ecosystem is later narrowed to non-major.
- A failing eligible update gets a bounded repair (3 per update, 3 reviews, 4 model tasks a day, 40 model tasks in any 30 days). Candidate checks run in credential-free containers first. The controller App then publishes a replacement PR on `pr-repair/<number>`.
- The replacement needs the required checks, an independent review of its exact head, and a Codex pass on that head (`review.requireCodex`). Then native auto-merge is queued with `expectedHeadOid`, and only while the latest Production deployment succeeded. The original closes after the replacement merges, if its head did not move.
- Originals: pr-repair merges a green semver-major npm update after its own independent review (`review.originals` is `major`). Patch, minor, GitHub Actions, and security updates stay on `dependabot-auto-merge.yml`. With `review.requireCodex` true, that green major stays at `waiting-review` until Codex passes on that exact head.
- Repair may edit application source (`app/**`, `components/**`, `lib/**`, `test/**`), `package.json`, and the root framework configs (`next.config.*`, `tailwind.config.*`, `postcss.config.*`, `tsconfig*.json`, `eslint.config.*`, `jest.config.*`, `jest.setup.*`, `playwright.config.*`). v1.4.0 still refuses edits under `**/test/**` and `**/*.test.*` / `**/*.spec.*`, and never under `.github/**`. `@playwright/test` image bumps stay in CI, which derives the Playwright image from the lockfile.
- Human pull requests are never repaired, approved, resolved, or merged.

Every Dependabot PR shows one state on its `pr-repair` check and on the
`pr-repair status` issue. Possible states include `missing-configuration`,
`unsupported-scope`, `exhausted`, `conflict`, `production-paused`, and
`queued-merge`.

## Credentials

Plan and publish use the `noah-portfolio-dependabot` App (`DEPENDABOT_CONTROLLER_APP_ID`, private key in the `dependabot-controller` environment). Plan also receives `DEPENDABOT_AUTOMERGE_TOKEN` when that secret exists. v1.6.0 treats an empty approver token as optional: the plan job still succeeds. Without it, pr-repair does not ask Dependabot to rebase; the App updates a behind major once per head. When `review.requireCodex` is true, Codex is required on a replacement and on a green major original that pr-repair merges. The request uses the approver token when present and the App token otherwise. Codex answers only the approver account, so a missing token leaves that pull request at `waiting-review` (or `needs-human` if Codex reports an error) until Codex passes on that exact head. It is not queued for merge before that pass. Inference uses only `AI_GATEWAY_API_KEY` from the `dependabot-dispatch` environment. Prepare and validate use a read-only `GITHUB_TOKEN`. No secret reaches candidate code.

## Model

Vercel AI Gateway: `openai/gpt-6-luna` repairs and `deepseek/deepseek-v4-flash` reviews, so a different model family checks every repair. There is no fallback model or provider. A missing `AI_GATEWAY_API_KEY` pauses paid work and reserves nothing.

## Activation

1. Merge this workflow and policy. Until step 2 it only reports status.
2. Set the repository variable `PR_REPAIR_ENABLED=true`.
3. The unused `DEPENDABOT_AUTOMATION_ENABLED`/`DEPENDABOT_AGENT_ENABLED` variables do not affect pr-repair; the old controller scripts were deleted.

Rollback: delete `PR_REPAIR_ENABLED`.
