import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderReadme } from '../../src/lib/readme.ts'

const render = (source: string) => renderReadme(source).value

const ELEMENTS = new Set(['div', 'p', 'h1', 'h2', 'h3', 'h4', 'ul', 'li', 'pre', 'code', 'a', 'strong', 'em', 'span', 'br', 'img'])
const ATTRIBUTES: Readonly<Record<string, RegExp>> = {
  class: /^[^<>]*$/,
  href: /^(https:\/\/|mailto:)/,
  target: /^_blank$/,
  rel: /^noopener noreferrer$/,
  src: /^https:\/\//,
  alt: /^/,
  width: /^\d{1,4}$/,
  height: /^\d{1,4}$/,
  style: /^((background-color|border-radius|padding|width|height):[#\w%]+;?)+$/,
  loading: /^lazy$/,
  decoding: /^async$/,
}

/** Reads the output as a browser would and fails on anything outside the lists. */
function assertSafe(output: string, source: string): void {
  const open: string[] = []
  const rest = output.replace(/<(\/?)([a-z][a-z\d]*)((?:\s+[a-z-]+="[^"<>]*")*)\s*>/g, (_tag, slash, name, attributes) => {
    assert.ok(ELEMENTS.has(name), `<${name}> from ${source}`)
    if (slash) assert.equal(open.pop(), name, `nesting from ${source}`)
    else if (name !== 'img' && name !== 'br') open.push(name)
    for (const [, attribute, value] of attributes.matchAll(/([a-z-]+)="([^"]*)"/g)) {
      assert.match(value, ATTRIBUTES[attribute] ?? /^\b$/, `${attribute} from ${source}`)
    }
    return ''
  })
  assert.doesNotMatch(rest, /[<>"]/, `text from ${source}`)
  assert.deepEqual(open, [], `unclosed elements from ${source}`)
}

describe('renderReadme', () => {
  it('writes Markdown as new elements', () => {
    const output = render('# Title\n\nSome **bold**, *slanted* and `code` with [a link](https://example.com).\n\n- one\n- two')
    assert.match(output, /<h1 [^>]*>Title<\/h1>/)
    assert.match(output, /<strong [^>]*>bold<\/strong>/)
    assert.match(output, /<em [^>]*>slanted<\/em>/)
    assert.match(output, /<code [^>]*>code<\/code>/)
    assert.match(output, /<a href="https:\/\/example\.com\/" target="_blank" rel="noopener noreferrer"/)
    assert.equal(output.match(/<li /g)?.length, 2)
    assertSafe(output, 'Markdown')
  })

  it('keeps badge images with their size and allowed styles', () => {
    const output = render('<p align="left"><img src="https://example.com/a.png" alt="A" height="45" style="background-color:white;padding:8px;position:fixed"/></p>')
    assert.match(output, /src="https:\/\/example\.com\/a\.png" alt="A"/)
    assert.match(output, /style="background-color:white;padding:8px;height:45px;width:auto"/)
  })

  it('resolves relative addresses against the profile repository', () => {
    assert.match(render('![logo](images/logo.png)'), /src="https:\/\/raw\.githubusercontent\.com\/noahjenkins\/noahjenkins\/main\/images\/logo\.png"/)
    assert.match(render('[docs](docs/a.md)'), /href="https:\/\/github\.com\/noahjenkins\/noahjenkins\/blob\/main\/docs\/a\.md"/)
  })

  it('drops the content of tags that are not text', () => {
    for (const tag of ['script', 'style', 'textarea', 'title', 'noscript', 'iframe', 'object', 'svg', 'math', 'template', 'xmp']) {
      const output = render(`before <${tag}>alert(1)</${tag}> after`)
      assert.doesNotMatch(output, /alert/)
      assert.match(output, /before.*after/)
    }
  })

  const HOSTILE = [
    '<script>alert(1)</script>',
    '<SCRIPT SRC=//evil.example/x.js></SCRIPT>',
    '<scr<script>ipt>alert(1)</scr</script>ipt>',
    '<img src=x onerror=alert(1)>',
    '<img src="https://a.example/x" onerror="alert(1)" onload=alert(2)>',
    '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
    '<img/src=`x`onerror=alert(1)>',
    '<img src="https://a.example/&quot; onerror=&quot;alert(1)">',
    '<img alt="&quot;><script>alert(1)</script>" src="https://a.example/">',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="java&#115;cript:alert(1)">x</a>',
    '<a href=" \u0001javascript:alert(1)">x</a>',
    '<a href="java\nscript:alert(1)">x</a>',
    '<a href="JaVaScRiPt:alert(1)" onclick="alert(1)">x</a>',
    '<a href="data:text/html,<script>alert(1)</script>">x</a>',
    '<a href="vbscript:msgbox(1)">x</a>',
    '<a href="http://insecure.example">x</a>',
    '[x](javascript:alert(1))',
    '[x](data:text/html;base64,PHNjcmlwdD4=)',
    '![x](javascript:alert(1))',
    '![" onerror="alert(1)](https://a.example/x.png)',
    '[" onclick="alert(1)](https://a.example/")',
    '<svg><script>alert(1)</script></svg>',
    '<math><mi//xlink:href="data:x,<script>alert(1)</script>">',
    '<iframe src="https://evil.example"></iframe>',
    '<form action="https://evil.example"><input name=password><button>Go</button></form>',
    '<base href="https://evil.example/">',
    '<meta http-equiv="refresh" content="0;url=https://evil.example">',
    '<link rel=stylesheet href="https://evil.example/x.css">',
    '<style>*{display:none}</style>',
    '<div style="position:fixed;inset:0;background:url(https://evil.example)">x</div>',
    '<span style="background-color:red" class="fixed inset-0" id="gradient-editor">x</span>',
    '<img src="https://a.example/" style="background-color:url(javascript:alert(1));padding:9999999px">',
    '<!-- <script>alert(1)</script> -->',
    '<!--><script>alert(1)</script>-->',
    '<![CDATA[<script>alert(1)</script>]]>',
    '&lt;script&gt;alert(1)&lt;/script&gt;',
    '&#60;script&#62;alert(1)&#x3c;/script&#x3e;',
    '```\n</code></pre><script>alert(1)</script>\n```',
    '`</code><script>alert(1)</script>`',
    '</div></div></main><h1>Taken over</h1>',
    '<a href="https://a.example"><a href="https://b.example">nested</a></a>',
    '**<b>**</b> *<i>* </i> <strong><em>x</strong></em>',
    '# </h1><script>alert(1)</script>',
    '- </li></ul><script>alert(1)</script>',
    '<div <script>alert(1)</script>>',
    '<img src="https://a.example/" title=\'"><script>alert(1)</script>\'>',
    '<constructor>x</constructor> <__proto__>y</__proto__> <toString/>',
    '\u2028<script\u2028>alert(1)</script>',
  ]

  for (const source of HOSTILE) {
    it(`writes nothing outside its lists for ${JSON.stringify(source).slice(0, 60)}`, () => {
      assertSafe(render(source), source)
    })
  }

  it('stays inside its lists for random mixtures of hostile input', () => {
    // A fixed seed gives the same mixtures on every run.
    let state = 20261223
    const random = (limit: number) => {
      state = (Math.imul(state, 1103515245) + 12345) >>> 0
      return (state >>> 8) % limit
    }
    for (let round = 0; round < 5000; round++) {
      const parts = Array.from({ length: 1 + random(5) }, () => {
        const part = HOSTILE[random(HOSTILE.length)]!
        const start = random(3) ? 0 : random(part.length)
        const end = random(3) ? part.length : random(part.length + 1)
        return part.slice(Math.min(start, end), Math.max(start, end))
      })
      const source = parts.join(['', ' ', '\n', '\n\n'][random(4)])
      assertSafe(render(source), JSON.stringify(source))
    }
  })

  it('stays fast on input that is built to be slow', () => {
    // Processor time, not clock time: a busy computer must not fail this test.
    const started = process.cpuUsage()
    for (const part of ['<', '[', '*', '`', '![', '<a ', '<!--', '**a', '&#', '<img src="', '[a](', '# ', '- ', '<script>', 'a="', '<a href=https://a.example>']) {
      assertSafe(render(part.repeat(60_000)), part)
    }
    assert.ok(process.cpuUsage(started).user < 5_000_000)
  })
})
