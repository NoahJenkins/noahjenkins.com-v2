import { gradientEditor } from '../components/gradient-editor.ts'
import { icon, type IconName } from '../components/icons.ts'
import { GOLD_TILE, hero, reveal } from '../components/ui.ts'
import { html } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'

const FEATURES: readonly { name: IconName; title: string; description: string }[] = [
  {
    name: 'palette',
    title: 'Live Preview',
    description: 'See your gradient changes in real-time with an interactive preview panel.',
  },
  {
    name: 'code',
    title: 'Multiple Formats',
    description: 'Export your gradients as CSS, SCSS, or Tailwind CSS classes.',
  },
  {
    name: 'wand',
    title: 'Gradient Types',
    description: 'Create linear, radial, and conic gradients with precise control.',
  },
  {
    name: 'download',
    title: 'Save & Load',
    description: 'Save your favorite gradients and load them later for reuse.',
  },
]

const TIPS: readonly (readonly [string, string])[] = [
  [
    'Color Harmony',
    'Use complementary colors for vibrant gradients, or analogous colors for smooth, natural transitions. Consider the emotional impact of your color choices.',
  ],
  [
    'Performance',
    'CSS gradients are more performant than images. Use them for backgrounds, overlays, and decorative elements to improve page load times.',
  ],
  [
    'Browser Support',
    'Modern gradients work in all current browsers. For older browser support, consider providing fallback solid colors.',
  ],
  [
    'Accessibility',
    'Ensure sufficient contrast when placing text over gradients. Test with color blindness simulators for inclusive design.',
  ],
]

export function cssGeneratorPage(): Page {
  return {
    path: '/tools/css-generator',
    title: 'CSS Gradient Generator',
    description: 'A free CSS gradient generator. Pick colors and angles, preview the result live and copy the CSS.',
    scripts: ['gradient'],
    body: html`<div class="min-h-screen bg-black text-white">
      ${hero({
        icon: icon('palette', 'h-16 w-16 text-[#fecb3e]'),
        title: 'CSS Gradient Generator',
        dots: 60,
        content: html`<p class="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            Create beautiful CSS gradients with ease. Design, customize, and export
            professional-grade gradients for your web projects with real-time preview
            and multiple export formats.
          </p>
          <div class="enter [animation-delay:0.3s] flex items-center justify-center space-x-2 text-gray-400 mb-8">
            ${icon('code', 'h-5 w-5 text-[#fecb3e]')}
            <span>Interactive gradient designer</span>
          </div>`,
      })}

      <section class="py-16 px-4 bg-gradient-to-r from-[#fecb3e]/5 to-[#ffb43f]/5">
        <div class="max-w-6xl mx-auto">
          <div ${reveal()}>
            <h2 class="text-3xl md:text-4xl font-bold text-center mb-12 text-white">Powerful Features</h2>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            ${FEATURES.map(
              ({ name, title, description }, index) => html`<div ${reveal(index * 0.1)}>
                <div class="bg-black/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:border-[#fecb3e]/30 hover:-translate-y-[5px] transition-all duration-300">
                  <div class="${GOLD_TILE} mb-4">${icon(name, 'h-6 w-6 text-black')}</div>
                  <h3 class="text-lg font-semibold text-white mb-2">${title}</h3>
                  <p class="text-gray-300 text-sm leading-relaxed">${description}</p>
                </div>
              </div>`,
            )}
          </div>
        </div>
      </section>

      <section class="py-16 px-4">
        <div class="max-w-7xl mx-auto">
          <div ${reveal()}>
            <div class="text-center mb-12">
              <h2 class="text-3xl font-bold text-white mb-4">Start Creating</h2>
              <p class="text-gray-400 max-w-2xl mx-auto">
                Use the interactive gradient generator below to create your perfect gradient.
                Adjust colors, directions, and export when ready.
              </p>
            </div>
          </div>
          ${gradientEditor()}
        </div>
      </section>

      <section class="py-16 px-4 bg-gradient-to-r from-[#fecb3e]/10 to-[#ffb43f]/10">
        <div class="max-w-4xl mx-auto">
          <div ${reveal()}>
            <h2 class="text-3xl font-bold text-center mb-8 text-white">Pro Tips</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              ${TIPS.map(
                ([title, text]) => html`<div class="bg-black/30 rounded-lg p-6 border border-gray-800">
                  <h3 class="text-lg font-semibold text-[#fecb3e] mb-3">${title}</h3>
                  <p class="text-gray-300 text-sm leading-relaxed">${text}</p>
                </div>`,
              )}
            </div>
          </div>
        </div>
      </section>
    </div>`,
  }
}
