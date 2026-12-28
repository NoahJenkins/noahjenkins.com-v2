import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { toSafeJsonLd } from '../../src/lib/security.ts'

describe('security utilities', () => {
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
