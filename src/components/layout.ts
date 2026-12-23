import { html, type Raw } from '../lib/html.ts'
import { icon } from './icons.ts'

const NAV_ITEMS: readonly (readonly [string, string])[] = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/blog', 'Blog'],
  ['/projects', 'Projects'],
  ['/tools/css-generator', 'CSS Generator'],
  ['/voices', 'Voices'],
]

const LOGO = html`<div class="w-8 h-8 rounded-full bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] flex items-center justify-center">
    <span class="text-black font-bold text-sm">NJ</span>
  </div>
  <span class="text-white font-semibold text-lg">Noah Jenkins</span>`

function desktopLink(path: string, name: string, active: boolean): Raw {
  return html`<a href="${path}" ${active && html`aria-current="page"`} class="relative px-4 py-2 text-sm font-medium transition-all duration-300 rounded-lg group">
    <span class="relative z-10 ${active ? 'text-black' : 'text-gray-300 group-hover:text-white'}">${name}</span>
    ${active
      ? html`<div class="enter [--enter-from:scale(0.95)] [animation-duration:0.2s] absolute inset-0 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] rounded-lg"></div>`
      : html`<div class="absolute inset-0 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] rounded-lg opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>`}
  </a>`
}

function mobileLink(path: string, name: string, active: boolean): Raw {
  const colors = active
    ? 'bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] text-black'
    : 'text-gray-300 hover:text-white hover:bg-white/10'
  return html`<a href="${path}" ${active && html`aria-current="page"`} class="px-4 py-3 text-sm font-medium rounded-lg transition-all duration-300 ${colors}">${name}</a>`
}

export function navbar(currentPath: string): Raw {
  const links = (link: typeof desktopLink) => NAV_ITEMS.map(([path, name]) => link(path, name, path === currentPath))
  return html`<nav class="w-full bg-black/80 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-50">
    <div class="max-w-6xl mx-auto px-4">
      <div class="flex items-center justify-between h-16">
        <a href="/" class="flex items-center space-x-2">${LOGO}</a>
        <div class="hidden md:flex items-center space-x-1">${links(desktopLink)}</div>
        <div class="md:hidden">
          <button type="button" id="menu-button" class="p-2 text-gray-300 hover:text-white transition-colors" aria-label="Toggle menu" aria-expanded="false" aria-controls="menu">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" data-open="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
          <div id="menu" hidden class="enter [--enter-from:translateY(-10px)] [animation-duration:0.2s] absolute top-16 left-0 right-0 bg-black/95 backdrop-blur-sm border-b border-gray-800 py-4">
            <div class="max-w-6xl mx-auto px-4">
              <div class="flex flex-col space-y-2">${links(mobileLink)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </nav>`
}

const QUICK_LINK = 'block text-gray-400 hover:text-[#fecb3e] transition-colors duration-300 text-sm'
const CONNECT_LINK =
  'flex items-center space-x-2 text-gray-400 hover:text-[#fecb3e] transition-colors duration-300 text-sm'
const NEW_TAB = html`target="_blank" rel="noopener noreferrer"`

export function footer(): Raw {
  // src/client/site.ts corrects the year when a deployment outlives it.
  const year = html`<span data-year>${new Date().getFullYear()}</span>`
  return html`<footer class="border-t border-gray-800 bg-black text-white">
    <div class="max-w-6xl mx-auto px-4 py-16">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
        <div class="space-y-4">
          <div class="flex items-center space-x-2">${LOGO}</div>
          <p class="text-gray-400 text-sm leading-relaxed">
            Cloud Engineer, Web Developer, and Voice Actor crafting digital experiences
            and bringing stories to life.
          </p>
        </div>
        <div class="space-y-4">
          <h3 class="text-white font-semibold">Quick Links</h3>
          <div class="space-y-2">${NAV_ITEMS.map(([path, name]) => html`<a href="${path}" class="${QUICK_LINK}">${name}</a>`)}</div>
        </div>
        <div class="space-y-4">
          <h3 class="text-white font-semibold">Connect</h3>
          <div class="space-y-2">
            <a href="/rss" ${NEW_TAB} class="${CONNECT_LINK}" aria-label="RSS Feed">
              ${icon('rss', 'h-4 w-4')}
              <span>RSS Feed</span>
            </a>
            <a href="https://www.linkedin.com/in/noah-jenkins/" ${NEW_TAB} class="${CONNECT_LINK}" aria-label="LinkedIn (Noah Jenkins)">
              ${icon('linkedin', 'h-4 w-4')}
              <span>LinkedIn</span>
            </a>
            <a href="mailto:noah@noahjenkins.com" class="${CONNECT_LINK}" aria-label="Email Noah Jenkins">
              ${icon('mail', 'h-4 w-4')}
              <span>noah@noahjenkins.com</span>
            </a>
            <a href="https://x.com/GeekyVoices" ${NEW_TAB} class="${CONNECT_LINK}" aria-label="X (formerly Twitter) GeekyVoices">
              ${icon('x', 'h-4 w-4')}
              <span>X (Twitter)</span>
            </a>
          </div>
        </div>
      </div>
      <div class="border-t border-gray-800 pt-8">
        <div class="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div class="space-y-1 text-center md:text-left">
            <p class="text-gray-400 text-sm">© ${year} NoahJenkins.com</p>
            <p class="text-gray-400 text-sm">© ${year} GeekyVoices.com</p>
          </div>
          <div class="flex flex-col items-center md:items-end space-y-1">
            <div class="flex items-center space-x-2 text-xs text-gray-500">
              <span>Built with</span>
              <span class="text-[#fecb3e]">Node.js</span>
              <span>&amp;</span>
              <span class="text-[#fecb3e]">TypeScript</span>
            </div>
            <div class="text-xs text-gray-500">
              Press <kbd class="px-1 py-0.5 text-xs bg-gray-800 border border-gray-700 rounded text-gray-300" data-terminal-key>Ctrl+\`</kbd> to open terminal
            </div>
          </div>
        </div>
      </div>
    </div>
  </footer>`
}
