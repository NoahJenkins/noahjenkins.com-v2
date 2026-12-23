import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { html, raw } from '../../src/lib/html.ts'

describe('html', () => {
  it('escapes every interpolated string', () => {
    assert.equal(html`<a title="${`"><script>'&`}">${'<b>'}</a>`.value, '<a title="&quot;&gt;&lt;script&gt;&#39;&amp;">&lt;b&gt;</a>')
  })

  it('keeps nested templates and marked strings, also in lists', () => {
    assert.equal(html`<ul>${[html`<li>${'&'}</li>`, raw('<li></li>')]}</ul>`.value, '<ul><li>&amp;</li><li></li></ul>')
  })

  it('does not trust an object that only looks like marked HTML', () => {
    const fake = { value: '<script>' } as unknown as string
    assert.throws(() => html`${fake}`.value)
  })

  it('leaves out empty values, but not zero', () => {
    assert.equal(html`${false}${null}${undefined}${0}`.value, '0')
  })

  it('drops layout whitespace around tags and keeps spaces in text', () => {
    assert.equal(
      html`
        <p>
          one
          two <b>three</b> four
        </p>
      `.value,
      '<p>one two <b>three</b> four</p>',
    )
  })
})
