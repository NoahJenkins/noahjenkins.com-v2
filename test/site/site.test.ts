/** Builds the site into a temporary folder, serves it, and checks what visitors get. */
import assert from 'node:assert/strict'
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import type { ServerResponse } from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it, mock } from 'node:test'
import { getBlogPosts } from '../../src/lib/blog.ts'

const ROOT = path.join(import.meta.dirname, '../..')
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'))
const posts = getBlogPosts()
const PAGES = [
  '/', '/about', '/blog', '/projects', '/voices', '/terminal', '/tools/css-generator', '/connections',
  ...posts.map(({ slug }) => `/blog/${slug}`),
]
// The build must not depend on GitHub, so it runs without a network.
const OFFLINE = 'data:text/javascript,globalThis.fetch=async()=>{throw new Error("offline")}'

function runBuild(directory: string, env: Record<string, string> = {}) {
  return spawnSync(process.execPath, ['--import', OFFLINE, 'scripts/build.ts'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, VERCEL: '', ...env, OUTPUT_DIR: directory },
  })
}

let server: ChildProcess
let base = ''
const html = new Map<string, string>()

/** Does not follow redirects, and sends the path exactly as written. */
const get = (target: string, headers: Record<string, string> = {}) => fetch(base + target, { redirect: 'manual', headers })

