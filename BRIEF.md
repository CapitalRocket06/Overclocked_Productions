# Build brief: Satisfactory factory planner

Claude, this document is your complete set of instructions. Build the whole website described here and give me one finished file called index.html. Everything you need, including every recipe, is in this document.

## Read this first

I pasted this whole document into one message. It is the complete brief, and you will not get more information unless you ask. It is long, so work through it in steps and do not try to write the whole site in one go.
1. Get this document into a file called BRIEF.md before anything else. If my paste arrived as a file, copy that file. Otherwise write it out word for word. Check that all 276 recipe lines are there, then read sections from the file as you need them, because the start of a long conversation can be shortened later. If you have no file tools, tell me and build in smaller replies.
2. Keep a short PROGRESS.md with the current step, what is finished, choices you made and known problems. Update it after every step. If the work is interrupted or I say "continue", read both files and carry on from the next unfinished step.
3. Follow the steps in section 13 in order. For each one: read its sections, build it, run its checks and all earlier ones, fix what fails, then go on. Do not start a step while an earlier check is failing.
4. You do not need my approval between steps. Send me index.html after steps 2, 5, 6 and 10, so I can try it while you keep going.
5. Work in separate source files, one for each code section, with a small script that joins them into the single index.html. I only ever need index.html.
6. If something turns out harder than expected, finish a simpler version that works and tell me. Correct numbers come first, then a smooth layout, then looks.
7. If this message looks cut off, tell me before you start. The last section is 19, "Where the data came from".

## 1. What to deliver

- One self-contained index.html. All HTML, CSS, JavaScript, game data and artwork go inside it. I will upload it to Netlify by drag and drop, so there is no build step, server, database or login.
- Use plain JavaScript with no framework, and avoid outside libraries. If one is unavoidable, load an exact version from cdnjs.cloudflare.com.
- It must also work when I open the file directly from my computer.
- I will keep asking for changes, so organize the code into clearly labelled sections: CONFIG, DATA, SOLVER, STATE, CALCULATOR, LAYOUT, FLOW, EXPORT, UI.
- Put things I am likely to change in CONFIG at the top: site name, domain, colors, ad slots and contact link.
- The working name is Overclocked Production. Do not use Satisfactory or FICSIT in the site name or logo.

### Stages

This will happen in three stages. Build stage 1 now, and prepare for the other two.
- Stage 1, now: I drop index.html into Netlify to look at it and ask for changes. Ads are off. Ask search engines not to list this test version, using one CONFIG setting.
- Stage 2, launch: when I am happy with it, I buy a domain and upload the first public version. I will ask you for the extra pages in section 11 at that point.
- Stage 3, ads: I turn on Google AdSense once Google approves the site. The ad positions must already be part of the design, so nothing has to be moved.

## 2. How to work

1. Start with step 1 of section 13 as soon as BRIEF.md is saved. Where this document leaves something open, choose the simplest good option and tell me at the end. Only stop to ask if you cannot continue.
2. Build in the order in section 13. Keep a working index.html after every step.
3. Use the data in sections 14 to 18 exactly as written. Do not add or change recipes from memory. If you have web access, use the Satisfactory Wiki (satisfactory.wiki.gg) to settle anything marked "check".
4. Generate the data tables in the code with a script from this text, then count them. There must be 276 recipes: 168 standard and 108 alternate.
5. Open the page in a real browser, run every test in section 12, look at screenshots at desktop and phone width, and fix what you find before you finish.
6. No placeholders, "coming soon" buttons or controls that do nothing. If something is not finished, leave it out and tell me.
7. Finish with a short message: what works, what you chose for me, and anything still missing.

## 3. The idea

Players plan a Satisfactory factory in three connected steps, all working from one shared plan:
1. Calculate: enter the items per minute you want and get every machine and raw material needed.
2. Lay out: place those machines on foundations at true scale, across as many floors as needed.
3. Watch: connect them with conveyors and see the items move through the factory.

Seeing the items move is what should make this site stand out, so it needs to look good and run smoothly.

## 4. Calculator tab

- Choose one or more target items and set items per minute for each. Search by name.
- Break the targets down through every part to raw materials. Combine demand when several steps need the same part.
- For each step show the recipe, machine, exact and rounded-up machine count, clock speed, input and output rates, and power.
- Show totals for raw materials, machines by type, power, Power Shards and leftover byproducts.
- Show the chain as a tree or flow diagram and as a table.

### Recipe dropdown

- Every item that can be made more than one way gets a dropdown listing all of its recipes, standard and alternate. Alternates are labelled "Alternate".
- Each choice shows its machine, inputs and outputs per minute, so I can compare before picking.
- Picking one recalculates the whole plan immediately. The choice applies to that item everywhere in the plan.
- Include recipes where the item is a byproduct, such as Polymer Resin from Fuel.
- Start on the standard recipe with the same name as the item. Never choose Unpackage or Converter ore recipes by default.
- Add a "reset to standard" button, and mark items that are using an alternate.
- Each item can also be set to "supplied from outside", which stops the breakdown there.

### Solving

- Solve the plan as a system of linear equations or a linear program, because some recipes have byproducts or feed back into each other. A simple recursive breakdown will fail on aluminum, recycled plastic and rubber, and nuclear.
- Use byproducts inside the plan first, then report what is left over.
- If the chosen recipes cannot work together, say which items are the problem in plain words. Never show wrong numbers or freeze.

## 5. Overclocking and Somersloops

- Set clock speed from 1% to 250% for each step. Recalculate machine count at once, so overclocking an Assembler can remove the need for another one.
- Show the options side by side: machines, shards and power at 100%, 150%, 200% and 250%.
- Let me enter how many Power Shards I have and suggest where they remove the most machines.
- Offer to underclock the last machine, or all of them evenly, to match the target exactly.
- Set Somersloops for each step where the machine allows them.
- Warn when a faster machine needs a faster belt.

| Quantity | Formula |
|---|---|
| Items per minute, one machine | amount x 60 / recipe seconds x clock / 100 |
| Output with Somersloops | output x (1 + filled slots / total slots). Inputs do not change |
| Shards per machine | clock above 100: round up (clock - 100) / 50, maximum 3. Otherwise 0 |
| Power per machine | base MW x (1 + filled slots / total slots)^2 x (clock / 100)^1.321928 |
| Machines needed | round up target rate / output of one machine |

For machines whose power changes during a cycle, use the average of the range for totals and show the maximum too. Generators scale in a straight line with clock speed, for both fuel and output.

## 6. Layout tab

- Top-down grid. One square is one foundation, 8 m x 8 m, with a finer 1 m snap for machines. Pan, zoom and fit to screen.
- Place, drag out and delete foundations. One standard foundation type is enough.
- Send to layout button in the Calculator: places every machine in tidy rows grouped by step, with room for belts, recipes and clock speeds set, and foundations underneath. If a layout exists, add only what is missing and never move or delete my work.
- A tray shows machines still to place, for people who prefer to place them by hand.
- Rotate, move, copy, delete and multi-select. Undo and redo everything.
- Show overlaps and machines hanging off the foundations. Show the space used.
- If the Calculator changes later, list what is now missing or extra. Do not change the layout automatically.

### Machine artwork

- Draw an original, detailed top-down picture in SVG or canvas for every machine, filling its true footprint, so each type is recognizable at a glance without its label.
- Use shape, color, visible parts and a symbol for its job. Show the item being made on top.
- Animate parts while the simulation runs. Show clearly when a machine is short of input or backed up.
- Use a simpler drawing when zoomed out.
- Do not copy the game's models, icons, textures or logos. Draw simple original item icons, using shape and color.

## 7. Conveyors, pipes and flow

- Draw belts between ports with corners that snap to the grid. Belts are 2 m wide.
- Include splitters, smart and programmable splitters, mergers and priority mergers (4 m x 4 m), storage and the AWESOME Sink.
- Choose the belt mark, or let the planner pick the slowest one that works.
- Animate items along every belt. Speed matches the belt mark, spacing matches the real flow, and each item type looks different.
- Click an item to highlight its path through the build. Click a belt to see its items per minute and capacity.
- Highlight overloaded belts, machines short of input and blocked outputs, with a plain fix such as "This belt is too slow. Upgrade to Mk.2".
- Work out flow with calculation and draw the moving items from the result. Do not simulate every item. Aim for 60 frames a second with 100 machines.
- Play, pause and speed controls.
- Pipes work the same way for fluids, with a color for each fluid, junctions, valves and pumps. Belts cannot connect to pipe ports, or pipes to belt ports.

| Belt or lift | Items per minute |
|---|---|
| Mk.1 | 60 |
| Mk.2 | 120 |
| Mk.3 | 270 |
| Mk.4 | 480 |
| Mk.5 | 780 |
| Mk.6 | 1200 |

