# Tests

| Folder | What it tests | Runs with |
| --- | --- | --- |
| `lib/` | The modules in `src/lib/`: templates, Markdown, README parser, encoders, GitHub API, terminal commands, gradients | `pnpm test` |
| `site/` | The built site: routes, headers, metadata, links, CSS classes, scripts, the About function. Builds to a temporary folder without network access | `pnpm test` |
| `github/` | Workflow and Dependabot files | `pnpm test` |
| `ui/` | What only a browser can show: focus, dialogs, animation, audio, menus | `pnpm test:ui` |

```bash
pnpm test                               # all unit tests, with coverage
pnpm test:watch
node --test test/lib/markdown.test.ts   # one file
pnpm test:ui --project=chromium         # one browser
pnpm test:ui:debug
```

## Notes

- The runner is `node:test` with `node:assert/strict`. There is no configuration file.
- Node.js removes the types and does not check them. `pnpm typecheck` does. Use relative imports with the `.ts` extension.
- `pnpm test:ui` builds the site and serves it with `scripts/serve.ts`, which reads the routes that Vercel uses.
- Chromium runs every test in `ui/`. Firefox and WebKit run only tests with the tag `@engines`, and the two phones only tests with `@phone`. Add a tag when the result can differ there: focus, dialogs, dragging, media, animation, downloads, colors. Text that our own code computes is the same everywhere.
- Test text that a function returns in `lib/`, and static HTML in `site/`, not in `ui/`.
- `github/yaml.ts` reads the YAML that our workflow files use, and throws on anything else.
- When a test in `site/` reports a class without a CSS rule, add the rule to `src/styles/`.
