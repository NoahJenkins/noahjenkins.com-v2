import { audioPlayer, type VoiceDemo } from '../components/audio-player.ts'
import { icon, type IconName } from '../components/icons.ts'
import { CARD, CARD_CONTENT, CARD_HEADER, CARD_TITLE, delay, GOLD_TEXT, GOLD_TILE, hero, reveal } from '../components/ui.ts'
import { html } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'

const DEMOS: readonly VoiceDemo[] = [
  {
    title: 'Commercial Voice Demo',
    description:
      'This demo showcases voice work for all types of commercials. From conversational reads to authoritative announcements, demonstrating the range and versatility needed for various commercial applications.',
    streamUrl: '/assets/audio/Noah_Jenkins_Commercial_compressed.m4a',
    downloadUrl: '/assets/audio/Noah_Jenkins_Commercial.mp3',
    category: 'Commercial',
  },
  {
    title: 'Character Voice Demo',
    description:
      'Dynamic character voice work showcasing range and versatility. This demo highlights the ability to create distinct, memorable characters with unique vocal qualities perfect for animation, gaming, and audiobook projects.',
    streamUrl: '/assets/audio/NoahJenkins_CharacterDemo_compressed.m4a',
    downloadUrl: '/assets/audio/NoahJenkins_CharacterDemo.mp3',
    category: 'Character',
  },
]

const SERVICES: readonly { name: IconName; title: string; description: string }[] = [
  {
    name: 'radio',
    title: 'Commercial Voice-Over',
    description:
      'Engaging commercial reads for TV, radio, and digital advertising campaigns with authentic, relatable delivery.',
  },
  {
    name: 'book-open',
    title: 'Audiobook Narration',
    description:
      'Long-form narration with consistent character voices, proper pacing, and professional studio quality recording.',
  },
  {
    name: 'headphones',
    title: 'E-Learning Content',
    description:
      'Clear, educational voice-over for training modules, online courses, and instructional content that keeps learners engaged.',
  },
  {
    name: 'mic',
    title: 'Corporate Narration',
    description:
      'Professional corporate videos, presentations, and internal communications with authoritative yet approachable tone.',
  },
]

const EQUIPMENT = [
  'AKG C214 Microphone',
  'Focusrite 2i2 3rd Gen Interface',
  'Comprehensive acoustic treatment and isolation',
  'Logic Pro X & Audacity DAWs',
  'Source Connect Ready capability',
  'JS2 XLR Splitter for secure track management',
]

const EXPERIENCE = [
  ['7+', 'Years Experience'],
  ['1000+', 'Hours Behind the Mic'],
  ['24hr', 'Average Turnaround'],
] as const

