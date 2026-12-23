import { icon, type IconName } from '../components/icons.ts'
import { button, CARD, CARD_CONTENT, CARD_HEADER, CARD_TITLE, delay, hero, reveal } from '../components/ui.ts'
import type { GitHubProfile, GitHubStats } from '../lib/github.ts'
import { html, type Raw } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'
import { renderReadme } from '../lib/readme.ts'
import { RESUME_URL } from '../lib/site.ts'

function statistics(stats: GitHubStats): Raw {
  const items: readonly (readonly [IconName, string, number])[] = [
    ['folder', 'Repositories', stats.publicRepos],
    ['star', 'Total Stars', stats.totalStars],
    ['git-fork', 'Total Forks', stats.totalForks],
    ['users', 'Followers', stats.followers],
  ]
  const languages = Object.entries(stats.languages)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
  return html`<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
    ${items.map(
      ([name, label, value], index) => html`<div class="enter [animation-duration:0.5s]" ${delay(index * 0.1)}>
        <div class="${CARD} text-center">
          <div class="flex flex-col space-y-1.5 p-6 pb-2">
            <div class="w-8 h-8 mx-auto rounded-lg bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] flex items-center justify-center mb-2">${icon(name, 'h-4 w-4 text-black')}</div>
            <h3 class="${CARD_TITLE} text-lg">${value}</h3>
          </div>
          <div class="${CARD_CONTENT}">
            <p class="text-sm text-gray-400">${label}</p>
          </div>
        </div>
      </div>`,
    )}
    <div class="enter [animation-duration:0.5s] [animation-delay:0.4s] md:col-span-2 lg:col-span-4">
      <div class="${CARD}">
        <div class="${CARD_HEADER}">
          <h3 class="${CARD_TITLE} text-2xl leading-none flex items-center">
            ${icon('code', 'mr-2 h-5 w-5')}
            Top Languages
          </h3>
        </div>
        <div class="${CARD_CONTENT}">
          <div class="flex flex-wrap gap-2">
            ${languages.map(
              ([language, count]) => html`<div class="px-3 py-1 rounded-full bg-gradient-to-r from-[#fecb3e]/20 to-[#ffb43f]/20 border border-[#fecb3e]/30 text-sm">${language} (${count})</div>`,
            )}
          </div>
        </div>
      </div>
    </div>
  </div>`
}

export function aboutPage({ readme, stats }: GitHubProfile): Page {
  return {
    path: '/about',
    title: 'About',
    description: 'About Noah Jenkins: cloud engineer, web developer and voice actor. Profile, GitHub activity and background.',
    body: html`<div class="min-h-screen bg-black text-white">
      ${hero({
        icon: icon('github', 'h-16 w-16 text-[#fecb3e]'),
        title: 'About Me',
        dots: 50,
        content: html`<p class="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">Dynamically rendered from my GitHub profile • Always up-to-date</p>
          <div class="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="https://github.com/NoahJenkins" target="_blank" rel="noopener noreferrer" class="group">
              <span class="${button('gold')}">
                ${icon('github', 'mr-2 h-4 w-4')}
                View on GitHub
              </span>
            </a>
            <a href="${RESUME_URL}" target="_blank" rel="noopener noreferrer" class="${button('outline')}">
              ${icon('download', 'mr-2 h-4 w-4')}
              Download Resume
            </a>
          </div>`,
      })}

      ${stats && html`<section class="py-16 px-4">
        <div class="max-w-6xl mx-auto">
          <div ${reveal()}>
            <h2 class="text-3xl font-bold text-center mb-12 text-white">GitHub Activity</h2>
          </div>
          <div ${reveal(0.2)}>${statistics(stats)}</div>
        </div>
      </section>`}

      <section class="py-16 px-4 bg-gradient-to-r from-[#fecb3e]/5 to-[#ffb43f]/5">
        <div class="max-w-4xl mx-auto">
          <div ${reveal()}>
            <div class="flex items-center justify-between mb-8">
              <h2 class="text-3xl font-bold text-white">Profile README</h2>
              <div class="flex items-center space-x-4 text-sm text-gray-400">
                <div class="flex items-center space-x-1">
                  ${icon('calendar', 'h-4 w-4')}
                  <span>Auto-updated</span>
                </div>
                <div class="flex items-center space-x-1">
                  ${icon('map-pin', 'h-4 w-4')}
                  <span>GitHub</span>
                </div>
              </div>
            </div>
          </div>
          <div ${reveal(0.2)}>
            <div class="bg-black/50 rounded-lg p-8 border border-gray-800 backdrop-blur-sm">
              <div class="prose max-w-none">${renderReadme(readme)}</div>
            </div>
          </div>
        </div>
      </section>

      <div ${reveal()}>
        <section class="py-20 px-4 text-center">
          <div class="max-w-2xl mx-auto">
            <h2 class="text-3xl font-bold mb-6 text-white">Want to Collaborate?</h2>
            <p class="text-gray-300 text-lg mb-8">
              I'm always open to interesting projects and opportunities.
              Let's build something amazing together!
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="mailto:noah@noahjenkins.com" class="inline-block">
                <span class="${button('gold', 'lg')}">Get In Touch</span>
              </a>
              <a href="/projects" class="${button('outline', 'lg')}">View My Work</a>
            </div>
          </div>
        </section>
      </div>
    </div>`,
  }
}
