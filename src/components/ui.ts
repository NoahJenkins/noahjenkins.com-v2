import { html, raw, type Raw, type Renderable } from '../lib/html.ts'

const BUTTON =
  'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm transition hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
const VARIANTS = {
  gold: 'bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] text-black hover:opacity-90 font-semibold',
  outline:
    'font-medium bg-transparent border-2 text-white hover:bg-gradient-to-r hover:from-[#fecb3e] hover:to-[#ffb43f] hover:text-black',
  ghost: 'font-medium hover:text-[#fecb3e]',
}
const SIZES = { 'icon-sm': 'h-9 p-1', sm: 'h-9 px-3', md: 'h-10 px-4 py-2', lg: 'h-11 px-8' }

/** Classes for a button, or for a link that looks like one. */
export function button(variant: keyof typeof VARIANTS, size: keyof typeof SIZES = 'md'): string {
  return `${BUTTON} ${VARIANTS[variant]} ${SIZES[size]}`
}

export const CARD =
  'rounded-lg border shadow-sm backdrop-blur-sm bg-white/5 border-white/10 hover:bg-white/10 hover:scale-[1.02] hover:shadow-[0_10px_40px_rgba(254,203,62,0.2)] transition-all duration-300'
export const CARD_HEADER = 'flex flex-col space-y-1.5 p-6'
export const CARD_TITLE = 'font-semibold tracking-tight text-white'
export const CARD_CONTENT = 'p-6 pt-0'

export const GOLD_TEXT = 'bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] bg-clip-text text-transparent'
export const GOLD_TILE =
  'w-12 h-12 rounded-lg bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] flex items-center justify-center'

/** Attribute that starts the entrance animation later. */
export function delay(seconds: number): Raw | false {
  return seconds > 0 && raw(`style="animation-delay:${Number(seconds.toFixed(2))}s"`)
}

/**
 * Attributes for an element that appears when it scrolls into view. The markup
 * is visible; src/client/site.ts hides only what is still below the fold.
 */
export function reveal(seconds = 0): Raw {
  return html`class="enter [--enter-from:translateY(50px)] [animation-duration:0.6s]" data-scroll-reveal ${delay(seconds)}`
}

/** Faint gold dots behind the header of a page. */
export function dots(size: 50 | 60): Raw {
  return html`<div class="absolute inset-0 opacity-10">
    <div class="absolute inset-0" style="background-image:radial-gradient(circle at 2px 2px, #fecb3e 1px, transparent 0);background-size:${size}px ${size}px"></div>
  </div>`
}

/** Page header with a large icon in a gold ring. */
export function hero(options: { icon: Raw; title: string; dots: 50 | 60; content: Renderable }): Raw {
  return html`<section class="py-20 px-4 bg-gradient-to-br from-black via-gray-900 to-black relative overflow-hidden">
    ${dots(options.dots)}
    <div class="max-w-4xl mx-auto text-center relative z-10">
      <div class="enter">
        <div class="w-32 h-32 mx-auto mb-8 rounded-full bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] p-1">
          <div class="w-full h-full rounded-full bg-black flex items-center justify-center">${options.icon}</div>
        </div>
        <h1 class="text-5xl md:text-6xl font-bold mb-6 ${GOLD_TEXT}">${options.title}</h1>
        ${options.content}
      </div>
    </div>
  </section>`
}
