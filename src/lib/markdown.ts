import { html, raw, type Raw, type Renderable } from './html.ts'
import { postImage } from './images.ts'

/**
 * Converts the Markdown that blog posts use: headings, paragraphs, flat lists,
 * block quotes, fenced code, bold, italic, inline code, links and images.
 * Anything else that Markdown would treat specially stops the build, so a post
 * never publishes with broken formatting.
 */
const HEADINGS: Readonly<Record<number, string>> = {
  1: 'text-3xl font-bold text-white mt-8 mb-4',
  2: 'text-2xl font-semibold text-white mt-8 mb-4 border-b border-gray-800 pb-2',
  3: 'text-xl font-semibold text-[#fecb3e] mt-6 mb-3',
  4: 'text-lg font-semibold text-white mt-6 mb-3',
  5: 'text-base font-semibold text-white mt-4 mb-2',
  6: 'text-sm font-semibold text-gray-300 mt-4 mb-2',
}

const HEADING = /^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/
const FENCE = /^```\s*[\w-]*\s*$/
const BULLET = /^[-*+]\s+(.*)$/
const NUMBERED = /^\d+[.)]\s+(.*)$/
const QUOTE = /^>\s?(.*)$/
const UNSUPPORTED: readonly (readonly [RegExp, string])[] = [
  [/^\|/, 'tables'],
  [/^<|^(import|export)\s/, 'HTML and components'],
  [/^\s+([-*+]|\d+[.)])\s/, 'nested lists'],
  [/^(\s*[-*_]){3,}\s*$/, 'horizontal rules'],
  [/^( {4}|\t)/, 'indented code (use a ``` fence)'],
  [/~~/, 'strikethrough'],
]

const LINK = 'text-[#fecb3e] hover:text-[#ffb43f] transition-colors duration-300'
const UNDERLINE = 'underline decoration-[#fecb3e]/50 hover:decoration-[#fecb3e]'

function link(url: string, content: Renderable): Raw {
  if (url.startsWith('#')) return html`<a href="${url}" class="${LINK}">${content}</a>`
  if (/^\/(?!\/)/.test(url)) return html`<a href="${url}" class="${LINK} ${UNDERLINE}">${content}</a>`
  if (!/^(https?|mailto):/i.test(url)) throw new Error(`Unsupported link "${url}": use https:, mailto:, or a path that starts with "/"`)
  return html`<a target="_blank" rel="noopener noreferrer" href="${url}" class="${LINK} ${UNDERLINE}">${content}</a>`
}

/** Colors names and signs in inline code. */
function highlight(code: string): Raw[] {
  return (code.match(/[\w$]+|[^\w$]+/g) ?? []).map((token, index, tokens) => {
    const isName = /^[\w$]/.test(token)
    const isProperty = isName && index > 1 && tokens[index - 1] === '.'
    return html`<span style="color:var(--sh-${isProperty ? 'property' : isName ? 'identifier' : 'sign'})">${token}</span>`
  })
}

