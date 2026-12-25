// ---- Start ----
const App = {
  async start() {
    Calc.init(); for (const m of [typeof Editor !== 'undefined' && Editor, typeof Costs !== 'undefined' && Costs, typeof Files !== 'undefined' && Files]) if (m) m.init();
    State.on(what => { if (what === 'saved') return; if (what !== 'theme') Calc.solve(); if (typeof Editor !== 'undefined') Editor.changed(what); UI.render(); });
    addEventListener('pagehide', State.flush); document.addEventListener('visibilitychange', () => { if (document.hidden) State.flush(); });
    addEventListener('hashchange', () => { if (location.hash.startsWith('#plan=')) App.openLink(); });
    const prefs = Store.prefs(); let start = prefs.view === 'calc' || prefs.view === 'cost' ? prefs.view : typeof Editor !== 'undefined' ? 'layout' : 'calc';
    if (!(await App.openLink())) { let p = null; if (prefs.last) { try { p = await Store.get(prefs.last); } catch { /* damaged plan: fall back to the example */ } } if (p) State.open(p); else App.example(); }
    if (location.hash.startsWith('#plan=') && typeof Editor !== 'undefined') start = 'layout';
    UI.show(start); document.documentElement.dataset.ready = '1';
    if (typeof Ads !== 'undefined') Ads.start();
  },
  async openLink() {
    const m = location.hash.match(/^#plan=(.+)/); if (!m) return false;
    try { const p = await Share.decode(m[1]); State.open(p, { readOnly: true }); return true; } catch { UI.toast('This share link is damaged or cut short, so it could not be opened.', 'bad'); return false; }
  },
  example() {
    const p = State.blank('Example factory'); p.targets = [{ item: 'Reinforced Iron Plate', rate: 10 }]; p.floors[0].name = 'Smelting and parts'; p.floors.push(State.newFloor(p.nid, 'Assembly')); p.steps = { 'Reinforced Iron Plate': { floor: p.nid++ } };
    State.open(p, { example: true }); if (typeof Send !== 'undefined') { Send.run({ quiet: true }); State.discard(); State.open(State.plan, { example: true }); }
  }
};
UI.actions.example = () => App.example();
UI.actions['own-copy'] = () => { const p = State.copy(State.plan); history.replaceState(null, '', location.href.split('#')[0]); State.open(p, { save: true }); UI.toast('This copy is yours. Change anything you like.'); };
App.start();
