import { html, type Raw } from './html.ts'

interface ImageInfo {
  width: number
  height: number
  /** Widths of the WebP copies, saved next to the original as `<name>-<width>.webp`. */
  webp: readonly number[]
}

/** Every image that a post uses. The build stops when one is missing here. scripts/images.ts makes the copies. */
export const IMAGES: Readonly<Record<string, ImageInfo>> = {
  '/assets/images/2025-review-blog-hero-image.png': { width: 1024, height: 1024, webp: [640, 1024] },
  '/assets/images/agentic_coding_workflow_header.png': { width: 640, height: 640, webp: [640] },
}

function sources(source: string, sizes: string): Raw {
  const info = IMAGES[source]
  if (!info) throw new Error(`${source}: add its size and WebP copies to src/lib/images.ts`)
  const srcset = info.webp.map((width) => `${source.replace(/\.\w+$/, '')}-${width}.webp ${width}w`).join(', ')
  return html`src="${source}" srcset="${srcset}" sizes="${sizes}" width="${info.width}" height="${info.height}"`
}

/** Fills its parent, behind the text. */
export function heroImage(source: string): Raw {
  return html`<img ${sources(source, '100vw')} alt="" fetchpriority="high" class="absolute inset-0 w-full h-full object-cover">`
}

export function postImage(source: string, alt: string): Raw {
  return html`<img ${sources(source, `(min-width: ${IMAGES[source]?.width}px) ${IMAGES[source]?.width}px, 100vw`)} alt="${alt}" loading="lazy" decoding="async" class="rounded-lg border border-gray-800 shadow-xl my-8 max-w-full h-auto">`
}
