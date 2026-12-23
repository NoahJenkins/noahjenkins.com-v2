import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { formatDate } from '../../../app/blog/format-date.ts'

describe('formatDate', () => {
  beforeEach(() => {
    // Mock current date to ensure consistent tests
    mock.timers.enable({ apis: ['Date'], now: new Date('2024-07-30T12:00:00Z') })
  })

  afterEach(() => {
    mock.timers.reset()
  })

  describe('without relative time', () => {
    it('should format date without relative time by default', () => {
      const result = formatDate('2024-07-15')
      assert.equal(result, 'July 15, 2024')
    })

    it('should handle dates with time component', () => {
      const result = formatDate('2024-07-15T10:30:00Z')
      assert.equal(result, 'July 15, 2024')
    })

    it('should format dates from different years', () => {
      const result = formatDate('2023-12-25')
      assert.equal(result, 'December 25, 2023')
    })

    it('should format dates from different months', () => {
      const result = formatDate('2024-01-01')
      assert.equal(result, 'January 1, 2024')
    })
  })

  describe('with relative time', () => {
    it('should show years ago for old dates', () => {
      const result = formatDate('2022-07-30', true)
      assert.equal(result, 'July 30, 2022 (2y ago)')
    })

    it('should show months ago for dates from earlier months', () => {
      const result = formatDate('2024-05-30', true)
      assert.equal(result, 'May 30, 2024 (2mo ago)')
    })

    it('should show days ago for recent dates', () => {
      const result = formatDate('2024-07-25', true)
      assert.equal(result, 'July 25, 2024 (5d ago)')
    })

    it('should show "Today" for current date', () => {
      const result = formatDate('2024-07-30', true)
      assert.equal(result, 'July 30, 2024 (Today)')
    })

    it('should handle dates with time and show relative', () => {
      const result = formatDate('2024-07-28T15:30:00Z', true)
      assert.equal(result, 'July 28, 2024 (2d ago)')
    })
  })

  describe('date format handling', () => {
    it('should add time component to dates without T', () => {
      const result = formatDate('2024-07-15')
      assert.equal(result, 'July 15, 2024')
    })

    it('should preserve existing time component', () => {
      const result = formatDate('2024-07-15T14:30:00Z')
      assert.equal(result, 'July 15, 2024')
    })

    it('should handle edge case of same date different year', () => {
      const result = formatDate('2023-07-30', true)
      assert.equal(result, 'July 30, 2023 (1y ago)')
    })
  })

  describe('edge cases', () => {
    it('should handle February dates correctly', () => {
      const result = formatDate('2024-02-29', true) // Leap year
      assert.equal(result, 'February 29, 2024 (5mo ago)')
    })

    it('should handle year boundaries', () => {
      mock.timers.setTime(Date.parse('2024-01-01T12:00:00Z'))
      const result = formatDate('2023-12-31', true)
      assert.equal(result, 'December 31, 2023 (1y ago)')
    })

    it('should handle month boundaries', () => {
      mock.timers.setTime(Date.parse('2024-08-01T12:00:00Z'))
      const result = formatDate('2024-07-31', true)
      assert.equal(result, 'July 31, 2024 (1mo ago)')
    })
  })
})