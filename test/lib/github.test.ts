import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { getGitHubProfile } from '../../src/lib/github.ts'

const USER = { public_repos: 25, followers: 100, following: 50 }
const REPOSITORIES = [
  { stargazers_count: 10, forks_count: 5, language: 'JavaScript' },
  { stargazers_count: 15, forks_count: 3, language: 'TypeScript' },
  { stargazers_count: 0, forks_count: 0, language: null },
]

/** Answers by path. An Error rejects, as a network failure does. */
function stubGitHub(replies: { readme?: Response | Error; user?: Response | Error; repos?: Response | Error } = {}) {
  return mock.method(globalThis, 'fetch', async (url: string) => {
    const reply = url.endsWith('/readme')
      ? (replies.readme ?? new Response('# Hello'))
      : url.includes('/repos?')
        ? (replies.repos ?? Response.json(REPOSITORIES))
        : (replies.user ?? Response.json(USER))
    if (reply instanceof Error) throw reply
    return reply
  })
}

describe('getGitHubProfile', () => {
  afterEach(() => {
    mock.restoreAll()
    delete process.env['GITHUB_TOKEN']
  })

  it('returns the README and the calculated stats', async () => {
    const fetchMock = stubGitHub()

    assert.deepEqual(await getGitHubProfile(), {
      readme: '# Hello',
      stats: {
        publicRepos: 25,
        followers: 100,
        totalStars: 25,
        totalForks: 8,
        languages: { JavaScript: 1, TypeScript: 1 },
      },
    })
    const urls = fetchMock.mock.calls.map((call) => call.arguments[0])
    assert.deepEqual(urls.toSorted(), [
      'https://api.github.com/repos/noahjenkins/noahjenkins/readme',
      'https://api.github.com/users/noahjenkins',
      'https://api.github.com/users/noahjenkins/repos?per_page=100',
    ])
  })

  const failures = {
    'the README fails': { readme: new Response(null, { status: 500 }) },
    'the user fails': { user: new Response(null, { status: 403 }) },
    'the repositories fail': { repos: new Response(null, { status: 500 }) },
    'the repositories are not a list': { repos: Response.json({ message: 'rate limited' }) },
    'the network fails': { user: new Error('Network error') },
  }
  for (const [name, replies] of Object.entries(failures)) {
    it(`throws, and invents no numbers, when ${name}`, async () => {
      stubGitHub(replies)
      await assert.rejects(getGitHubProfile())
    })
  }

  it('sends a token only when one is set, and only to GitHub', async () => {
    const fetchMock = stubGitHub()
    const headers = () =>
      fetchMock.mock.calls.map((call) => new Headers((call.arguments as unknown as [string, RequestInit])[1].headers))

    await getGitHubProfile()
    assert.ok(headers().every((sent) => !sent.has('Authorization')))

    fetchMock.mock.resetCalls()
    process.env['GITHUB_TOKEN'] = 'test-value'
    await getGitHubProfile()
    assert.ok(headers().every((sent) => sent.get('Authorization') === 'Bearer test-value'))
    assert.ok(fetchMock.mock.calls.every((call) => String(call.arguments[0]).startsWith('https://api.github.com/')))
  })
})
