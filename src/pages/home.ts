import { icon, type IconName } from '../components/icons.ts'
import { button, CARD, CARD_CONTENT, CARD_HEADER, CARD_TITLE, GOLD_TEXT, GOLD_TILE, reveal } from '../components/ui.ts'
import { html, raw } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'
import { RESUME_URL } from '../lib/site.ts'

const HEADLINE = 'Cloud Engineer • Web Developer • Voice Actor'

/** Runs in the browser. The headline is complete in the HTML, and this types it again. */
function typeHeadline(): void {
  const MS_PER_CHARACTER = 101
  const headline = document.querySelector('[data-typewriter] > span')!
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const text = headline.textContent
  const typed = document.createElement('span')
  const spoken = document.createElement('span')
  typed.setAttribute('aria-hidden', 'true')
  spoken.className = 'sr-only'
  spoken.textContent = text
  headline.replaceChildren(typed, spoken)
  const start = performance.now()
  const timer = setInterval(() => {
    const length = Math.floor((performance.now() - start) / MS_PER_CHARACTER)
    typed.textContent = text.slice(0, length)
    if (length < text.length) return
    clearInterval(timer)
    headline.textContent = text
  }, MS_PER_CHARACTER)
}

const SOCIAL_LINKS: readonly { name: IconName; href: string; label: string }[] = [
  { name: 'github', href: 'https://github.com/noahjenkins', label: 'GitHub' },
  { name: 'linkedin', href: 'https://www.linkedin.com/in/noah-jenkins/', label: 'LinkedIn' },
  { name: 'x', href: 'https://x.com/GeekyVoices', label: 'Twitter' },
  { name: 'mail', href: 'mailto:noah@noahjenkins.com', label: 'Email' },
]

const FEATURED: readonly { name: IconName; title: string; description: string; href: string }[] = [
  {
    name: 'code',
    title: 'Cloud Solutions',
    description: 'Scalable infrastructure and DevOps automation for modern applications.',
    href: '/projects#cloud-infrastructure',
  },
  {
    name: 'file-text',
    title: 'Web Development',
    description: 'Full-stack applications with modern frameworks and best practices.',
    href: '/projects#web-mobile',
  },
  {
    name: 'mic',
    title: 'Voice Acting',
    description: 'Professional voice-over work for commercials, audiobooks, and more.',
    href: '/projects#acting',
  },
]

