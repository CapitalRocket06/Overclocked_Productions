// Works out the steady flow on every belt and pipe. Nothing is simulated item by item.
// Two numbers are passed around until they settle: what each building could send (offer),
// and what the next one would take (limit). The flow is the smaller of the two.
const Flow = (() => {
  const INF = 1e9, TOL = .005, whole = u => u > .9998 ? 1 : u; // clock speeds are rounded in the game, so ignore misses under 0.02%
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v), sum = m => { let s = 0; for (const v of m.values()) s += v; return s; };
  // One outlet's even share of a total when the others stop at their own limits
  function share(total, others) { let rem = total, n = others.length + 1; for (const o of [...others].sort((a, b) => a - b)) { if (o <= rem / n) { rem -= o; n--; } else break; } return Math.max(0, rem / n); }

  const defItem = { 'Oil Extractor': 'Crude Oil', 'Water Extractor': 'Water', 'Resource Well Extractor': 'Nitrogen Gas' };
  const minable = t => /^Miner/.test(t) ? GAME.mined.filter(i => !DATA.isFluid(i)) : t === 'Resource Well Extractor' ? ['Nitrogen Gas', 'Water', 'Crude Oil'] : [defItem[t]];
  const extractItem = e => e.item || defItem[e.t] || 'Iron Ore';
  const extractRate = e => { const r = Layout.def(e).rates; return (r[r.length > 1 ? e.purity ?? 1 : 0]) * (e.clock || 100) / 100; };
  // What a machine or generator uses and makes at full speed: item -> per minute
  function job(e) {
    const d = Layout.def(e), clock = (e.clock || 100) / 100, use = new Map(), make = new Map();
    if (d.kind === 'machine') { const r = DATA.recipe(e.rec); if (!r) return null; const k = 60 / r.time * clock, m = Solver.sloopMult(r, e.sl); r.in.forEach(([i, a]) => add(use, i, a * k)); r.out.forEach(([i, a]) => add(make, i, a * k * m)); return { use, make }; }
    if (d.kind === 'generator') { const f = d.fuels.find(x => x[0] === e.fuel) || d.fuels[0]; use.set(f[0], f[1] * clock); if (d.water) use.set('Water', d.water * clock); const w = DATA.wasteOf[f[0]]; if (w) make.set(w[0], f[1] * clock * w[1]); return { use, make }; }
    return null;
  }
  const isSource = (e, d) => d.kind === 'entry' || d.kind === 'extractor' || (d.kind === 'station' && e.mode !== 'out' && !!e.item) || (d.kind === 'store' && !!e.item);

  let memo = null;
  function compute() {
    if (memo && memo.rev === Layout.rev && memo.plan === State.plan) return memo;
    const P = State.plan, I = Layout.index(), nodes = new Map(), edges = [];
    for (const e of P.ents) { const d = Layout.def(e); nodes.set(e.id, { e, d, kind: d.kind, ins: [], outs: [], job: job(e), src: isSource(e, d) }); }
    for (const b of P.belts) {
      const a = nodes.get(b.a[0]), z = nodes.get(b.b[0]); if (!a || !z) continue; const caps = b.k === 'pipe' ? PIPES : BELTS, best = b.k === 'pipe' ? P.settings.bestPipe : P.settings.bestBelt;
      const g = { b, a, z, pa: b.a[1], pz: b.b[1], cap: caps[b.mk || best], best, O: new Map(), L: new Map(), raw: new Map(), want: new Map(), items: new Set() }; a.outs.push(g); z.ins.push(g); edges.push(g);
    }
    const liftCap = n => { const k = n.d.k, c = k === 'pipe' ? PIPES : BELTS; return c[n.e.mk || (k === 'pipe' ? P.settings.bestPipe : P.settings.bestBelt)]; };
    const rules = (n, g) => { const r = (n.e.rules || [])[g.pa - 1]; return r && r.length ? r : ['any']; };
    // Which outlets of a splitter an item may use. Overflow outlets only get what the rest cannot take.
    function lanes(n, item) { if (n.kind !== 'smart') return [n.outs, []]; const named = n.outs.filter(g => rules(n, g).includes(item)); const main = named.length ? [...named, ...n.outs.filter(g => !named.includes(g) && rules(n, g).includes('any'))] : n.outs.filter(g => rules(n, g).some(r => r === 'any' || r === 'undefined')); return [main, n.outs.filter(g => !main.includes(g) && rules(n, g).includes('overflow'))]; }
    const passes = new Set(['splitter', 'smart', 'merger', 'priority', 'junction', 'valve', 'pump', 'lift', 'store']);

    // 1. Which items can reach each belt
    const todo = []; const put = (g, i) => { if (!g.items.has(i)) { g.items.add(i); todo.push([g, i]); } }, solid = i => !DATA.isFluid(i);
    for (const n of nodes.values()) { const made = n.job ? [...n.job.make.keys()] : n.src ? [n.kind === 'extractor' ? extractItem(n.e) : n.e.item] : []; for (const i of made) if (i) for (const g of n.outs) if ((g.b.k === 'belt') === solid(i)) put(g, i); }
    while (todo.length) { const [g, i] = todo.pop(), n = g.z; if (passes.has(n.kind)) { const [m, o] = lanes(n, i); for (const h of [...m, ...o]) put(h, i); } }
    // Start from the best case and work down
    for (const g of edges) for (const i of g.items) { g.O.set(i, g.cap); g.L.set(i, g.cap); }

    // 2. Order the buildings from sources to ends, so it settles in a few passes
    const order = [], seen = new Set(), visit = s => { const st = [[s, 0]]; seen.add(s); while (st.length) { const t = st[st.length - 1], g = t[0].outs[t[1]++]; if (!g) { order.push(t[0]); st.pop(); } else if (!seen.has(g.z)) { seen.add(g.z); st.push([g.z, 0]); } } };
    for (const n of nodes.values()) if (!n.ins.length && !seen.has(n)) visit(n); for (const n of nodes.values()) if (!seen.has(n)) visit(n); order.reverse();
    let change = 0, damp = 1;
    const setAll = (g, key, raw, vals) => { g[raw] = vals; let s = 0; for (const [, v] of vals) s += v; const c = room(g), f = s > c ? c / s : 1; for (const i of g.items) { const v = (vals.get(i) || 0) * f, o = g[key].get(i) || 0, x = o + (v - o) * damp; if (Math.abs(x - o) > change) change = Math.abs(x - o); g[key].set(i, x); } };
    const got = (n, i) => { let s = 0; for (const g of n.ins) s += g.O.get(i) || 0; return s; }, takes = (n, i) => { let s = 0; for (const g of n.outs) s += g.L.get(i) || 0; return s; };
    let coupled = false, open = true; const room = g => open ? INF : g.cap, liftRoom = n => open ? INF : liftCap(n);
    // // first settle with every machine at full speed, then let shortages and backing up spread
    const inRatio = (n, skip) => { let u = 1; if (!coupled) return u; for (const [i, r] of n.job.use) if (i !== skip) u = Math.min(u, got(n, i) / r); return whole(u); }, outRatio = (n, skip) => { let u = 1; if (!coupled) return u; for (const [i, r] of n.job.make) if (i !== skip) u = Math.min(u, takes(n, i) / r); return whole(u); };

    function forward(n) {
      if (!n.outs.length) return; const res = new Map(n.outs.map(g => [g, new Map()]));
      const spread = (i, total, list, rest = []) => { for (const g of list) if (g.items.has(i)) res.get(g).set(i, share(total, list.filter(h => h !== g).map(h => h.L.get(i) || 0))); if (rest.length) { const left = Math.max(0, total - list.reduce((s, g) => s + (g.L.get(i) || 0), 0)); for (const g of rest) res.get(g).set(i, share(left, rest.filter(h => h !== g).map(h => h.L.get(i) || 0))); } };
      if (n.job) for (const [i, r] of n.job.make) spread(i, r * Math.min(inRatio(n), outRatio(n, i)), n.outs.filter(g => g.items.has(i)));
      else {
        const all = new Set(n.outs.flatMap(g => [...g.items]));
        for (const i of all) {
          let t = passes.has(n.kind) ? got(n, i) : 0; if (n.kind === 'extractor' && i === extractItem(n.e)) t += extractRate(n.e); else if (n.src && i === n.e.item) t += n.e.rate > 0 ? n.e.rate : n.outs.reduce((s, g) => s + g.cap, 0);
          if (n.kind === 'lift') t = Math.min(t, liftRoom(n)); if (n.kind === 'valve' && n.e.rate > 0) t = Math.min(t, n.e.rate);
          const [m, o] = lanes(n, i); spread(i, t, m, o);
        }
      }
      for (const [g, v] of res) setAll(g, 'O', 'raw', v);
    }
    function backward(n) {
      if (!n.ins.length) return; const res = new Map(n.ins.map(g => [g, new Map()])), all = new Set(n.ins.flatMap(g => [...g.items]));
      for (const i of all) {
        const from = n.ins.filter(g => g.items.has(i)); let space;
        if (n.job) space = n.job.use.has(i) ? n.job.use.get(i) * Math.min(1, inRatio(n, i), outRatio(n)) : 0;
        else if (n.kind === 'exit' || n.kind === 'sink' || n.kind === 'station' || (n.kind === 'store' && !n.outs.length)) space = INF;
        else if (!passes.has(n.kind)) space = 0;
        else { const [m, o] = lanes(n, i); space = [...m, ...o].reduce((s, g) => s + (g.L.get(i) || 0), 0); if (n.kind === 'lift') space = Math.min(space, liftRoom(n)); if (n.kind === 'valve' && n.e.rate > 0) space = Math.min(space, n.e.rate); }
        const first = n.kind === 'priority' ? from.find(g => g.pz === (n.e.pr || 0)) : null;
        for (const g of from) { const others = from.filter(h => h !== g).map(h => h.O.get(i) || 0); res.get(g).set(i, space >= INF ? room(g) : first ? (g === first ? space : share(Math.max(0, space - (first.O.get(i) || 0)), from.filter(h => h !== g && h !== first).map(h => h.O.get(i) || 0))) : share(space, others)); }
      }
      for (const [g, v] of res) setAll(g, 'L', 'want', v);
    }
    const begin = () => { for (const g of edges) for (const i of g.items) { g.O.set(i, room(g)); g.L.set(i, 0); } for (let k = 0; k < 2; k++) for (let j = order.length - 1; j >= 0; j--) backward(order[j]); };
    // First without any belt limits, to see what every belt should carry. Then again with them.
    begin(); for (let k = 0; k < 100; k++) { change = 0; for (const n of order) forward(n); for (let j = order.length - 1; j >= 0; j--) backward(order[j]); if (change < 1e-6) break; }
    for (const g of edges) { g.full = 0; for (const i of g.items) g.full += Math.min(g.O.get(i) || 0, g.L.get(i) || 0); } open = false; begin();
    let pass = 0; for (; pass < 600; pass++) { change = 0; for (const n of order) forward(n); for (let j = order.length - 1; j >= 0; j--) backward(order[j]); if (change < 1e-6 || (!coupled && pass === 100)) { if (coupled) break; coupled = true; } if (pass === 250) damp = .5; if (pass === 420) damp = .2; }

    coupled = true;

    // 3. Results
    const out = { rev: Layout.rev, plan: P, passes: pass, belts: new Map(), ents: new Map(), problems: [], made: new Map(), power: 0, maxPower: 0, gen: 0 };
    const name = n => n.e.t, prob = (level, floor, o) => out.problems.push(Object.assign({ level, floor, ids: [] }, o));
    for (const g of edges) {
      const items = [...g.items].map(i => [i, Math.min(g.O.get(i), g.L.get(i))]).filter(x => x[1] > 1e-3).sort((a, b) => b[1] - a[1]), rate = items.reduce((s, x) => s + x[1], 0), caps = g.b.k === 'pipe' ? PIPES : BELTS, find = g.b.k === 'pipe' ? Solver.pipeFor : Solver.beltFor, auto = !g.b.mk, mark = g.b.mk || Math.min(find(rate) || g.best, g.best) || 1;
      let wants = 0; for (const i of g.items) wants += Math.min(g.raw.get(i) || 0, g.want.get(i) || 0);
      wants = Math.max(wants, g.full || 0); // what it would carry with every machine at full speed
      const r = { rate, items, mark, auto, cap: caps[mark], want: wants, state: rate > 1e-3 ? 'ok' : 'empty', all: [...g.items] };
      if (wants > g.cap * (1 + TOL)) { const up = find(wants); r.state = 'slow'; r.need = up; const m = [g.z, g.a].find(n => n.job && (n === g.z ? n.ins : n.outs).filter(h => [...h.items].some(i => g.items.has(i))).length === 1), pct = m && Math.floor((m.e.clock || 100) * caps[g.best] / wants);
        r.fix = up && up <= g.best ? `Upgrade to Mk.${up}.` : `It needs ${UI.fmt(wants)}/min, more than your best ${g.b.k}. ${m ? `Lower the ${m.e.t} to ${pct}% and add another one` : `Split it over two ${g.b.k}s`}${up ? `, or raise "Best ${g.b.k === 'pipe' ? 'pipe' : 'conveyor belt'}" in the Calculator to Mk.${up}` : ''}.`; prob('bad', g.b.f, { belt: g.b.id, up, text: `This ${g.b.k} is too slow. ${r.fix}` }); }
      const stuck = [...g.items].filter(i => (g.O.get(i) || 0) > .01 && (g.L.get(i) || 0) < 1e-3); r.stuck = stuck;
      if (stuck.length && g.z.job && stuck.some(i => !g.z.job.use.has(i))) { const i = stuck.find(i => !g.z.job.use.has(i)); r.state = 'jam'; prob('bad', g.b.f, { belt: g.b.id, ids: [g.z.e.id], text: `${i} is going into a ${name(g.z)} that does not use it. Connect it somewhere else or change the recipe.` }); }
      else if (stuck.length && items.length) { r.state = 'jam'; prob('bad', g.b.f, { belt: g.b.id, text: `${stuck[0]} has nowhere to go and will block this mixed ${g.b.k}. Use a Smart Splitter to send it away.` }); }
      else if (stuck.length) r.state = 'stopped';
      if (!g.items.size) r.state = 'empty';
      out.belts.set(g.b.id, r);
    }
    for (const n of nodes.values()) {
      const e = n.e, r = { u: 0, state: 'ok', text: '', used: [], makes: [] };
      if (n.kind === 'machine' && !n.job) { r.state = 'idle'; r.text = 'Choose a recipe.'; prob('warn', e.f, { ids: [e.id], text: `This ${e.t} has no recipe. Choose one in Details.` }); }
      else if (n.job) {
        const inU = inRatio(n), outU = outRatio(n), u = Math.max(0, Math.min(1, inU, outU)); r.u = u; r.used = [...n.job.use].map(([i, v]) => [i, v * u, v]); r.makes = [...n.job.make].map(([i, v]) => [i, v * u, v]);
        if (u < 1 - TOL) {
          if (inU <= outU + 1e-6) { const l = [...n.job.use].filter(([i, v]) => got(n, i) / v < 1 - TOL), gone = l.filter(([i]) => !n.ins.some(g => g.items.has(i))); r.state = 'short'; r.items = l.map(x => x[0]); r.text = gone.length ? `No ${Solver.listText(gone.map(x => x[0]))} arrives. Connect ${gone.length > 1 ? 'them' : 'it'}.` : `Short of ${l.map(([i, v]) => `${i}: gets ${UI.fmt(got(n, i))} of ${UI.fmt(v)}/min`).join(', ')}. Send more, or lower the clock speed.`; }
          else { const l = [...n.job.make].filter(([i, v]) => takes(n, i) / v < 1 - TOL), open = l.filter(([i]) => !n.outs.some(g => g.items.has(i))); if (open.length) { r.state = 'blocked'; r.text = `${Solver.listText(open.map(x => x[0]))} has no way out. Connect the output.`; } else if (u < 1e-3) { r.state = 'blocked'; r.text = `${l[0][0]} is backed up. Something further along is stopped.`; } else { r.state = 'eased'; r.text = `Runs ${UI.fmt(u * 100, 1)}% of the time, because less ${l[0][0]} is needed. This is fine.`; } }
          if (r.state !== 'eased') prob(r.state === 'blocked' ? 'bad' : 'warn', e.f, { ids: [e.id], text: `${e.t}${e.rec ? ` (${e.rec})` : ''}: ${r.text}` });
        }
      } else if (n.kind === 'extractor') { const i = extractItem(e), full = extractRate(e), v = Math.min(full, takes(n, i)); r.u = v / full; r.makes = [[i, v, full]]; if (!n.outs.length) { r.state = 'blocked'; r.text = 'Connect the output.'; prob('bad', e.f, { ids: [e.id], text: `${e.t}: ${i} has no way out. Connect the output.` }); } else if (r.u < 1 - TOL) { r.state = 'eased'; r.text = `Runs ${UI.fmt(r.u * 100, 1)}% of the time.`; } }
      else {
        const inn = new Map(), ot = new Map(); for (const g of n.ins) for (const i of g.items) add(inn, i, Math.min(g.O.get(i), g.L.get(i))); for (const g of n.outs) for (const i of g.items) add(ot, i, Math.min(g.O.get(i), g.L.get(i)));
        const flow = n.kind === 'entry' || (n.src && !n.ins.length) ? ot : inn; r.items = [...flow].filter(x => x[1] > 1e-3); r.rate = sum(flow); r.u = r.rate > 1e-3 ? 1 : 0;
        if (n.kind === 'lift') { const k = n.d.k, caps = k === 'pipe' ? PIPES : BELTS, find = k === 'pipe' ? Solver.pipeFor : Solver.beltFor, cap = liftCap(n); r.mark = e.mk || find(r.rate) || 1; r.cap = caps[r.mark]; const w = n.ins.reduce((s, g) => s + [...g.items].reduce((q, i) => q + (g.raw.get(i) || 0), 0), 0), down = n.outs.reduce((s, g) => s + [...g.items].reduce((q, i) => q + (g.want.get(i) || 0), 0), 0), v = Math.max(Math.min(w, down), n.ins.reduce((s, g) => s + g.full, 0)); if (v > cap * (1 + TOL)) { r.state = 'slow'; r.need = find(v); prob('bad', e.f, { ids: [e.id], liftUp: r.need, text: `This ${k === 'pipe' ? 'riser' : 'lift'} is too slow. ${r.need ? `Upgrade to Mk.${r.need}.` : 'Add a second one.'}` }); } }
        if ((n.kind === 'entry' || n.kind === 'station') && !e.item && n.kind === 'entry') { r.state = 'idle'; r.text = 'Choose what comes in here.'; prob('warn', e.f, { ids: [e.id], text: `${e.t}: choose what comes in here.` }); }
      }
      if (n.kind === 'machine' && n.job) { const pw = Solver.machinePower(DATA.recipe(e.rec), e.clock || 100, e.sl); out.power += pw.avg; out.maxPower += pw.max; r.power = pw; }
      else if (n.d.mw) { const v = n.d.mw * ((e.clock || 100) / 100) ** POWER_EXP; out.power += v; out.maxPower += v; r.power = { avg: v, max: v }; }
      if (n.kind === 'generator') { r.gen = n.d.gen * (e.clock || 100) / 100 * r.u; out.gen += r.gen; }
      if (n.d.genRange) out.gen += (n.d.genRange[0] + n.d.genRange[1]) / 2;
      if (n.kind === 'exit' || n.kind === 'sink' || (n.kind === 'station' && n.ins.length)) for (const [i, v] of r.items || []) add(out.made, i, v);
      out.ents.set(e.id, r);
    }
    const boosts = P.ents.filter(e => e.t === 'Alien Power Augmenter'); if (boosts.length) out.gen = (out.gen + 500 * boosts.length) * (1 + boosts.reduce((s, e) => s + (e.boost ? .3 : .1), 0));
    // Causes first, consequences after
    const rank = q => q.level === 'bad' ? (/too slow/.test(q.text) ? 0 : /is backed up/.test(q.text) ? 4 : 1) : / arrives/.test(q.text) ? 2 : 3; out.problems.sort((a, b) => rank(a) - rank(b));
    memo = out; return out;
  }
  // What enters and leaves one floor, by markers, stations, extractors and lifts
  function floorInOut(fid) {
    const F = compute(), inn = new Map(), out = new Map();
    for (const e of State.plan.ents) { const d = Layout.def(e), r = F.ents.get(e.id); if (d.kind === 'lift') { for (const [i, v] of r.items || []) { if (e.f === fid) add(out, i, v); if (e.f2 === fid) add(inn, i, v); } continue; } if (e.f !== fid) continue; if (d.kind === 'extractor') for (const [i, v] of r.makes) add(inn, i, v); else if (d.kind === 'entry' || ((d.kind === 'station' || d.kind === 'store') && e.item)) for (const [i, v] of r.items || []) add(inn, i, v); else if (['exit', 'sink', 'station'].includes(d.kind)) for (const [i, v] of r.items || []) add(out, i, v); }
    return { in: [...inn].filter(x => x[1] > .001), out: [...out].filter(x => x[1] > .001) };
  }
  return { compute, floorInOut, minable, extractItem, extractRate, job };
})();
