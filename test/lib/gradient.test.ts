import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import vm from 'node:vm'
import { generateCode, generateCSS, nextStopPosition, sortStops, type CodeFormat, type ColorStop, type GradientConfig } from '../../src/lib/gradient.ts'

describe('CSS Generator Functions', () => {
  describe('generateCSS', () => {
    it('should generate linear gradient CSS correctly', () => {
      const config: GradientConfig = {
        type: 'linear',
        angle: 90,
        colors: [
          { id: '1', color: '#ff0000', position: 0 },
          { id: '2', color: '#00ff00', position: 100 }
        ]
      }

      const result = generateCSS(config)
      assert.equal(result, 'linear-gradient(90deg, #ff0000 0%, #00ff00 100%)')
    })

    it('should generate radial gradient CSS correctly', () => {
      const config: GradientConfig = {
        type: 'radial',
        angle: 0,
        colors: [
          { id: '1', color: '#ff0000', position: 0 },
          { id: '2', color: '#00ff00', position: 100 }
        ]
      }

      const result = generateCSS(config)
      assert.equal(result, 'radial-gradient(circle, #ff0000 0%, #00ff00 100%)')
    })

    it('should generate conic gradient CSS correctly', () => {
      const config: GradientConfig = {
        type: 'conic',
        angle: 45,
        colors: [
          { id: '1', color: '#ff0000', position: 0 },
          { id: '2', color: '#00ff00', position: 100 }
        ]
      }

      const result = generateCSS(config)
      assert.equal(result, 'conic-gradient(from 45deg, #ff0000 0%, #00ff00 100%)')
    })

    it('should sort color stops by position', () => {
      const config: GradientConfig = {
        type: 'linear',
        angle: 90,
        colors: [
          { id: '1', color: '#ff0000', position: 50 },
          { id: '2', color: '#00ff00', position: 0 },
          { id: '3', color: '#0000ff', position: 100 }
        ]
      }

      const result = generateCSS(config)
      assert.equal(result, 'linear-gradient(90deg, #00ff00 0%, #ff0000 50%, #0000ff 100%)')
    })
  })

  it('sorts a copy, so the editor keeps the order of its rows', () => {
    const colors = [{ id: '1', color: '#ff0000', position: 50 }, { id: '2', color: '#00ff00', position: 0 }]
    assert.deepEqual(sortStops(colors).map(({ id }) => id), ['2', '1'])
    assert.deepEqual(colors.map(({ id }) => id), ['1', '2'])
  })

  describe('generateCode', () => {
    const config: GradientConfig = {
      type: 'linear',
      angle: 45,
      colors: [{ id: '1', color: '#4ecdc4', position: 100 }, { id: '2', color: '#ff6b6b', position: 0 }],
    }
    const gradient = 'linear-gradient(45deg, #ff6b6b 0%, #4ecdc4 100%)'

    it('puts the gradient after the solid fallback, which would hide it otherwise', () => {
      const backgrounds = (format: CodeFormat) =>
        [...generateCode(format, config).matchAll(/^  background: (.+);$/gm)].map(([, value]) => value)
      assert.deepEqual(backgrounds('css'), ['#ff6b6b', gradient])
      assert.deepEqual(backgrounds('scss'), ['#ff6b6b', '$gradient'])
      assert.ok(generateCode('scss', config).startsWith(`$gradient: ${gradient};\n`))
    })

    it('writes a Tailwind configuration that Node.js can load', () => {
      const module = { exports: {} }
      vm.runInNewContext(generateCode('tailwind', config), { module })
      assert.equal(JSON.stringify(module.exports), JSON.stringify({ theme: { extend: { backgroundImage: { 'custom-gradient': gradient } } } }))
    })
  })

  describe('Color Stop Management Logic', () => {
    it('should calculate new color stop position correctly', () => {
      const existingColors: ColorStop[] = [
        { id: '1', color: '#ff0000', position: 0 },
        { id: '2', color: '#00ff00', position: 50 }
      ]
      
      const newPosition = nextStopPosition(existingColors)
      
      assert.equal(newPosition, 70) // 50 + 20
    })

    it('should not exceed 100% position', () => {
      const existingColors: ColorStop[] = [
        { id: '1', color: '#ff0000', position: 0 },
        { id: '2', color: '#00ff00', position: 90 }
      ]
      
      const newPosition = nextStopPosition(existingColors)
      assert.equal(newPosition, 100) // min(100, 90 + 20) = 100
    })

    it('should handle empty colors array', () => {
      const existingColors: ColorStop[] = []
      const newPosition = nextStopPosition(existingColors)
      
      assert.equal(newPosition, 50)
    })
  })
})
