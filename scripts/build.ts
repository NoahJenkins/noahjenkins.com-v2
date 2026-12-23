/**
 * Builds the site into .vercel/output with Node.js only.
 * Format: https://vercel.com/docs/build-output-api/v3
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { renderDocument, type Assets } from '../src/components/document.ts'
import { formatFeed, formatRobots, formatSitemap } from '../src/lib/feeds.ts'
import { getBlogPosts, type BlogPost } from '../src/lib/blog.ts'
import { FALLBACK_PROFILE, getGitHubProfile } from '../src/lib/github.ts'
import type { Page } from '../src/lib/page.ts'
import { createConfig } from '../src/lib/routes.ts'
import { aboutPage } from '../src/pages/about.ts'
import { blogPage, blogPostPage, shareImage } from '../src/pages/blog.ts'
import { connectionsPage } from '../src/pages/connections.ts'
import { cssGeneratorPage } from '../src/pages/css-generator.ts'
import { homePage } from '../src/pages/home.ts'
import { notFoundPage } from '../src/pages/not-found.ts'
import { projectsPage } from '../src/pages/projects.ts'
import { terminalPage } from '../src/pages/terminal.ts'
import { voicesPage } from '../src/pages/voices.ts'

const ROOT = path.join(import.meta.dirname, '..')
const OUTPUT = path.resolve(ROOT, process.env['OUTPUT_DIR'] ?? '.vercel/output')
const STYLES = ['base', 'utilities', 'site']
const HOUR = 3600
/** Import and export specifiers of our own modules. */
const SPECIFIER = /(\bfrom |\bimport\()'(\.[^']+\.ts)'/g

const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8')

function write(file: string, content: string): void {
  const target = path.join(OUTPUT, file)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content)
}

/** Drops comments and layout whitespace. Our styles never put either inside a string. */
function minifyCss(css: string): string {
  return css
    .replace(/\/\*.*?\*\//gs, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/([:,]) /g, '$1')
    .replace(/ \{/g, '{')
    .replace(/;\}/g, '}')
}

/** Drops types only. Removing comments or blank lines would also change the text in template literals. */
function compileClient(file: string): string {
  return stripTypeScriptTypes(read(file))
}

/** Writes a browser module and what it imports. The content hash in each name lets browsers keep it for good. */
class Scripts {
  readonly #urls = new Map<string, string>()

  url(file: string): string {
    const known = this.#urls.get(file)
    if (known) return known
    const code = compileClient(file).replace(
      SPECIFIER,
      (_match, before: string, specifier: string) => `${before}'${this.url(path.join(path.dirname(file), specifier))}'`,
    )
    const hash = createHash('sha256').update(code).digest('hex').slice(0, 10)
    const url = `/scripts/${path.basename(file, '.ts')}.${hash}.js`
    write(`static${url}`, code)
    this.#urls.set(file, url)
    return url
  }

  /** Modules that the page needs at once, so that the browser fetches them together. */
  imports(file: string, found = new Set<string>()): Set<string> {
    for (const [, before, specifier] of compileClient(file).matchAll(SPECIFIER)) {
      if (before === 'import(') continue
      const dependency = path.join(path.dirname(file), specifier!)
      found.add(this.url(dependency))
      this.imports(dependency, found)
    }
    return found
  }
}

/** Copies a server module and what it imports, as JavaScript. */
function copyServerModule(file: string, target: string, done = new Set<string>()): void {
  if (done.has(file)) return
  done.add(file)
  const code = stripTypeScriptTypes(read(file))
  write(
    path.join(target, file.replace(/\.ts$/, '.js')),
    code.replace(SPECIFIER, (_match, before: string, specifier: string) => {
      copyServerModule(path.join(path.dirname(file), specifier), target, done)
      return `${before}'${specifier.replace(/\.ts$/, '.js')}'`
    }),
  )
}

function checkShareImages(posts: readonly BlogPost[]): void {
  for (const post of posts) {
    if (!fs.existsSync(path.join(ROOT, 'public', decodeURIComponent(shareImage(post))))) {
      throw new Error(`${shareImage(post)} is missing. Run: node scripts/images.ts`)
    }
  }
}

async function build(): Promise<void> {
  const started = performance.now()
  const posts = getBlogPosts()
  checkShareImages(posts)

  const profile = await getGitHubProfile().catch((error: unknown) => {
    console.warn('GitHub is unavailable. The About page starts with its fixed text.', error)
    return FALLBACK_PROFILE
  })
  const about = aboutPage(profile)
  const pages: Page[] = [
    homePage(),
    blogPage(posts),
    projectsPage(),
    voicesPage(),
    terminalPage(),
    cssGeneratorPage(),
    connectionsPage(),
    notFoundPage(),
    ...posts.map(blogPostPage),
  ]

  fs.rmSync(OUTPUT, { recursive: true, force: true })
  fs.cpSync(path.join(ROOT, 'public'), path.join(OUTPUT, 'static'), { recursive: true })

  const scripts = new Scripts()
  const css = minifyCss(STYLES.map((name) => read(`src/styles/${name}.css`)).join('\n'))
  const assetsFor = (page: Page): Assets => {
    const files = ['site', ...(page.scripts ?? [])].map((name) => `src/client/${name}.ts`)
    return {
      css,
      scripts: files.map((file) => scripts.url(file)),
      modulePreloads: [...new Set(files.flatMap((file) => [...scripts.imports(file)]))],
      analytics: process.env['VERCEL'] === '1',
    }
  }

  for (const page of pages) {
    write(`static${page.path === '/' ? '/index' : page.path}.html`, renderDocument(page, assetsFor(page)))
  }
  write('static/rss.xml', formatFeed(posts))
  write('static/sitemap.xml', formatSitemap(posts))
  write('static/robots.txt', formatRobots())

  const functionPath = 'functions/about.func'
  copyServerModule('src/functions/about.ts', functionPath)
  write(`${functionPath}/assets.json`, JSON.stringify(assetsFor(about)))
  write(`${functionPath}/package.json`, JSON.stringify({ type: 'module' }))
  write(
    `${functionPath}/.vc-config.json`,
    JSON.stringify({ runtime: 'nodejs24.x', handler: 'src/functions/about.js', launcherType: 'Nodejs' }),
  )
  write(
    'functions/about.prerender-config.json',
    JSON.stringify({
      expiration: HOUR,
      fallback: 'about.prerender-fallback.html',
      // The page is the same for every query string.
      allowQuery: [],
      initialHeaders: { 'Content-Type': 'text/html; charset=utf-8' },
    }),
  )
  write('functions/about.prerender-fallback.html', renderDocument(about, assetsFor(about)))

  write('config.json', JSON.stringify(createConfig(pages, posts), null, 2))
  console.log(`Built ${pages.length + 1} pages in ${Math.round(performance.now() - started)} ms`)
}

await build()