Pipes carry 300 m³ per minute (Mk.1) or 600 m³ per minute (Mk.2).

## 8. Factory floors

- Add, name, reorder, copy and delete floors. Each has its own grid.
- Floor counter always visible, such as "Floor 2 of 5".
- Switch floors with tabs, with the floor below shown faintly for lining things up.
- Assign steps to floors, such as smelting on floor 1 and assembly on floor 2. Send to layout follows this.
- Show what comes in and goes out of each floor, with its machines and power.
- Conveyor lifts link floors. Placing one makes its other end appear at the same position on the connected floor. It can go up or down and has a mark like a belt. Items ride it in the animation.
- A lift is 2 m x 2 m, spans 4 m to 48 m, and blocks its space on floors it passes through. Longer runs can be chained through floor holes.
- Set the height between floors. Warn when a machine is too tall.
- A side view shows all floors stacked, with the lifts between them.

## 9. Build cost list, PDF, saving and sharing

- Build cost list: total parts to carry for machines, foundations, belts, lifts, pipes and splitters. Show it for the whole factory and each floor, with inventory slots needed. Let me enter what I already have and show what is missing.
- PDF: an Export PDF button using a print layout. Each floor is drawn on a grid where one square is one foundation, labelled with letters across and numbers down. Machines are to scale with name, recipe and clock speed. Belts show direction and mark. Large floors split across pages with a small overview. Add a summary page with totals, floor count and the build cost list with tick boxes. It must be readable in black and white.
- Image: download the current floor as a PNG, for posting on Reddit.
- Saving: autosave in the browser, several named plans, and export or import a plan as a file.
- Share link: compress the plan into the web address after the # sign, so sharing needs no server. A shared link opens view-only with the belts moving and a "Make my own copy" button. If a plan is too large for a link, offer the file instead.

### Accounts are coming in version 2

Launch without accounts or a server. I plan to add sign-in and a personal library of saved factories later, probably with Supabase and Discord or Google sign-in. Prepare for it, but do not build it or show any sign-in button now.
- Send all saving and loading through one small storage module, so browser storage can be swapped for an online account without changing the rest of the code.
- Give every plan a unique ID, name, created date, changed date and format version. Old plans must still open after updates.
- Show saved plans in a "My factories" screen that can later become the online library.
- Tell visitors that plans are saved only in this browser, and offer a "Back up all plans" button that downloads them as one file.

## 10. Look and feel

It should feel at home next to Satisfactory: clean, industrial, warm, simple and pleasant to look at for hours.

| Use | Color |
|---|---|
| Main accent, primary buttons, selection | Orange #F2913D with dark text |
| Background | Dark charcoal #1E2126 |
| Panels | Slate grey #2B2F36 |
| Grid lines and borders | #454B55 |
| Text | Warm off-white #F1EFEA |
| Links and information | Soft blue #6FB1D6 |
| Working / warning / problem | #6BBF73 / #F0C94A / #E5645A |

- Flat panels, thin borders and slightly angled corners. Use hazard stripes sparingly. Keep orange for what matters most.
- Dark by default, with a light theme.
- The factory gets most of the screen. Tool panels are slim and can be hidden.
- Open with a small example factory already running, and a clear way to start a new plan. No account or tutorial needed.
- Show basics first. Put clock speed, Somersloops and other advanced options one click deeper.
- Never rely on color alone for a warning. Support keyboard use and reduced motion.
- Desktop comes first. On a phone the Calculator must work fully and the layout must at least be viewable.

## 11. Ads and legal

- Build the ad layout below into the design from the start. Ads stay off in CONFIG until stage 3, and leave no empty gap while they are off.
- Footer: "Unofficial fan project. Not affiliated with or endorsed by Coffee Stain Studios."
- Add a short privacy page inside the file, stating that plans are stored in the visitor's browser. At launch this becomes privacy.html and also says that Google and its partners may use cookies to show ads, with a link to Google's ad settings.
- Add a page title, description and social sharing tags.

### Ad layout

I want to earn money from Google AdSense without annoying people. Visitors should notice the ads, but the ads must never slow down, cover or interrupt planning. The rule is simple: tools on the left and top, ads on the right and below.
- Calculator on a wide screen: a right column 300 pixels wide with one tall ad (300 x 600) that stays in view while scrolling, plus one wide ad (728 x 90 or 970 x 90) below the results.
- Calculator with long results: one more ad between two result sections, only when there is at least a full screen of results above it.
- Layout tab on screens 1440 pixels or wider: one right-hand ad (160 x 600, or 300 x 600 if there is room). Put a read-only totals panel at least 150 pixels wide between the grid and the ad, so nobody clicks an ad while dragging machines.
- Layout tab on smaller screens: no ad beside the grid. Put one ad below the workspace, at least 150 pixels from the grid, reached by scrolling.
- Guide pages: one ad after the introduction, one near the end, and the right column on wide screens.
- Phone: one ad below the calculator results and ads inside guides. Nothing fixed to the screen.
- Reserve the exact space for each ad before it loads, so the page never jumps. If an ad does not load, collapse the space only when it is off screen.
- Label each ad "Advertisements" in small text and give it a plain panel background. Google allows only "Advertisements" or "Sponsored Links". Never make an ad look like part of the tool.
- No pop-ups, video with sound, full-screen ads, automatic refresh, countdowns or messages asking people to click ads or turn off an ad blocker. Turn off automatic ad placement, because it could put ads over the grid.
- No ads in full-screen mode, the PDF, downloaded images, dialogs or the privacy page.
- Load ads after the planner is ready to use. If ads are blocked or fail, everything must still work.
- CONFIG holds one on/off switch, the AdSense publisher ID and an ID for each ad position. Adding ?ads=preview to the address shows labelled grey boxes, so I can see the layout before approval.

### Extra pages and files

These are for stage 2, when I say I am ready to launch. Do not make them in stage 1. Google reviews a site before showing ads and looks for original, useful content, so the planner needs some written pages beside it.
- guides.html: five original, useful guides written for this site, covering how to use the planner, overclocking versus more machines, choosing belts, planning factory floors, and picking alternate recipes. Use only facts from this document and link each guide to a matching example plan.
- about.html with a contact link, and privacy.html. Link all pages from a clear menu and the footer.
- ads.txt with a marked place for my publisher ID.
- For visitors in the EEA, the UK and Switzerland, use the consent message in AdSense under Privacy and messaging. Do not build a separate one.
- When you finish, give me short step-by-step instructions for turning on ads: buy the domain, connect it to Netlify, apply to AdSense, add the IDs, publish ads.txt and turn on the consent message.

## 12. Tests that must pass

1. The data holds 276 recipes, 168 standard and 108 alternate. Every item has a recipe or is marked as raw or collected.
2. 15 Reinforced Iron Plate per minute, all standard: 3 Assemblers, 90 Iron Plate, 180 Screws, 45 Iron Rod, 180 Iron Ingot and 180 Iron Ore per minute. That is 4.5 Constructors for plates, 4.5 for screws, 3 for rods, and 6 Smelters.
3. Same target with those Assemblers at 150%: 2 Assemblers, 2 shards, about 51.3 MW instead of 45 MW for that step. Each needs 90 Screws per minute, so Mk.1 is too slow.
4. Same target using the Stitched Iron Plate alternate: 2.667 Assemblers, 50 Iron Plate and 100 Wire per minute, 75 Iron Ingot and 50 Copper Ingot per minute.
5. Aluminum Ingot solves correctly, reusing the water made by Aluminum Scrap.
6. Recycled Plastic with Recycled Rubber solves or gives a clear message, without freezing.
7. Every item can be calculated with its default recipe without an error.
8. Send to layout creates no overlaps, and doing it twice adds nothing.
9. Items travel from floor 1 to floor 2 on a lift. Deleting that floor also removes the lift safely.
10. Saving, reloading, the share link and file export each restore exactly the same plan.
11. With ads in preview mode at 1920, 1440, 1024 and 390 pixels wide, no ad covers or moves anything, and every ad is at least 150 pixels from the layout grid. With ads off, there are no empty gaps.
12. The PDF has the right scale, labels and number of pages. There are no errors in the browser console.

## 13. Build order

