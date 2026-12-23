import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseYaml } from './yaml.ts'

describe('parseYaml', () => {
  it('reads the syntax that workflows and lockfiles use', () => {
    const source = `# comment
on:
  push:
    branches: [ main, 'release/**' ]
jobs:
  build:
    name: "Build: all" # trailing comment
    if: github.actor != 'x' && true
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
        with: { persist-credentials: false }

      - run: |
          echo "# not a comment"

          exit 1
    env:
      EMPTY:
      URL: https://example.com/#hash
    note: >-
      two
      lines
  list:
  - a
  - 1.5
  'quoted@1.0.0(peer)': {}
`
    assert.deepEqual(parseYaml(source), {
      on: { push: { branches: ['main', 'release/**'] } },
      jobs: {
        build: {
          name: 'Build: all',
          if: "github.actor != 'x' && true",
          'timeout-minutes': 10,
          steps: [
            { uses: 'actions/checkout@v4', with: { 'persist-credentials': false } },
            { run: 'echo "# not a comment"\n\nexit 1\n' },
          ],
          env: { EMPTY: null, URL: 'https://example.com/#hash' },
          note: 'two lines',
        },
        list: ['a', 1.5],
        'quoted@1.0.0(peer)': {},
      },
    })
  })

  const refused = {
    anchors: 'a: &x 1',
    aliases: 'a: *x',
    tags: 'a: !!str 1',
    'merge keys': 'a:\n  <<: *x',
    'complex keys': '? a\n: 1',
    'several documents': 'a: 1\n---\nb: 2',
    tabs: 'a:\n\tb: 1',
    'duplicate keys': 'a: 1\na: 2',
    'values that continue on the next line': 'a: one\n  two',
    'numbers in other notations': 'a: 0x10',
    'nested mapping on one line': 'a: b: c',
    'flow values over several lines': 'a: [1,\n  2]',
    'wrong indentation': 'a:\n    b: 1\n  c: 2',
  }
  for (const [name, source] of Object.entries(refused)) {
    it(`refuses ${name}`, () => {
      assert.throws(() => parseYaml(source))
    })
  }
})
