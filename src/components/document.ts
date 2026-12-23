import { html, raw, type Raw } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'
import { toSafeJsonLd } from '../lib/security.ts'
import { BASE_URL } from '../lib/site.ts'
import { footer, navbar } from './layout.ts'

const SITE_TITLE = 'Noah Jenkins - Cloud Engineer & Web Developer'
const SITE_DESCRIPTION =
  'Cloud Engineer, Web Developer, and Voice Actor passionate about building scalable solutions and bringing stories to life.'
const KEYWORDS =
  'Noah Jenkins,Cloud Engineer,Web Developer,Voice Actor,AWS,React,Next.js,DevOps,Full Stack,Voice Over'
const DEFAULT_IMAGE = '/assets/images/Icon.jpeg'

export interface Assets {
  css: string
  /** URLs of the page's scripts. */
  scripts: readonly string[]
  /** URLs of the modules that those scripts import. */
  modulePreloads: readonly string[]
  /** Vercel serves its analytics scripts on deployments only. */
  analytics: boolean
}

function meta(name: string, content: string | undefined): Raw | false {
  if (!content) return false
  const attribute = /^(og|article):/.test(name) ? 'property' : 'name'
  return html`<meta ${raw(attribute)}="${name}" content="${content}">`
}

function socialTags(page: Page): (Raw | false)[] {
  const { article } = page
  if (article) {
    const image = BASE_URL + article.image
    return [
      meta('og:title', page.title),
      meta('og:description', page.description),
      meta('og:url', BASE_URL + page.path),
      meta('og:image', image),
      meta('og:type', 'article'),
      meta('article:published_time', article.publishedAt),
      meta('twitter:card', 'summary_large_image'),
      meta('twitter:title', page.title),
      meta('twitter:description', page.description),
      meta('twitter:image', image),
    ]
  }
  return [
    meta('og:title', SITE_TITLE),
    meta('og:description', SITE_DESCRIPTION),
    meta('og:url', BASE_URL),
    meta('og:site_name', 'Noah Jenkins Portfolio'),
    meta('og:locale', 'en_US'),
    meta('og:image', BASE_URL + DEFAULT_IMAGE),
    meta('og:image:width', '1200'),
    meta('og:image:height', '630'),
    meta('og:image:alt', SITE_TITLE),
    meta('og:type', 'website'),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:creator', '@GeekyVoices'),
    meta('twitter:title', SITE_TITLE),
    meta('twitter:description', 'Cloud Engineer, Web Developer, and Voice Actor passionate about building scalable solutions.'),
    meta('twitter:image', BASE_URL + DEFAULT_IMAGE),
  ]
}

function analytics(page: Page): Raw {
  return html`<script>
      window.va=function(){(window.vaq=window.vaq||[]).push(arguments)};
      window.si=function(){(window.siq=window.siq||[]).push(arguments)}
    </script>
    <script defer src="/_vercel/insights/script.js"></script>
    <script defer src="/_vercel/speed-insights/script.js" data-route="${page.route ?? page.path}"></script>
    <script async src="https://tracker.metricool.com/resources/be.js" onload="beTracker.t({hash:'4a08abc20a32716c21f3d50190045039'})"></script>`
}

/** Fetches a page of this site when the visitor points at its link. */
const PREFETCH = raw(
  '<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/(rss|assets/.*)"}}]},"eagerness":"moderate"}]}</script>',
)

export function renderDocument(page: Page, assets: Assets): string {
  const document = html`<!DOCTYPE html>
    <html lang="en" class="text-black bg-white dark:text-white">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${page.path === '/' ? SITE_TITLE : `${page.title} | Noah Jenkins`}</title>
        ${meta('description', page.description)}
        <link rel="author" href="${BASE_URL}">
        ${meta('author', 'Noah Jenkins')}
        ${meta('keywords', KEYWORDS)}
        ${meta('creator', 'Noah Jenkins')}
        ${page.noIndex
          ? meta('robots', 'noindex')
          : [
              meta('robots', 'index, follow'),
              meta('googlebot', 'index, follow, max-video-preview:-1, max-image-preview:large, max-snippet:-1'),
            ]}
        ${socialTags(page)}
        <link rel="icon" href="/assets/images/Icon.webp">
        <link rel="apple-touch-icon" href="/assets/images/Icon.jpeg">
        <style>${raw(assets.css)}</style>
        ${assets.modulePreloads.map((url) => html`<link rel="modulepreload" href="${url}">`)}
        ${assets.scripts.map((url) => html`<script type="module" src="${url}"></script>`)}
        ${PREFETCH}
        ${assets.analytics && analytics(page)}
      </head>
      <body class="antialiased min-h-screen w-full m-0 p-0 bg-black">
        <div class="min-h-screen flex flex-col">
          ${navbar(page.path)}
          <main class="flex-1">
            ${page.article && html`<script type="application/ld+json">${raw(toSafeJsonLd(page.article.structuredData))}</script>`}
            ${page.body}
          </main>
          ${footer()}
        </div>
      </body>
    </html>`
  return document.value
}
