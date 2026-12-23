import type { BlogPost } from './blog.ts'
import type { Page } from './page.ts'

/** The part of Vercel's Build Output configuration that this site uses. scripts/serve.ts reads it too. */
export interface Route {
  src?: string
  handle?: 'filesystem' | 'error'
  dest?: string
  status?: number
  headers?: Record<string, string>
  continue?: boolean
  has?: { type: 'query'; key: string; value: { eq: string } }[]
}

export interface OutputConfig {
  version: 3
  routes: Route[]
  overrides: Record<string, { path?: string; contentType?: string }>
}

const FOREVER = 'public, max-age=31536000, immutable'

export function createConfig(pages: readonly Page[], posts: readonly BlogPost[]): OutputConfig {
  const overrides: OutputConfig['overrides'] = { 'rss.xml': { path: 'rss', contentType: 'text/xml; charset=utf-8' } }
  for (const { path } of pages) {
    // Without this, each page would also exist with ".html" in its address.
    if (path !== '/') overrides[`${path.slice(1)}.html`] = { path: path.slice(1), contentType: 'text/html; charset=utf-8' }
  }
  return {
    version: 3,
    routes: [
      // One address per page. The second character must not be a slash, or "//evil.example/" would leave the site.
      { src: '^/([^/\\\\].*?)/+$', status: 308, headers: { Location: '/$1' } },
      { src: '^/(?:assets|scripts)/.*$', headers: { 'Cache-Control': FOREVER }, continue: true },
      // Links from before the share images became files.
      ...posts.map((post) => ({
        src: '^/og$',
        has: [{ type: 'query' as const, key: 'title', value: { eq: post.metadata.title } }],
        dest: post.metadata.image ?? `/og/${post.slug}.png`,
      })),
      { src: '^/og$', dest: '/og/default.png' },
      { handle: 'filesystem' },
      { src: '^/.*$', dest: '/404', status: 404 },
    ],
    overrides,
  }
}