before(async () => {
  const build = runBuild(output)
  assert.equal(build.status, 0, build.stderr)
  const port = await new Promise<number>((resolve) => {
    const probe = net.createServer().listen(0, () => {
      const { port } = probe.address() as net.AddressInfo
      probe.close(() => resolve(port))
    })
  })
  base = `http://localhost:${port}`
  server = spawn(process.execPath, ['scripts/serve.ts'], {
    cwd: ROOT,
    env: { ...process.env, OUTPUT_DIR: output, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await new Promise((resolve) => server.stdout!.once('data', resolve))
  for (const page of [...PAGES, '/not-a-page']) html.set(page, await (await get(page)).text())
})

after(() => {
  server?.kill()
  fs.rmSync(output, { recursive: true, force: true })
})

describe('routes', () => {
  it('serves every page', async () => {
    for (const page of PAGES) {
      const response = await get(page)
      assert.equal(response.status, 200, page)
      assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8', page)
      assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate', page)
    }
  })

  it('answers 404 with the error page', async () => {
    for (const target of ['/not-a-page', '/blog/not-a-post', '/tools', '/about.html', '/rss.xml', '/scripts/none.js', '/../package.json', '/%2e%2e/config.json']) {
      const response = await get(target)
      assert.equal(response.status, 404, target)
      assert.match(await response.text(), /404 - Page Not Found/, target)
    }
  })

  it('sends addresses with a trailing slash to the page, never to another site', async () => {
    const location = async (target: string) => {
      const response = await get(target)
      return response.status === 308 ? response.headers.get('location') : null
    }
    assert.equal(await location('/about/'), '/about')
    assert.equal(await location('/blog/2020-03-02-slow-and-steady/?a=1'), '/blog/2020-03-02-slow-and-steady?a=1')
    const { routes } = JSON.parse(fs.readFileSync(path.join(output, 'config.json'), 'utf8'))
    const redirect = new RegExp(routes[0].src)
    for (const target of ['//evil.example/', '/\\evil.example/', '///evil.example//', '/']) {
      assert.doesNotMatch(target, redirect)
    }
  })

  it('lets browsers keep assets and scripts for good', async () => {
    const script = /src="(\/scripts\/site\.[\da-f]{10}\.js)"/.exec(html.get('/')!)![1]!
    for (const target of [script, '/assets/images/Icon.webp', '/assets/audio/Noah_Jenkins_Commercial.mp3']) {
      const response = await get(target)
      assert.equal(response.status, 200, target)
      assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable', target)
    }
  })

  it('serves the feed, the sitemap and robots.txt', async () => {
    const feed = await get('/rss')
    assert.match(feed.headers.get('content-type')!, /^text\/xml/)
    const items = [...(await feed.text()).matchAll(/<link>(https:\/\/noahjenkins\.com\/blog\/[^<]+)<\/link>/g)]
    assert.deepEqual(items.map(([, link]) => link), posts.map(({ slug }) => `https://noahjenkins.com/blog/${slug}`))

    const sitemap = await get('/sitemap.xml')
    assert.match(sitemap.headers.get('content-type')!, /^application\/xml/)
    const listed = [...(await sitemap.text()).matchAll(/<loc>https:\/\/noahjenkins\.com([^<]*)<\/loc>/g)].map(([, page]) => page || '/')
    assert.deepEqual(listed.toSorted(), PAGES.filter((page) => page !== '/connections').toSorted())

    const robots = await get('/robots.txt')
    assert.match(robots.headers.get('content-type')!, /^text\/plain/)
    assert.equal(await robots.text(), 'User-Agent: *\n\nSitemap: https://noahjenkins.com/sitemap.xml\n')
  })

  it('still answers share image links from before the images were files', async () => {
    const image = async (target: string) => {
      const response = await get(target)
      assert.equal(response.status, 200, target)
      assert.equal(response.headers.get('content-type'), 'image/png', target)
      return Buffer.from(await response.arrayBuffer())
    }
    for (const { slug, metadata } of posts) {
      const file = metadata.image ?? `/og/${slug}.png`
      assert.deepEqual(await image(`/og?title=${encodeURIComponent(metadata.title)}`), await image(file))
    }
    assert.deepEqual(await image('/og'), await image('/og/default.png'))
    assert.deepEqual(await image('/og?title=Anything'), await image('/og/default.png'))
  })
})

/** What a page loads from other sites, apart from images. */
const outsideAddresses = (source: string) =>
  [...source.matchAll(/<(?:script|link|iframe)[^>]+(?:src|href)="((?:https?:)?\/\/(?!noahjenkins\.com)[^"]*)/g)].map(([, address]) => address)

describe('pages', () => {
  it('have one title and one main heading', () => {
    const titles = new Set<string>()
    for (const [page, source] of html) {
      assert.equal(source.match(/<title>[^<]+<\/title>/g)?.length, 1, page)
      // The GitHub README on the About page brings its own heading.
      assert.equal(source.split('Profile README')[0]!.match(/<h1[ >]/g)?.length, 1, page)
      assert.equal(source.match(/<main[ >]/g)?.length, 1, page)
      // Markup that a template turned into text by mistake.
      assert.doesNotMatch(source, /\[object Object\]/, page)
      titles.add(/<title>([^<]+)/.exec(source)![1]!)
    }
    assert.equal(titles.size, html.size, [...titles].join('\n'))
  })

  it('link only to addresses that exist', async () => {
    const targets = new Map<string, string>()
    const idsOf = (source: string) => [...source.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id)
    for (const [page, source] of html) {
      const ids = new Set(idsOf(source))
      assert.equal(ids.size, idsOf(source).length, `${page} repeats an id`)
      for (const [, target] of source.matchAll(/ (?:href|src|data-player)="((?:\/|#)[^"]*)"/g)) {
        if (target!.startsWith('#')) assert.ok(ids.has(target!.slice(1)), `${page} links to ${target}`)
        else targets.set(target!, page)
      }
      for (const [, set] of source.matchAll(/ srcset="([^"]+)"/g)) {
        for (const entry of set!.split(', ')) targets.set(entry.split(' ')[0]!, page)
      }
    }
    for (const [target, page] of targets) {
      const response = await get(target)
      assert.equal(response.status, 200, `${target} on ${page}`)
      const id = target.split('#')[1]
      if (id) assert.ok(idsOf(await response.text()).includes(id), `${target} on ${page}`)
    }
  })

  it('have no button that a script cannot find', () => {
    for (const [page, source] of html) {
      for (const [button] of source.matchAll(/<button [^>]*>/g)) assert.match(button, / (id|data-[\w-]+)[= >]/, page)
    }
  })

  it('use only classes that have a style', () => {
    const css = ['base', 'utilities', 'site'].map((name) => fs.readFileSync(path.join(ROOT, `src/styles/${name}.css`), 'utf8')).join('\n')
    const styled = new Set([...css.matchAll(/\.((?:\\.|[\w-])+)/g)].map(([, name]) => name!.replaceAll('\\', '')))
    // Names for other rules or scripts, without a style of their own.
    for (const name of ['group', 'bg-custom-gradient']) styled.add(name)
    const sources = [...html.values()]
    for (const entry of fs.readdirSync(path.join(output, 'static/scripts'))) {
      sources.push(fs.readFileSync(path.join(output, 'static/scripts', entry), 'utf8'))
    }
    const missing = new Set<string>()
    for (const source of sources) {
      for (const [, names] of source.matchAll(/ class="([^"$]*)"/g)) {
        for (const name of names!.split(/\s+/)) if (name && !styled.has(name)) missing.add(name)
      }
      // Classes that scripts set themselves, with both sides of a condition.
      for (const [, , names] of source.matchAll(/(?:element\('\w+', |\.className = )(['`])(.*?)\1/g)) {
        const all = names!.replace(/\$\{\w+ \? '([^']*)' : '([^']*)'\}/g, '$1 $2')
        for (const name of all.split(/\s+/)) if (name && !styled.has(name)) missing.add(name)
      }
    }
    assert.deepEqual([...missing], [])
  })

  it('load no script, style or frame from other sites', () => {
    for (const [page, source] of html) assert.deepEqual(outsideAddresses(source), [], page)
  })

  it('carry the addresses and data that search engines and previews read', () => {
    for (const { slug, metadata } of posts) {
      const source = html.get(`/blog/${slug}`)!
      const image = `https://noahjenkins.com${metadata.image ?? `/og/${slug}.png`}`
      assert.ok(source.includes(`<meta property="og:image" content="${image}">`), slug)
      assert.ok(source.includes('<meta property="og:type" content="article">'), slug)
      const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(source)![1]!)
      assert.equal(data['@type'], 'BlogPosting')
      assert.equal(data.headline, metadata.title)
      assert.equal(data.url, `https://noahjenkins.com/blog/${slug}`)
    }
    const card = fs.readFileSync(path.join(output, 'static/og/default.png'))
    const size = { width: card.readUInt32BE(16), height: card.readUInt32BE(20) }
    for (const [page, source] of html) {
      if (posts.some(({ slug }) => page === `/blog/${slug}`)) continue
      assert.ok(source.includes('<meta property="og:image" content="https://noahjenkins.com/og/default.png">'), page)
      for (const [side, pixels] of Object.entries(size)) {
        assert.ok(source.includes(`<meta property="og:image:${side}" content="${pixels}">`), page)
      }
    }
    for (const [page, source] of html) {
      if (page === '/' || page === '/not-a-page') continue
      assert.ok(source.includes(`<meta property="og:url" content="https://noahjenkins.com${page}">`), page)
      const title = /<title>(.+) \| Noah Jenkins<\/title>/.exec(source)![1]!
      assert.ok(source.includes(`<meta property="og:title" content="${title}">`), page)
    }
    assert.match(html.get('/not-a-page')!, /<meta name="robots" content="noindex/)
  })

  it('ask for the analytics scripts only on Vercel, and there for no others', () => {
    assert.doesNotMatch(html.get('/')!, /_vercel\//)
    const directory = path.join(output, 'on-vercel')
    const build = runBuild(directory, { VERCEL: '1' })
    assert.equal(build.status, 0, build.stderr)
    for (const file of ['static/index.html', 'static/404.html', 'functions/about.prerender-fallback.html']) {
      const source = fs.readFileSync(path.join(directory, file), 'utf8')
      assert.match(source, /src="\/_vercel\/insights\/script\.js"/, file)
      assert.match(source, /src="\/_vercel\/speed-insights\/script\.js"/, file)
      assert.deepEqual(outsideAddresses(source), ['https://tracker.metricool.com/resources/be.js'], file)
    }
  })
})

describe('scripts', () => {
  it('are valid JavaScript whose imports exist', () => {
    const directory = path.join(output, 'static/scripts')
    for (const file of fs.readdirSync(directory)) {
      const source = fs.readFileSync(path.join(directory, file), 'utf8')
      const check = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: source, encoding: 'utf8' })
      assert.equal(check.status, 0, `${file}: ${check.stderr}`)
      assert.doesNotMatch(source, /\.ts'/, file)
      for (const [, target] of source.matchAll(/(?:from |import\()'([^']+)'/g)) {
        assert.ok(fs.existsSync(path.join(output, 'static', target!)), `${file} imports ${target}`)
      }
    }
  })
})

describe('the About page', () => {
  it('shows its fixed text when GitHub has never answered', () => {
    assert.match(html.get('/about')!, /passionate Cloud Engineer, Web Developer, and Voice Actor/)
  })

  it('is stored for an hour, for all visitors alike', () => {
    const config = JSON.parse(fs.readFileSync(path.join(output, 'functions/about.prerender-config.json'), 'utf8'))
    assert.equal(config.expiration, 3600)
    assert.deepEqual(config.allowQuery, [])
    assert.ok(fs.existsSync(path.join(output, 'functions', config.fallback)))
  })

  async function render(reply: (url: string) => Response) {
    mock.method(globalThis, 'fetch', async (url: string) => reply(url))
    mock.method(console, 'error', () => {})
    const { default: handler } = await import(path.join(output, 'functions/about.func/src/functions/about.js'))
    let status = 0
    let body = ''
    const response = {
      writeHead(code: number) {
        status = code
        return response
      },
      end(text: string) {
        body = text
      },
    }
    await handler({}, response as unknown as ServerResponse)
    mock.restoreAll()
    return { status, body }
  }

  it('renders fresh data from GitHub as escaped text', async () => {
    const { status, body } = await render((url) => {
      if (url.endsWith('/readme')) return new Response('# Fresh\n\n<script>alert(1)</script><img src=x onerror=alert(1)>')
      return Response.json(url.includes('/repos?') ? [{ stargazers_count: 12345, forks_count: 1, language: '<b>C</b>' }] : { followers: 2 })
    })
    assert.equal(status, 200)
    assert.match(body, />Fresh<\/h1>/)
    assert.match(body, /12345/)
    assert.match(body, /&lt;b&gt;C&lt;\/b&gt;/)
    assert.doesNotMatch(body, /alert\(1\)/)
    // Everything around the profile is the same as in the stored page.
    assert.equal(body.split('<main')[0], html.get('/about')!.split('<main')[0])
  })

  it('answers with an error, which keeps the stored page, when GitHub is down', async () => {
    const { status, body } = await render(() => new Response(null, { status: 403 }))
    assert.equal(status, 503)
    assert.doesNotMatch(body, /<html/)
  })
})
