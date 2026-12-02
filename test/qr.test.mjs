// The QR encoder (copied from menu-md) is checked against an independent
// decoder, jsQR (a dev dependency). The vCards it carries must decode back
// byte for byte, Arabic names included.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { qrMatrix, qrSvg } from '../skills/bizcard-md/scripts/lib/qr.mjs';
import { buildVcard, vEsc, QR_MAX_BYTES } from '../skills/bizcard-md/scripts/lib/vcard.mjs';
import { csvToPeople } from '../skills/bizcard-md/scripts/lib/csv.mjs';

let jsQR = null;
try {
  jsQR = (await import('jsqr')).default;
} catch {
  /* jsqr not installed: the decode tests skip */
}
const skip = !jsQR && 'jsqr not installed (npm install)';

function decode(matrix, scale = 4) {
  const quiet = 4;
  const n = (matrix.length + quiet * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return;
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const i = (((y + quiet) * scale + dy) * n + (x + quiet) * scale + dx) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  }));
  return jsQR(px, n, n);
}

const SAMPLES = [
  'https://x.co',
  'https://isatimur.github.io/bizcard-md/',
  'Café · carte · 日本語',
  `https://card.example/${'a'.repeat(120)}`,
  `https://card.example/${'b'.repeat(190)}`,
];

for (const text of SAMPLES) {
  test(`QR decodes back to the same text (${text.length} chars)`, { skip }, () => {
    const result = decode(qrMatrix(text));
    assert.ok(result, 'decoder found no QR code');
    assert.equal(result.data, text);
  });
}

test('QR picks the smallest version that fits, and rejects too much text', () => {
  assert.equal(qrMatrix('https://x.co').length, 21);
  assert.equal(qrMatrix(`https://card.example/${'b'.repeat(190)}`).length, 57);
  assert.throws(() => qrMatrix('x'.repeat(214)), /too long/);
});

test('QR SVG has a quiet zone and the colours asked for', () => {
  const svg = qrSvg('https://x.co', { dark: '#1b2745', light: '#eeece5' });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 29 29"'));
  assert.ok(svg.includes('fill="#eeece5"') && svg.includes('fill="#1b2745"'));
});

test('vCard: escaping and field order', () => {
  assert.equal(vEsc('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const { text, dropped } = buildVcard({ name: 'Ada Brook', title: 'Engineer', company: 'Brook, Lane & Co', phone: '+44 7700 900001', email: 'ada@brook.example', website: 'brook.example' });
  assert.deepEqual(dropped, []);
  assert.equal(text, ['BEGIN:VCARD', 'VERSION:3.0', 'N:Brook;Ada;;;', 'FN:Ada Brook', 'TEL:+44 7700 900001', 'EMAIL:ada@brook.example', 'ORG:Brook\\, Lane & Co', 'URL:https://brook.example', 'TITLE:Engineer', 'END:VCARD'].join('\n'));
  const long = buildVcard({ name: 'Ada Brook', phone: '1', email: 'a@b.example', company: 'c'.repeat(60), website: 'w'.repeat(40), title: 't'.repeat(70), address: 'a'.repeat(120) });
  assert.deepEqual(long.dropped, ['title', 'address']);
  assert.ok(new TextEncoder().encode(long.text).length <= QR_MAX_BYTES);
});

// Every card in the examples (team CSV included) with qr: true.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const cards = [];
for (const f of fs.readdirSync(exDir).filter((x) => x.endsWith('.json'))) {
  const base = JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'));
  const csv = path.join(exDir, f.replace(/\.json$/, '.csv'));
  for (const doc of fs.existsSync(csv) ? csvToPeople(fs.readFileSync(csv, 'utf8'), base) : [base]) if (doc.qr) cards.push(doc);
}

test('vCard QR codes decode back byte for byte (every example, Arabic too)', { skip }, () => {
  assert.ok(cards.length >= 5);
  assert.ok(cards.some((d) => /\p{Script=Arabic}/u.test(d.name)));
  for (const doc of cards) {
    const { text } = buildVcard(doc);
    const result = decode(qrMatrix(text));
    assert.ok(result, `${doc.name}: decoder found no QR code`);
    assert.equal(result.data, text, doc.name);
    assert.match(result.data, new RegExp(`FN:${doc.name}`));
  }
});
