// Looks up and tidies the tables above.
const BELTS = [0, 60, 120, 270, 480, 780, 1200];      // items per minute, by mark
const PIPES = [0, 300, 600];                          // m³ per minute, by mark
const LIFT_MIN = 4, LIFT_MAX = 48, FOUNDATION = 8;

// PORT POSITIONS, easy to correct. Inputs sit on the front edge, outputs on the back edge.
// b = belt, p = pipe. The number is the distance in metres from the left corner, seen with the inputs at the top.
const PORTS = {
  'Smelter':              { in: 'b3',            out: 'b3' },
  'Foundry':              { in: 'b3 b7',         out: 'b5' },
  'Constructor':          { in: 'b4',            out: 'b4' },
  'Assembler':            { in: 'b3 b6',         out: 'b5' },
  'Manufacturer':         { in: 'b3 b7 b11 b15', out: 'b9' },
  'Refinery':             { in: 'b3 p7',         out: 'b3 p7' },
  'Packager':             { in: 'b2 p6',         out: 'b2 p6' },
  'Blender':              { in: 'b3 b7 p11 p15', out: 'b6 p12' },
  'Converter':            { in: 'b5 b11',        out: 'b5 p11' },
  'Particle Accelerator': { in: 'b6 b12 p18',    out: 'b12' },
  'Quantum Encoder':      { in: 'b4 b9 b14 p18', out: 'b7 p15' },
  'Miner Mk.1': { out: 'b3' }, 'Miner Mk.2': { out: 'b3' }, 'Miner Mk.3': { out: 'b3' },
  'Oil Extractor': { out: 'p4' }, 'Water Extractor': { out: 'p10' }, 'Resource Well Extractor': { out: 'p2' },
  'Biomass Burner': { in: 'b4' }, 'Coal-Powered Generator': { in: 'b3 p7' }, 'Fuel-Powered Generator': { in: 'p10' },
  'Nuclear Power Plant': { in: 'b12 p24', out: 'b18' },
  'Storage Container': { in: 'b3', out: 'b3' }, 'Industrial Storage Container': { in: 'b1 b4', out: 'b1 b4' },
  'Fluid Buffer': { in: 'p3', out: 'p3' }, 'Industrial Fluid Buffer': { in: 'p7', out: 'p7' },
  'Dimensional Depot Uploader': { in: 'b3' }, 'AWESOME Sink': { in: 'b8' },
  'Truck Station': { in: 'b5', out: 'b11' }, 'Fluid Truck Station': { in: 'p5', out: 'p11' }, 'Drone Port': { in: 'b8', out: 'b16' },
  'Freight Platform': { in: 'b11 b23', out: 'b11 b23' }, 'Fluid Freight Platform': { in: 'p11 p23', out: 'p11 p23' }
};

// Every other building. [name, group, kind, width, length, height, "confirmed" size?]
// Sizes the brief left open, and all heights, come from the Satisfactory Wiki. false = the wiki has no size either.
const OTHER = [
  ['Geothermal Generator', 'Power', 'static', 19, 20, 34, true], ['Alien Power Augmenter', 'Power', 'augmenter', 28, 28, 28, true],
  ['Conveyor Splitter', 'Belts', 'splitter', 4, 4, 3, true], ['Smart Splitter', 'Belts', 'smart', 4, 4, 3, true], ['Programmable Splitter', 'Belts', 'smart', 4, 4, 3, true],
  ['Conveyor Merger', 'Belts', 'merger', 4, 4, 3, true], ['Priority Merger', 'Belts', 'priority', 4, 4, 3, true],
  ['Conveyor Lift', 'Belts', 'lift', 2, 2, null, true],
  ['Pipeline Junction', 'Pipes', 'junction', 4, 4, 2, true], ['Pipeline T-Junction', 'Pipes', 'junction', 3, 4, 2, true], ['Valve', 'Pipes', 'valve', 2, 2, 2, true],
  ['Pipeline Pump Mk.1', 'Pipes', 'pump', 2, 4, 2, true], ['Pipeline Pump Mk.2', 'Pipes', 'pump', 2, 5, 2, true], ['Pipe Riser', 'Pipes', 'lift', 2, 2, null, true],
  ['Storage Container', 'Storage', 'store', 5, 11, 4, true], ['Industrial Storage Container', 'Storage', 'store', 5, 11, 8, true],
  ['Fluid Buffer', 'Storage', 'store', 6, 6, 8, true], ['Industrial Fluid Buffer', 'Storage', 'store', 14, 14, 12, true],
  ['Dimensional Depot Uploader', 'Storage', 'sink', 5, 10, 4.25, true], ['AWESOME Sink', 'Storage', 'sink', 16, 13, 24, true],
  ['Belt Entry', 'In and out', 'entry', 4, 4, null, true], ['Belt Exit', 'In and out', 'exit', 4, 4, null, true], ['Pipe Entry', 'In and out', 'entry', 4, 4, null, true], ['Pipe Exit', 'In and out', 'exit', 4, 4, null, true],
  ['Truck Station', 'Transport', 'station', 16, 22, 12, true], ['Fluid Truck Station', 'Transport', 'station', 16, 22, 12, true], ['Drone Port', 'Transport', 'station', 24, 24, 15, true],
  ['Train Station', 'Transport', 'static', 34, 16, 20, true], ['Freight Platform', 'Transport', 'station', 34, 16, 20, true], ['Fluid Freight Platform', 'Transport', 'station', 34, 16, 20, true], ['Empty Platform', 'Transport', 'static', 34, 16, 1, true],
  ['Power Pole Mk.1', 'Power', 'static', 1, 1, 7, true], ['Power Pole Mk.2', 'Power', 'static', 1, 1, 8, true], ['Power Pole Mk.3', 'Power', 'static', 1, 1, 9, true],
  ['Power Tower', 'Power', 'static', 14, 12, 30, true], ['Power Storage', 'Power', 'static', 6, 6, 12, true], ['Power Switch', 'Power', 'static', 2, 1, 3, true], ['Priority Power Switch', 'Power', 'static', 2, 2, null, false]
];

