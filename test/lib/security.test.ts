import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { encodePathSegment, escapeXml, toSafeJsonLd } from '../../src/lib/security.ts'

describe('security utilities', () => {
  it('encodes URL path segments safely', () => {
    assert.equal(encodePathSegment('hello world'), 'hello%20world')
    assert.equal(encodePathSegment('../post?<script>'), '..%2Fpost%3F%3Cscript%3E')
  })

  it('escapes XML reserved characters', () => {
    assert.equal(escapeXml(`<tag attr="x">Tom & Jerry's</tag>`), '&lt;tag attr=&quot;x&quot;&gt;Tom &amp; Jerry&apos;s&lt;/tag&gt;')
  })

  it('serializes JSON-LD safely for script tag injection context', () => {
    const serialized = toSafeJsonLd({
      headline: '</script><script>alert(1)</script>',
      body: 'safe & sound',
    })

    assert.ok(!serialized.includes('</script>'))
    assert.ok(serialized.includes('\\u003c/script\\u003e'))
    assert.ok(serialized.includes('\\u0026'))
  })
})
