import type { Raw } from './html.ts'

export interface Page {
  /** URL path, without a trailing slash. */
  path: string
  /** The site name is added, except on the home page. */
  title: string
  description?: string
  body: Raw
  /** Files in src/client/ that this page needs in addition to site.ts. */
  scripts?: readonly string[]
  /** Pattern that groups this page in Speed Insights, when it is not the path. */
  route?: string
  noIndex?: boolean
  article?: {
    publishedAt: string
    /** Path of the share image. */
    image: string
    /** schema.org data for the JSON-LD block. */
    structuredData: unknown
  }
}
