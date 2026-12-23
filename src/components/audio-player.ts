import { html, type Raw } from '../lib/html.ts'
import { icon } from './icons.ts'
import { button } from './ui.ts'

export interface VoiceDemo {
  title: string
  description: string
  /** Small file for playback. */
  streamUrl: string
  /** MP3 for downloads, which more programs can open. */
  downloadUrl: string
  category: string
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const OVERLAY = 'absolute inset-0 flex items-center justify-center bg-gray-900/50 rounded'

/** Controls and waveform are driven by src/client/audio.ts. */
export function audioPlayer(demo: VoiceDemo): Raw {
  const { title } = demo
  return html`<div data-player="${demo.streamUrl}" class="enter [animation-duration:0.5s] bg-black/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:border-[#fecb3e]/30 transition-all duration-300">
    <div class="flex items-start justify-between mb-4">
      <div class="flex-1">
        <div class="flex items-center gap-2 mb-2">
          <span class="px-2 py-1 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] text-black text-xs font-semibold rounded-full">${demo.category}</span>
          <span class="text-gray-400 text-sm" data-duration hidden></span>
        </div>
        <h3 class="text-xl font-semibold text-white mb-2">${title}</h3>
        <p class="text-gray-300 text-sm leading-relaxed">${demo.description}</p>
      </div>
      <a href="${demo.downloadUrl}" download="${title.replace(/\s+/g, '_')}.mp3" class="${button('ghost', 'sm')} ml-4" aria-label="Download ${title}">${icon('download', 'h-4 w-4')}</a>
    </div>
    <div class="mb-4">
      <div class="relative">
        <div class="${OVERLAY} z-10" data-loading hidden>
          <div class="w-6 h-6 border-2 border-[#fecb3e] border-t-transparent rounded-full animate-spin"></div>
        </div>
        <div class="${OVERLAY} z-10" data-error role="alert" hidden>
          <div class="text-center text-gray-400">
            <p class="text-sm">Unable to load audio</p>
            <p class="text-xs mt-1">Please check your connection</p>
          </div>
        </div>
        <div data-waveform class="waveform rounded-lg overflow-hidden bg-black/30 border border-gray-700" role="slider" tabindex="0" aria-label="Position in ${title}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="0:00"><canvas></canvas></div>
      </div>
    </div>
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <div class="flex items-center space-x-2">
          <button type="button" data-skip="-10" class="${button('ghost', 'sm')}" aria-label="Back 10 seconds">${icon('skip-back', 'h-4 w-4')}</button>
          <button type="button" data-play class="inline-flex items-center justify-center whitespace-nowrap text-sm transition hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 hover:opacity-90 px-4 py-2 font-semibold w-12 h-12 rounded-full bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] hover:from-[#ffb43f] hover:to-[#fecb3e] text-black" aria-label="Play ${title}">
            ${icon('play', 'h-5 w-5 ml-0.5')}
            ${icon('pause', 'h-5 w-5 hidden')}
          </button>
          <button type="button" data-skip="10" class="${button('ghost', 'sm')}" aria-label="Forward 10 seconds">${icon('skip-forward', 'h-4 w-4')}</button>
        </div>
        <div class="text-sm text-gray-400 font-mono" data-time>0:00 / 0:00</div>
      </div>
      <div class="flex flex-col md:flex-row items-end md:items-center space-y-2 md:space-y-0 md:space-x-4">
        <label class="flex items-center space-x-2">
          <span class="text-xs text-gray-400">Speed:</span>
          <select data-speed class="bg-gray-800 text-white text-xs rounded px-2 py-1 border border-gray-600 focus:border-[#fecb3e] outline-none">
            ${SPEEDS.map((speed) => html`<option value="${speed}" ${speed === 1 && html`selected`}>${speed}x</option>`)}
          </select>
        </label>
        <label class="flex items-center space-x-2">
          ${icon('volume', 'h-4 w-4 text-gray-400')}
          <input type="range" data-volume min="0" max="1" step="0.1" value="0.7" aria-label="Volume" class="w-20 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider">
        </label>
      </div>
    </div>
  </div>`
}
