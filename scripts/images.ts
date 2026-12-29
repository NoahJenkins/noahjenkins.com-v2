/**
 * Draws the images that pages need and public/ does not have yet: the share card
 * for the site, one for each post without an image, and the WebP copies listed in
 * src/lib/images.ts. To draw one again, delete it first. Commit the results. Needs `pnpm exec playwright install chromium`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { getBlogPosts } from '../src/lib/blog.ts'
import { html, type Raw } from '../src/lib/html.ts'
import { IMAGES } from '../src/lib/images.ts'
import { HEADLINE } from '../src/pages/home.ts'

const PUBLIC = path.join(import.meta.dirname, '../public')
const WEBP_QUALITY = 0.82

function save(file: string, data: Buffer): void {
  fs.writeFileSync(file, data)
  console.log(`${path.relative(PUBLIC, file)}: ${Math.round(data.length / 1024)} KB`)
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })

async function drawCard(name: string, body: Raw): Promise<void> {
  const file = path.join(PUBLIC, 'og', `${name}.png`)
  if (fs.existsSync(file)) return
  await page.setContent(body.value)
  save(file, await page.screenshot())
}

// The colors, the mark and the headline of the home page.
await drawCard(
  'default',
  html`<body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 0,#3d2e0c,#000 70%);color:#e5e7eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue','Noto Sans',Arial,sans-serif">
    <div style="width:168px;height:168px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(to right,#fecb3e,#ffb43f);color:#000;font-size:76px;font-weight:700">NJ</div>
    <h1 style="margin:12px 0 4px;font-size:136px;line-height:1.4;background:linear-gradient(to right,#fecb3e,#ffb43f);background-clip:text;color:transparent">Noah Jenkins</h1>
    <p style="margin:0;font-size:49px">${HEADLINE}</p>
  </body>`,
)

for (const post of getBlogPosts()) {
  if (post.metadata.image) continue
  await drawCard(
    post.slug,
    html`<body style="margin:0;height:100vh;display:flex;align-items:center;background:white"><h1 style="padding:0 32px;font:36px/1.1 Helvetica,Arial,sans-serif">${post.metadata.title}</h1></body>`,
  )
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