// Heights of extractors and generators, the one size the brief has no number for, and two stack sizes (wiki).
// A Water Extractor is 26 m tall, of which 17 m is above the water.
const HEIGHTS = { 'Miner Mk.1': 18, 'Miner Mk.2': 18, 'Miner Mk.3': 18, 'Oil Extractor': 20, 'Water Extractor': 17, 'Resource Well Pressurizer': 23, 'Resource Well Extractor': 5, 'Biomass Burner': 10, 'Coal-Powered Generator': 36, 'Fuel-Powered Generator': 27, 'Nuclear Power Plant': 39 };
const WELL_EXTRACTOR = [4, 4], MORE_STACKS = { 'Somersloop': 50, 'Mercer Sphere': 50 };

const DATA = (() => {
  const recipes = GAME.recipes.map(([name, machine, alt, time, i, o, mw], idx) => ({ name, machine, alt: !!alt, time, in: i, out: o, mw: mw || null, idx }));
  const byName = Object.fromEntries(recipes.map(r => [r.name, r]));
  const fluids = new Set(GAME.fluids), items = {};
  const add = (n, kind) => items[n] || (items[n] = { name: n, fluid: fluids.has(n), kind, recipes: [], usedIn: [], def: null, stack: GAME.stacks[n] || MORE_STACKS[n] || 0 });
  GAME.mined.forEach(n => add(n, 'raw')); GAME.collected.forEach(n => add(n, 'collected')); GAME.waste.forEach(n => add(n, 'waste'));
  for (const r of recipes) { r.in.forEach(([n]) => add(n, 'part').usedIn.push(r.name)); r.out.forEach(([n]) => add(n, 'part').recipes.push(r.name)); }
  GAME.generators.forEach(g => g.fuels.forEach(([n]) => add(n, 'part')));
  // Only used to build things: there is no recipe, they are picked up in the world
  Object.values(GAME.costs).flat().forEach(([n]) => { if (!items[n]) add(n, 'collected').buildOnly = true; });
  GAME.handmade.forEach(n => { if (items[n]) items[n].alsoHand = true; else add(n, 'handmade'); });

  // Starting recipes where no standard recipe has the item's exact name (section 15)
  const START = { 'Biomass': 'Biomass (Leaves)', 'Ficsite Ingot': 'Ficsite Ingot (Iron)', 'Power Shard': 'Power Shard (1)', 'Alien Protein': 'Hog Protein', 'Heavy Oil Residue': 'Heavy Oil Residue', 'Polymer Resin': 'Polymer Resin', 'Dissolved Silica': 'Quartz Purification', 'Portable Miner': 'Automated Miner', 'Turbo Rifle Ammo': 'Turbo Rifle Ammo (Packaged)' };
  for (const it of Object.values(items)) {
    if (it.kind !== 'part') continue;
    it.def = START[it.name] || (byName[it.name] && byName[it.name].out.some(([n]) => n === it.name) ? it.name : null);
    // Standard recipes first, alternates next, unpackaging last
    const rank = r => r === it.def ? 0 : /^Unpackage/.test(r) ? 3 : byName[r].alt ? 2 : 1;
    it.recipes.sort((a, b) => rank(a) - rank(b));
  }

  const machines = Object.fromEntries(GAME.machines.map(m => [m.name, m]));
  const defs = {};
  const portList = (spec, dir) => (spec || '').split(' ').filter(Boolean).map(s => ({ k: s[0] === 'b' ? 'belt' : 'pipe', at: +s.slice(1), side: dir === 'in' ? 'n' : 's', dir }));
  const def = (name, o) => { const p = PORTS[name] || {}; defs[name] = Object.assign({ name, ports: [...portList(p.in, 'in'), ...portList(p.out, 'out')], sized: true, h: null }, o); };
  GAME.machines.forEach(m => def(m.name, { group: 'Production', kind: 'machine', w: m.w, l: m.l, h: m.h, mw: m.mw, sloops: m.sloops }));
  GAME.extractors.forEach(m => def(m.name, { group: 'Extraction', kind: m.rates.length ? 'extractor' : 'static', w: m.w || WELL_EXTRACTOR[0], l: m.l || WELL_EXTRACTOR[1], h: HEIGHTS[m.name], mw: m.mw, rates: m.rates, fluid: m.fluid }));
  GAME.generators.forEach(m => def(m.name, { group: 'Power', kind: 'generator', w: m.w, l: m.l, h: HEIGHTS[m.name], gen: m.mw, fuels: m.fuels, water: m.water }));
  OTHER.forEach(([name, group, kind, w, l, h, sized]) => def(name, { group, kind, w, l, h, sized }));
  const side = (def, list) => { defs[def].ports = list.map(([s, dir, k, at]) => ({ side: s, dir, k, at: at ?? 2 })); };
  for (const s of ['Conveyor Splitter', 'Smart Splitter', 'Programmable Splitter']) side(s, [['n', 'in', 'belt'], ['s', 'out', 'belt'], ['e', 'out', 'belt'], ['w', 'out', 'belt']]);
  for (const s of ['Conveyor Merger', 'Priority Merger']) side(s, [['n', 'in', 'belt'], ['e', 'in', 'belt'], ['w', 'in', 'belt'], ['s', 'out', 'belt']]);
  side('Pipeline Junction', [['n', 'any', 'pipe'], ['s', 'any', 'pipe'], ['e', 'any', 'pipe'], ['w', 'any', 'pipe']]);
  side('Pipeline T-Junction', [['n', 'any', 'pipe', 2], ['s', 'any', 'pipe', 2], ['e', 'any', 'pipe', 2]]);
  side('Valve', [['n', 'in', 'pipe', 1], ['s', 'out', 'pipe', 1]]);
  for (const s of ['Pipeline Pump Mk.1', 'Pipeline Pump Mk.2']) side(s, [['n', 'in', 'pipe', 1], ['s', 'out', 'pipe', 1]]);
  side('Belt Entry', [['s', 'out', 'belt']]); side('Pipe Entry', [['s', 'out', 'pipe']]); side('Belt Exit', [['n', 'in', 'belt']]); side('Pipe Exit', [['n', 'in', 'pipe']]);
  defs['Geothermal Generator'].genRange = [50, 600];
  defs['Conveyor Lift'].k = 'belt'; defs['Pipe Riser'].k = 'pipe';

  const wasteOf = { 'Uranium Fuel Rod': ['Uranium Waste', 50], 'Plutonium Fuel Rod': ['Plutonium Waste', 10] };
  const ingredients = r => [...r.in, ...r.out];
  // Which port each ingredient uses: belts and pipes are filled in the order the recipe lists them
  const assign = (list, k) => list.filter(([n]) => (fluids.has(n) ? 'pipe' : 'belt') === k).map(([n]) => n);
  const portItems = r => { const d = defs[r.machine], q = { in: { belt: assign(r.in, 'belt'), pipe: assign(r.in, 'pipe') }, out: { belt: assign(r.out, 'belt'), pipe: assign(r.out, 'pipe') } }; return d.ports.map(p => q[p.dir][p.k].shift() || null); };
  return { recipes, recipe: n => byName[n], items, machines, defs, wasteOf, portItems, ingredients, costs: GAME.costs, belts: BELTS, pipes: PIPES, isFluid: n => fluids.has(n) };
})();
