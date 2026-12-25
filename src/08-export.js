// Build cost list, printing to PDF, pictures, saved plans, files and share links.
const Costs = (() => {
  let scope = 'all';
  const esc = s => UI.esc(s), fmt = (n, d) => UI.fmt(n, d), P = () => State.plan;
  // Everything placed on one floor, or on all of them, as building -> { n, parts }
  function tally(floor) {
    const I = Layout.index(), F = Flow.compute(), rows = new Map(), all = floor === 'all' || floor === undefined;
    const row = (name, n, parts, unit) => { const r = rows.get(name) || { name, n: 0, unit, parts: new Map() }; r.n += n; for (const [i, a] of parts) r.parts.set(i, (r.parts.get(i) || 0) + a); rows.set(name, r); };
    const cost = (name, k = 1) => (DATA.costs[name] || []).map(([i, a]) => [i, a * k]);
    let cells = 0; for (const f of P().floors) if (all || f.id === floor) cells += Layout.stats(f.id).cells; if (cells) row('Foundation', cells, cost('Foundation', cells));
    let shards = 0, sloops = 0;
    for (const e of P().ents) {
      if (!all && e.f !== floor) continue; const d = Layout.def(e);
      if (d.kind === 'lift') {
        const h = Layout.rise(e.f, e.f2), pipe = d.k === 'pipe', mark = e.mk || (F.ents.get(e.id) || {}).mark || 1;
        if (pipe) { const s = Math.ceil(h / 56); row(`Pipe Riser Mk.${mark}`, 1, cost(`Pipeline Mk.${mark}`, s)); } else row(`Conveyor Lift Mk.${mark}`, 1, cost(`Conveyor Belt Mk.${mark}`, Math.ceil(h / 2) * 2));
        const holes = Math.abs(Layout.fi(e.f) - Layout.fi(e.f2)), hole = pipe ? 'Pipeline Floor Hole' : 'Conveyor Lift Floor Hole'; row(hole, holes, cost(hole, holes)); continue;
      }
      if (d.kind === 'entry' || d.kind === 'exit') continue;       // markers, not buildings
      row(e.t, 1, cost(e.t)); if (e.clock > 100) shards += Solver.shardsFor(e.clock); if (e.sl) sloops += e.sl;
    }
    for (const b of P().belts) {
      if (!all && b.f !== floor) continue; const len = Layout.pathLength(b), mark = (F.belts.get(b.id) || {}).mark || 1;
      if (b.k === 'pipe') row(`Pipeline Mk.${mark}`, len, cost(`Pipeline Mk.${mark}`, Math.ceil(len / 56 - 1e-9)), 'm'); else row(`Conveyor Belt Mk.${mark}`, len, cost(`Conveyor Belt Mk.${mark}`, Math.ceil(len / 2 - 1e-9)), 'm');
    }
    if (shards) row('Power Shards in machines', shards, [['Power Shard', shards]]); if (sloops) row('Somersloops in machines', sloops, [['Somersloop', sloops]]);
    return [...rows.values()];
  }
  function parts(floor) { const m = new Map(); for (const r of tally(floor)) for (const [i, a] of r.parts) m.set(i, (m.get(i) || 0) + a); return [...m].map(([item, n]) => { const st = DATA.items[item].stack, have = P().have[item] || 0; return { item, n, slots: st ? Math.ceil(n / st) : null, have, miss: Math.max(0, n - have), missSlots: st ? Math.ceil(Math.max(0, n - have) / st) : null }; }).sort((a, b) => b.n - a.n || a.item.localeCompare(b.item)); }
  const slots = (l, k = 'slots') => l.reduce((s, r) => s + (r[k] || 0), 0);
  const count = r => r.unit ? `${fmt(r.n, 0)} ${r.unit}` : fmt(r.n);

  function render() {
    const v = UI.$('view-cost'), p = P(); if (scope !== 'all' && !Layout.floor(scope)) scope = 'all'; const l = parts(scope), T = tally(scope), ro = State.readOnly, miss = Layout.compare().reduce((s, r) => s + r.missing.length, 0), unknown = l.filter(r => r.slots === null).length;
    if (!p.ents.length && !p.floors.some(f => f.fnd.length)) { UI.morph(v, `<div class="costs"><div class="panel empty"><h1>Build cost</h1><p>Nothing is placed yet. The list counts what stands in the layout.</p><div class="row wrap">${Calc.result.ok && Calc.result.steps.length && !ro ? '<button class="btn pri" data-a="send">Send to layout</button>' : ''}<button class="btn" data-a="view" data-x="layout">Open the layout</button></div></div></div>`); return; }
    UI.morph(v, `<div class="costs"><div class="row wrap"><h1 class="grow">Build cost</h1><label class="row">Show ${UI.select('cost-scope', '', [['all', 'Whole factory'], ...p.floors.map((f, i) => [f.id, `${i + 1}. ${f.name}`])], scope, 'Which floors to count')}</label><button class="btn" data-a="print">Export PDF</button></div>
      ${miss && !ro ? `<div class="note"><span class="sym">Note</span><div class="stack"><p>${miss} machine${miss > 1 ? 's' : ''} from the Calculator ${miss > 1 ? 'are' : 'is'} not in the layout yet, so ${miss > 1 ? 'they are' : 'it is'} not counted.</p><div><button class="btn sm" data-a="send">Send to layout</button></div></div></div>` : ''}
      <div class="cost-grid"><section class="panel"><h2>Parts to carry</h2><p>${l.length} kinds of part, <b>${slots(l)} inventory slots</b>${l.some(r => r.have) ? `. Still missing: <b>${slots(l, 'missSlots')} slots</b>` : ''}</p><div class="scroll-x"><table class="tbl"><thead><tr><th>Part</th><th class="r">Needed</th><th class="r">Slots</th><th class="r">I have</th><th class="r">Missing</th></tr></thead><tbody>${l.map(r => `<tr data-k="${esc(r.item)}"><td><span class="row" style="gap:8px">${Icon.img(r.item, 24)}<span>${esc(r.item)}</span></span></td><td class="r"><b>${fmt(r.n)}</b></td><td class="r">${r.slots ?? '?'}</td><td class="r"><input class="in num sm" inputmode="numeric" data-i="have" data-x="${esc(r.item)}" data-fk="have:${esc(r.item)}" value="${r.have || ''}" placeholder="0" aria-label="${esc(r.item)} I already have" ${ro ? 'readonly' : ''}></td><td class="r">${r.miss ? fmt(r.miss) : '<span class="okt">Ready</span>'}</td></tr>`).join('')}</tbody></table></div>${unknown ? '<small>? means the stack size is not known, so it is left out of the slot total.</small>' : ''}${l.some(r => r.have) && !ro ? '<div style="margin-top:10px"><button class="btn sm" data-a="have-clear">Clear what I have</button></div>' : ''}</section>
      <section class="panel"><h2>What it builds</h2><table class="tbl"><tbody>${T.map(r => `<tr data-k="${esc(r.name)}"><td>${esc(r.name)}<br><small>${[...r.parts].map(([i, a]) => `${fmt(a)} ${esc(i)}`).join(', ')}</small></td><td class="r"><b>${count(r)}</b></td></tr>`).join('')}</tbody></table><small>Belts cost one set of parts for every 2 m. Pipes are counted as segments of up to 56 m. Belt supports, power poles and wire are only counted where you place them.</small></section></div></div>`);
  }
  function init() {
    UI.inputs['cost-scope'] = e => { scope = e.value === 'all' ? 'all' : +e.value; render(); };
    UI.inputs.have = (e, v) => State.edit('What I have', p => { const n = Math.max(0, Math.round(v || 0)); if (n) p.have[e.dataset.x] = n; else delete p.have[e.dataset.x]; }, { merge: 'have' + e.dataset.x });
    UI.actions['have-clear'] = () => State.edit('Clear what I have', p => { p.have = {}; });
  }
  return { init, render, tally, parts, slots, count };
})();