1. Data and its tests (sections 14 to 18). Done when test 1 passes.
2. Solver and Calculator with recipe dropdowns (sections 4 and 15). Done when tests 2, 4, 5, 6 and 7 pass.
3. Overclocking and Somersloops (section 5). Done when test 3 passes.
4. Layout, artwork and send to layout (sections 6 and 14). Done when test 8 passes and each machine is recognizable in a screenshot.
5. Belts, pipes, flow and animation (section 7). Done when items move smoothly at the calculated rate, and a belt that is too slow is flagged.
6. Floors and lifts (section 8). Done when test 9 passes.
7. Build cost list (sections 9, 17 and 18). Done when a small factory's total matches one worked out by hand.
8. PDF, image, saving and sharing (section 9). Done when tests 10 and 12 pass.
9. Ad layout, tested in preview mode (section 11). Done when test 11 passes. Do not make the stage 2 pages.
10. Example factory, phone view, final checks (sections 10 and 12). Done when every test in section 12 passes and the screenshots look right.

## 14. Machines

Sizes and port counts are from the Satisfactory Wiki. It does not give exact port positions, so place ports sensibly: inputs along one short side and outputs along the opposite side, evenly spaced. Keep port positions in one table that is easy to correct.

| Machine | Width x length x height (m) | MW | Belts in / out | Pipes in / out | Somersloop slots |
|---|---|---|---|---|---|
| Smelter | 5 x 10 x 8.5 | 4 | 1 / 1 | 0 / 0 | 1 |
| Foundry | 10 x 10 x 9 | 16 | 2 / 1 | 0 / 0 | 2 |
| Constructor | 8 x 10 x 8.5 | 4 | 1 / 1 | 0 / 0 | 1 |
| Assembler | 9 x 16 x 11 | 15 | 2 / 1 | 0 / 0 | 2 |
| Manufacturer | 18 x 20 x 12 | 55 | 4 / 1 | 0 / 0 | 4 |
| Refinery | 10 x 22 x 30 | 30 | 1 / 1 | 1 / 1 | 2 |
| Packager | 8 x 8 x 12 | 10 | 1 / 1 | 1 / 1 | 0 |
| Blender | 18 x 16 x 15 | 75 | 2 / 1 | 2 / 1 | 4 |
| Converter | 16 x 16 x 18 | by recipe | 2 / 1 | 0 / 1 | 2 |
| Particle Accelerator | 24 x 38 x 32 | by recipe | 2 / 1 | 1 / 0 | 4 |
| Quantum Encoder | 22 x 50 x 18 | by recipe | 3 / 1 | 1 / 1 | 4 |

### Extraction

Extractors cannot use Somersloops. Heights and any size marked "check" need confirming.

| Building | Width x length (m) | MW | Output per minute at 100% |
|---|---|---|---|
| Miner Mk.1 | 6 x 14 | 5 | 30 impure, 60 normal, 120 pure |
| Miner Mk.2 | 6 x 14 | 15 | 60, 120, 240 |
| Miner Mk.3 | 6 x 14 | 45 | 120, 240, 480 |
| Oil Extractor | 8 x 14 | 40 | 60, 120, 240 m³ |
| Water Extractor | 20 x 19.5 | 20 | 120 m³ |
| Resource Well Pressurizer | 20 x 20 | 150 | Powers its extractors |
| Resource Well Extractor | check | 0 | 30, 60, 120 m³ |

### Generators

| Generator | Width x length (m) | MW | Fuel per minute at 100% | Water per minute |
|---|---|---|---|---|
| Biomass Burner | 8 x 8 | 30 | Leaves 120, Wood 18, Mycelia 90, Biomass 10, Solid Biofuel 4, Packaged Liquid Biofuel 2.4 | none |
| Coal-Powered Generator | 10 x 26 | 75 | Coal 15, Compacted Coal 7.143, Petroleum Coke 25 | 45 m³ |
| Fuel-Powered Generator | 20 x 20 | 250 | Fuel 20, Turbofuel 7.5, Liquid Biofuel 20, Rocket Fuel 4.167, Ionized Fuel 3 | none |
| Nuclear Power Plant | 36 x 43 | 2500 | Uranium Fuel Rod 0.2, Plutonium Fuel Rod 0.1, Ficsonium Fuel Rod 1 | 240 m³ |

Nuclear waste for each rod burned: Uranium Fuel Rod makes 50 Uranium Waste, Plutonium Fuel Rod makes 10 Plutonium Waste, Ficsonium Fuel Rod makes none. The Geothermal Generator (19 x 20 m) makes 50 to 600 MW with no fuel. The Alien Power Augmenter (28 x 28 m) adds 500 MW and boosts the grid by 10%, or 30% when supplied with Alien Power Matrix.

### Other buildings to include

- Storage Container (5 x 11 m), Industrial Storage Container (check size), Fluid Buffer (6 x 6 m), Industrial Fluid Buffer (14 x 14 m), Dimensional Depot Uploader (5 x 10 m)
- Truck Station (16 x 22 m), Fluid Truck Station (16 x 22 m), Drone Port (24 x 24 m), Train Station, Freight Platform, Fluid Freight Platform and Empty Platform (34 x 16 m). These act only as places where items enter or leave the plan. Do not simulate vehicles.
- Power Poles Mk.1 to Mk.3 with 4, 7 and 10 connections, Power Tower (14 x 12 m), Power Storage (6 x 6 m), Power Switch and Priority Power Switch
- AWESOME Sink (check size). Leave out walls, roofs, signs, lights and other cosmetic pieces.

## 15. Raw and collected items

These have no default recipe. Treat them as the end of the breakdown.
- Mined or pumped: Iron Ore, Copper Ore, Limestone, Coal, Caterium Ore, Raw Quartz, Sulfur, Bauxite, Uranium, SAM, Water, Crude Oil, Nitrogen Gas
- Collected: Leaves, Wood, Mycelia, Blue, Yellow and Purple Power Slugs, Hog, Hatcher, Spitter and Stinger Remains
- From generators: Uranium Waste, Plutonium Waste
- Fluids and gases, measured in m³: Alumina Solution, Crude Oil, Dark Matter Residue, Dissolved Silica, Excited Photonic Matter, Fuel, Heavy Oil Residue, Ionized Fuel, Liquid Biofuel, Nitric Acid, Nitrogen Gas, Rocket Fuel, Sulfuric Acid, Turbofuel, Water

Starting recipe where no standard recipe has the item's exact name: Biomass uses Biomass (Leaves), Ficsite Ingot uses Ficsite Ingot (Iron), Power Shard uses Power Shard (1), Alien Protein uses Hog Protein, Fuel uses Fuel, Heavy Oil Residue and Polymer Resin use their alternates of the same name, Dissolved Silica uses Quartz Purification, Portable Miner uses Automated Miner, and Turbo Rifle Ammo uses the Packaged version.
These are made only by hand at the Equipment Workshop, so list them in an item browser marked "hand-made only": Blade Runners, Chainsaw, Factory Cart, Gas Mask, Hazmat Suit, Hoverpack, Jetpack, Nobelisk Detonator, Medicinal Inhalers, Object Scanner, Parachute, Portable Miner (also has an automated alternate), Rebar Gun, Rifle, Xeno-Basher, Xeno-Zapper, Zipline.

## 16. Every recipe

There are 276 recipes: 168 standard and 108 alternate. Seasonal FICSMAS recipes are left out. Amounts are for one cycle at 100% clock speed, and fluids are in m³. The format is:
Recipe name | seconds per cycle | inputs > outputs | power range, only for machines where it varies

### Smelter: standard (3)

Caterium Ingot | 4s | 3 Caterium Ore > 1 Caterium Ingot
Copper Ingot | 2s | 1 Copper Ore > 1 Copper Ingot
Iron Ingot | 2s | 1 Iron Ore > 1 Iron Ingot

### Smelter: alternate (1)

Pure Aluminum Ingot | 2s | 2 Aluminum Scrap > 1 Aluminum Ingot

### Foundry: standard (2)

Aluminum Ingot | 4s | 6 Aluminum Scrap + 5 Silica > 4 Aluminum Ingot
Steel Ingot | 4s | 3 Iron Ore + 3 Coal > 3 Steel Ingot

### Foundry: alternate (12)

Basic Iron Ingot | 12s | 5 Iron Ore + 8 Limestone > 10 Iron Ingot
Coke Steel Ingot | 12s | 15 Iron Ore + 15 Petroleum Coke > 20 Steel Ingot
Compacted Steel Ingot | 24s | 2 Iron Ore + 1 Compacted Coal > 4 Steel Ingot
Copper Alloy Ingot | 6s | 5 Copper Ore + 5 Iron Ore > 10 Copper Ingot
Fused Quartz Crystal | 20s | 25 Raw Quartz + 12 Coal > 18 Quartz Crystal
Iron Alloy Ingot | 12s | 8 Iron Ore + 2 Copper Ore > 15 Iron Ingot
Molded Beam | 12s | 24 Steel Ingot + 16 Concrete > 9 Steel Beam
Molded Steel Pipe | 6s | 5 Steel Ingot + 3 Concrete > 5 Steel Pipe
Solid Steel Ingot | 3s | 2 Iron Ingot + 2 Coal > 3 Steel Ingot
Steel Cast Plate | 4s | 1 Iron Ingot + 1 Steel Ingot > 3 Iron Plate
Tempered Caterium Ingot | 8s | 6 Caterium Ore + 2 Petroleum Coke > 3 Caterium Ingot
Tempered Copper Ingot | 12s | 5 Copper Ore + 8 Petroleum Coke > 12 Copper Ingot

