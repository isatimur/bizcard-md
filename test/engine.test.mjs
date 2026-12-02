// Engine tests: validation, rendering, sizes, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, FIELDS, SOCIALS_MAX, LOGO_MAX } from '../skills/bizcard-md/scripts/lib/validate.mjs';
import { renderCard, renderCards, renderPreview } from '../skills/bizcard-md/scripts/lib/render.mjs';
import { textDir, langDir, esc, initials, displayUrl, lines } from '../skills/bizcard-md/scripts/lib/text.mjs';
import { SIZES, SIZE_IDS, BLEED } from '../skills/bizcard-md/scripts/lib/sizes.mjs';
import { csvToPeople } from '../skills/bizcard-md/scripts/lib/csv.mjs';
import { THEMES, THEME_IDS } from '../skills/bizcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'));
const base = { name: 'Ada Brook', title: 'Engineer', email: 'ada@brook.example', phone: '+44 7700 900001' };
const count = (html, re) => (html.match(re) || []).length;

test('at least five examples plus a team CSV, and every card in them is valid', () => {
  assert.ok(examples.length >= 6, 'six example cards');
  const csvs = fs.readdirSync(exDir).filter((f) => f.endsWith('.csv'));
  assert.ok(csvs.length >= 1, 'a team CSV');
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
  for (const c of csvs) {
    const people = csvToPeople(fs.readFileSync(path.join(exDir, c), 'utf8'), load(c.replace(/\.csv$/, '.json')));
    assert.equal(people.length, 4, `${c} has four people`);
    for (const p of people) assert.deepEqual(validate(p).errors, [], `${c}: ${p.name}`);
  }
  assert.ok(examples.some((f) => /\p{Script=Arabic}/u.test(load(f).name)), 'one example has an Arabic name');
  assert.deepEqual(new Set(examples.map((f) => load(f).theme)), new Set(THEME_IDS), 'the examples use every theme');
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ title: 'x' }).errors.join(), /"name" is required/);
  assert.match(validate({ name: '   ' }).errors.join(), /"name" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, name: 'x'.repeat(49) }).errors.join(), /49 characters; the limit is 48/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, size: 'a7' }).errors.join(), /"size" is "a7"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, title: 5 }).errors.join(), /"title" must be text/);
  assert.match(validate({ ...base, email: 'not an email' }).errors.join(), /name@domain/);
  assert.match(validate({ ...base, qr: 'yes' }).errors.join(), /"qr" must be true or false/);
  assert.match(validate({ ...base, socials: 'x' }).errors.join(), /list of text/);
  assert.match(validate({ ...base, socials: ['a', 'b', 'c', 'd', 'e'] }).errors.join(), /5 entries; the limit is 4/);
  assert.match(validate({ ...base, logo: 'javascript:alert(1)' }).errors.join(), /https:\/\/ URL or a data:image/);
  assert.match(validate({ ...base, logo: 'http://x.example/a.png' }).errors.join(), /https/);
  assert.match(validate({ ...base, logo: `data:image/png;base64,${'A'.repeat(LOGO_MAX)}` }).errors.join(), /limit is 400000/);
  assert.deepEqual(validate({ ...base, logo: 'https://x.example/logo.svg' }).errors, []);
  assert.deepEqual(validate({ ...base, logo: 'data:image/png;base64,iVBORw0KGgo=' }).errors, []);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: the QR vCard warns when it drops fields and fails when the core is too long', () => {
  const long = { ...base, qr: true, company: 'c'.repeat(60), address: 'a'.repeat(120) };
  assert.match(validate(long).warnings.join(), /leaves out address/);
  assert.match(validate({ name: 'A', qr: true }).warnings.join(), /no phone and no email/);
  const huge = { name: 'ن'.repeat(48), email: `${'e'.repeat(50)}@x.example`, phone: '1'.repeat(32), qr: true };
  assert.match(validate(huge).errors.join(), /QR vCard needs \d+ bytes/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, name: '🌿'.repeat(48) }).errors, []);
  assert.equal(validate({ ...base, name: '🌿'.repeat(49) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/bizcard-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/bizcard-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/bizcard-md.schema.json to skills/bizcard-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.size.enum, SIZE_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties), FIELDS);
  assert.equal(schema.properties.socials.maxItems, SOCIALS_MAX);
  assert.equal(schema.properties.logo.maxLength, LOGO_MAX);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('text helpers: initials, URLs, line breaks', () => {
  assert.equal(initials('Inês Valadares'), 'IV');
  assert.equal(initials('Kenji'), 'K');
  assert.equal(initials('Jan van der Berg'), 'JB');
  assert.equal(initials('ليلى الحداد'), 'لح');
  assert.equal(initials(''), '');
  assert.equal(displayUrl('https://www.arroyo.example/'), 'arroyo.example');
  assert.equal(lines('a <b>\n\n c'), 'a &lt;b&gt;<br>c');
});

test('render card layout: page = trim + bleed, front and back, every theme and size', () => {
  for (const theme of THEME_IDS) {
    for (const size of SIZE_IDS) {
      const html = renderCard(base, { theme, size });
      const s = SIZES[size];
      const w = Math.round((s.w + 2 * BLEED) * 1000) / 1000;
      const h = Math.round((s.h + 2 * BLEED) * 1000) / 1000;
      assert.match(html, new RegExp(`@page\\{size:${w}mm ${h}mm;margin:0\\}`), `${theme}/${size}`);
      assert.equal(count(html, /<div class="side side-front /g), 1);
      assert.equal(count(html, /<div class="side side-back /g), 1);
      assert.match(html, new RegExp(`theme-${theme} size-${size}`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>Ada Brook<\/title>/);
      assert.equal(count(html, /class="guides"/g), 2, 'guides on screen');
      assert.equal(count(html, /class="page last"/g), 1, 'one last page, so no blank page prints');
    }
  }
  assert.equal(count(renderCard(base, { back: false }), /class="side side-back/g), 0);
  assert.match(renderCard(base, { guides: true }), /class="print-guides"/);
});

test('render: options override the document; bad options throw', () => {
  assert.match(renderCard({ ...base, theme: 'mono' }), /theme-mono/);
  assert.match(renderCard({ ...base, theme: 'mono' }, { theme: 'luxe' }), /class="side side-front theme-luxe/);
  assert.throws(() => renderCard(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderCard(base, { size: 'a7' }), /unknown size/);
  assert.throws(() => renderCard(base, { sheet: 'a3' }), /unknown sheet/);
  assert.throws(() => renderCard(base, { sheet: 'a4', copies: 0 }), /copies/);
  assert.throws(() => renderCards([]), /no cards/);
  assert.doesNotMatch(renderCard(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderCard(base), /fonts\.googleapis/);
});

test('render: QR only when asked, logo only when safe', () => {
  assert.doesNotMatch(renderCard(base), /class="qr-svg"/);
  for (const theme of THEME_IDS) assert.equal(count(renderCard({ ...base, qr: true }, { theme }), /class="qr-svg"/g), 1, theme);
  const logo = 'data:image/svg+xml;base64,PHN2Zy8+';
  assert.match(renderCard({ ...base, logo, company: 'Brook' }, { theme: 'swiss' }), /<img class="logo sw-logo" src="data:image\/svg\+xml;base64,PHN2Zy8\+" alt="Brook logo">/);
  assert.doesNotMatch(renderCard({ ...base, logo: 'javascript:alert(1)' }), /<img/);
});

test('render: a team renders one card per person', () => {
  const team = ['A One', 'B Two', 'C Three'].map((name) => ({ ...base, name }));
  const html = renderCards(team);
  assert.equal(count(html, /side-front/g), 3);
  assert.match(html, /<title>A One team cards<\/title>/);
});

test('preview: three themes by default, front and back, with labels', () => {
  const html = renderPreview({ ...base, theme: 'mono' });
  assert.equal(count(html, /<figure class="preview">/g), 3);
  assert.match(html, /<b>mono<\/b>/, 'the card theme comes first');
  const all = renderPreview(base, { themes: THEME_IDS });
  assert.equal(count(all, /<figure class="preview">/g), THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(all, new RegExp(`<b>${id}</b> · ${esc(THEMES[id].label)}`));
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('he-IL'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { name: 'ليلى الحداد', title: 'معالجة نفسية', phone: '+44 7700 900236', lang: 'ar' };
  assert.deepEqual(validate(doc).errors, []);
  for (const theme of THEME_IDS) {
    const html = renderCard(doc, { theme });
    assert.match(html, /<html lang="ar" dir="rtl"/);
    assert.match(html, /ليلى الحداد/);
    assert.match(html, /<span class="ltr" dir="ltr">\+44 7700 900236<\/span>/, `${theme}: the phone stays left to right`);
    assert.match(html, /Noto\+Naskh\+Arabic/, 'Arabic web fonts load');
  }
  const jp = renderCard({ name: '山田 花子', title: 'デザイナー' });
  assert.match(jp, /山田 花子/);
  assert.match(jp, /<html lang="en" dir="ltr"/);
  assert.doesNotMatch(jp, /Noto\+Naskh\+Arabic/);
  assert.match(renderCard({ name: 'Ольга Смирнова', title: 'Архитектор' }), /Ольга Смирнова/);
});

test('every theme has an id, label, mood, fonts, QR colours, front, back and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    assert.equal(typeof t.front, 'function');
    assert.equal(typeof t.back, 'function');
    assert.match(t.qr.dark, /^#[0-9a-f]{6}$/i);
    assert.match(t.qr.light, /^#[0-9a-f]{6}$/i);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
    // Generic font families must come last, or the Arabic fallback never loads.
    for (const stack of t.css.match(/font-family:[^;}]+/g) || []) {
      assert.doesNotMatch(stack, /\b(serif|sans-serif|monospace)\s*,/, `${id}: generic family before a fallback in ${stack}`);
    }
  }
});
