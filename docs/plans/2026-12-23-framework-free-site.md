# Rebuild noahjenkins.com without Next.js or React

Status: approved for execution by Noah's request of 2026-12-23. Decision record: [ADR 0012](../adr/0012-build-the-site-without-npm-packages.md).

## Goal

The site keeps its look, content, URLs and features. The site and its build use no npm package. The lockfile goes from 261 packages to 6, all of them development tools (TypeScript, Node.js types, Playwright).

## Audit of the Next.js site (commit `ef15a64`)

### Routes

| Path | Result | Notes |
| --- | --- | --- |
| `/`, `/projects`, `/connections`, `/voices`, `/terminal`, `/tools/css-generator` | 200, static | |
| `/blog`, `/blog/<slug>` (6 posts) | 200, static | hourly revalidation had no effect: posts only change with a deploy |
| `/about` | 200, revalidated hourly | GitHub README and statistics |
| `/rss` | 200 `text/xml` | |
| `/sitemap.xml`, `/robots.txt` | 200 | |
| `/og?title=…` | 200 PNG 1200×630, drawn on request | default title was the starter template's name |
| `/assets/images/*`, `/assets/audio/*` | 200, `immutable` for one year | |
| `/_next/image` | resized images | only used by our own markup |
| any path with a trailing slash | 308 to the path without it | |
| everything else, including `/tools` and `/blog/<unknown>` | 404 page | |

### Interactions

