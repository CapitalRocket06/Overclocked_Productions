# Progress

**Current step:** all 10 steps are built and every test in section 12 passes.

## Finished
1. Data generated from BRIEF.md (276 recipes: 168 + 108). Test 1.
2. Solver and Calculator. Tests 2, 4, 5, 6, 7.
3. Overclocking and Somersloops. Test 3.
4. Layout, artwork, Send to layout. Test 8, on 16 chosen factories and 253 random ones.
5. Belts, pipes, flow and animation. Counted on screen at 60, 120 and 270 a minute; 60 frames a second with 151 machines.
6. Floors and lifts, side view. Test 9.
7. Build cost list, compared with a hand calculation.
8. PDF, picture, saving, files, share links. Tests 10 and 12.
9. Ad positions, off, with `?ads=preview`. Test 11.
10. Two-floor example, phone view, light theme, keyboard, touch, reduced motion.

## How it is built
`node build.mjs` reads BRIEF.md and `src/`, and writes `index.html`. `node tests/run.mjs` runs every test in a real browser, three at a time.

## Choices made
- The last machine of a step is underclocked by default, so production matches the target exactly. Each step can change this.
- Send to layout also places belts, splitters, mergers, lifts and foundations. There is a switch for machines only.
- Where several rows share one item, it uses Smart Splitters, Priority Mergers and Valves, because plain ones share evenly and starve a row. Byproducts are used first, so they cannot back up and stop a machine.
- Free "Entry" and "Exit" markers show where items enter and leave the plan. They cost nothing in the build list.
- New belts pick their mark automatically, up to the best belt chosen in the Calculator. Belt speed on screen follows the mark, at 1.2 m of belt for each item.
- Shortfalls under 0.02% count as satisfied, because the game rounds clock speeds.
- A lift is charged one floor hole for each floor it goes up or down. Power Shards and Somersloops inside machines are in the build cost.
- Belt supports, power poles and wire are only counted where they are placed.
- The Barlow font (open license, src/fonts/LICENSE) is embedded, so the file works offline.

- Sizes marked "check", all heights, the stack sizes of Somersloop and Mercer Sphere (50) and the pipe cost (one set of parts for each piece of up to 56 m) were confirmed on satisfactory.wiki.gg. `tests/04-wiki.mjs` holds them. Power poles are 0.8 m wide there and take 1 m here.

## Known problems
- The wiki gives no size for the Priority Power Switch. It is drawn as 2 x 2 m and the page says "size not confirmed".
- Port positions are estimates, because neither the brief nor the wiki lists them. They are in one table, PORTS in src/02b-data.js. The two belts at each end of an Industrial Storage Container are drawn side by side to keep both visible.
- Belts may cross each other in the drawing. In the game, one of them has to go over the other.
- Stage 2 pages (guides, about, privacy.html, ads.txt) are not made yet, as the brief asks.
