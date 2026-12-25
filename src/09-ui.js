const UI = (() => {
  const $ = id => document.getElementById(id), actions = {}, inputs = {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n, d = 3) => { if (Math.abs(n) >= 1000) d = Math.min(d, 1); const v = Number(n.toFixed(d)); return (v === 0 && n > 0 ? Number(n.toPrecision(2)) : v).toLocaleString('en-US', { maximumFractionDigits: 6 }); };
  const mw = n => n >= 10000 ? `${fmt(n / 1000, 2)} GW` : `${fmt(n, 1)} MW`;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVG = { plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5', moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10', play: 'M7 4l13 8-13 8z', pause: 'M7 5v14M17 5v14', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', full: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', select: 'M6 3l13 9-6 1.5L10 20z', floor: 'M4 4h16v16H4zM12 4v16M4 12h16', belt: 'M3 8h18M3 16h18M7 12h9M13 9l3 3-3 3', pipe: 'M3 9h9v9M3 15h3v3M4 18h10M12 9V6h9M18 6v6h3', lift: 'M12 20V4M7 9l5-5 5 5M4 20h16', rotate: 'M19 12a7 7 0 1 1-2-5M19 3v5h-5', copy: 'M8 8h12v12H8zM4 16V4h12', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', side: 'M3 6h18M3 13h18M3 20h18M8 6v7M16 13v7', warn: 'M12 4l9 16H3zM12 10v5M12 17.5v.5', share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', menu: 'M4 6h16M4 12h16M4 18h16', edit: 'M4 20l1-5L16 4l4 4L9 19z' };
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[n]}"/></svg>`;
  const select = (a, x, opts, cur, label) => `<select data-i="${a}" data-x="${esc(x)}" data-fk="${a}:${esc(x)}" ${label ? `aria-label="${esc(label)}"` : ''}>${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;

  // ---- Update only what changed, so typing, sliders and scrolling are never interrupted ----
  function morph(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
  function kids(a, b) {
    const want = [...b.childNodes]; let i = 0;
    for (const n of want) {
      let o = a.childNodes[i]; const key = n.dataset && n.dataset.k;
      if (key) { let q = o; while (q && !(q.dataset && q.dataset.k === key)) q = q.nextSibling; if (q && q !== o) { a.insertBefore(q, o); o = q; } }
      if (!o) a.appendChild(n); else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.dataset && o.dataset.k) !== key) { if (key || (o.dataset && o.dataset.k)) a.insertBefore(n, o); else a.replaceChild(n, o); } else if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; } else same(o, n);
      i++;
    }
    while (a.childNodes.length > i) a.lastChild.remove();
  }
  function same(o, n) {
    if (o.dataset && 'ad' in o.dataset) return;                        // ad positions are managed separately
    for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    kids(o, n);
    if (o.nodeName === 'INPUT') { if (/radio|checkbox/.test(o.type)) o.checked = n.hasAttribute('checked'); else if (o !== document.activeElement || o.type === 'range') o.value = n.getAttribute('value') ?? ''; }
    if (o.nodeName === 'SELECT') { const s = n.querySelector('option[selected]'); if (s) o.value = s.getAttribute('value'); }
  }

  // ---- Clicks and typing are routed by name: data-a = action, data-i = input ----
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!$('pop').hidden && !e.target.closest('#pop') && !(b && b === popAnchor)) closePop();
    if (b && !b.disabled && actions[b.dataset.a]) actions[b.dataset.a](b, e);
  });
  const typed = e => {
    const el = e.target.closest('[data-i]'); if (!el || !inputs[el.dataset.i]) return;
    if (e.type === 'input' && (el.nodeName === 'SELECT' || /radio|checkbox/.test(el.type))) return;
    if (e.type === 'change' && !(el.nodeName === 'SELECT' || /radio|checkbox/.test(el.type) || el.classList.contains('num') || el.dataset.late)) return;
    if (el.classList.contains('num')) { const v = parseFloat(el.value.replace(',', '.')); if (e.type === 'change') { if (isNaN(v)) el.value = el.defaultValue; return void render(); } if (!isNaN(v) && v >= 0) inputs[el.dataset.i](el, v); return; }
    inputs[el.dataset.i](el, el.type === 'range' ? +el.value : el.value);
  };
  document.addEventListener('input', typed); document.addEventListener('change', typed);
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-a]')) { e.preventDefault(); actions[e.target.dataset.a](e.target); }
    if (e.key === 'Escape' && !$('pop').hidden) { e.preventDefault(); e.stopPropagation(); closePop(true); return; }
    if (!$('pop').hidden && /^Arrow(Up|Down)$/.test(e.key)) { const o = [...$('pop').querySelectorAll('.opt:not(:disabled)')], i = o.indexOf(document.activeElement); if (o.length) { e.preventDefault(); o[(i + (e.key === 'ArrowDown' ? 1 : -1) + o.length) % o.length].focus(); } return; }
    const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.nodeName) && !/range|checkbox|radio/.test(e.target.type || '');
    if (!typing && (e.ctrlKey || e.metaKey) && !$('dlg').open) { const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); e.shiftKey ? State.redo() : State.undo(); return; } if (k === 'y') { e.preventDefault(); State.redo(); return; } }
    if (!typing && view === 'layout' && typeof Editor !== 'undefined' && !$('dlg').open) Editor.key(e);
  });

  // ---- Pop-up, dialog, messages ----
  let popAnchor = null;
  function popover(anchor, html, focus) {
    const p = $('pop'); popAnchor = anchor; p.innerHTML = html; p.hidden = false; p.style.minWidth = Math.max(230, anchor.offsetWidth) + 'px'; p.setAttribute('role', 'dialog');
    const host = anchor.closest('dialog') || document.body; host.append(p);
    const r = anchor.getBoundingClientRect(), h = p.offsetHeight, w = p.offsetWidth, off = host === document.body ? [scrollX, scrollY] : [host.scrollLeft - host.getBoundingClientRect().left, host.scrollTop - host.getBoundingClientRect().top];
    const below = innerHeight - r.bottom, top = below >= h + 8 || below > r.top ? r.bottom + 4 : Math.max(4, r.top - h - 4);
    p.style.maxHeight = Math.min(440, top > r.top ? innerHeight - top - 8 : r.top - 8) + 'px';
    p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + off[0] + 'px'; p.style.top = top + off[1] + 'px';
    const f = focus ? p.querySelector(focus) : p.querySelector('[aria-checked=true]') || p.querySelector('.opt'); if (f) { f.focus({ preventScroll: true }); if (!focus) f.scrollIntoView({ block: 'nearest' }); }
  }
  function closePop(back) { const p = $('pop'); if (p.hidden) return; p.hidden = true; p.innerHTML = ''; if (back && popAnchor && popAnchor.isConnected) popAnchor.focus(); popAnchor = null; }
  function dialog(title, html) { closePop(); const d = $('dlg'); d.innerHTML = `<div class="dlg-h"><h2 class="grow">${esc(title)}</h2><button class="btn sq bare" data-a="dlg-close" aria-label="Close">${icon('x')}</button></div><div class="dlg-b">${html}</div>`; d.setAttribute('aria-label', title); if (!d.open) d.showModal(); d.scrollTop = 0; }
  function closeDialog() { closePop(); if ($('dlg').open) $('dlg').close(); }
  actions['dlg-close'] = closeDialog;
  function toast(text, kind = '') { const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = text; $('toasts').append(t); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => t.remove(), 2600 + text.length * 45); }
  let onConfirm = null;
  function confirm(title, text, yes, fn) { onConfirm = fn; dialog(title, `<p>${esc(text)}</p><div class="row"><button class="btn pri" data-a="yes">${esc(yes)}</button><button class="btn" data-a="dlg-close">Cancel</button></div>`); }
  actions.yes = () => { const f = onConfirm; onConfirm = null; closeDialog(); if (f) f(); };

  // ---- Search for an item by name ----
  const names = Object.values(DATA.items).sort((a, b) => a.name.localeCompare(b.name));
  function search(q, all) {
    q = q.trim().toLowerCase(); const words = q.split(/\s+/);
    return names.filter(i => (all || (i.kind !== 'handmade' && !i.buildOnly)) && words.every(w => i.name.toLowerCase().includes(w))).sort((a, b) => q ? (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) : 0);
  }
  let picker = null;
  function pickItem(anchor, o) {
    picker = o; popover(anchor, `<div class="pop-h"><input class="in" style="width:100%" type="search" placeholder="${o.hint || 'Search items'}" aria-label="Search items" data-i="pick-q" data-x="" autocomplete="off"></div><div id="picklist">${pickList('')}</div>`, 'input');
    $('pop').querySelector('input').addEventListener('keydown', e => { if (e.key === 'Enter') { const f = $('picklist').querySelector('.opt'); if (f) f.click(); } });
  }
  const pickList = q => { let l = search(q).filter(i => !picker.filter || picker.filter(i)); const hand = q && !picker.filter ? names.filter(i => i.kind === 'handmade' && i.name.toLowerCase().includes(q.toLowerCase())) : []; return (picker.extra && !q ? picker.extra.map(([v, t]) => `<button class="opt" data-a="pick" data-x="${esc(v)}"><span></span><span>${esc(t)}</span></button>`).join('') : '') + l.map((i, n) => `<button class="opt ${q && !n ? 'hi' : ''}" data-a="pick" data-x="${esc(i.name)}">${Icon.img(i.name, 20)}<span>${esc(i.name)}</span></button>`).join('') + hand.map(i => `<button class="opt" disabled>${Icon.img(i.name, 20)}<span>${esc(i.name)}<br><small>Hand-made only</small></span></button>`).join('') || '<p style="padding:8px">No item has that name.</p>'; };
  inputs['pick-q'] = e => { $('picklist').innerHTML = pickList(e.value); };
  actions.pick = b => { const p = picker, x = b.dataset.x; closePop(true); p.onPick(x); };

  // ---- Page frame ----
  let view = null;
  const views = () => [['calc', 'Calculator'], ...(typeof Editor !== 'undefined' ? [['layout', 'Layout']] : []), ...(typeof Costs !== 'undefined' ? [['cost', 'Build cost']] : [])];
  function header() {
    const p = State.plan, ro = State.readOnly, X = typeof Files !== 'undefined';
    return `<div class="logo"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 1h16l7 7v16l-7 7H8l-7-7V8z" fill="var(--accent)"/><path d="M23.5 22.5a10 10 0 1 0-15 0" fill="none" stroke="#1E2126" stroke-width="3.6"/><path d="M16 18l7-9" stroke="#1E2126" stroke-width="3.4" stroke-linecap="round"/><path d="M12 26h8" stroke="#1E2126" stroke-width="3"/></svg><span>${esc(CONFIG.siteName)}</span></div>
    <nav class="tabs" aria-label="Main">${views().map(([k, t]) => `<button data-a="view" data-x="${k}" ${view === k ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>
    <span class="right row wrap" style="gap:4px"><input class="planname" value="${esc(p.name)}" data-i="planname" data-x="" aria-label="Name of this factory" maxlength="80" ${ro ? 'readonly' : ''}>
    <button class="btn sq bare" data-a="undo" title="Undo (Ctrl+Z)" aria-label="Undo" ${State.canUndo() ? '' : 'disabled'}>${icon('undo')}</button><button class="btn sq bare" data-a="redo" title="Redo (Ctrl+Y)" aria-label="Redo" ${State.canRedo() ? '' : 'disabled'}>${icon('redo')}</button>
    ${X ? `<button class="btn" data-a="new">New plan</button><button class="btn" data-a="library">My factories</button><button class="btn" data-a="share-menu" aria-haspopup="dialog">Share and export</button>` : `<button class="btn" data-a="new">New plan</button>`}
    <button class="btn sq bare" data-a="theme" title="Light or dark" aria-label="Switch between light and dark">${icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')}</button></span>`;
  }
  function footer() { const c = CONFIG.contact; return `<span>Unofficial fan project. Not affiliated with or endorsed by Coffee Stain Studios.</span><button data-a="view" data-x="privacy">Privacy</button>${c ? `<a href="${esc(/^https?:/.test(c) ? c : 'mailto:' + c)}">Contact</a>` : ''}<span>Plans are saved only in this browser.</span>`; }
  const privacy = () => `<div class="prose"><h1>Privacy</h1><p>${esc(CONFIG.siteName)} has no accounts and no server that stores your plans.</p><h2>Your plans</h2><p>Factories you make are stored in this browser, on this device. They are not sent anywhere. Clearing your browser data deletes them, so use "Back up all plans" in My factories to keep a copy.</p><h2>Share links</h2><p>A share link holds the whole plan after the # sign. Browsers do not send that part of an address to the website. Anyone you give the link to can see the plan.</p><h2>Settings</h2><p>Your choice of light or dark, and which plan was open last, are stored in this browser too.</p><p style="margin-top:22px"><button class="btn" data-a="view" data-x="calc">Back to the planner</button></p></div>`;
  function show(v) { if (v === view) return; if (!['calc', 'layout', 'cost', 'privacy'].includes(v)) v = 'calc'; view = v; document.body.dataset.view = v; for (const k of ['calc', 'layout', 'cost', 'privacy']) $('view-' + k).hidden = k !== v; closePop(); render(); scrollTo(0, 0); if (v !== 'privacy') Store.prefs({ view: v }); }
  function banner() { return State.readOnly ? `<div class="view-only"><span class="grow"><b>You are viewing a shared factory.</b> <span class="muted">Nothing you do here changes the original.</span></span><button class="btn pri" data-a="own-copy">Make my own copy</button></div>` : ''; }
  function render() {
    if (!State.plan) return;
    morph($('top'), header()); morph($('banner'), banner()); morph($('foot'), footer());
    if (view === 'calc') Calc.render();
    if (view === 'layout' && typeof Editor !== 'undefined') Editor.render();
    if (view === 'cost' && typeof Costs !== 'undefined') Costs.render();
    if (view === 'privacy') morph($('view-privacy'), privacy());
    if (typeof Ads !== 'undefined') Ads.update();
  }
  actions.view = b => show(b.dataset.x); actions.undo = () => State.undo(); actions.redo = () => State.redo();
  actions.theme = () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; Store.prefs({ theme: t }); State.emit('theme'); };
  inputs.planname = e => State.edit('Rename', p => { p.name = e.value.trim() || 'Factory'; }, { merge: 'name' });
  actions.new = () => { State.open(State.blank(), { save: true }); show('calc'); toast('New plan started. Your other plans are in My factories.'); };

  return { $, actions, inputs, esc, fmt, mw, calm, icon, select, morph, popover, closePop, dialog, closeDialog, toast, confirm, search, pickItem, show, render, get view() { return view; } };
})();