Mobile menu; active navigation item; reveal on scroll; typing headline; terminal page and terminal window (Ctrl/Cmd+`, Escape, click outside, drag, resize, history, 16 commands); gradient generator (type, angle, stops, presets, reset, three previews, three code formats, copy, download); two audio players (play, skip, seek on the waveform, speed, volume, download); `Cmd`/`Ctrl` label in the footer.

### External requests

Metricool tracker, Vercel Analytics, Vercel Speed Insights, README images (`raw.githubusercontent.com`, `img.shields.io`). GitHub API from the server only.

### What each package did, and what does it now

| Package | Replacement |
| --- | --- |
| `next`, `react`, `react-dom` | `scripts/build.ts`, template functions, Vercel Build Output API |
| `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `tailwind-merge`, `clsx`, `class-variance-authority` | plain CSS files with the same class names; no class merging is needed once each string is written out |
| `react-markdown`, `remark-gfm` | `src/lib/markdown.ts` |
| `sugar-high` | a short highlighter for inline code, the only code in the posts |
| `sanitize-html` | nothing to sanitize: `src/lib/readme.ts` parses the README and builds new HTML from an allowlist |
| `wavesurfer.js` | `<audio>`, Web Audio decoding and a canvas |
| `lucide-react` | the 35 icons in use, as SVG paths with their licence |
| `geist` | nothing, see "Findings" |
| `next-themes` | nothing, it was never imported |
| `@vercel/analytics`, `@vercel/speed-insights` | the two script tags that Vercel serves from our own domain |
| `js-yaml` | a strict reader for the YAML subset in our workflow files (tests only) |
| `typescript` 7 (22 locked packages) | `typescript` 6 (1 locked package) |

### Findings

- The Geist fonts were preloaded (141 KB) on every page but never applied: the CSS never set `font-family` to them. All text renders in the system font. Shipping them would change the look, so they are dropped.
- With a light system theme, blog paragraphs and the 404 page are near-black on black. Existing defect. Kept as is here and reported, because this change must not alter the design.
- "Let's Connect" on the home page is a button without an action. Kept and reported.
- `2020-03-02-slow-and-steady.mdx` starts with `e---`, so a stray "e" shows above the post. Kept and reported.
- Buttons contained links and links contained buttons, which is invalid HTML and gives keyboard users two stops for one action.
- The close dot of the terminal was a `<div>` that the keyboard could not reach. The terminal window did not hold focus or give it back.
- Icon-only audio buttons, the speed menu and the volume slider had no accessible name.

## Design

### Build

`node scripts/build.ts` writes `.vercel/output/` ([Build Output API v3](https://vercel.com/docs/build-output-api/v3)):

- `static/`: one HTML file per page, client scripts with a content hash in the name, `public/`, RSS, sitemap, robots.
- `functions/about.func/`: the only server code, see "About".
- `config.json`: every route, redirect, header and the 404 rule.

`scripts/serve.ts` reads that same `config.json`, so tests and local work use the routing that Vercel uses. Client TypeScript is compiled with `stripTypeScriptTypes` from `node:module`.

`vercel.json` turns the framework preset off, skips the install and sets the build command. No dashboard setting changes.

### Templates and escaping

`src/lib/html.ts` has one tagged template, `html`. It escapes every value unless the value is a `Raw` object, which only `html` and `raw` create. A missing escape therefore shows as visible markup, not as an injection. JSON-LD, XML and URL segments keep their encoders from ADR 0005.

### Markdown

`src/lib/markdown.ts` supports what the posts use and stops the build on anything it recognises but cannot render, so a post never publishes broken. Raw HTML in posts is an error. Front matter reads the same way as before.

### CSS

The compiled Tailwind output becomes three readable files: `base.css`, `utilities.css` (one rule for each class in use) and `site.css`. The build puts them in the page. A test fails when a page uses a class that has no rule. New styles are ordinary CSS.

### Client scripts

`site.ts` on every page (menu, reveal, footer label, terminal shortcut, tracker), then `terminal.ts`, `gradient.ts` and `audio.ts` only where they are needed. The typing headline is a small inline script, so that it starts with the first paint. The terminal window loads its code on first use. All text is in the HTML and readable without JavaScript. All motion respects `prefers-reduced-motion`.

### Images

WebP copies of the two large PNGs, made by `scripts/images.ts` and committed, with `srcset`. The originals stay at their URLs.

### About page

A Vercel function with Incremental Static Regeneration, one hour, free on the Hobby plan. It uses the same templates as the build.

- Visitors always get a stored page; GitHub is never called while someone waits.
- The build stores a first copy. If GitHub is down during the build, that copy has the fixed text and no statistics.
- If GitHub fails later, the function answers 503. Vercel then keeps the last good page and tries again.
- `GITHUB_TOKEN` stays optional and is only used in the request header on the server.

The README counts as hostile input. A tokenizer reads it, and new HTML is written through the escaping template. Only listed tags, attributes and three style properties exist in that output. Links must be `https:` or `mailto:`, images `https:`.

### Share images

Each post without an image gets a committed PNG. `scripts/images.ts` draws them with Playwright's browser on a developer machine. The build fails when one is missing. Pages link to the PNG directly. Old `/og?title=…` links map to the same files; an unknown title gets a general card.

### Tests and CI

The five required check names stay. "Build Check" looks for `.vercel/output`. Unit tests cover the libraries and the built site (links, classes, titles, headers, routes). Playwright keeps its scenarios and gains keyboard, audio, generator and no-JavaScript cases, and runs against the built output.

`pr-repair.json`, the pre-commit configuration, the blog post skill and the docs name the new paths. Dependabot ignores TypeScript major updates: version 7 would add 21 packages for a tool that checks types in CI. Remove that rule when version 7 ships as one package.

## What changes for visitors

- Pages load faster. Navigation is a normal page load; browsers that support speculation rules fetch the next page on hover.
- The typing headline is in the HTML, so it shows without JavaScript and to search engines.
- Terminal, menu and audio controls work better with a keyboard and a screen reader.
- The footer and the project lists name the real technology.

## What is given up

- `/og` no longer draws arbitrary titles.
- New blog posts can use only the supported Markdown.
- A new post without an image needs one command to make its share image.
- Automatic image resizing: new images need an entry in `src/lib/images.ts` and one command.

## Rollback

Revert the merge commit: it restores the Next.js source, the lockfile and `vercel.json`. Vercel's "Instant Rollback" to the previous deployment is faster and needs no build. No data, domain, secret or dashboard setting changes, so nothing else has to be undone.

## Steps

- [x] Audit, baseline measurements, screenshots of the old site
- [x] Templates, CSS, pages, client scripts, build, server
- [x] Markup, screenshot and interaction comparison with the old site
- [x] Tests, CI, automation settings, docs
- [x] Before/after measurements in `docs/context/`
- [ ] Preview deployment check, review, merge, live check

## Review of this plan against the audit

- Trailing slash: Next.js redirects `/about/`; the route rule must not turn `//example.com/` into an open redirect. Covered by a unit test.
- `HEAD` requests, unknown methods and query strings on static pages are handled by Vercel's file system layer.
- `about.html` and similar names must not become second URLs: the output uses `overrides`, so only the clean path exists.
- The stored About page must not vary by query string: `allowQuery` is empty.
- The footer year was computed in the browser. It is now set at build time and corrected by `site.ts`.
- `localStorage`, cookies and service workers: none on the old site.
