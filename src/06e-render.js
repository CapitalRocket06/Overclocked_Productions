// Draws the grid on five stacked canvases. Only the moving layers are redrawn every frame.
const Render = (() => {
  const LAYERS = ['ground', 'items', 'machines', 'parts', 'marks'], cv = {}, cx = {};
  let W = 0, H = 0, dpr = 1, dirty = true, clock = 0, last = 0, raf = 0, frames = [], shown = [];
  const view = { x: 40, y: 30, z: 8 }, V = {};              // z = pixels per metre
  const css = k => V[k] || (V[k] = getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim());
  const sx = x => (x - view.x) * view.z + W / 2, sy = y => (y - view.y) * view.z + H / 2, wx = x => (x - W / 2) / view.z + view.x, wy = y => (y - H / 2) / view.z + view.y;

  function mount(host) { for (const l of LAYERS) { const c = document.createElement('canvas'); c.dataset.layer = l; host.append(c); cv[l] = c; cx[l] = c.getContext('2d'); } cv.marks.style.touchAction = 'none'; new ResizeObserver(() => size(host)).observe(host); size(host); }
  function size(host) { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); for (const l of LAYERS) { cv[l].width = Math.round(W * dpr); cv[l].height = Math.round(H * dpr); } if (Editor.needFit) Editor.fit(); redraw(); }
  const redraw = () => { dirty = true; };
  const world = (c, z = view.z, k = dpr) => c.setTransform(k * z, 0, 0, k * z, k * (W / 2 - view.x * z), k * (H / 2 - view.y * z));
  const seen = (r, m = 2) => sx(r.x + r.w) > -m * view.z && sx(r.x) < W + m * view.z && sy(r.y + r.h) > -m * view.z && sy(r.y) < H + m * view.z;

  // Draw one building in world space, in its rotation
  function placed(c, e, f) { const d = Layout.def(e), [w, h] = Layout.size(e); c.save(); c.translate(e.x + w / 2, e.y + h / 2); c.rotate((e.r || 0) * Math.PI / 2); c.translate(-d.w / 2, -d.l / 2); f(d); c.restore(); }
  function drawEnt(c, e, z, floor) {
    const col = Art.COLOR[e.t], r = Layout.rect(e);
    if (Layout.isLift(e)) return drawLift(c, e, z, floor);
    if (z < 3) { c.fillStyle = col; c.fillRect(r.x + .3, r.y + .3, r.w - .6, r.h - .6); c.strokeStyle = '#17191d'; c.lineWidth = .4; c.strokeRect(r.x + .3, r.y + .3, r.w - .6, r.h - .6); return; }
    placed(c, e, d => c.drawImage(Art.sprite(e.t, z * dpr), 0, 0, d.w, d.l));
  }
  function drawLift(c, e, z, floor) {
    const x = e.x + 1, y = e.y + 1, k = Layout.def(e).k, start = floor === e.f, end = floor === e.f2, up = Layout.fi(e.f2) > Layout.fi(e.f), col = Art.COLOR[e.t];
    c.lineWidth = .16; c.strokeStyle = '#17191d'; c.fillStyle = '#2a2e35'; c.beginPath(); if (k === 'pipe') c.arc(x, y, .98, 0, 7); else c.roundRect(e.x + .05, e.y + .05, 1.9, 1.9, .3); c.fill(); c.stroke();
    c.lineWidth = .3; c.strokeStyle = start || end ? col : '#8a949f'; c.beginPath(); if (k === 'pipe') c.arc(x, y, .72, 0, 7); else c.roundRect(e.x + .3, e.y + .3, 1.4, 1.4, .2); c.stroke();
    if (!start && !end) { c.beginPath(); c.moveTo(e.x + .5, e.y + .5); c.lineTo(e.x + 1.5, e.y + 1.5); c.moveTo(e.x + 1.5, e.y + .5); c.lineTo(e.x + .5, e.y + 1.5); c.stroke(); return; }
    c.fillStyle = '#f1efea'; const s = up ? -1 : 1; c.beginPath(); c.moveTo(x - .4, y - .25 * s); c.lineTo(x, y + .4 * s); c.lineTo(x + .4, y - .25 * s); c.fill();
  }
  // The body of a belt or pipe
  function bed(c, pts, k, z, mark, o = {}) {
    const w = k === 'pipe' ? 1.3 : 2; const trace = () => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); }; c.lineJoin = 'round'; c.lineCap = 'butt';
    if (k === 'pipe') { c.strokeStyle = '#17191d'; c.lineWidth = w; trace(); c.stroke(); c.strokeStyle = '#8a949f'; c.lineWidth = w - .3; trace(); c.stroke(); c.strokeStyle = o.color || '#4b515a'; c.lineWidth = w - .62; trace(); c.stroke(); return; }
    c.strokeStyle = o.edge || '#17191d'; c.lineWidth = w; trace(); c.stroke(); c.strokeStyle = o.rail || '#8d96a1'; c.lineWidth = w - .22; trace(); c.stroke(); c.strokeStyle = '#2f343c'; c.lineWidth = w - .56; trace(); c.stroke();
    if (z >= 5) { // arrows show the direction, one for each mark
      c.fillStyle = 'rgba(241,239,234,.3)'; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (len < 2.5) continue; const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]); for (let s = 1.5; s < len - .8; s += 4) for (let m = 0; m < Math.min(3, mark > 3 ? mark - 3 : mark); m++) { const x = a[0] + dx * (s + m * .42), y = a[1] + dy * (s + m * .42); c.beginPath(); c.moveTo(x - dx * .25 + dy * .45, y - dy * .25 - dx * .45); c.lineTo(x + dx * .15, y + dy * .15); c.lineTo(x - dx * .25 - dy * .45, y - dy * .25 + dx * .45); c.lineTo(x + dx * .02, y + dy * .02); c.fill(); } }
    }
  }
  const lift = (e, f) => Layout.isLift(e);

  // Item order on a mixed belt: spread evenly by share
  const patterns = new Map();
  function pattern(items) { const key = items.map(([i, r]) => i + r.toFixed(2)).join(); let p = patterns.get(key); if (p) return p; if (items.length === 1) p = [items[0][0]]; else { const t = items.reduce((s, x) => s + x[1], 0), acc = items.map(() => 0); p = []; for (let n = 0; n < 24; n++) { let b = 0; items.forEach((x, i) => { acc[i] += x[1] / t; if (acc[i] > acc[b]) b = i; }); acc[b]--; p.push(items[b][0]); } } if (patterns.size > 500) patterns.clear(); patterns.set(key, p); return p; }
  const beltSpeed = mark => BELTS[mark] / 60 * CONFIG.planner.itemLength;       // metres per second

  // What to animate this frame, prepared once per change
  function prepare(floor) {
    const F = Flow.compute(); shown = [];
    for (const b of Layout.index().beltsOn.get(floor) || []) {
      const pts = Layout.path(b), len = Layout.pathLength(b), f = F.belts.get(b.id); if (!f || len < .1) continue; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; if (!seen(r, 3)) continue;
      const o = { b, pts, len, pipe: b.k === 'pipe', moving: f.rate > 1e-3 };
      if (o.pipe) { const i = f.items.length ? f.items[0][0] : f.all[0]; if (!i) continue; o.color = Icon.color(i); o.light = Icon.light(i); o.speed = o.moving ? 2 + f.rate / 80 : 0; o.gap = 3; }
      else if (o.moving) { o.speed = beltSpeed(f.mark); o.gap = Math.max(CONFIG.planner.itemLength, o.speed * 60 / f.rate); o.seq = pattern(f.items); }
      else if (f.state === 'stopped' && f.stuck.length) { o.speed = 0; o.gap = CONFIG.planner.itemLength; o.seq = [f.stuck[0]]; } else continue;
      shown.push(o);
    }
  }
  function drawItems(c, t, list = shown) {
    const z = view.z, px = Math.max(5, 1.3 * z), hl = Editor.highlight; world(c);
    for (const o of list) {
      if (hl && !(o.pipe ? Flow.compute().belts.get(o.b.id).all.includes(hl) : o.seq.includes(hl))) c.globalAlpha = .18; else c.globalAlpha = 1;
      const off = (t * o.speed) % (o.pipe ? o.gap : o.gap * o.seq.length);
      if (o.pipe) { if (!o.moving) continue; c.strokeStyle = o.light; c.lineWidth = Math.max(.32, 1.2 / z); c.setLineDash([1.1, 1.9]); c.lineDashOffset = -off; c.beginPath(); o.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.setLineDash([]); continue; }
      if (z < 3) { c.strokeStyle = Icon.light(o.seq[0]); c.lineWidth = Math.max(.9, 1.6 / z); const d = Math.max(1.2, 3 / z), g = Math.max(o.gap - d, d * .6); c.setLineDash([d, g]); c.lineDashOffset = -((t * o.speed) % (d + g)); c.beginPath(); o.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.setLineDash([]); continue; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); const n = o.seq.length, sp = o.seq.map(i => Icon.sprite(i, px * dpr)); let seg = 1, base = 0, [ax, ay] = o.pts[0], [bx, by] = o.pts[1], sl = Math.abs(bx - ax) + Math.abs(by - ay), k = 0;
      // The newest item is nearest the start. Items keep their place in the pattern as they move.
      const shift = Math.floor(off / o.gap); let s = off - shift * o.gap;
      for (let q = shift; s <= o.len; s += o.gap, q--) {
        while (s > base + sl && seg < o.pts.length - 1) { base += sl; seg++; ax = bx; ay = by; [bx, by] = o.pts[seg]; sl = Math.abs(bx - ax) + Math.abs(by - ay); }
        const u = sl ? (s - base) / sl : 0, x = sx(ax + (bx - ax) * u), y = sy(ay + (by - ay) * u); if (x > -px && x < W + px && y > -px && y < H + px) c.drawImage(sp[((q % n) + n) % n], x - px / 2, y - px / 2, px, px); if (++k > 3000) break;
      }
      world(c);
    }
    c.globalAlpha = 1;
  }
  function drawParts(c, t, floor) {
    const z = view.z; world(c); const F = Flow.compute(); if (z < 3.2) return;
    for (const e of Layout.index().on.get(floor) || []) {
      const r = Layout.rect(e); if (!seen(r)) continue; const f = F.ents.get(e.id); if (!f) continue;
      if (Layout.isLift(e)) { if (!f.items || !f.items.length || (floor !== e.f && floor !== e.f2)) continue; const d = Layout.def(e), up = Layout.fi(e.f2) > Layout.fi(e.f), p = (t * (d.k === 'pipe' ? 1 : Math.min(3, beltSpeed(f.mark || 1) / 2))) % 1, grow = up === (floor === e.f) ? 1 : -1, s = 1.5 * (floor === e.f ? 1 + grow * .35 * p : 1 - grow * .35 * (1 - p)); c.globalAlpha = floor === e.f ? 1 - p * .8 : .2 + p * .8; c.drawImage(Icon.sprite(f.items[Math.floor(t) % f.items.length][0], s * z * dpr), e.x + 1 - s / 2, e.y + 1 - s / 2, s, s); c.globalAlpha = 1; continue; }
      if (!Art.moves(e.t)) continue; const on = f.u > .001 && ['ok', 'eased', 'short'].includes(f.state); if (!on) continue; placed(c, e, () => Art.move(c, e.t, t * (.35 + .65 * f.u)));
    }
  }

  function ground(c, o) {
    const z = o.z, fl = o.floor, F = Layout.F, cells = Layout.cells(Layout.floor(fl));
    const x0 = Math.floor(o.x0 / F), x1 = Math.ceil(o.x1 / F), y0 = Math.floor(o.y0 / F), y1 = Math.ceil(o.y1 / F);
    // Empty ground: faint grid
    c.strokeStyle = css('line'); c.globalAlpha = .32; c.lineWidth = 1 / z; c.beginPath(); if (z > 1.2) { for (let x = x0; x <= x1; x++) { c.moveTo(x * F, o.y0); c.lineTo(x * F, o.y1); } for (let y = y0; y <= y1; y++) { c.moveTo(o.x0, y * F); c.lineTo(o.x1, y * F); } c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = css('floor'); for (const k of cells) { const [x, y] = k.split(',').map(Number); if (x >= x0 - 1 && x <= x1 && y >= y0 - 1 && y <= y1) c.fillRect(x * F, y * F, F, F); }
    if (z > 7) { c.strokeStyle = css('line'); c.globalAlpha = .35; c.lineWidth = .7 / z; c.beginPath(); for (const k of cells) { const [x, y] = k.split(',').map(Number); if (x < x0 - 1 || x > x1 || y < y0 - 1 || y > y1) continue; for (let i = 1; i < F; i++) { c.moveTo(x * F + i, y * F); c.lineTo(x * F + i, y * F + F); c.moveTo(x * F, y * F + i); c.lineTo(x * F + F, y * F + i); } } c.stroke(); c.globalAlpha = 1; }
    c.strokeStyle = css('line'); c.lineWidth = Math.max(.14, 1 / z); c.beginPath(); for (const k of cells) { const [x, y] = k.split(',').map(Number); if (x >= x0 - 1 && x <= x1 && y >= y0 - 1 && y <= y1) c.rect(x * F, y * F, F, F); } c.stroke();
    // The floor below, faint
    const i = Layout.fi(fl); if (i > 0 && o.below !== false) { const b = State.plan.floors[i - 1].id, I = Layout.index(); c.globalAlpha = .2; c.strokeStyle = css('muted'); c.lineWidth = Math.max(.18, 1 / z); for (const q of I.beltsOn.get(b)) { c.beginPath(); Layout.path(q).forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } for (const e of I.on.get(b)) { const r = Layout.rect(e); c.fillStyle = Art.COLOR[e.t] || '#888'; c.globalAlpha = .13; c.fillRect(r.x, r.y, r.w, r.h); c.globalAlpha = .34; c.setLineDash([.8, .6]); c.strokeRect(r.x + .1, r.y + .1, r.w - .2, r.h - .2); c.setLineDash([]); } c.globalAlpha = 1; }
    const FL = Flow.compute(), hl = Editor.highlight;
    for (const b of Layout.index().beltsOn.get(fl) || []) { const f = FL.belts.get(b.id), sel = Editor.selBelt === b.id, bad = f && (f.state === 'slow' || f.state === 'jam'); c.globalAlpha = hl && f && !f.all.includes(hl) && !o.plain ? .3 : 1; bed(c, Layout.path(b), b.k, z, f ? f.mark : 1, { color: f && f.all[0] ? Icon.color(f.items[0] ? f.items[0][0] : f.all[0]) : null, rail: sel && !o.plain ? css('accent') : bad ? css('bad') : null }); if (sel && !o.plain && b.k === 'pipe') { c.strokeStyle = css('accent'); c.lineWidth = .25; c.beginPath(); Layout.path(b).forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
    c.globalAlpha = 1;
  }
  function machines(c, o) { const hl = Editor.highlight, F = Flow.compute(); for (const e of Layout.index().on.get(o.floor) || []) { if (o.cull && !seen(Layout.rect(e))) continue; if (hl && !o.plain) { const f = F.ents.get(e.id), l = [...(f.used || []), ...(f.makes || []), ...(f.items && Array.isArray(f.items[0]) ? f.items : [])].map(x => x[0]); c.globalAlpha = l.includes(hl) ? 1 : .3; } drawEnt(c, e, o.z, o.floor); } c.globalAlpha = 1; }
  // Upright pictures, names and warnings
  const showItem = e => { const d = Layout.def(e); if (d.kind === 'machine') { const r = DATA.recipe(e.rec); return r ? r.out[0][0] : null; } if (d.kind === 'extractor') return Flow.extractItem(e); if (d.kind === 'generator') return (d.fuels.find(x => x[0] === e.fuel) || d.fuels[0])[0]; if (e.item) return e.item; const f = Flow.compute().ents.get(e.id); return ['exit', 'store', 'sink'].includes(d.kind) && f && f.items && f.items[0] ? f.items[0][0] : null; };
  function labels(c, o) {
    const z = o.z, X = o.sx, Y = o.sy, F = Flow.compute(); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const e of Layout.index().on.get(o.floor) || []) {
      const r = Layout.rect(e); if (o.cull && !seen(r)) continue; const d = Layout.def(e), f = F.ents.get(e.id) || {}, w = r.w * z, h = r.h * z;
      if (d.kind === 'lift') { if (z >= 5 && (e.f === o.floor || e.f2 === o.floor)) { const other = e.f === o.floor ? e.f2 : e.f, t = `${e.f === o.floor ? 'to' : 'from'} ${Layout.fi(other) + 1}`; tag(c, X(e.x + 1), Y(e.y + 2) + 8, t, 11); } if (f.state === 'slow' && !o.plain) badge(c, X(r.x + r.w), Y(r.y), 'blocked'); continue; }
      const spot = Art.SPOT[e.t], item = showItem(e);
      if (item && spot && z >= 1.6) { const [lx, ly, s] = spot, [px, py] = e.r === 0 ? [lx, ly] : e.r === 1 ? [d.l - ly, lx] : e.r === 2 ? [d.w - lx, d.l - ly] : [ly, d.w - lx], q = Math.max(Math.min(12, w * .8, h * .8), s * z), x = X(e.x + px), y = Y(e.y + py); if (d.kind === 'machine' || d.kind === 'generator') { c.beginPath(); c.arc(x, y, q * .66, 0, 7); c.fillStyle = 'rgba(23,25,29,.72)'; c.fill(); } c.drawImage(Icon.sprite(item, q * (o.k || dpr)), x - q / 2, y - q / 2, q, q); }
      const sym = Art.symbol(e.t); if (sym && z >= 6) { const q = Math.min(1.9 * z, 40), x = X(r.x + .5), y = Y(r.y + r.h) - q - .5 * z; c.save(); c.translate(x, y); c.fillStyle = 'rgba(23,25,29,.8)'; c.beginPath(); c.roundRect(0, 0, q, q, q * .14); c.fill(); c.scale(q / 10, q / 10); c.strokeStyle = '#f1efea'; c.lineWidth = .9; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(sym)); c.restore(); }
      if (z >= 6.5 && d.group !== 'Belts' && d.group !== 'Pipes' && w > 34) { const lines = [e.t.replace(/ (Entry|Exit)$/, ' $1')]; if (e.rec && z >= 9 && e.rec !== e.t) lines.push(e.rec); if (e.clock && e.clock !== 100) lines.push(UI.fmt(e.clock, 2) + '%'); if ((d.kind === 'entry' || d.kind === 'exit') && f.rate) { lines.length = 0; lines.push(`${UI.fmt(f.rate, 1)}/min`); } const fs = Math.max(10, Math.min(15, z * 1.05)); lines.forEach((t, i) => tag(c, X(r.x + r.w / 2), Y(r.y + r.h) - (lines.length - 1 - i) * (fs + 3) - fs * .5 - (d.kind === 'entry' || d.kind === 'exit' ? -fs : 0), t, fs, Math.max(w + 18, 60))); }
      if (!o.plain && ['short', 'blocked', 'idle'].includes(f.state) && (d.kind === 'machine' || f.text)) { if (z < 5) badge(c, X(r.x + r.w) - 4, Y(r.y) + 4, f.state); else tag(c, X(r.x + r.w / 2), Y(r.y) - 11, f.state === 'short' ? '! Short of input' : f.state === 'idle' ? '! Not set up' : '× Backed up', 12, 200, f.state === 'blocked' ? css('bad') : css('warn'), '#1E2126'); }
    }
  }
  function tag(c, x, y, t, fs, max = 160, bg = 'rgba(23,25,29,.82)', fg = '#F1EFEA') { c.font = `600 ${fs}px Barlow, sans-serif`; let w = c.measureText(t).width; if (w > max - 8) { while (t.length > 3 && c.measureText(t + '…').width > max - 8) t = t.slice(0, -1); t += '…'; w = c.measureText(t).width; } c.fillStyle = bg; c.fillRect(x - w / 2 - 4, y - fs * .62, w + 8, fs * 1.28); c.fillStyle = fg; c.fillText(t, x, y + .5); }
  function badge(c, x, y, state) { const s = 10; c.lineWidth = 2; c.strokeStyle = '#1E2126'; c.beginPath(); if (state === 'blocked') { for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; c.lineTo(x + s * Math.cos(a), y + s * Math.sin(a)); } c.fillStyle = css('bad'); } else { c.moveTo(x, y - s); c.lineTo(x + s, y + s * .8); c.lineTo(x - s, y + s * .8); c.fillStyle = css('warn'); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#1E2126'; c.font = '600 13px Barlow, sans-serif'; c.fillText(state === 'blocked' ? '×' : '!', x, y + 1.5); }

  function still() {
    const fl = Editor.floor, o = { floor: fl, z: view.z, x0: wx(0), y0: wy(0), x1: wx(W), y1: wy(H), cull: true, sx, sy };
    for (const l of ['ground', 'machines', 'marks']) { cx[l].setTransform(1, 0, 0, 1, 0, 0); cx[l].clearRect(0, 0, cv[l].width, cv[l].height); }
    cx.ground.fillStyle = css('bg'); cx.ground.fillRect(0, 0, cv.ground.width, cv.ground.height); world(cx.ground); ground(cx.ground, o); world(cx.machines); machines(cx.machines, o);
    cx.marks.setTransform(dpr, 0, 0, dpr, 0, 0); labels(cx.marks, o); Editor.overlay(cx.marks); prepare(fl); dirty = false;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (UI.view !== 'layout' || !W || document.hidden) return;
    const move = Editor.playing; if (move) clock += dt * Editor.speed; frames.push(now); while (frames[0] < now - 1000) frames.shift();
    if (Editor.side) { if (move || dirty) { Side.draw(cx.marks, W, H, dpr, clock); dirty = false; } return; }
    const was = dirty; if (dirty) still(); if (!move && !was) return;
    for (const l of ['items', 'parts']) { cx[l].setTransform(1, 0, 0, 1, 0, 0); cx[l].clearRect(0, 0, cv[l].width, cv[l].height); }
    drawItems(cx.items, clock); drawParts(cx.parts, clock, Editor.floor);
  }
  const clearAll = () => { for (const l of LAYERS) { cx[l].setTransform(1, 0, 0, 1, 0, 0); cx[l].clearRect(0, 0, cv[l].width, cv[l].height); } };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  // One floor as a still picture, for the PNG download
  function picture(floor, z) {
    const b = Layout.bounds(floor); if (!b) return null; const m = 6, w = b.w + m * 2, h = b.h + m * 2; z = Math.min(z, 7000 / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(h * z) + 64; const x = c.getContext('2d'); x.fillStyle = css('bg'); x.fillRect(0, 0, c.width, c.height);
    const set = () => x.setTransform(z, 0, 0, z, (m - b.x) * z, 64 + (m - b.y) * z), o = { floor, z, x0: b.x - m, y0: b.y - m, x1: b.x + b.w + m, y1: b.y + b.h + m, plain: true, k: 1, sx: X => (X - b.x + m) * z, sy: Y => 64 + (Y - b.y + m) * z };
    set(); ground(x, o); const F = Flow.compute();
    for (const q of Layout.index().beltsOn.get(floor)) { const f = F.belts.get(q.id); if (q.k === 'pipe' || !f || f.rate < 1e-3) continue; const pts = Layout.path(q), seq = pattern(f.items), gap = Math.max(CONFIG.planner.itemLength, beltSpeed(f.mark) * 60 / f.rate), len = Layout.length(pts); let base = 0, i = 1, n = 0; for (let s = gap * .4; s < len; s += gap) { let sl; while (i < pts.length && s > base + (sl = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]))) { base += sl; i++; } if (i >= pts.length) break; const u = (s - base) / sl, X = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, Y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u; x.drawImage(Icon.sprite(seq[n++ % seq.length], 1.3 * z), X - .65, Y - .65, 1.3, 1.3); } }
    machines(x, o); for (const e of Layout.index().on.get(floor)) if (Art.moves(e.t) && (F.ents.get(e.id) || {}).u > .001) placed(x, e, () => Art.move(x, e.t, 1.3));
    x.setTransform(1, 0, 0, 1, 0, 0); labels(x, o); x.fillStyle = css('panel'); x.fillRect(0, 0, c.width, 52); x.fillStyle = css('accent'); x.fillRect(0, 52, c.width, 3); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = css('text'); x.font = '600 24px "Barlow Condensed", sans-serif'; const i = Layout.fi(floor); x.fillText(`${State.plan.name}: ${Layout.floor(floor).name} (floor ${i + 1} of ${State.plan.floors.length})`, 16, 27); if (c.width > 900) { x.textAlign = 'right'; x.fillStyle = css('muted'); x.font = '600 18px Barlow, sans-serif'; x.fillText(CONFIG.siteName + (CONFIG.domain ? ` | ${CONFIG.domain.replace(/^https?:\/\//, '')}` : ''), c.width - 16, 27); }
    return c;
  }
  return { mount, start, redraw, view, sx, sy, wx, wy, drawEnt, drawLift, bed, placed, tag, badge, css, picture, showItem, beltSpeed, pattern, clearAll, size, clearTheme: () => { for (const k in V) delete V[k]; dirty = true; }, get w() { return W; }, get h() { return H; }, get canvas() { return cv.marks; }, get fps() { return frames.length; }, get clock() { return clock; }, get shown() { return shown; } };
})();