const INLINE =
  /\\([\\`*_[\]()!#>~-])|(`+)(.+?)\2(?!`)|!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*(?=\S)(.+?)(?<=\S)\*\*|\*(?=\S)(.+?)(?<=\S)\*|(?<!\w)_(?=\S)(.+?)(?<=\S)_(?!\w)|( {2,}|\\)\n|(https?:\/\/[^\s<]*[^\s<.,:;!?)'"])/s

function inline(text: string): Raw {
  const match = INLINE.exec(text)
  if (!match) return html`${text}`
  const [all, escaped, , code, imageAlt, imageUrl, linkText, linkUrl, bold, star, underscore, lineBreak, url] = match
  let node: Raw
  if (escaped !== undefined) node = html`${escaped}`
  else if (code !== undefined) node = html`<code class="bg-gray-900 text-[#fecb3e] px-1 py-0.5 rounded text-sm border border-gray-800">${highlight(code.trim())}</code>`
  else if (imageUrl !== undefined) node = postImage(imageUrl, imageAlt ?? '')
  else if (linkUrl !== undefined) node = link(linkUrl, inline(linkText ?? ''))
  else if (bold !== undefined) node = html`<strong>${inline(bold)}</strong>`
  else if (lineBreak !== undefined) node = raw('<br>\n')
  else if (url !== undefined) node = link(url, url)
  else node = html`<em>${inline(star ?? underscore ?? '')}</em>`
  return html`${text.slice(0, match.index)}${node}${inline(text.slice(match.index + all.length))}`
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/&/g, '-and-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
}

function heading(level: number, text: string): Raw {
  const id = slugify(text)
  const tag = raw(`h${level}`)
  return html`<${tag} id="${id}" class="${HEADINGS[level]}"><a href="#${id}" class="anchor hover:text-[#fecb3e] transition-colors duration-300" aria-hidden="true" tabindex="-1"></a>${inline(text)}</${tag}>`
}

export function renderMarkdown(source: string): Raw {
  const lines = source.replaceAll('\r\n', '\n').split('\n')
  const blocks: Raw[] = []
  let at = 0

  const line = () => lines[at] ?? ''
  const startsBlock = (text: string) =>
    text.trim() === '' || [HEADING, FENCE, BULLET, NUMBERED, QUOTE].some((pattern) => pattern.test(text))

  function list(pattern: RegExp): Raw[] {
    const items: string[] = []
    let isLoose = false
    while (at < lines.length) {
      const item = pattern.exec(line())
      if (item) items.push(item[1] ?? '')
      else if (line().trim() === '' && pattern.test(lines[at + 1] ?? '')) isLoose = true
      else if (/^\s+\S/.test(line()) && !UNSUPPORTED[2]![0].test(line())) items[items.length - 1] += `\n${line().trim()}`
      else break
      at++
    }
    return items.map((item) => {
      const content = inline(item.trim())
      return html`<li class="text-gray-300 leading-relaxed">${isLoose ? html`<p>${content}</p>` : content}</li>`
    })
  }

  while (at < lines.length) {
    const text = line()
    if (text.trim() === '') {
      at++
      continue
    }
    const problem = UNSUPPORTED.find(([pattern]) => pattern.test(text))
    if (problem) throw new Error(`Unsupported Markdown (${problem[1]}) in "${text.trim()}"`)

    const title = HEADING.exec(text)
    if (title) {
      blocks.push(heading(title[1]!.length, title[2] ?? ''))
      at++
    } else if (FENCE.test(text)) {
      const end = lines.findIndex((candidate, index) => index > at && /^```\s*$/.test(candidate))
      if (end === -1) throw new Error('Unsupported Markdown: a ``` code fence is never closed')
      blocks.push(html`<pre class="bg-gray-900 border border-gray-800 rounded-lg p-4 overflow-x-auto my-6 text-sm"><code class="text-[#fecb3e]">${`${lines.slice(at + 1, end).join('\n')}\n`}</code></pre>`)
      at = end + 1
    } else if (BULLET.test(text)) {
      blocks.push(html`<ul class="list-disc list-inside my-4 space-y-2 text-gray-300">${list(BULLET)}</ul>`)
    } else if (NUMBERED.test(text)) {
      blocks.push(html`<ol start="${Number.parseInt(text, 10)}" class="list-decimal list-inside my-4 space-y-2 text-gray-300">${list(NUMBERED)}</ol>`)
    } else if (QUOTE.test(text)) {
      const quoted: string[] = []
      for (let quote = QUOTE.exec(line()); quote; quote = QUOTE.exec(line())) {
        quoted.push(quote[1] ?? '')
        at++
      }
      blocks.push(html`<blockquote class="border-l-4 border-[#fecb3e] pl-4 my-6 bg-gray-900/30 py-4 rounded-r-lg italic text-gray-300">${renderMarkdown(quoted.join('\n'))}</blockquote>`)
    } else {
      const paragraph: string[] = []
      do {
        paragraph.push(line().trimStart())
        at++
      } while (at < lines.length && !startsBlock(line()))
      blocks.push(html`<p>${inline(paragraph.join('\n').trimEnd())}</p>`)
    }
  }
  return html`${blocks}`
}
