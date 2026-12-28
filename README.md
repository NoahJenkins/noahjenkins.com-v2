# Noah Jenkins Portfolio & Blog

The source of [noahjenkins.com](https://noahjenkins.com): portfolio, blog, voice demos, a terminal résumé and a CSS gradient generator.

The site is plain HTML, CSS and JavaScript. A Node.js script builds it from TypeScript templates. Neither the site nor its build uses an npm package; TypeScript, `@types/node` and Playwright are development tools. [ADR 0012](docs/adr/0012-build-the-site-without-npm-packages.md) explains why.

## Quick start

You need Node.js 24. For the tests you also need [pnpm](https://pnpm.io/).

```bash
node scripts/serve.ts --dev      # build, serve on http://localhost:3000, rebuild on changes
```

| Command | Result |
| --- | --- |
| `pnpm dev` | The same as above |
| `pnpm build` | Writes the site to `.vercel/output/` |
| `pnpm start` | Serves the built site |
| `pnpm typecheck` | Checks types |
| `pnpm test` | Unit tests, and tests of the built site |
| `pnpm test:ui` | Playwright tests in Chromium, and in four more browsers where the result can differ. First run `pnpm exec playwright install` |
| `pnpm test:all` | Both test suites |

There are no required environment variables. `GITHUB_TOKEN` is optional: it raises the GitHub API limit for the About page and never leaves the server.

## Repository structure

```text
content/blog/       Blog posts (Markdown with front matter)
public/             Files that are served as they are: images, audio, share cards
src/
  pages/            One function for each page
  components/       Shared pieces: document, navigation, footer, buttons, icons
  client/           Browser scripts
  functions/        The one server function (/about)
  lib/              Templates, Markdown, README parser, GitHub API, routes, feeds
  styles/           base.css (reset, tokens), utilities.css, site.css
scripts/
  build.ts          Builds the site
  serve.ts          Serves the build with the same routes that Vercel uses
  images.ts         Draws share cards and WebP copies
test/               See test/README.md
docs/               Architecture, decisions, plans and notes
```

## How it works

- **Templates.** `` html`…` `` in `src/lib/html.ts` escapes every value. Only `raw()` skips that, for our own markup.
- **Build.** `scripts/build.ts` writes the [Vercel Build Output API](https://vercel.com/docs/build-output-api/v3) format. All routes, redirects and cache headers are in `src/lib/routes.ts`.
- **Browser scripts.** Types are removed, nothing else changes. File names contain a content hash, so browsers keep them for a year.
- **Styles.** Ordinary CSS. The class names look like Tailwind because the site used it before. If a page uses a class without a rule, a test fails: add the rule to `src/styles/`.
- **About page.** Vercel renders it at most once an hour from the GitHub README and statistics. When GitHub is down, visitors get the last good copy. The README is parsed and rebuilt from an allowlist (`src/lib/readme.ts`).

## Pages

| Path | Source | Notes |
| --- | --- | --- |
| `/` | `src/pages/home.ts` | |
| `/about` | `src/pages/about.ts` | GitHub profile |
| `/blog`, `/blog/<slug>` | `src/pages/blog.ts` | Posts from `content/blog/` |
| `/projects` | `src/pages/projects.ts` | |
| `/voices` | `src/pages/voices.ts` | Audio in `public/assets/audio/` |
| `/terminal` | `src/pages/terminal.ts` | Also opens on every page with Ctrl/Cmd+` |
| `/tools/css-generator` | `src/pages/css-generator.ts` | |
| `/connections` | `src/pages/connections.ts` | For QR codes in talks. Not in the navigation |
| `/rss`, `/sitemap.xml`, `/robots.txt` | `src/lib/feeds.ts` | |

## Add a blog post

1. Add `content/blog/YYYY-MM-DD-slug.mdx` with `title` and `publishedAt`. `summary`, `image` and `tags` are optional.
2. If you use a new image, add its size to `src/lib/images.ts`.
3. Run `node scripts/images.ts` and commit the images that it makes.

Posts support headings, paragraphs, flat lists, block quotes, code, bold, italic, links and images. The build stops on other Markdown.

## Deployment

Vercel builds a preview for each pull request, except on `ci/**` and `dependabot/**` branches, and deploys `main` to production. `vercel.json` has the settings. The checks are described in [CI/CD pipeline](docs/architecture/ci-cd-pipeline.md).

## Documentation

- [Architecture](docs/architecture/)
- [Decisions](docs/adr/)
- [Notes](docs/context/)
- [`format-blog-post`](.github/skills/format-blog-post/SKILL.md): an agent skill that turns pasted text into a post

## License

MIT. The repository does not have a LICENSE file yet. Material from others is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