export function homePage(): Page {
  return {
    path: '/',
    title: 'Home',
    description:
      'Cloud Engineer, Web Developer, and Voice Actor passionate about building scalable solutions and bringing stories to life. Explore my portfolio featuring cloud infrastructure, full-stack applications, and professional voice work.',
    body: html`<div class="min-h-screen bg-black text-white overflow-hidden">
      <section class="relative min-h-screen flex items-center justify-center px-4">
        <div class="enter [--enter-from:none] [animation-duration:1s] overflow-hidden absolute inset-0">
          <div class="sweep absolute inset-0 bg-gradient-to-r from-[#fecb3e] via-[#ffb43f] to-[#fecb3e] opacity-20"></div>
          <div class="relative z-10">
            <div class="absolute inset-0 bg-gradient-to-br from-black/80 via-black/60 to-black/80"></div>
          </div>
        </div>
        <div class="relative z-20 text-center max-w-4xl mx-auto">
          <div class="enter mb-8">
            <h1 class="text-5xl md:text-7xl font-bold mb-6 ${GOLD_TEXT}">Noah Jenkins</h1>
            <div class="text-xl md:text-2xl text-gray-300 mb-8 h-16">
              <span class="enter [--enter-from:none] [animation-duration:0.5s] block" data-typewriter><span>${HEADLINE}</span><span class="blink inline-block w-0.5 h-6 bg-current ml-1"></span></span>
              <script>${raw(`(${typeHeadline.toString()})()`)}</script>
            </div>
          </div>
          <p class="enter [animation-delay:0.2s] text-lg md:text-xl text-gray-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Passionate about building scalable cloud solutions, crafting elegant web experiences,
            and bringing stories to life through voice. Always exploring the intersection of technology and creativity.
          </p>
          <div class="enter [animation-delay:0.4s] flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <a href="/projects" class="${button('gold', 'lg')} group">
              View My Work
              ${icon('arrow-right', 'ml-2 h-4 w-4 transition-transform group-hover:translate-x-1')}
            </a>
            <a href="${RESUME_URL}" target="_blank" rel="noopener noreferrer" class="${button('outline', 'lg')}">
              ${icon('file-text', 'mr-2 h-4 w-4')}
              Resume
            </a>
          </div>
          <div class="enter [animation-delay:0.6s] flex justify-center space-x-6">
            ${SOCIAL_LINKS.map(
              ({ name, href, label }) => html`<a href="${href}" target="_blank" rel="noopener noreferrer" class="p-3 rounded-full bg-white/10 hover:bg-gradient-to-r hover:from-[#fecb3e] hover:to-[#ffb43f] transition-all duration-300 hover:scale-110 active:scale-90 group" aria-label="${label}">
                ${icon(name, 'h-6 w-6 group-hover:text-black transition-colors')}
                <span class="sr-only">${label}</span>
              </a>`,
            )}
          </div>
        </div>
        <div class="enter [--enter-from:none] [animation-duration:1s] [animation-delay:1s] absolute bottom-8 left-1/2 transform -translate-x-1/2">
          <div class="bob [--bob:10px] w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
            <div class="bob [--bob:12px] w-1 h-3 bg-gradient-to-b from-[#fecb3e] to-[#ffb43f] rounded-full mt-2"></div>
          </div>
        </div>
      </section>

      <section class="py-20 px-4">
        <div class="max-w-6xl mx-auto">
          <div ${reveal()}>
            <h2 class="text-4xl md:text-5xl font-bold text-center mb-4 ${GOLD_TEXT}">Featured Work</h2>
            <p class="text-gray-400 text-center mb-16 max-w-2xl mx-auto">
              Explore my diverse portfolio spanning cloud infrastructure, web development, and voice-over projects.
            </p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            ${FEATURED.map(
              ({ name, title, description, href }, index) => html`<div ${reveal(index * 0.2)}>
                <a href="${href}">
                  <div class="${CARD} h-full group cursor-pointer">
                    <div class="${CARD_HEADER}">
                      <div class="${GOLD_TILE} mb-4 group-hover:scale-110 transition-transform">${icon(name, 'h-6 w-6 text-black')}</div>
                      <h3 class="${CARD_TITLE} text-2xl leading-none">${title}</h3>
                      <p class="text-sm text-gray-300">${description}</p>
                    </div>
                    <div class="${CARD_CONTENT}">
                      <div class="flex items-center text-[#fecb3e] group-hover:translate-x-2 transition-transform">
                        <span class="text-sm font-medium">Explore</span>
                        ${icon('arrow-right', 'ml-2 h-4 w-4')}
                      </div>
                    </div>
                  </div>
                </a>
              </div>`,
            )}
          </div>
        </div>
      </section>

      <div ${reveal()}>
        <section class="py-20 px-4 bg-gradient-to-r from-[#fecb3e]/5 to-[#ffb43f]/5">
          <div class="max-w-4xl mx-auto text-center">
            <h2 class="text-3xl md:text-4xl font-bold mb-8 text-white">Ready to Build Something Amazing?</h2>
            <p class="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              I'm always excited to collaborate on innovative projects. Whether you need cloud architecture,
              web development, or professional voice work, let's create something extraordinary together.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="/about" class="${button('gold', 'lg')}">
                Get to Know Me
                ${icon('arrow-right', 'ml-2 h-4 w-4')}
              </a>
              <a href="mailto:noah@noahjenkins.com" class="${button('outline', 'lg')}">
                ${icon('mail', 'mr-2 h-4 w-4')}
                Let's Connect
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>`,
  }
}
