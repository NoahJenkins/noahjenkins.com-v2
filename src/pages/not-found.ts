import { html } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'

export function notFoundPage(): Page {
  return {
    path: '/404',
    title: 'Page Not Found',
    description: 'The page you are looking for does not exist.',
    noIndex: true,
    body: html`<section>
      <h1 class="mb-8 text-2xl font-semibold tracking-tighter">404 - Page Not Found</h1>
      <p class="mb-4">The page you are looking for does not exist.</p>
    </section>`,
  }
}
