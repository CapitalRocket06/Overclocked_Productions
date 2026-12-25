// Original top-down machine drawings. Everything is in metres, with inputs at the top edge and outputs at the bottom.
const Art = (() => {
  const T = Math.PI * 2, INK = '#17191d', DARK = '#2a2e35', STEEL = '#8a949f', PALE = '#d9dde0';
  const COLOR = {
    'Smelter': '#d8622b', 'Foundry': '#a8382f', 'Constructor': '#e3a92f', 'Assembler': '#2f93a8', 'Manufacturer': '#4a6fc4', 'Refinery': '#4f8f5b', 'Packager': '#b98a4c', 'Blender': '#7f9db3', 'Converter': '#8c5cc0', 'Particle Accelerator': '#c24f86', 'Quantum Encoder': '#3a4a8c',
    'Miner Mk.1': '#9a7b4f', 'Miner Mk.2': '#9a7b4f', 'Miner Mk.3': '#9a7b4f', 'Oil Extractor': '#6b5a86', 'Water Extractor': '#3f82b8', 'Resource Well Pressurizer': '#5b8f97', 'Resource Well Extractor': '#5b8f97',
    'Biomass Burner': '#6f8f3f', 'Coal-Powered Generator': '#565c66', 'Fuel-Powered Generator': '#c77a3a', 'Nuclear Power Plant': '#8fa35a', 'Geothermal Generator': '#b5643f', 'Alien Power Augmenter': '#a33a5c',
    'Conveyor Splitter': '#d98a3d', 'Smart Splitter': '#4f9ec4', 'Programmable Splitter': '#8c6cc4', 'Conveyor Merger': '#6fae6a', 'Priority Merger': '#c9a53a', 'Conveyor Lift': '#d98a3d', 'Pipe Riser': '#8a949f',
    'Pipeline Junction': '#8a949f', 'Pipeline T-Junction': '#8a949f', 'Valve': '#c24f4a', 'Pipeline Pump Mk.1': '#d98a3d', 'Pipeline Pump Mk.2': '#4f9ec4',
    'Storage Container': '#c98a45', 'Industrial Storage Container': '#5f7fa8', 'Fluid Buffer': '#7f9db3', 'Industrial Fluid Buffer': '#7f9db3', 'Dimensional Depot Uploader': '#7a4f9e', 'AWESOME Sink': '#d86a34',
    'Belt Entry': '#4f9ec4', 'Pipe Entry': '#4f9ec4', 'Belt Exit': '#e0913f', 'Pipe Exit': '#e0913f', 'Truck Station': '#7a8a5a', 'Fluid Truck Station': '#5a8a8a', 'Drone Port': '#6b7f9e', 'Train Station': '#a5584a', 'Freight Platform': '#8a6a55', 'Fluid Freight Platform': '#55808a', 'Empty Platform': '#6c727b',
    'Power Pole Mk.1': '#c9a53a', 'Power Pole Mk.2': '#c9a53a', 'Power Pole Mk.3': '#c9a53a', 'Power Tower': '#c9a53a', 'Power Storage': '#8fa35a', 'Power Switch': '#c24f4a', 'Priority Power Switch': '#8c6cc4'
  };
  const mix = (h, t) => { const n = parseInt(h.slice(1), 16), f = v => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  let c;                                                   // the canvas being drawn on
  const box = (x, y, w, h, f, r = .35, s = INK, lw = .16) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } };
  const cut = (x, y, w, h, k, f, s = INK, lw = .16) => { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w - k, y); c.lineTo(x + w, y + k); c.lineTo(x + w, y + h - k); c.lineTo(x + w - k, y + h); c.lineTo(x + k, y + h); c.lineTo(x, y + h - k); c.lineTo(x, y + k); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } };
  const disc = (x, y, r, f, s = INK, lw = .16) => { c.beginPath(); c.arc(x, y, r, 0, T); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } };
  const line = (pts, s, lw = .2, cap = 'butt') => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = s; c.lineWidth = lw; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); };
  const tube = (pts, col, w = .9) => { line(pts, INK, w + .3); line(pts, col, w); line(pts, 'rgba(255,255,255,.35)', w * .25); };
  const tank = (x, y, r, col) => { disc(x, y, r, col); disc(x, y, r * .78, mix('#8a949f', .15), 'rgba(0,0,0,.35)', .1); c.beginPath(); c.arc(x, y, r * .62, 3.4, 4.9); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = r * .1; c.stroke(); disc(x, y, r * .2, DARK, null); };
  const vents = (x, y, w, h, n, col = 'rgba(0,0,0,.45)') => { for (let i = 0; i < n; i++) { c.fillStyle = col; c.fillRect(x, y + i * h / n, w, h / n * .5); } };
  const stripes = (x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#e0a02f'; c.fillRect(x, y, w, h); c.strokeStyle = INK; c.lineWidth = .35; for (let i = -h; i < w + h; i += .9) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); c.stroke(); } c.restore(); };
  const glow = (x, y, r, a, b) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); };
  const spin = (x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); };
  const fan = (r, n, col) => { for (let i = 0; i < n; i++) { c.rotate(T / n); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .55, -r * .5, r, -r * .08); c.quadraticCurveTo(r * .6, r * .16, 0, 0); c.fillStyle = col; c.fill(); } };

  // Throats for each port, so inputs and outputs are visible on every machine
  function ports(d) {
    for (const p of d.ports) {
      const [x, y, a] = p.side === 'n' ? [p.at, 0, 0] : p.side === 's' ? [p.at, d.l, Math.PI] : p.side === 'e' ? [d.w, p.at, Math.PI / 2] : [0, p.at, -Math.PI / 2];
      c.save(); c.translate(x, y); c.rotate(a);
      if (p.k === 'belt') { box(-1.15, .05, 2.3, 1.25, '#3a3f47', .1); c.fillStyle = p.dir === 'in' ? '#7fc4e8' : '#f2a65a'; c.beginPath(); const s = p.dir === 'in' ? 1 : -1, m = .66; c.moveTo(-.6, m - .3 * s); c.lineTo(0, m + .35 * s); c.lineTo(.6, m - .3 * s); c.closePath(); c.fill(); }
      else { disc(0, .75, .85, '#6d7681'); disc(0, .75, .5, p.dir === 'out' ? '#f2a65a' : p.dir === 'in' ? '#7fc4e8' : '#c4ccd3', INK, .1); }
      c.restore();
    }
  }
  const slab = (d, col = '#454b54') => { cut(.08, .08, d.w - .16, d.l - .16, Math.min(.7, d.w * .12), col); };

  // Still parts of every machine. k is the machine color, d its size.
  const B = {
    'Smelter'(d, k) { cut(.4, 1.3, 4.2, 7.4, .6, k); vents(.9, 7.2, 3.2, 1.1, 3); disc(2.5, 4.6, 1.8, DARK); disc(2.5, 4.6, 1.35, '#7a2410'); disc(1.1, 2.1, .45, STEEL); disc(3.9, 2.1, .45, STEEL); },
    'Foundry'(d, k) { cut(.4, 1.2, 9.2, 7.6, .8, k); for (const x of [2.9, 7.1]) { disc(x, 3.5, 1.65, DARK); disc(x, 3.5, 1.25, '#7a2410'); } line([[2.9, 5], [2.9, 6], [5, 6.4], [7.1, 6], [7.1, 5]], INK, .8); line([[2.9, 5], [2.9, 6], [5, 6.4], [7.1, 6], [7.1, 5]], '#ff9a3c', .45); box(2.9, 6.3, 4.2, 2, DARK); vents(1, 7, 1.3, 1.3, 3); vents(7.7, 7, 1.3, 1.3, 3); },
    'Constructor'(d, k) { box(.5, 1.3, 7, 7.4, '#5b626c', .3); box(.5, 1.3, 1.3, 7.4, k, .2); box(6.2, 1.3, 1.3, 7.4, k, .2); box(2.2, 3.4, 3.6, 3.8, DARK, .2); stripes(2.2, 7.5, 3.6, .5); stripes(2.2, 2.5, 3.6, .5); for (const y of [2, 5, 8]) for (const x of [1.15, 6.85]) disc(x, y, .25, DARK, null); },
    'Assembler'(d, k) { cut(.5, 1.4, 8, 13.2, 1, k); box(1.4, 2, 6.2, 2.4, mix(k, -.35), .3); disc(4.5, 8.2, 3.05, '#5b626c'); disc(4.5, 8.2, 2.35, DARK); for (let i = 0; i < 8; i++) disc(4.5 + 2.7 * Math.cos(i * T / 8), 8.2 + 2.7 * Math.sin(i * T / 8), .16, PALE, null); box(1.4, 12, 6.2, 1.8, mix(k, .3), .3); vents(1.9, 12.3, 5.2, 1.2, 3); },
    'Manufacturer'(d, k) { cut(.5, 1.4, 17, 17.2, 1.4, k); for (const x of [3, 7, 11, 15]) { box(x - 1.3, 1.6, 2.6, 5.2, DARK, .2); for (let y = 2.2; y < 6.6; y += .9) line([[x - 1, y], [x + 1, y]], '#565d67', .2); } box(3.2, 7.6, 11.6, 7.2, '#5b626c', .5); box(4.2, 8.4, 9.6, 5.6, DARK, .3); box(1.1, 8, 1.4, 6.4, mix(k, .35)); box(15.5, 8, 1.4, 6.4, mix(k, .35)); for (const y of [9, 10.6, 12.2]) { disc(1.8, y, .3, '#8fe0a0', null); disc(16.2, y, .3, '#8fe0a0', null); } box(4.4, 15.8, 9.2, 2.1, mix(k, -.3)); vents(5, 16.1, 8, 1.5, 3); },
    'Refinery'(d, k) { cut(.4, 1.4, 9.2, 19.2, 1, mix(k, -.35)); tube([[3.2, 5], [3.2, 10], [6.9, 10]], STEEL); tube([[7, 5], [7, 15.5]], STEEL); tank(3.3, 5.2, 2.5, k); tank(7.3, 4.2, 1.7, k); tank(7.1, 9.6, 1.9, k); box(1.1, 9.6, 3.2, 8.8, k, 1.5); line([[1.7, 11.5], [3.7, 11.5]], INK, .15); line([[1.7, 16.5], [3.7, 16.5]], INK, .15); box(5.4, 13, 3.4, 5.2, '#5b626c', .3); vents(5.8, 13.6, 2.6, 1.6, 3); disc(8.4, 19.2, .7, DARK); },
    'Packager'(d, k) { cut(.4, 1, 7.2, 6, .8, k); disc(4, 4, 2.75, '#5b626c'); disc(4, 4, 2.35, DARK); stripes(1, 6.2, 6, .45); },
    'Blender'(d, k) { cut(.5, 1.4, 17, 13.2, 1.6, '#4d6072'); tube([[3, 4], [9, 8]], STEEL, 1); tube([[15, 4], [9, 8]], STEEL, 1); tank(3, 4.2, 1.9, k); tank(15, 4.2, 1.9, k); disc(9, 8, 5.5, k); disc(9, 8, 4.7, '#24323d'); for (let i = 0; i < 12; i++) disc(9 + 5.1 * Math.cos(i * T / 12), 8 + 5.1 * Math.sin(i * T / 12), .17, DARK, null); box(1.4, 10.6, 2.6, 3, mix(k, .25)); vents(1.7, 11, 2, 2, 4); box(14, 10.6, 2.6, 3, mix(k, .25)); vents(14.3, 11, 2, 2, 4); },
    'Converter'(d, k) { cut(.5, 1.3, 15, 13.4, 4, mix(k, -.4)); cut(1.8, 2.4, 12.4, 11.2, 3.4, k); disc(8, 8, 4.6, DARK); for (let i = 0; i < 6; i++) spin(8, 8, i * T / 6, () => box(4.1, -.9, 1.9, 1.8, mix(k, .4), .2)); disc(8, 8, 3.3, '#1c1430'); },
    'Particle Accelerator'(d, k) { cut(.5, 1.4, 23, 35.2, 4, '#3b4049'); c.beginPath(); c.roundRect(3.2, 4.4, 17.6, 29.2, 8.8); c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = k; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = '#241a2c'; c.lineWidth = 1.5; c.stroke(); for (const [x, y, a] of [[3.2, 13, 0], [3.2, 19, 0], [3.2, 25, 0], [20.8, 13, 0], [20.8, 19, 0], [20.8, 25, 0], [12, 4.4, 1], [12, 33.6, 1]]) spin(x, y, a * T / 4, () => { box(-2.6, -1.1, 5.2, 2.2, PALE, .3); box(-.7, -1.1, 1.4, 2.2, mix(k, .2), .1); }); box(7.6, 12.6, 8.8, 12.8, '#5b626c', .6); box(8.6, 13.6, 6.8, 6.8, DARK, .4); vents(8.8, 21.4, 6.4, 3, 4); tube([[12, 25.4], [12, 31]], STEEL, 1.1); tube([[12, 7], [12, 12.6]], STEEL, 1.1); },
    'Quantum Encoder'(d, k) { cut(.5, 1.4, 21, 47.2, 2.6, k); box(8.2, 3, 5.6, 44, '#141829', 2.6); for (const y of [8, 17, 33, 42]) { box(6.4, y - 1.6, 9.2, 3.2, PALE, .6); box(8.6, y - .9, 4.8, 1.8, mix(k, .2), .3); } cut(4.6, 20, 12.8, 10, 2.4, mix(k, .25)); box(7.4, 21.6, 7.2, 6.8, DARK, .5); for (const y of [12.5, 25, 37.5]) for (const x of [3.4, 18.6]) { disc(x, y, 1.9, '#5b626c'); disc(x, y, 1.5, DARK); } for (const y of [5, 45]) for (const x of [1.8, 16.6]) { box(x, y - 1.4, 3.6, 2.8, mix(k, .4)); vents(x + .4, y - .9, 2.8, 1.9, 3); } },
    miner(d, k, n) { cut(.4, .5, 5.2, 12.2, .8, k); box(1.6, 7, 2.8, 6, DARK, .2); for (let y = 7.6; y < 12.8; y += .8) line([[1.9, y], [4.1, y]], '#565d67', .18); disc(3, 3.7, 2.5, '#5b626c'); disc(3, 3.7, 2, '#3b2c1c'); for (let i = 0; i < n; i++) { box(.7, 7.4 + i * 1.5, .7, 1, '#f2a65a', .1); box(4.6, 7.4 + i * 1.5, .7, 1, '#f2a65a', .1); } },
    'Oil Extractor'(d, k) { cut(.4, .6, 7.2, 12.2, .9, '#4b505a'); disc(4, 3, 1.9, DARK); disc(4, 3, 1.3, '#15101c'); box(1.1, 8.2, 5.8, 3.6, k, .4); vents(1.6, 8.8, 1.8, 2.4, 4); disc(5.4, 10, 1.1, STEEL); },
    'Water Extractor'(d, k) { for (const x of [.4, 15.6]) for (const y of [.4, 15.1]) box(x, y, 4, 4, mix(k, .3), 1.4); for (const p of [[[3, 3], [17, 16.5]], [[17, 3], [3, 16.5]]]) { line(p, INK, 1.7); line(p, STEEL, 1.3); } disc(10, 9.75, 6.8, k); disc(10, 9.75, 5.8, '#123248'); box(8.6, 15, 2.8, 4, STEEL, .3); },
    'Resource Well Pressurizer'(d, k) { cut(.5, .5, 19, 19, 5, '#454b54'); for (let i = 0; i < 6; i++) spin(10, 10, i * T / 6, () => box(5.6, -1.2, 3.2, 2.4, STEEL, .4)); disc(10, 10, 6.2, k); disc(10, 10, 4.8, DARK); },
    'Resource Well Extractor'(d, k) { disc(2, 2, 1.75, '#454b54'); disc(2, 2, 1.3, k); disc(2, 2, .7, DARK); },
    'Biomass Burner'(d, k) { cut(.4, .8, 7.2, 6.8, 1.2, k); disc(4, 4.4, 2.6, DARK); disc(4, 4.4, 2, '#5a2410'); box(5.9, 6, 1.2, 1.2, STEEL, .6); vents(1, 6.6, 3, .7, 2); },
    'Coal-Powered Generator'(d, k) { cut(.4, 1.3, 9.2, 24, 1, k); box(1.2, 2, 4, 5, DARK, .3); for (const [x, y] of [[2, 3.1], [3.3, 2.9], [4.3, 3.8], [2.5, 4.4], [3.9, 5.1], [2.2, 5.8], [3.3, 6]]) disc(x, y, .55, '#1b1c20', '#4a4e57', .1); box(1.6, 8, 6.8, 9, '#77808b', 2.6); for (const y of [10, 12.5, 15]) line([[1.6, y], [8.4, y]], INK, .18); disc(5, 21, 3, '#8a949f'); disc(5, 21, 2.5, DARK); disc(7.6, 4.6, 1.5, STEEL); disc(7.6, 4.6, 1, '#17191d'); },
    'Fuel-Powered Generator'(d, k) { cut(.5, 1, 19, 18, 1.8, '#4b505a'); box(3, 3, 14, 9.4, k, .6); for (let i = 0; i < 4; i++) { box(4 + i * 3.2, 3.8, 2.4, 3.2, DARK, .3); box(4 + i * 3.2, 8.2, 2.4, 3.2, DARK, .3); } disc(6.4, 15.6, 2.5, STEEL); disc(6.4, 15.6, 2, DARK); disc(13.6, 15.6, 2.5, STEEL); disc(13.6, 15.6, 2, DARK); box(9, 13.4, 2, 4.6, k); },
    'Nuclear Power Plant'(d, k) { cut(.5, 1.4, 35, 40.6, 3, '#565c55'); for (const x of [9.4, 26.6]) { disc(x, 31, 7.8, PALE); disc(x, 31, 6.2, '#9aa19c'); disc(x, 31, 4.6, '#3a3f3c'); } disc(18, 12.6, 8.4, '#c5ccc2'); disc(18, 12.6, 6.8, k); disc(18, 12.6, 4, DARK); for (const x of [3, 28]) { box(x, 5, 5, 13, '#77807a', .5); vents(x + .8, 6, 3.4, 11, 9); } stripes(12, 21.8, 12, .9); },
    'Geothermal Generator'(d, k) { cut(.5, .5, 18, 19, 4, '#454b54'); disc(9.5, 10, 7, k); disc(9.5, 10, 5.8, '#2b1610'); for (let i = 0; i < 4; i++) spin(9.5, 10, i * T / 4 + T / 8, () => box(6.6, -1, 2.6, 2, STEEL)); },
    'Alien Power Augmenter'(d, k) { cut(.6, .6, 26.8, 26.8, 7, '#3b3440'); disc(14, 14, 10, '#1d1522'); c.save(); c.translate(14, 14); for (const [w, s] of [[4.4, INK], [3.8, k], [1, '#ff9b7a']]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(5, -9, 12, -3, 7.6, 2.6); c.bezierCurveTo(4, 6.6, 1.6, 2, 0, 0); c.bezierCurveTo(-1.6, -2, -4, -6.6, -7.6, -2.6); c.bezierCurveTo(-12, 3, -5, 9, 0, 0); c.strokeStyle = s; c.lineWidth = w; c.stroke(); } c.restore(); },
    split(d, k, n) { cut(.15, .15, 3.7, 3.7, .7, k); disc(2, 2, 1.15, DARK); line([[2, 3.1], [2, 1.2]], 'rgba(255,255,255,0)', .1); for (const a of [0, 1, -1]) spin(2, 2, a * T / 4, () => { c.fillStyle = PALE; c.beginPath(); c.moveTo(-.42, .55); c.lineTo(0, 1.05); c.lineTo(.42, .55); c.fill(); }); if (n) { spin(2, 2, T / 8, () => box(-.38, -.38, .76, .76, n === 1 ? '#bfe6fa' : '#e2ccff', .05, null)); } else disc(2, 2, .25, PALE, null); },
    merge(d, k, n) { cut(.15, .15, 3.7, 3.7, .7, k); disc(2, 2, 1.15, DARK); for (const a of [2, 1, -1]) spin(2, 2, a * T / 4, () => { c.fillStyle = PALE; c.beginPath(); c.moveTo(-.4, 1.02); c.lineTo(0, .5); c.lineTo(.4, 1.02); c.fill(); }); if (n) { c.fillStyle = '#ffe07a'; c.fillRect(1.6, 1.75, .8, .5); } else disc(2, 2, .25, PALE, null); },
    junction(d, k) { const cx = 2, cy = 2; tube([[cx, 0], [cx, 4]], k, 1.3); tube([[d.w === 3 ? cx : 0, cy], [d.w, cy]], k, 1.3); disc(cx, cy, 1.05, mix(k, .2)); disc(cx, cy, .45, DARK); },
    Valve(d, k) { tube([[1, 0], [1, 2]], STEEL, 1.1); disc(1, 1, .75, k); line([[.5, 1], [1.5, 1]], PALE, .2); line([[1, .5], [1, 1.5]], PALE, .2); },
    pump(d, k, n) { tube([[1, 0], [1, d.l]], STEEL, 1.1); box(.15, .9, 1.7, d.l - 1.8, k, .3); c.fillStyle = PALE; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(.55, 1.35 + i * .7); c.lineTo(1.45, 1.35 + i * .7); c.lineTo(1, 1.95 + i * .7); c.fill(); } },
    crate(d, k) { box(.3, .9, d.w - .6, d.l - 1.8, k, .3); const n = Math.round(d.l / 1.1); for (let i = 1; i < n; i++) line([[.5, .9 + i * (d.l - 1.8) / n], [d.w - .5, .9 + i * (d.l - 1.8) / n]], 'rgba(0,0,0,.28)', .22); line([[d.w / 2, .9], [d.w / 2, d.l - .9]], 'rgba(255,255,255,.25)', .25); },
    buffer(d, k) { slab(d); tank(d.w / 2, d.l / 2, d.w * .42, k); },
    'Dimensional Depot Uploader'(d, k) { cut(.3, 1, 4.4, 8.4, .8, k); disc(2.5, 6, 1.8, '#1d1522'); },
    'AWESOME Sink'(d, k) { cut(.4, .8, 15.2, 11.8, 1.6, k); stripes(2, 10.9, 12, .8); disc(8, 6, 4.6, '#5b626c'); disc(8, 6, 3.9, DARK); disc(8, 6, 1.4, '#0c0d0f'); box(1.2, 3, 1.7, 6, mix(k, .35)); box(13.1, 3, 1.7, 6, mix(k, .35)); },
    entry(d, k) { cut(.1, .1, 3.8, 3.8, .9, k); cut(.6, .6, 2.8, 2.8, .6, DARK, null); },
    station(d, k) { cut(.2, .2, d.w - .4, d.l - .4, 1.2, '#4b505a'); box(1.4, 2, d.w - 2.8, d.l - 4, k, .5); line([[d.w / 2, 3], [d.w / 2, d.l - 3]], 'rgba(255,255,255,.5)', .3); stripes(1.4, 2, d.w - 2.8, .8); stripes(1.4, d.l - 2.8, d.w - 2.8, .8); },
    'Drone Port'(d, k) { cut(.4, .4, 23.2, 23.2, 5, '#4b505a'); disc(12, 12, 8.4, k); disc(12, 12, 7.2, DARK); line([[9, 8], [9, 16]], PALE, 1); line([[15, 8], [15, 16]], PALE, 1); line([[9, 12], [15, 12]], PALE, 1); },
    train(d, k) { box(.3, .3, d.w - .6, d.l - .6, '#4b505a', .5); box(1, 1.4, d.w - 2, 4, k, .3); for (let x = 1.4; x < d.w - 1; x += 1.6) line([[x, 8], [x, 14]], '#6b5640', .6); for (const y of [9.4, 12.6]) line([[.4, y], [d.w - .4, y]], '#c4ccd3', .35); },
    pole(d, k, n) { disc(.5, .5, .46, '#5b626c', INK, .08); disc(.5, .5, .24, k, null); },
    'Power Tower'(d, k) { box(.4, .4, 13.2, 11.2, null, .2, k, .5); line([[.5, .5], [13.5, 11.5]], k, .4); line([[13.5, .5], [.5, 11.5]], k, .4); disc(7, 6, 1.4, k); },
    'Power Storage'(d, k) { cut(.2, .2, 5.6, 5.6, .8, '#4b505a'); for (const x of [1, 2.6, 4.2]) box(x - .35, 1, 1.2, 4, k, .3); },
    switchbox(d, k) { cut(.1, .1, 1.8, d.l - .2, .3, '#5b626c'); box(.6, .2 * d.l, .8, .6 * d.l, k, .15); }
  };
  const pick = { 'Miner Mk.1': ['miner', 1], 'Miner Mk.2': ['miner', 2], 'Miner Mk.3': ['miner', 3], 'Conveyor Splitter': ['split', 0], 'Smart Splitter': ['split', 1], 'Programmable Splitter': ['split', 2], 'Conveyor Merger': ['merge', 0], 'Priority Merger': ['merge', 1], 'Pipeline Junction': ['junction'], 'Pipeline T-Junction': ['junction'], 'Pipeline Pump Mk.1': ['pump', 1], 'Pipeline Pump Mk.2': ['pump', 2], 'Storage Container': ['crate'], 'Industrial Storage Container': ['crate'], 'Fluid Buffer': ['buffer'], 'Industrial Fluid Buffer': ['buffer'], 'Belt Entry': ['entry'], 'Belt Exit': ['entry'], 'Pipe Entry': ['entry'], 'Pipe Exit': ['entry'], 'Truck Station': ['station'], 'Fluid Truck Station': ['station'], 'Train Station': ['train'], 'Freight Platform': ['train'], 'Fluid Freight Platform': ['train'], 'Empty Platform': ['train'], 'Power Pole Mk.1': ['pole', 1], 'Power Pole Mk.2': ['pole', 2], 'Power Pole Mk.3': ['pole', 3], 'Power Switch': ['switchbox'], 'Priority Power Switch': ['switchbox'] };

  // Moving parts, only drawn while the simulation runs. t = seconds of running time
  const swing = (t, s = 1) => (1 - Math.cos(t * T * s)) / 2;
  const M = {
    'Smelter'(t) { glow(2.5, 4.6, 1.7 + .12 * Math.sin(t * 7), '#ffe9a0', '#ff7a1f'); },
    'Foundry'(t) { glow(2.9, 3.5, 1.55 + .1 * Math.sin(t * 6), '#ffe9a0', '#ff6a1f'); glow(7.1, 3.5, 1.55 + .1 * Math.sin(t * 6 + 2), '#ffe9a0', '#ff6a1f'); disc(3.1 + 3.8 * ((t * .5) % 1), 6.2, .2, '#fff1b8', null); },
    'Constructor'(t) { const y = 2.9 + 3.2 * swing(t, .8); box(1.5, y, 5, 1.1, PALE, .2); box(3.2, y + .2, 1.6, .7, '#e3a92f', .1); },
    'Assembler'(t) { const a = Math.sin(t * 2.2) * .55; for (const s of [1, -1]) { c.save(); c.translate(4.5 + s * 3.4, 8.2); c.rotate(s > 0 ? Math.PI + a : a); line([[0, 0], [2.3, 0]], INK, .85); line([[0, 0], [2.3, 0]], PALE, .55); disc(0, 0, .6, '#f2a65a'); box(2.1, -.4, .5, .8, STEEL, .1); c.restore(); } },
    'Manufacturer'(t) { const x = 5 + 8 * swing(t, .22); box(x - .5, 7.8, 1, 6.8, PALE, .2); box(x - .9, 8.8 + 3.6 * swing(t, .61), 1.8, 1.3, '#f2a65a', .2); for (const px of [3, 7, 11, 15]) { const y = 2 + ((t * 1.6 + px) % 4.2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(px - .5, y, 1, .5); } },
    'Refinery'(t) { glow(8.4, 19.2, .95 + .15 * Math.sin(t * 9), '#fff0b0', '#ff8a2a'); for (const [x, y, r] of [[3.3, 5.2, 1.5], [7.1, 9.6, 1.1]]) spin(x, y, t * .8, () => { c.fillStyle = 'rgba(20,30,24,.55)'; fan(r, 3, 'rgba(20,30,24,.55)'); }); },
    'Packager'(t) { spin(4, 4, t * .9, () => { for (let i = 0; i < 6; i++) { c.rotate(T / 6); box(1.25, -.42, .85, .84, i % 2 ? '#e8d3a8' : '#f2a65a', .15, INK, .1); } }); },
    'Blender'(t) { glow(9, 8, 4.6, 'rgba(150,220,245,.55)', 'rgba(70,140,175,.35)'); spin(9, 8, t * 2.2, () => fan(4.3, 4, 'rgba(225,238,245,.9)')); },
    'Converter'(t) { glow(8, 8, 3.2 + .25 * Math.sin(t * 4), '#f3dcff', '#9a4fe0'); spin(8, 8, t * .7, () => { for (let i = 0; i < 6; i++) { c.rotate(T / 6); box(3.3, -.35, .9, .7, '#e6c9ff', .1, null); } }); },
    'Particle Accelerator'(t) { const per = 2 * 11.6 + T * 8.8 / 1; for (let i = 0; i < 3; i++) { const s = ((t * 26 + i * per / 3) % per), [x, y] = ring(s, 3.2, 4.4, 17.6, 29.2, 8.8); glow(x, y, 1.6, '#fff', '#ff7ac0'); } },
    'Quantum Encoder'(t) { for (let i = 0; i < 4; i++) { const y = 4 + ((t * 9 + i * 10.5) % 42); if (y < 20.4 || y > 28.6) glow(11, y, 1.9, '#fff', '#5fd8ff'); } for (const y of [12.5, 25, 37.5]) for (const x of [3.4, 18.6]) spin(x, y, t * 5, () => fan(1.4, 3, PALE)); },
    miner(t) { spin(3, 3.7, t * 4, () => { for (let i = 0; i < 3; i++) { c.rotate(T / 3); box(-.35, -1.85, .7, 1.7, PALE, .2, INK, .1); } }); disc(3, 3.7, .55, '#f2a65a'); },
    'Oil Extractor'(t) { const s = Math.sin(t * 2.4) * .8; line([[4, 3 + s * .3], [4, 9 + s]], INK, 1.2); line([[4, 3 + s * .3], [4, 9 + s]], '#e0a02f', .8); disc(4, 3 + s * .3, .8, PALE); },
    'Water Extractor'(t) { spin(10, 9.75, t * 1.6, () => fan(5.4, 5, 'rgba(190,226,246,.9)')); disc(10, 9.75, .9, PALE); },
    'Resource Well Pressurizer'(t) { spin(10, 10, t * 2, () => fan(4.5, 6, PALE)); }, 'Resource Well Extractor'(t) { glow(2, 2, .8 + .15 * Math.sin(t * 4), '#fff', '#8fd0d8'); },
    'Biomass Burner'(t) { glow(4, 4.4, 2.2 + .2 * Math.sin(t * 8), '#ffe9a0', '#ff7a1f'); },
    'Coal-Powered Generator'(t) { spin(5, 21, t * 4, () => fan(2.3, 5, PALE)); disc(7.6, 4.6, .4 + .5 * ((t * .6) % 1), `rgba(210,214,220,${.5 - .45 * ((t * .6) % 1)})`, null); },
    'Fuel-Powered Generator'(t) { for (let i = 0; i < 4; i++) { box(4.3 + i * 3.2, 4.1 + 1.2 * swing(t + i * .25, 1.2), 1.8, 1.3, PALE, .2); box(4.3 + i * 3.2, 9.7 - 1.2 * swing(t + i * .25 + .5, 1.2), 1.8, 1.3, PALE, .2); } spin(6.4, 15.6, t * 5, () => fan(1.8, 4, PALE)); spin(13.6, 15.6, -t * 5, () => fan(1.8, 4, PALE)); },
    'Nuclear Power Plant'(t) { glow(18, 12.6, 3.8 + .3 * Math.sin(t * 3), '#eaffb8', '#8fd04a'); for (const x of [9.4, 26.6]) for (let i = 0; i < 3; i++) { const p = (t * .3 + i / 3) % 1; disc(x, 31, 1 + 3.4 * p, `rgba(255,255,255,${.34 * (1 - p)})`, null); } },
    'Geothermal Generator'(t) { glow(9.5, 10, 5.6, '#ffd28a', 'rgba(230,90,40,.6)'); spin(9.5, 10, t * 1.5, () => fan(5.2, 4, PALE)); }, 'Alien Power Augmenter'(t) { glow(14, 14, 4 + .8 * Math.sin(t * 2), '#ffe0d0', 'rgba(200,60,80,.5)'); },
    'Dimensional Depot Uploader'(t) { spin(2.5, 6, t * 1.5, () => { for (let i = 0; i < 3; i++) { c.rotate(T / 3); disc(1.1, 0, .3, '#e2a8ff', null); } }); },
    'AWESOME Sink'(t) { spin(8, 6, t * 2.4, () => { for (let i = 0; i < 5; i++) { c.rotate(T / 5); box(1.6, -.5, 2.1, 1, '#c4ccd3', .15, INK, .12); } }); }
  };
  function ring(s, x, y, w, h, r) { // a point running round a rounded rectangle
    const st = h - 2 * r, arc = Math.PI * r, sw = w - 2 * r; if (s < st) return [x + w, y + r + s]; s -= st;
    if (s < arc) { const a = s / r; return [x + w / 2 + r * Math.cos(a) + (sw ? 0 : 0), y + h - r + r * Math.sin(a)]; } s -= arc; if (s < st) return [x, y + h - r - s]; s -= st; const a = Math.PI + s / r; return [x + w / 2 + r * Math.cos(a), y + r + r * Math.sin(a)];
  }

  // A symbol for each machine's job, in a 10 x 10 box
  const SYM = {
    'Smelter': 'M5 1C8 4 8.5 5.5 7.6 7.6A3 3 0 0 1 2.4 7.6C1.8 6 2.6 5 3.4 4.2 3.8 5 4.6 5 5 1', 'Foundry': 'M2 2h6l-1 4H3zM5 6v1.5M2 9h6', 'Constructor': 'M5 1v5M3 4l2 2 2-2M1.5 8.7h7', 'Assembler': 'M1 5h2.6M9 5H6.4M3.6 3v4h2.8V3z', 'Manufacturer': 'M1.5 1v3M4 1v3M6.3 1v3M8.6 1v3M1.5 4h7.1L5 6.5V9', 'Refinery': 'M4 1h2M4.4 1v3L1.8 9h6.4L5.6 4V1M3 7h4', 'Packager': 'M1.5 3L5 1l3.5 2v4.2L5 9 1.500 7.200zM1.5 3L5 5l3.500-2M5 5v4', 'Blender': 'M5 5C5 2 8.500 2 8.500 5S5 9 3 7.500M5 5c0 3-3.500 3-3.500 0S5 1 7 2.500', 'Converter': 'M1.500 3.500h6L6 2M8.500 6.500h-6L4 8', 'Particle Accelerator': 'M5 1a4 4 0 1 0 .01 0M5 4.200a.8.8 0 1 0 .01 0M8 2.200l1-1', 'Quantum Encoder': 'M.8 5c1.400-5 2.800-5 4.200 0s2.800 5 4.200 0M5 1v8',
    extractor: 'M5 1v6M2.500 5L5 9l2.500-4M2 1h6', generator: 'M5.800 .8L2.200 5.600h2.600L4.200 9.200 7.800 4.400H5.200z'
  };
  // Where the picture of the item being made goes: [x, y, size] in metres
  const SPOT = { 'Smelter': [2.5, 7.6, 2.2], 'Foundry': [5, 7.3, 2.6], 'Constructor': [4, 5.3, 3.2], 'Assembler': [4.5, 8.2, 3.4], 'Manufacturer': [9, 11.2, 5], 'Refinery': [2.7, 14, 3], 'Packager': [4, 4, 2.4], 'Blender': [9, 8, 4.4], 'Converter': [8, 8, 4.4], 'Particle Accelerator': [12, 17, 6], 'Quantum Encoder': [11, 25, 6.4], 'Miner Mk.1': [3, 9.8, 2.4], 'Miner Mk.2': [3, 9.8, 2.4], 'Miner Mk.3': [3, 9.8, 2.4], 'Oil Extractor': [4, 6.1, 2.6], 'Water Extractor': [10, 9.75, 4], 'Resource Well Extractor': [2, 2, 1.5], 'Biomass Burner': [4, 4.4, 2.6], 'Coal-Powered Generator': [5, 12.5, 4], 'Fuel-Powered Generator': [10, 7.6, 4], 'Nuclear Power Plant': [18, 12.6, 6], 'Belt Entry': [2, 2, 2.5], 'Belt Exit': [2, 2, 2.5], 'Pipe Entry': [2, 2, 2.5], 'Pipe Exit': [2, 2, 2.5], 'Storage Container': [2.5, 5.5, 3], 'Industrial Storage Container': [5, 5.5, 4], 'Fluid Buffer': [3, 3, 2.6], 'Industrial Fluid Buffer': [7, 7, 5] };

  function body(ctx, type) {
    const d = DATA.defs[type], k = COLOR[type] || STEEL, [fn, n] = B[type] ? [type, 0] : pick[type] || []; c = ctx;
    c.save(); if (!/entry|split|merge|junction|pump|Valve|pole/.test(fn) && type !== 'Water Extractor' && type !== 'Power Tower') slab(d);
    if (fn) B[fn](d, k, n); if (!/entry|junction|pump|Valve/.test(fn)) ports(d);
    if (fn === 'entry') { const s = type.endsWith('Entry') ? 1 : -1; c.fillStyle = PALE; c.beginPath(); c.moveTo(1.4, s > 0 ? 3.35 : .15); c.lineTo(2.6, s > 0 ? 3.35 : .15); c.lineTo(2, (s > 0 ? 3.35 : .15) + .5); c.fill(); }
    c.restore();
  }
  const move = (ctx, type, t) => { const f = M[type] || (/^Miner/.test(type) ? M.miner : null); if (f) { c = ctx; f(t); } };
  const symbol = type => SYM[type] || (/^Miner|Extractor|Pressurizer/.test(type) ? SYM.extractor : /Generator|Burner|Plant|Augmenter/.test(type) ? SYM.generator : null);

  // Finished drawings are kept at a few sizes, so a frame only has to copy them
  const cache = new Map(), LEVELS = [4, 8, 16, 32];
  function sprite(type, ppm) {
    const s = LEVELS.find(l => l >= ppm * .8) || 32, key = type + s; let v = cache.get(key);
    if (!v) { const d = DATA.defs[type]; v = document.createElement('canvas'); v.width = Math.ceil(d.w * s); v.height = Math.ceil(d.l * s); const x = v.getContext('2d'); x.scale(s, s); body(x, type); cache.set(key, v); }
    return v;
  }
  return { COLOR, body, move, sprite, SPOT, symbol, mix, moves: type => !!(M[type] || /^Miner/.test(type)) };
})();
