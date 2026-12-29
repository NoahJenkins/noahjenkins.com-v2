export interface ColorStop {
  id: string
  color: string
  /** Percent. */
  position: number
}

export interface GradientConfig {
  type: 'linear' | 'radial' | 'conic'
  angle: number
  colors: readonly ColorStop[]
}

export type CodeFormat = 'css' | 'scss' | 'tailwind'

const stops = (...colors: [string, number][]): ColorStop[] =>
  colors.map(([color, position], index) => ({ id: String(index + 1), color, position }))

export const DEFAULT_GRADIENT: GradientConfig = {
  type: 'linear',
  angle: 90,
  colors: stops(['#fecb3e', 0], ['#ffb43f', 100]),
}

export const PRESETS: readonly GradientConfig[] = [
  { type: 'linear', angle: 45, colors: stops(['#ff6b6b', 0], ['#4ecdc4', 100]) },
  { type: 'linear', angle: 135, colors: stops(['#667eea', 0], ['#764ba2', 100]) },
  { type: 'radial', angle: 0, colors: stops(['#ff9a9e', 0], ['#fecfef', 50], ['#fecfef', 100]) },
  { type: 'linear', angle: 90, colors: stops(['#a8edea', 0], ['#fed6e3', 100]) },
]

export function sortStops(colors: readonly ColorStop[]): ColorStop[] {
  return colors.toSorted((a, b) => a.position - b.position)
}

export function nextStopPosition(colors: readonly ColorStop[]): number {
  if (colors.length === 0) return 50
  return Math.min(100, Math.max(...colors.map(({ position }) => position)) + 20)
}

export function generateCSS({ type, angle, colors }: GradientConfig): string {
  const list = sortStops(colors)
    .map(({ color, position }) => `${color} ${position}%`)
    .join(', ')
  if (type === 'radial') return `radial-gradient(circle, ${list})`
  if (type === 'conic') return `conic-gradient(from ${angle}deg, ${list})`
  return `linear-gradient(${angle}deg, ${list})`
}

export function generateCode(format: CodeFormat, config: GradientConfig): string {
  const gradient = generateCSS(config)
  const fallback = sortStops(config.colors)[0]!.color
  switch (format) {
    case 'css':
      return `.gradient-element {
  /* Fallback for older browsers */
  background: ${fallback};
  background: ${gradient};
}`
    case 'scss':
      return `$gradient: ${gradient};

.gradient-element {
  // Fallback for older browsers
  background: ${fallback};
  background: $gradient;
}`
    case 'tailwind':
      return `// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      backgroundImage: {
        'custom-gradient': '${gradient}',
      }
    }
  }
}

// Usage in HTML
// <div class="bg-custom-gradient">Your content</div>`
    default:
      return ''
  }
}
