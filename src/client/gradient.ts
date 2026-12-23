import {
  codeBlock,
  preview,
  stopClass,
  stopRow,
  tabClass,
  typeClass,
  type PreviewMode,
} from '../components/gradient-editor.ts'
import {
  DEFAULT_GRADIENT,
  generateCode,
  generateCSS,
  nextStopPosition,
  PRESETS,
  sortStops,
  type CodeFormat,
  type ColorStop,
  type GradientConfig,
} from '../lib/gradient.ts'
import type { Raw } from '../lib/html.ts'

const editor = document.getElementById('gradient-editor')!
const find = <T extends HTMLElement>(selector: string) => editor.querySelector<T>(selector)!
const all = (selector: string) => editor.querySelectorAll<HTMLElement>(selector)

const angle = find<HTMLInputElement>('#gradient-angle')
const stopList = find('[data-stops]')

let gradient: GradientConfig = DEFAULT_GRADIENT
let activeId = '1'
let mode: PreviewMode = 'box'
let format: CodeFormat = 'css'

function toElement(markup: Raw): HTMLElement {
  const template = document.createElement('template')
  template.innerHTML = markup.value
  return template.content.firstElementChild as HTMLElement
}

/** Marks the chosen button of a group. */
function choose(name: string, value: string, className: (isActive: boolean) => string): void {
  for (const button of all(`[data-${name}]`)) {
    const isActive = button.dataset[name] === value
    button.className = className(isActive)
    button.setAttribute('aria-pressed', String(isActive))
  }
}

function setValue(input: HTMLInputElement, value: string): void {
  // The field that has focus is the one being typed in: do not overwrite it.
  if (input !== document.activeElement) input.value = value
}

function renderStops(): void {
  const rows = new Map([...stopList.children].map((row) => [(row as HTMLElement).dataset['stop'], row as HTMLElement]))
  const focused = document.activeElement
  gradient.colors.forEach((stop, index) => {
    const row = rows.get(stop.id) ?? toElement(stopRow(stop, false))
    rows.delete(stop.id)
    row.className = stopClass(stop.id === activeId)
    row.querySelector<HTMLElement>('[data-remove]')!.hidden = gradient.colors.length <= 2
    const field = (name: string) => row.querySelector<HTMLInputElement>(`[name=${name}]`)!
    if (/^#[\da-f]{6}$/i.test(stop.color)) field('color').value = stop.color
    setValue(field('text'), stop.color)
    setValue(field('position'), String(stop.position))
    if (stopList.children[index] !== row) stopList.insertBefore(row, stopList.children[index] ?? null)
  })
  for (const row of rows.values()) row.remove()
  // Moving a row takes focus away from its fields.
  if (focused instanceof HTMLElement && focused.isConnected && focused !== document.activeElement) focused.focus()
}

function update(change: Partial<GradientConfig> = {}): void {
  gradient = { ...gradient, ...change }
  gradient = { ...gradient, colors: sortStops(gradient.colors) }
  const css = generateCSS(gradient)

  // New elements, so that the entrance animation plays again.
  find('[data-preview]').replaceWith(toElement(preview(mode, css)))
  find('[data-code]').replaceWith(toElement(codeBlock(generateCode(format, css))))
  for (const text of all('[data-gradient]')) text.textContent = css
  find('[data-mode-name]').textContent = mode
  find('[data-angle]').hidden = gradient.type === 'radial'
  find('[data-angle-value]').textContent = String(gradient.angle)
  angle.value = String(gradient.angle)
  choose('mode', mode, tabClass)
  choose('format', format, tabClass)
  choose('type', gradient.type, typeClass)
  renderStops()
}

function load(config: GradientConfig): void {
  activeId = config.colors[0]!.id
  // Rows are reused by id: drop them so that none keeps an old value.
  stopList.replaceChildren()
  update(config)
}

function addStop(): void {
  const stop: ColorStop = { id: String(Date.now()), color: '#ffffff', position: nextStopPosition(gradient.colors) }
  activeId = stop.id
  update({ colors: [...gradient.colors, stop] })
}

function removeStop(id: string): void {
  if (gradient.colors.length <= 2) return
  const colors = gradient.colors.filter((stop) => stop.id !== id)
  if (activeId === id) activeId = colors[0]!.id
  update({ colors })
  stopList.querySelector<HTMLElement>(`[data-stop="${activeId}"] [name=text]`)?.focus()
}

let copiedTimer: ReturnType<typeof setTimeout> | undefined
async function copyCode(button: HTMLElement): Promise<void> {
  await navigator.clipboard.writeText(generateCode(format, generateCSS(gradient)))
  const show = (isCopied: boolean) => {
    const [copyIcon, checkIcon] = button.querySelectorAll('svg')
    copyIcon!.classList.toggle('hidden', isCopied)
    checkIcon!.classList.toggle('hidden', !isCopied)
    button.querySelector('span')!.textContent = isCopied ? 'Copied!' : 'Copy'
  }
  show(true)
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(show, 2000, false)
}

function downloadCode(): void {
  const url = URL.createObjectURL(new Blob([generateCode(format, generateCSS(gradient))], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `gradient-${Date.now()}.${format === 'tailwind' ? 'js' : format}`
  link.click()
  URL.revokeObjectURL(url)
}

const ACTIONS: Readonly<Record<string, (button: HTMLElement) => unknown>> = {
  reset: () => load(DEFAULT_GRADIENT),
  add: addStop,
  copy: copyCode,
  download: downloadCode,
  'copy-property': () => navigator.clipboard.writeText(`background: ${generateCSS(gradient)};`),
}

editor.addEventListener('click', (event) => {
  const target = event.target as Element
  const button = target.closest<HTMLElement>('button')
  const stop = target.closest<HTMLElement>('[data-stop]')
  if (button) {
    const { action, preset, type, mode: newMode, format: newFormat, remove } = button.dataset
    if (action) ACTIONS[action]!(button)
    else if (preset) load(PRESETS[Number(preset)]!)
    else if (type) update({ type: type as GradientConfig['type'] })
    else if (newMode) {
      mode = newMode as PreviewMode
      update()
    } else if (newFormat) {
      format = newFormat as CodeFormat
      update()
    } else if (remove !== undefined) removeStop(stop!.dataset['stop']!)
  } else if (stop && stop.dataset['stop'] !== activeId) {
    activeId = stop.dataset['stop']!
    renderStops()
  }
})

angle.addEventListener('input', () => update({ angle: Number(angle.value) }))

stopList.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement
  const id = input.closest<HTMLElement>('[data-stop]')!.dataset['stop']
  const change = input.name === 'position' ? { position: Number(input.value) } : { color: input.value }
  update({ colors: gradient.colors.map((stop) => (stop.id === id ? { ...stop, ...change } : stop)) })
})
