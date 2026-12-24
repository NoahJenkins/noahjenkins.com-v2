# Rebuild without Next.js: measurements

Decision: [ADR 0012](../adr/0012-build-the-site-without-npm-packages.md). Plan and audit: [plan](../plans/2026-12-23-framework-free-site.md).

## Packages and build

| | Next.js (`ef15a64`) | Now |
| --- | --- | --- |
| Locked npm packages | 261 | 6 (all development tools) |
| `node_modules` | 499 MB | 45 MB |
| Install, warm cache | 6.7 s | 0.2 s; Vercel skips it |
| Build | 6.9 s | 0.5 s |
| `pnpm audit` | clean | clean |

The six packages: `typescript`, `@types/node`, `undici-types`, `@playwright/test`, `playwright`, `playwright-core`.

## Page speed

Method: Chromium, 390×844 at 2×, 150 ms latency, 1.6 Mbit/s, CPU slowed 4 times, no cache. Both sites ran on the same Mac. Each value is the median of 5 runs that alternated between old and new. Analytics and tracker requests were blocked on both sides. Times are in milliseconds, sizes are compressed.

| Page | First content | Largest content | Headline visible | Work on main thread | JavaScript | Download | Requests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 744 → 228 | 1760 → 1288 | 1021 → 548 | 293 → 169 | 166 → 1 KB | 329 → 13 KB | 16 → 2 |
| `/about` | 1160 → 228 | 1976 → 1104 | 1440 → 567 | 396 → 130 | 167 → 1 KB | 336 → 16 KB | 17 → 2 |
| `/blog` | 728 → 236 | 1536 → 1072 | 1005 → 539 | 210 → 113 | 167 → 1 KB | 336 → 12 KB | 19 → 2 |
| `/projects` | 748 → 228 | 1544 → 1088 | 1016 → 551 | 242 → 109 | 167 → 1 KB | 335 → 15 KB | 17 → 2 |
| `/voices` | 704 → 240 | 1516 → 1092 | 981 → 555 | 282 → 164 | 186 → 4 KB | 350 → 17 KB | 18 → 3 |
| `/terminal` | 728 → 240 | 728 → 252 | – | 264 → 121 | 168 → 13 KB | 327 → 23 KB | 17 → 7 |
| `/tools/css-generator` | 732 → 228 | 1536 → 1080 | 998 → 551 | 222 → 111 | 171 → 13 KB | 334 → 26 KB | 17 → 8 |
| `/connections` | 740 → 240 | 1544 → 1080 | 1015 → 539 | 190 → 100 | 167 → 1 KB | 329 → 12 KB | 17 → 2 |
| 404 page | 728 → 240 | 728 → 260 | 694 → 230 | 150 → 60 | 166 → 1 KB | 325 → 11 KB | 16 → 2 |
| Post, text only (2020) | 744 → 240 | 744 → 284 | 687 → 243 | 175 → 85 | 166 → 1 KB | 328 → 14 KB | 16 → 2 |
| Post, hero image (2025) | 736 → 232 | 748 → 500 | 685 → 237 | 183 → 83 | 172 → 1 KB | 345 → 35 KB | 19 → 3 |
| Post, large image (2026) | 752 → 228 | 2480 → 868 | 694 → 235 | 193 → 96 | 166 → 1 KB | 433 → 99 KB | 17 → 3 |

- Blocking time was already near zero (0 to 8 ms) and is now 0.
- Layout shift was 0 on most pages. The 2026 post went from 0.082 to 0.
- Largest content on pages with an entrance animation stays above one second because the browser waits for the 0.8-second fade. The animation is part of the design and was kept.
- No page got slower or larger.
- The production site was not measured: it answers automated clients with a bot challenge.

## Comparison with the old site

Every page was captured at 390, 820 and 1440 pixels, with a light and a dark system theme, and compared pixel by pixel. So were hover and focus states, the open menu, the terminal window, generator states, the waveform during playback, and the text of all terminal commands.

Differences that remain:

- The footer and the entries for this site name Node.js and TypeScript instead of Next.js and Tailwind CSS. The longer text makes the phone projects page 23 pixels taller.
- The About page is 16 pixels shorter: the old page had two empty paragraphs next to README images.
- The 2026 post is 2 pixels shorter: the image border is now inside its set size.
- The terminal window fits a phone screen. Before, it was 800 pixels wide and cut off on both sides.
- Waveform bars can differ by one pixel.
- With reduced motion, the headline shows complete at once.

## Defects found and left alone

These need a decision about content or design, so this change does not touch them.

- With a light system theme, blog paragraphs are nearly unreadable and the 404 page has a white background. Fixed the same day in a later change.
- "Let's Connect" on the home page does nothing.
- The 2020 post starts with a stray "e". Fixed the same day in a later change.
- The Geist fonts were downloaded on every page but never used. They are gone; all text renders in the system font, as before. `AGENTS.md` still names Geist.