// ---- Side view: every floor stacked at its real height, with the lifts between them ----
const Side = (() => {
  function draw(c, W, H, dpr, t) {
    const P = State.plan, css = Render.css; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = css('bg'); c.fillRect(0, 0, W, H);
    let x0 = Infinity, x1 = -Infinity; for (const f of P.floors) { const b = Layout.bounds(f.id); if (b) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); } } if (x0 === Infinity) { x0 = 0; x1 = 80; }
    const base = []; let h = 0; P.floors.forEach(f => { base.push(h); h += f.height; }); const topH = Math.max(12, ...Layout.index().on.get(P.floors[P.floors.length - 1].id).map(e => Layout.def(e).h || 8)); const tall = h - P.floors[P.floors.length - 1].height + topH;
    const padL = 150, z = Math.min((W - padL - 30) / (x1 - x0), (H - 70) / tall, 16), ox = padL + ((W - padL - 30) - (x1 - x0) * z) / 2, oy = (H + tall * z) / 2, X = x => ox + (x - x0) * z, Y = y => oy - y * z, F = Flow.compute();
    c.textBaseline = 'middle';
    P.floors.forEach((f, i) => {
      const y = Y(base[i]); c.fillStyle = css('floor'); for (const [, a, b] of f.fnd) c.fillRect(X(a * 8), y, (b - a + 1) * 8 * z, Math.max(4, z)); if (!f.fnd.length) { c.strokeStyle = css('line'); c.setLineDash([6, 5]); c.beginPath(); c.moveTo(X(x0), y); c.lineTo(X(x1), y); c.stroke(); c.setLineDash([]); }
      const max = i < P.floors.length - 1 ? f.height : Infinity;
      for (const e of [...Layout.index().on.get(f.id)].sort((a, b) => a.y - b.y)) { if (Layout.isLift(e)) continue; const d = Layout.def(e), r = Layout.rect(e), eh = d.h || (['Belts', 'Pipes', 'In and out'].includes(d.group) ? 2 : 8), bad = d.h && d.h > max; c.fillStyle = Art.COLOR[e.t]; c.globalAlpha = .82; c.fillRect(X(r.x), y - eh * z, r.w * z, eh * z); c.globalAlpha = 1; c.strokeStyle = bad ? css('bad') : '#17191d'; c.lineWidth = bad ? 3 : 1; if (!d.h) c.setLineDash([3, 3]); c.strokeRect(X(r.x), y - eh * z, r.w * z, eh * z); c.setLineDash([]); const it = Render.showItem(e), q = Math.min(22, r.w * z * .7, eh * z * .7); if (it && q > 8) c.drawImage(Icon.sprite(it, q * dpr), X(r.x + r.w / 2) - q / 2, y - eh * z / 2 - q / 2, q, q); }
      c.textAlign = 'right'; c.fillStyle = f.id === Editor.floor ? css('accent') : css('text'); c.font = '600 15px Barlow, sans-serif'; c.fillText(f.name.length > 17 ? f.name.slice(0, 16) + '…' : f.name, ox - 12, y - 12); c.fillStyle = css('muted'); c.font = '12.5px Barlow, sans-serif'; c.fillText(`${i + 1} of ${P.floors.length}, ${UI.fmt(base[i])} m up`, ox - 12, y + 6);
    });
    for (const e of P.ents) if (Layout.isLift(e)) { const a = base[Layout.fi(e.f)], b = base[Layout.fi(e.f2)], x = X(e.x + 1), f = F.ents.get(e.id), w = Math.max(5, 2 * z); c.fillStyle = '#17191d'; c.fillRect(x - w / 2 - 1, Y(Math.max(a, b) + 2), w + 2, Math.abs(a - b) * z + 2 * z); c.fillStyle = Art.COLOR[e.t]; c.fillRect(x - w / 2, Y(Math.max(a, b) + 2) + 1, w, Math.abs(a - b) * z + 2 * z - 2); c.fillStyle = '#2f343c'; c.fillRect(x - w / 4, Y(Math.max(a, b) + 2) + 1, w / 2, Math.abs(a - b) * z + 2 * z - 2); if (f.items && f.items.length) { const seq = Render.pattern(f.items), pipe = Layout.def(e).k === 'pipe', sp = pipe ? 4 : Render.beltSpeed(f.mark || 1), gap = Math.max(1.4, pipe ? 3 : sp * 60 / f.rate), L = Math.abs(a - b) + 1, q = Math.max(10, 1.4 * z), off = (t * sp) % (gap * seq.length), sh = Math.floor(off / gap); for (let s = off - sh * gap, n = sh; s <= L; s += gap, n--) c.drawImage(Icon.sprite(seq[((n % seq.length) + seq.length) % seq.length], q * dpr), x - q / 2, Y(a + (b > a ? 1 : -1) * s + 1) - q / 2, q, q); } }
  }
  return { draw };
})();
