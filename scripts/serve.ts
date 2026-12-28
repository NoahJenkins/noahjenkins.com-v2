/**
 * Serves .vercel/output the way Vercel does: the routes and overrides of its
 * config.json, then files. /about is the stored page, not the function.
 * `--dev` rebuilds when a source file changes.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import type { OutputConfig, Route } from '../src/lib/routes.ts'

const ROOT = path.join(import.meta.dirname, '..')
const OUTPUT = path.resolve(ROOT, process.env['OUTPUT_DIR'] ?? '.vercel/output')
const STATIC = path.join(OUTPUT, 'static')
const PORT = Number(process.env['PORT'] ?? 3000)

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.xml': 'application/xml',
}

interface Found {
  file: string
  type: string
}

function findFile(pathname: string, { overrides }: OutputConfig): Found | undefined {
  const name = pathname.slice(1)
  if (name === 'about') return { file: path.join(OUTPUT, 'functions/about.prerender-fallback.html'), type: TYPES['.html']! }
  const renamed = Object.entries(overrides).find(([, override]) => override.path === name)
  if (renamed) return { file: path.join(STATIC, renamed[0]), type: renamed[1].contentType! }
  if (name in overrides) return undefined
  const file = path.join(STATIC, name || 'index.html')
  const isInside = file.startsWith(STATIC + path.sep)
  if (!isInside || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return undefined
  return { file, type: TYPES[path.extname(file)] ?? 'application/octet-stream' }
}

function matches(route: Route, url: URL): RegExpExecArray | null {
  if (!(route.has ?? []).every(({ key, value }) => url.searchParams.get(key) === value.eq)) return null
  return new RegExp(route.src ?? '^$').exec(url.pathname)
}

const server = http.createServer((request, response) => {
  try {
    // A request for "//host/" is a path, not another host.
    const url = new URL(`http://localhost:${PORT}${request.url ?? '/'}`)
    const config: OutputConfig = JSON.parse(fs.readFileSync(path.join(OUTPUT, 'config.json'), 'utf8'))
    const headers: Record<string, string> = { 'Cache-Control': 'public, max-age=0, must-revalidate' }
    let pathname = decodeURIComponent(url.pathname)
    let status = 200
    let found: Found | undefined
    let isRouted = false

    for (const route of config.routes) {
      if (route.handle === 'filesystem') {
        found = findFile(pathname, config)
        if (found) break
        isRouted = false
        continue
      }
      // The first match decides, unless it says to continue.
      const match = isRouted ? null : matches(route, url)
      if (!match) continue
      isRouted = !route.continue
      for (const [name, value] of Object.entries(route.headers ?? {})) {
        headers[name] = value.replace(/\$(\d)/g, (_reference, group: string) => match[Number(group)] ?? '')
      }
      if (route.dest) pathname = decodeURIComponent(route.dest)
      if (route.status) status = route.status
      if (headers['Location']) {
        response.writeHead(status, { Location: headers['Location'] + url.search }).end()
        return
      }
      if (route.status) {
        found = findFile(pathname, config)
        break
      }
    }
    if (!found) throw new Error(`Nothing to serve for ${pathname}`)

    let body: Buffer = fs.readFileSync(found.file)
    headers['Content-Type'] = found.type
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '')
    if (range) {
      // Safari plays audio only from servers that answer range requests.
      const start = Number(range[1])
      const end = Math.min(Number(range[2] || body.length - 1), body.length - 1)
      headers['Content-Range'] = `bytes ${start}-${end}/${body.length}`
      body = body.subarray(start, end + 1)
      status = 206
    } else if (/^text|xml|svg/.test(found.type) && /\bgzip\b/.test(String(request.headers['accept-encoding']))) {
      body = gzipSync(body)
      headers['Content-Encoding'] = 'gzip'
    }
    response.writeHead(status, { ...headers, 'Accept-Ranges': 'bytes', 'Content-Length': body.length })
    response.end(request.method === 'HEAD' ? undefined : body)
  } catch (error) {
    if (!(error instanceof URIError)) console.error(error)
    response.writeHead(error instanceof URIError ? 400 : 500).end()
  }
})

if (process.argv.includes('--dev')) {
  const rebuild = () =>
    spawnSync(process.execPath, [...process.execArgv, path.join(ROOT, 'scripts/build.ts')], { stdio: 'inherit' })
  rebuild()
  let timer: NodeJS.Timeout | undefined
  for (const folder of ['src', 'content', 'public']) {
    fs.watch(path.join(ROOT, folder), { recursive: true }, () => {
      clearTimeout(timer)
      timer = setTimeout(rebuild, 50)
    })
  }
}

server.listen(PORT, () => {
  // With PORT=0 the system chooses the port.
  const { port } = server.address() as AddressInfo
  console.log(`Serving http://localhost:${port}`)
})
