import { html, raw, type Raw, type Renderable } from './html.ts'

/**
 * Turns the GitHub profile README into HTML. The README is hostile input: it
 * lives outside this repository. Nothing is copied from it as markup. A
 * tokenizer reads Markdown and HTML tags, and new elements are written from the
 * lists below through the escaping template. Unknown tags disappear and their
 * text stays.
 */
const MAX_LENGTH = 50_000
const IMAGE_BASE = 'https://raw.githubusercontent.com/noahjenkins/noahjenkins/main/'
const LINK_BASE = 'https://github.com/noahjenkins/noahjenkins/blob/main/'

const HEADINGS: Readonly<Record<string, string>> = {
  h1: 'text-3xl md:text-4xl font-bold mb-6 bg-gradient-to-r from-[#fecb3e] to-[#ffb43f] bg-clip-text text-transparent',
  h2: 'text-xl md:text-2xl font-semibold mb-4 text-white mt-8 first:mt-0',
  h3: 'text-lg md:text-xl font-semibold mb-3 text-white mt-6',
  h4: 'text-base md:text-lg font-semibold mb-3 text-white mt-4',
}
/** Inline tags that are kept, with the element that is written for each. */
const INLINE_TAGS: Readonly<Record<string, string>> = {
  a: 'a', b: 'strong', strong: 'strong', i: 'em', em: 'em', code: 'code', span: 'span',
}
const INLINE_CLASSES: Readonly<Record<string, string>> = {
  strong: 'text-white font-semibold',
  em: 'text-gray-200 italic',
  code: 'px-2 py-1 bg-gray-800 rounded text-[#fecb3e] font-mono text-sm',
}
/** Tags that end the text before them. */
const BLOCK_TAG = /^(h[1-6]|p|div|center|ul|ol|li|table|thead|tbody|tr|td|th|details|summary|blockquote|section|hr)$/
/** Tags whose content is not text. */
const OPAQUE_TAG = /^(script|style|textarea|title|noscript|iframe|object|svg|math|template|xmp|select|option)$/

const STYLES: Readonly<Record<string, RegExp>> = {
  'background-color': /^(#[\da-f]{3,8}|[a-z]{3,20})$/i,
  'border-radius': /^\d{1,3}(px|%)?$/,
  padding: /^\d{1,3}(px)?$/,
}
const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', hellip: '…', mdash: '—', ndash: '–', bull: '•', middot: '·',
}

function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{2,8}));/gi, (match, decimal, hex, name) => {
    if (name) return ENTITIES[name] ?? match
    const code = decimal ? Number.parseInt(decimal, 10) : Number.parseInt(hex, 16)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })
}

function safeUrl(value: string | undefined, base: string, protocols: readonly string[]): string | undefined {
  if (!value || !URL.canParse(value.trim(), base)) return undefined
  const url = new URL(value.trim(), base)
  return protocols.includes(url.protocol) ? url.href : undefined
}

