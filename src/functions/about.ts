/**
 * Vercel function for /about. Vercel stores its answer for an hour and serves
 * the stored page to everyone (Incremental Static Regeneration, set up in
 * scripts/build.ts). Any status other than 200 keeps the last good page.
 */
import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { renderDocument, type Assets } from '../components/document.ts'
import { getGitHubProfile } from '../lib/github.ts'
import { aboutPage } from '../pages/about.ts'

const assets: Assets = JSON.parse(fs.readFileSync(new URL('../../assets.json', import.meta.url), 'utf8'))

export default async function handler(_request: IncomingMessage, response: ServerResponse): Promise<void> {
  try {
    const document = renderDocument(aboutPage(await getGitHubProfile()), assets)
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(document)
  } catch (error) {
    console.error('Keeping the stored About page:', error)
    response.writeHead(503, { 'Content-Type': 'text/plain' }).end('GitHub is unavailable')
  }
}
