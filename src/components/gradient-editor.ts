import { DEFAULT_GRADIENT, generateCode, generateCSS, PRESETS, type ColorStop } from '../lib/gradient.ts'
import { html, type Raw } from '../lib/html.ts'
import { icon, type IconName } from './icons.ts'
import { button } from './ui.ts'

/** Markup of the gradient generator. src/client/gradient.ts uses the same functions for its updates. */

export type PreviewMode = 'box' | 'text' | 'button'

const PREVIEW_MODES: readonly (readonly [PreviewMode, string])[] = [
  ['box', 'Background'],
  ['text', 'Text'],
  ['button', 'Button'],
]
const FORMATS = [
  ['css', 'CSS'],
  ['scss', 'SCSS'],
  ['tailwind', 'Tailwind'],
] as const
const TYPES = [
  ['linear', 'Linear'],
  ['radial', 'Radial'],
  ['conic', 'Conic'],
] as const
const TIPS = [
  'Always provide a fallback color for older browsers',
  'Use gradients for backgrounds, not directly on text for better accessibility',
  'Test your gradient on different screen sizes and devices',
]

export const tabClass = (isActive: boolean): string =>
  `px-3 py-1 text-sm rounded-md transition-all ${isActive ? 'bg-[#fecb3e] text-black' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`
export const typeClass = (isActive: boolean): string => button(isActive ? 'gold' : 'ghost', 'sm')

export function preview(mode: PreviewMode, gradient: string): Raw {
  return html`<div data-preview class="enter [--enter-from:scale(0.95)] [animation-duration:0.3s] w-full h-64 rounded-xl border border-gray-700 overflow-hidden">
    ${mode === 'box' && html`<div class="w-full h-full" style="background:${gradient}"></div>`}
    ${mode === 'text' &&
    html`<div class="w-full h-full bg-black flex items-center justify-center">
      <h2 class="text-6xl font-bold text-transparent bg-clip-text" style="background-image:${gradient}">Gradient</h2>
    </div>`}
    ${mode === 'button' &&
    html`<div class="w-full h-full bg-gray-900 flex items-center justify-center">
      <button type="button" class="px-8 py-4 text-white font-semibold rounded-xl shadow-lg transition-transform hover:scale-105 active:scale-95" style="background:${gradient}">Click Me</button>
    </div>`}
  </div>`
}

export function codeBlock(code: string): Raw {
  return html`<div data-code class="enter [--enter-from:translateY(10px)] [animation-duration:0.3s] relative">
    <pre class="bg-gray-900 border border-gray-700 rounded-lg p-4 overflow-x-auto text-sm" tabindex="0"><code class="text-gray-300 font-mono whitespace-pre">${code}</code></pre>
  </div>`
}

export const stopClass = (isActive: boolean): string =>
  `enter [--enter-from:translateX(-20px)] [animation-duration:0.3s] flex items-center space-x-3 p-3 rounded-lg border transition-all ${isActive ? 'border-[#fecb3e] bg-[#fecb3e]/5' : 'border-gray-700 hover:border-gray-600'}`

export function stopRow({ id, color, position }: ColorStop, isActive: boolean): Raw {
  return html`<div data-stop="${id}" class="${stopClass(isActive)}">
    <div class="relative">
      <input autocomplete="off" type="color" name="color" value="${color}" aria-label="Pick a color" class="w-8 h-8 rounded border-none cursor-pointer">
    </div>
    <div class="flex-1">
      <input autocomplete="off" type="text" name="text" value="${color}" aria-label="Color value" placeholder="#ffffff" spellcheck="false" class="w-full bg-transparent text-white text-sm border-none outline-none">
    </div>
    <div class="flex items-center gap-2">
      <input autocomplete="off" type="number" name="position" min="0" max="100" value="${position}" aria-label="Position in percent" class="w-16 bg-gray-800 text-white text-sm rounded px-2 py-1 border border-gray-600">
      <span class="text-gray-400 text-sm">%</span>
      <button type="button" data-remove hidden aria-label="Remove color" class="${button('ghost', 'icon-sm')}">${icon('minus', 'h-3 w-3')}</button>
    </div>
  </div>`
}

function toolButton(action: string, name: IconName, label: string, margin = 'mr-2'): Raw {
  return html`<button type="button" data-action="${action}" class="${button('ghost', 'sm')}">
    ${icon(name, `h-4 w-4 ${margin}`)}
    ${label}
  </button>`
}

