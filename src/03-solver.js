// Works out the whole plan as a linear program: one balance equation for every item.
const POWER_EXP = 1.321928;
const Solver = (() => {
  const EPS = 1e-9;

  // Minimise cost·x with A x = b, x >= 0, b >= 0. Two-phase simplex on a dense table.
  // Returns { x, short } where short[i] > 0 means equation i cannot be met.
  function simplex(A, b, cost, banned) {
    const m = A.length, n = cost.length, W = n + m + 1, T = [], basis = [];
    for (let i = 0; i < m; i++) { const r = new Float64Array(W); for (let j = 0; j < n; j++) r[j] = A[i][j]; r[n + i] = 1; r[W - 1] = b[i]; T.push(r); basis.push(n + i); }
    const run = (c, limit) => {
      const z = new Float64Array(W);
      for (let j = 0; j < W; j++) { let s = j < W - 1 ? c[j] : 0; for (let i = 0; i < m; i++) s -= c[basis[i]] * T[i][j]; z[j] = s; }
      for (let it = 0; it < 5000; it++) {
        let e = -1, best = -1e-9;                       // Bland's rule after a while, so it can never cycle
        for (let j = 0; j < limit; j++) if (!banned[j] && z[j] < best) { e = j; if (it > 400) break; best = z[j]; }
        if (e < 0) return;
        let l = -1, q = Infinity;
        for (let i = 0; i < m; i++) if (T[i][e] > 1e-9) { const v = T[i][W - 1] / T[i][e]; if (v < q - 1e-12 || (v < q + 1e-12 && l >= 0 && basis[i] < basis[l])) { q = v; l = i; } }
        if (l < 0) return;
        const p = T[l], d = p[e]; for (let j = 0; j < W; j++) p[j] /= d;
        for (let i = 0; i < m; i++) if (i !== l) { const f = T[i][e]; if (Math.abs(f) > 1e-13) { const r = T[i]; for (let j = 0; j < W; j++) r[j] -= f * p[j]; if (r[W - 1] < 0 && r[W - 1] > -1e-9) r[W - 1] = 0; } }
        const f = z[e]; for (let j = 0; j < W; j++) z[j] -= f * p[j];
        basis[l] = e;
      }
    };
    const c1 = new Float64Array(W); for (let j = n; j < n + m; j++) c1[j] = 1;
    run(c1, n);
    const short = new Float64Array(m);
    let total = 0; for (let i = 0; i < m; i++) if (basis[i] >= n) { short[basis[i] - n] = T[i][W - 1]; total += T[i][W - 1]; }
    const x = new Float64Array(n);
    if (total <= 1e-6 * (1 + b.reduce((s, v) => s + v, 0))) {
      const c2 = new Float64Array(W); for (let j = 0; j < n; j++) c2[j] = cost[j]; for (let j = n; j < n + m; j++) c2[j] = 1e7;
      run(c2, n); short.fill(0);
    }
    for (let i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = Math.max(0, T[i][W - 1]);
    return { x, short, ok: !short.some(v => v > 0) };
  }

  const sloopMult = (recipe, filled) => { const s = DATA.machines[recipe.machine].sloops; return s ? 1 + Math.min(filled || 0, s) / s : 1; };
  const choiceOf = (plan, item) => {
    const it = DATA.items[item], c = plan.choices[item];
    if (c === '@outside') return { outside: true };
    if (c && DATA.recipe(c) && it.recipes.includes(c)) return { recipe: DATA.recipe(c), alt: c !== it.def };
    if (it.def) return { recipe: DATA.recipe(it.def), alt: false };
    return { raw: true };
  };

  // Every recipe the targets lead to
  function gather(plan, targets) {
    const items = new Map(), recipes = new Map(), todo = [...targets.keys()];
    while (todo.length) {
      const n = todo.pop(); if (items.has(n)) continue;
      const c = choiceOf(plan, n); items.set(n, c);
      if (c.recipe) { if (!recipes.has(c.recipe.name)) recipes.set(c.recipe.name, { r: c.recipe, makes: [] }); recipes.get(c.recipe.name).makes.push(n); c.recipe.in.forEach(([i]) => todo.push(i)); }
    }
    return { items, recipes: [...recipes.values()] };
  }

  function solve(plan) {
    const targets = new Map();
    for (const t of plan.targets) if (t.item && t.rate > 0 && DATA.items[t.item]) targets.set(t.item, (targets.get(t.item) || 0) + t.rate);
    const out = { ok: true, steps: [], supply: [], surplus: [], covered: [], targets, items: new Map(), problem: null };
    if (!targets.size) return out;
    const g = gather(plan, targets), R = g.recipes, all = new Set(g.items.keys());
    R.forEach(({ r }) => r.out.forEach(([n]) => all.add(n)));
    const names = [...all], row = new Map(names.map((n, i) => [n, i])), m = names.length, nR = R.length;
    const supplied = names.filter(n => g.items.has(n) && !g.items.get(n).recipe), nS = supplied.length;
    // Columns: recipe runs, supplied items, leftovers
    const N = nR + nS + m, A = names.map(() => new Float64Array(N)), cost = new Float64Array(N);
    R.forEach((s, j) => {
      s.mult = sloopMult(s.r, (plan.steps[s.r.name] || {}).sloops); s.k = 60 / s.r.time;
      s.r.in.forEach(([n, a]) => { A[row.get(n)][j] -= a * s.k; }); s.r.out.forEach(([n, a]) => { A[row.get(n)][j] += a * s.k * s.mult; });
      cost[j] = 0.01;
    });
    supplied.forEach((n, i) => { A[row.get(n)][nR + i] = 1; cost[nR + i] = n === 'Water' ? 0.001 : 1; });
    names.forEach((n, i) => { A[i][nR + nS + i] = -1; });
    const b = names.map(n => targets.get(n) || 0);

    // A recipe may only run for an item that needs it. If the cheapest answer makes extra of an item
    // just to get at a byproduct, rule that out and solve again.
    let tries = 0;
    const search = ban => {
      const s = simplex(A, b, cost, ban); if (!s.ok || ++tries > 150) return s;
      const j = R.findIndex((q, i) => s.x[i] > 1e-7 && q.makes.every(n => s.x[nR + nS + row.get(n)] > 1e-6));
      if (j < 0) return s;
      for (const c of [...R[j].makes.map(n => nR + nS + row.get(n)), j]) { const b2 = ban.slice(); b2[c] = 1; const t = search(b2); if (t.ok) return t; }
      return Object.assign(s, { ok: false, loose: true });
    };
    let sol = search(new Uint8Array(N));
    if (!sol.ok && sol.loose) sol = simplex(A, b, cost, new Uint8Array(N));
    if (!sol.ok) { out.ok = false; out.problem = explain(g, names.filter((n, i) => sol.short[i] > 1e-7)); return out; }

    // Check the answer before showing it
    for (let i = 0; i < m; i++) { let s = -b[i], mag = b[i] + 1; for (let j = 0; j < N; j++) { s += A[i][j] * sol.x[j]; mag += Math.abs(A[i][j] * sol.x[j]); } if (Math.abs(s) > 1e-6 * mag) { out.ok = false; out.problem = { items: [names[i]], text: `The numbers for ${names[i]} did not balance, so nothing is shown. Try another recipe for it.` }; return out; } }

    R.forEach((s, j) => {
      const runs = sol.x[j];
      if (runs < 1e-7) { s.makes.forEach(n => out.covered.push(n)); return; }
      out.steps.push(stepInfo(s.r, runs, plan.steps[s.r.name] || {}, s.makes));
    });
    supplied.forEach((n, i) => { const v = sol.x[nR + i]; if (v > 1e-6) out.supply.push({ item: n, rate: v, outside: !!g.items.get(n).outside }); else out.covered.push(n); });
    names.forEach((n, i) => { const v = sol.x[nR + nS + i]; if (v > 1e-5) out.surplus.push({ item: n, rate: v }); });
    // Totals and order: raw materials first, targets last
    names.forEach(n => out.items.set(n, { made: 0, used: 0, by: [], to: [] }));
    out.steps.forEach(s => { s.in.forEach(p => { const t = out.items.get(p.item); t.used += p.rate; t.to.push([s, p.rate]); }); s.out.forEach(p => { const t = out.items.get(p.item); t.made += p.rate; t.by.push([s, p.rate]); }); });
    rank(out);
    return out;
  }

  // Depth of each step from the raw materials. Loops are cut where they close.
  function rank(out) {
    const D = new Map(), busy = new Set();
    const depth = s => {
      if (D.has(s)) return D.get(s); if (busy.has(s)) return -1; busy.add(s);
      let d = 0; for (const p of s.in) for (const [q] of out.items.get(p.item).by) if (q !== s && q.out[0].item === p.item || (q !== s && s.in.length === 1)) d = Math.max(d, depth(q) + 1);
      busy.delete(s); D.set(s, d); return d;
    };
    out.steps.forEach(s => { s.depth = depth(s); });
    out.steps.sort((a, b) => a.depth - b.depth || a.recipe.idx - b.recipe.idx);
  }

  function explain(g, bad) {
    // Follow each short item round to itself to find the loop that is stuck
    const next = n => { const c = g.items.get(n); return c && c.recipe ? c.recipe.in.map(p => p[0]) : []; };
    const reach = n => { const seen = new Set(), q = [...next(n)]; while (q.length) { const x = q.pop(); if (!seen.has(x)) { seen.add(x); q.push(...next(x)); } } return seen; };
    const loop = new Set();
    for (const b of bad) { const from = [b, ...reach(b)]; for (const n of from) { const r = reach(n); if (r.has(n)) loop.add(n); } }
    let items = [...loop].filter(n => g.items.get(n).recipe);
    const swapped = items.filter(n => g.items.get(n).recipe.name !== DATA.items[n].def); if (!items.length) items = bad;
    const names = items.map(n => `${n} (made with ${g.items.get(n)?.recipe?.name || 'nothing'})`);
    return { items, fix: swapped.length ? swapped : items, text: loop.size ? `These recipes only feed each other, so they never produce anything extra: ${listText(names)}. Change the recipe of one of them, or supply one from outside.` : `The chosen recipes cannot make enough ${listText(bad)}.` };
  }
  const listText = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  // ---- One step: machine count, clocks, power, shards ----
  const shardsFor = clock => clock > 100 + 1e-6 ? Math.min(3, Math.ceil((clock - 100) / 50 - 1e-6)) : 0;
  const basePower = r => { const m = DATA.machines[r.machine]; return r.mw ? { avg: (r.mw[0] + r.mw[1]) / 2, max: r.mw[1] } : { avg: m.mw, max: m.mw }; };
  const machinePower = (r, clock, sloops) => { const p = basePower(r), f = sloopMult(r, sloops) ** 2 * (clock / 100) ** POWER_EXP; return { avg: p.avg * f, max: p.max * f }; };
  const ceilN = x => Math.max(1, Math.ceil(x - 1e-6));
  const roundClock = c => Math.min(250, Math.max(1, Math.ceil(c * 1e4 - 1e-3) / 1e4));    // the game keeps 4 decimals
  // match: 'last' underclocks the last machine, 'even' spreads the work, 'none' leaves all at the set clock
  function clocks(runs, clock, match) {
    const n = ceilN(runs * 100 / clock);
    if (match === 'even') return Array(n).fill(roundClock(runs * 100 / n));
    const a = Array(n).fill(clock); if (match !== 'none') a[n - 1] = roundClock(runs * 100 - clock * (n - 1)); return a;
  }
  function stepInfo(r, runs, set, makes) {
    const clock = set.clock || 100, match = set.match || 'last', sloops = Math.min(set.sloops || 0, DATA.machines[r.machine].sloops), mult = sloopMult(r, sloops), k = 60 / r.time;
    const cl = clocks(runs, clock, match), s = { recipe: r, runs, clock, match, sloops, mult, makes: makes || [], exact: runs * 100 / clock, n: cl.length, clocks: cl };
    s.in = r.in.map(([item, a]) => ({ item, rate: a * k * runs, each: a * k * clock / 100 }));
    s.out = r.out.map(([item, a]) => ({ item, rate: a * k * mult * runs, each: a * k * mult * clock / 100 }));
    s.power = 0; s.maxPower = 0; s.shards = 0;
    for (const c of cl) { const p = machinePower(r, c, sloops); s.power += p.avg; s.maxPower += p.max; s.shards += shardsFor(c); }
    s.sloopsUsed = s.n * sloops;
    return s;
  }
  const beltFor = rate => { for (let i = 1; i < BELTS.length; i++) if (rate <= BELTS[i] + 1e-3) return i; return 0; };
  const pipeFor = rate => { for (let i = 1; i < PIPES.length; i++) if (rate <= PIPES[i] + 1e-3) return i; return 0; };

  // Where do a limited number of Power Shards remove the most machines? A knapsack over the steps.
  function suggestShards(steps, budget) {
    budget = Math.min(600, Math.floor(budget)); if (budget < 1) return [];
    const opts = steps.map(s => {
      const now = ceilN(s.runs), list = [];
      for (let n = now - 1; n >= ceilN(s.runs / 2.5); n--) {
        const clock = roundClock(s.runs * 100 / n), shards = n * shardsFor(clock); if (shards > budget) continue;
        while (list.length && list[list.length - 1].shards >= shards) list.pop();
        list.push({ s, n, clock, shards, saves: now - n });
      }
      return list;
    });
    let best = Array.from({ length: budget + 1 }, () => ({ v: 0, used: 0, pick: null }));
    for (const list of opts) { if (!list.length) continue; const nx = best.slice(); for (let b = 0; b <= budget; b++) for (const o of list) if (o.shards <= b) { const p = best[b - o.shards], v = p.v + o.saves, used = p.used + o.shards; if (v > nx[b].v || (v === nx[b].v && used < nx[b].used)) nx[b] = { v, used, pick: { o, prev: p } }; } best = nx; }
    const res = []; for (let c = best[budget]; c && c.pick; c = c.pick.prev) res.push(c.pick.o);
    return res.sort((a, b) => b.saves - a.saves);
  }
  return { solve, simplex, stepInfo, clocks, shardsFor, machinePower, basePower, sloopMult, choiceOf, beltFor, pipeFor, suggestShards, ceilN, listText };
})();
