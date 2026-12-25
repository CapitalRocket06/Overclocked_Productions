// The one shared plan, undo and redo, saving, and share links.
const PLAN_VERSION = 1;

// ---- Storage. The only place that touches browser storage. To add online accounts later,
// write another object with the same six functions and assign it to Store.
const Store = (() => {
  const P = 'ocp:plan:', mem = {};
  let ls = null; try { localStorage.setItem('ocp:t', '1'); localStorage.removeItem('ocp:t'); ls = localStorage; } catch { /* private mode: keep plans in memory */ }
  const read = k => ls ? ls.getItem(k) : (k in mem ? mem[k] : null), write = (k, v) => { if (ls) ls.setItem(k, v); else mem[k] = v; }, drop = k => { if (ls) ls.removeItem(k); else delete mem[k]; };
  const keys = () => ls ? Object.keys(ls) : Object.keys(mem);
  return {
    permanent: !!ls,
    async list() { return keys().filter(k => k.startsWith(P)).map(k => { try { const p = JSON.parse(read(k)); return { id: p.id, name: p.name, created: p.created, changed: p.changed, targets: p.targets, floors: p.floors.length, machines: p.ents.filter(e => DATA.machines[e.t]).length }; } catch { return null; } }).filter(Boolean).sort((a, b) => a.changed < b.changed ? 1 : -1); },
    async get(id) { const s = read(P + id); return s ? State.migrate(JSON.parse(s)) : null; },
    async put(plan) { write(P + plan.id, JSON.stringify(plan)); },
    putNow(plan) { try { write(P + plan.id, JSON.stringify(plan)); } catch { /* full: the last autosave message already said so */ } },
    async remove(id) { drop(P + id); },
    prefs(change) { let p = {}; try { p = JSON.parse(read('ocp:prefs') || '{}'); } catch { /* damaged: start again */ } if (change) { Object.assign(p, change); try { write('ocp:prefs', JSON.stringify(p)); } catch { /* full */ } } return p; }
  };
})();

