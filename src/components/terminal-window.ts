import { html, type Raw } from '../lib/html.ts'

export const PROMPT = 'noah@jenkins-terminal:~$'

/** The empty terminal. src/client/terminal.ts brings it to life, on its own page and in the window. */
export function terminalWindow(): Raw {
  return html`<div data-terminal class="bg-black border-2 border-[#00ff00] rounded-lg shadow-2xl shadow-[#00ff00]/20 overflow-hidden relative" style="width:800px;max-width:100%;height:400px">
    <div data-terminal-header class="bg-[#00ff00] text-black px-4 py-2 font-mono text-sm font-bold flex items-center justify-between cursor-grab active:cursor-grabbing select-none">
      <span>noah@jenkins-terminal:~</span>
      <div class="flex space-x-2">
        <button type="button" data-terminal-close class="w-3 h-3 rounded-full bg-red-500 cursor-pointer hover:bg-red-600 transition-colors" title="Close terminal" aria-label="Close terminal"></button>
        <div class="w-3 h-3 rounded-full bg-yellow-500"></div>
        <div class="w-3 h-3 rounded-full bg-green-500"></div>
      </div>
    </div>
    <div data-terminal-body class="bg-black text-[#00ff00] p-4 font-mono text-sm overflow-y-auto scrollbar-thin scrollbar-track-black scrollbar-thumb-[#00ff00]" style="height:350px">
      <noscript>This terminal needs JavaScript. The same information is on the About and Projects pages.</noscript>
      <div data-terminal-output role="log"></div>
      <div data-terminal-line class="terminal-line">
        <span>${PROMPT}</span>
        <div class="terminal-input">
          <input type="text" aria-label="Terminal command" class="bg-transparent outline-none w-full text-white caret-[#00ff00]" autocomplete="off" autocapitalize="off" spellcheck="false">
          <span class="animate-pulse" aria-hidden="true">█</span>
        </div>
      </div>
    </div>
    <div data-terminal-resize class="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize bg-[#00ff00] opacity-50 hover:opacity-100 transition-opacity" style="clip-path:polygon(100% 0%, 0% 100%, 100% 100%)"></div>
  </div>`
}