### Constructor: standard (32)

Alien DNA Capsule | 6s | 1 Alien Protein > 1 Alien DNA Capsule
Aluminum Casing | 2s | 3 Aluminum Ingot > 2 Aluminum Casing
Biomass (Alien Protein) | 4s | 1 Alien Protein > 100 Biomass
Biomass (Leaves) | 5s | 10 Leaves > 5 Biomass
Biomass (Mycelia) | 4s | 1 Mycelia > 10 Biomass
Biomass (Wood) | 4s | 4 Wood > 20 Biomass
Cable | 2s | 2 Wire > 1 Cable
Concrete | 4s | 3 Limestone > 1 Concrete
Copper Powder | 6s | 30 Copper Ingot > 5 Copper Powder
Copper Sheet | 6s | 2 Copper Ingot > 1 Copper Sheet
Empty Canister | 4s | 2 Plastic > 4 Empty Canister
Empty Fluid Tank | 1s | 1 Aluminum Ingot > 1 Empty Fluid Tank
Ficsite Trigon | 6s | 1 Ficsite Ingot > 3 Ficsite Trigon
Hatcher Protein | 3s | 1 Hatcher Remains > 1 Alien Protein
Hog Protein | 3s | 1 Hog Remains > 1 Alien Protein
Iron Plate | 6s | 3 Iron Ingot > 2 Iron Plate
Iron Rebar | 4s | 1 Iron Rod > 1 Iron Rebar
Iron Rod | 4s | 1 Iron Ingot > 1 Iron Rod
Power Shard (1) | 8s | 1 Blue Power Slug > 1 Power Shard
Power Shard (2) | 12s | 1 Yellow Power Slug > 2 Power Shard
Power Shard (5) | 24s | 1 Purple Power Slug > 5 Power Shard
Quartz Crystal | 8s | 5 Raw Quartz > 3 Quartz Crystal
Quickwire | 5s | 1 Caterium Ingot > 5 Quickwire
Reanimated SAM | 2s | 4 SAM > 1 Reanimated SAM
Screws | 6s | 1 Iron Rod > 4 Screws
Silica | 8s | 3 Raw Quartz > 5 Silica
Solid Biofuel | 4s | 8 Biomass > 4 Solid Biofuel
Spitter Protein | 3s | 1 Spitter Remains > 1 Alien Protein
Steel Beam | 4s | 4 Steel Ingot > 1 Steel Beam
Steel Pipe | 6s | 3 Steel Ingot > 2 Steel Pipe
Stinger Protein | 3s | 1 Stinger Remains > 1 Alien Protein
Wire | 4s | 1 Copper Ingot > 2 Wire

### Constructor: alternate (11)

Aluminum Beam | 8s | 3 Aluminum Ingot > 3 Steel Beam
Aluminum Rod | 8s | 1 Aluminum Ingot > 7 Iron Rod
Biocoal | 8s | 5 Biomass > 6 Coal
Cast Screws | 24s | 5 Iron Ingot > 20 Screws
Caterium Wire | 4s | 1 Caterium Ingot > 8 Wire
Charcoal | 4s | 1 Wood > 10 Coal
Iron Pipe | 12s | 20 Iron Ingot > 5 Steel Pipe
Iron Wire | 24s | 5 Iron Ingot > 9 Wire
Steel Canister | 6s | 4 Steel Ingot > 4 Empty Canister
Steel Rod | 5s | 1 Steel Ingot > 4 Iron Rod
Steel Screws | 12s | 1 Steel Beam > 52 Screws

### Assembler: standard (29)

AI Limiter | 12s | 5 Copper Sheet + 20 Quickwire > 1 AI Limiter
Alclad Aluminum Sheet | 6s | 3 Aluminum Ingot + 1 Copper Ingot > 3 Alclad Aluminum Sheet
Assembly Director System | 80s | 2 Adaptive Control Unit + 1 Supercomputer > 1 Assembly Director System
Automated Wiring | 24s | 1 Stator + 20 Cable > 1 Automated Wiring
Black Powder | 4s | 1 Coal + 1 Sulfur > 2 Black Powder
Circuit Board | 8s | 2 Copper Sheet + 4 Plastic > 1 Circuit Board
Cluster Nobelisk | 24s | 3 Nobelisk + 4 Smokeless Powder > 1 Cluster Nobelisk
Compacted Coal | 12s | 5 Coal + 5 Sulfur > 5 Compacted Coal
Electromagnetic Control Rod | 30s | 3 Stator + 2 AI Limiter > 2 Electromagnetic Control Rod
Encased Industrial Beam | 10s | 3 Steel Beam + 6 Concrete > 1 Encased Industrial Beam
Encased Plutonium Cell | 12s | 2 Plutonium Pellet + 4 Concrete > 1 Encased Plutonium Cell
Fabric | 4s | 1 Mycelia + 5 Biomass > 1 Fabric
Gas Nobelisk | 12s | 1 Nobelisk + 10 Biomass > 1 Gas Nobelisk
Heat Sink | 8s | 5 Alclad Aluminum Sheet + 3 Copper Sheet > 1 Heat Sink
Homing Rifle Ammo | 24s | 20 Rifle Ammo + 1 High-Speed Connector > 10 Homing Rifle Ammo
Magnetic Field Generator | 120s | 5 Versatile Framework + 2 Electromagnetic Control Rod > 2 Magnetic Field Generator
Modular Frame | 60s | 3 Reinforced Iron Plate + 12 Iron Rod > 2 Modular Frame
Motor | 12s | 2 Rotor + 2 Stator > 1 Motor
Nobelisk | 6s | 2 Black Powder + 2 Steel Pipe > 1 Nobelisk
Pressure Conversion Cube | 60s | 1 Fused Modular Frame + 2 Radio Control Unit > 1 Pressure Conversion Cube
Pulse Nobelisk | 60s | 5 Nobelisk + 1 Crystal Oscillator > 5 Pulse Nobelisk
Reinforced Iron Plate | 12s | 6 Iron Plate + 12 Screws > 1 Reinforced Iron Plate
Rifle Ammo | 12s | 3 Copper Sheet + 2 Smokeless Powder > 15 Rifle Ammo
Rotor | 15s | 5 Iron Rod + 25 Screws > 1 Rotor
Shatter Rebar | 12s | 2 Iron Rebar + 3 Quartz Crystal > 1 Shatter Rebar
Smart Plating | 30s | 1 Reinforced Iron Plate + 1 Rotor > 1 Smart Plating
Stator | 12s | 3 Steel Pipe + 8 Wire > 1 Stator
Stun Rebar | 6s | 1 Iron Rebar + 5 Quickwire > 1 Stun Rebar
Versatile Framework | 24s | 1 Modular Frame + 12 Steel Beam > 2 Versatile Framework

### Assembler: alternate (31)