export function voicesPage(): Page {
  return {
    path: '/voices',
    title: 'Voice Acting',
    description:
      'Voice acting demos and services from Noah Jenkins: commercial, narration and character work, with audio samples to listen to.',
    scripts: ['audio'],
    body: html`<div class="min-h-screen bg-black text-white">
      ${hero({
        icon: icon('mic', 'h-16 w-16 text-[#fecb3e]'),
        title: 'Voice Acting',
        dots: 60,
        content: html`<p class="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            Professional voice-over services combining technical expertise with creative expression.
            From commercial campaigns to audiobook narration, I bring stories and brands to life
            with authentic, engaging vocal performances.
          </p>
          <div class="enter [animation-delay:0.3s] flex items-center justify-center space-x-2 text-gray-400 mb-8">
            ${icon('play', 'h-5 w-5 text-[#fecb3e]')}
            <span>Listen to samples below</span>
          </div>`,
      })}

      <section class="py-16 px-4">
        <div class="max-w-4xl mx-auto">
          <div ${reveal()}>
            <div class="text-center mb-12">
              <h2 class="text-3xl md:text-4xl font-bold mb-4 ${GOLD_TEXT}">Voice Demo Reel</h2>
              <p class="text-gray-400 max-w-2xl mx-auto">
                Professional voice-over samples showcasing range, versatility, and technical excellence.
                Each demo is recorded in a professional home studio with broadcast-quality equipment.
              </p>
            </div>
          </div>
          <div class="space-y-8">${DEMOS.map((demo, index) => html`<div ${reveal(index * 0.2)}>${audioPlayer(demo)}</div>`)}</div>
          <div ${reveal(0.6)}>
            <div class="mt-16 text-center p-8 bg-gradient-to-r from-[#fecb3e]/10 to-[#ffb43f]/10 rounded-xl border border-[#fecb3e]/20">
              <h3 class="text-2xl font-semibold text-white mb-4">Ready to Work Together?</h3>
              <p class="text-gray-300 mb-6 max-w-2xl mx-auto">
                I'm available for commercial voice-over, narration, audiobook recording,
                e-learning content, and custom voice projects. Let's discuss your next project!
              </p>
              <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <a href="mailto:voice@noahjenkins.com" class="px-6 py-3 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] text-black font-semibold rounded-lg hover:from-[#ffb43f] hover:to-[#fecb3e] hover:scale-105 active:scale-95 transition-all duration-300">Get a Custom Quote</a>
                <a href="/projects#acting" class="px-6 py-3 border-2 border-[#fecb3e] text-[#fecb3e] font-semibold rounded-lg hover:bg-[#fecb3e] hover:text-black hover:scale-105 active:scale-95 transition-all duration-300">View Full Portfolio</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="py-16 px-4 bg-gradient-to-r from-[#fecb3e]/5 to-[#ffb43f]/5">
        <div class="max-w-6xl mx-auto">
          <div ${reveal()}>
            <h2 class="text-3xl md:text-4xl font-bold text-center mb-4 text-white">Voice-Over Services</h2>
            <p class="text-gray-400 text-center mb-12 max-w-2xl mx-auto">
              Specialized voice-over services tailored to your project needs, delivered with
              professional quality and quick turnaround times.
            </p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            ${SERVICES.map(
              ({ name, title, description }, index) => html`<div ${reveal(index * 0.1)}>
                <div class="${CARD} h-full">
                  <div class="${CARD_HEADER}">
                    <div class="${GOLD_TILE} mb-4">${icon(name, 'h-6 w-6 text-black')}</div>
                    <h3 class="${CARD_TITLE} text-lg">${title}</h3>
                  </div>
                  <div class="${CARD_CONTENT}">
                    <p class="text-sm text-gray-300 leading-relaxed">${description}</p>
                  </div>
                </div>
              </div>`,
            )}
          </div>
        </div>
      </section>

      <section class="py-16 px-4">
        <div class="max-w-4xl mx-auto">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div ${reveal()}>
              <div>
                <h2 class="text-3xl font-bold mb-6 text-white">Professional Home Studio</h2>
                <p class="text-gray-300 mb-6 leading-relaxed">
                  My dedicated home studio is equipped with broadcast-quality equipment and
                  professional acoustic treatment, ensuring every recording meets industry standards
                  for clarity, consistency, and audio fidelity.
                </p>
                <div class="space-y-3">
                  ${EQUIPMENT.map(
                    (item, index) => html`<div class="enter [--enter-from:translateX(-20px)] [animation-duration:0.5s] flex items-center space-x-3" ${delay(index * 0.1)}>
                      <div class="w-2 h-2 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] rounded-full"></div>
                      <span class="text-gray-300">${item}</span>
                    </div>`,
                  )}
                </div>
              </div>
            </div>
            <div ${reveal(0.3)}>
              <div class="relative">
                <div class="aspect-square bg-gradient-to-br from-[#fecb3e]/20 to-[#ffb43f]/20 rounded-2xl border border-[#fecb3e]/30 flex items-center justify-center">
                  <div class="text-center">
                    ${icon('headphones', 'h-24 w-24 text-[#fecb3e] mx-auto mb-4')}
                    <p class="text-gray-400">Professional Studio Setup</p>
                  </div>
                </div>
                <div class="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] rounded-full opacity-20"></div>
                <div class="absolute -bottom-6 -left-6 w-20 h-20 bg-gradient-to-r from-[#ffb43f] to-[#fecb3e] rounded-full opacity-10"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div ${reveal()}>
        <section class="py-16 px-4 bg-gradient-to-r from-[#fecb3e]/10 to-[#ffb43f]/10">
          <div class="max-w-4xl mx-auto text-center">
            <h2 class="text-3xl font-bold mb-8 text-white">Experience &amp; Training</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
              ${EXPERIENCE.map(
                ([value, label]) => html`<div class="p-6">
                  <div class="text-3xl font-bold text-[#fecb3e] mb-2">${value}</div>
                  <div class="text-gray-300">${label}</div>
                </div>`,
              )}
            </div>
            <p class="text-gray-300 mt-8 max-w-2xl mx-auto leading-relaxed">
              Professionally trained with ongoing coaching in commercial
              technique, character development, and audio production. Specialized in authentic,
              conversational reads that connect with modern audiences.
            </p>
          </div>
        </section>
      </div>
    </div>`,
  }
}
