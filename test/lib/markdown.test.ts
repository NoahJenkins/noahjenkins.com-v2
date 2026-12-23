import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderMarkdown } from '../../src/lib/markdown.ts'

/** The output without classes, which only matter to the eye. */
const render = (source: string) => renderMarkdown(source).value.replace(/ class="[^"]*"/g, '')

describe('renderMarkdown', () => {
  it('writes headings with an anchor', () => {
    assert.equal(
      render('## Tools & Toys'),
      '<h2 id="tools-and-toys"><a href="#tools-and-toys" aria-hidden="true" tabindex="-1"></a>Tools &amp; Toys</h2>',
    )
  })

  it('writes paragraphs, emphasis, breaks and links', () => {
    assert.equal(render('one\ntwo **bold** and *slanted*\n\nthree'), '<p>one\ntwo <strong>bold</strong> and <em>slanted</em></p><p>three</p>')
    assert.equal(render('one  \ntwo'), '<p>one<br>\ntwo</p>')
    assert.equal(render('[home](/blog)'), '<p><a href="/blog">home</a></p>')
    assert.equal(render('[out](https://example.com/?a=1&b=2)'), '<p><a target="_blank" rel="noopener noreferrer" href="https://example.com/?a=1&amp;b=2">out</a></p>')
  })

  it('writes lists, quotes and code', () => {
    assert.equal(render('- one\n- two'), '<ul><li>one</li><li>two</li></ul>')
    assert.equal(render('3. one\n4. two'), '<ol start="3"><li>one</li><li>two</li></ol>')
    assert.equal(render('> quoted'), '<blockquote><p>quoted</p></blockquote>')
    assert.equal(render('```sh\na < b\n```'), '<pre><code>a &lt; b\n</code></pre>')
  })

  it('escapes text', () => {
    assert.equal(render('a < b & "c" <script>'), '<p>a &lt; b &amp; &quot;c&quot; &lt;script&gt;</p>')
  })

  const refused = {
    tables: '| a | b |',
    HTML: '<div>x</div>',
    imports: "import X from 'x'",
    'nested lists': '- one\n  - two',
    'horizontal rules': 'text\n\n---',
    strikethrough: '~~old~~',
    'open code fences': '```\ncode',
    'script addresses': '[x](javascript:alert(1))',
    'addresses that leave the site by accident': '[x](//example.com)',
    'images without a listed size': '![x](/assets/images/unknown.png)',
  }
  for (const [name, source] of Object.entries(refused)) {
    it(`stops the build on ${name}`, () => {
      assert.throws(() => renderMarkdown(source))
    })
  }
})
