import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import fs from 'node:fs'
import { formatDate, getBlogPosts, parsePost, readingMinutes } from '../../src/lib/blog.ts'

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

    it('should handle posts without tags', () => {
      const mockMdxContent = `---
title: No Tags Post
publishedAt: 2024-07-30
summary: Post without tags
---

Content here.`

      stubPosts(['no-tags.mdx'], mockMdxContent)

      const result = getBlogPosts()

      assert.deepEqual(result[0]?.metadata, {
        title: 'No Tags Post',
        publishedAt: '2024-07-30',
        summary: 'Post without tags'
      })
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

    it('should handle complex tag lists', () => {
      const mockMdxContent = `---
title: Complex Tags
publishedAt: 2024-07-30
summary: Testing complex tags
tags: javascript, react.js, next.js, typescript, testing
---

Content.`

      stubPosts(['complex-tags.mdx'], mockMdxContent)

      const result = getBlogPosts()

      assert.deepEqual(result[0]?.metadata.tags, [
        'javascript',
        'react.js', 
        'next.js',
        'typescript',
        'testing'
      ])
    })

    it('should handle empty directory', () => {
      stubPosts([])

      const result = getBlogPosts()

      assert.deepEqual(result, [])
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
    })
  })

  it('rounds the reading time up at 200 words per minute', () => {
    assert.equal(readingMinutes('word '.repeat(199).trim()), 1)
    assert.equal(readingMinutes('word '.repeat(201).trim()), 2)
  })
})

describe('formatDate', () => {
  for (const [date, expected] of [
    ['2024-07-15', 'July 15, 2024'],
    ['2023-12-25', 'December 25, 2023'],
    ['2024-01-01', 'January 1, 2024'],
    ['2024-02-29', 'February 29, 2024'],
    ['2024-07-15T10:30:00Z', 'July 15, 2024'],
  ] as const) {
    it(`writes ${date} as ${expected}`, () => {
      assert.equal(formatDate(date), expected)
    })
  }
})
