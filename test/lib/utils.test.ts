import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cn } from '../../lib/utils.ts'

describe('utils', () => {
  describe('cn', () => {
    it('should merge class names correctly', () => {
      assert.equal(cn('text-red-500', 'text-blue-500'), 'text-blue-500')
    })

    it('should handle conditional classes', () => {
      assert.equal(cn('base-class', true && 'conditional-class', false && 'hidden-class'), 'base-class conditional-class')
    })

    it('should handle empty inputs', () => {
      assert.equal(cn(), '')
      assert.equal(cn('', null, undefined), '')
    })

    it('should handle array inputs', () => {
      assert.equal(cn(['class1', 'class2']), 'class1 class2')
    })

    it('should merge Tailwind conflicting classes correctly', () => {
      assert.equal(cn('px-2', 'px-4'), 'px-4')
    })

    it('should handle object syntax', () => {
      assert.equal(cn({
        'active': true,
        'disabled': false,
        'text-lg': true
      }), 'active text-lg')
    })
  })
})