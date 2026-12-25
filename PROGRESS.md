# Progress

**Current step:** 4 (Layout, artwork, send to layout)

## Finished
- Step 1: data generated from BRIEF.md (276 recipes: 168 + 108). Test 1 passes.
- Step 2: solver and Calculator. Tests 2, 4, 5, 6, 7 pass.
- Step 3: overclocking and Somersloops. Test 3 passes.

## How it is built
`node build.mjs` reads BRIEF.md and `src/`, and writes `index.html`. Tests: `node tests/<name>.mjs` (real browser).

## Choices made
- The last machine of a step is underclocked by default, so production matches the target exactly. Each step can change this.
- The Barlow font (open license, src/fonts/LICENSE) is embedded, so the file works offline.

## Known problems
- satisfactory.wiki.gg is blocked in this environment. Sizes marked "check" are still unconfirmed (`false` in src/02b-data.js, table OTHER).