const State = (() => {
  const listeners = [];
  let undoList = [], redoList = [], saveTimer = 0, dirty = false;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const newFloor = (id, name) => ({ id, name, height: CONFIG.planner.floorHeight, fnd: [] });
  const blank = name => { const t = new Date().toISOString(); return { v: PLAN_VERSION, id: uid(), name: name || 'New factory', created: t, changed: t, nid: 2, targets: [], choices: {}, steps: {}, settings: { bestBelt: CONFIG.planner.bestBelt, bestPipe: CONFIG.planner.bestPipe, shards: 0, miner: 'Miner Mk.1', purity: 1 }, have: {}, floors: [newFloor(1, 'Floor 1')], ents: [], belts: [] }; };

  // Opens plans saved by older versions. Add a step here whenever PLAN_VERSION goes up.
  function migrate(p) {
    if (!p || typeof p !== 'object' || !Array.isArray(p.targets)) throw Error('This is not a saved factory.');
    if (p.v > PLAN_VERSION) throw Error('This factory was saved by a newer version of the planner. Reload the page and try again.');
    const b = blank(typeof p.name === 'string' ? p.name : ''), q = Object.assign(b, JSON.parse(JSON.stringify(p)), { settings: Object.assign({}, blank().settings, p.settings), v: PLAN_VERSION });
    if (!Array.isArray(q.floors) || !q.floors.length) q.floors = [newFloor(1, 'Floor 1')];
    const fl = new Set(q.floors.map(f => f && f.id)); q.floors.forEach(f => { if (f && !Array.isArray(f.fnd)) f.fnd = []; });
    // Files and links come from outside, so keep only what the planner understands. A valid plan passes through unchanged.
    const num = v => typeof v === 'number' && isFinite(v), between = (v, a, b) => num(v) && v >= a && v <= b, item = i => typeof i === 'string' && Object.hasOwn(DATA.items, i), recipe = n => typeof n === 'string' && !!DATA.recipe(n), obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, has = (o, k) => Object.hasOwn(o, k);
    const only = (o, tests) => { for (const k of Object.keys(o)) if (!has(tests, k) || !tests[k](o[k])) delete o[k]; return o; }, yes = () => true;
    q.targets = q.targets.filter(t => t && (!t.item || item(t.item))).map(t => ({ item: t.item, rate: num(t.rate) ? t.rate : 0 }));
    q.choices = obj(q.choices); for (const k of Object.keys(q.choices)) if (!item(k) || !recipe(q.choices[k])) delete q.choices[k];
    q.steps = obj(q.steps); for (const k of Object.keys(q.steps)) if (!recipe(k)) delete q.steps[k]; else only(q.steps[k] = obj(q.steps[k]), { clock: v => between(v, 0, 250), sloops: v => between(v, 0, 8), match: v => typeof v === 'boolean', floor: v => fl.has(v) });
    q.have = obj(q.have); for (const k of Object.keys(q.have)) if (!item(k) || !between(q.have[k], 0, 1e9)) delete q.have[k];
    const st = q.settings, d = blank().settings; for (const [k, test] of Object.entries({ bestBelt: v => between(v, 1, BELTS.length - 1), bestPipe: v => between(v, 1, PIPES.length - 1), shards: v => between(v, 0, 1e6), miner: v => !!DATA.defs[v], purity: v => between(v, 0, 2) })) if (!test(st[k])) st[k] = d[k]; only(st, { bestBelt: yes, bestPipe: yes, shards: yes, miner: yes, purity: yes, autoBelts: v => typeof v === 'boolean' });
    q.floors = q.floors.filter(f => f && num(f.id)); q.floors.forEach(f => { only(f, { id: num, name: v => typeof v === 'string', height: v => between(v, 1, 200), fnd: Array.isArray }); f.name = (f.name || 'Floor').slice(0, 40); f.height = f.height || CONFIG.planner.floorHeight; f.fnd = f.fnd.filter(r => Array.isArray(r) && r.length === 3 && r.every(v => between(v, -1e4, 1e4)) && r[2] >= r[1] && r[2] - r[1] < 2000); });
    if (!q.floors.length) { q.floors = [newFloor(1, 'Floor 1')]; }
    const rule = r => ['any', 'none', 'undefined', 'overflow'].includes(r) || item(r), whole = v => Number.isInteger(v), fields = { id: whole, t: yes, f: yes, x: yes, y: yes, r: v => whole(v) && between(v, 0, 3), r2: v => whole(v) && between(v, 0, 3), f2: v => fl.has(v), rec: recipe, clock: v => between(v, 1, 250), sl: v => whole(v) && between(v, 0, 8), item, rate: v => between(v, 0, 1e7), mode: v => v === 'in' || v === 'out', purity: v => whole(v) && between(v, 0, 2), fuel: item, mk: v => whole(v) && between(v, 0, 6), rules: v => Array.isArray(v) && v.length === 3 && v.every(l => Array.isArray(l) && l.length && l.length <= 32 && l.every(rule)), pr: v => whole(v) && between(v, 0, 2), boost: yes };
    const ids = new Set(); q.ents = (Array.isArray(q.ents) ? q.ents : []).filter(e => { if (!e || typeof e.t !== 'string' || !has(DATA.defs, e.t) || !fl.has(e.f) || !between(e.x, -1e5, 1e5) || !between(e.y, -1e5, 1e5) || !whole(e.id) || ids.has(e.id) || (DATA.defs[e.t].kind === 'lift' && (!fl.has(e.f2) || e.f2 === e.f))) return false; only(e, fields); e.r = e.r || 0; if (e.rec && DATA.recipe(e.rec).machine !== e.t) delete e.rec; ids.add(e.id); return true; });
    const by = new Map(q.ents.map(e => [e.id, e])), end = v => Array.isArray(v) && by.has(v[0]) && whole(v[1]) && v[1] >= 0 && v[1] < (DATA.defs[by.get(v[0]).t].kind === 'lift' ? 2 : DATA.defs[by.get(v[0]).t].ports.length);
    q.belts = (Array.isArray(q.belts) ? q.belts : []).filter(c => c && whole(c.id) && fl.has(c.f) && (c.k === 'belt' || c.k === 'pipe') && end(c.a) && end(c.b)); q.belts.forEach(c => { only(c, { id: yes, k: yes, f: yes, a: yes, b: yes, mk: v => whole(v) && between(v, 0, 6), w: v => Array.isArray(v) && v.length < 200 && v.every(p => Array.isArray(p) && p.length === 2 && p.every(n => between(n, -1e5, 1e5))) }); c.mk = Math.min(c.mk || 0, c.k === 'pipe' ? 2 : 6); });
    q.name = String(q.name || 'Factory').slice(0, 80); q.id = String(q.id).replace(/[^\w-]/g, '') || uid();
    q.nid = Math.max(q.nid || 2, ...q.floors.map(f => f.id + 1), ...q.ents.map(e => e.id + 1), ...q.belts.map(c => c.id + 1), 2);
    return q;
  }

  const S = {
    plan: null, readOnly: false, example: false, uid, blank, newFloor, migrate,
    on(fn) { listeners.push(fn); },
    emit(what) { listeners.forEach(f => f(what)); },
    // Every change goes through here, so every change can be undone.
    // opts.merge: changes with the same key within a second become one undo step (typing, sliders)
    edit(label, fn, opts = {}) {
      if (S.readOnly) { UI.toast('This is a shared factory. Choose "Make my own copy" to change it.'); return false; }
      const before = JSON.stringify(S.plan), r = fn(S.plan);
      if (r === false || JSON.stringify(S.plan) === before) return false;
      const last = undoList[undoList.length - 1], now = Date.now();
      if (opts.merge && last && last.merge === opts.merge && now - last.at < 1000) last.at = now;
      else { undoList.push({ label, snap: before, merge: opts.merge, at: now }); if (undoList.length > 120) undoList.shift(); }
      redoList = []; S.plan.changed = new Date().toISOString(); S.touch(); S.emit('edit'); return true;
    },
    nextId() { return S.plan.nid++; },
    swap(from, to, word) {
      const e = from.pop(); if (!e || S.readOnly) return;
      to.push({ label: e.label, snap: JSON.stringify(S.plan), at: 0 }); S.plan = JSON.parse(e.snap); S.plan.changed = new Date().toISOString();
      S.touch(); S.emit('undo'); UI.toast(`${word}: ${e.label}`);
    },
    undo() { S.swap(undoList, redoList, 'Undone'); }, redo() { S.swap(redoList, undoList, 'Redone'); },
    canUndo: () => undoList.length > 0 && !S.readOnly, canRedo: () => redoList.length > 0 && !S.readOnly,
    open(plan, o = {}) { S.flush(); S.plan = plan; S.readOnly = !!o.readOnly; S.example = !!o.example; undoList = []; redoList = []; if (o.save) S.touch(); if (!S.readOnly && !S.example) Store.prefs({ last: plan.id }); S.emit('open'); },
    // Autosave
    touch() { if (S.readOnly) return; if (S.example) { S.example = false; } Store.prefs({ last: S.plan.id }); dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(S.save, 400); },
    async save() { if (!dirty) return; dirty = false; clearTimeout(saveTimer); try { await Store.put(S.plan); S.saveFailed = false; } catch { if (!S.saveFailed) UI.toast('Browser storage is full. Use "Back up all plans" in My factories, then delete old plans.', 'bad'); S.saveFailed = true; dirty = true; } S.emit('saved'); },
    flush() { if (dirty && S.plan) { dirty = false; clearTimeout(saveTimer); Store.putNow(S.plan); } },
    discard() { dirty = false; clearTimeout(saveTimer); },
    copy(plan, name) { const t = new Date().toISOString(); return Object.assign(JSON.parse(JSON.stringify(plan)), { id: uid(), name: name || plan.name + ' copy', created: t, changed: t }); }
  };
  return S;
})();

