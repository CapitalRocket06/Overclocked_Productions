import { open, ok, near, done } from './lib.mjs';
const { browser, page, errors } = await open();
const solve = (targets, choices = {}, steps = {}) => page.evaluate(([t, c, s]) => { const p = State.blank(); p.targets = Object.entries(t).map(([item, rate]) => ({ item, rate })); p.choices = c; p.steps = s; const t0 = performance.now(), r = Solver.solve(p); return { ok: r.ok, ms: performance.now() - t0, problem: r.problem, steps: Object.fromEntries(r.steps.map(x => [x.recipe.name, { exact: x.exact, n: x.n, power: x.power, shards: x.shards, in: Object.fromEntries(x.in.map(q => [q.item, q.rate])), each: Object.fromEntries(x.in.map(q => [q.item, q.each])), out: Object.fromEntries(x.out.map(q => [q.item, q.rate])), notes: Calc.beltNotes(x).map(n => n.text) }])), supply: Object.fromEntries(r.supply.map(q => [q.item, q.rate])), surplus: Object.fromEntries(r.surplus.map(q => [q.item, q.rate])) }; }, [targets, choices, steps]);

console.log('Test 1: data');
const d = await page.evaluate(() => {
  const bad = [];
  for (const i of Object.values(DATA.items)) if (!i.def && !['raw', 'collected', 'waste', 'handmade'].includes(i.kind)) bad.push(i.name);
  const noStack = Object.values(DATA.items).filter(i => !i.fluid && !i.stack && i.kind !== 'handmade').map(i => i.name), noIcon = Object.values(DATA.items).filter(i => i.kind !== 'handmade' && !ICONS[i.name]).map(i => i.name);
  const ports = [], count = {}; for (const r of DATA.recipes) { const used = DATA.portItems(r).filter(Boolean).length; if (used !== r.in.length + r.out.length) ports.push(r.name); }
  for (const m of GAME.machines) { const p = DATA.defs[m.name].ports, c = (d, k) => p.filter(x => x.dir === d && x.k === k).length; if (c('in', 'belt') !== m.bi || c('out', 'belt') !== m.bo || c('in', 'pipe') !== m.pi || c('out', 'pipe') !== m.po) ports.push('ports ' + m.name); }
  const noCost = Object.values(DATA.defs).filter(x => !GAME.costs[x.name]).map(x => x.name), badDef = Object.values(DATA.items).filter(i => i.def && /^Unpackage/.test(i.def)).map(i => i.name), unknown = Object.keys(GAME.stacks).filter(n => !DATA.items[n]);
  return { n: DATA.recipes.length, std: DATA.recipes.filter(r => !r.alt).length, alt: DATA.recipes.filter(r => r.alt).length, uniq: new Set(DATA.recipes.map(r => r.name)).size, bad, noStack, noIcon, ports, noCost, badDef, unknown, items: Object.keys(DATA.items).length };
});
ok(d.n === 276 && d.std === 168 && d.alt === 108 && d.uniq === 276, 'recipes', `${d.n} = ${d.std} + ${d.alt}`);
ok(!d.bad.length, 'every item has a recipe or is raw or collected', d.items + ' items ' + d.bad); ok(!d.ports.length, 'every recipe fits the ports of its machine', d.ports);
ok(!d.unknown.length, 'stack sizes all belong to known items', d.unknown); ok(!d.noIcon.length, 'every item has an icon', d.noIcon); ok(!d.badDef.length, 'no Unpackage recipe by default');
console.log('       without a stack size:', d.noStack.join(', '), '| without a cost:', d.noCost.join(', '));

