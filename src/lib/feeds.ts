import type { BlogPost } from './blog.ts'
import { encodePathSegment, escapeXml } from './security.ts'
import { BASE_URL } from './site.ts'

const SITEMAP_PATHS = ['', '/about', '/blog', '/projects', '/voices', '/terminal', '/tools/css-generator']

const postUrl = (post: BlogPost) => `${BASE_URL}/blog/${encodePathSegment(post.slug)}`

export function formatFeed(posts: readonly BlogPost[]): string {
  const items = posts.map(
    (post) => `    <item>
      <title>${escapeXml(post.metadata.title)}</title>
      <link>${postUrl(post)}</link>
      <description>${escapeXml(post.metadata.summary ?? '')}</description>
      <pubDate>${new Date(post.metadata.publishedAt).toUTCString()}</pubDate>
    </item>\n`,
  )
  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>Noah Jenkins Blog</title>
    <link>${BASE_URL}</link>
    <description>Thoughts on technology, development, and life from Noah Jenkins - Cloud Engineer, Web Developer, and Voice Actor</description>
    <language>en-us</language>
    <managingEditor>noah@noahjenkins.com (Noah Jenkins)</managingEditor>
    <webMaster>noah@noahjenkins.com (Noah Jenkins)</webMaster>
    <copyright>Copyright ${new Date().getFullYear()} Noah Jenkins</copyright>
${items.join('')}  </channel>
</rss>
`
}

export function formatSitemap(posts: readonly BlogPost[]): string {
  const today = new Date().toISOString().slice(0, 10)
  const entries: [string, string][] = [
    ...SITEMAP_PATHS.map((path): [string, string] => [BASE_URL + path, today]),
    ...posts.map((post): [string, string] => [postUrl(post), post.metadata.publishedAt]),
  ]
  const urls = entries.map(([url, date]) => `<url>\n<loc>${escapeXml(url)}</loc>\n<lastmod>${date}</lastmod>\n</url>\n`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('')}</urlset>\n`
}

export function formatRobots(): string {
  return `User-Agent: *\n\nSitemap: ${BASE_URL}/sitemap.xml\n`
}
