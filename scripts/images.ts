/**
 * Draws the images that pages need and public/ does not have yet: a share card
 * for each post without an image, and the WebP copies listed in
 * src/lib/images.ts. Commit the results. Needs `pnpm exec playwright install chromium`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { getBlogPosts } from '../src/lib/blog.ts'
import { html } from '../src/lib/html.ts'
import { IMAGES } from '../src/lib/images.ts'

const PUBLIC = path.join(import.meta.dirname, '../public')
const WEBP_QUALITY = 0.82

function save(file: string, data: Buffer): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, data)
  console.log(`${path.relative(PUBLIC, file)}: ${Math.round(data.length / 1024)} KB`)
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })

for (const post of getBlogPosts()) {
  const file = path.join(PUBLIC, 'og', `${post.slug}.png`)
  if (post.metadata.image || fs.existsSync(file)) continue
  await page.setContent(
    html`<body style="margin:0;height:100vh;display:flex;align-items:center;background:white"><h1 style="padding:0 32px;font:36px/1.1 Helvetica,Arial,sans-serif">${post.metadata.title}</h1></body>`.value,
  )
  save(file, await page.screenshot())
}

for (const [source, { width, height, webp }] of Object.entries(IMAGES)) {
  const original = fs.readFileSync(path.join(PUBLIC, source)).toString('base64')
  for (const target of webp) {
    const file = path.join(PUBLIC, source.replace(/\.\w+$/, `-${target}.webp`))
    if (fs.existsSync(file)) continue
    const encoded = await page.evaluate(
      async ({ original, target, height, quality }) => {
        const image = new Image()
        image.src = `data:image/png;base64,${original}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = target
        canvas.height = height
        const context = canvas.getContext('2d')!
        context.imageSmoothingQuality = 'high'
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/webp', quality)
      },
      { original, target, height: Math.round((target * height) / width), quality: WEBP_QUALITY },
    )
    save(file, Buffer.from(encoded.slice(encoded.indexOf(',') + 1), 'base64'))
  }
}

await browser.close()