console.log('Test 2: 15 Reinforced Iron Plate'); let r = await solve({ 'Reinforced Iron Plate': 15 }), s = r.steps;
ok(near(s['Reinforced Iron Plate'].exact, 3) && s['Reinforced Iron Plate'].n === 3, '3 Assemblers'); ok(near(s['Reinforced Iron Plate'].in['Iron Plate'], 90) && near(s['Reinforced Iron Plate'].in.Screws, 180), '90 Iron Plate, 180 Screws');
ok(near(s['Iron Rod'].out['Iron Rod'], 45) && near(s['Iron Ingot'].out['Iron Ingot'], 180) && near(r.supply['Iron Ore'], 180), '45 Iron Rod, 180 Ingot, 180 Ore');
ok(near(s['Iron Plate'].exact, 4.5) && near(s.Screws.exact, 4.5) && near(s['Iron Rod'].exact, 3) && near(s['Iron Ingot'].exact, 6), '4.5 + 4.5 + 3 Constructors, 6 Smelters');
console.log('Test 3: those Assemblers at 150%'); r = await solve({ 'Reinforced Iron Plate': 15 }, {}, { 'Reinforced Iron Plate': { clock: 150 } }); const a = r.steps['Reinforced Iron Plate'];
ok(a.n === 2 && a.shards === 2, '2 Assemblers, 2 shards'); ok(near(a.power, 51.3, .05), 'power', a.power.toFixed(2)); ok(near(s['Reinforced Iron Plate'].power, 45), '45 MW before'); ok(near(a.each.Screws, 90) && a.notes.some(n => /Mk\.1 belt is too slow/.test(n)), 'each needs 90 Screws, Mk.1 too slow', a.notes[0]);
console.log('Test 4: Stitched Iron Plate'); r = await solve({ 'Reinforced Iron Plate': 15 }, { 'Reinforced Iron Plate': 'Stitched Iron Plate' }); s = r.steps;
ok(near(s['Stitched Iron Plate'].exact, 2.667, .001) && near(s['Stitched Iron Plate'].in['Iron Plate'], 50) && near(s['Stitched Iron Plate'].in.Wire, 100), '2.667 Assemblers, 50 Plate, 100 Wire'); ok(near(s['Iron Ingot'].out['Iron Ingot'], 75) && near(s['Copper Ingot'].out['Copper Ingot'], 50), '75 Iron Ingot, 50 Copper Ingot');
console.log('Test 5: Aluminum Ingot'); r = await solve({ 'Aluminum Ingot': 60 }); s = r.steps;
// 90 scrap needs 60 alumina, which needs 60 bauxite and 90 water, and scrap gives 30 water back
ok(r.ok && near(r.supply.Bauxite, 60) && near(r.supply.Water, 60) && !r.surplus.Water, 'water from Aluminum Scrap is reused', JSON.stringify(r.supply)); ok(near((r.supply['Raw Quartz'] || 0) * 5 / 3 + s['Alumina Solution'].out.Silica - 75, r.surplus.Silica || 0), 'silica balance');
console.log('Test 6: Recycled Plastic and Rubber'); r = await solve({ Plastic: 60 }, { Plastic: 'Recycled Plastic', Rubber: 'Recycled Rubber' });
ok(r.ok && near(r.steps['Recycled Plastic'].out.Plastic, 80) && near(r.steps['Recycled Rubber'].out.Rubber, 40) && r.ms < 500, 'solves', `${r.ms.toFixed(1)} ms`);
r = await solve({ Water: 60 }, { Water: 'Unpackage Water' }); ok(!r.ok && /Packaged Water/.test(r.problem.text), 'impossible loop is explained', r.problem.text);
console.log('Test 7: every item with its default recipe');
const all = await page.evaluate(() => { const bad = []; let slow = 0, n = 0; for (const i of Object.values(DATA.items)) { if (i.kind === 'handmade' || i.buildOnly) continue; const p = State.blank(); p.targets = [{ item: i.name, rate: 10 }]; const t = performance.now(); let r; try { r = Solver.solve(p); } catch (e) { bad.push(i.name + ' ' + e.message); continue; } slow = Math.max(slow, performance.now() - t); n++; if (!r.ok) bad.push(i.name + ': ' + r.problem.text); } return { bad, slow, n }; });
ok(!all.bad.length, `${all.n} items`, all.bad.join(' | ') || `slowest ${all.slow.toFixed(0)} ms`);
const mix = await page.evaluate(() => { // every recipe chosen on its own: solved and balanced, or a clear message
  let solved = 0, msg = [], slow = 0; for (const r of DATA.recipes) for (const [item] of r.out) { const p = State.blank(); p.targets = [{ item, rate: 30 }]; p.choices = { [item]: r.name }; const t = performance.now(), q = Solver.solve(p); slow = Math.max(slow, performance.now() - t); if (q.ok) solved++; else msg.push(item + ' <- ' + r.name); } return { solved, msg, slow }; });
ok(mix.slow < 2000, 'every single recipe choice', `${mix.solved} solved, ${mix.msg.length} explained, slowest ${mix.slow.toFixed(0)} ms`); console.log('       explained:', mix.msg.join('; '));
const rnd = await page.evaluate(() => { // random combinations
  let seed = 7, solved = 0, no = 0, slow = 0; const R = n => (seed = seed * 16807 % 2147483647) % n, its = Object.values(DATA.items).filter(i => i.recipes.length); for (let k = 0; k < 400; k++) { const p = State.blank(); p.targets = [{ item: its[R(its.length)].name, rate: 1 + R(300) }, { item: its[R(its.length)].name, rate: 1 + R(300) }]; for (let j = 0; j < 40; j++) { const i = its[R(its.length)]; p.choices[i.name] = i.recipes[R(i.recipes.length)]; } const t = performance.now(), r = Solver.solve(p); slow = Math.max(slow, performance.now() - t); r.ok ? solved++ : no++; if (!r.ok && /balance/.test(r.problem.text)) return { fail: r.problem.text }; } return { solved, no, slow }; });
ok(!rnd.fail && rnd.slow < 4000, '400 random recipe mixes', JSON.stringify(rnd));
ok(!errors.length, 'no console errors', errors.join(' | '));
await browser.close(); done();