export function gradientEditor(): Raw {
  const gradient = generateCSS(DEFAULT_GRADIENT)
  const { angle, colors, type } = DEFAULT_GRADIENT
  return html`<div id="gradient-editor" class="bg-black/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
    <div class="p-6 border-b border-gray-800">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-semibold text-white">Live Preview</h3>
        <div class="flex items-center space-x-2">${toolButton('reset', 'rotate-ccw', 'Reset')}</div>
      </div>
      <div class="space-y-4">
        <div class="flex space-x-2">
          ${PREVIEW_MODES.map(([mode, label]) => html`<button type="button" data-mode="${mode}" aria-pressed="${String(mode === 'box')}" class="${tabClass(mode === 'box')}">${label}</button>`)}
        </div>
        <div class="relative">
          ${preview('box', gradient)}
          <div class="absolute top-4 right-4 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2">
            <div class="text-xs text-gray-300 font-mono">Preview: <span data-mode-name>box</span></div>
          </div>
        </div>
        <div class="bg-gray-900/50 rounded-lg p-4 border border-gray-800">
          <div class="text-xs text-gray-400 mb-1">CSS Property:</div>
          <code class="text-sm text-[#fecb3e] font-mono break-all">background: <span data-gradient>${gradient}</span>;</code>
        </div>
      </div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-0">
      <div class="p-6 border-r border-gray-800">
        <h3 class="text-lg font-semibold text-white mb-4">Controls</h3>
        <div class="mb-6">
          <span class="block text-sm font-medium text-gray-300 mb-2">Gradient Type</span>
          <div class="flex space-x-2">
            ${TYPES.map(([value, label]) => html`<button type="button" data-type="${value}" aria-pressed="${String(value === type)}" class="${typeClass(value === type)}">${label}</button>`)}
          </div>
        </div>
        <div class="mb-6" data-angle>
          <label for="gradient-angle" class="block text-sm font-medium text-gray-300 mb-2">Angle: <span data-angle-value>${angle}</span>°</label>
          <input autocomplete="off" id="gradient-angle" type="range" min="0" max="360" value="${angle}" class="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider">
        </div>
        <div class="mb-6">
          <div class="flex items-center justify-between mb-3">
            <span class="block text-sm font-medium text-gray-300">Color Stops</span>
            ${toolButton('add', 'plus', 'Add', 'mr-1')}
          </div>
          <div class="space-y-3" data-stops>${colors.map((stop, index) => stopRow(stop, index === 0))}</div>
        </div>
        <div class="mb-6">
          <span class="block text-sm font-medium text-gray-300 mb-3">Quick Presets</span>
          <div class="grid grid-cols-2 gap-2">
            ${PRESETS.map((preset, index) => html`<button type="button" data-preset="${index}" aria-label="Preset ${index + 1}" class="h-12 rounded-lg border border-gray-700 hover:border-[#fecb3e]/50 hover:scale-105 active:scale-95 transition-all" style="background:${generateCSS(preset)}"></button>`)}
          </div>
        </div>
      </div>
      <div class="p-6">
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-white">Code Output</h3>
            <div class="flex items-center gap-2">
              ${toolButton('download', 'download', 'Download')}
              <button type="button" data-action="copy" class="${button('ghost', 'sm')}">
                ${icon('copy', 'h-4 w-4 mr-2')}
                ${icon('check', 'h-4 w-4 mr-2 text-green-400 hidden')}
                <span aria-live="polite">Copy</span>
              </button>
            </div>
          </div>
          <div class="flex space-x-2">
            ${FORMATS.map(([format, label]) => html`<button type="button" data-format="${format}" aria-pressed="${String(format === 'css')}" class="${tabClass(format === 'css')}">${label}</button>`)}
          </div>
          ${codeBlock(generateCode('css', DEFAULT_GRADIENT))}
          <div class="bg-black/30 rounded-lg p-4 border border-gray-800">
            <div class="flex items-center justify-between mb-2">
              <span class="text-sm text-gray-400">Quick CSS Property:</span>
              <button type="button" data-action="copy-property" class="text-xs text-[#fecb3e] hover:text-[#ffb43f] transition-colors">Copy Property</button>
            </div>
            <code class="text-sm text-white font-mono">background: <span data-gradient>${gradient}</span>;</code>
          </div>
          <div class="space-y-3">
            <h4 class="text-sm font-medium text-gray-300">Usage Tips:</h4>
            <div class="space-y-2 text-xs text-gray-400">
              ${TIPS.map(
                (tip) => html`<div class="flex items-start space-x-2">
                  <div class="w-1 h-1 bg-[#fecb3e] rounded-full mt-2 flex-shrink-0"></div>
                  <span>${tip}</span>
                </div>`,
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`
}
