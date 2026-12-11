export {}

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const yaml = require('js-yaml')
const workflow = yaml.load(fs.readFileSync(path.join(__dirname, '../../.github/workflows/ci.yml'), 'utf8'))
const requiredChecks = require('../../scripts/branch-protection.json').required_status_checks.contexts

describe('public repository CI runner policy', () => {
  function jobsNamed(name: string) {
    const files = ['ci.yml', 'dependency-review.yml']
    return files.flatMap((file) => {
      const doc = yaml.load(fs.readFileSync(path.join(__dirname, '../../.github/workflows', file), 'utf8'))
      return Object.values(doc.jobs)
    }).filter((job: any) => job.name === name) as any[]
  }

  test.each(requiredChecks)('%s runs directly on hosted infrastructure', (name: string) => {
    const jobs = jobsNamed(name)
    expect(jobs).toHaveLength(1)
    expect(jobs[0]['runs-on']).toBe('ubuntu-latest')
    expect(jobs[0].needs).toBeUndefined()
    expect(jobs[0].if).toBeUndefined()
  })

  test('all CI jobs stay hosted without PR-controlled runner selection', () => {
    const names = Object.values(workflow.jobs).map((job: any) => job.name)
    expect([...requiredChecks].sort()).toEqual([...names, 'Dependency Review'].sort())
    expect(requiredChecks).not.toContain('Security Audit')
    for (const job of Object.values(workflow.jobs) as any[]) {
      expect(job['runs-on']).toBe('ubuntu-latest')
    }
    expect(JSON.stringify(workflow)).not.toMatch(/OPTIPLEX_CI_ENABLED|optiplex-ci|runner-routing/)
  })

  test('all existing PR activities run the hosted checks', () => {
    expect(workflow.on.pull_request.branches).toEqual(['main'])
    expect(workflow.on.pull_request.types).toEqual(['opened', 'reopened', 'synchronize', 'ready_for_review'])
  })

  test('main pushes also remain hosted until external trust controls exist', () => {
    expect(workflow.on.push.branches).toEqual(['main'])
    for (const job of Object.values(workflow.jobs) as any[]) {
      expect(job['runs-on']).toBe('ubuntu-latest')
    }
  })

  test.each(['dependency-review.yml', 'dependabot-auto-merge.yml', 'dependency-audit-fix.yml'])('%s retains hosted execution for every job', (file: string) => {
    const hosted = yaml.load(fs.readFileSync(path.join(__dirname, '../../.github/workflows', file), 'utf8'))
    for (const job of Object.values(hosted.jobs) as any[]) {
      expect(job['runs-on']).toBe('ubuntu-latest')
    }
  })
})


