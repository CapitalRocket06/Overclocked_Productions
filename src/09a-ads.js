// Ads. Off unless CONFIG.ads.on is true. "?ads=preview" shows grey boxes in the same places.
// Every position has its exact size reserved before anything loads, so the page never jumps.
// The rule: tools on the left and top, ads on the right and below, never within 150 pixels of the grid.
const Ads = (() => {
  const preview = /[?&]ads=preview\b/.test(location.search), real = !preview && CONFIG.ads.on && /^ca-pub-\d+$/.test(CONFIG.ads.publisherId || ''), LABEL = 20;
  let ready = false, script = null, dead = false;
  // Which size each position gets on this screen, or null for none
  function sizes() {
    const w = document.documentElement.clientWidth, v = UI.view, wide = w >= 1010 ? [970, 90] : [728, 90], out = {}; if (!preview && !real) return out; if (document.fullscreenElement) return out;
    if (v === 'calc') { if (w >= 1200) out.calcSide = [300, 600]; out.calcBelow = w < 760 ? [300, 250] : wide; if (w >= 760 && long()) out.calcMiddle = resultWidth() >= 740 ? [728, 90] : [300, 250]; }
    if (v === 'layout' && w >= 760) { if (w >= 1440 && innerHeight >= 780) out.layoutSide = [w >= 1720 ? 300 : 160, 600]; else out.layoutBelow = wide; }
    return out;
  }
  const results = () => document.querySelector('#view-calc .results'), resultWidth = () => { const r = results(), w = document.documentElement.clientWidth; return r ? r.clientWidth - (w >= 1200 && !document.body.classList.contains('ads-calc') ? 316 : 0) : 0; };
  // Between two result sections only when a full screen of results stands above it
  function long() { const r = results(), m = r && r.querySelector('[data-ad=calcMiddle]'); if (!m || !m.previousElementSibling || !m.nextElementSibling) return false; return m.previousElementSibling.getBoundingClientRect().bottom - r.getBoundingClientRect().top >= innerHeight; }

  function update() {
    if (!preview && !real) return; const want = sizes(), body = document.body.classList;
    body.toggle('ads-calc', !!want.calcSide); body.toggle('ads-side', !!want.layoutSide); body.toggle('ads-below', !!want.layoutBelow);
    for (const el of document.querySelectorAll('[data-ad]')) {
      const s = want[el.dataset.ad], key = s ? s.join('x') : ''; if (el.dataset.gone && s) continue; if ((el.dataset.size || '') === key) continue;
      if (!s) { if (!el.closest('.view').hidden || el.dataset.ad === 'calcMiddle') { el.className = ''; el.innerHTML = ''; delete el.dataset.size; } continue; }
      el.dataset.size = key; el.className = 'ad'; el.setAttribute('role', 'complementary'); el.setAttribute('aria-label', 'Advertisements');
      el.innerHTML = `<div class="ad-in" style="width:${s[0]}px;height:${s[1] + LABEL}px"><small>Advertisements</small><div class="ad-box" style="width:${s[0]}px;height:${s[1]}px">${preview ? `${el.dataset.ad}<br>${s[0]} x ${s[1]}` : ''}</div></div>`;
    }
    if (real && ready) fill();
  }
  // Real ads: one request for each position, only when it is on the screen's current tab
  function fill() {
    if (dead) return;
    if (!script) { script = document.createElement('script'); script.async = true; script.crossOrigin = 'anonymous'; script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CONFIG.ads.publisherId; script.onerror = () => { dead = true; document.querySelectorAll('[data-ad][data-size]').forEach(collapse); }; document.head.append(script); }
    for (const el of document.querySelectorAll('[data-ad][data-size]')) {
      const box = el.querySelector('.ad-box'), slot = CONFIG.ads.slots[el.dataset.ad]; if (!box || box.firstChild || !box.offsetWidth) continue; if (!slot) { collapse(el); continue; }
      const ins = document.createElement('ins'), [w, h] = el.dataset.size.split('x'); ins.className = 'adsbygoogle'; ins.style.cssText = `display:inline-block;width:${w}px;height:${h}px`; ins.dataset.adClient = CONFIG.ads.publisherId; ins.dataset.adSlot = slot; box.append(ins);
      new MutationObserver((_, o) => { if (ins.dataset.adStatus === 'unfilled') collapse(el); if (ins.dataset.adStatus) o.disconnect(); }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { collapse(el); }
    }
  }
  // Give back the space of an ad that did not load, but only once nobody is looking at it
  function collapse(el) { const o = new IntersectionObserver(l => { if (l[l.length - 1].isIntersecting) return; o.disconnect(); el.dataset.gone = '1'; el.className = ''; el.innerHTML = ''; delete el.dataset.size; const b = { calcSide: 'ads-calc', layoutSide: 'ads-side', layoutBelow: 'ads-below' }[el.dataset.ad]; if (b) document.body.classList.remove(b); }, { rootMargin: '100px' }); o.observe(el); }
  function start() {
    if (!preview && !real) return; update(); let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(update, 120); }); document.addEventListener('fullscreenchange', update);
    const go = () => { ready = true; update(); }; if (real) 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500);
  }
  return { start, update, preview, sizes };
})();
