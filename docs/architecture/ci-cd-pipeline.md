# CI/CD Pipeline

## Overview
This repository uses two GitHub Actions workflows for validation:

- `.github/workflows/ci.yml` named **CI** for application validation
- `.github/workflows/dependency-review.yml` named **Dependency Review** for pull request dependency-diff scanning

- **Triggers**
  - `push` to `main`
  - `pull_request` targeting `main`
- **Execution model**
  - Independent jobs run on `ubuntu-latest` in **CI**: `unit-tests`, `typecheck`, `build`, and three `playwright-browsers` jobs (Chromium, Firefox, WebKit)
  - `playwright-tests` is the required check for the browser jobs. It always runs, and fails unless all three passed
  - Workflow-level concurrency cancels in-progress runs for the same ref:
    - `group: ${{ github.workflow }}-${{ github.ref }}`
    - `cancel-in-progress: true`
- **Security baseline**
  - Minimal permissions in the main `CI` workflow:
    - `contents: read`
    - The browser jobs also have `checks: read` and `pull-requests: read`, to find a passed run of the same files
  - Workflow action references are pinned to full commit SHAs

## Deferred Dell CI migration

All application jobs remain directly on `ubuntu-latest` for both PRs and
main pushes. No runner-selection job, self-hosted label, or activation variable
is used. The runner policy tests verify hosted execution and independent required
checks in the executable workflow.

PR #288 proposed opt-in disposable Dell runners. The proposal is deferred:
`pull_request` executes proposed workflow YAML, so a fork can replace a routing
condition or name a self-hosted runner directly. An in-workflow repository check
or a false activation flag is not a runner authorization boundary. At review on
October 20, 2026, the repository had zero registered self-hosted runners.

