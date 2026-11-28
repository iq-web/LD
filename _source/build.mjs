// build.mjs — assembles the DOiT V5 site: logo injection, bundles (React menu, three.js tin), assets, zip-ready folder + single-file HTML.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SRC = path.join(HERE, 'src');
const OUT = process.argv[2];
const SCR = path.join(HERE, '..');
const OLD = '/Users/mo.alwandi/Downloads/Caffee-DOiT-v2';
if (!OUT) throw new Error('usage: node build.mjs <outDir>');
fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['js', 'assets/fonts', 'assets/img', 'assets/menu', 'assets/brand', '_source']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

/* ── logo: traced vector paths → <defs> + intro groups ── */
const svg = fs.readFileSync(path.join(SCR, 'logo/mark.svg'), 'utf8');
const paths = [...svg.matchAll(/<path d="([^"]+)" fill="#000000" transform="translate\(([-\d.]+),([-\d.]+)\)"\/>/g)]
  .map((m) => ({ d: m[1], x: +m[2], y: +m[3] }));
if (paths.length < 8) throw new Error('mark paths not found: ' + paths.length);
const P = (p, extra = '') => `<path d="${p.d}" transform="translate(${p.x} ${p.y})"${extra}/>`;
const leaf = paths.filter((p) => p.y < 600), cup = paths.filter((p) => p.y >= 600 && p.y < 1000), word = paths.filter((p) => p.y >= 1000).sort((a, b) => a.x - b.x);
const defs = `<g id="mk" fill="currentColor">${paths.map((p) => P(p)).join('')}</g>`;
const intro = `<g class="mk"><g class="mk-leaf">${leaf.map((p) => P(p, ' pathLength="1"')).join('')}</g><g class="mk-cup">${cup.map((p) => P(p, ' pathLength="1"')).join('')}</g><g class="mk-word">${word.map((p) => `<g class="mk-l">${P(p, ' pathLength="1"')}</g>`).join('')}</g></g>`;
const emblem = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="31 42 1600 1600"><circle cx="831" cy="842" r="800" fill="#2f211a"/><g fill="#f3e9dc">${paths.map((p) => P(p)).join('')}</g></svg>`;
fs.writeFileSync(path.join(OUT, 'assets/brand/emblem.svg'), emblem);
fs.writeFileSync(path.join(OUT, 'assets/brand/mark.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="350 290 960 1110"><g fill="#2f211a">${paths.map((p) => P(p)).join('')}</g></svg>`);

let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace('<!--MARK_DEFS-->', defs).replace('<!--MARK_INTRO-->', intro);
fs.writeFileSync(path.join(OUT, 'index.html'), html);

/* ── scripts ── */
fs.copyFileSync(path.join(OLD, 'vendor.js'), path.join(OUT, 'js/vendor.js'));
for (const f of ['data.js', 'app.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, 'js', f));
fs.copyFileSync(path.join(SRC, 'styles.css'), path.join(OUT, 'styles.css'));
const common = { bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], legalComments: 'none', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning' };
await build({ ...common, entryPoints: [path.join(SRC, 'menu.jsx')], outfile: path.join(OUT, 'js/menu.js'), jsx: 'automatic', nodePaths: [path.join(HERE, 'node_modules')] });
await build({ ...common, entryPoints: [path.join(SRC, 'cup.js')], outfile: path.join(OUT, 'js/cup.js'), nodePaths: [path.join(HERE, 'node_modules')] });
for (const f of ['menu.jsx', 'cup.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, '_source', f));
fs.copyFileSync(path.join(HERE, 'build.mjs'), path.join(OUT, '_source/build.mjs'));

/* ── assets ── */
const FS = path.join(HERE, 'node_modules/@fontsource');
const fonts = [
  'reem-kufi/files/reem-kufi-arabic-500-normal.woff2', 'reem-kufi/files/reem-kufi-arabic-700-normal.woff2',
  'bricolage-grotesque/files/bricolage-grotesque-latin-500-normal.woff2', 'bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff2', 'bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2',
  ...[300, 400, 500, 600].flatMap((w) => [`ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-${w}-normal.woff2`, `ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-${w}-normal.woff2`])
];
for (const f of fonts) fs.copyFileSync(path.join(FS, f), path.join(OUT, 'assets/fonts', path.basename(f)));
for (const f of fs.readdirSync(path.join(SCR, 'webp'))) fs.copyFileSync(path.join(SCR, 'webp', f), path.join(OUT, f.startsWith('m-') ? 'assets/menu' : 'assets/img', f));

/* ── single-file version ── */
const mime = { '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const uri = (rel) => { const p = path.join(OUT, rel); return `data:${mime[path.extname(p)]};base64,${fs.readFileSync(p).toString('base64')}`; };
const inlineAssets = (s) => s.replace(/assets\/[a-z]+\/[A-Za-z0-9._-]+\.(webp|woff2|svg|png)/g, (m) => (fs.existsSync(path.join(OUT, m)) ? uri(m) : m));
let one = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const css = inlineAssets(fs.readFileSync(path.join(OUT, 'styles.css'), 'utf8'));
one = one.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
one = one.replace(/<script src="(js\/[a-z]+\.js)"><\/script>/g, (m, f) => `<script>\n${inlineAssets(fs.readFileSync(path.join(OUT, f), 'utf8')).replace(/<\/script/gi, '<\\/script')}\n</script>`);
one = inlineAssets(one);
fs.writeFileSync(path.join(OUT, '..', 'DOiT-single-file.html'), one);
console.log('built', OUT, (one.length / 1e6).toFixed(1) + ' MB single file');