Adhered Iron Plate | 16s | 3 Iron Plate + 1 Rubber > 1 Reinforced Iron Plate
Alclad Casing | 8s | 20 Aluminum Ingot + 10 Copper Ingot > 15 Aluminum Casing
Automated Miner | 60s | 4 Steel Pipe + 4 Iron Plate > 1 Portable Miner
Bolted Frame | 24s | 3 Reinforced Iron Plate + 56 Screws > 2 Modular Frame
Bolted Iron Plate | 12s | 18 Iron Plate + 50 Screws > 3 Reinforced Iron Plate
Caterium Circuit Board | 48s | 10 Plastic + 30 Quickwire > 7 Circuit Board
Cheap Silica | 8s | 3 Raw Quartz + 5 Limestone > 7 Silica
Coated Iron Canister | 4s | 2 Iron Plate + 1 Copper Sheet > 4 Empty Canister
Coated Iron Plate | 8s | 5 Iron Ingot + 1 Plastic > 10 Iron Plate
Copper Rotor | 16s | 6 Copper Sheet + 52 Screws > 3 Rotor
Crystal Computer | 36s | 3 Circuit Board + 1 Crystal Oscillator > 2 Computer
Electric Motor | 16s | 1 Electromagnetic Control Rod + 2 Rotor > 2 Motor
Electrode Circuit Board | 12s | 4 Rubber + 8 Petroleum Coke > 1 Circuit Board
Electromagnetic Connection Rod | 15s | 2 Stator + 1 High-Speed Connector > 2 Electromagnetic Control Rod
Encased Industrial Pipe | 15s | 6 Steel Pipe + 5 Concrete > 1 Encased Industrial Beam
Fine Black Powder | 8s | 1 Sulfur + 2 Compacted Coal > 6 Black Powder
Fine Concrete | 12s | 3 Silica + 12 Limestone > 10 Concrete
Fused Quickwire | 8s | 1 Caterium Ingot + 5 Copper Ingot > 12 Quickwire
Fused Wire | 20s | 4 Copper Ingot + 1 Caterium Ingot > 30 Wire
Heat Exchanger | 6s | 3 Aluminum Casing + 3 Rubber > 1 Heat Sink
Insulated Cable | 12s | 9 Wire + 6 Rubber > 20 Cable
OC Supercomputer | 20s | 2 Radio Control Unit + 2 Cooling System > 1 Supercomputer
Plastic AI Limiter | 15s | 30 Quickwire + 7 Plastic > 2 AI Limiter
Plutonium Fuel Unit | 120s | 20 Encased Plutonium Cell + 1 Pressure Conversion Cube > 1 Plutonium Fuel Rod
Quickwire Cable | 24s | 3 Quickwire + 2 Rubber > 11 Cable
Quickwire Stator | 15s | 4 Steel Pipe + 15 Quickwire > 2 Stator
Rubber Concrete | 6s | 10 Limestone + 2 Rubber > 9 Concrete
Silicon Circuit Board | 24s | 11 Copper Sheet + 11 Silica > 5 Circuit Board
Steel Rotor | 12s | 2 Steel Pipe + 6 Wire > 1 Rotor
Steeled Frame | 60s | 2 Reinforced Iron Plate + 10 Steel Pipe > 3 Modular Frame
Stitched Iron Plate | 32s | 10 Iron Plate + 20 Wire > 3 Reinforced Iron Plate

### Manufacturer: standard (20)

Adaptive Control Unit | 60s | 5 Automated Wiring + 5 Circuit Board + 1 Heavy Modular Frame + 2 Computer > 1 Adaptive Control Unit
Ballistic Warp Drive | 60s | 1 Thermal Propulsion Rocket + 5 Singularity Cell + 2 Superposition Oscillator + 40 Dark Matter Crystal > 1 Ballistic Warp Drive
Computer | 24s | 4 Circuit Board + 8 Cable + 16 Plastic > 1 Computer
Crystal Oscillator | 120s | 36 Quartz Crystal + 28 Cable + 5 Reinforced Iron Plate > 2 Crystal Oscillator
Explosive Rebar | 12s | 2 Iron Rebar + 2 Smokeless Powder + 2 Steel Pipe > 1 Explosive Rebar
Gas Filter | 8s | 2 Fabric + 4 Coal + 2 Iron Plate > 1 Gas Filter
Heavy Modular Frame | 30s | 5 Modular Frame + 20 Steel Pipe + 5 Encased Industrial Beam + 120 Screws > 1 Heavy Modular Frame
High-Speed Connector | 16s | 56 Quickwire + 10 Cable + 1 Circuit Board > 1 High-Speed Connector
Iodine-Infused Filter | 16s | 1 Gas Filter + 8 Quickwire + 1 Aluminum Casing > 1 Iodine-Infused Filter
Modular Engine | 60s | 2 Motor + 15 Rubber + 2 Smart Plating > 1 Modular Engine
Nuke Nobelisk | 120s | 5 Nobelisk + 20 Encased Uranium Cell + 10 Smokeless Powder + 6 AI Limiter > 1 Nuke Nobelisk
Plutonium Fuel Rod | 240s | 30 Encased Plutonium Cell + 18 Steel Beam + 6 Electromagnetic Control Rod + 10 Heat Sink > 1 Plutonium Fuel Rod
Radio Control Unit | 48s | 32 Aluminum Casing + 1 Crystal Oscillator + 2 Computer > 2 Radio Control Unit
SAM Fluctuator | 6s | 6 Reanimated SAM + 5 Wire + 3 Steel Pipe > 1 SAM Fluctuator
Singularity Cell | 60s | 1 Nuclear Pasta + 20 Dark Matter Crystal + 100 Iron Plate + 200 Concrete > 10 Singularity Cell
Supercomputer | 32s | 4 Computer + 2 AI Limiter + 3 High-Speed Connector + 28 Plastic > 1 Supercomputer
Thermal Propulsion Rocket | 120s | 5 Modular Engine + 2 Turbo Motor + 6 Cooling System + 2 Fused Modular Frame > 2 Thermal Propulsion Rocket
Turbo Motor | 32s | 4 Cooling System + 2 Radio Control Unit + 4 Motor + 24 Rubber > 1 Turbo Motor
Turbo Rifle Ammo (Packaged) | 12s | 25 Rifle Ammo + 3 Aluminum Casing + 3 Packaged Turbofuel > 50 Turbo Rifle Ammo
Uranium Fuel Rod | 150s | 50 Encased Uranium Cell + 3 Encased Industrial Beam + 5 Electromagnetic Control Rod > 1 Uranium Fuel Rod

### Manufacturer: alternate (17)

Automated Speed Wiring | 32s | 2 Stator + 40 Wire + 1 High-Speed Connector > 4 Automated Wiring
Caterium Computer | 16s | 4 Circuit Board + 14 Quickwire + 6 Rubber > 1 Computer
Classic Battery | 8s | 6 Sulfur + 7 Alclad Aluminum Sheet + 8 Plastic + 12 Wire > 4 Battery
Flexible Framework | 16s | 1 Modular Frame + 6 Steel Beam + 8 Rubber > 2 Versatile Framework
Heavy Encased Frame | 64s | 8 Modular Frame + 10 Encased Industrial Beam + 36 Steel Pipe + 22 Concrete > 3 Heavy Modular Frame
Heavy Flexible Frame | 16s | 5 Modular Frame + 3 Encased Industrial Beam + 20 Rubber + 104 Screws > 1 Heavy Modular Frame
Infused Uranium Cell | 12s | 5 Uranium + 3 Silica + 5 Sulfur + 15 Quickwire > 4 Encased Uranium Cell
Insulated Crystal Oscillator | 32s | 10 Quartz Crystal + 7 Rubber + 1 AI Limiter > 1 Crystal Oscillator
Plastic Smart Plating | 24s | 1 Reinforced Iron Plate + 1 Rotor + 3 Plastic > 2 Smart Plating
Radio Connection Unit | 16s | 4 Heat Sink + 2 High-Speed Connector + 12 Quartz Crystal > 1 Radio Control Unit
Radio Control System | 40s | 1 Crystal Oscillator + 10 Circuit Board + 60 Aluminum Casing + 30 Rubber > 3 Radio Control Unit
Rigor Motor | 48s | 3 Rotor + 3 Stator + 1 Crystal Oscillator > 6 Motor
Silicon High-Speed Connector | 40s | 60 Quickwire + 25 Silica + 2 Circuit Board > 2 High-Speed Connector
Super-State Computer | 25s | 3 Computer + 1 Electromagnetic Control Rod + 10 Battery + 25 Wire > 1 Supercomputer
Turbo Electric Motor | 64s | 7 Motor + 9 Radio Control Unit + 5 Electromagnetic Control Rod + 7 Rotor > 3 Turbo Motor
Turbo Pressure Motor | 32s | 4 Motor + 1 Pressure Conversion Cube + 24 Packaged Nitrogen Gas + 8 Stator > 2 Turbo Motor
Uranium Fuel Unit | 300s | 100 Encased Uranium Cell + 10 Electromagnetic Control Rod + 3 Crystal Oscillator + 10 Rotor > 3 Uranium Fuel Rod

### Refinery: standard (15)

Alumina Solution | 6s | 12 Bauxite + 18 Water > 12 Alumina Solution + 5 Silica
Aluminum Scrap | 1s | 4 Alumina Solution + 2 Coal > 6 Aluminum Scrap + 2 Water
Fuel | 6s | 6 Crude Oil > 4 Fuel + 3 Polymer Resin
Ionized Fuel | 24s | 16 Rocket Fuel + 1 Power Shard > 16 Ionized Fuel + 2 Compacted Coal
Liquid Biofuel | 4s | 6 Solid Biofuel + 3 Water > 4 Liquid Biofuel
Petroleum Coke | 6s | 4 Heavy Oil Residue > 12 Petroleum Coke
Plastic | 6s | 3 Crude Oil > 2 Plastic + 1 Heavy Oil Residue
Polyester Fabric | 2s | 1 Polymer Resin + 1 Water > 1 Fabric
Residual Fuel | 6s | 6 Heavy Oil Residue > 4 Fuel
Residual Plastic | 6s | 6 Polymer Resin + 2 Water > 2 Plastic
Residual Rubber | 6s | 4 Polymer Resin + 4 Water > 2 Rubber
Rubber | 6s | 3 Crude Oil > 2 Rubber + 2 Heavy Oil Residue
Smokeless Powder | 6s | 2 Black Powder + 1 Heavy Oil Residue > 2 Smokeless Powder
Sulfuric Acid | 6s | 5 Sulfur + 5 Water > 5 Sulfuric Acid
Turbofuel | 16s | 6 Fuel + 4 Compacted Coal > 5 Turbofuel

