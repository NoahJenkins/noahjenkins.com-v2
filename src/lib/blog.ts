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
  if (!publishedAt || Number.isNaN(Date.parse(publishedAt))) throw new Error(`${slug}: publishedAt must be YYYY-MM-DD`)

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
export function getBlogPosts(directory = POSTS_DIRECTORY): BlogPost[] {
  return fs
    .readdirSync(directory)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => parsePost(path.basename(file, '.mdx'), fs.readFileSync(path.join(directory, file), 'utf8')))
    .sort((a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt))
}

export function readingMinutes(content: string): number {
  return Math.ceil(content.split(/\s+/).length / WORDS_PER_MINUTE)
}

/** "2026-02-21" becomes "February 21, 2026". */
export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
}
