/**
 * Minimal HTML templating. Interpolated values are escaped unless they are
 * `Raw`, which only `html` and `raw` produce.
 */
export class Raw {
  readonly value: string
  constructor(value: string) {
    this.value = value
  }
  toString(): string {
    return this.value
  }
}

export type Renderable = Raw | string | number | false | null | undefined | readonly Renderable[]

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char]!)
}

/** Marks a trusted string as HTML. Never pass user or content-file input. */
export function raw(value: string): Raw {
  return new Raw(value)
}

function render(value: Renderable): string {
  if (value === false || value === null || value === undefined) return ''
  if (value instanceof Raw) return value.value
  if (typeof value === 'object') return value.map(render).join('')
  return escapeHtml(String(value))
}

/**
 * JSX whitespace rules: line breaks next to a tag, or at either end of a
 * literal, vanish; line breaks inside text become one space. Indentation in a
 * template therefore never adds a visible gap between inline elements.
 */
function collapse(literal: string): string {
  return literal
    .replace(/^\s*\n\s*|\s*\n\s*$/g, '')
    .replace(/>\s*\n\s*/g, '>')
    .replace(/\s*\n\s*</g, '<')
    .replace(/\s*\n\s*/g, ' ')
}

export function html(literals: TemplateStringsArray, ...values: Renderable[]): Raw {
  let out = ''
  literals.forEach((literal, index) => {
    out += collapse(literal)
    if (index < values.length) out += render(values[index])
  })
  return new Raw(out)
}
