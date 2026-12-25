// Positions, ports, belt routes, foundations and checks. No drawing here.
const Layout = (() => {
  const SIDES = ['n', 'e', 's', 'w'], NORMAL = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }, F = FOUNDATION;
  const def = e => DATA.defs[e.t], isLift = e => def(e).kind === 'lift', turn = (side, r) => SIDES[(SIDES.indexOf(side) + r) % 4];
  const size = e => { const d = def(e); return e.r % 2 ? [d.l, d.w] : [d.w, d.l]; };
  const rect = e => { const [w, h] = size(e); return { x: e.x, y: e.y, w, h }; };
  const spin = (e, px, py) => { const { w, l } = def(e); return e.r === 0 ? [px, py] : e.r === 1 ? [l - py, px] : e.r === 2 ? [w - px, l - py] : [py, w - px]; };

  // ---- Everything looked up by id or place. Rebuilt when the plan changes. ----
  let ix = null, rev = 0, paths = new Map();
  function index() {
    if (ix) return ix; const p = State.plan; ix = { ents: new Map(), belts: new Map(), port: new Map(), floor: new Map(p.floors.map((f, i) => [f.id, i])), on: new Map(p.floors.map(f => [f.id, []])), beltsOn: new Map(p.floors.map(f => [f.id, []])) };
    for (const e of p.ents) { ix.ents.set(e.id, e); for (const f of floorsOf(e)) if (ix.on.has(f)) ix.on.get(f).push(e); }
    for (const b of p.belts) { ix.belts.set(b.id, b); ix.port.set(b.a.join(), b.id); ix.port.set(b.b.join(), b.id); if (ix.beltsOn.has(b.f)) ix.beltsOn.get(b.f).push(b); }
    return ix;
  }
  const touch = () => { ix = null; rev++; };
  const fi = id => State.plan.floors.findIndex(f => f.id === id), floor = id => State.plan.floors.find(f => f.id === id);
  function floorsOf(e) { if (!isLift(e)) return [e.f]; const a = fi(e.f), b = fi(e.f2); return State.plan.floors.slice(Math.min(a, b), Math.max(a, b) + 1).map(f => f.id); }
  const rise = (a, b) => { let h = 0; const [i, j] = [fi(a), fi(b)].sort((x, y) => x - y); for (let k = i; k < j; k++) h += State.plan.floors[k].height; return h; };

  // Ports in world position. dx, dy point away from the building.
  function ports(e) {
    if (isLift(e)) { const k = def(e).k, mk = (i, side, dir, f) => { const [dx, dy] = NORMAL[side]; return { i, id: e.id, k, dir, f, side, x: e.x + 1 + dx, y: e.y + 1 + dy, dx, dy }; }; return [mk(0, turn('n', e.r), 'in', e.f), mk(1, turn('s', e.r2 || 0), 'out', e.f2)]; }
    const d = def(e); return d.ports.map((p, i) => { const at = p.at, [lx, ly] = p.side === 'n' ? [at, 0] : p.side === 's' ? [at, d.l] : p.side === 'e' ? [d.w, at] : [0, at], [x, y] = spin(e, lx, ly), side = turn(p.side, e.r), [dx, dy] = NORMAL[side]; return { i, id: e.id, k: p.k, dir: p.dir, f: e.f, side, x: e.x + x, y: e.y + y, dx, dy }; });
  }
  const port = ref => { const e = index().ents.get(ref[0]); return e ? ports(e)[ref[1]] : null; };

  // ---- Belt routes: straight pieces and square corners ----
  function simplify(pts) { const o = []; for (const p of pts) { const n = o.length; if (n && o[n - 1][0] === p[0] && o[n - 1][1] === p[1]) continue; if (n > 1 && ((o[n - 1][0] === p[0] && o[n - 2][0] === p[0] && (p[1] - o[n - 1][1]) * (o[n - 1][1] - o[n - 2][1]) > 0) || (o[n - 1][1] === p[1] && o[n - 2][1] === p[1] && (p[0] - o[n - 1][0]) * (o[n - 1][0] - o[n - 2][0]) > 0))) o[n - 1] = p; else o.push(p); } return o; }
  const crosses = (a, b, r) => { const x0 = Math.min(a[0], b[0]) - .9, x1 = Math.max(a[0], b[0]) + .9, y0 = Math.min(a[1], b[1]) - .9, y1 = Math.max(a[1], b[1]) + .9; return a[0] === b[0] ? x1 > r.x && x0 < r.x + r.w && Math.max(a[1], b[1]) > r.y + .01 && Math.min(a[1], b[1]) < r.y + r.h - .01 : y1 > r.y && y0 < r.y + r.h && Math.max(a[0], b[0]) > r.x + .01 && Math.min(a[0], b[0]) < r.x + r.w - .01; };
  function route(a, b, way = [], avoid = []) {
    const s = [a.x, a.y], t = [b.x, b.y], sd = [a.dx || 0, a.dy || 0], td = [b.dx || 0, b.dy || 0], cost = pts => {
      let c = 0; const q = simplify(pts); if (q.length < 2) return 0;
      for (let i = 1; i < q.length; i++) { const dx = Math.sign(q[i][0] - q[i - 1][0]), dy = Math.sign(q[i][1] - q[i - 1][1]); if (dx && dy) return 1e9; c += Math.abs(q[i][0] - q[i - 1][0]) + Math.abs(q[i][1] - q[i - 1][1]); if (i > 1) { c += 3; const px = Math.sign(q[i - 1][0] - q[i - 2][0]), py = Math.sign(q[i - 1][1] - q[i - 2][1]); if (dx === -px && dy === -py) c += 1e4; } if (i === 1 && (sd[0] || sd[1]) && (dx !== sd[0] || dy !== sd[1])) c += 1e3; if (i === q.length - 1 && (td[0] || td[1]) && (dx !== -td[0] || dy !== -td[1])) c += 1e3; for (const r of avoid) if (crosses(q[i - 1], q[i], r)) c += 200; }
      return c;
    };
    const G = Math.round, ways = (p, q) => { const [x, y] = p, [u, v] = q, mx = G((x + u) / 2), my = G((y + v) / 2); return [[p, q], [p, [u, y], q], [p, [x, v], q], [p, [mx, y], [mx, v], q], [p, [x, my], [u, my], q]]; };
    if (way.length) { // follow the corners the player placed
      let pts = [s]; const stops = [...way, t]; for (let i = 0; i < stops.length; i++) { const p = pts[pts.length - 1], q = stops[i], before = pts, last = i === stops.length - 1; let best = null, bc = Infinity; for (const w of ways(p, q).slice(0, 3)) { const all = [...before, ...w.slice(1)], c = cost(last ? all : [...all]) + 0; if (c < bc) { bc = c; best = all; } } pts = best; } return simplify(pts);
    }
    const p = [s[0] + sd[0] * 2, s[1] + sd[1] * 2], q = [t[0] + td[0] * 2, t[1] + td[1] * 2]; const list = [...ways(s, t), ...ways(p, q).map(w => [s, ...w, t])];
    const boxes = avoid.length ? avoid : [{ x: s[0], y: s[1], w: 0, h: 0 }], xs = [Math.min(...boxes.map(r => r.x)) - 2, Math.max(...boxes.map(r => r.x + r.w)) + 2], ys = [Math.min(...boxes.map(r => r.y)) - 2, Math.max(...boxes.map(r => r.y + r.h)) + 2];
    for (const x of xs) list.push([s, p, [x, p[1]], [x, q[1]], q, t]); for (const y of ys) list.push([s, p, [p[0], y], [q[0], y], q, t]);
    let best = null, bc = Infinity; for (const l of list) { const c = cost(l); if (c < bc) { bc = c; best = l; } } return simplify(best);
  }
  function path(b) {
    const p = port(b.a), q = port(b.b); if (!p || !q) return [[0, 0], [0, 0]]; const key = `${p.x},${p.y},${p.side},${q.x},${q.y},${q.side},${b.w ? b.w.join(';') : ''}`, had = paths.get(b.id); if (had && had.key === key) return had.pts;
    const I = index(), pts = route(p, q, b.w || [], [rect(I.ents.get(b.a[0])), rect(I.ents.get(b.b[0]))]); if (pts.length < 2) pts.push(pts[0]); paths.set(b.id, { key, pts, len: length(pts) }); return pts;
  }
  const length = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); return s; };
  const pathLength = b => { path(b); return (paths.get(b.id) || { len: 0 }).len; };

  // ---- Foundations, stored as rows: [y, first x, last x] in squares ----
  const fcache = new WeakMap();
  const cells = f => { let s = fcache.get(f.fnd); if (!s) { s = new Set(); for (const [y, a, b] of f.fnd) for (let x = a; x <= b; x++) s.add(x + ',' + y); fcache.set(f.fnd, s); } return s; };
  function setCells(f, set) { const rows = {}; for (const k of set) { const [x, y] = k.split(',').map(Number); (rows[y] = rows[y] || []).push(x); } const out = []; for (const y of Object.keys(rows).map(Number).sort((a, b) => a - b)) { const r = rows[y].sort((a, b) => a - b); let s = r[0]; for (let i = 0; i < r.length; i++) if (r[i + 1] !== r[i] + 1) { out.push([y, s, r[i]]); s = r[i + 1]; } } f.fnd = out; }
  const under = r => { const a = []; for (let x = Math.floor((r.x + .01) / F); x * F < r.x + r.w - .01; x++) for (let y = Math.floor((r.y + .01) / F); y * F < r.y + r.h - .01; y++) a.push(x + ',' + y); return a; };
  const supported = e => floorsOf(e).filter(f => !isLift(e) || f === e.f || f === e.f2).every(id => { const s = cells(floor(id)); return under(rect(e)).every(k => s.has(k)); });

  // ---- Checks ----
  const hit = (a, b) => a.x < b.x + b.w - .01 && b.x < a.x + a.w - .01 && a.y < b.y + b.h - .01 && b.y < a.y + a.h - .01;
  function overlaps(fid) { const l = [...index().on.get(fid)].map(e => [e, rect(e)]).sort((a, b) => a[1].x - b[1].x), out = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && l[j][1].x < l[i][1].x + l[i][1].w; j++) if (hit(l[i][1], l[j][1])) out.push([l[i][0], l[j][0]]); return out; }
  function free(r, fid, ignore = new Set()) { return !(index().on.get(fid) || []).some(e => !ignore.has(e.id) && hit(rect(e), r)); }
  let memo = null;
  function problems() { // [{ level, floor, ids, text, belt }]
    if (memo && memo.rev === rev && memo.plan === State.plan) return memo.list;
    const out = [], P = State.plan, I = index(), seen = new Set();
    P.floors.forEach((f, i) => {
      for (const [a, b] of overlaps(f.id)) { const k = a.id + '-' + b.id; if (!seen.has(k)) { seen.add(k); out.push({ level: 'bad', floor: f.id, ids: [a.id, b.id], text: `${a.t} and ${b.t} overlap. Move one of them.` }); } }
      for (const e of I.on.get(f.id)) if (e.f === f.id) {
        if (!supported(e)) out.push({ level: 'warn', floor: f.id, ids: [e.id], text: `${e.t} hangs off the foundations. Add foundations or move it.` });
        const h = def(e).h; if (h && i < P.floors.length - 1 && h > f.height && !['lift'].includes(def(e).kind)) out.push({ level: 'warn', floor: f.id, ids: [e.id], text: `${e.t} is ${h} m tall, but the next floor is only ${f.height} m up. Raise the floor height to ${Math.ceil(h)} m or move it to the top floor.` });
        if (isLift(e)) { const r = rise(e.f, e.f2); if (r > LIFT_MAX || r < LIFT_MIN) out.push({ level: 'bad', floor: f.id, ids: [e.id], text: `This lift spans ${r} m. Lifts reach ${LIFT_MIN} to ${LIFT_MAX} m. ${r > LIFT_MAX ? 'Stop on a floor in between and add a second lift.' : 'Raise the floor height.'}` }); }
      }
      for (const b of I.beltsOn.get(f.id)) { const pts = path(b); for (const e of I.on.get(f.id)) { if (e.id === b.a[0] || e.id === b.b[0]) continue; const r = rect(e); let bad = false; for (let j = 1; j < pts.length && !bad; j++) bad = crosses(pts[j - 1], pts[j], r); if (bad) { out.push({ level: 'warn', floor: f.id, ids: [e.id], belt: b.id, text: `A ${b.k} runs through this ${e.t}. Move the ${b.k} or add a corner.` }); break; } } }
    });
    memo = { rev, plan: P, list: out }; return out;
  }

  // ---- Compare with the Calculator ----
  function compare() {
    const need = Calc.result.ok ? Calc.result.steps : [], placed = {}; for (const e of State.plan.ents) if (def(e).kind === 'machine' && e.rec) (placed[e.rec] = placed[e.rec] || []).push(e);
    const rows = need.map(s => { const have = placed[s.recipe.name] || [], want = [...s.clocks]; delete placed[s.recipe.name]; for (const e of have) { const c = e.clock || 100; let i = want.findIndex(w => Math.abs(w - c) < 1e-3); if (i < 0) i = want.length - 1; want.splice(i, 1); } const wanted = [...s.clocks].sort((a, b) => b - a), got = have.map(e => e.clock || 100).sort((a, b) => b - a), off = have.length === s.n && (wanted.some((w, i) => Math.abs(w - got[i]) > 1e-3) || have.some(e => (e.sl || 0) !== s.sloops)); return { step: s, name: s.recipe.name, machine: s.recipe.machine, need: s.n, have: have.length, missing: have.length >= s.n ? [] : want.slice(0, s.n - have.length), extra: Math.max(0, have.length - s.n), off, ents: have }; });
    for (const [name, l] of Object.entries(placed)) rows.push({ step: null, name, machine: DATA.recipe(name).machine, need: 0, have: l.length, missing: [], extra: l.length, off: false, ents: l });
    return rows;
  }
  const bounds = fid => { let a = [Infinity, Infinity, -Infinity, -Infinity]; const add = (x, y) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; }; for (const e of index().on.get(fid) || []) { const r = rect(e); add(r.x, r.y); add(r.x + r.w, r.y + r.h); } for (const [y, x0, x1] of floor(fid).fnd) { add(x0 * F, y * F); add((x1 + 1) * F, (y + 1) * F); } return a[0] === Infinity ? null : { x: a[0], y: a[1], w: a[2] - a[0], h: a[3] - a[1] }; };
  const stats = fid => { const f = floor(fid), n = cells(f).size, area = (index().on.get(fid) || []).reduce((s, e) => { const r = rect(e); return s + r.w * r.h; }, 0); return { cells: n, area, used: n ? area / (n * F * F) : 0 }; };

  // ---- Changes used by several tools ----
  function removeEnts(p, ids) { const s = new Set(ids); p.ents = p.ents.filter(e => !s.has(e.id)); p.belts = p.belts.filter(b => !s.has(b.id) && !s.has(b.a[0]) && !s.has(b.b[0])); }
  function deleteFloor(p, id) { removeEnts(p, p.ents.filter(e => e.f === id || e.f2 === id).map(e => e.id)); p.belts = p.belts.filter(b => b.f !== id); p.floors = p.floors.filter(f => f.id !== id); for (const s of Object.values(p.steps)) if (s.floor === id) delete s.floor; }
  // Joins two ports, or returns why that is not possible
  function canJoin(a, b) {
    if (!a || !b || a.id === b.id) return 'Pick a port on another building.'; if (a.f !== b.f) return 'Both ends must be on the same floor. Use a lift to change floors.';
    if (a.k !== b.k) return a.k === 'belt' ? 'A belt cannot connect to a pipe port.' : 'A pipe cannot connect to a belt port.';
    if (a.dir !== 'any' && a.dir === b.dir) return a.dir === 'in' ? 'Both of these are inputs.' : 'Both of these are outputs.';
    if (index().port.has([a.id, a.i].join()) || index().port.has([b.id, b.i].join())) return 'That port is already in use.'; return null;
  }
  return { SIDES, NORMAL, F, def, size, rect, ports, port, route, path, pathLength, length, index, touch, floor, fi, floorsOf, isLift, rise, cells, setCells, under, supported, overlaps, free, hit, problems, compare, bounds, stats, removeEnts, deleteFloor, canJoin, turn, get rev() { return rev; } };
})();
