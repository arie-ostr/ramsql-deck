#!/usr/bin/env node
// Build the deck: model -> HTML -> PDF + PNG previews.
//   node deck/build.mjs                  -> target/ramsql-deck-draft.pdf (markers visible)
//   node deck/build.mjs --clean          -> target/ramsql-deck.pdf (fails while OPEN items remain)
//   node deck/build.mjs --clean --force  -> clean build even with OPEN items (do not send!)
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
// On Windows `python3` is usually the Microsoft Store stub, so use `python` there.
execFileSync(process.platform === 'win32' ? 'python' : 'python3', [join(ROOT, 'model/cost_model.py')], { stdio: 'inherit' });
const model = JSON.parse(readFileSync(join(ROOT, 'model/out.json'), 'utf8'));
const sc = Object.fromEntries(model.scenarios.map(s => [s.scenario, s]));
const k = (n) => Math.round(n / 1000).toLocaleString('en-US');
const inp = model.inputs;

const tokens = {
  before_k: k(sc.base.before_total),
  base_after_k: k(sc.base.after_total),
  base_sav_k: k(sc.base.savings),
  base_payback: Math.round(sc.base.payback_months),
  replicas: inp.replicas,
  hot_rows: inp.hot_rows_m,
  ram_gb: Math.round(inp.ram_needed_gb),
  license_k: k(inp.license),
  migration_k: k(inp.migration),
  rds_hr: inp.rds_hr.toFixed(3),
  ec2_hr: inp.ec2_hr.toFixed(4),
  sens_low_pct: Math.round(model.sensitivity[0].savings_pct),
};
for (const [short, name] of [['cons', 'conservative'], ['base', 'base'], ['aggr', 'aggressive']]) {
  tokens[`${short}_pct`] = Math.round(sc[name].savings_pct);
  tokens[`${short}_gain`] = sc[name].gain;
  tokens[`${short}_nodes`] = sc[name].nodes;
}

// 2. Fill {{tokens}}.
let html = readFileSync(join(ROOT, 'deck/slides.html'), 'utf8');
html = html.replace(/\{\{(\w+)\}\}/g, (all, key) => {
  if (!(key in tokens)) throw new Error(`Unknown token ${all}`);
  return tokens[key];
});

// 3. Check markers against open-items.md.
const register = readFileSync(join(ROOT, 'open-items.md'), 'utf8');
const registered = new Set([...register.matchAll(/^\|\s*([OA]\d+)\s*\|/gm)].map(x => x[1]));
const used = [...html.matchAll(/class="(open|assume)"\s+data-id="([OA]\d+)"/g)].map(x => ({ kind: x[1], id: x[2] }));
const missing = [...new Set(used.map(u => u.id))].filter(id => !registered.has(id));
if (missing.length) { console.error(`✗ Markers not in open-items.md: ${missing.join(', ')}`); process.exit(1); }
const uniq = (kind) => [...new Set(used.filter(u => u.kind === kind).map(u => u.id))].sort((a, b) => +a.slice(1) - +b.slice(1));
const openLeft = uniq('open'), assumeLeft = uniq('assume');
console.log(`Markers: ${openLeft.length} OPEN [${openLeft.join(' ')}], ${assumeLeft.length} ASSUMPTION [${assumeLeft.join(' ')}]`);
if (CLEAN && openLeft.length && !FORCE) {
  console.error('✗ Clean build blocked: resolve OPEN items first (or pass --force for a preview only).');
  process.exit(1);
}

// 4. Charts as inline SVG (stay vector in the PDF).
const FONT = 'Inter, Arial, sans-serif';
const COL = { compute: '#7b5cff', storage: '#38e8ff', ops: '#4a5170', license: '#ff4ecd' };
const LABEL = { compute: 'Compute', storage: 'Storage', ops: 'Ops', license: 'RamSQL license' };

