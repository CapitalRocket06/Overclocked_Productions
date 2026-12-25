// Step 7: the build cost of a small factory, worked out by hand.
import { open, ok, done } from './lib.mjs';
const { page, errors, browser } = await open();
const r = await page.evaluate(() => {
  const p = State.blank('Hand'), f = 1; p.nid = 50; p.floors[0].fnd = [[0, 0, 3], [1, 0, 3]]; p.floors.push(State.newFloor(40, 'Up')); p.floors[1].fnd = [[0, 0, 1]];
  const con = DATA.defs.Constructor, inn = con.ports.findIndex(q => q.dir === 'in'), out = 1 - inn, spl = DATA.defs['Conveyor Splitter'].ports;
  p.ents.push({ id: 10, t: 'Constructor', f, x: 0, y: 0, r: 0, rec: 'Iron Plate', clock: 150 }, { id: 11, t: 'Conveyor Splitter', f, x: 20, y: 4, r: 0 }, { id: 12, t: 'Conveyor Lift', f, f2: 40, x: 28, y: 4, r: 0, r2: 2, mk: 2 }, { id: 13, t: 'Belt Entry', f, x: 40, y: 20, r: 0, item: 'Iron Ingot' });
  const P = q => { Object.assign(State.plan, p); }; p.belts.push({ id: 20, k: 'belt', f, mk: 1, a: [10, out], b: [11, 0] }); State.open(p, { save: false }); const len = Layout.pathLength(State.plan.belts[0]);
  return { len, parts: Object.fromEntries(Costs.parts('all').map(x => [x.item, [x.n, x.slots]])), up: Costs.parts(40).map(x => [x.item, x.n]), t: Costs.tally('all').map(x => [x.name, x.n]) };
});
/* By hand:  10 foundations: 50 Concrete.  Constructor: 2 Reinforced Iron Plate, 8 Cable.  Splitter: 2 Iron Plate, 2 Cable.
   Lift Mk.2, 16 m: 16 Reinforced Iron Plate.  One lift floor hole: 2 Iron Rod, 2 Iron Plate, 2 Concrete.
   Belt Mk.1 of L metres: L / 2 rounded up Iron Plate.  Constructor at 150%: 1 Power Shard.  The entry marker is free. */
const want = { Concrete: 52, 'Reinforced Iron Plate': 18, Cable: 10, 'Iron Rod': 2, 'Iron Plate': 4 + Math.ceil(r.len / 2 - 1e-9), 'Power Shard': 1 };
console.log(`     belt length ${r.len} m`); for (const [i, n] of Object.entries(want)) ok(r.parts[i] && r.parts[i][0] === n, `${n} ${i}`, r.parts[i] ? r.parts[i][0] : 'missing');
ok(Object.keys(r.parts).length === Object.keys(want).length, 'nothing else is listed', Object.keys(r.parts).join(', ')); ok(Object.values(r.parts).every(x => x[1] === 1), 'one slot each'); ok(JSON.stringify(r.up) === '[["Concrete",10]]', 'the upper floor alone: 2 foundations, 10 Concrete', JSON.stringify(r.up));
// What I already have, typed in
await page.click('[data-a=view][data-x=cost]'); await page.fill('[data-i=have][data-x=Concrete]', '40'); await page.keyboard.press('Tab'); const row = await page.locator('tr', { has: page.locator('[data-i=have][data-x=Concrete]') }).innerText(); ok(/\b12\s*$/.test(row), 'with 40 Concrete in hand, 12 are missing', row.replace(/\s+/g, ' '));
const big = await page.evaluate(() => { const p = State.blank('b'); p.floors[0].fnd = Array.from({ length: 30 }, (_, y) => [y, 0, 29]); State.open(p, { save: false }); return Costs.parts('all'); }); ok(big[0].n === 4500 && big[0].slots === 9, '900 foundations: 4500 Concrete in 9 slots', JSON.stringify(big));
ok(!errors.length, 'no console errors', errors.join('; ')); await browser.close(); done();