Before a future migration, enforce trusted workflow/ref access outside
PR-controlled YAML and demonstrate that a fork proposing a direct self-hosted
`runs-on` cannot obtain a runner. Review runner-group restrictions or another
infrastructure-enforced boundary before registration; workflow conditions alone
are insufficient. Keep PR checks hosted. Disposable workers, isolated networks,
no host credentials/mounts, bounded resources, disk disposal, and verified
artifacts remain additional prerequisites, not substitutes for authorization.
See [GitHub's secure-use guidance](https://docs.github.com/en/actions/reference/security/secure-use).

The original draft design and branch `ci/portfolio-dell-routing` remain retained
for a separately reviewed migration.

## Install Limits and Caches

- Unit test and TypeScript jobs stop after 10 minutes. Build and Playwright browser jobs stop after 15 minutes. Dependency Review stops after 5 minutes.
- Each package install stops after 5 minutes; Node/pnpm setup after 3 minutes. Setup failures fail the job. Do not retry timed-out setup automatically or raise its limit to obtain a green result.
- Nothing is cached. The unit tests and the build import no npm package, so those jobs install nothing. The type check and Playwright jobs download the six packages in the lockfile with a frozen install, which takes less time than restoring a pnpm store.
- Playwright runs on `ubuntu-latest`. The job reads the `@playwright/test` version locked for the root devDependency in `pnpm-lock.yaml` and runs the tests in `mcr.microsoft.com/playwright:v<that version>-noble` as uid 1001, with a 2 GB `/dev/shm`. The image already contains the system libraries and browser builds for that version, so the job does not apt-install them and does not download browsers. A missing noble tag fails the job. Chromium runs every test. Firefox, WebKit, Mobile Chrome, and Mobile Safari run the tests that are tagged for them (see `test/README.md`).
- On a push to `main`, the Playwright job skips the tests when the merged commit has the same git tree as the head of its pull request and `Playwright Tests` passed there. It runs them in every other case, including an API error.

## Pipeline Stages

### 1) Test Stage

#### Job: `unit-tests` (Unit Tests)
Purpose: unit/integration validation with Node's built-in test runner.

Steps:
1. Checkout
2. Setup Node.js 24
3. Run tests: `node --run test`, with no install

#### Jobs: `playwright-browsers` (Playwright (Chromium), (Firefox) and (WebKit))
Purpose: end-to-end UI validation and artifact retention. `playwright-tests` (Playwright Tests) only checks that all three passed.

Steps in each browser job:
1. Checkout without persisting credentials (the workspace is mounted into the test container)
2. Read the locked `@playwright/test` version from `pnpm-lock.yaml` and require registry HTTP 200 for `mcr.microsoft.com/playwright:v<version>-noble`
3. Setup Node.js 24
4. Setup pnpm
5. Install dependencies with a frozen lockfile
6. Run `pnpm test:ui` in that image as uid 1001 with a 2 GB `/dev/shm`, mounting the workspace and the Node 24 prefix
7. Always upload artifacts:
   - `playwright-report/` as `playwright-report-<browser>`
   - `test-results/` as `playwright-test-results-<browser>`
   - retention: 30 days

### 2) Quality/Security Stage

#### Job: `typecheck` (TypeScript Check)
Purpose: static type validation.

Steps:
1. Checkout
2. Setup Node.js 24
3. Setup pnpm
4. Install dependencies with a frozen lockfile
5. Run typecheck: `pnpm exec tsc --noEmit`

Security/quality controls present in workflow:
- Principle of least privilege via read-only GitHub token permissions
- Deterministic frozen-lockfile installs; failure stops validation without a fallback install
- Concurrency cancellation reduces stale validations

### 3) Build Stage

#### Job: `build` (Build Check)
Purpose: verify production build can be produced.

Steps:
1. Checkout
2. Setup Node.js 24
3. Build app: `node --run build`, with no install

### 4) Vercel Deployment Stage

The GitHub Actions workflow validates the application. Vercel's Git integration creates preview deployments for pull requests and production deployments for `main` outside that workflow.

`git.deploymentEnabled` in `vercel.json` turns previews off for `ci/**` and `dependabot/**` branches. Vercel's free plan allows 100 deployments a day across all of the account's sites, and these branches do not change the site: Dependabot updates only GitHub Actions and the test and type tools. Their pull requests have no Vercel check. No required check depends on Vercel, and the Build Check job still builds them. The merge to `main` deploys as usual.

`vercel.json` turns the framework preset off, skips the dependency install and runs `scripts/build.ts`. That script writes the [Build Output API](https://vercel.com/docs/build-output-api/v3) format: static files, routes and one function (`/about`). These settings override the dashboard.

Use Node.js `24.x` across `package.json` (`engines.node`), `.nvmrc`, every CI job that sets up Node.js, and the Vercel project setting. Vercel uses the `package.json` engine setting ahead of the project setting. Changing the dashboard setting alone does not override an unsupported version in the manifest. [Vercel Node.js version documentation](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

Vercel stopped accepting new Node.js 20 builds and functions on October 1, 2026. Existing deployments can continue to serve traffic while new previews fail. [Vercel deprecation notice](https://vercel.com/changelog/node-js-20-is-being-deprecated)

The runtime decision is recorded in [ADR 0009](../adr/0009-adopt-nodejs-24.md). Dependabot grouping remains as defined in ADR 0008. Dependabot repair is described in [pr-repair](../pr-repair.md); ADRs 0010 and 0011 are superseded.

### 4a) Dependency Review Workflow

This repository includes a dedicated workflow (`.github/workflows/dependency-review.yml`) named **Dependency Review**.

- **Trigger**
  - `pull_request` targeting `main`
- **Permissions**
  - `contents: read`
- **Actions**
  - Runs `actions/dependency-review-action`
  - Fails when a pull request introduces new `high` or `critical` vulnerabilities
  - License checks are disabled because the repository does not maintain a license policy

This check is required by the branch protection on `main`.

### 4b) Dependency Audit Fix Workflow

`.github/workflows/dependency-audit-fix.yml` (**Dependency audit fix**) opens a pull request when `pnpm audit --fix` can resolve an advisory that Dependabot security updates cannot. This occurs when a parent package pins a vulnerable range of a transitive dependency.

- **Trigger**
  - `schedule` (Monday 16:00 UTC) and `workflow_dispatch`, on `main` only
- **Actions**
  - Runs `pnpm audit --fix`, which adds a ranged override to `pnpm-workspace.yaml`
  - Updates `pnpm-lock.yaml` and fails if any other file changed
  - Opens or updates the `dependency-audit-fix` branch and pull request with the controller App token, then enables squash auto-merge
- **Authority**
  - Runs in the `dependabot-controller` environment on `ubuntu-latest`. The job `GITHUB_TOKEN` is read-only.
  - Has no `GITHUB_TOKEN` fallback. A pull request from that token starts no `pull_request` workflows, so Dependency Review could not pass.

### 5) Dependabot Update Creation

`.github/dependabot.yml` separates routine version updates from security updates for both supported ecosystems.

- **npm version updates**
  - Run weekly.
  - Put all eligible patch and minor updates in one catch-all routine group.
  - Leave major updates outside that group so they can be evaluated as standalone pull requests.
  - Ignore TypeScript major updates: version 7 installs 22 packages, version 6 installs one ([ADR 0012](../adr/0012-build-the-site-without-npm-packages.md)).
- **GitHub Actions version updates**
  - Run weekly.
  - Put all eligible patch and minor updates in one catch-all routine group.
  - Leave major updates outside that group.
- **Security updates**
  - Use separate npm and GitHub Actions groups with `applies-to: security-updates`.
  - Remain event-driven by Dependabot security alerts instead of waiting for the weekly version-update schedule.
- **Triage**
  - Do not assign a routine reviewer or assignee.
  - Use ecosystem and automation labels to identify the pull request type.

### 6) Dependabot auto-merge and pr-repair

`.github/workflows/dependabot-auto-merge.yml` reads Dependabot metadata (no checkout) and enables native squash auto-merge for patch, minor, GitHub Actions, and security updates. Other updates get the `needs-review` label. GitHub merges once the required checks pass. This needs the repository setting **Allow auto-merge**; without it, the workflow cannot queue a merge.

`.github/workflows/pr-repair.yml` is a thin caller of the shared `NoahJenkins/.github/pr-repair` action. It runs for failed CI on `dependabot/**` branches and finished CI on its `pr-repair/**` replacements, plus one daily sweep, and does nothing unless `PR_REPAIR_ENABLED=true`. See [pr-repair](../pr-repair.md). The earlier controller, OpenCode, and Copilot worker scripts were removed; ADRs 0010 and 0011 are superseded.

## Repository Security Settings

- **Dependabot security updates** are enabled at the repository level so GitHub can open automated remediation PRs. An alert closes by itself when `main` has the fix. Do not dismiss an alert to make it look fixed
- **Code scanning** uses GitHub's CodeQL default setup
- **Secret scanning** and **push protection** are enabled at the repository level
- **GitHub Actions SHA pinning required** is enabled at the repository level

## Deployment Environments
Ordinary CI in `.github/workflows/ci.yml` has no credential environment. `pr-repair` and `Dependency audit fix` use `dependabot-controller` (App private key) and `dependabot-dispatch` (inference key).

Both environments accept deployments from the branch `main` only, have no tag rules, and do not let administrators bypass them. This keeps their keys away from workflow changes in a pull request. Do not copy the keys into repository or organization secrets, because every workflow could then read them.

Vercel preview and production deployments are handled by the Git integration outside this workflow.

## Required Secrets / Environment Names

### Secrets (names only)
- **None explicitly required by `ci.yml`**
- `dependabot-controller` environment only: `DEPENDABOT_CONTROLLER_PRIVATE_KEY` (also used by Dependency audit fix)
- `dependabot-dispatch` environment only: `AI_GATEWAY_API_KEY` (pr-repair inference)
- Optional: `DEPENDABOT_AUTOMERGE_TOKEN` (pr-repair approver account; see [pr-repair](../pr-repair.md))

### Environment variables (names only)
- `DEPENDABOT_CONTROLLER_APP_ID`, `PR_REPAIR_ENABLED` (must be exactly `true` to enable pr-repair)

## Troubleshooting

### Dependency installation failures
- Symptom: `pnpm install --frozen-lockfile` fails.
- Action: regenerate and commit lockfile locally if drift is unintended.

### Playwright failures in CI
- Symptom: UI tests fail only in GitHub Actions.
- Action:
  - Inspect the uploaded `playwright-report-<browser>` and `playwright-test-results-<browser>` artifacts
  - Reproduce locally with `pnpm test:ui`
  - The job selects `mcr.microsoft.com/playwright:v<locked version>-noble` from `pnpm-lock.yaml` and fails if that manifest is not published. It does not run `playwright install-deps`.

## Maintenance

- Keep action versions current (`checkout`, `setup-node`, `upload-artifact`, `pnpm/action-setup`).
- Update pinned workflow SHAs when upstream action releases are adopted.
- Periodically review:
  - Node version pin (`24`)
  - artifact retention duration (currently 30 days)
  - workflow permissions for least privilege
