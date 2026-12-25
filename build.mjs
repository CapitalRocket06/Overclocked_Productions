// Joins the files in src/ into one index.html. Run: node build.mjs
import fs from 'node:fs';
import './tools/gen_data.mjs';
const root = new URL('.', import.meta.url).pathname, read = f => fs.readFileSync(root + 'src/' + f, 'utf8').trimEnd();
const sections = [
  ['CONFIG', ['01-config.js'], 'Things you are likely to change'], ['DATA', ['02a-data.generated.js', '02b-data.js'], 'Recipes, machines, costs and port positions'],
  ['SOLVER', ['03-solver.js'], 'The maths behind the Calculator'], ['STATE', ['04-state.js'], 'The shared plan, undo, saving and share links'],
  ['CALCULATOR', ['05-calculator.js'], 'The Calculator tab'], ['LAYOUT', ['06a-icons.js', '06b-machine-art.js', '06c-layout.js', '06d-send.js', '06e-render.js', '06f-editor.js'], 'Artwork, the grid, floors and Send to layout'],
  ['FLOW', ['07-flow.js'], 'How much moves along each belt and pipe'], ['EXPORT', ['08-export.js'], 'Build cost list, PDF, image and files'], ['UI', ['09-ui.js', '09a-ads.js', '09b-start.js'], 'Page, menus, dialogs, ads and start-up']
].map(([n, f, d]) => [n, f.filter(x => fs.existsSync(root + 'src/' + x)), d]);
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const script = ([name, files, about]) => { const code = files.map(read).join('\n\n'); new Function(code); return `<!-- ==================== ${name} : ${about} ==================== -->\n<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`; };
const cfg = new Function('document', 'localStorage', read('01-config.js') + '; return CONFIG;')({ createElement: () => ({}), head: { append() {} }, documentElement: { dataset: {} } }, { getItem: () => null });
const font = (fam, w, f) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(root + 'src/fonts/' + f).toString('base64')}) format("woff2")}`;
const fonts = [font('Barlow', 400, 'barlow-latin-400-normal.woff2'), font('Barlow', 600, 'barlow-latin-600-normal.woff2'), font('Barlow Condensed', 600, 'barlow-condensed-latin-600-normal.woff2')].join('\n');
const fill = { SITE: esc(cfg.siteName), TAGLINE: esc(cfg.tagline), DESCRIPTION: esc(cfg.description), URLTAGS: cfg.domain ? `<link rel="canonical" href="${esc(cfg.domain)}/">\n<meta property="og:url" content="${esc(cfg.domain)}/">` : '', CONFIG: script(sections[0]), CSS: read('styles.css'), SCRIPTS: sections.slice(1).filter(s => s[1].length).map(script).join('\n\n'), FONTS: fonts };
let html = read('page.html'); for (const [k, v] of Object.entries(fill)) html = html.split(`{{${k}}}`).join(v);
fs.writeFileSync(root + 'index.html', html + '\n');
console.log(`index.html: ${(html.length / 1024).toFixed(0)} KB`);
