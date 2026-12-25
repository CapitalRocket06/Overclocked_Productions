// Test 8: Send to layout never overlaps, does nothing the second time, and the result really runs.
import { open, ok, near, done } from './lib.mjs';
const { page, errors, browser } = await open();
const r = await page.evaluate(() => {
  const out = [], run = (name, targets, set = {}, floors = 0) => {
    const p = State.blank(name); p.targets = targets.map(([item, rate], i) => ({ id: 900 + i, item, rate })); Object.assign(p.settings, set); State.open(p, { save: false }); Calc.solve();
    if (!Calc.result.ok) { out.push({ name, err: Calc.result.problem.text }); return; }
    if (floors) State.edit('f', q => { const ids = [q.floors[0].id]; for (let i = 0; i < floors; i++) { const id = q.nid++; ids.push(id); q.floors.push(State.newFloor(id, 'F' + (i + 2))); } Calc.result.steps.forEach((s, i) => Calc.setStep(q, s.recipe.name, { floor: i % ids.length ? ids[i % ids.length] : undefined })); });
    Calc.solve(); const t0 = performance.now(); Send.run({ quiet: true }); const ms = performance.now() - t0, n1 = [State.plan.ents.length, State.plan.belts.length], s1 = JSON.stringify([State.plan.ents, State.plan.belts, State.plan.floors]);
    Send.run({ quiet: true }); const same = s1 === JSON.stringify([State.plan.ents, State.plan.belts, State.plan.floors]);
    const ov = State.plan.floors.reduce((s, f) => s + Layout.overlaps(f.id).length, 0), t1 = performance.now(), F = Flow.compute(), fms = performance.now() - t1, probs = [...Layout.problems(), ...F.problems], made = State.plan.targets.map(t => { let v = 0; for (const e of State.plan.ents) if (DATA.defs[e.t].kind === 'exit') for (const [i, q] of (F.ents.get(e.id).items || [])) if (i === t.item) v += q; return [t.item, t.rate, v]; });
    const machines = State.plan.ents.filter(e => DATA.defs[e.t].kind === 'machine').length, want = Calc.result.steps.reduce((s, x) => s + x.n, 0);
    out.push({ name, n1, machines, want, ov, same, ms: Math.round(ms), fms: Math.round(fms), probs: probs.filter(q => !/ m tall/.test(q.text)).map(q => q.level + ' ' + q.text), made });
  };
  run('Rotor 10', [['Rotor', 10]]); run('Plates 600', [['Iron Plate', 600]]); run('Computer 10', [['Computer', 10]]); run('Plastic and Rubber', [['Plastic', 60], ['Rubber', 60]]); run('Turbofuel', [['Turbofuel', 60]]);
  run('Heavy Modular Frame 5', [['Heavy Modular Frame', 5]]); run('Aluminum', [['Aluminum Ingot', 120]]); run('Uranium Fuel Rod', [['Uranium Fuel Rod', 1]]); run('Three targets', [['Motor', 10], ['Cable', 120], ['Concrete', 90]]);
  run('Supercomputer 5', [['Supercomputer', 5]]); run('Copper 1200 on Mk.3', [['Copper Ingot', 1200]], { bestBelt: 3 }); run('Rotor, 3 floors', [['Rotor', 10]], {}, 2); run('HMF, 4 floors', [['Heavy Modular Frame', 4]], {}, 3); run('Computer, 2 floors', [['Computer', 5]], {}, 1); run('Plastic, 2 floors', [['Plastic', 60]], {}, 1);
  run('Nuclear Pasta', [['Nuclear Pasta', 1]]);
  return out;
});
for (const x of r) { console.log(x.name, x.err || `${x.machines} machines, ${x.n1[1]} belts, send ${x.ms} ms, flow ${x.fms} ms`); if (x.err) { ok(false, 'solves'); continue; }
  ok(x.ov === 0, 'no overlaps', x.ov); ok(x.same, 'second send changes nothing'); ok(x.machines === x.want, 'every machine placed', `${x.machines}/${x.want}`); ok(x.made.every(m => near(m[1], m[2], m[1] * .005)), 'targets leave the factory', x.made.map(m => m.join(' ')).join('; ')); ok(!x.probs.length, 'no problems', x.probs.length ? x.probs.length + ': ' + x.probs.slice(0, 3).join(' | ') : ''); }
// Every item, with random alternate recipes, floors, belts and Somersloops
const fuzz = await page.evaluate(() => {
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, bad = []; let n = 0, big = 0, slow = 0, tooFast = 0;
  for (const item of Solver.makeable ? Solver.makeable() : [...new Set(DATA.recipes.flatMap(r => r.out.map(o => o[0])))]) for (let k = 0; k < 2; k++) {
    const p = State.blank('x'); p.targets = [{ id: 900, item, rate: Math.round(3 + rnd() * 57) }]; if (k) { p.targets.push({ id: 901, item: ['Iron Plate', 'Plastic', 'Wire', 'Concrete'][Math.floor(rnd() * 4)], rate: 45 }); for (const r of DATA.recipes) if (r.alt && rnd() < .25) p.choices[r.out[0][0]] = r.name; p.settings.bestBelt = 3 + Math.floor(rnd() * 4); }
    State.open(p, { save: false }); Calc.solve(); if (!Calc.result.ok) continue; if (Calc.result.steps.reduce((s, x) => s + x.n, 0) > 700) { big++; continue; }
    if (k) { State.edit('f', q => { const id = q.nid++; q.floors[0].height = 34; q.floors.push(State.newFloor(id, 'B')); Calc.result.steps.forEach(s => Calc.setStep(q, s.recipe.name, { floor: rnd() < .4 ? id : undefined })); }); Calc.solve(); }
    Send.run({ quiet: true }); n++; const s1 = JSON.stringify([State.plan.ents, State.plan.belts]); Send.run({ quiet: true }); if (s1 !== JSON.stringify([State.plan.ents, State.plan.belts])) bad.push(item + ': second send changed it');
    for (const f of State.plan.floors) if (Layout.overlaps(f.id).length) bad.push(item + ': overlap'); const t = performance.now(), F = Flow.compute(); slow = Math.max(slow, performance.now() - t); const pr = [...Layout.problems(), ...F.problems].filter(q => !/ m tall/.test(q.text)); const big1 = Calc.result.steps.some(s => [...s.in, ...s.out].some(i => (DATA.isFluid(i.item) ? PIPES[p.settings.bestPipe] : BELTS[p.settings.bestBelt]) * 1.001 < i.rate / s.runs * Math.max(...s.clocks) / 100)); if (big1) { if (!/^This (belt|pipe) is too slow\. It needs/.test((F.problems[0] || {}).text)) bad.push(item + ': a machine too fast for its belt is not the first problem listed: ' + (F.problems[0] || {}).text); else tooFast++; } else if (pr.length) bad.push(`${item} (${JSON.stringify(p.targets.map(x => [x.item, x.rate]))}, k${k}): ${pr.length} ${pr[0].text}`);
  }
  return { n, big, tooFast, bad, slow: Math.round(slow) };
});
ok(!fuzz.bad.length, `${fuzz.n} more factories: no overlaps, no shortages`, `${fuzz.bad.length} bad, ${fuzz.big} skipped for size, ${fuzz.tooFast} correctly flagged as too fast for the chosen belt, slowest flow ${fuzz.slow} ms`); fuzz.bad.slice(0, 40).forEach(b => console.log('     ' + b));
ok(!errors.length, 'no console errors', errors.join('; ')); await browser.close(); done();
