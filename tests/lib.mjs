import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright');
export const file = 'file://' + new URL('../index.html', import.meta.url).pathname;
export async function open(opts = {}) {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: opts.vp || { width: 1440, height: 900 }, acceptDownloads: true, ...opts.ctx }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  if (opts.block) await page.route(opts.block, r => r.abort());
  await page.goto((opts.url || file) + (opts.hash || '')); await page.waitForSelector('html[data-ready]', { timeout: 15000 });
  return { browser, ctx, page, errors };
}
let bad = 0;
export const ok = (c, t, extra = '') => { console.log(`${c ? '  ok  ' : ' FAIL '} ${t}${extra !== '' ? '  [' + extra + ']' : ''}`); if (!c) bad++; };
export const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;
export const done = () => { console.log(bad ? `\n${bad} check(s) FAILED` : '\nAll checks passed'); process.exitCode = bad ? 1 : 0; };
