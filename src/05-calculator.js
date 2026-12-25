const Calc = (() => {
  const { esc, fmt, unit, act } = { esc: s => UI.esc(s), fmt: (n, d) => UI.fmt(n, d), unit: i => DATA.isFluid(i) ? ' m³' : '', act: (n, f) => { UI.actions[n] = f; } };
  const open = new Set();                 // steps whose advanced options are showing
  let result = null;
  const solve = () => (result = Solver.solve(State.plan));
  const rate = (item, r) => `${fmt(r)}${unit(item)}/min`;
  const io = (list, k = 1) => list.length ? list.map(([n, a]) => `${fmt(a * k)}${unit(n)} ${esc(n)}`).join(' + ') : 'nothing';
  const setStep = (p, name, ch) => { const s = Object.assign(p.steps[name] || {}, ch); for (const [k, d] of [['clock', 100], ['sloops', 0], ['match', 'last'], ['floor', undefined]]) if (s[k] === d) delete s[k]; if (Object.keys(s).length) p.steps[name] = s; else delete p.steps[name]; };

  // ---- Recipe dropdown ----
  function dropdown(item) {
    const it = DATA.items[item], c = Solver.choiceOf(State.plan, item);
    if (!it.recipes.length) return '';
    const label = c.outside ? 'Supplied from outside' : c.recipe ? c.recipe.name : it.kind === 'waste' ? 'From a power plant' : it.kind === 'collected' ? 'Collected' : 'Mined or pumped';
    return `<button class="btn dd" data-a="recipes" data-item="${esc(item)}" data-fk="dd:${esc(item)}" aria-haspopup="dialog" aria-label="Recipe for ${esc(item)}: ${esc(label)}"><span>${esc(label)}</span></button>${c.alt ? `<span class="row"><span class="chip alt">${c.recipe.alt ? 'Alternate' : 'Not the usual recipe'}</span></span>` : ''}`;
  }
  function recipeMenu(btn, item) {
    const it = DATA.items[item], c = Solver.choiceOf(State.plan, item), cur = c.outside ? '@outside' : c.recipe ? c.recipe.name : '@raw';
    const row = (key, name, chips, sub) => `<button class="opt" role="radio" aria-checked="${key === cur}" data-a="choose" data-item="${esc(item)}" data-key="${esc(key)}">${Icon.img(item, 20)}<span><b>${esc(name)}</b> ${chips}</span><span class="io">${sub}</span></button>`;
    let h = `<div class="pop-h"><b>How to make ${esc(item)}</b><br><small>Rates are for one machine at 100%.</small></div><div role="radiogroup" aria-label="Recipes for ${esc(item)}">`;
    if (!it.def) h += row('@raw', it.kind === 'waste' ? 'From a power plant' : it.kind === 'collected' ? 'Collected' : 'Mined or pumped', '<span class="chip">Raw</span>', 'The breakdown stops here.');
    for (const n of it.recipes) { const r = DATA.recipe(n), k = 60 / r.time; h += row(n, n, (r.alt ? '<span class="chip alt">Alternate</span> ' : '') + (r.out[0][0] !== item ? '<span class="chip">Byproduct</span> ' : '') + (n === it.def ? '<span class="chip">Starting recipe</span>' : ''), `${esc(r.machine)}<br>In: ${io(r.in, k)}<br>Out: ${io(r.out, k)}`); }
    h += row('@outside', 'Supplied from outside', '', 'You bring it in yourself. The breakdown stops here.') + '</div>';
    UI.popover(btn, h);
  }

  // ---- Page ----
  const num = (v, a, x, label, o = {}) => `<input class="in num" inputmode="decimal" autocomplete="off" value="${esc(fmt(v, o.d ?? 4).replace(/,/g, ''))}" data-i="${a}" data-x="${esc(x)}" data-fk="${a}:${esc(x)}" aria-label="${esc(label)}" ${o.style ? `style="${o.style}"` : ''}>`;
  function tools() {
    const p = State.plan, alts = Object.keys(p.choices).length;
    return `<div class="panel stack"><h2>What do you want to make?</h2>
      ${p.targets.map((t, i) => `<div class="target" data-k="t${i}"><button class="btn pick" data-a="target-item" data-x="${i}" title="Change item">${Icon.img(t.item)}<span>${esc(t.item)}</span></button><span class="row" style="gap:4px">${num(t.rate, 'target-rate', i, `${t.item} per minute`, { style: 'width:76px' })}<small>/min</small></span><button class="btn sq bare" data-a="target-del" data-x="${i}" aria-label="Remove ${esc(t.item)}">${UI.icon('x')}</button></div>`).join('')}
      <button class="btn ${p.targets.length ? '' : 'pri'}" data-a="target-add" data-fk="add">${UI.icon('plus')} Add an item</button>
      <button class="btn bare sm" data-a="browse">Browse every item and recipe</button></div>
    <div class="panel stack"><h3>Your limits</h3>
      <label class="row"><span class="grow">Best conveyor belt</span>${UI.select('limit', 'bestBelt', BELTS.slice(1).map((b, i) => [i + 1, `Mk.${i + 1} (${b}/min)`]), p.settings.bestBelt)}</label>
      <label class="row"><span class="grow">Best pipe</span>${UI.select('limit', 'bestPipe', PIPES.slice(1).map((b, i) => [i + 1, `Mk.${i + 1} (${b} m³)`]), p.settings.bestPipe)}</label>
      <button class="btn" data-a="reset-recipes" ${alts ? '' : 'disabled'}>Reset recipes to standard${alts ? ` (${alts})` : ''}</button></div>
    <div class="panel stack"><h3>Power Shards</h3><label class="row"><span class="grow">How many do you have?</span>${num(p.settings.shards, 'shards', '', 'Power Shards you have', { style: 'width:76px' })}</label>${suggestions()}</div>`;
  }
  function suggestions() {
    const p = State.plan; if (!p.settings.shards) return '<small>Enter a number to see where shards remove the most machines.</small>';
    if (!result.ok || !result.steps.length) return '<small>Add an item first.</small>';
    const s = Solver.suggestShards(result.steps, p.settings.shards), used = result.steps.reduce((a, b) => a + b.shards, 0);
    if (!s.length) return '<small>That is not enough shards to remove a machine from this plan.</small>';
    return `<small>Best use of up to ${p.settings.shards} shards. The plan uses ${used} now.</small><div class="stack" style="gap:5px">${s.map(o => `<div><b>${esc(o.s.recipe.name)}</b><br><small>${o.n} ${plural(o.s.recipe.machine, o.n)} at ${fmt(o.clock)}%, ${o.shards} shard${o.shards > 1 ? 's' : ''}: ${o.saves} fewer</small></div>`).join('')}</div><button class="btn pri" data-a="use-shards">Use these clock speeds</button>`;
  }
  const plural = (m, n) => n === 1 ? m : /y$/.test(m) ? m.slice(0, -1) + 'ies' : m + 's';

  // Belts one machine needs: warn when overclocking pushes a port past the belt it needed at 100%
  function beltNotes(s) {
    const out = [], p = State.plan.settings;
    for (const [list, word] of [[s.in, 'needs'], [s.out, 'makes']]) for (const x of list) {
      const fluid = DATA.isFluid(x.item), f = fluid ? Solver.pipeFor : Solver.beltFor, kind = fluid ? 'pipe' : 'belt', cap = fluid ? PIPES : BELTS, each = x.each * Math.min(1, s.exact), mk = f(each), base = f(x.each / Math.max(1, s.clock / 100) / (word === 'makes' ? s.mult : 1)), best = fluid ? p.bestPipe : p.bestBelt;
      if (!mk || mk > best) out.push({ bad: true, item: x.item, text: `Each ${s.recipe.machine} ${word} ${rate(x.item, each)} of ${x.item}. ${mk ? `Your best ${kind} is Mk.${best} (${cap[best]}/min). Use Mk.${mk} or lower the clock speed.` : `No ${kind} can carry that. Lower the clock speed.`}` });
      else if (mk > base) out.push({ item: x.item, text: `Each ${s.recipe.machine} ${word} ${rate(x.item, each)} of ${x.item}, so a Mk.${base} ${kind} is too slow. Use Mk.${mk}.` });
    }
    return out;
  }

  function advanced(s) {
    const r = s.recipe, slots = DATA.machines[r.machine].sloops, set = State.plan.steps[r.name] || {}, x = esc(r.name), fl = State.plan.floors;
    const opts = [100, 150, 200, 250].map(c => [c, Solver.stepInfo(r, s.runs, { clock: c, sloops: s.sloops, match: s.match })]);
    return `<div class="adv"><div><h4>Clock speed</h4><div class="row"><input type="range" min="1" max="250" step="1" value="${Math.round(s.clock)}" data-i="clock" data-x="${x}" data-fk="cr:${x}" aria-label="Clock speed for ${x}">${num(s.clock, 'clock', r.name, `Clock speed for ${r.name}, percent`, { style: 'width:74px' })}<span>%</span></div>
      <table class="opt-clock"><tr><th>Clock</th><th class="n">Machines</th><th class="n">Shards</th><th class="n">Power</th></tr>${opts.map(([c, o]) => `<tr class="${c === s.clock ? 'sel' : ''}" data-a="clock-set" data-x="${x}" data-c="${c}"><td><button class="btn sm" data-a="clock-set" data-x="${x}" data-c="${c}" aria-label="Use ${c}%">${c}%</button></td><td class="n">${o.n}</td><td class="n">${o.shards}</td><td class="n">${UI.mw(o.power)}</td></tr>`).join('')}</table></div>
      <div><h4>Matching the target</h4><div class="stack" style="gap:6px">${[['last', 'Underclock the last machine'], ['even', 'Underclock all of them evenly'], ['none', 'Leave every machine at the set speed']].map(([k, t]) => `<label class="row"><input type="radio" name="m:${x}" data-i="match" data-x="${x}" value="${k}" ${s.match === k ? 'checked' : ''}> ${t}</label>`).join('')}</div><p style="margin-top:8px"><small>Clock speeds: ${clockText(s.clocks)}</small></p></div>
      ${slots ? `<div><h4>Somersloops in each machine</h4><div class="row wrap">${Array.from({ length: slots + 1 }, (_, i) => `<button class="btn sm" aria-pressed="${i === s.sloops}" data-a="sloops" data-x="${x}" data-c="${i}">${i}</button>`).join('')}</div><p style="margin-top:8px"><small>${s.sloops ? `Output x ${fmt(s.mult)}, power x ${fmt(s.mult ** 2)}. ${s.sloopsUsed} Somersloops in total. Inputs stay the same.` : `${slots} slot${slots > 1 ? 's' : ''}. Filling all of them doubles the output for four times the power.`}</small></p></div>` : ''}
      <div><h4>Factory floor</h4><select data-i="floor" data-x="${x}" aria-label="Floor for ${x}">${fl.map((f, i) => `<option value="${f.id}" ${f.id === floorOf(r.name) ? 'selected' : ''}>${i + 1}. ${esc(f.name)}</option>`).join('')}<option value="new">Add a floor</option></select><p style="margin-top:8px"><small>"Send to layout" puts this step there.</small></p></div></div>`;
  }
  const floorOf = name => { const f = (State.plan.steps[name] || {}).floor; return State.plan.floors.some(x => x.id === f) ? f : State.plan.floors[0].id; };
  const clockText = cl => { const g = []; for (const c of cl) { const l = g[g.length - 1]; if (l && l[0] === c) l[1]++; else g.push([c, 1]); } return g.map(([c, n]) => `${n} at ${fmt(c, 4)}%`).join(', '); };

  function stepRow(s) {
    const r = s.recipe, notes = beltNotes(s), on = open.has(r.name), x = esc(r.name), items = s.makes.length ? s.makes : [r.out[0][0]];
    return `<tr data-k="s:${x}" id="step-${r.idx}"><td class="wide"><div class="recipe">${items.map(i => `<div class="row">${Icon.img(i, 26)}<b>${esc(i)}</b></div>${dropdown(i)}`).join('')}</div></td>
      <td class="half" data-l="Machine">${esc(r.machine)}${notes.map(n => `<br><small class="${n.bad ? 't-bad' : 't-warn'}">${n.bad ? 'Problem' : 'Faster belt'}: ${esc(n.text)}</small>`).join('')}</td>
      <td class="n" data-l="Exact">${fmt(s.exact)}</td><td class="n" data-l="Build"><b>${s.n}</b></td>
      <td class="n" data-l="Clock">${fmt(s.clock)}%${s.shards ? `<br><small>${s.shards} shard${s.shards > 1 ? 's' : ''}</small>` : ''}${s.sloops ? `<br><small>${s.sloopsUsed} sloops</small>` : ''}</td>
      <td class="half" data-l="In"><div class="rates">${s.in.map(p => `<span>${Icon.img(p.item, 18)} ${rate(p.item, p.rate)} ${esc(p.item)}</span>`).join('') || 'Nothing'}</div></td>
      <td class="half" data-l="Out"><div class="rates">${s.out.map(p => `<span>${Icon.img(p.item, 18)} ${rate(p.item, p.rate)} ${esc(p.item)}</span>`).join('')}</div></td>
      <td class="n" data-l="Power">${UI.mw(s.power)}${s.recipe.mw ? `<br><small>max ${UI.mw(s.maxPower)}</small>` : ''}</td>
      <td class="n wide"><button class="btn sm" data-a="adv" data-x="${x}" data-fk="adv:${x}" aria-expanded="${on}">${on ? 'Close' : 'Clock and more'}</button></td></tr>
      ${on ? `<tr data-k="a:${x}" class="advrow"><td colspan="9" class="wide">${advanced(s)}</td></tr>` : ''}`;
  }

  // ---- Totals ----
  function totals() {
    const t = { power: 0, max: 0, shards: 0, sloops: 0, machines: 0, by: {} };
    for (const s of result.steps) { t.power += s.power; t.max += s.maxPower; t.shards += s.shards; t.sloops += s.sloopsUsed; t.machines += s.n; t.by[s.recipe.machine] = (t.by[s.recipe.machine] || 0) + s.n; }
    return t;
  }
  function extraction(item, r) {
    const p = State.plan.settings, fluid = DATA.isFluid(item), one = n => GAME.extractors.find(e => e.name === n);
    if (item === 'Water') { const n = Math.ceil(r / 120 - 1e-6); return `${n} ${plural('Water Extractor', n)}`; }
    const q = ['impure', 'normal', 'pure'][p.purity], e = item === 'Crude Oil' ? one('Oil Extractor') : item === 'Nitrogen Gas' ? one('Resource Well Extractor') : fluid ? null : one(p.miner);
    if (!e || !GAME.mined.includes(item)) return ''; const n = Math.ceil(r / e.rates[p.purity] - 1e-6);
    return `${n} ${plural(e.name.replace(/ Mk.*/, ''), n)}${(e.name.match(/ Mk.*/) || [''])[0]} on ${q} nodes`;
  }
  function powerHelp(t) {
    return GAME.generators.map(g => { const n = Math.ceil(t.power / g.mw - 1e-6), k = t.power / g.mw, [f, r] = g.fuels[0]; return `<tr><td>${esc(g.name)}</td><td class="n">${n}</td><td>${fmt(k * r)}${unit(f)}/min ${esc(f)}${g.water ? `<br>${fmt(k * g.water)} m³/min Water` : ''}</td></tr>`; }).join('');
  }
  function totalsHtml(t) {
    const raw = result.supply;
    return `<div class="cols"><div class="panel"><div class="sec-h"><h2>Raw materials</h2></div>
      <table>${raw.map(s => `<tr data-k="${esc(s.item)}"><td><div class="stack" style="gap:4px"><span>${Icon.img(s.item)} ${esc(s.item)}</span>${dropdown(s.item)}</div></td><td class="n"><b>${rate(s.item, s.rate)}</b><br><small>${s.outside ? 'From outside' : extraction(s.item, s.rate)}</small></td></tr>`).join('') || '<tr><td>None needed.</td></tr>'}</table>
      ${raw.length ? `<div class="row wrap" style="margin-top:10px"><small>Mining with</small>${UI.select('limit', 'miner', ['Miner Mk.1', 'Miner Mk.2', 'Miner Mk.3'].map(m => [m, m]), State.plan.settings.miner)}${UI.select('limit', 'purity', [[0, 'Impure nodes'], [1, 'Normal nodes'], [2, 'Pure nodes']], State.plan.settings.purity)}</div>` : ''}</div>
    <div class="panel"><div class="sec-h"><h2>Machines</h2></div><table>${Object.entries(t.by).map(([m, n]) => `<tr><td>${esc(m)}</td><td class="n"><b>${n}</b></td></tr>`).join('')}<tr><td>Power Shards</td><td class="n"><b>${t.shards}</b></td></tr>${t.sloops ? `<tr><td>Somersloops</td><td class="n"><b>${t.sloops}</b></td></tr>` : ''}</table></div>
    <div class="panel"><div class="sec-h"><h2>Left over</h2></div>${result.surplus.length ? `<table>${result.surplus.map(s => `<tr><td>${Icon.img(s.item)} ${esc(s.item)}</td><td class="n"><b>${rate(s.item, s.rate)}</b></td></tr>`).join('')}</table>` : '<p class="muted">Nothing. Every byproduct is used.</p>'}
      ${result.covered.length ? `<h3 style="margin:12px 0 4px">Covered by byproducts</h3>${result.covered.map(i => `<div class="stack" style="gap:4px;margin-bottom:6px"><span>${Icon.img(i)} ${esc(i)}</span>${dropdown(i)}</div>`).join('')}` : ''}</div>
    <div class="panel"><div class="sec-h"><h2>Ways to power it</h2></div><table><tr><th>Generator</th><th class="n">Build</th><th>Burns</th></tr>${powerHelp(t)}</table></div></div>`;
  }

  // ---- Flow diagram ----
  function diagram() {
    const W = 178, H = 48, GX = 74, GY = 14, nodes = new Map(), edges = [], cols = [];
    const node = (id, col, o) => { const n = Object.assign({ id, col, y: 0 }, o); nodes.set(id, n); (cols[col] = cols[col] || []).push(n); return n; };
    const last = Math.max(0, ...result.steps.map(s => s.depth)) + 2;
    result.supply.forEach(s => node('r:' + s.item, 0, { item: s.item, a: s.item, b: rate(s.item, s.rate) }));
    result.steps.forEach(s => node('s:' + s.recipe.name, s.depth + 1, { step: s, item: s.makes[0] || s.recipe.out[0][0], a: s.recipe.name, b: `${s.n} ${plural(s.recipe.machine, s.n)}` }));
    result.targets.forEach((r, i) => node('t:' + i, last, { goal: true, item: i, a: i, b: rate(i, r) }));
    result.surplus.forEach(s => node('x:' + s.item, last, { item: s.item, a: s.item, b: `${rate(s.item, s.rate)} left over` }));
    const sup = Object.fromEntries(result.supply.map(s => [s.item, s.rate])), sur = Object.fromEntries(result.surplus.map(s => [s.item, s.rate]));
    result.items.forEach((t, i) => {
      const from = [...t.by.map(([s, r]) => ['s:' + s.recipe.name, r]), ...(sup[i] ? [['r:' + i, sup[i]]] : [])], to = [...t.to.map(([s, r]) => ['s:' + s.recipe.name, r]), ...(result.targets.has(i) ? [['t:' + i, result.targets.get(i)]] : []), ...(sur[i] ? [['x:' + i, sur[i]]] : [])];
      const all = to.reduce((a, b) => a + b[1], 0); if (all) for (const [f, fr] of from) for (const [g, gr] of to) edges.push({ f: nodes.get(f), g: nodes.get(g), item: i, r: fr * gr / all });
    });
    const C = cols.filter(Boolean); C.forEach((c, i) => c.forEach((n, j) => { n.col = i; n.y = j; }));
    for (let k = 0; k < 8; k++) for (const c of k % 2 ? [...C].reverse() : C) { c.forEach(n => { const q = edges.filter(e => k % 2 ? e.f === n && e.g.col > n.col : e.g === n && e.f.col < n.col).map(e => (k % 2 ? e.g : e.f)).map(m => m.y - C[m.col].length / 2); n.w = q.length ? q.reduce((a, b) => a + b, 0) / q.length : n.y - c.length / 2; }); c.sort((a, b) => a.w - b.w); c.forEach((n, i) => { n.y = i; }); }
    const tall = Math.max(...C.map(c => c.length)), hh = tall * (H + GY) + 30, ww = C.length * (W + GX) - GX + 24;
    C.forEach(c => c.forEach((n, i) => { n.px = 12 + n.col * (W + GX); n.py = 15 + (hh - 30 - c.length * (H + GY)) / 2 + i * (H + GY); }));
    const big = Math.max(...edges.map(e => e.r), 1), path = e => {
      const w = 1.5 + 5.5 * Math.sqrt(e.r / big), x1 = e.f.px + W, y1 = e.f.py + H / 2, x2 = e.g.px, y2 = e.g.py + H / 2, back = x2 < x1, d = back ? `M${x1} ${y1}c40 0 40 ${H} 0 ${H}H${x2}c-40 0 -40 ${y2 - y1 - H} 0 ${y2 - y1 - H}` : `M${x1} ${y1}C${x1 + GX * .6} ${y1} ${x2 - GX * .6} ${y2} ${x2} ${y2}`;
      return `<path d="${d}" stroke="${Icon.light(e.item)}" stroke-width="${w.toFixed(1)}" ${back ? 'stroke-dasharray="6 4"' : ''}><title>${esc(e.item)}: ${rate(e.item, e.r)}</title></path>`;
    };
    const cut = s => s.length > 20 ? s.slice(0, 19) + '…' : s;
    return `<div class="diagram" tabindex="0" role="group" aria-label="Flow diagram, raw materials on the left"><svg style="min-width:${Math.round(ww * .72)}px;max-width:${ww}px" viewBox="0 0 ${ww} ${hh}">${edges.map(path).join('')}${[...nodes.values()].map(n => `<g class="node ${n.step ? 'step' : ''} ${n.goal ? 'goal' : ''} ${n.step && n.step.recipe.alt ? 'alt' : ''}" ${n.step ? `data-a="goto" data-x="${n.step.recipe.idx}" tabindex="0" role="button" aria-label="${esc(n.a)}, ${esc(n.b)}"` : ''} transform="translate(${n.px} ${n.py})"><title>${esc(n.a)}</title><rect width="${W}" height="${H}" rx="3"/><rect class="bar" width="4" height="${H}" style="stroke:none" ${n.step && n.step.recipe.alt ? '' : 'fill="none"'}/><image href="${Icon.url(n.item)}" x="11" y="10" width="28" height="28"/><text x="46" y="21">${esc(cut(n.a))}</text><text class="s" x="46" y="37">${esc(n.b)}</text></g>`).join('')}</svg></div>`;
  }

  function results() {
    const p = State.plan;
    if (!result.ok) return `<div class="note bad" role="alert"><span class="sym">Problem</span><div class="stack"><p>${esc(result.problem.text)}</p><div class="row wrap">${result.problem.fix ? result.problem.fix.filter(i => p.choices[i]).slice(0, 4).map(i => `<button class="btn sm" data-a="choose" data-item="${esc(i)}" data-key="">Standard recipe for ${esc(i)}</button>`).join('') : ''}<button class="btn sm" data-a="reset-recipes">Reset all recipes to standard</button></div>${(result.problem.items || []).map(i => `<div class="row wrap"><b>${esc(i)}</b><span style="min-width:220px">${dropdown(i)}</span></div>`).join('')}</div></div>`;
    if (!result.targets.size) return `<div class="panel empty"><h2>Add an item to start</h2><p class="muted" style="margin-top:6px">Choose what to make and how many per minute. The planner works out the rest.</p><div class="row"><button class="btn pri" data-a="target-add">Add an item</button><button class="btn" data-a="example">Open the example factory</button></div></div>`;
    const t = totals(), multi = result.steps.some(s => s.recipe.mw);
    return `<div class="panel stats"><div class="stat"><b>${t.machines}</b><small>machines</small></div><div class="stat"><b>${UI.mw(t.power)}</b><small>${multi ? `average, ${UI.mw(t.max)} at most` : 'power'}</small></div><div class="stat"><b>${t.shards}</b><small>Power Shards</small></div><div class="stat"><b>${result.supply.length}</b><small>raw materials</small></div><span class="right row wrap">${typeof Send !== 'undefined' ? `<label class="row"><input type="checkbox" data-i="auto-belts" data-x="" ${p.settings.autoBelts === false ? '' : 'checked'}> Connect belts too</label><button class="btn pri" data-a="send">Send to layout</button>` : ''}</span></div>
      <div class="panel"><div class="sec-h"><h2>How it fits together</h2><small>Click a step to jump to it.</small></div>${diagram()}</div>
      <div data-ad="calcMiddle"></div>
      <div class="panel"><div class="sec-h"><h2>Steps</h2></div>${result.steps.length ? `<div class="scroll"><table class="steps"><thead><tr><th>Item and recipe</th><th>Machine</th><th class="n">Exact</th><th class="n">Build</th><th class="n">Clock</th><th>In</th><th>Out</th><th class="n">Power</th><th></th></tr></thead><tbody>${result.steps.map(stepRow).join('')}</tbody></table></div>` : '<p class="muted">Nothing to build. Everything comes from outside.</p>'}</div>
      ${totalsHtml(t)}`;
  }
  function render() {
    const v = document.getElementById('view-calc');
    if (!v.firstChild) v.innerHTML = '<div class="calc"><aside class="tools" aria-label="Plan settings"></aside><div class="results" aria-live="off"></div><div data-ad="calcSide"></div></div><div data-ad="calcBelow"></div>';
    UI.morph(v.querySelector('.tools'), tools()); UI.morph(v.querySelector('.results'), results());
  }

  // ---- Item browser ----
  const kinds = { raw: 'Raw', collected: 'Collected', waste: 'From power plants', handmade: 'Hand-made only' };
  let brItem = null;
  function browse(sel) {
    if (sel) brItem = sel; if (!brItem) brItem = 'Reinforced Iron Plate';
    UI.dialog('Items and recipes', `<div class="browse"><div class="stack"><input class="in" type="search" placeholder="Search items" data-i="browse-q" data-x="" aria-label="Search items" value=""><div class="list" id="brlist">${browseList('')}</div></div><div id="britem">${browseItem()}</div></div>`);
  }
  const browseList = q => UI.search(q, true).map(i => `<button data-a="browse-item" data-x="${esc(i.name)}" class="${i.name === brItem ? 'on' : ''}">${Icon.img(i.name)}<span class="grow">${esc(i.name)}</span>${kinds[i.kind] ? `<small>${kinds[i.kind]}</small>` : ''}</button>`).join('') || '<p style="padding:10px">No item has that name.</p>';
  function browseItem() {
    const i = DATA.items[brItem], card = n => { const r = DATA.recipe(n), k = 60 / r.time; return `<div class="card"><b>${esc(n)}</b> ${r.alt ? '<span class="chip alt">Alternate</span>' : ''}<br><small>${esc(r.machine)}, ${fmt(r.time)} s${r.mw ? `, ${r.mw[0]} to ${r.mw[1]} MW` : ''}</small><br>In: ${io(r.in, k)}<br>Out: ${io(r.out, k)} <small>per minute</small></div>`; };
    return `<div class="stack"><div class="row">${Icon.img(i.name, 40)}<div><h3>${esc(i.name)}</h3><small>${[kinds[i.kind], i.alsoHand && 'Can also be made by hand', i.fluid ? 'Fluid, measured in m³' : i.stack ? `Stacks to ${i.stack}` : ''].filter(Boolean).join('. ')}</small></div></div>
      ${i.kind === 'handmade' ? '<p>Made only by hand at the Equipment Workshop, so it cannot be part of a factory plan.</p>' : i.buildOnly ? '<p>Found in the world. Used only to build things.</p>' : `<button class="btn pri" data-a="browse-add" data-x="${esc(i.name)}">Add to the plan</button>`}
      ${i.recipes.length ? `<h3>Made with</h3>${i.recipes.map(card).join('')}` : ''}${i.usedIn.length ? `<h3>Used in</h3><p>${[...new Set(i.usedIn)].map(n => esc(n)).join(', ')}</p>` : ''}</div>`;
  }

  // ---- Actions ----
  const S = () => State, input = {};
  const init = () => {
    const A = UI.actions, I = UI.inputs, flash = idx => { const e = document.getElementById('step-' + idx); if (e) { e.scrollIntoView({ block: 'center', behavior: UI.calm() ? 'auto' : 'smooth' }); e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 1400); } };
    const addTarget = item => State.edit('Add ' + item, p => { const t = p.targets.find(t => t.item === item); if (t) return false; const r = DATA.items[item].def && DATA.recipe(DATA.items[item].def), k = r ? r.out.find(o => o[0] === item)[1] * 60 / r.time : 60; p.targets.push({ item, rate: +fmt(k, 4).replace(/,/g, '') }); }) || UI.toast(`${item} is already in the plan.`);
    A['target-add'] = b => UI.pickItem(b, { onPick: i => { addTarget(i); setTimeout(() => { const e = document.querySelector(`[data-fk="target-rate:${State.plan.targets.length - 1}"]`); if (e) { e.focus(); e.select(); } }); } });
    A['target-item'] = b => UI.pickItem(b, { onPick: i => State.edit('Change item', p => { if (p.targets.some(t => t.item === i)) return UI.toast(`${i} is already in the plan.`), false; p.targets[+b.dataset.x].item = i; }) });
    A['target-del'] = b => State.edit('Remove item', p => { p.targets.splice(+b.dataset.x, 1); });
    I['target-rate'] = (e, v) => State.edit('Change rate', p => { p.targets[+e.dataset.x].rate = Math.min(1e6, v); }, { merge: 'rate' + e.dataset.x });
    I.shards = (e, v) => State.edit('Power Shards owned', p => { p.settings.shards = Math.min(9999, Math.floor(v)); }, { merge: 'shards' });
    I.limit = e => State.edit('Change limit', p => { p.settings[e.dataset.x] = e.dataset.x === 'miner' ? e.value : +e.value; });
    I['auto-belts'] = e => State.edit('Connect belts', p => { if (e.checked) delete p.settings.autoBelts; else p.settings.autoBelts = false; });
    A['reset-recipes'] = () => State.edit('Reset recipes to standard', p => { p.choices = {}; });
    A.recipes = b => recipeMenu(b, b.dataset.item);
    A.choose = b => { const { item, key } = b.dataset; UI.closePop(); State.edit(`Recipe for ${item}`, p => { if (!key || key === '@raw' || key === DATA.items[item].def) delete p.choices[item]; else p.choices[item] = key; }); const f = document.querySelector(`[data-fk="dd:${CSS.escape(item)}"]`); if (f) f.focus(); };
    A.adv = b => { const x = b.dataset.x; open.has(x) ? open.delete(x) : open.add(x); render(); };
    I.clock = (e, v) => State.edit('Clock speed', p => setStep(p, e.dataset.x, { clock: Math.min(250, Math.max(1, v || 100)) }), { merge: 'clock' + e.dataset.x });
    A['clock-set'] = b => State.edit('Clock speed', p => setStep(p, b.dataset.x, { clock: +b.dataset.c }));
    I.match = e => State.edit('Match the target', p => setStep(p, e.dataset.x, { match: e.value }));
    A.sloops = b => State.edit('Somersloops', p => setStep(p, b.dataset.x, { sloops: +b.dataset.c }));
    I.floor = e => State.edit('Assign floor', p => { let id = +e.value; if (e.value === 'new') { id = p.nid++; p.floors.push(State.newFloor(id, `Floor ${p.floors.length + 1}`)); } setStep(p, e.dataset.x, { floor: id === p.floors[0].id ? undefined : id }); });
    A['use-shards'] = () => State.edit('Use Power Shards', p => { const s = Solver.suggestShards(result.steps, p.settings.shards); result.steps.forEach(x => setStep(p, x.recipe.name, { clock: 100 })); s.forEach(o => setStep(p, o.s.recipe.name, { clock: o.clock })); });
    A.goto = b => flash(b.dataset.x);
    A.browse = () => browse(); A['browse-item'] = b => { brItem = b.dataset.x; document.getElementById('britem').innerHTML = browseItem(); document.querySelectorAll('#brlist button').forEach(x => x.classList.toggle('on', x === b)); };
    I['browse-q'] = e => { document.getElementById('brlist').innerHTML = browseList(e.value); };
    A['browse-add'] = b => { UI.closeDialog(); addTarget(b.dataset.x); UI.show('calc'); };
  };
  return { init, solve, render, totals, browse, floorOf, setStep, plural, clockText, beltNotes, get result() { return result || solve(); } };
})();
