// Render business cards to one self-contained, print-ready HTML file.
//
// Two layouts:
//   card   one page per card side, trim size plus 3 mm bleed on every edge.
//          The screen view shows the trim line and the safe area.
//   sheet  cards imposed on A4 or US Letter with crop marks. Fronts on odd
//          pages, backs on even pages, mirrored so each back lands on its front.
//
// A small inline script shrinks the text of a side until it fits the safe
// area, and sets data-fit="ok" on <html> when every side fits.

import { esc, lines, langDir, initials, displayUrl, hasArabic } from './text.mjs';
import { SIZES, SHEETS, DEFAULT_SIZE, BLEED, SAFE, impose } from './sizes.mjs';
import { qrSvg } from './qr.mjs';
import { buildVcard } from './vcard.mjs';
import { LOGO } from './validate.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const ARABIC_FONTS = ['Noto+Naskh+Arabic:wght@400;600;700', 'Noto+Kufi+Arabic:wght@400;600;800'];

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d7d3;color:#1d1d1f;font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh;padding:40px 20px;display:flex;flex-direction:column;align-items:center;gap:40px}
.person,.preview{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;align-items:flex-start}
.preview{flex-direction:column;align-items:center;gap:12px}
.preview .pair{display:flex;flex-wrap:wrap;gap:20px;justify-content:center}
.view{display:flex;flex-direction:column;align-items:center;gap:10px}
.view figcaption,.preview>figcaption{font-size:13px;color:#4a4a4f}
.preview>figcaption b{color:#1d1d1f}
.page{position:relative;flex:none;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.16)}
.side{position:relative;flex:none;width:calc(var(--w) + 2 * var(--b));height:calc(var(--h) + 2 * var(--b));overflow:hidden;
  font-size:calc(var(--scale,1) * 7.5pt);line-height:1.3;--b:${BLEED}mm;--safe:${BLEED + SAFE}mm}
.side>.art{position:absolute;inset:0;overflow:hidden}
.side>.safe{position:absolute;inset:calc(var(--b) + max(${SAFE}mm, var(--pad, 4mm)));display:flex;flex-direction:column;overflow:hidden}
.side img.logo{display:block;object-fit:contain;object-position:var(--logo-pos,left center)}
[dir="rtl"] .side img.logo{--logo-pos:right center}
.side .qr svg{display:block;width:100%;height:auto}
.side .ltr{direction:ltr;unicode-bidi:isolate}
[dir="rtl"] .side *{letter-spacing:0!important}
.guides{position:absolute;inset:0;pointer-events:none}
.guides i{position:absolute;display:block}
.guides .g-trim{inset:var(--b);outline:.2mm dashed #00a3e0}
.guides .g-safe{inset:var(--safe);outline:.2mm dashed #e6007e}
.sheet .slot{position:absolute;overflow:hidden}
.sheet .slot>.side{position:absolute}
.sheet .marks{position:absolute;left:0;top:0}
.sheet .slug{position:absolute;font:4.6pt/1.3 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#555;overflow-wrap:anywhere}
.sheet .slug span{white-space:nowrap}
.legend{font-size:13px;color:#4a4a4f;text-align:center;max-width:640px}
.legend .k-trim{color:#0088bb}.legend .k-safe{color:#c4006b}
@media print{
  html,body{width:var(--page-w);height:var(--page-h)}
  body{background:none;padding:0;display:block;min-height:0}
  .person,.view,.preview,.pair{display:block}
  figcaption,.legend{display:none}
  .page{box-shadow:none;break-after:page}
  .page.last{break-after:auto}
  .guides{display:none}
  .print-guides .guides{display:block}
}`;

// Shrink each side's text in small steps until it fits the safe area.
// Runs again after web fonts load and before printing.
const FIT_SCRIPT = `(function(){function over(s){return s.scrollHeight>s.clientHeight+1||s.scrollWidth>s.clientWidth+1}
function fit(){var bad=0;document.querySelectorAll('.side').forEach(function(c){var b=c.querySelector('.safe');var s=1;c.style.setProperty('--scale','1');while(b&&over(b)&&s>0.6){s=Math.round((s-0.025)*1000)/1000;c.style.setProperty('--scale',String(s));}c.setAttribute('data-scale',String(s));if(b&&over(b))bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickSize(id) {
  if (!SIZES[id]) throw new Error(`unknown size "${id}"; use one of: ${Object.keys(SIZES).join(', ')}`);
  return id;
}

function fontLink(themes, docs) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []).concat(hasArabic(docs) ? ARABIC_FONTS : []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=block">`;
}

/** Everything a theme needs, with every user string already escaped. */
export function context(doc, theme, sizeId) {
  const s = (k) => (typeof doc[k] === 'string' ? doc[k].trim() : '');
  const contacts = [];
  if (s('phone')) contacts.push({ key: 'phone', value: esc(s('phone')), ltr: true });
  if (s('email')) contacts.push({ key: 'email', value: esc(s('email')), ltr: true });
  if (s('website')) contacts.push({ key: 'website', value: esc(displayUrl(s('website'))), ltr: true });
  const socials = Array.isArray(doc.socials) ? doc.socials.filter((x) => typeof x === 'string' && x.trim()).map((x) => esc(x.trim())) : [];
  let vcard = null;
  if (doc.qr === true) {
    try {
      vcard = buildVcard(doc).text;
    } catch {
      vcard = null; // validate() reports this; render leaves the code out
    }
  }
  const logoOk = typeof doc.logo === 'string' && LOGO.test(doc.logo);
  return {
    size: sizeId,
    name: esc(s('name')),
    title: esc(s('title')),
    company: esc(s('company')),
    address: lines(s('address')),
    message: lines(s('message')),
    initials: esc(initials(s('name'))),
    contacts,
    socials,
    hasQr: Boolean(vcard),
    hasLogo: logoOk,
    /** One contact value; LTR values (phone, email, web) stay isolated in RTL text. */
    val: (c) => (c.ltr ? `<span class="ltr" dir="ltr">${c.value}</span>` : c.value),
    logo: (cls = '') => (logoOk ? `<img class="logo ${cls}" src="${esc(doc.logo)}" alt="${esc(s('company') || s('name'))} logo">` : ''),
    qr: (cls = '') => {
      if (!vcard) return '';
      const { dark = '#111111', light = '#ffffff' } = theme.qr || {};
      return `<div class="qr ${cls}">${qrSvg(vcard, { dark, light, title: esc(`Contact card for ${s('name')}`) })}</div>`;
    },
  };
}

/** One side of one card. */
function side(doc, theme, sizeId, face, { guides = true, style = '' } = {}) {
  const size = SIZES[sizeId];
  const ctx = context(doc, theme, sizeId);
  const out = theme[face](ctx);
  const { art = '', body = '' } = typeof out === 'string' ? { body: out } : out;
  return `<div class="side side-${face} theme-${theme.id} size-${sizeId}" style="--w:${size.w}mm;--h:${size.h}mm${style}">
<div class="art" aria-hidden="true">${art}</div>
<div class="safe">${body}</div>${guides ? '<div class="guides" aria-hidden="true"><i class="g-trim"></i><i class="g-safe"></i></div>' : ''}
</div>`;
}

function page({ title, lang, themes, docs, pageW, pageH, body, webfonts, printGuides }) {
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending"${printGuides ? ' class="print-guides"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, docs) : ''}
<style>
@page{size:${pageW}mm ${pageH}mm;margin:0}
:root{--page-w:${pageW}mm;--page-h:${pageH}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

const round = (n) => Math.round(n * 1000) / 1000;

/** Crop marks for a sheet: short lines in the margin, one per cut, kept clear of the bleed. */
function cropMarks(L) {
  const { sheet, cols, rows, x0, y0, size, markLen } = L;
  const x1 = round(x0 + cols * size.w);
  const y1 = round(y0 + rows * size.h);
  const gap = BLEED;
  const seg = [];
  for (let c = 0; c <= cols; c++) {
    const x = round(x0 + c * size.w);
    seg.push([x, round(y0 - gap - markLen), x, round(y0 - gap)], [x, round(y1 + gap), x, round(y1 + gap + markLen)]);
  }
  for (let r = 0; r <= rows; r++) {
    const y = round(y0 + r * size.h);
    seg.push([round(x0 - gap - markLen), y, round(x0 - gap), y], [round(x1 + gap), y, round(x1 + gap + markLen), y]);
  }
  const d = seg.map(([a, b, c, e]) => `M${a} ${b}L${c} ${e}`).join('');
  return `<svg class="marks" aria-hidden="true" width="${sheet.w}mm" height="${sheet.h}mm" viewBox="0 0 ${sheet.w} ${sheet.h}"><path d="${d}" stroke="#000" stroke-width="0.12" fill="none"/></svg>`;
}

/** One sheet side: cards in their slots, crop marks and a slug line. */
function sheetPage(items, L, theme, sizeId, face, slug, last) {
  const b = BLEED;
  const slots = face === 'front' ? L.front : L.back;
  const cells = items
    .map(({ doc, card, person }, i) => {
      const cell = slots[i];
      const left = round(cell.x - (cell.bleed.left ? b : 0));
      const top = round(cell.y - (cell.bleed.top ? b : 0));
      const w = round(L.size.w + (cell.bleed.left ? b : 0) + (cell.bleed.right ? b : 0));
      const h = round(L.size.h + (cell.bleed.top ? b : 0) + (cell.bleed.bottom ? b : 0));
      const inner = `;left:${cell.bleed.left ? 0 : -b}mm;top:${cell.bleed.top ? 0 : -b}mm`;
      return `<div class="slot" data-slot="${i}" data-r="${cell.r}" data-c="${cell.c}" data-card="${card}" data-person="${person}" style="left:${left}mm;top:${top}mm;width:${w}mm;height:${h}mm">${side(doc, theme, sizeId, face, { guides: false, style: inner })}</div>`;
    })
    .join('');
  // The slug sits in the bottom margin, below the bleed, between the first two crop marks.
  const slugX = round(L.x0 + 3);
  const slugY = round(L.y0 + L.rows * L.size.h + b + 0.8);
  return `<div class="page sheet sheet-${face}${last ? ' last' : ''}" style="width:${L.sheet.w}mm;height:${L.sheet.h}mm">${cells}${cropMarks(L)}<div class="slug" style="left:${slugX}mm;top:${slugY}mm;width:${round(L.size.w - 6)}mm">${slug}</div></div>`;
}

function options(docs, { theme, size } = {}) {
  const first = docs[0] || {};
  return { t: pickTheme(theme || first.theme || DEFAULT_THEME), sizeId: pickSize(size || first.size || DEFAULT_SIZE) };
}

/**
 * Render cards for one person or a team.
 *   sheet: undefined for one page per side, or "a4" / "letter" for imposed sheets
 *   copies: cards per person on sheets (default: a full sheet each)
 *   back: false to leave the backs out
 */
export function renderCards(docs, { theme, size, sheet, duplex = 'long', copies, back = true, guides = false, webfonts = true } = {}) {
  if (!Array.isArray(docs) || !docs.length) throw new Error('nothing to render: no cards');
  const { t, sizeId } = options(docs, { theme, size });
  const sz = SIZES[sizeId];
  const lang = docs[0].lang || 'en';
  const title = docs.length === 1 ? docs[0].name : `${docs[0].company || docs[0].name} team cards`;
  const faces = back ? ['front', 'back'] : ['front'];

  if (!sheet) {
    const pageW = round(sz.w + 2 * BLEED);
    const pageH = round(sz.h + 2 * BLEED);
    const people = docs.map((doc, pi) => {
      const views = faces
        .map((face, fi) => {
          const last = pi === docs.length - 1 && fi === faces.length - 1;
          return `<figure class="view"><div class="page${last ? ' last' : ''}">${side(doc, t, sizeId, face)}</div><figcaption>${face === 'front' ? 'Front' : 'Back'} · ${esc(doc.name)}</figcaption></figure>`;
        })
        .join('');
      return `<section class="person" aria-label="${esc(doc.name)}">${views}</section>`;
    });
    const legend = `<p class="legend">${esc(sz.label)} with ${BLEED} mm bleed. <span class="k-trim">Blue dashes: trim line.</span> <span class="k-safe">Pink dashes: safe area.</span> Guides do not print.</p>`;
    return page({ title, lang, themes: [t], docs, pageW, pageH, body: legend + people.join('\n'), webfonts, printGuides: guides });
  }

  const L = impose(sizeId, sheet, duplex);
  const per = copies === undefined ? L.up : copies;
  if (!Number.isInteger(per) || per < 1) throw new Error('copies must be a whole number of at least 1');
  const queue = docs.flatMap((doc, person) => Array.from({ length: per }, () => ({ doc, person }))).map((q, card) => ({ ...q, card }));
  const sheets = [];
  for (let i = 0; i < queue.length; i += L.up) sheets.push(queue.slice(i, i + L.up));
  const flip = duplex === 'long' ? 'flip on long edge' : 'flip on short edge';
  const body = sheets
    .map((items, si) => {
      const who = [...new Set(items.map((q) => q.doc.name))];
      const label = who.length === 1 ? esc(who[0]) : `${who.length} people`;
      return faces
        .map((face, fi) => {
          const parts = ['bizcard-md', label, esc(sz.label), `${L.up}-up`, `sheet ${si + 1} of ${sheets.length}`, face, back ? `duplex, ${flip}` : ''].filter(Boolean);
          const slug = parts.map((p) => `<span>${p}</span>`).join(' · ');
          const last = si === sheets.length - 1 && fi === faces.length - 1;
          return sheetPage(items, L, t, sizeId, face, slug, last);
        })
        .join('\n');
    })
    .join('\n');
  return page({ title, lang, themes: [t], docs, pageW: L.sheet.w, pageH: L.sheet.h, body, webfonts, printGuides: false });
}

/** Render one person's card. */
export function renderCard(doc, opts = {}) {
  return renderCards([doc], opts);
}

/** The same card in several themes, front and back, for the user to pick one. */
export function renderPreview(doc, { themes, size, webfonts = true } = {}) {
  const ids = themes || [doc.theme || DEFAULT_THEME, ...THEME_IDS.filter((id) => id !== (doc.theme || DEFAULT_THEME))].slice(0, 3);
  const list = ids.map(pickTheme);
  const sizeId = pickSize(size || doc.size || DEFAULT_SIZE);
  const sz = SIZES[sizeId];
  const body = list
    .map(
      (t) =>
        `<figure class="preview"><div class="pair"><div class="page">${side(doc, t, sizeId, 'front', { guides: false })}</div><div class="page">${side(doc, t, sizeId, 'back', { guides: false })}</div></div><figcaption><b>${esc(t.id)}</b> · ${esc(t.label)}</figcaption></figure>`,
    )
    .join('\n');
  return page({ title: `${doc.name || 'Card'}: themes`, lang: doc.lang || 'en', themes: list, docs: [doc], pageW: round(sz.w + 2 * BLEED), pageH: round(sz.h + 2 * BLEED), body, webfonts, printGuides: false });
}

export { SHEETS };