describe('CI setup budget and browser-cache policy', () => {
  const limits: Record<string, number> = {
    'jest-tests': 10, 'playwright-tests': 15, typecheck: 10, build: 15,
  }

  test.each(Object.entries(limits))('%s has a bounded job and setup steps', (name, limit) => {
    const job = workflow.jobs[name]
    expect(Number.isInteger(job['timeout-minutes'])).toBe(true)
    expect(job['timeout-minutes']).toBeGreaterThan(0)
    expect(job['timeout-minutes']).toBeLessThanOrEqual(limit)
    for (const step of job.steps) {
      const action = step.uses || ''
      const command = step.run || ''
      let cap: number | undefined
      if (command.includes('pnpm install ') || command.includes('playwright install')) cap = 5
      else if (/^(pnpm\/action-setup|actions\/setup-node)@/.test(action)) cap = 3
      else if (action.startsWith('actions/cache@')) cap = 2
      if (cap !== undefined) {
        expect(Number.isInteger(step['timeout-minutes'])).toBe(true)
        expect(step['timeout-minutes']).toBeGreaterThan(0)
        expect(step['timeout-minutes']).toBeLessThanOrEqual(cap)
        expect(step['continue-on-error']).not.toBe(true)
      }
      if (command.includes('pnpm install ')) {
        expect(command).toBe('pnpm install --frozen-lockfile --prefer-offline')
      }
    }
  })

  test('playwright runs in the official image that matches the locked browser build', () => {
    const lock = yaml.load(fs.readFileSync(path.join(__dirname, '../../pnpm-lock.yaml'), 'utf8'))
    const version = lock.importers['.'].devDependencies['@playwright/test'].version
    expect(version).toMatch(/^\d+\.\d+\.\d+$/)
    const job = workflow.jobs['playwright-tests']
    // Firefox and WebKit system libraries on ubuntu 26.04 are the GStreamer
    // and ffmpeg stack. The runner apt mirror stalls while fetching them, so
    // the tests run in the image that already contains that stack and the browsers.
    // The tag is computed from the lockfile in this job. A predecessor job would
    // make this required check depend on another job, and GitHub treats a skipped
    // required check as success.
    expect(job.container).toBeUndefined()
    expect(job.needs).toBeUndefined()
    expect(job.if).toBeUndefined()
    expect(job['runs-on']).toBe('ubuntu-latest')
    expect(job.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD).toBe('1')
    const checkout = job.steps.find((step: any) => step.name === 'Checkout code')
    expect(checkout.with['persist-credentials']).toBe(false)
    const resolve = job.steps.find((step: any) => step.name === 'Resolve Playwright image')
    expect(resolve['timeout-minutes']).toBe(2)
    expect(resolve['continue-on-error']).not.toBe(true)
    const commands = job.steps.map((step: any) => step.run || '').join('\n')
    expect(commands).toContain('mcr.microsoft.com/playwright:v${version}-noble')
    expect(commands).toContain('--user 1001')
    expect(commands).toContain('--shm-size=2g')
    expect(commands).not.toContain('playwright install')
    expect(commands).not.toContain('docker.sock')
    expect(commands).not.toContain('--privileged')
    expect(commands).not.toContain('GITHUB_TOKEN')
    expect(job.steps.some((step: any) => step.with?.path === '~/.cache/ms-playwright')).toBe(false)
    const projects = fs.readFileSync(path.join(__dirname, '../../playwright.config.ts'), 'utf8')
    for (const name of ['chromium', 'firefox', 'webkit', 'Mobile Chrome', 'Mobile Safari']) {
      expect(projects).toContain(`name: '${name}'`)
    }
  })

  function runResolve(lockText: string, httpCode = '200', fail = false) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-image-'))
    const bin = path.join(cwd, 'bin')
    const envFile = path.join(cwd, 'github.env')
    const log = path.join(cwd, 'curl.log')
    fs.mkdirSync(bin)
    // The workflow calls curl. Jest must not depend on mcr.microsoft.com.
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
    const step = workflow.jobs['playwright-tests'].steps.find((item: any) => item.name === 'Resolve Playwright image')
    const result = spawnSync('bash', ['-c', step.run], {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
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
    const lockPath = path.join(__dirname, '../../pnpm-lock.yaml')
    const lock = yaml.load(fs.readFileSync(lockPath, 'utf8'))
    const version = lock.importers['.'].devDependencies['@playwright/test'].version
    const result = runResolve(fs.readFileSync(lockPath, 'utf8'), '200')
    expect(result.status).toBe(0)
    expect(result.saved).toBe(`PLAYWRIGHT_VERSION=${version}\n`)
    expect(result.stdout).toContain(`Using Playwright image mcr.microsoft.com/playwright:v${version}-noble`)
    expect(result.calls).toContain(`https://mcr.microsoft.com/v2/playwright/manifests/v${version}-noble`)
  })

  test('the resolver strips a peer suffix and still requires the published image', () => {
    const result = runResolve(lockWithVersion('1.65.2(@playwright/test@1.65.2)'), '200')
    expect(result.status).toBe(0)
    expect(result.saved).toBe('PLAYWRIGHT_VERSION=1.65.2\n')
    expect(result.calls).toContain('https://mcr.microsoft.com/v2/playwright/manifests/v1.65.2-noble')
  })

  test('the resolver fails when the noble image is not published', () => {
    const result = runResolve(lockWithVersion('9.9.9'), '404')
    expect(result.status).not.toBe(0)
    expect(`${result.stdout}\n${result.stderr}`).toContain('Playwright image mcr.microsoft.com/playwright:v9.9.9-noble does not exist')
    expect(result.saved).not.toContain('PLAYWRIGHT_VERSION=')
    expect(result.calls).toContain('https://mcr.microsoft.com/v2/playwright/manifests/v9.9.9-noble')
  })

  test('the resolver fails when the registry request fails', () => {
    const result = runResolve(lockWithVersion('1.65.2'), '200', true)
    expect(result.status).not.toBe(0)
    expect(`${result.stdout}\n${result.stderr}`).toContain('the registry request failed')
    expect(result.saved).not.toContain('PLAYWRIGHT_VERSION=')
    expect(result.calls).toContain('https://mcr.microsoft.com/v2/playwright/manifests/v1.65.2-noble')
  })

  test('the resolver rejects a version that is not a stable release', () => {
    const marker = path.join(os.tmpdir(), `pw-pwned-${process.pid}`)
    fs.rmSync(marker, { force: true })
    const result = runResolve(lockWithVersion(`1.2.3;$(touch ${marker})`), '200')
    expect(result.status).not.toBe(0)
    expect(fs.existsSync(marker)).toBe(false)
    expect(result.saved).not.toContain('PLAYWRIGHT_VERSION=')
    expect(result.calls).toBe('')
    expect(`${result.stdout}\n${result.stderr}`).toContain('not a stable X.Y.Z release')
    fs.rmSync(marker, { force: true })
  })
})