### Refinery: alternate (19)

Coated Cable | 8s | 5 Wire + 2 Heavy Oil Residue > 9 Cable
Diluted Packaged Fuel | 2s | 1 Heavy Oil Residue + 2 Packaged Water > 2 Packaged Fuel
Electrode Aluminum Scrap | 4s | 12 Alumina Solution + 4 Petroleum Coke > 20 Aluminum Scrap + 7 Water
Heavy Oil Residue | 6s | 3 Crude Oil > 4 Heavy Oil Residue + 2 Polymer Resin
Leached Caterium Ingot | 10s | 9 Caterium Ore + 5 Sulfuric Acid > 6 Caterium Ingot
Leached Copper Ingot | 12s | 9 Copper Ore + 5 Sulfuric Acid > 22 Copper Ingot
Leached Iron Ingot | 6s | 5 Iron Ore + 1 Sulfuric Acid > 10 Iron Ingot
Polymer Resin | 6s | 6 Crude Oil > 13 Polymer Resin + 2 Heavy Oil Residue
Pure Caterium Ingot | 5s | 2 Caterium Ore + 2 Water > 1 Caterium Ingot
Pure Copper Ingot | 24s | 6 Copper Ore + 4 Water > 15 Copper Ingot
Pure Iron Ingot | 12s | 7 Iron Ore + 4 Water > 13 Iron Ingot
Pure Quartz Crystal | 8s | 9 Raw Quartz + 5 Water > 7 Quartz Crystal
Quartz Purification | 12s | 24 Raw Quartz + 2 Nitric Acid > 15 Quartz Crystal + 12 Dissolved Silica
Recycled Plastic | 12s | 6 Rubber + 6 Fuel > 12 Plastic
Recycled Rubber | 12s | 6 Plastic + 6 Fuel > 12 Rubber
Sloppy Alumina | 3s | 10 Bauxite + 10 Water > 12 Alumina Solution
Steamed Copper Sheet | 8s | 3 Copper Ingot + 3 Water > 3 Copper Sheet
Turbo Heavy Fuel | 8s | 5 Heavy Oil Residue + 4 Compacted Coal > 4 Turbofuel
Wet Concrete | 3s | 6 Limestone + 5 Water > 4 Concrete

### Packager: standard (24)

Packaged Alumina Solution | 1s | 2 Alumina Solution + 2 Empty Canister > 2 Packaged Alumina Solution
Packaged Fuel | 3s | 2 Fuel + 2 Empty Canister > 2 Packaged Fuel
Packaged Heavy Oil Residue | 4s | 2 Heavy Oil Residue + 2 Empty Canister > 2 Packaged Heavy Oil Residue
Packaged Ionized Fuel | 3s | 4 Ionized Fuel + 2 Empty Fluid Tank > 2 Packaged Ionized Fuel
Packaged Liquid Biofuel | 3s | 2 Liquid Biofuel + 2 Empty Canister > 2 Packaged Liquid Biofuel
Packaged Nitric Acid | 2s | 1 Nitric Acid + 1 Empty Fluid Tank > 1 Packaged Nitric Acid
Packaged Nitrogen Gas | 1s | 4 Nitrogen Gas + 1 Empty Fluid Tank > 1 Packaged Nitrogen Gas
Packaged Oil | 4s | 2 Crude Oil + 2 Empty Canister > 2 Packaged Oil
Packaged Rocket Fuel | 1s | 2 Rocket Fuel + 1 Empty Fluid Tank > 1 Packaged Rocket Fuel
Packaged Sulfuric Acid | 3s | 2 Sulfuric Acid + 2 Empty Canister > 2 Packaged Sulfuric Acid
Packaged Turbofuel | 6s | 2 Turbofuel + 2 Empty Canister > 2 Packaged Turbofuel
Packaged Water | 2s | 2 Water + 2 Empty Canister > 2 Packaged Water
Unpackage Alumina Solution | 1s | 2 Packaged Alumina Solution > 2 Alumina Solution + 2 Empty Canister
Unpackage Fuel | 2s | 2 Packaged Fuel > 2 Fuel + 2 Empty Canister
Unpackage Heavy Oil Residue | 6s | 2 Packaged Heavy Oil Residue > 2 Heavy Oil Residue + 2 Empty Canister
Unpackage Ionized Fuel | 3s | 2 Packaged Ionized Fuel > 4 Ionized Fuel + 2 Empty Fluid Tank
Unpackage Liquid Biofuel | 2s | 2 Packaged Liquid Biofuel > 2 Liquid Biofuel + 2 Empty Canister
Unpackage Nitric Acid | 3s | 1 Packaged Nitric Acid > 1 Nitric Acid + 1 Empty Fluid Tank
Unpackage Nitrogen Gas | 1s | 1 Packaged Nitrogen Gas > 4 Nitrogen Gas + 1 Empty Fluid Tank
Unpackage Oil | 2s | 2 Packaged Oil > 2 Crude Oil + 2 Empty Canister
Unpackage Rocket Fuel | 1s | 1 Packaged Rocket Fuel > 2 Rocket Fuel + 1 Empty Fluid Tank
Unpackage Sulfuric Acid | 1s | 1 Packaged Sulfuric Acid > 1 Sulfuric Acid + 1 Empty Canister
Unpackage Turbofuel | 6s | 2 Packaged Turbofuel > 2 Turbofuel + 2 Empty Canister
Unpackage Water | 1s | 2 Packaged Water > 2 Water + 2 Empty Canister

### Blender: standard (9)

Battery | 3s | 2.5 Sulfuric Acid + 2 Alumina Solution + 1 Aluminum Casing > 1 Battery + 1.5 Water
Biochemical Sculptor | 120s | 1 Assembly Director System + 80 Ficsite Trigon + 20 Water > 4 Biochemical Sculptor
Cooling System | 10s | 2 Heat Sink + 2 Rubber + 5 Water + 25 Nitrogen Gas > 1 Cooling System
Encased Uranium Cell | 12s | 10 Uranium + 3 Concrete + 8 Sulfuric Acid > 5 Encased Uranium Cell + 2 Sulfuric Acid
Fused Modular Frame | 40s | 1 Heavy Modular Frame + 50 Aluminum Casing + 25 Nitrogen Gas > 1 Fused Modular Frame
Nitric Acid | 6s | 12 Nitrogen Gas + 3 Water + 1 Iron Plate > 3 Nitric Acid
Non-Fissile Uranium | 24s | 15 Uranium Waste + 10 Silica + 6 Nitric Acid + 6 Sulfuric Acid > 20 Non-Fissile Uranium + 6 Water
Rocket Fuel | 6s | 6 Turbofuel + 1 Nitric Acid > 10 Rocket Fuel + 1 Compacted Coal
Turbo Rifle Ammo (Blender) | 12s | 25 Rifle Ammo + 3 Aluminum Casing + 3 Turbofuel > 50 Turbo Rifle Ammo

### Blender: alternate (8)

Cooling Device | 24s | 4 Heat Sink + 1 Motor + 24 Nitrogen Gas > 2 Cooling System
Diluted Fuel | 6s | 5 Heavy Oil Residue + 10 Water > 10 Fuel
Distilled Silica | 6s | 12 Dissolved Silica + 5 Limestone + 10 Water > 27 Silica + 8 Water
Fertile Uranium | 12s | 5 Uranium + 5 Uranium Waste + 3 Nitric Acid + 5 Sulfuric Acid > 20 Non-Fissile Uranium + 8 Water
Heat-Fused Frame | 20s | 1 Heavy Modular Frame + 50 Aluminum Ingot + 8 Nitric Acid + 10 Fuel > 1 Fused Modular Frame
Instant Scrap | 6s | 15 Bauxite + 10 Coal + 5 Sulfuric Acid + 6 Water > 30 Aluminum Scrap + 5 Water
Nitro Rocket Fuel | 2.4s | 4 Fuel + 3 Nitrogen Gas + 4 Sulfur + 2 Coal > 6 Rocket Fuel + 1 Compacted Coal
Turbo Blend Fuel | 8s | 2 Fuel + 4 Heavy Oil Residue + 3 Sulfur + 3 Petroleum Coke > 6 Turbofuel

