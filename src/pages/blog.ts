import { icon } from '../components/icons.ts'
import { delay, dots, hero } from '../components/ui.ts'
import { formatDate, readingMinutes, type BlogPost } from '../lib/blog.ts'
import { html, type Raw } from '../lib/html.ts'
import { heroImage } from '../lib/images.ts'
import { renderMarkdown } from '../lib/markdown.ts'
import type { Page } from '../lib/page.ts'
import { encodePathSegment } from '../lib/security.ts'
import { BASE_URL } from '../lib/site.ts'

export function postPath(post: BlogPost): string {
  return `/blog/${encodePathSegment(post.slug)}`
}

/** Drawn by scripts/share-images.ts for posts that have no image of their own. */
export function shareImage(post: BlogPost): string {
  return post.metadata.image ?? `/og/${encodePathSegment(post.slug)}.png`
}

function tags(post: BlogPost, classes: string): Raw | undefined {
  if (!post.metadata.tags) return undefined
  return html`<div class="flex flex-wrap gap-2 ${classes}">
    ${post.metadata.tags.map(
      (tag) => html`<span class="py-1 bg-gradient-to-r from-[#fecb3e]/20 to-[#ffb43f]/20 text-[#fecb3e] rounded-full border border-[#fecb3e]/30 ${classes === 'mt-4' ? 'px-2 text-xs' : 'px-3 text-sm'}">${tag}</span>`,
    )}
  </div>`
}

function postCard(post: BlogPost, index: number): Raw {
  const { title, summary, publishedAt } = post.metadata
  return html`<article class="enter [animation-duration:0.5s] group" ${delay(index * 0.1)}>
    <a href="${postPath(post)}">
      <div class="bg-black/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:border-[#fecb3e]/30 transition-all duration-300 hover:bg-black/70">
        <div class="flex items-start justify-between mb-4">
          <div class="flex-1">
            <h2 class="text-xl font-semibold text-white mb-3 group-hover:text-[#fecb3e] transition-colors duration-300">${title}</h2>
            ${summary && html`<p class="text-gray-300 text-sm leading-relaxed mb-4">${summary}</p>`}
            <div class="flex items-center space-x-4 text-xs text-gray-400">
              <div class="flex items-center space-x-1">
                ${icon('calendar', 'h-3 w-3')}
                <span>${formatDate(publishedAt)}</span>
              </div>
              <div class="flex items-center space-x-1">
                ${icon('clock', 'h-3 w-3')}
                <span>${readingMinutes(post.content)} min read</span>
              </div>
            </div>
          </div>
          <div class="ml-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">${icon('arrow-right', 'h-5 w-5 text-[#fecb3e]')}</div>
        </div>
        ${tags(post, 'mt-4')}
      </div>
    </a>
  </article>`
}

export function blogPage(posts: readonly BlogPost[]): Page {
  return {
    path: '/blog',
    title: 'Blog',
    description:
      'Thoughts on technology, development, and life. Sharing insights from my journey as a cloud engineer, web developer, and voice actor.',
    body: html`<div class="min-h-screen bg-black text-white">
      ${hero({
        icon: icon('book-open', 'h-16 w-16 text-[#fecb3e]'),
        title: 'Blog',
        dots: 60,
        content: html`<p class="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            Thoughts on technology, development, and life. Sharing insights from
            my journey as a cloud engineer, web developer, and voice actor.
          </p>
          <div class="enter [animation-delay:0.3s] flex items-center justify-center space-x-2 text-gray-400 mb-8">
            ${icon('calendar', 'h-5 w-5 text-[#fecb3e]')}
            <span>Latest thoughts and tutorials</span>
          </div>`,
      })}
      <section class="py-16 px-4">
        <div class="max-w-4xl mx-auto">
          <div class="text-center mb-12">
            <h2 class="text-3xl font-bold text-white mb-4">Latest Posts</h2>
            <p class="text-gray-400 max-w-2xl mx-auto">
              Explore articles covering web development, cloud engineering,
              best practices, and personal insights from the tech industry.
            </p>
          </div>
          <div class="grid gap-6">${posts.map(postCard)}</div>
        </div>
      </section>
    </div>`,
  }
}

export function blogPostPage(post: BlogPost): Page {
  const { title, summary, publishedAt, image } = post.metadata
  const path = postPath(post)
  return {
    path,
    title,
    ...(summary && { description: summary }),
    route: '/blog/[slug]',
    article: {
      publishedAt,
      image: shareImage(post),
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: title,
        datePublished: publishedAt,
        dateModified: publishedAt,
        description: summary,
        image: BASE_URL + shareImage(post),
        url: BASE_URL + path,
        author: { '@type': 'Person', name: 'Noah Jenkins' },
      },
    },
    body: html`<div class="min-h-screen bg-black text-white">
      <section class="py-16 px-4 bg-gradient-to-br from-black via-gray-900 to-black relative overflow-hidden">
        ${image && heroImage(image)}
        <div class="absolute inset-0 bg-black/60" aria-hidden="true"></div>
        ${dots(60)}
        <div class="max-w-4xl mx-auto relative z-10">
          <div class="mb-6">
            <div class="flex items-center space-x-4 text-sm text-gray-400 mb-4">
              <span class="flex items-center space-x-1">
                <span>📅</span>
                <span>${formatDate(publishedAt)}</span>
              </span>
              <span class="flex items-center space-x-1">
                <span>⏱️</span>
                <span>${readingMinutes(post.content)} min read</span>
              </span>
            </div>
            <h1 class="text-4xl md:text-5xl font-bold mb-6 text-white leading-tight">${title}</h1>
            ${summary && html`<p class="text-xl text-gray-300 leading-relaxed max-w-3xl">${summary}</p>`}
          </div>
          ${tags(post, 'mt-6')}
        </div>
      </section>
      <section class="py-16 px-4">
        <div class="max-w-4xl mx-auto">
          <article class="prose max-w-none">${renderMarkdown(post.content)}</article>
          <div class="mt-16 pt-8 border-t border-gray-800">
            <a href="/blog" class="inline-flex items-center space-x-2 text-[#fecb3e] hover:text-[#ffb43f] transition-colors duration-300">
              <span>←</span>
              <span>Back to Blog</span>
            </a>
          </div>
        </div>
      </section>
    </div>`,
  }
}
