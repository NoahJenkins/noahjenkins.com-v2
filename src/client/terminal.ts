import { PROMPT, terminalWindow } from '../components/terminal-window.ts'
import { CommandProcessor } from '../lib/commands.ts'

const WELCOME = [
  'Welcome to Noah Jenkins Interactive Resume Terminal',
  '',
  "Type 'help' to see available commands.",
  'Use UP/DOWN arrows to navigate command history.',
  '',
]
const MS_PER_CHARACTER = 5
const MS_PER_LINE = 20

function element(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

/** Types the lines into a new block, character by character. */
function typeLines(container: HTMLElement, lines: readonly string[], onDone?: () => void): void {
  const block = element('div', 'font-mono text-sm')
  container.append(block)
  const addLine = () => {
    const line = element('div', 'min-h-[1.2em] whitespace-pre')
    block.append(line)
    return line
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const line of lines) addLine().textContent = line
    addLine()
    onDone?.()
    return
  }

  // Screen readers read the block when it is complete.
  block.setAttribute('aria-busy', 'true')
  let index = 0
  let lineStart = performance.now()
  let node = addLine()
  const step = (now: number) => {
    while (index < lines.length) {
      const text = lines[index]!
      const elapsed = now - lineStart
      const lineTime = text.length * MS_PER_CHARACTER + MS_PER_LINE
      if (elapsed < lineTime) {
        node.textContent = text.slice(0, Math.max(0, Math.floor(elapsed / MS_PER_CHARACTER)))
        requestAnimationFrame(step)
        return
      }
      node.textContent = text
      node = addLine()
      lineStart += lineTime
      index++
    }
    block.removeAttribute('aria-busy')
    onDone?.()
  }
  requestAnimationFrame(step)
}

/** Follows the pointer until it is released. */
function drag(handle: HTMLElement, onStart: (event: PointerEvent) => (event: PointerEvent) => void): void {
  handle.addEventListener('pointerdown', (start) => {
    if (start.button !== 0 || (start.target as Element).closest('button')) return
    const move = onStart(start)
    handle.setPointerCapture(start.pointerId)
    handle.addEventListener('pointermove', move)
    handle.addEventListener('lostpointercapture', () => handle.removeEventListener('pointermove', move), { once: true })
  })
}

export function startTerminal(terminal: HTMLElement, options: { extraWelcome?: string; onClose: () => void }): void {
  const find = <T extends HTMLElement>(name: string) => terminal.querySelector<T>(`[data-terminal-${name}]`)!
  const body = find('body')
  const output = find('output')
  const inputLine = find('line')
  const input = inputLine.querySelector('input')!
  const processor = new CommandProcessor()
  const history: string[] = []
  let historyIndex = -1

  const scrollToEnd = () => {
    body.scrollTop = body.scrollHeight
  }

  function run(command: string): void {
    const { output: lines } = processor.processCommand(command)
    if (lines.includes('CLEAR_TERMINAL')) {
      output.replaceChildren()
      return
    }
    history.push(command)
    historyIndex = -1

    const entry = element('div', 'mb-2')
    const echo = element('div', 'flex items-center space-x-2 mb-1')
    echo.append(element('span', 'text-[#00ff00]', PROMPT), element('span', 'text-white', command))
    entry.append(echo)
    output.append(entry)
    inputLine.hidden = true
    typeLines(entry, lines, () => {
      inputLine.hidden = false
      input.focus()
      scrollToEnd()
    })
    scrollToEnd()
  }

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      const command = input.value
      if (!command.trim()) return
      input.value = ''
      run(command)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (history.length === 0) return
      historyIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1)
      input.value = history[historyIndex]!
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (historyIndex === -1) return
      historyIndex = historyIndex + 1 < history.length ? historyIndex + 1 : -1
      input.value = history[historyIndex] ?? ''
    }
  })

  find('close').addEventListener('click', options.onClose)

  let position = { x: 0, y: 0 }
  drag(find('header'), (start) => {
    const origin = position
    return (event) => {
      position = { x: origin.x + event.clientX - start.clientX, y: origin.y + event.clientY - start.clientY }
      terminal.style.transform = `translate(${position.x}px, ${position.y}px)`
    }
  })
  drag(find('resize'), (start) => {
    const { offsetWidth, offsetHeight } = terminal
    return (event) => {
      const height = Math.max(200, offsetHeight + event.clientY - start.clientY)
      terminal.style.width = `${Math.max(300, offsetWidth + event.clientX - start.clientX)}px`
      terminal.style.height = `${height}px`
      body.style.height = `${height - 50}px`
    }
  })

  const welcome = element('div', 'mb-2')
  output.append(welcome)
  typeLines(welcome, options.extraWelcome ? [...WELCOME.slice(0, -1), options.extraWelcome, ''] : WELCOME)
  input.focus()
}

let dialog: HTMLDialogElement | undefined

/** Opens the terminal over the page, or closes it. */
export function toggleTerminal(): void {
  if (dialog) {
    dialog.close()
    return
  }
  const opened = document.createElement('dialog')
  dialog = opened
  opened.className = 'terminal-dialog flex items-center justify-center bg-black/50 backdrop-blur-sm'
  opened.setAttribute('aria-label', 'Terminal')
  opened.innerHTML = terminalWindow().value
  opened.addEventListener('close', () => {
    opened.remove()
    dialog = undefined
  })
  // A drag that ends on the backdrop is not a click on it.
  let pressed: EventTarget | null = null
  opened.addEventListener('pointerdown', (event) => {
    pressed = event.target
  })
  opened.addEventListener('click', (event) => {
    if (event.target === opened && pressed === opened) opened.close()
  })
  document.body.append(opened)
  opened.showModal()
  startTerminal(opened.querySelector<HTMLElement>('[data-terminal]')!, {
    extraWelcome: 'Press Escape or Ctrl/Cmd+` to close terminal.',
    onClose: () => opened.close(),
  })
}