function parseAttributes(source: string): Map<string, string> {
  const attributes = new Map<string, string>()
  for (const [, name, double, single, bare] of source.matchAll(/([a-z][a-z-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    attributes.set(name!.toLowerCase(), decodeEntities(double ?? single ?? bare ?? ''))
  }
  return attributes
}

function image(attributes: Map<string, string>, classes?: string): Raw | undefined {
  const source = safeUrl(attributes.get('src'), IMAGE_BASE, ['https:'])
  if (!source) return undefined

  const pixels = (name: string) => /^(\d{1,4})(px)?$/.exec(attributes.get(name) ?? '')?.[1]
  const width = pixels('width')
  const height = pixels('height')
  const styles = (attributes.get('style') ?? '').split(';').flatMap((declaration) => {
    const [name, value] = declaration.split(':', 2).map((part) => part.trim())
    return name && value && Object.hasOwn(STYLES, name) && STYLES[name]!.test(value) ? [`${name}:${value}`] : []
  })
  // The size must win over the `height: auto` that every image gets.
  if (height) styles.push(`height:${height}px`, `width:${width ? `${width}px` : 'auto'}`)
  else if (width) styles.push(`width:${width}px`)

  return html`<img src="${source}" alt="${attributes.get('alt') ?? ''}" ${width && html`width="${width}"`} ${height && html`height="${height}"`} ${styles.length > 0 && html`style="${styles.join(';')}"`} ${classes && html`class="${classes}"`} loading="lazy" decoding="async">`
}

function element(tag: string, attributes: string | undefined, content: Renderable): Raw {
  if (tag === 'a') return html`<a href="${attributes}" target="_blank" rel="noopener noreferrer" class="text-[#fecb3e] hover:text-[#ffb43f] underline">${content}</a>`
  const name = raw(tag)
  return html`<${name} class="${INLINE_CLASSES[tag]}">${content}</${name}>`
}

/**
 * No part can run past the start of the next one or past 500 characters.
 * Otherwise text that never closes, such as thousands of "![", takes minutes.
 */
const TOKEN =
  /<(\/?)([a-z][a-z\d]*)([^<>]*)>|(?<!`)(`{1,3})([^`].{0,500}?)\4(?!`)|!\[([^[\]]*)\]\(([^()\s]*)[^()]*\)|\[((?:!\[[^[\]]*\]\([^()]*\)|[^[\]])+)\]\(([^()\s]+)[^()]*\)|\*\*(?=\S)(.{1,500}?)(?<=\S)\*\*|\*(?=\S)(.{1,500}?)(?<=\S)\*/gis

/** Collects text into blocks, so that the result is always balanced and valid. */
class Writer {
  readonly blocks: Raw[] = []
  #open: { tag: string; href?: string | undefined; content: Renderable[] }[] = [{ tag: '', content: [] }]
  #images = 0
  #text = ''
  #block = 'p'
  #items: Raw[] = []

  #push(content: Renderable): void {
    this.#open.at(-1)!.content.push(content)
  }

  #close(): void {
    const { tag, href, content } = this.#open.pop()!
    this.#push(element(tag, href, content))
  }

  text(source: string): void {
    const text = decodeEntities(source).replace(/\s+/g, ' ')
    this.#text += text
    if (text) this.#push(text)
  }

  /** Reads Markdown with inline HTML. */
  read(source: string): void {
    let at = 0
    let closing: RegExp | undefined
    for (const match of source.matchAll(TOKEN)) {
      // Skip what a longer match has already used.
      if (match.index < at) continue
      const [all, slash, tagName, attributes, , code, alt, source_, linkText, linkUrl, bold, italic] = match
      if (closing) {
        if (closing.test(all)) closing = undefined
        at = match.index + all.length
        continue
      }
      this.text(source.slice(at, match.index))
      at = match.index + all.length

      if (tagName) {
        const tag = tagName.toLowerCase()
        if (OPAQUE_TAG.test(tag) && !slash && !attributes!.endsWith('/')) closing = new RegExp(`^</${tag}\\b`, 'i')
        else this.#tag(tag, slash === '/', attributes ?? '')
      } else if (code !== undefined) this.#wrap('code', () => this.text(code))
      else if (source_ !== undefined) this.#image(new Map([['alt', alt ?? ''], ['src', source_]]), 'inline h-5 mr-1 mb-1')
      else if (linkUrl !== undefined) this.#wrap('a', () => this.read(linkText!), linkUrl)
      else if (bold !== undefined) this.#wrap('strong', () => this.read(bold))
      else if (italic !== undefined) this.#wrap('em', () => this.read(italic))
    }
    if (!closing) this.text(source.slice(at))
  }

  #image(attributes: Map<string, string>, classes?: string): void {
    const content = image(attributes, classes)
    if (!content) return
    this.#images++
    this.#push(content)
  }

  #wrap(tag: string, read: () => void, url?: string): void {
    const depth = this.#open.length
    const isOpen = this.#start(tag, url)
    read()
    while (isOpen && this.#open.length > depth) this.#close()
  }

  #start(tag: string, url?: string): boolean {
    const href = tag === 'a' ? safeUrl(url, LINK_BASE, ['https:', 'mailto:']) : undefined
    // A link needs a safe address, and links cannot contain links.
    if (tag === 'a' && (!href || this.#open.some((entry) => entry.tag === 'a'))) return false
    this.#open.push({ tag, href, content: [] })
    return true
  }

  #tag(name: string, isClosing: boolean, attributes: string): void {
    if (BLOCK_TAG.test(name)) {
      this.flush()
      const isKept = Object.hasOwn(HEADINGS, name) || name === 'li'
      if (isKept) this.#block = isClosing ? 'p' : name
    } else if (name === 'img') {
      this.#image(parseAttributes(attributes))
    } else if (name === 'br') {
      this.#push(raw('<br>'))
    } else if (Object.hasOwn(INLINE_TAGS, name)) {
      const tag = INLINE_TAGS[name]!
      if (!isClosing) this.#start(tag, parseAttributes(attributes).get('href'))
      else if (this.#open.some((entry) => entry.tag === tag)) {
        while (this.#open.at(-1)!.tag !== tag) this.#close()
        this.#close()
      }
    }
  }

  /** Writes the collected text as one block. */
  flush(): void {
    while (this.#open.length > 1) this.#close()
    const { content } = this.#open[0]!
    const isEmpty = this.#images === 0 && this.#text.trim() === ''
    const isBadgeGroup = this.#images > 0 && this.#text.trim().length < 10
    this.#open = [{ tag: '', content: [] }]
    this.#images = 0
    this.#text = ''
    if (isEmpty) return

    if (this.#block === 'li') {
      this.#items.push(html`<li class="text-gray-300">${content}</li>`)
      return
    }
    this.endList()
    const className = HEADINGS[this.#block]
    if (className) {
      const tag = raw(this.#block)
      this.blocks.push(html`<${tag} class="${className}">${content}</${tag}>`)
    } else if (isBadgeGroup) {
      this.blocks.push(html`<div class="flex flex-wrap gap-2 mb-4">${content}</div>`)
    } else {
      this.blocks.push(html`<p class="text-gray-300 leading-relaxed mb-4">${content}</p>`)
    }
  }

  block(kind: string, source: string): void {
    this.flush()
    this.#block = kind
    this.read(source)
    this.flush()
    this.#block = 'p'
  }

  endList(): void {
    if (this.#items.length === 0) return
    this.blocks.push(html`<ul class="flex flex-wrap gap-2 mb-4 list-none">${this.#items}</ul>`)
    this.#items = []
  }

  add(block: Raw): void {
    this.flush()
    this.endList()
    this.blocks.push(block)
  }
}

export function renderReadme(markdown: string): Raw {
  const writer = new Writer()
  const lines = markdown.slice(0, MAX_LENGTH).replaceAll('\r\n', '\n').replace(/<!--.*?(?:-->|$)/gs, '').split('\n')
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at]!.trim()
    const heading = /^(#{1,6})\s+(.*?)(?:\s+#+)?$/.exec(line)
    const item = /^(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line)
    if (line === '') {
      writer.add(raw('<div class="mb-2"></div>'))
    } else if (line.startsWith('```')) {
      const end = lines.findIndex((candidate, index) => index > at && candidate.trim() === '```')
      const code = lines.slice(at + 1, end === -1 ? undefined : end).join('\n')
      writer.add(html`<pre class="bg-gray-900 rounded-lg p-4 my-4 overflow-x-auto"><code class="text-[#fecb3e] font-mono text-sm">${code}</code></pre>`)
      at = end === -1 ? lines.length : end
    } else if (heading) {
      writer.block(`h${Math.min(heading[1]!.length, 4)}`, heading[2]!)
    } else if (item) {
      writer.block('li', item[1]!)
    } else {
      // Text or HTML up to the next empty line, heading or list.
      const text = [line]
      while (/\S/.test(lines[at + 1] ?? '') && !/^\s*(#{1,6}\s|[-*+]\s|```)/.test(lines[at + 1]!)) text.push(lines[++at]!.trim())
      writer.block('p', text.join('\n'))
    }
  }
  writer.flush()
  writer.endList()
  return html`${writer.blocks}`
}