### Converter: standard (23)

Bauxite (Caterium) | 6s | 1 Reanimated SAM + 15 Caterium Ore > 12 Bauxite | 100-400 MW
Bauxite (Copper) | 6s | 1 Reanimated SAM + 18 Copper Ore > 12 Bauxite | 100-400 MW
Caterium Ore (Copper) | 6s | 1 Reanimated SAM + 15 Copper Ore > 12 Caterium Ore | 100-400 MW
Caterium Ore (Quartz) | 6s | 1 Reanimated SAM + 12 Raw Quartz > 12 Caterium Ore | 100-400 MW
Coal (Iron) | 6s | 1 Reanimated SAM + 18 Iron Ore > 12 Coal | 100-400 MW
Coal (Limestone) | 6s | 1 Reanimated SAM + 36 Limestone > 12 Coal | 100-400 MW
Copper Ore (Quartz) | 6s | 1 Reanimated SAM + 10 Raw Quartz > 12 Copper Ore | 100-400 MW
Copper Ore (Sulfur) | 6s | 1 Reanimated SAM + 12 Sulfur > 12 Copper Ore | 100-400 MW
Dark Matter Residue | 6s | 5 Reanimated SAM > 10 Dark Matter Residue | 100-400 MW
Excited Photonic Matter | 3s | nothing > 10 Excited Photonic Matter | 100-400 MW
Ficsite Ingot (Aluminum) | 2s | 2 Reanimated SAM + 4 Aluminum Ingot > 1 Ficsite Ingot | 100-400 MW
Ficsite Ingot (Caterium) | 4s | 3 Reanimated SAM + 4 Caterium Ingot > 1 Ficsite Ingot | 100-400 MW
Ficsite Ingot (Iron) | 6s | 4 Reanimated SAM + 24 Iron Ingot > 1 Ficsite Ingot | 100-400 MW
Iron Ore (Limestone) | 6s | 1 Reanimated SAM + 24 Limestone > 12 Iron Ore | 100-400 MW
Limestone (Sulfur) | 6s | 1 Reanimated SAM + 2 Sulfur > 12 Limestone | 100-400 MW
Nitrogen Gas (Bauxite) | 6s | 1 Reanimated SAM + 10 Bauxite > 12 Nitrogen Gas | 100-400 MW
Nitrogen Gas (Caterium) | 6s | 1 Reanimated SAM + 12 Caterium Ore > 12 Nitrogen Gas | 100-400 MW
Raw Quartz (Bauxite) | 6s | 1 Reanimated SAM + 10 Bauxite > 12 Raw Quartz | 100-400 MW
Raw Quartz (Coal) | 6s | 1 Reanimated SAM + 24 Coal > 12 Raw Quartz | 100-400 MW
Sulfur (Coal) | 6s | 1 Reanimated SAM + 20 Coal > 12 Sulfur | 100-400 MW
Sulfur (Iron) | 6s | 1 Reanimated SAM + 30 Iron Ore > 12 Sulfur | 100-400 MW
Time Crystal | 10s | 2 Diamonds > 1 Time Crystal | 100-400 MW
Uranium Ore (Bauxite) | 6s | 1 Reanimated SAM + 48 Bauxite > 12 Uranium | 100-400 MW

### Converter: alternate (2)

Dark-Ion Fuel | 3s | 12 Packaged Rocket Fuel + 4 Dark Matter Crystal > 10 Ionized Fuel + 2 Compacted Coal | 100-400 MW
Pink Diamonds | 4s | 8 Coal + 3 Quartz Crystal > 1 Diamonds | 100-400 MW

### Particle Accelerator: standard (5)

Dark Matter Crystal | 2s | 1 Diamonds + 5 Dark Matter Residue > 1 Dark Matter Crystal | 500-1500 MW
Diamonds | 2s | 20 Coal > 1 Diamonds | 250-750 MW
Ficsonium | 6s | 1 Plutonium Waste + 1 Singularity Cell + 20 Dark Matter Residue > 1 Ficsonium | 500-1500 MW
Nuclear Pasta | 120s | 200 Copper Powder + 1 Pressure Conversion Cube > 1 Nuclear Pasta | 500-1500 MW
Plutonium Pellet | 60s | 100 Non-Fissile Uranium + 25 Uranium Waste > 30 Plutonium Pellet | 250-750 MW

### Particle Accelerator: alternate (7)

Cloudy Diamonds | 3s | 12 Coal + 24 Limestone > 1 Diamonds | 250-750 MW
Dark Matter Crystallization | 3s | 10 Dark Matter Residue > 1 Dark Matter Crystal | 500-1500 MW
Dark Matter Trap | 2s | 1 Time Crystal + 5 Dark Matter Residue > 2 Dark Matter Crystal | 500-1500 MW
Instant Plutonium Cell | 120s | 150 Non-Fissile Uranium + 20 Aluminum Casing > 20 Encased Plutonium Cell | 250-750 MW
Oil-Based Diamonds | 3s | 10 Crude Oil > 2 Diamonds | 250-750 MW
Petroleum Diamonds | 2s | 24 Petroleum Coke > 1 Diamonds | 250-750 MW
Turbo Diamonds | 3s | 30 Coal + 2 Packaged Turbofuel > 3 Diamonds | 250-750 MW

### Quantum Encoder: standard (6)

AI Expansion Server | 15s | 1 Magnetic Field Generator + 1 Neural-Quantum Processor + 1 Superposition Oscillator + 25 Excited Photonic Matter > 1 AI Expansion Server + 25 Dark Matter Residue | 0-2000 MW
Alien Power Matrix | 24s | 5 SAM Fluctuator + 3 Power Shard + 3 Superposition Oscillator + 24 Excited Photonic Matter > 1 Alien Power Matrix + 24 Dark Matter Residue | 0-2000 MW
Ficsonium Fuel Rod | 24s | 2 Ficsonium + 2 Electromagnetic Control Rod + 40 Ficsite Trigon + 20 Excited Photonic Matter > 1 Ficsonium Fuel Rod + 20 Dark Matter Residue | 0-2000 MW
Neural-Quantum Processor | 20s | 5 Time Crystal + 1 Supercomputer + 15 Ficsite Trigon + 25 Excited Photonic Matter > 1 Neural-Quantum Processor + 25 Dark Matter Residue | 0-2000 MW
Superposition Oscillator | 12s | 6 Dark Matter Crystal + 1 Crystal Oscillator + 9 Alclad Aluminum Sheet + 25 Excited Photonic Matter > 1 Superposition Oscillator + 25 Dark Matter Residue | 0-2000 MW
Synthetic Power Shard | 12s | 2 Time Crystal + 2 Dark Matter Crystal + 12 Quartz Crystal + 12 Excited Photonic Matter > 1 Power Shard + 12 Dark Matter Residue | 0-2000 MW

## 17. Build costs

