// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and layout;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCard, renderCards, renderPreview } from '../skills/bizcard-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/bizcard-md/scripts/themes/index.mjs';
import { SIZE_IDS } from '../skills/bizcard-md/scripts/lib/sizes.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const TEXT_FIELDS = ['name', 'title', 'company', 'phone', 'email', 'website', 'address', 'message'];
const base = { name: 'Ada Brook', title: 'Engineer', company: 'Brook', phone: '+44 1', email: 'a@b.example', website: 'b.example', address: 'One Road', message: 'Hello', socials: ['@ada'] };

const TAGS = /<(img|svg|iframe|b|script|object|embed)\b/gi;
const tagCount = (html) => (html.match(TAGS) || []).length;

/** The same text with the HTML special characters swapped for "x": the clean twin of an attack. */
const defang = (v) => (typeof v === 'string' ? v.replace(/[<>"'&]/g, 'x') : Array.isArray(v) ? v.map(defang) : v);
const defangDoc = (doc) => Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, k === 'logo' ? undefined : defang(v)]));

/**
 * render(docs) must give the same tags as render(clean twins of docs), with no
 * on* handler and no javascript: link or source in any tag.
 */
function assertSafe(render, docs, label) {
  const html = render(docs);
  const clean = render(docs.map(defangDoc));
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only (the fit script)`);
  assert.equal(tagCount(html), tagCount(clean), `${label}: injected tag`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    // Look at attribute names only: drop quoted values, which hold escaped text.
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: outside a quoted value in ${tag.slice(0, 80)}`);
    for (const [, name, value] of tag.matchAll(/\s([a-z:-]+)\s*=\s*"([^"]*)"/gi)) {
      if (/^(href|src|action|xlink:href)$/i.test(name)) assert.doesNotMatch(value, /^\s*javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
    }
  }
}
const one = (opts) => ([doc]) => renderCard(doc, opts);

const LAYOUTS = [{}, { sheet: 'a4' }, { sheet: 'letter', duplex: 'short' }];

test('attack strings in every field, theme and layout are escaped', () => {
  for (const theme of THEME_IDS) {
    for (const layout of LAYOUTS) {
      const opts = { theme, ...layout, copies: layout.sheet ? 1 : undefined };
      for (const attack of ATTACKS) {
        for (const field of TEXT_FIELDS) {
          assertSafe(one(opts), [{ ...base, [field]: attack }], `${field}/${theme}/${layout.sheet || 'card'}: ${attack}`);
        }
        assertSafe(one(opts), [{ ...base, socials: [attack, attack] }], `socials/${theme}: ${attack}`);
      }
    }
  }
});

test('the QR code and the logo stay safe', () => {
  for (const theme of THEME_IDS) {
    // The vCard text goes into the QR matrix, and the name into its <title>.
    assertSafe(one({ theme }), [{ ...base, qr: true, name: '</title><script>alert(1)</script>' }], `qr/${theme}`);
    for (const logo of ['javascript:alert(1)', 'https://x.example/a.png" onerror="alert(1)', 'data:text/html,<script>alert(1)</script>']) {
      const html = renderCard({ ...base, logo }, { theme });
      assert.doesNotMatch(html, /<img/, `logo/${theme}: an unsafe logo is left out`);
      assertSafe(one({ theme }), [{ ...base, logo }], `logo/${theme}: ${logo}`);
    }
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderCard({ ...base, lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(one({}), [{ ...base, lang: 'en" onload="alert(1)' }], 'lang');
});

test('preview and team sheets escape too', () => {
  const evil = { ...base, name: ATTACKS[0], title: ATTACKS[1], company: ATTACKS[2], message: ATTACKS[3] };
  assertSafe(([doc]) => renderPreview(doc), [evil], 'preview');
  assertSafe((docs) => renderCards(docs, { sheet: 'a4', copies: 2 }), [evil, { ...base, name: ATTACKS[4] }], 'team sheet');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { name: text(10), title: text(12), company: text(10), address: text(20), message: text(30), socials: [text(8)] };
    const theme = THEME_IDS[i % THEME_IDS.length];
    const size = SIZE_IDS[i % SIZE_IDS.length];
    try {
      assertSafe(one({ theme, size }), [doc], `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