// ---- Printing. Every floor is a drawing at 1:500, so one foundation is 16 mm on paper ----
const Print = (() => {
  const MM = 2, COLS = 15, ROWS = 10, F = 8, esc = s => UI.esc(s), fmt = (n, d) => UI.fmt(n, d); // 2 mm per metre
  const letter = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  const n2 = v => Math.round(v * 100) / 100;
  function wrap(t, max) { const out = ['']; for (const w of t.split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > max) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; }
  // Text centred in a box, made smaller until it fits
  function text(lines, x, y, w, h, bold = 1) { for (let fs = 1.35; fs >= .7; fs -= .05) { const max = Math.floor(w / (fs * .53)), l = lines.flatMap((t, i) => wrap(t, max).map(s => [s, i])); if ((l.length * fs * 1.15 <= h && l.every(([s]) => s.length <= max)) || fs < .76) return l.map(([s, i], k) => `<text x="${n2(x)}" y="${n2(y + (k - (l.length - 1) / 2) * fs * 1.15 + fs * .35)}" font-size="${n2(fs)}" text-anchor="middle"${i < bold ? ' font-weight="600"' : ''} class="halo">${esc(s)}</text>`).join(''); } return ''; }

  function drawing(fid) { // everything on a floor, in metres
    const I = Layout.index(), FL = Flow.compute(), f = Layout.floor(fid); let s = '', top = '';
    for (const [y, a, b] of f.fnd) s += `<rect x="${a * F}" y="${y * F}" width="${(b - a + 1) * F}" height="${F}" fill="#f1f1f1"/>`;
    s += [...Layout.cells(f)].map(k => { const [x, y] = k.split(',').map(Number); return `<rect x="${x * F}" y="${y * F}" width="8" height="8" fill="none" stroke="#bbb" stroke-width=".1"/>`; }).join('');
    for (const b of I.beltsOn.get(fid) || []) {
      const pts = Layout.path(b), fl = FL.belts.get(b.id), d = pts.map(p => p.map(n2).join(',')).join(' '), pipe = b.k === 'pipe';
      s += pipe ? `<polyline points="${d}" fill="none" stroke="#000" stroke-width="1.1"/><polyline points="${d}" fill="none" stroke="#fff" stroke-width=".75"/><polyline points="${d}" fill="none" stroke="#000" stroke-width=".28" stroke-dasharray="1.2 .7"/>` : `<polyline points="${d}" fill="none" stroke="#000" stroke-width="1.5"/><polyline points="${d}" fill="none" stroke="#fff" stroke-width="1.2"/>`;
      let best = 1, bl = 0; for (let i = 1; i < pts.length; i++) {
        const [a, c] = [pts[i - 1], pts[i]], L = Math.abs(c[0] - a[0]) + Math.abs(c[1] - a[1]); if (L < 1.5) continue; if (L > bl) { bl = L; best = i; } const ux = Math.sign(c[0] - a[0]), uy = Math.sign(c[1] - a[1]), n = Math.max(1, Math.round(L / 9));
        for (let k = 0; k < n; k++) { const m = L * (k + .5) / n + (n === 1 && L > 9 ? L * .3 : 0), x = a[0] + ux * m, y = a[1] + uy * m; s += `<path d="M${n2(x + ux * .55)},${n2(y + uy * .55)}L${n2(x - ux * .4 - uy * .5)},${n2(y - uy * .4 - ux * .5)}L${n2(x - ux * .4 + uy * .5)},${n2(y - uy * .4 + ux * .5)}Z" fill="#000"/>`; }
      }
      if (bl >= 5 && fl) { const a = pts[best - 1], c = pts[best], v = a[0] === c[0], along = bl > 9 ? .25 : .5, x = a[0] + (c[0] - a[0]) * along, y = a[1] + (c[1] - a[1]) * along, t = bl >= 12 && fl.rate ? `Mk.${fl.mark}  ${fmt(fl.rate, 1)}/min` : `Mk.${fl.mark}`; top += `<text x="${n2(x)}" y="${n2(y)}" font-size="1.05" text-anchor="middle" class="halo" transform="${v ? `rotate(-90 ${n2(x)} ${n2(y)}) ` : ''}translate(0 ${pipe ? 1.75 : -1.05})">${t}</text>`; }
    }
    for (const e of I.on.get(fid) || []) {
      const d = Layout.def(e), r = Layout.rect(e), cx = r.x + r.w / 2, cy = r.y + r.h / 2, small = r.w < 5, fl = FL.ents.get(e.id) || {}, box = (fill = '#fff', w = .3, x = '') => `<rect x="${r.x + .15}" y="${r.y + .15}" width="${r.w - .3}" height="${r.h - .3}" fill="${fill}" stroke="#000" stroke-width="${w}" ${x}/>`;
      if (d.kind === 'lift') { const here = e.f === fid, end = here || e.f2 === fid; s += box(end ? '#fff' : '#ddd', .25); if (end) { const up = (Layout.fi(e.f2) > Layout.fi(e.f)); s += `<path d="M${cx},${up ? cy - .6 : cy + .6}l-.55,${up ? .9 : -.9}h1.1Z" fill="#000"/>`; top += `<text x="${cx}" y="${r.y + r.h + 1.15}" font-size="1.05" text-anchor="middle" font-weight="600" class="halo">${here ? 'to' : 'from'} floor ${Layout.fi(here ? e.f2 : e.f) + 1}</text>`; } continue; }
      if (d.kind === 'entry' || d.kind === 'exit') { s += `<circle cx="${cx}" cy="${cy}" r="1.8" fill="${d.kind === 'entry' ? '#fff' : '#000'}" stroke="#000" stroke-width=".35"/><text x="${cx}" y="${cy + .4}" font-size="1.15" font-weight="600" text-anchor="middle" fill="${d.kind === 'entry' ? '#000' : '#fff'}">${d.kind === 'entry' ? 'IN' : 'OUT'}</text>`; const it = Render.showItem(e); top += text([it || '', `${fmt(fl.rate || 0, 1)}/min`].filter(Boolean), cx, r.y - 1.5, 13, 3); continue; }
      if (['splitter', 'smart', 'merger', 'priority', 'junction', 'valve', 'pump'].includes(d.kind)) { const t = { splitter: 'S', smart: e.t === 'Smart Splitter' ? 'SS' : 'PS', merger: 'M', priority: 'PM', junction: '+', valve: 'V', pump: 'P' }[d.kind]; s += d.kind === 'junction' ? `<circle cx="${cx}" cy="${cy}" r="1.1" fill="#fff" stroke="#000" stroke-width=".3"/>` : `<rect x="${cx - Math.min(1.4, r.w / 2)}" y="${cy - Math.min(1.4, r.h / 2)}" width="${Math.min(2.8, r.w)}" height="${Math.min(2.8, r.h)}" fill="${/merger|priority/.test(d.kind) ? '#ccc' : '#fff'}" stroke="#000" stroke-width=".3"/>`; s += `<text x="${cx}" y="${cy + .45}" font-size="1.25" font-weight="600" text-anchor="middle">${t}</text>`; continue; }
      s += box('#fff', .4); for (const p of Layout.ports(e)) { const inn = p.dir === 'in', [nx, ny] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[p.side], q = inn ? -1 : 1, bx = p.x - nx * .75, by = p.y - ny * .75; s += `<path d="M${n2(bx + nx * q * .5)},${n2(by + ny * q * .5)}L${n2(bx - nx * q * .4 - ny * .6)},${n2(by - ny * q * .4 - nx * .6)}L${n2(bx - nx * q * .4 + ny * .6)},${n2(by - ny * q * .4 + nx * .6)}Z" fill="${p.k === 'pipe' ? '#fff' : '#000'}" stroke="#000" stroke-width=".15"/>`; }
      const lines = [e.t]; if (e.rec) lines.push(e.rec); else if (d.kind === 'extractor') lines.push(Flow.extractItem(e)); else if (d.kind === 'generator') lines.push(e.fuel || d.fuels[0][0]); if (['machine', 'extractor', 'generator'].includes(d.kind)) lines.push(`${fmt(e.clock || 100, 4)}%${e.sl ? `, ${e.sl} Somersloop${e.sl > 1 ? 's' : ''}` : ''}`); top += text(small ? [e.t] : lines, cx, cy, r.w - 2.4, r.h - 1.2);
    }
    return s + top;
  }

  function sheets(fid) {
    const b = Layout.bounds(fid), f = Layout.floor(fid); if (!b) return [];
    const x0 = Math.floor(b.x / F), y0 = Math.floor(b.y / F), x1 = Math.ceil((b.x + b.w) / F - 1e-9), y1 = Math.ceil((b.y + b.h) / F - 1e-9), nx = Math.ceil((x1 - x0) / COLS), ny = Math.ceil((y1 - y0) / ROWS), out = [], cells = [...Layout.cells(f)].map(k => k.split(',').map(Number)), rects = (Layout.index().on.get(fid) || []).map(Layout.rect), lines = (Layout.index().beltsOn.get(fid) || []).map(q => Layout.path(q));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c0 = x0 + i * COLS, r0 = y0 + j * ROWS, w = Math.min(COLS, x1 - c0), h = Math.min(ROWS, y1 - r0), X = c0 * F, Y = r0 * F, W = w * F, H = h * F;
      const used = cells.some(([x, y]) => x >= c0 && x < c0 + w && y >= r0 && y < r0 + h) || rects.some(r => r.x < X + W && r.x + r.w > X && r.y < Y + H && r.y + r.h > Y) || lines.some(p => p.some(([x, y], q) => q && Math.min(x, p[q - 1][0]) < X + W && Math.max(x, p[q - 1][0]) > X && Math.min(y, p[q - 1][1]) < Y + H && Math.max(y, p[q - 1][1]) > Y));
      if (used) out.push({ fid, i, j, c0, r0, w, h, X, Y, W, H, x0, y0, x1, y1, nx, ny });
    }
    return out;
  }
  function overview(s, art) { const W = (s.x1 - s.x0) * F, H = (s.y1 - s.y0) * F, k = Math.min(56 / W, 17 / H); let g = ''; for (const e of Layout.index().on.get(s.fid)) { const r = Layout.rect(e); if (r.w > 4 || r.h > 4) g += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#888"/>`; } for (let i = 1; i < s.nx; i++) g += `<path d="M${(s.x0 + i * COLS) * F},${s.y0 * F}v${H}" stroke="#000" stroke-width="${.2 / k}"/>`; for (let j = 1; j < s.ny; j++) g += `<path d="M${s.x0 * F},${(s.y0 + j * ROWS) * F}h${W}" stroke="#000" stroke-width="${.2 / k}"/>`; return `<svg class="ov" style="width:${n2(W * k)}mm;height:${n2(H * k)}mm" viewBox="${s.x0 * F} ${s.y0 * F} ${W} ${H}"><rect x="${s.x0 * F}" y="${s.y0 * F}" width="${W}" height="${H}" fill="#fff" stroke="#000" stroke-width="${.5 / k}"/>${g}<rect x="${s.X}" y="${s.Y}" width="${s.W}" height="${s.H}" fill="none" stroke="#000" stroke-width="${1 / k}"/></svg>`; }

  function build() {
    Layout.touch(); const P = State.plan, FL = Flow.compute(), all = P.floors.flatMap(f => sheets(f.id)), art = {}, date = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); let html = '';
    // Summary
    const l = Costs.parts('all'), T = Costs.tally('all'), io = new Map(), oo = new Map(); for (const e of P.ents) { const d = Layout.def(e), r = FL.ents.get(e.id) || {}; if (d.kind === 'entry') (r.items || []).forEach(([i, v]) => io.set(i, (io.get(i) || 0) + v)); if (d.kind === 'extractor') (r.makes || []).forEach(([i, v]) => io.set(i, (io.get(i) || 0) + v)); if (d.kind === 'exit' || d.kind === 'sink') (r.items || []).forEach(([i, v]) => oo.set(i, (oo.get(i) || 0) + v)); }
    const rate = (i, v) => `${esc(i)} <b>${fmt(v, 1)}${DATA.isFluid(i) ? ' m³' : ''}/min</b>`, mach = P.ents.filter(e => Layout.def(e).kind === 'machine').length;
    html += `<section class="sum"><header><h1>${esc(P.name)}</h1><span>${esc(CONFIG.siteName)}${CONFIG.domain ? `, ${esc(CONFIG.domain.replace(/^https?:\/\//, ''))}` : ''}<br>${date}</span></header>
      <div class="facts"><div><b>${P.floors.length}</b> floor${P.floors.length > 1 ? 's' : ''}</div><div><b>${mach}</b> machine${mach === 1 ? '' : 's'}</div><div><b>${UI.mw(FL.power)}</b> power</div><div><b>${Costs.slots(l)}</b> inventory slots of parts</div></div>
      <div class="two"><div><h2>Comes in</h2>${[...io].map(([i, v]) => `<p>${rate(i, v)}</p>`).join('') || '<p>Nothing</p>'}</div><div><h2>Goes out</h2>${[...oo].map(([i, v]) => `<p>${rate(i, v)}</p>`).join('') || '<p>Nothing</p>'}</div></div>
      <h2>Floors</h2><table><thead><tr><th>Floor</th><th class="r">Machines</th><th class="r">Foundations</th><th class="r">Height to next</th><th class="r">Pages</th></tr></thead><tbody>${P.floors.map((f, i) => `<tr><td>${i + 1}. ${esc(f.name)}</td><td class="r">${(Layout.index().on.get(f.id) || []).filter(e => e.f === f.id && Layout.def(e).kind === 'machine').length}</td><td class="r">${Layout.stats(f.id).cells}</td><td class="r">${i < P.floors.length - 1 ? f.height + ' m' : ''}</td><td class="r">${all.filter(s => s.fid === f.id).length}</td></tr>`).join('')}</tbody></table>
      <h2>Parts to carry</h2><table class="tick"><thead><tr><th></th><th>Part</th><th class="r">Needed</th><th class="r">Slots</th><th class="r">Have</th><th class="r">Missing</th></tr></thead><tbody>${l.map(r => `<tr><td><i class="box"></i></td><td>${esc(r.item)}</td><td class="r"><b>${fmt(r.n)}</b></td><td class="r">${r.slots ?? '?'}</td><td class="r">${r.have ? fmt(r.have) : ''}</td><td class="r">${fmt(r.miss)}</td></tr>`).join('')}</tbody></table>
      <h2>What it builds</h2><table class="tick"><tbody>${T.map(r => `<tr><td><i class="box"></i></td><td>${esc(r.name)}</td><td class="r"><b>${Costs.count(r)}</b></td></tr>`).join('')}</tbody></table></section>`;
    all.forEach((s, n) => {
      const f = Layout.floor(s.fid), k = Layout.fi(s.fid) + 1, L = 6, T = 5, multi = s.nx * s.ny > 1, same = all.filter(q => q.fid === s.fid); art[s.fid] = art[s.fid] || drawing(s.fid);
      let lab = ''; for (let i = 0; i < s.w; i++) lab += `<text x="${L + (i + .5) * 16}" y="3.7" font-size="3.6" text-anchor="middle" font-weight="600">${letter(s.c0 - s.x0 + i)}</text>`; for (let j = 0; j < s.h; j++) lab += `<text x="${L - 1.4}" y="${T + (j + .5) * 16 + 1.2}" font-size="3.6" text-anchor="end" font-weight="600">${s.r0 - s.y0 + j + 1}</text>`;
      let grid = ''; for (let i = 0; i <= s.w; i++) grid += `<path d="M${L + i * 16},${T}v${s.h * 16}"/>`; for (let j = 0; j <= s.h; j++) grid += `<path d="M${L},${T + j * 16}h${s.w * 16}"/>`;
      html += `<section class="sheet"><header><div><h1>Floor ${k} of ${State.plan.floors.length}: ${esc(f.name)}</h1><p>${esc(State.plan.name)}. ${multi ? `Page ${same.indexOf(s) + 1} of ${same.length} for this floor. ` : ''}One square is one foundation (8 m). Scale 1:500.</p><p class="key"><b>S</b> splitter <b>M</b> merger <b>SS</b> smart splitter <b>PM</b> priority merger <b>V</b> valve. Double line: belt. Dashed: pipe.</p></div>${multi ? overview(s) : ''}</header>
        <svg class="plan" data-w="${s.w}" data-h="${s.h}" style="width:${L + s.w * 16 + .5}mm;height:${T + s.h * 16 + .5}mm" viewBox="0 0 ${L + s.w * 16 + .5} ${T + s.h * 16 + .5}">${lab}<g stroke="#ccc" stroke-width=".12" fill="none">${grid}</g><svg x="${L}" y="${T}" width="${s.w * 16}" height="${s.h * 16}" viewBox="${s.X} ${s.Y} ${s.W} ${s.H}">${art[s.fid]}</svg><rect x="${L}" y="${T}" width="${s.w * 16}" height="${s.h * 16}" fill="none" stroke="#000" stroke-width=".3"/></svg></section>`;
    });
    UI.$('print').innerHTML = html; return { sheets: all.length };
  }
  const clear = () => { UI.$('print').innerHTML = ''; };
  function run() { UI.closePop(); if (!State.plan.ents.length && !State.plan.floors.some(f => f.fnd.length)) return UI.toast('Place something in the layout first. Then there is something to print.'); build(); document.fonts.ready.then(() => { try { window.print(); } catch { UI.toast('This browser cannot print here. Try a desktop browser.', 'bad'); } }); }
  addEventListener('beforeprint', () => { if (!UI.$('print').innerHTML && State.plan) build(); }); addEventListener('afterprint', () => setTimeout(clear, 500));
  return { run, build, clear, sheets, letter };
})();

// ---- Files, share links and My factories ----
const Files = (() => {
  const APP = 'factory-planner', esc = s => UI.esc(s), safe = s => (s || 'factory').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'factory', today = () => new Date().toISOString().slice(0, 10);
  function save(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
  const json = o => new Blob([JSON.stringify(o)], { type: 'application/json' }), wrap = plan => ({ app: APP, kind: 'plan', v: PLAN_VERSION, plan });
  const exportPlan = p => save(json(wrap(p)), safe(p.name) + '.json');
  async function backup() { State.flush(); const plans = []; for (const r of await Store.list()) { const p = await Store.get(r.id).catch(() => null); if (p) plans.push(p); } if (!plans.length) return UI.toast('There are no saved plans yet.'); save(json({ app: APP, kind: 'backup', v: PLAN_VERSION, plans }), `factories-backup-${today()}.json`); UI.toast(`${plans.length} plan${plans.length > 1 ? 's' : ''} backed up in one file.`); }
  // Reads one plan or a backup. A plan you already have in another version is kept beside it, never overwritten.
  async function take(text) {
    let d; try { d = JSON.parse(text); } catch { throw Error('This file is not a saved factory.'); } const list = d && d.kind === 'backup' ? d.plans : d && d.plan ? [d.plan] : [d], got = []; if (!Array.isArray(list)) throw Error('This file is not a saved factory.');
    for (const raw of list) { let p = State.migrate(raw); const old = await Store.get(p.id).catch(() => null); if (old && JSON.stringify(old) !== JSON.stringify(p)) p = State.copy(p, `${p.name} (imported)`.slice(0, 80)); await Store.put(p); got.push(p); } return got;
  }
  function pickFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; try { State.flush(); const got = await take(await f.text()); if (got.length === 1) { open(got[0]); UI.toast(`${got[0].name} opened from the file.`); } else { UI.toast(`${got.length} plans added to My factories.`); library(); } } catch (e) { UI.toast(/quota/i.test(e.name + e.message) ? 'Browser storage is full. Delete old plans first.' : e.message, 'bad'); } }; i.click(); }
  function open(p) { if (location.hash) history.replaceState(null, '', location.href.split('#')[0]); State.open(p); UI.closeDialog(); UI.show(p.ents.length ? 'layout' : 'calc'); }

  async function library(note) {
    State.flush(); const l = await Store.list(), cur = State.plan.id, when = d => { try { return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };
    UI.dialog('My factories', `<div class="row wrap"><button class="btn pri" data-a="lib-new">New plan</button><button class="btn" data-a="import">Import from file</button><button class="btn" data-a="backup" ${l.length ? '' : 'disabled'}>Back up all plans</button></div>
      <div class="note"><span class="sym">Saved here only</span><p>${Store.permanent ? 'Your plans are saved in this browser on this device. Clearing browser data deletes them, so make a backup now and then.' : 'This browser does not allow saving (private window?). Export your plan to a file before you close the page.'}</p></div>
      ${l.length ? `<ul class="lib">${l.map(p => `<li class="${p.id === cur ? 'cur' : ''}"><div class="grow"><b>${esc(p.name)}</b>${p.id === cur ? ' <span class="chip">Open now</span>' : ''}<br><small>${p.targets.filter(t => t.item).slice(0, 3).map(t => esc(t.item)).join(', ') || 'No target yet'}. ${p.machines} machine${p.machines === 1 ? '' : 's'}, ${p.floors} floor${p.floors === 1 ? '' : 's'}. Changed ${esc(when(p.changed))}</small></div><div class="row wrap" style="gap:5px"><button class="btn sm" data-a="lib-open" data-x="${esc(p.id)}">Open</button><button class="btn sm" data-a="lib-rename" data-x="${esc(p.id)}">Rename</button><button class="btn sm" data-a="lib-copy" data-x="${esc(p.id)}">Copy</button><button class="btn sm" data-a="lib-export" data-x="${esc(p.id)}">Export</button><button class="btn sm danger" data-a="lib-del" data-x="${esc(p.id)}">Delete</button></div></li>`).join('')}</ul>` : '<p>No saved plans yet. Your work is saved here as soon as you change something.</p>'}
      <p><button class="btn bare" data-a="lib-example">Open the example factory</button></p>`);
  }
  async function shareLink() {
    UI.closePop(); if (!Share.supported) return UI.toast('This browser cannot make share links. Export the plan as a file instead.', 'bad'); const u = await Share.link(State.plan);
    if (u.length > CONFIG.planner.shareLimit) return UI.dialog('This plan is too large for a link', `<p>The link would be ${UI.fmt(u.length)} characters long, and many apps cut long links short. Send the plan as a file instead. The other person opens it with "Import from file" in My factories.</p><div class="row"><button class="btn pri" data-a="export">Download the file</button><button class="btn" data-a="dlg-close">Cancel</button></div>`);
    let done = false; try { await navigator.clipboard.writeText(u); done = true; } catch { /* shown below for copying by hand */ }
    UI.dialog('Share link', `<p>${done ? 'The link is copied.' : 'Copy this link.'} Whoever opens it sees this factory running, and can make their own copy. Later changes of yours are not included.</p><textarea class="in" readonly rows="4" style="width:100%" aria-label="Share link">${esc(u)}</textarea>`); const t = UI.$('dlg').querySelector('textarea'); t.focus(); t.select();
  }
  function picture() { UI.closePop(); const c = Render.picture(Editor.floor, 12); if (!c) return UI.toast('This floor is empty, so there is no picture to save.'); c.toBlob(b => { if (!b) return UI.toast('The picture could not be made.', 'bad'); save(b, `${safe(State.plan.name)}-floor-${Layout.fi(Editor.floor) + 1}.png`); }, 'image/png'); }

  function init() {
    const A = UI.actions, get = b => Store.get(b.dataset.x);
    A.library = () => library(); A.import = pickFile; A.backup = backup; A.print = Print.run; A['share-link'] = shareLink; A.picture = picture; A.export = () => { UI.closePop(); UI.closeDialog(); exportPlan(State.plan); };
    A['share-menu'] = b => { const f = Layout.floor(Editor.floor); UI.popover(b, [['share-link', 'Copy share link', 'Opens this factory in any browser, view only'], ['print', 'Export PDF', 'Every floor to scale, with the build list'], ['picture', 'Download picture', `${f.name} as a PNG`], ['export', 'Export plan as a file', 'Keep it, or send it to someone'], ['import', 'Import from file', 'Open a plan or a backup']].map(([a, t, d]) => `<button class="opt two" data-a="${a}"><span><b>${t}</b><br><small>${esc(d)}</small></span></button>`).join('')); };
    A['lib-new'] = () => { UI.closeDialog(); A.new(); }; A['lib-example'] = () => { UI.closeDialog(); App.example(); UI.show('layout'); };
    A['lib-open'] = async b => { try { const p = await get(b); if (p) open(p); } catch (e) { UI.toast(e.message, 'bad'); } }; A['lib-export'] = async b => { const p = await get(b); if (p) exportPlan(p); };
    A['lib-copy'] = async b => { const p = await get(b); if (!p) return; const names = (await Store.list()).map(x => x.name); let n = p.name + ' copy', i = 2; while (names.includes(n)) n = `${p.name} copy ${i++}`; try { await Store.put(State.copy(p, n.slice(0, 80))); } catch { UI.toast('Browser storage is full.', 'bad'); } library(); };
    A['lib-rename'] = async b => { const p = await get(b); if (!p) return; UI.dialog('Rename factory', `<div class="row"><input class="in grow" value="${esc(p.name)}" maxlength="80" aria-label="New name"><button class="btn pri" data-a="lib-rename2" data-x="${esc(p.id)}">Save name</button></div>`); const i = UI.$('dlg').querySelector('input'); i.focus(); i.select(); i.addEventListener('keydown', e => { if (e.key === 'Enter') UI.$('dlg').querySelector('[data-a=lib-rename2]').click(); }); };
    A['lib-rename2'] = async b => { const n = UI.$('dlg').querySelector('input').value.trim() || 'Factory'; if (b.dataset.x === State.plan.id && !State.readOnly) State.edit('Rename', p => { p.name = n; }); else { const p = await get(b); p.name = n; p.changed = new Date().toISOString(); await Store.put(p); } library(); };
    A['lib-del'] = async b => { const p = await get(b).catch(() => null), n = p ? p.name : 'this plan'; UI.confirm(`Delete ${n}?`, 'This cannot be undone. Export it first if you may want it later.', 'Delete plan', async () => { const cur = b.dataset.x === State.plan.id; if (cur) State.discard(); await Store.remove(b.dataset.x); if (cur) { const l = await Store.list(); if (l.length) State.open(await Store.get(l[0].id)); else App.example(); } library(); }); };
  }
  return { init, library, take, wrap, exportPlan, save };
})();
