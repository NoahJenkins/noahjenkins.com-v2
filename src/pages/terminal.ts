import { terminalWindow } from '../components/terminal-window.ts'
import { html } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'

export function terminalPage(): Page {
  return {
    path: '/terminal',
    title: 'Terminal Resume',
    description:
      'An interactive terminal-style resume for Noah Jenkins. Type commands to explore skills, experience and projects.',
    scripts: ['terminal-page'],
    body: html`<div class="min-h-screen bg-black flex items-center justify-center p-4">
      <h1 class="sr-only">Terminal Resume</h1>
      <div class="w-full max-w-4xl">${terminalWindow()}</div>
    </div>`,
  }
}
