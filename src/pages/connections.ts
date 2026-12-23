import { icon, type IconName } from '../components/icons.ts'
import { button, CARD, CARD_CONTENT, CARD_HEADER, CARD_TITLE, delay, GOLD_TEXT } from '../components/ui.ts'
import { html } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'

const CONNECTIONS: readonly { name: IconName; title: string; description: string; href: string; color: string }[] = [
  {
    name: 'home',
    title: 'Website',
    description: 'My personal portfolio and blog',
    href: 'https://noahjenkins.com',
    color: 'from-blue-500 to-blue-600',
  },
  {
    name: 'linkedin',
    title: 'LinkedIn',
    description: 'Professional network and career updates',
    href: 'https://www.linkedin.com/in/noah-jenkins/',
    color: 'from-blue-600 to-blue-700',
  },
  {
    name: 'x',
    title: 'X (Twitter)',
    description: 'Thoughts, tech updates, and voice work',
    href: 'https://x.com/GeekyVoices',
    color: 'from-sky-500 to-sky-600',
  },
  {
    name: 'github',
    title: 'GitHub',
    description: 'Open source projects and code repositories',
    href: 'https://github.com/noahjenkins',
    color: 'from-gray-700 to-gray-800',
  },
]

export function connectionsPage(): Page {
  return {
    path: '/connections',
    title: 'Connections',
    description: 'Ways to connect with Noah Jenkins: social profiles, professional networks and contact links.',
    body: html`<div class="min-h-screen bg-black text-white overflow-hidden">
      <section class="relative min-h-screen flex items-center justify-center px-4">
        <div class="text-center max-w-4xl mx-auto">
          <div class="enter mb-12 mt-8">
            <h1 class="text-5xl md:text-7xl font-bold mb-6 ${GOLD_TEXT}">Let's Connect</h1>
            <p class="text-xl md:text-2xl text-gray-300 mb-8">Find me across the web</p>
          </div>
          <div class="enter [animation-delay:0.5s] grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            ${CONNECTIONS.map(
              ({ name, title, description, href, color }, index) => html`<div class="enter [animation-duration:0.6s] transition-transform hover:scale-[1.02] active:scale-[0.98]" ${delay(0.7 + index * 0.1)}>
                <div class="${CARD} h-full group cursor-pointer">
                  <div class="${CARD_HEADER} text-center">
                    <div class="w-16 h-16 rounded-full bg-gradient-to-r ${color} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">${icon(name, 'h-8 w-8 text-white')}</div>
                    <h3 class="${CARD_TITLE} text-xl">${title}</h3>
                    <p class="text-sm text-gray-400">${description}</p>
                  </div>
                  <div class="${CARD_CONTENT} text-center">
                    <a href="${href}" target="_blank" rel="noopener noreferrer" class="${button('outline')} w-full" aria-label="Visit ${title}">
                      Visit
                      ${icon('external-link', 'ml-2 h-4 w-4')}
                    </a>
                  </div>
                </div>
              </div>`,
            )}
          </div>
        </div>
      </section>
    </div>`,
  }
}
