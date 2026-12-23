# ADR 0012: Build the Site Without npm Packages

**Status:** accepted  
**Date:** 2026-12-23

## Context

The site is mostly static text with a few interactive parts. It needed 261 locked npm packages. Those packages caused weekly update pull requests, security alerts, an automated repair system and 336 KB of compressed download for a page of text. Almost none of that work improved the site.

## Options considered

1. **Keep Next.js and remove what we can**
   - Pros: no rewrite
   - Cons: Next.js and React alone keep most of the package tree and all of the client JavaScript

2. **Use a smaller site generator (Astro, Eleventy)**
   - Pros: ready-made Markdown, images and routing
   - Cons: still one hundred or more packages, and still updates for features that we do not use

3. **Use Node.js and web standards only**
   - Pros: nothing to update in the site or its build; small pages; any part can be read in a few minutes
   - Cons: we own a template function, a Markdown subset, a README parser and an audio waveform

## Decision

Adopt **Option 3**.

- `scripts/build.ts` writes static pages in Vercel's Build Output API format with Node.js 24 only.
- No npm package may be a dependency of the site or its build. TypeScript, `@types/node` and Playwright are development tools.
- Library code is not copied into the repository or loaded from a CDN to avoid this rule. Licensed data (icon paths, base CSS) keeps its notice.
- TypeScript stays on version 6, which is one package. Dependabot ignores its major updates.
- One Vercel function serves `/about` with Incremental Static Regeneration.
- Output escapes by default, which extends ADR 0005. The GitHub README is parsed and rebuilt from an allowlist, not filtered.

This replaces the component rules of ADR 0002; the shared pieces are now functions in `src/components/`.

## Consequences

- Dependabot has six npm packages left to watch.
- New needs are met with platform features first. A package needs a new ADR.
- Blog posts support a fixed Markdown subset. The build stops on anything else.
- Images and share images are prepared before the commit, not on request.
- Measurements before and after: [context note](../context/2026-12-23-framework-free-rebuild.md).
