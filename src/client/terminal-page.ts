import { startTerminal } from './terminal.ts'

const terminal = document.querySelector<HTMLElement>('main [data-terminal]')!
startTerminal(terminal, { onClose: () => terminal.remove() })
