// Reads BRIEF.md (sections 14 to 18) and writes src/02a-data.generated.js. Run by build.mjs.
import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const md = fs.readFileSync(root + 'BRIEF.md', 'utf8');
const section = n => { const m = md.match(new RegExp(`\\n## ${n}\\. [\\s\\S]*?(?=\\n## \\d+\\. |$)`)); if (!m) throw Error('No section ' + n); return m[0]; };
const parts = s => s.trim() === 'nothing' ? [] : s.split(' + ').map(p => { const m = p.trim().match(/^([\d.]+) (.+)$/); if (!m) throw Error('Bad part: ' + p); return [m[2], +m[1]]; });
const rows = (txt, head) => { const i = txt.indexOf('| ' + head); return txt.slice(i).split('\n\n')[0].split('\n').slice(2).filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(c => c.trim())); };
const list = s => s.split(',').map(x => x.trim()).filter(Boolean);

// 16 recipes: [name, machine, alternate, seconds, inputs, outputs, [minMW, maxMW]]
const recipes = []; let machine, alt, want;
const checkGroup = () => { if (want != null) { const n = recipes.filter(r => r[1] === machine && r[2] === alt).length; if (n !== want) throw Error(`${machine} ${alt}: ${n} of ${want}`); } };
for (const l of section(16).split('\n')) {
  let m;
  if ((m = l.match(/^### (.+): (standard|alternate) \((\d+)\)/))) { checkGroup(); machine = m[1]; alt = m[2] === 'alternate' ? 1 : 0; want = +m[3]; }
  else if (machine && l.includes(' | ')) {
    const [name, sec, io, pw] = l.split(' | '); const [i, o] = io.split(' > ');
    const r = [name, machine, alt, parseFloat(sec), parts(i), parts(o)];
    if (pw) r.push(pw.match(/(\d+)-(\d+) MW/).slice(1).map(Number));
    recipes.push(r);
  }
}
checkGroup();

const s14 = section(14), slash = s => s.split('/').map(Number), dims = s => s.split(' x ').map(Number);
const machines = rows(s14, 'Machine').map(([n, d, mw, b, p, sl]) => { const [w, l, h] = dims(d), [bi, bo] = slash(b), [pi, po] = slash(p); return { name: n, w, l, h, mw: +mw || null, bi, bo, pi, po, sloops: +sl }; });
const extractors = rows(s14, 'Building').map(([n, d, mw, out]) => { const [w, l] = d === 'check' ? [null, null] : dims(d); const nums = (out.match(/\d+/g) || []).map(Number); return { name: n, w, l, mw: +mw, rates: n.includes('Pressurizer') ? [] : nums, fluid: out.includes('m³') }; });
const generators = rows(s14, 'Generator').map(([n, d, mw, fuel, water]) => { const [w, l] = dims(d); return { name: n, w, l, mw: +mw, fuels: list(fuel).map(f => { const m = f.match(/^(.+) ([\d.]+)$/); return [m[1], +m[2]]; }), water: parseFloat(water) || 0 }; });

const s15 = section(15), grab = k => s15.match(new RegExp(`- ${k}[^:]*: (.+)`))[1];
const mined = list(grab('Mined'));
const collected = ['Leaves', 'Wood', 'Mycelia', 'Blue Power Slug', 'Yellow Power Slug', 'Purple Power Slug', 'Hog Remains', 'Hatcher Remains', 'Spitter Remains', 'Stinger Remains']; // "Blue, Yellow and Purple Power Slugs, Hog, Hatcher, Spitter and Stinger Remains"
const waste = list(grab('From generators')), fluids = list(grab('Fluids'));
const handmade = s15.match(/"hand-made only": (.+)\./)[1].split(', ').map(x => x.replace(/ \(.*/, ''));

const costs = {};
for (let l of section(17).split('\n').slice(4)) {
  if (l.startsWith('Four newer')) { for (const e of l.slice(l.indexOf('format:') + 8).replace(/\.$/, '').split('. ')) { const [n, c] = e.split(' | '); costs[n.replace(/ \(.*/, '')] = parts(c); } }
  else if (l.includes(' | ')) { const [n, c] = l.split(' | '); costs[n.replace(/^Foundation,.*/, 'Foundation')] = parts(c); }
}
const stacks = {}; for (const l of section(18).split('\n')) { const m = l.match(/^- (\d+) per slot: (.+)/); if (m) for (const i of list(m[2])) stacks[i] = +m[1]; }

const J = JSON.stringify, arr = a => '[\n' + a.map(x => '  ' + J(x)).join(',\n') + '\n]';
fs.writeFileSync(root + 'src/02a-data.generated.js', `// Generated from BRIEF.md by tools/gen_data.mjs. Change the brief, not this block.
const GAME = {
// Recipe: [name, machine, alternate?, seconds, [[input, amount]], [[output, amount]], [min MW, max MW]]
recipes: ${arr(recipes)},
// w = width, l = length, h = height in metres. bi/bo = belts in/out, pi/po = pipes in/out.
machines: ${arr(machines)},
extractors: ${arr(extractors)},
generators: ${arr(generators)},
mined: ${J(mined)},
collected: ${J(collected)},
waste: ${J(waste)},
fluids: ${J(fluids)},
handmade: ${J(handmade)},
// Parts for one building, or for one unit of belt or pipe
costs: {
${Object.entries(costs).map(([k, v]) => `  ${J(k)}: ${J(v)}`).join(',\n')}
},
stacks: ${J(stacks)}
};
`);
console.log(`data: ${recipes.length} recipes (${recipes.filter(r => !r[2]).length} standard, ${recipes.filter(r => r[2]).length} alternate), ${Object.keys(costs).length} build costs, ${Object.keys(stacks).length} stack sizes`);
