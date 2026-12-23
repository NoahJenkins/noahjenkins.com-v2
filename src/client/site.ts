// Every page: menu, reveal on scroll, terminal shortcut and footer details.

const menuButton = document.getElementById('menu-button')!
const menu = document.getElementById('menu')!
const menuIcon = menuButton.querySelector('path')!
const closedIcon = menuIcon.getAttribute('d')!

function setMenu(isOpen: boolean): void {
  menu.hidden = !isOpen
  menuButton.setAttribute('aria-expanded', String(isOpen))
  menuIcon.setAttribute('d', isOpen ? menuIcon.dataset['open']! : closedIcon)
}
menuButton.addEventListener('click', () => setMenu(menu.hidden === true))
menu.addEventListener('click', (event) => {
  if ((event.target as Element).closest('a')) setMenu(false)
})

// Hides only what is still below the fold. Clearing data-reveal restarts the `enter` animation.
const observer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      delete (target as HTMLElement).dataset['reveal']
      observer.unobserve(target)
    }
  },
  { rootMargin: '-100px' },
)
const hidden = [...document.querySelectorAll<HTMLElement>('[data-scroll-reveal]')].filter(
  (element) => element.getBoundingClientRect().top >= innerHeight,
)
for (const element of hidden) {
  element.dataset['reveal'] = 'pending'
  observer.observe(element)
}

addEventListener('keydown', async (event) => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false)
    menuButton.focus()
  }
  if (event.key === '`' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    const { toggleTerminal } = await import('./terminal.ts')
    toggleTerminal()
  }
})

const terminalKey = document.querySelector('[data-terminal-key]')!
if (/mac/i.test(navigator.platform)) terminalKey.textContent = 'Cmd+`'
for (const year of document.querySelectorAll('[data-year]')) year.textContent = String(new Date().getFullYear())
