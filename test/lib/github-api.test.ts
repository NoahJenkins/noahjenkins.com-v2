import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { getGitHubReadme, getGitHubStats, type GitHubRepo } from '../../lib/github-api.ts'

/** Answers each fetch call with the next item. An Error rejects, as a network failure does. */
function stubFetch(...replies: (Response | Error)[]) {
  return mock.method(globalThis, 'fetch', async () => {
    const reply = replies.shift()
    if (!reply) throw new Error('Unexpected fetch call')
    if (reply instanceof Error) throw reply
    return reply
  })
}

const failed = () => new Response(null, { status: 500 })

describe('github-api', () => {
  beforeEach(() => {
    // Suppress console.error for cleaner test output
    mock.method(console, 'error', () => {})
  })

  afterEach(() => {
    mock.restoreAll()
  })

  describe('getGitHubReadme', () => {
    it('should fetch README successfully', async () => {
      const mockReadme = '# Test README\nThis is a test'
      const fetchMock = stubFetch(new Response(mockReadme))

      const result = await getGitHubReadme('testuser')
      
      const [url, init] = fetchMock.mock.calls[0].arguments as unknown as [string, RequestInit]
      const headers = new Headers(init.headers)
      assert.equal(url, 'https://api.github.com/repos/testuser/testuser/readme')
      assert.equal(headers.get('Accept'), 'application/vnd.github.v3.raw')
      assert.equal(headers.get('User-Agent'), 'NextJS-App')
      assert.equal(result, mockReadme)
    })

    it('should return fallback content when fetch fails', async () => {
      stubFetch(failed())

      const result = await getGitHubReadme('testuser')
      
      assert.ok(result.includes('Hi there! 👋'))
      assert.ok(result.includes("I'm Noah Jenkins"))
    })

    it('should handle network errors gracefully', async () => {
      stubFetch(new Error('Network error'))

      const result = await getGitHubReadme('testuser')
      
      assert.ok(result.includes('About Noah Jenkins'))
      assert.ok(result.includes('Thanks for visiting my portfolio!'))
    })

    it('should use default username when none provided', async () => {
      const fetchMock = stubFetch(new Response('README content'))

      await getGitHubReadme()
      
      const [url] = fetchMock.mock.calls[0].arguments as unknown as [string]
      assert.equal(url, 'https://api.github.com/repos/noahjenkins/noahjenkins/readme')
    })
  })

  describe('getGitHubStats', () => {
    const mockUser = {
      public_repos: 25,
      followers: 100,
      following: 50
    }

    const mockRepos: GitHubRepo[] = [
      {
        name: 'repo1',
        description: 'Test repo 1',
        html_url: 'https://github.com/test/repo1',
        stargazers_count: 10,
        forks_count: 5,
        language: 'JavaScript',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        name: 'repo2',
        description: 'Test repo 2',
        html_url: 'https://github.com/test/repo2',
        stargazers_count: 15,
        forks_count: 3,
        language: 'TypeScript',
        updated_at: '2024-01-02T00:00:00Z'
      }
    ]

    it('should fetch and calculate stats correctly', async () => {
      stubFetch(Response.json(mockUser), Response.json(mockRepos))

      const result = await getGitHubStats('testuser')

      assert.deepEqual(result, {
        publicRepos: 25,
        followers: 100,
        following: 50,
        totalStars: 25,
        totalForks: 8,
        languages: {
          'JavaScript': 1,
          'TypeScript': 1
        }
      })
    })

    it('should return null (not invented numbers) on user fetch failure', async () => {
      stubFetch(failed())

      const result = await getGitHubStats('testuser')

      assert.equal(result, null)
    })

    it('should handle repos fetch failure', async () => {
      stubFetch(Response.json(mockUser), failed())

      const result = await getGitHubStats('testuser')

      assert.equal(result, null)
    })

    it('should handle network errors', async () => {
      stubFetch(new Error('Network error'))

      const result = await getGitHubStats('testuser')

      assert.equal(result, null)
    })
  })
})