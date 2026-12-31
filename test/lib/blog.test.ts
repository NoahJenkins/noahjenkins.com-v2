import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import fs from 'node:fs'
import { formatDate, getBlogPosts, parsePost, readingMinutes } from '../../src/lib/blog.ts'
import { formatFeed, formatSitemap } from '../../src/lib/feeds.ts'

/** Makes the posts directory hold `files`, each with the same content. */
function stubPosts(files: string[], content = '') {
  mock.method(fs, 'readdirSync', (() => files) as unknown as typeof fs.readdirSync)
  return mock.method(fs, 'readFileSync', () => content)
}

describe('blog utils', () => {
  afterEach(() => {
    mock.restoreAll()
  })

  describe('getBlogPosts', () => {
    it('should parse MDX files and return blog posts', () => {
      const mockMdxContent = `---
title: Test Post
publishedAt: 2024-07-30
summary: This is a test post
tags: test, node
---

# Test Content

This is the content of the test post.`

      stubPosts(['test-post.mdx', 'another-post.mdx'], mockMdxContent)

      const result = getBlogPosts()

      assert.equal(result.length, 2)
      assert.deepEqual(result[0], {
        metadata: {
          title: 'Test Post',
          publishedAt: '2024-07-30',
          summary: 'This is a test post',
          tags: ['test', 'node']
        },
        slug: 'test-post',
        content: '# Test Content\n\nThis is the content of the test post.'
      })
    })

    it('should filter out non-MDX files', () => {
      const readFile = stubPosts(['test-post.mdx', 'readme.md', 'config.json'], `---
title: Test
publishedAt: 2024-07-30
summary: Test
---
Content`)

      const result = getBlogPosts()

      assert.equal(result.length, 1)
      assert.equal(readFile.mock.callCount(), 1)
    })

    it('should handle metadata with quotes', () => {
      const mockMdxContent = `---
title: "Quoted Title"
publishedAt: '2024-07-30'
summary: "This has quotes around it"
---

Content.`

      stubPosts(['quoted.mdx'], mockMdxContent)

      const result = getBlogPosts()

      assert.deepEqual(result[0]?.metadata, {
        title: 'Quoted Title',
        publishedAt: '2024-07-30',
        summary: 'This has quotes around it'
      })
    })

    it('sorts posts from newest to oldest', () => {
      const dates = ['2024-01-01', '2026-01-01', '2025-01-01']
      mock.method(fs, 'readdirSync', (() => dates.map((date) => `${date}.mdx`)) as unknown as typeof fs.readdirSync)
      mock.method(fs, 'readFileSync', ((file: string) =>
        `---\ntitle: Post\npublishedAt: ${/[\d-]+(?=\.mdx)/.exec(file)?.[0]}\n---\nText`) as unknown as typeof fs.readFileSync)

      assert.deepEqual(getBlogPosts().map(({ slug }) => slug), ['2026-01-01', '2025-01-01', '2024-01-01'])
    })
  })

  describe('parsePost', () => {
    it('stops the build when a post has no usable front matter', () => {
      assert.throws(() => parsePost('post', 'Only text'), /front matter is missing/)
      assert.throws(() => parsePost('post', 'e---\ntitle: Post\npublishedAt: 2024-07-30\n---\nText'), /front matter is missing/)
      assert.throws(() => parsePost('post', '---\npublishedAt: 2024-07-30\n---\nText'), /title is missing/)
      assert.throws(() => parsePost('post', '---\ntitle: Post\npublishedAt: soon\n---\nText'), /publishedAt/)
      assert.throws(() => parsePost('post', '---\ntitle: Post\npublishedAt: 2024-07-30\ntags:\n  - career\n---\nText'), /"key: value"/)
    })

    const withDate = (date: string) => `---\ntitle: Post\npublishedAt: ${date}\n---\nText`

    for (const date of ['2026-02-28', '2024-02-29']) {
      it(`keeps the date ${date}`, () => {
        assert.equal(parsePost('post', withDate(date)).metadata.publishedAt, date)
      })
    }

    for (const date of ['2026-02-30', '2025-02-29', '2026-13-01', 'Dec 3 2026', '2']) {
      it(`stops the build and names the post for the date ${date}`, () => {
        assert.throws(() => parsePost('my-post', withDate(date)), {
          message: `my-post: publishedAt must be a real date written as YYYY-MM-DD, not "${date}"`,
        })
      })
    }
  })

  it('keeps the dates and order of the published posts in text, in the feed and in the sitemap', () => {
    const published = [
      ['2026-02-21-building-my-agentic-coding-workflow', 'February 21, 2026', 'Sat, 21 Feb 2026', '2026-02-21'],
      ['2025-12-31-2025-year-in-review-mountains-and-valleys', 'December 31, 2025', 'Wed, 31 Dec 2025', '2025-12-31'],
      ['2025-08-06-mid-year-update-2025', 'August 6, 2025', 'Wed, 06 Aug 2025', '2025-08-06'],
      ['2025-01-01-2024-in-review-looking-back', 'January 1, 2025', 'Wed, 01 Jan 2025', '2025-01-01'],
      ['2020-03-02-slow-and-steady', 'March 2, 2020', 'Mon, 02 Mar 2020', '2020-03-02'],
      ['2019-02-18-what-to-look-for-in-a-project-before-you-audition', 'February 18, 2019', 'Mon, 18 Feb 2019', '2019-02-18'],
    ]
    // Later posts may join the list without a change here.
    const posts = getBlogPosts().filter(({ slug }) => published.some(([known]) => known === slug))
    const feed = [...formatFeed(posts).matchAll(/<pubDate>(.*?) 00:00:00 GMT<\/pubDate>/g)].map(([, date]) => date)
    const sitemap = formatSitemap(posts)

    assert.deepEqual(
      posts.map(({ slug, metadata }, index) => [
        slug,
        formatDate(metadata.publishedAt),
        feed[index],
        new RegExp(`/blog/${slug}</loc>\\s*<lastmod>([^<]*)`).exec(sitemap)?.[1],
      ]),
      published,
    )
  })

  it('rounds the reading time up at 200 words per minute', () => {
    assert.equal(readingMinutes('word '.repeat(199).trim()), 1)
    assert.equal(readingMinutes('word '.repeat(201).trim()), 2)
  })
})

describe('formatDate', () => {
  it('writes the date of the post in every time zone', () => {
    const { TZ } = process.env
    // Midnight UTC is still the day before in America. CI runs in UTC, where a missing time zone would not show.
    process.env['TZ'] = 'America/Chicago'
    try {
      assert.equal(formatDate('2024-01-01'), 'January 1, 2024')
    } finally {
      if (TZ === undefined) delete process.env['TZ']
      else process.env['TZ'] = TZ
    }
  })
})