Belts cost 1 set of the listed parts for every 2 m, rounded up. Lifts cost 1 of the belt's parts for every metre of height, rounded up to an even number. Pipe costs are listed per segment of up to 56 m on the wiki (check).
Foundation, 1 m, 2 m or 4 m thick | 5 Concrete
Smelter | 5 Iron Rod + 8 Wire
Foundry | 10 Modular Frame + 10 Rotor + 20 Concrete
Constructor | 2 Reinforced Iron Plate + 8 Cable
Assembler | 8 Reinforced Iron Plate + 4 Rotor + 10 Cable
Manufacturer | 10 Motor + 20 Modular Frame + 50 Plastic + 50 Cable
Refinery | 10 Motor + 10 Encased Industrial Beam + 30 Steel Pipe + 20 Copper Sheet
Packager | 20 Steel Beam + 10 Rubber + 10 Plastic
Blender | 10 Computer + 10 Heavy Modular Frame + 20 Motor + 50 Aluminum Casing
Converter | 10 Fused Modular Frame + 25 Cooling System + 50 Radio Control Unit + 100 SAM Fluctuator
Particle Accelerator | 10 Turbo Motor + 10 Supercomputer + 25 Fused Modular Frame + 50 Cooling System + 500 Quickwire
Quantum Encoder | 20 Turbo Motor + 20 Supercomputer + 50 Cooling System + 50 Time Crystal + 100 Ficsite Trigon
Miner Mk.1 | 1 Portable Miner + 10 Iron Plate + 10 Concrete
Miner Mk.2 | 2 Portable Miner + 10 Encased Industrial Beam + 20 Steel Pipe + 10 Modular Frame
Miner Mk.3 | 3 Portable Miner + 50 Steel Pipe + 5 Supercomputer + 10 Fused Modular Frame + 3 Turbo Motor
Oil Extractor | 15 Motor + 20 Encased Industrial Beam + 60 Cable
Water Extractor | 20 Copper Sheet + 10 Reinforced Iron Plate + 10 Rotor
Resource Well Pressurizer | 10 Radio Control Unit + 25 Heavy Modular Frame + 50 Motor + 50 Alclad Aluminum Sheet + 100 Rubber
Resource Well Extractor | 10 Steel Beam + 10 Aluminum Casing
Biomass Burner | 15 Iron Plate + 15 Iron Rod + 25 Wire
Coal-Powered Generator | 20 Reinforced Iron Plate + 10 Rotor + 30 Cable
Fuel-Powered Generator | 15 Motor + 15 Encased Industrial Beam + 30 Copper Sheet + 50 Rubber + 50 Quickwire
Nuclear Power Plant | 10 Supercomputer + 25 Heavy Modular Frame + 100 Alclad Aluminum Sheet + 200 Cable + 250 Concrete
Geothermal Generator | 10 Motor + 25 Modular Frame + 25 High-Speed Connector + 50 Copper Sheet + 250 Wire
Alien Power Augmenter | 10 Somersloop + 50 SAM Fluctuator + 100 Cable + 50 Encased Industrial Beam + 25 Motor + 10 Computer
Conveyor Belt Mk.1 | 1 Iron Plate
Conveyor Belt Mk.2 | 1 Reinforced Iron Plate
Conveyor Belt Mk.3 | 1 Steel Beam
Conveyor Belt Mk.4 | 1 Encased Industrial Beam
Conveyor Belt Mk.5 | 1 Alclad Aluminum Sheet
Conveyor Belt Mk.6 | 1 Ficsite Trigon + 1 Time Crystal
Conveyor Pole | 1 Iron Rod + 1 Iron Plate + 1 Concrete
Stackable Conveyor Pole | 2 Iron Rod + 2 Iron Plate + 2 Concrete
Conveyor Lift Floor Hole | 2 Iron Rod + 2 Iron Plate + 2 Concrete
Conveyor Splitter | 2 Iron Plate + 2 Cable
Smart Splitter | 2 Reinforced Iron Plate + 2 Rotor + 1 AI Limiter
Programmable Splitter | 1 Heavy Modular Frame + 2 Computer + 5 AI Limiter
Conveyor Merger | 2 Iron Plate + 2 Iron Rod
Pipeline Mk.1 | 1 Copper Sheet
Pipeline Mk.2 | 2 Copper Sheet + 1 Plastic
Pipeline Junction | 5 Copper Sheet
Pipeline Pump Mk.1 | 2 Copper Sheet + 2 Rotor
Pipeline Pump Mk.2 | 1 Heavy Modular Frame + 2 Motor + 10 Plastic
Valve | 4 Rubber + 4 Steel Beam
Pipeline Support | 2 Iron Plate + 2 Concrete
Pipeline Floor Hole | 2 Iron Rod + 2 Iron Plate + 2 Concrete
Storage Container | 10 Iron Plate + 10 Iron Rod
Industrial Storage Container | 20 Steel Beam + 20 Steel Pipe
Fluid Buffer | 10 Copper Sheet + 5 Modular Frame
Industrial Fluid Buffer | 5 Encased Industrial Beam + 10 Copper Sheet + 25 Plastic
Dimensional Depot Uploader | 1 Mercer Sphere + 10 SAM Fluctuator + 10 Modular Frame + 100 Wire
Power Pole Mk.1 | 3 Wire + 1 Iron Rod + 1 Concrete
Power Pole Mk.2 | 6 Quickwire + 2 Iron Rod + 2 Concrete
Power Pole Mk.3 | 2 High-Speed Connector + 2 Steel Pipe + 3 Rubber
Power Tower | 10 Concrete + 20 Wire + 20 Steel Beam
Power Storage | 5 Encased Industrial Beam + 10 Modular Frame + 100 Wire
Power Switch | 20 Quickwire + 4 Steel Beam + 1 AI Limiter
Priority Power Switch | 2 High-Speed Connector + 6 Steel Beam + 50 Quickwire
Truck Station | 15 Modular Frame + 20 Rotor + 50 Cable
Drone Port | 20 Heavy Modular Frame + 20 High-Speed Connector + 50 Alclad Aluminum Sheet + 50 Aluminum Casing + 10 Radio Control Unit
Train Station | 10 Encased Industrial Beam + 50 Plastic + 50 Concrete + 200 Wire
Freight Platform | 5 Motor + 10 Encased Industrial Beam + 25 Plastic + 50 Concrete + 100 Wire
Fluid Freight Platform | 5 Motor + 10 Encased Industrial Beam + 25 Plastic + 50 Concrete + 100 Wire
Empty Platform | 10 Encased Industrial Beam + 50 Concrete
AWESOME Sink | 15 Reinforced Iron Plate + 30 Cable + 45 Concrete
Four newer parts, with costs from the Satisfactory Wiki in the same format: Priority Merger | 2 Reinforced Iron Plate + 1 Modular Frame + 1 Crystal Oscillator. Pipeline T-Junction (3 x 4 m) | 5 Copper Sheet. Conveyor Throughput Monitor | 4 Reinforced Iron Plate + 10 Quartz Crystal + 1 Crystal Oscillator. Fluid Truck Station | 15 Modular Frame + 20 Stator + 20 Rubber + 50 Plastic.

## 18. Stack sizes

- 50 per slot: AI Expansion Server, Adaptive Control Unit, Alien DNA Capsule, Alien Power Matrix, Assembly Director System, Automated Wiring, Ballistic Warp Drive, Biochemical Sculptor, Blue Power Slug, Cluster Nobelisk, Computer, Ficsonium Fuel Rod, Fused Modular Frame, Gas Filter, Gas Nobelisk, Hatcher Remains, Heavy Modular Frame, Hog Remains, Iodine-Infused Filter, Magnetic Field Generator, Modular Engine, Modular Frame, Motor, Nobelisk, Nuclear Pasta, Nuke Nobelisk, Plutonium Fuel Rod, Portable Miner, Pressure Conversion Cube, Pulse Nobelisk, Purple Power Slug, Radio Control Unit, Singularity Cell, Smart Plating, Spitter Remains, Stinger Remains, Supercomputer, Thermal Propulsion Rocket, Turbo Motor, Uranium Fuel Rod, Versatile Framework, Yellow Power Slug
- 100 per slot: AI Limiter, Alien Protein, Aluminum Ingot, Bauxite, Caterium Ingot, Caterium Ore, Coal, Compacted Coal, Cooling System, Copper Ingot, Copper Ore, Crystal Oscillator, Electromagnetic Control Rod, Empty Canister, Empty Fluid Tank, Encased Industrial Beam, Explosive Rebar, Fabric, Ficsite Ingot, Ficsonium, Heat Sink, High-Speed Connector, Iron Ingot, Iron Ore, Iron Rebar, Limestone, Neural-Quantum Processor, Packaged Alumina Solution, Packaged Fuel, Packaged Heavy Oil Residue, Packaged Ionized Fuel, Packaged Liquid Biofuel, Packaged Nitric Acid, Packaged Nitrogen Gas, Packaged Oil, Packaged Rocket Fuel, Packaged Sulfuric Acid, Packaged Turbofuel, Packaged Water, Plutonium Pellet, Power Shard, Raw Quartz, Reanimated SAM, Reinforced Iron Plate, Rotor, SAM, SAM Fluctuator, Shatter Rebar, Smokeless Powder, Stator, Steel Ingot, Stun Rebar, Sulfur, Superposition Oscillator, Uranium
- 200 per slot: Alclad Aluminum Sheet, Aluminum Casing, Battery, Biomass, Black Powder, Cable, Circuit Board, Copper Sheet, Dark Matter Crystal, Diamonds, Encased Plutonium Cell, Encased Uranium Cell, Ficsite Trigon, Iron Plate, Iron Rod, Mycelia, Petroleum Coke, Plastic, Polymer Resin, Quartz Crystal, Rubber, Silica, Solid Biofuel, Steel Beam, Steel Pipe, Time Crystal, Wood
- 500 per slot: Aluminum Scrap, Concrete, Copper Powder, Homing Rifle Ammo, Leaves, Non-Fissile Uranium, Plutonium Waste, Quickwire, Rifle Ammo, Screws, Turbo Rifle Ammo, Uranium Waste, Wire

## 19. Where the data came from

Recipes come from the game's own data for version 1.0 and were compared with the Satisfactory Wiki on 24 December 2026. The wiki's notes for versions 1.1 and 1.2 list no recipe changes. Build costs and stack sizes come from the same 1.0 data and were not compared one by one.
