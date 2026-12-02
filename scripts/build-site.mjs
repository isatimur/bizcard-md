// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html   every example in every theme (one page per side)
//   site/examples/halden-team-a4.html      the team CSV imposed on A4 with crop marks
//   site/shots/<example>-front.jpg / -back.jpg   each example in its own theme, cut at the trim line
//   site/shots/sheet-a4.jpg                the front of the A4 team sheet
//   site/shots/guides.jpg                  one card side with bleed, trim and safe-area guides
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCards } from '../skills/bizcard-md/scripts/lib/render.mjs';
import { validate } from '../skills/bizcard-md/scripts/lib/validate.mjs';
import { csvToPeople } from '../skills/bizcard-md/scripts/lib/csv.mjs';
import { BLEED } from '../skills/bizcard-md/scripts/lib/sizes.mjs';
import { THEME_IDS } from '../skills/bizcard-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/bizcard-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

/** Every example as a list of cards: one person, or a team from the CSV next to it. */
function loadExample(file) {
  const base = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const csv = path.join(root, 'examples', file.replace(/\.json$/, '.csv'));
  const docs = existsSync(csv) ? csvToPeople(readFileSync(csv, 'utf8'), base) : [base];
  for (const d of docs) {
    const { errors } = validate(d);
    if (errors.length) throw new Error(`${file} (${d.name}): ${errors.join('; ')}`);
  }
  return { name: path.basename(file, '.json'), base, docs };
}

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort().map(loadExample);
const pages = [];
for (const ex of examples) {
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${ex.name}-${theme}.html`);
    writeFileSync(out, renderCards(ex.docs, { theme }));
    pages.push({ out, ex, theme });
  }
}
const team = examples.find((e) => e.docs.length > 1);
const sheetOut = path.join(exDir, `${team.name}-a4.html`);
writeFileSync(sheetOut, renderCards(team.docs, { sheet: 'a4', size: 'eu', copies: 3 }));
const guidesOut = path.join(root, '.cache', 'guides.html');
mkdirSync(path.dirname(guidesOut), { recursive: true });
console.log(`rendered ${pages.length + 1} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat([...pages.map((p) => p.out), sheetOut].map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 3 });
  const mm = 96 / 25.4;

  /** Shoot the front and back of the first card in a file, cut at the trim line. */
  async function shootSides(file, prefix) {
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit the safe area`);
    await page.addStyleTag({ content: '.guides{display:none!important}' });
    for (const face of ['front', 'back']) {
      const box = await (await page.$(`.side-${face}`)).boundingBox();
      const b = BLEED * mm;
      const clip = { x: box.x + b, y: box.y + b, width: box.width - 2 * b, height: box.height - 2 * b };
      await page.screenshot({ path: path.join(shotDir, `${prefix}-${face}.jpg`), type: 'jpeg', quality: 88, clip });
    }
    console.log(`shot site/shots/${prefix}-front.jpg and -back.jpg`);
  }

  // Each example in its own theme.
  for (const ex of examples) {
    const own = pages.find((p) => p.ex === ex && p.theme === (ex.base.theme || 'swiss'));
    await shootSides(own.out, ex.name);
  }

  // The A4 team sheet, front side.
  const sheetPage = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1.5 });
  await openCard(sheetPage, sheetOut);
  await sheetPage.addStyleTag({ content: 'body{padding:0!important;background:#fff!important}.page{box-shadow:none!important}' });
  await (await sheetPage.$('.page.sheet-front')).screenshot({ path: path.join(shotDir, 'sheet-a4.jpg'), type: 'jpeg', quality: 86 });
  console.log('shot site/shots/sheet-a4.jpg');

  // One card front with its guides on: bleed, trim and safe area.
  const guideEx = examples.find((e) => e.base.theme === 'studio') || examples[0];
  writeFileSync(guidesOut, renderCards(guideEx.docs, { theme: guideEx.base.theme, back: false }));
  await openCard(page, guidesOut);
  await page.addStyleTag({ content: 'body{padding:0!important;background:#fff!important}.page{box-shadow:none!important}' });
  await (await page.$('.page')).screenshot({ path: path.join(shotDir, 'guides.jpg'), type: 'jpeg', quality: 88 });
  console.log('shot site/shots/guides.jpg');
  await browser.close();
}
