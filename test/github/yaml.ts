/**
 * Reads the YAML that this repository's workflows, Dependabot settings and
 * lockfile use. It throws on anything else, so that a test never checks a
 * misread file.
 */
interface Line {
  number: number
  indent: number
  text: string
}

const KEY = /^((?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s"'#&*!|>%@`{}[\],?-][^#]*?|-[^\s#][^#]*?))\s*:(?:\s+(.*))?$/
const BLOCK = /^([|>])([+-]?)$/

function withoutComment(text: string): string {
  let quote = ''
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!
    if (quote) {
      if (char === '\\' && quote === '"') index++
      else if (char === quote) quote = ''
    } else if ((char === '"' || char === "'") && (index === 0 || /[\s[{,:]/.test(text[index - 1]!))) quote = char
    else if (char === '#' && (index === 0 || /\s/.test(text[index - 1]!))) return text.slice(0, index).trimEnd()
  }
  return text.trimEnd()
}

export function parseYaml(source: string): any {
  const rows = source.split('\n')
  let at = 0

  function fail(message: string): never {
    throw new Error(`Line ${at + 1}: ${message}: ${rows[at] ?? ''}`)
  }

  /** The next line with content, without moving past it. */
  function peek(): Line | undefined {
    for (; at < rows.length; at++) {
      const row = rows[at]!
      if (/^\s*(#|$)/.test(row)) continue
      if (/^ *\t|^(---|\.\.\.|%)/.test(row)) fail('unsupported syntax')
      const indent = row.search(/\S/)
      return { number: at, indent, text: withoutComment(row.slice(indent)) }
    }
    return undefined
  }

  function scalar(text: string): unknown {
    if (/^"(?:[^"\\]|\\.)*"$/.test(text)) return JSON.parse(text)
    if (/^'(?:[^']|'')*'$/.test(text)) return text.slice(1, -1).replaceAll("''", "'")
    if (/^["'&*!|>%@`{}[\],]|^[?-](\s|$)|:(\s|$)/.test(text)) fail('unsupported value')
    if (/^(null|~|)$/i.test(text)) return null
    if (/^(true|false)$/i.test(text)) return text.toLowerCase() === 'true'
    if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(text)) return Number(text)
    if (/^[-+.]?\d[\d_]*(\.\d*)?(e[-+]?\d+)?$|^0[xo]|^[-+]?\.(inf|nan)$/i.test(text)) fail('ambiguous number')
    return text
  }

  /** `[a, b]` and `{ a: b }`, on one line. */
  function flow(text: string): unknown {
    let position = 0
    const skip = () => {
      while (text[position] === ' ') position++
    }
    function plain(end: RegExp): string {
      const quoted = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*')/.exec(text.slice(position))
      const found = quoted?.[0] ?? text.slice(position).split(end, 1)[0]!
      position += found.length
      return found.trim()
    }
    function value(): unknown {
      skip()
      const open = text[position]
      if (open !== '[' && open !== '{') return scalar(plain(/[,\]}]/))
      const close = open === '[' ? ']' : '}'
      const list: unknown[] = []
      const map: Record<string, unknown> = {}
      position++
      for (skip(); text[position] !== close; skip()) {
        if (open === '[') list.push(value())
        else {
          const key = String(scalar(plain(/:\s|[,\]}]/)))
          if (!text.startsWith(': ', position) || Object.hasOwn(map, key)) fail('unsupported flow mapping')
          position++
          map[key] = value()
        }
        skip()
        if (text[position] === ',') position++
        else if (text[position] !== close) fail('unsupported flow value')
      }
      position++
      return open === '[' ? list : map
    }
    const result = value()
    if (position !== text.length) fail('unsupported flow value')
    return result
  }

  /** `|` keeps line breaks and `>` turns them into spaces. */
  function block(style: string, chomp: string, parentIndent: number): string {
    const lines: string[] = []
    const first = rows.slice(at).find((row) => row.trim() !== '')
    const indent = first?.search(/\S/) ?? 0
    if (indent <= parentIndent) return ''
    for (; at < rows.length; at++) {
      const row = rows[at]!
      if (row.trim() !== '' && row.search(/\S/) < indent) break
      lines.push(row.slice(indent))
    }
    let text = lines.join('\n')
    if (style === '>') {
      if (lines.some((line) => /^\s/.test(line)) || /\S\n\n+\S/.test(text)) fail('unsupported folded block')
      text = text.replace(/\n(?=\S)/g, ' ')
    }
    if (chomp === '+') fail('unsupported block style')
    return text.replace(/\n*$/, chomp === '-' ? '' : '\n')
  }

  /** What follows `key:` or `- ` on the same line, or below it. */
  function valueAfter(rest: string, indent: number, inMapping: boolean): unknown {
    const style = BLOCK.exec(rest)
    if (style) return block(style[1]!, style[2]!, indent)
    if (/^[[{]/.test(rest)) return flow(rest)
    if (rest) {
      const next = peek()
      if (next && next.indent > indent) fail('unsupported continued value')
      return scalar(rest)
    }
    const next = peek()
    if (!next) return null
    if (next.indent > indent) return node(next.indent)
    // A list may start at the same column as its key.
    return inMapping && next.indent === indent && /^-(\s|$)/.test(next.text) ? sequence(indent) : null
  }

  function sequence(indent: number): unknown[] {
    const items: unknown[] = []
    for (let line = peek(); line?.indent === indent && /^-(\s|$)/.test(line.text); line = peek()) {
      const rest = line.text.slice(1).trimStart()
      if (KEY.test(rest) || /^-\s/.test(rest)) {
        // "- key: value" starts a mapping whose column is that of the key.
        const column = indent + line.text.length - rest.length
        rows[at] = ' '.repeat(column) + rows[at]!.slice(column)
        items.push(node(column))
      } else {
        at++
        items.push(valueAfter(rest, indent, false))
      }
    }
    return items
  }

  function mapping(indent: number): Record<string, unknown> {
    const map: Record<string, unknown> = {}
    for (let line = peek(); line?.indent === indent; line = peek()) {
      const match = KEY.exec(line.text)
      if (!match) break
      const key = /^["']/.test(match[1]!) ? String(scalar(match[1]!)) : match[1]!
      if (Object.hasOwn(map, key)) fail('duplicate key')
      at++
      map[key] = valueAfter(match[2] ?? '', indent, true)
    }
    return map
  }

  function node(indent: number): unknown {
    const { text } = peek()!
    if (/^-(\s|$)/.test(text)) return sequence(indent)
    if (KEY.test(text)) return mapping(indent)
    return fail('unsupported syntax')
  }

  const first = peek()
  const result = first ? node(first.indent) : null
  if (peek()) fail('unexpected indentation')
  return result
}
