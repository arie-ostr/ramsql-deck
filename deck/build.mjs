#!/usr/bin/env node
// Build the deck: model -> HTML -> PDF + PNG previews.
//   node deck/build.mjs            -> target/deck-draft.pdf (markers visible)
//   node deck/build.mjs --clean    -> target/deck.pdf (fails if OPEN items remain)
//   node deck/build.mjs --clean --force   -> clean build even with OPEN items
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const CLEAN = args.has('--clean');
const FORCE = args.has('--force');

// 1. Run the cost model so slide numbers are always reproducible.
execFileSync('python3', [join(ROOT, 'model/cost_model.py')], { stdio: 'inherit' });
const model = JSON.parse(readFileSync(join(ROOT, 'model/out.json'), 'utf8'));
const sc = Object.fromEntries(model.scenarios.map(s => [s.scenario, s]));
const m = (n) => (n / 1e6).toFixed(1);

const tokens = { 'model.before_m': m(sc.base.before_total) };
for (const [name, s] of Object.entries(sc)) {
  tokens[`model.${name}.savings_pct`] = Math.round(s.savings_pct);
  tokens[`model.${name}.savings_m`] = m(s.savings);
  tokens[`model.${name}.payback_months`] = Math.round(s.payback_months);
}

// 2. Fill {{tokens}}.
let html = readFileSync(join(ROOT, 'deck/slides.html'), 'utf8');
html = html.replace(/\{\{([\w.]+)\}\}/g, (all, k) => {
  if (!(k in tokens)) throw new Error(`Unknown token ${all}`);
  return tokens[k];
});

// 3. Check markers against open-items.md.
const register = readFileSync(join(ROOT, 'open-items.md'), 'utf8');
const registered = new Set([...register.matchAll(/^\|\s*([OA]\d+)\s*\|/gm)].map(x => x[1]));
const used = [...html.matchAll(/class="(open|assume)"\s+data-id="([OA]\d+)"/g)].map(x => ({ kind: x[1], id: x[2] }));
const missing = [...new Set(used.map(u => u.id))].filter(id => !registered.has(id));
if (missing.length) { console.error(`✗ Markers not in open-items.md: ${missing.join(', ')}`); process.exit(1); }
const openLeft = [...new Set(used.filter(u => u.kind === 'open').map(u => u.id))];
const assumeLeft = [...new Set(used.filter(u => u.kind === 'assume').map(u => u.id))];
console.log(`Markers: ${openLeft.length} OPEN [${openLeft.join(' ')}], ${assumeLeft.length} ASSUMPTION [${assumeLeft.join(' ')}]`);
if (CLEAN && openLeft.length && !FORCE) {
  console.error('✗ Clean build blocked: resolve OPEN items first (or pass --force).');
  process.exit(1);
}

// 4. Chart: before vs after (base) stacked bar as inline SVG (vector in PDF).
function chartSVG() {
  const buckets = ['compute', 'storage', 'licenses', 'ops'];
  const colors = { compute: '#2f5bea', storage: '#6f8ff2', licenses: '#a9bcf7', ops: '#d6def9', subscription: '#5b6270' };
  const before = buckets.map(b => [b, model.baseline[b]]);
  const after = [...buckets.map(b => [b, sc.base[`after_${b}`]]), ['subscription', sc.base.after_subscription]];
  const max = sc.base.before_total, H = 380, W = 560, bw = 130;
  const bar = (x, parts, label, total) => {
    let y = H, out = '';
    for (const [k, v] of parts) {
      const h = (v / max) * (H - 40);
      y -= h;
      out += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${colors[k]}"/>`;
      if (h > 22) out += `<text x="${x + bw + 8}" y="${y + h / 2 + 5}" font-size="13" fill="#5b6270">${k}</text>`;
    }
    out += `<text x="${x + bw / 2}" y="${y - 10}" text-anchor="middle" font-size="18" font-weight="700" fill="#1a1d24">$${m(total)}M</text>`;
    out += `<text x="${x + bw / 2}" y="${H + 26}" text-anchor="middle" font-size="16" fill="#1a1d24">${label}</text>`;
    return out;
  };
  return `<svg width="${W}" height="${H + 40}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif">
    ${bar(40, before, 'Today', sc.base.before_total)}${bar(280, after, 'With product (base)', sc.base.after_total)}
    <line x1="20" x2="${W - 10}" y1="${H}" y2="${H}" stroke="#e3e6ec"/></svg>`;
}
html = html.replace('<div id="chart"></div>', `<div id="chart">${chartSVG()}</div>`);

const built = join(ROOT, 'deck/_built.html');
writeFileSync(built, html);

// 5. Render.
const out = join(ROOT, 'target');
const prev = join(out, 'previews');
mkdirSync(prev, { recursive: true });
for (const f of readdirSync(prev)) if (f.endsWith('.png')) unlinkSync(join(prev, f));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(built).href, { waitUntil: 'networkidle' });
await page.evaluate((clean) => {
  if (clean) document.body.classList.add('clean');
  const slides = [...document.querySelectorAll('.slide')];
  slides.forEach((s, i) => s.querySelectorAll('.pn').forEach(p => (p.textContent = `${i + 1} / ${slides.length}`)));
}, CLEAN);

const pdfName = CLEAN ? 'deck.pdf' : 'deck-draft.pdf';
await page.pdf({ path: join(out, pdfName), width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });

const slides = await page.$$('.slide');
for (let i = 0; i < slides.length; i++) {
  await slides[i].screenshot({ path: join(prev, `${String(i + 1).padStart(2, '0')}.png`) });
}
await browser.close();
console.log(`✓ target/${pdfName} (${slides.length} slides) + target/previews/*.png`);