function valueChart() {
  const s = sc.base, keys = ['compute', 'storage', 'ops', 'license'];
  const W = 660, H = 420, base = 360, top = 40, bw = 130, max = s.before_total;
  const bar = (x, prefix, total, label) => {
    let y = base, out = '';
    for (const key of keys) {
      const v = s[`${prefix}_${key}`]; if (!v) continue;
      const h = (v / max) * (base - top); y -= h;
      out += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${COL[key]}" rx="2"/>`;
      if (h > 20) out += `<text x="${x + bw + 10}" y="${y + h / 2 + 5}" font-size="14" fill="#8b93a7">${LABEL[key]} $${k(v)}k</text>`;
    }
    out += `<text x="${x + bw / 2}" y="${y - 12}" text-anchor="middle" font-size="22" font-weight="800" fill="#f4f6fb">$${k(total)}k</text>`;
    out += `<text x="${x + bw / 2}" y="${base + 30}" text-anchor="middle" font-size="16" fill="#c9cfdd">${label}</text>`;
    return out;
  };
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${FONT}">
    ${bar(60, 'before', s.before_total, `Today: ${inp.replicas} PG replicas`)}
    ${bar(340, 'after', s.after_total, `RamSQL: ${s.nodes} nodes (base)`)}
    <line x1="10" x2="${W - 10}" y1="${base}" y2="${base}" stroke="rgba(255,255,255,.15)"/></svg>`;
}

function sensChart() {
  const d = model.sensitivity, W = 640, H = 400, left = 60, base = 330, top = 30;
  const bw = 64, gap = (W - left - d.length * bw) / d.length;
  let out = '';
  for (const pct of [0, 20, 40, 60]) {
    const y = base - (pct / 60) * (base - top);
    out += `<line x1="${left}" x2="${W}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,${pct ? .06 : .15})"/>`;
    out += `<text x="${left - 10}" y="${y + 5}" text-anchor="end" font-size="13" fill="#5d6478">${pct}%</text>`;
  }
  d.forEach((r, i) => {
    const x = left + gap / 2 + i * (bw + gap);
    const h = (r.savings_pct / 60) * (base - top), y = base - h;
    const isScenario = Object.values(sc).some(s => s.gain === r.gain);
    out += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="3" fill="${isScenario ? 'url(#g)' : '#2a2f45'}"/>`;
    out += `<text x="${x + bw / 2}" y="${y - 10}" text-anchor="middle" font-size="16" font-weight="700" fill="#f4f6fb">${Math.round(r.savings_pct)}%</text>`;
    out += `<text x="${x + bw / 2}" y="${base + 24}" text-anchor="middle" font-size="15" fill="#c9cfdd">${r.gain}×</text>`;
  });
  out += `<text x="${(left + W) / 2}" y="${base + 56}" text-anchor="middle" font-size="14" fill="#8b93a7">Realised speed-up per node vs a same-size Postgres replica (measured: ~70×)</text>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${FONT}">
    <defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7b5cff"/><stop offset="1" stop-color="#38e8ff"/></linearGradient></defs>${out}</svg>`;
}

const charts = { value: valueChart(), sens: sensChart() };
html = html.replace(/<div data-chart="(\w+)"><\/div>/g, (all, name) => {
  if (!charts[name]) throw new Error(`Unknown chart ${name}`);
  return `<div class="chart">${charts[name]}</div>`;
});

const built = join(ROOT, 'deck/_built.html');
writeFileSync(built, html);

// 5. Render.
const out = join(ROOT, 'target');
const prev = join(out, CLEAN ? 'previews-clean' : 'previews');
mkdirSync(prev, { recursive: true });
for (const f of readdirSync(prev)) if (f.endsWith('.png')) unlinkSync(join(prev, f));

// Use Playwright's Chromium if installed, else the system Edge (no browser download needed on Windows).
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'msedge' }));
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(built).href, { waitUntil: 'networkidle' });
await page.evaluate((clean) => {
  if (clean) document.body.classList.add('clean');
  const slides = [...document.querySelectorAll('.slide')];
  slides.forEach((s, i) => s.querySelectorAll('.pn').forEach(p => (p.textContent = `${i + 1} / ${slides.length}`)));
}, CLEAN);

// Overflow check: content must not spill past the footer.
const overflow = await page.evaluate(() => [...document.querySelectorAll('.slide')].flatMap((s, i) => {
  const limit = s.getBoundingClientRect().bottom - 44;
  return [...s.querySelectorAll('*')].filter(e => !e.closest('.foot') && e.getBoundingClientRect().height > 0 &&
    e.getBoundingClientRect().bottom > limit + 1).slice(0, 1).map(e => `slide ${i + 1}: <${e.tagName.toLowerCase()} class="${e.className}">`);
}));
if (overflow.length) console.warn('⚠ Possible overflow:\n  ' + overflow.join('\n  '));

const pdfName = CLEAN ? 'ramsql-deck.pdf' : 'ramsql-deck-draft.pdf';
await page.pdf({ path: join(out, pdfName), width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });

const slides = await page.$$('.slide');
for (let i = 0; i < slides.length; i++) {
  await slides[i].screenshot({ path: join(prev, `${String(i + 1).padStart(2, '0')}.png`) });
}
await browser.close();
console.log(`✓ target/${pdfName} (${slides.length} slides) + ${prev.replace(ROOT + '/', '')}/*.png`);
