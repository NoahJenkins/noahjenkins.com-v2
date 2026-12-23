const USER = 'noahjenkins'
const API = 'https://api.github.com'
const TIMEOUT_MS = 8000

export interface GitHubStats {
  publicRepos: number
  followers: number
  totalStars: number
  totalForks: number
  /** Number of repositories by main language. */
  languages: Record<string, number>
}

export interface GitHubProfile {
  /** Markdown. Treat it as hostile input. */
  readme: string
  stats: GitHubStats | null
}

/** What the About page shows until GitHub has answered once. */
export const FALLBACK_PROFILE: GitHubProfile = {
  stats: null,
  readme: `# Hi there! 👋

I'm Noah Jenkins, a passionate Cloud Engineer, Web Developer, and Voice Actor.

## About Me

I love building scalable cloud solutions, crafting elegant web experiences, and bringing stories to life through voice. With a unique blend of technical expertise and creative expression, I bridge the gap between complex infrastructure and user-friendly applications.

## What I Do

- 🏗️ **Cloud Engineering**: Architecting scalable infrastructure on AWS, GCP, and Azure
- 💻 **Web Development**: Building modern applications with React, Next.js, and Node.js
- 🎙️ **Voice Acting**: Creating compelling narratives for commercials, audiobooks, and more
- 📝 **Technical Writing**: Documenting complex systems and best practices

## Current Focus

- Learning new cloud technologies and DevOps practices
- Contributing to open source projects
- Exploring the intersection of AI and creative industries
- Building tools that make developers' lives easier

## Let's Connect!

Always excited to collaborate on innovative projects. Feel free to reach out!`,
}

async function request(path: string, accept: string): Promise<Response> {
  const headers: Record<string, string> = { Accept: accept, 'User-Agent': 'portfolio-site' }
  // Optional: raises the rate limit on shared server addresses.
  const token = process.env['GITHUB_TOKEN']
  if (token) headers['Authorization'] = `Bearer ${token}`
  const response = await fetch(API + path, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`)
  return response
}

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

async function getStats(): Promise<GitHubStats> {
  const json = 'application/vnd.github+json'
  const [user, repositories] = await Promise.all([
    request(`/users/${USER}`, json).then((response) => response.json()),
    request(`/users/${USER}/repos?per_page=100`, json).then((response) => response.json()),
  ])
  if (!Array.isArray(repositories)) throw new Error('GitHub sent an unexpected list of repositories')

  const languages: Record<string, number> = {}
  let totalStars = 0
  let totalForks = 0
  for (const repository of repositories) {
    totalStars += count(repository.stargazers_count)
    totalForks += count(repository.forks_count)
    if (typeof repository.language === 'string') {
      languages[repository.language] = (languages[repository.language] ?? 0) + 1
    }
  }
  return {
    publicRepos: count(user.public_repos) || repositories.length,
    followers: count(user.followers),
    totalStars,
    totalForks,
    languages,
  }
}

/** Throws when any part is unavailable, so that a stored complete page is never replaced by a partial one. */
export async function getGitHubProfile(): Promise<GitHubProfile> {
  const [readme, stats] = await Promise.all([
    request(`/repos/${USER}/${USER}/readme`, 'application/vnd.github.raw+json').then((response) => response.text()),
    getStats(),
  ])
  return { readme, stats }
}
