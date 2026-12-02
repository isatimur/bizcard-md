// Prove the print layout. For every example (team CSVs included) in every theme:
//   - single cards in every size: one PDF page per card side, each page trim + bleed,
//     and the text fits the safe area at a readable size;
//   - imposed sheets on A4 and US Letter: two pages per sheet (front, back) at the
//     sheet size, and the text on every card fits.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderCards } from '../skills/bizcard-md/scripts/lib/render.mjs';
import { validate } from '../skills/bizcard-md/scripts/lib/validate.mjs';
import { csvToPeople } from '../skills/bizcard-md/scripts/lib/csv.mjs';
import { SIZES, SIZE_IDS, SHEETS, SHEET_IDS, BLEED, impose } from '../skills/bizcard-md/scripts/lib/sizes.mjs';
import { THEME_IDS } from '../skills/bizcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Below this the fit script has shrunk the text too far to read.
const MIN_SCALE = 0.8;
const PT_PER_MM = 72 / 25.4;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

/** Page sizes in a PDF, in points: [[w, h], ...]. */
function pdfPageSizes(buf) {
  return [...buf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;

async function check(name, docs, opts, expectPages, expectW, expectH) {
  const html = path.join(outDir, `${name}.html`);
  writeFileSync(html, renderCards(docs, opts));
  await openCard(page, html);
  await page.emulateMedia({ media: 'print' });
  const fit = await page.evaluate(() => ({
    fit: document.documentElement.dataset.fit,
    scale: Math.min(...[...document.querySelectorAll('.side')].map((s) => Number(s.dataset.scale || 0))),
  }));
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const sizes = pdfPageSizes(pdf);
  const sizeOk = sizes.length > 0 && sizes.every(([w, h]) => Math.abs(w - expectW * PT_PER_MM) < 1.5 && Math.abs(h - expectH * PT_PER_MM) < 1.5);
  const ok = pages === expectPages && sizeOk && fit.fit === 'ok' && fit.scale >= MIN_SCALE;
  total++;
  if (!ok) failures++;
  const [w, h] = sizes[0] || [0, 0];
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages}/${expectPages} pages, ${(w / PT_PER_MM).toFixed(1)}×${(h / PT_PER_MM).toFixed(1)} mm, fit=${fit.fit}, min scale=${fit.scale}`);
}

for (const file of examples) {
  const base = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const csv = path.join(root, 'examples', file.replace(/\.json$/, '.csv'));
  const docs = existsSync(csv) ? csvToPeople(readFileSync(csv, 'utf8'), base) : [base];
  for (const d of docs) {
    const { errors } = validate(d);
    if (errors.length) throw new Error(`${file} (${d.name}): ${errors.join('; ')}`);
  }
  const id = path.basename(file, '.json');
  for (const theme of THEME_IDS) {
    for (const size of SIZE_IDS) {
      const s = SIZES[size];
      await check(`${id}-${theme}-${size}`, docs, { theme, size }, docs.length * 2, s.w + 2 * BLEED, s.h + 2 * BLEED);
    }
    // Sheets: in the example's own size, one copy per person, on both papers.
    const size = base.size || 'eu';
    for (const sheet of SHEET_IDS) {
      const L = impose(size, sheet);
      const sheets = Math.ceil(docs.length / L.up);
      await check(`${id}-${theme}-${size}-${sheet}`, docs, { theme, size, sheet, copies: 1 }, sheets * 2, SHEETS[sheet].w, SHEETS[sheet].h);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print at the right page count and size, with text that fits (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