// ---- Share links: the plan is packed into columns, compressed, and put after the # sign
const Share = (() => {
  const columns = list => { const keys = [...new Set(list.flatMap(Object.keys))]; return { n: list.length, k: Object.fromEntries(keys.map(k => [k, list.map(o => k in o ? o[k] : null)])), miss: Object.fromEntries(keys.map(k => [k, list.map((o, i) => k in o && o[k] !== null ? -1 : k in o ? -1 : i).filter(i => i >= 0)]).filter(([, v]) => v.length)) }; };
  const delta = a => { let p = 0; return a.map(v => { const d = v - p; p = v; return d; }); }, undelta = a => { let p = 0; return a.map(d => p += d); };
  const safe = a => a.every(Number.isInteger);
  const pack = plan => { const c = Object.assign({}, plan); for (const key of ['ents', 'belts']) { const t = c[key] = columns(plan[key]); t.d = Object.keys(t.k).filter(k => safe(t.k[k])); t.d.forEach(k => { t.k[k] = delta(t.k[k]); }); } return c; };
  const unpack = c => { const p = Object.assign({}, c); for (const key of ['ents', 'belts']) { const t = c[key]; t.d.forEach(k => { t.k[k] = undelta(t.k[k]); }); const miss = Object.fromEntries(Object.entries(t.miss).map(([k, v]) => [k, new Set(v)])); p[key] = Array.from({ length: t.n }, (_, i) => { const o = {}; for (const k in t.k) if (!(miss[k] && miss[k].has(i))) o[k] = t.k[k][i]; return o; }); } return p; };
  const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return {
    supported: typeof CompressionStream !== 'undefined',
    async encode(plan) { return b64(await pipe(new TextEncoder().encode(JSON.stringify(pack(plan))), new CompressionStream('deflate-raw'))); },
    async decode(text) { return State.migrate(unpack(JSON.parse(new TextDecoder().decode(await pipe(un64(text), new DecompressionStream('deflate-raw')))))); },
    async link(plan) { return location.href.split('#')[0] + '#plan=' + await Share.encode(plan); }
  };
})();
