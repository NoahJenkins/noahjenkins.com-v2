import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseYaml } from './yaml.ts'
const workflow = parseYaml(fs.readFileSync(path.join(import.meta.dirname, '../../.github/workflows/ci.yml'), 'utf8'))
const requiredChecks: string[] = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '../../scripts/branch-protection.json'), 'utf8')
).required_status_checks.contexts

describe('public repository CI runner policy', () => {
  function jobsNamed(name: string) {
    const files = ['ci.yml', 'dependency-review.yml']
    return files.flatMap((file) => {
      const doc = parseYaml(fs.readFileSync(path.join(import.meta.dirname, '../../.github/workflows', file), 'utf8'))
      return Object.values(doc.jobs)
    }).filter((job: any) => job.name === name) as any[]
  }

  for (const name of requiredChecks) {
    test(`${name} is one job that nothing can skip`, () => {
      const jobs = jobsNamed(name)
      assert.equal(jobs.length, 1)
      // GitHub treats a skipped required check as success, so nothing may skip it.
      assert.equal(jobs[0].if, jobs[0].needs === undefined ? undefined : '${{ always() }}')
    })
  }

  test('every CI job is a required check, or a required check fails with it', () => {
    const { 'playwright-browsers': browsers, ...others } = workflow.jobs
    const names = Object.values(others).map((job: any) => job.name)
    assert.deepEqual([...requiredChecks].sort(), [...names, 'Dependency Review'].sort())
    assert.equal(browsers.if, undefined)
    const required = workflow.jobs['playwright-tests']
    assert.equal(required.needs, 'playwright-browsers')
    const [step] = required.steps
    assert.equal(step.env.RESULT, '${{ needs.playwright-browsers.result }}')
    for (const result of ['success', 'failure', 'cancelled', 'skipped', '']) {
      const { status } = spawnSync('bash', ['-e', '-c', step.run], { env: { ...process.env, RESULT: result } })
      assert.equal(status === 0, result === 'success', result)
    }
  })

  // The repair workflow reads the log of each failed check in this list. The log of
  // "Playwright Tests" names no failed test, so the list has the browser jobs instead.
  test('the repair policy waits for every check, and for each browser job', () => {
    const policy = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../.github/pr-repair.json'), 'utf8'))
    const browsers = workflow.jobs['playwright-browsers'].strategy.matrix.include.map((entry: any) => `Playwright (${entry.browser})`)
    const others = requiredChecks.filter((name) => name !== 'Playwright Tests')
    assert.deepEqual([...policy.ci.requiredChecks].sort(), [...others, ...browsers].sort())
  })

  test('the browser jobs together run every Playwright project once', () => {
    const config = fs.readFileSync(path.join(import.meta.dirname, '../../playwright.config.ts'), 'utf8')
    const projects = [...config.matchAll(/^ {6}name: '(.+)'/gm)].map((match) => match[1])
    const run = workflow.jobs['playwright-browsers'].strategy.matrix.include
      .flatMap((entry: any) => [...entry.projects.matchAll(/--project=(?:"([^"]+)"|(\S+))/g)].map((match) => match[1] ?? match[2]))
    assert.ok(projects.length > 0)
    assert.deepEqual(run.sort(), projects.sort())
  })

  test('the checks run for every pull request activity and for pushes to main', () => {
    assert.deepEqual(workflow.on.pull_request.branches, ['main'])
    assert.deepEqual(workflow.on.pull_request.types, ['opened', 'reopened', 'synchronize', 'ready_for_review'])
    assert.deepEqual(workflow.on.push.branches, ['main'])
  })

  test('every job runs on a hosted runner', () => {
    for (const file of ['ci.yml', 'dependency-review.yml', 'dependabot-auto-merge.yml', 'dependency-audit-fix.yml']) {
      const { jobs } = parseYaml(fs.readFileSync(path.join(import.meta.dirname, '../../.github/workflows', file), 'utf8'))
      for (const [name, job] of Object.entries<any>(jobs)) assert.equal(job['runs-on'], 'ubuntu-latest', `${file}: ${name}`)
    }
  })
})

describe('CI setup budget and browser-cache policy', () => {
  const limits: Record<string, number> = {
    'unit-tests': 10, 'playwright-tests': 15, 'playwright-browsers': 15, typecheck: 10, build: 15,
  }

  for (const [name, limit] of Object.entries(limits)) {
    test(`${name} has a bounded job and setup steps`, () => {
      const job = workflow.jobs[name]
      assert.equal(Number.isInteger(job['timeout-minutes']), true)
      assert.ok(job['timeout-minutes'] > 0)
      assert.ok(job['timeout-minutes'] <= limit)
      for (const step of job.steps) {
        const action = step.uses || ''
        const command = step.run || ''
        let cap: number | undefined
        if (command.includes('pnpm install ') || command.includes('playwright install')) cap = 5
        else if (/^(pnpm\/action-setup|actions\/setup-node)@/.test(action)) cap = 3
        else if (action.startsWith('actions/cache@')) cap = 2
        if (cap !== undefined) {
          assert.equal(Number.isInteger(step['timeout-minutes']), true)
          assert.ok(step['timeout-minutes'] > 0)
          assert.ok(step['timeout-minutes'] <= cap)
          assert.notEqual(step['continue-on-error'], true)
        }
        if (command.includes('pnpm install ')) {
          assert.equal(command, 'pnpm install --frozen-lockfile --prefer-offline')
        }
      }
    })
  }

  test('playwright runs in the official image that matches the locked browser build', () => {
    const lock = parseYaml(fs.readFileSync(path.join(import.meta.dirname, '../../pnpm-lock.yaml'), 'utf8'))
    const version = lock.importers['.'].devDependencies['@playwright/test'].version
    assert.match(version, /^\d+\.\d+\.\d+$/)
    const job = workflow.jobs['playwright-browsers']
    // Firefox and WebKit system libraries on ubuntu 26.04 are the GStreamer
    // and ffmpeg stack. The runner apt mirror stalls while fetching them, so
    // the tests run in the image that already contains that stack and the browsers.
    // The tag is computed from the lockfile in this job.
    assert.equal(job.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD, '1')
    const checkout = job.steps.find((step: any) => step.name === 'Checkout code')
    assert.equal(checkout.with['persist-credentials'], false)
    const resolve = job.steps.find((step: any) => step.name === 'Resolve Playwright image')
    assert.equal(resolve['timeout-minutes'], 2)
    assert.notEqual(resolve['continue-on-error'], true)
    const commands = job.steps.map((step: any) => step.run || '').join('\n')
    assert.ok(commands.includes('mcr.microsoft.com/playwright:v${version}-noble'))
    assert.ok(commands.includes('--user 1001'))
    assert.ok(commands.includes('--shm-size=2g'))
    assert.ok(!commands.includes('playwright install'))
    assert.ok(!commands.includes('docker.sock'))
    assert.ok(!commands.includes('--privileged'))
    assert.ok(!commands.includes('GITHUB_TOKEN'))
    const projects = fs.readFileSync(path.join(import.meta.dirname, '../../playwright.config.ts'), 'utf8')
    for (const name of ['chromium', 'firefox', 'webkit', 'Mobile Chrome', 'Mobile Safari']) {
      assert.ok(projects.includes(`name: '${name}'`))
    }
  })

  function runResolve(lockText: string, httpCode = '200', fail = false) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-image-'))
    const bin = path.join(cwd, 'bin')
    const envFile = path.join(cwd, 'github.env')
    const log = path.join(cwd, 'curl.log')
    fs.mkdirSync(bin)
    // The workflow calls curl. The tests must not depend on mcr.microsoft.com.
    fs.writeFileSync(path.join(bin, 'curl'), `#!/bin/bash
printf '%s\\n' "$*" >> "$CURL_LOG"
if [ "\${CURL_FAIL:-}" = "1" ]; then
  echo "curl: network down" >&2
  exit 7
fi
printf '%s' "\${CURL_HTTP_CODE:-200}"
`, { mode: 0o755 })
    fs.writeFileSync(path.join(cwd, 'pnpm-lock.yaml'), lockText)
    fs.writeFileSync(envFile, '')
    const step = workflow.jobs['playwright-browsers'].steps.find((item: any) => item.name === 'Resolve Playwright image')
    const result = spawnSync('bash', ['-c', step.run], {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env['PATH']}`,
        GITHUB_ENV: envFile,
        CURL_LOG: log,
        CURL_HTTP_CODE: httpCode,
        CURL_FAIL: fail ? '1' : '',
      },
      encoding: 'utf8',
    })
    const saved = fs.readFileSync(envFile, 'utf8')
    const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : ''
    fs.rmSync(cwd, { recursive: true, force: true })
    return { status: result.status, stdout: result.stdout || '', stderr: result.stderr || '', saved, calls }
  }

  function lockWithVersion(version: string) {
    return [
      'importers:',
      '',
      '  .:',
      '    devDependencies:',
      "      '@playwright/test':",
      '        specifier: ^1.2.3',
      `        version: ${version}`,
      '',
    ].join('\n')
  }

  test('the resolver selects the noble image for the locked version', () => {
    const lockPath = path.join(import.meta.dirname, '../../pnpm-lock.yaml')
    const lock = parseYaml(fs.readFileSync(lockPath, 'utf8'))
    const version = lock.importers['.'].devDependencies['@playwright/test'].version
    const result = runResolve(fs.readFileSync(lockPath, 'utf8'), '200')
    assert.equal(result.status, 0)
    assert.equal(result.saved, `PLAYWRIGHT_VERSION=${version}\n`)
    assert.ok(result.stdout.includes(`Using Playwright image mcr.microsoft.com/playwright:v${version}-noble`))
    assert.ok(result.calls.includes(`https://mcr.microsoft.com/v2/playwright/manifests/v${version}-noble`))
  })

  test('the resolver strips a peer suffix and still requires the published image', () => {
    const result = runResolve(lockWithVersion('1.65.2(@playwright/test@1.65.2)'), '200')
    assert.equal(result.status, 0)
    assert.equal(result.saved, 'PLAYWRIGHT_VERSION=1.65.2\n')
    assert.ok(result.calls.includes('https://mcr.microsoft.com/v2/playwright/manifests/v1.65.2-noble'))
  })

  test('the resolver fails when the noble image is not published', () => {
    const result = runResolve(lockWithVersion('9.9.9'), '404')
    assert.notEqual(result.status, 0)
    assert.ok(`${result.stdout}\n${result.stderr}`.includes('Playwright image mcr.microsoft.com/playwright:v9.9.9-noble does not exist'))
    assert.ok(!result.saved.includes('PLAYWRIGHT_VERSION='))
    assert.ok(result.calls.includes('https://mcr.microsoft.com/v2/playwright/manifests/v9.9.9-noble'))
  })

  test('the resolver fails when the registry request fails', () => {
    const result = runResolve(lockWithVersion('1.65.2'), '200', true)
    assert.notEqual(result.status, 0)
    assert.ok(`${result.stdout}\n${result.stderr}`.includes('the registry request failed'))
    assert.ok(!result.saved.includes('PLAYWRIGHT_VERSION='))
    assert.ok(result.calls.includes('https://mcr.microsoft.com/v2/playwright/manifests/v1.65.2-noble'))
  })

  test('the resolver rejects a version that is not a stable release', () => {
    const marker = path.join(os.tmpdir(), `pw-pwned-${process.pid}`)
    fs.rmSync(marker, { force: true })
    const result = runResolve(lockWithVersion(`1.2.3;$(touch ${marker})`), '200')
    assert.notEqual(result.status, 0)
    assert.equal(fs.existsSync(marker), false)
    assert.ok(!result.saved.includes('PLAYWRIGHT_VERSION='))
    assert.equal(result.calls, '')
    assert.ok(`${result.stdout}\n${result.stderr}`.includes('not a stable X.Y.Z release'))
    fs.rmSync(marker, { force: true })
  })
})
