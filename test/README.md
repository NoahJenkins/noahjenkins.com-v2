# Tests

| Folder | What it tests | Runs with |
| --- | --- | --- |
| `lib/` | The modules in `src/lib/`: templates, Markdown, README parser, encoders, GitHub API, terminal commands, gradients | `pnpm test` |
| `site/` | The built site: routes, headers, metadata, links, CSS classes, scripts, the About function. Builds to a temporary folder without network access | `pnpm test` |
| `github/` | Workflow and Dependabot files | `pnpm test` |
| `ui/` | The site in Chromium, Firefox, WebKit, and two phone sizes | `pnpm test:ui` |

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
- The phone projects skip `ui/terminal*.spec.ts`: the terminal is made for a keyboard.
- `github/yaml.ts` reads the YAML that our workflow files use, and throws on anything else.
- When a test in `site/` reports a class without a CSS rule, add the rule to `src/styles/`.
