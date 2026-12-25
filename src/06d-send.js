// "Send to layout": every missing machine in tidy rows, one row per step, connected by belts and pipes.
// Inputs arrive on the left of a row and outputs leave on the right. Rows are joined through a channel above them.
const Send = (() => {
  const R3 = 3, GAP = 5;                                  // machines face left to right; lanes are 5 m apart
  function blocks(missing) {
    const out = [], best = [BELTS[State.plan.settings.bestBelt], PIPES[State.plan.settings.bestPipe]];
    for (const m of missing) {
      const s = m.step, r = s.recipe, k = 60 / r.time, d = DATA.defs[r.machine]; let list = [...m.missing];
      const most = Math.max(...[...r.in.map(([i, a]) => a * k / best[+DATA.isFluid(i)]), ...r.out.map(([i, a]) => a * k * s.mult / best[+DATA.isFluid(i)])]);
      while (list.length) {
        let sum = 0, n = 0; while (n < list.length && n < CONFIG.planner.machinesPerRow && (n === 0 || (sum + list[n] / 100) * most <= 1.0001) && (n + 1) * (d.w + 1) <= 120 + d.w) sum += list[n++] / 100;
        out.push({ step: s, r, d, clocks: list.splice(0, n), runs: sum, floor: Calc.floorOf(r.name) });
      }
    }
    return out;
  }

  function build(p, missing, withBelts) {
    const B = blocks(missing), ents = [], belts = [], lanes = [], edges = [], lifts = [];
    const ent = (t, f, x, y, r, o) => { const e = Object.assign({ id: p.nid++, t, f, x, y, r }, o); ents.push(e); return e; };
    const side = (e, s) => { const i = Layout.ports(e).findIndex(q => q.side === s); return [e.id, i]; };
    const belt = (k, f, a, b, w) => { const o = { id: p.nid++, k, f, mk: 0, a, b }; if (w && w.length) o.w = w; belts.push(o); };
    const cursor = {};
    for (const b of B) {
      const items = DATA.portItems(b.r), d = b.d, ins = [], outs = []; d.ports.forEach((q, i) => { if (items[i]) (q.dir === 'in' ? ins : outs).push([i, q, items[i]]); });
      const x0 = cursor[b.floor] ?? 0, xm = x0 + (withBelts ? GAP * ins.length : 1), pitch = d.w + 1;
      b.ents = b.clocks.map((c, i) => { const o = { rec: b.r.name }; if (c !== 100) o.clock = c; if (b.step.sloops) o.sl = b.step.sloops; return ent(d.name, b.floor, xm, i * pitch, R3, o); });
      const rateOf = (list, item, m) => list.find(q => q[0] === item)[1] * 60 / b.r.time * b.runs * m;
      ins.forEach(([i, q, item], j) => lanes.push({ dir: 'in', f: b.floor, k: q.k, item, rate: rateOf(b.r.in, item, 1), x: xm - 3 - GAP * (ins.length - 1 - j), ends: b.ents.map(e => ({ ref: [e.id, i], y: e.y + d.w - q.at })), links: [] }));
      outs.forEach(([i, q, item], j) => lanes.push({ dir: 'out', by: outs.length > 1, f: b.floor, k: q.k, item, rate: rateOf(b.r.out, item, b.step.mult), x: xm + d.l + 3 + GAP * j, ends: b.ents.map(e => ({ ref: [e.id, i], y: e.y + d.w - q.at })), links: [] }));
      cursor[b.floor] = xm + d.l + (withBelts ? GAP * outs.length + 2 : 5);
    }
    if (withBelts) {
      // Who feeds whom: same floor first, then across floors. What is left comes in from or goes out of the factory.
      const small = r => Math.max(.02, r * 5e-4);
      for (const item of new Set(lanes.map(l => l.item))) {
        const S = lanes.filter(l => l.item === item && l.dir === 'out').map(l => ({ l, r: l.rate })).sort((a, b) => !!b.l.by - !!a.l.by), D = lanes.filter(l => l.item === item && l.dir === 'in').map(l => ({ l, r: l.rate }));
        for (const same of [true, false]) for (const s of S) for (const t of D) { if (same !== (s.l.f === t.l.f)) continue; const v = Math.min(s.r, t.r); if (v <= small(s.l.rate)) continue; s.r -= v; t.r -= v; const g = link(s.l, t.l, v), al = { s: s.l, t: t.l, v, g }; (s.l.al = s.l.al || []).push(al); (t.l.al = t.l.al || []).push(al); }
        for (const t of D) if (t.r > small(t.l.rate)) t.l.entry = t.r; for (const s of S) if (s.r > small(s.l.rate)) s.l.exit = s.r;
      }
      // Several rows sharing an item over several belts: plain splitters would share evenly and starve someone.
      // Byproducts are used before anything made on purpose, or they would back up and stop their machine.
      // The last customer of a source gets only what is left over, and the last source of a customer is used last.
      for (const l of lanes) if (l.al && l.dir === 'out') { const last = l.al[l.al.length - 1], n = l.al.length + (l.exit ? 1 : 0); if (n < 2) continue; if (l.exit) l.exitRest = true; else if (last.t.al.length + (last.t.entry ? 1 : 0) > 1) { last.g[0].rest = true; last.g[0].cap = last.v; } }
      for (const l of lanes) if (l.al && l.dir === 'in' && !l.entry && l.al.length > 1) { const last = l.al[l.al.length - 1], s = last.s; if (s.exit || s.al[s.al.length - 1] !== last || l.al.some(q => q !== last && q.s.by)) { const g = last.g[last.g.length - 1]; g.low = true; g.cap = last.v; } }
      function link(a, b, rate) {
        if (a.f === b.f) { const e = { a, b, rate }; a.links.push(e); b.links.push(e); edges.push(e); return [e]; }
        // Change floor with a lift, stopping on the way when the climb is over 48 m
        const F = p.floors.map(f => f.id), from = F.indexOf(a.f), to = F.indexOf(b.f), step = Math.sign(to - from); let i = from, prev = a; const made = [];
        while (i !== to) { let j = i + step; while (j !== to && Layout.rise(F[i], F[j + step]) <= LIFT_MAX) j += step; const x = -4 - 4 * lifts.length, L = ent(a.k === 'pipe' ? 'Pipe Riser' : 'Conveyor Lift', F[i], x - 1, 0, 0, { f2: F[j], r2: 2, mk: 0 }); lifts.push(L); const into = { dir: 'in', f: F[i], k: a.k, item: a.item, x, lift: [L.id, 0], links: [] }, up = { dir: 'out', f: F[j], k: a.k, item: a.item, x, lift: [L.id, 1], links: [] }; lanes.push(into, up); made.push(...link(prev, into, rate)); prev = up; i = j; }
        made.push(...link(prev, b, rate)); return made;
      }
      // Give every connection its own line in the channel; lines are shared where they do not touch
      const rows = {}; let deepest = 0;
      edges.sort((a, b) => Math.abs(a.a.x - a.b.x) - Math.abs(b.a.x - b.b.x));
      for (const e of edges) { const R = rows[e.a.f] = rows[e.a.f] || [], lo = Math.min(e.a.x, e.b.x) - 3, hi = Math.max(e.a.x, e.b.x) + 3; let c = 0; while (R[c] && R[c].some(([a, b]) => lo < b && a < hi)) c++; (R[c] = R[c] || []).push([lo, hi]); e.y = -4 - GAP * c; deepest = Math.max(deepest, c + 1); }
      const top = f => -4 - GAP * (rows[f] ? rows[f].length : 0) - 1;
      const split = (l, x, y) => l.k === 'pipe' ? ent('Pipeline Junction', l.f, x - 2, y - 2, 0) : null, digits = v => 10 ** Math.max(4, 6 - Math.ceil(Math.log10(v))), down = v => Math.floor(v * digits(v) + 1e-3) / digits(v), upTo = v => Math.ceil(v * digits(v) - 1e-3) / digits(v), limit = v => Math.round(v * digits(v)) / digits(v);
      // Rounding matters in a loop that reuses its own byproduct: a drop too much fresh water would slowly stall it, so round towards the stable side.
      // A valve on a pipe, 3 m from the lane it belongs to
      const valve = (g, x, dir, rate) => { const f = g.a.f, e = ent('Valve', f, x - 1, g.y - 1, dir > 0 ? 3 : 1, { rate: limit(rate) }); belt('pipe', f, g.from, side(e, dir > 0 ? 'w' : 'e'), g.way); g.from = side(e, dir > 0 ? 'e' : 'w'); g.way = []; };
      for (const l of lanes.filter(l => l.dir === 'out')) {
        let at, way = []; const k = l.k;
        if (l.lift) at = l.lift; else {
          const m = [...l.ends].sort((a, b) => b.y - a.y); at = m[0].ref; way = [[l.x, m[0].y]];
          for (const q of m.slice(1)) { const e = split(l, l.x, q.y) || ent('Conveyor Merger', l.f, l.x - 2, q.y - 2, 2); belt(k, l.f, at, side(e, 's'), way); belt(k, l.f, q.ref, side(e, 'w')); at = side(e, 'n'); way = []; }
        }
        const dst = l.links.sort((a, b) => b.y - a.y);
        dst.forEach((g, i) => { if (i === dst.length - 1 && !l.exit) { g.from = at; g.way = [...way, [l.x, g.y]]; done(g); return; } const later = l.exitRest || dst.slice(i + 1).some(q => q.rest), smart = k === 'belt' && (g.rest || later), e = split(l, l.x, g.y) || ent(smart ? 'Smart Splitter' : 'Conveyor Splitter', l.f, l.x - 2, g.y - 2, 2); belt(k, l.f, at, side(e, 's'), way); g.from = side(e, g.b.x > l.x ? 'e' : 'w'); g.way = []; at = side(e, 'n'); way = []; if (smart) { e.rules = [['none'], ['none'], ['none']]; e.rules[g.from[1] - 1] = [g.rest ? 'overflow' : 'any']; e.rules[at[1] - 1] = [g.rest ? 'any' : 'overflow']; } done(g); });
        function done(g) { if (k === 'pipe' && g.rest) { const dir = Math.sign(g.b.x - l.x); valve(g, l.x + 3 * dir, dir, g.cap); } }
        if (l.exit) { const e = ent(k === 'pipe' ? 'Pipe Exit' : 'Belt Exit', l.f, l.x - 2, top(l.f) - (l.exitRest && k === 'pipe' ? 8 : 4), 2, { item: l.item }); if (l.exitRest && k === 'pipe') { const v = ent('Valve', l.f, l.x - 1, top(l.f) - 3, 2, { rate: down(l.exit) }); belt(k, l.f, at, side(v, 's'), way); at = side(v, 'n'); way = []; } belt(k, l.f, at, side(e, 's'), way); }
      }
      for (const l of lanes.filter(l => l.dir === 'in')) {
        const k = l.k, src = l.links.sort((a, b) => a.y - b.y); let at = null, way = [];
        if (l.entry) { const e = ent(k === 'pipe' ? 'Pipe Entry' : 'Belt Entry', l.f, l.x - 2, top(l.f) - 4, 0, { item: l.item, rate: l.al && k === 'pipe' ? down(l.entry) : upTo(l.entry) }); at = side(e, 's'); }
        let low = !!(l.entry && l.al); for (const g of src) { if (k === 'pipe' && g.low) { const dir = Math.sign(l.x - g.a.x); valve(g, l.x - 3 * dir, dir, g.cap); } if (!at) { at = g.from; way = [...g.way, [l.x, g.y]]; low = g.low; continue; } const first = k === 'belt' && (low || g.low), e = split(l, l.x, g.y) || ent(first ? 'Priority Merger' : 'Conveyor Merger', l.f, l.x - 2, g.y - 2, 0), arm = side(e, g.a.x > l.x ? 'e' : 'w'); if (first) e.pr = (low ? arm : side(e, 'n'))[1]; low = low || g.low; belt(k, l.f, at, side(e, 'n'), way); belt(k, l.f, g.from, arm, g.way); at = side(e, 's'); way = []; }
        if (l.lift) { belt(k, l.f, at, l.lift, way); continue; }
        const m = [...l.ends].sort((a, b) => a.y - b.y); m.forEach((q, i) => { if (i === m.length - 1) { belt(k, l.f, at, q.ref, [...way, [l.x, q.y]]); return; } const e = split(l, l.x, q.y) || ent('Conveyor Splitter', l.f, l.x - 2, q.y - 2, 0); belt(k, l.f, at, side(e, 'n'), way); belt(k, l.f, side(e, 'e'), q.ref); at = side(e, 's'); way = []; });
      }
    }
    return { ents, belts };
  }

  function run(opts = {}) {
    const res = Calc.result; if (!res.ok) { UI.toast('Fix the recipe problem in the Calculator first.', 'bad'); return 0; }
    const rows = Layout.compare().filter(r => r.missing.length); if (!rows.length) { UI.toast(res.steps.length ? 'Every machine in the plan is already in the layout.' : 'Add an item in the Calculator first.'); return 0; }
    let count = 0, had = State.plan.ents.length > 0, touched = [];
    State.edit('Send to layout', p => {
      const { ents, belts } = build(p, rows, p.settings.autoBelts !== false); count = rows.reduce((s, r) => s + r.missing.length, 0);
      // Place the new block below everything that is already there, on whole foundations
      let x0 = Infinity, y0 = Infinity, low = -Infinity; const F = Layout.F, grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); }; ents.forEach(e => grow(e.x, e.y)); belts.forEach(b => (b.w || []).forEach(w => grow(w[0] - 1, w[1] - 1)));
      for (const f of p.floors) { const b = Layout.bounds(f.id); if (b) low = Math.max(low, b.y + b.h); }
      const dx = Math.ceil((1 - x0) / F) * F, dy = Math.ceil(((low === -Infinity ? 1 : low + F) - y0) / F) * F;
      ents.forEach(e => { e.x += dx; e.y += dy; }); belts.forEach(b => { if (b.w) b.w = b.w.map(([x, y]) => [x + dx, y + dy]); });
      for (const f of p.floors) {
        let a = [Infinity, Infinity, -Infinity, -Infinity]; const add = (x, y, w, h) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x + w), Math.max(a[3], y + h)]; };
        for (const e of ents) if (e.f === f.id || e.f2 === f.id) { const r = Layout.rect(e); add(r.x, r.y, r.w, r.h); } for (const b of belts) if (b.f === f.id) for (const w of b.w || []) add(w[0] - 1, w[1] - 1, 2, 2);
        if (a[0] === Infinity) continue; touched.push(f.id); const s = new Set(Layout.cells(f)); for (const k of Layout.under({ x: a[0], y: a[1], w: a[2] - a[0], h: a[3] - a[1] })) s.add(k); Layout.setCells(f, s);
      }
      p.ents.push(...ents); p.belts.push(...belts);
    });
    if (!opts.quiet) { UI.show('layout'); Editor.goFloor(touched[0]); Editor.fit(); UI.toast(`${count} machine${count > 1 ? 's' : ''} placed.${had ? ' They have their own inputs and outputs below your existing work.' : ''}`); }
    return count;
  }
  return { run, build };
})();
