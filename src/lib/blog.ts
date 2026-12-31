import fs from 'node:fs'
import path from 'node:path'

const POSTS_DIRECTORY = path.join(import.meta.dirname, '../../content/blog')
const WORDS_PER_MINUTE = 200

export interface BlogPost {
  slug: string
  content: string
  metadata: {
    title: string
    /** YYYY-MM-DD */
    publishedAt: string
    summary?: string
    /** Path under public/. */
    image?: string
    tags?: string[]
  }
}

/** Date.parse alone also reads "2", and moves 2026-02-30 to March 2. */
function isCalendarDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)
}

export function parsePost(slug: string, source: string): BlogPost {
  const frontMatter = /^---\s*([\s\S]*?)\s*---/.exec(source)
  if (!frontMatter) throw new Error(`${slug}: front matter is missing`)

  const fields = new Map<string, string>()
  for (const line of frontMatter[1]!.split('\n')) {
    const [key, ...value] = line.split(': ')
    if (value.length === 0) throw new Error(`${slug}: front matter must be "key: value" on one line, not "${line}"`)
    fields.set(key!.trim(), value.join(': ').trim().replace(/^['"](.*)['"]$/, '$1'))
  }

  const title = fields.get('title')
  const publishedAt = fields.get('publishedAt')
  if (!title) throw new Error(`${slug}: title is missing`)
  if (!publishedAt || !isCalendarDate(publishedAt)) {
    throw new Error(`${slug}: publishedAt must be a real date written as YYYY-MM-DD, not "${publishedAt ?? ''}"`)
  }

  const summary = fields.get('summary')
  const image = fields.get('image')
  const tags = fields.get('tags')
  return {
    slug,
    content: source.replace(frontMatter[0], '').trim(),
    metadata: {
      title,
      publishedAt,
      ...(summary && { summary }),
      ...(image && { image }),
      ...(tags && { tags: tags.split(',').map((tag) => tag.trim()) }),
    },
  }
}

/** Newest first. */
export function getBlogPosts(): BlogPost[] {
  return fs
    .readdirSync(POSTS_DIRECTORY)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => parsePost(path.basename(file, '.mdx'), fs.readFileSync(path.join(POSTS_DIRECTORY, file), 'utf8')))
    .sort((a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt))
}

export function readingMinutes(content: string): number {
  return Math.ceil(content.split(/\s+/).length / WORDS_PER_MINUTE)
}

/** "2026-02-21" becomes "February 21, 2026". */
export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
}
