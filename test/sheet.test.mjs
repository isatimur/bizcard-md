// Imposition tests: how many cards fit, where they go, crop marks, and that
// every back lands exactly behind its own front when printed double-sided.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impose, SIZES, SIZE_IDS, SHEETS, SHEET_IDS, BLEED, MIN_MARGIN } from '../skills/bizcard-md/scripts/lib/sizes.mjs';
import { renderCards } from '../skills/bizcard-md/scripts/lib/render.mjs';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg}: ${a} vs ${b}`);

test('10-up for EU and US cards on A4, and US cards on Letter', () => {
  assert.equal(impose('eu', 'a4').up, 10);
  assert.equal(impose('us', 'a4').up, 10);
  assert.equal(impose('us', 'letter').up, 10);
  assert.equal(impose('square', 'a4').up, 10);
  // EU cards are 5 mm too tall for five rows on Letter with room for crop marks.
  assert.equal(impose('eu', 'letter').up, 8);
  assert.equal(impose('square', 'letter').up, 9);
  const L = impose('eu', 'a4');
  assert.deepEqual([L.cols, L.rows], [2, 5]);
});

test('every grid fits its sheet with room for bleed and crop marks', () => {
  for (const s of SIZE_IDS) {
    for (const p of SHEET_IDS) {
      const L = impose(s, p);
      assert.ok(L.x0 >= MIN_MARGIN && L.y0 >= MIN_MARGIN, `${s}/${p}: margins ${L.x0} ${L.y0}`);
      near(L.x0 * 2 + L.cols * SIZES[s].w, SHEETS[p].w, `${s}/${p} centred across`);
      near(L.y0 * 2 + L.rows * SIZES[s].h, SHEETS[p].h, `${s}/${p} centred down`);
      assert.ok(L.markLen >= 2 && L.x0 - BLEED - L.markLen >= 1 && L.y0 - BLEED - L.markLen >= 1, `${s}/${p}: crop marks stay on the sheet`);
    }
  }
});

test('long-edge duplex: each back is the mirror of its front across the vertical axis', () => {
  for (const s of SIZE_IDS) {
    for (const p of SHEET_IDS) {
      const L = impose(s, p, 'long');
      L.front.forEach((f, i) => {
        const b = L.back[i];
        near(b.x, SHEETS[p].w - f.x - SIZES[s].w, `${s}/${p} slot ${i} x`);
        near(b.y, f.y, `${s}/${p} slot ${i} y`);
      });
    }
  }
});

test('short-edge duplex: each back is the mirror of its front across the horizontal axis', () => {
  for (const s of SIZE_IDS) {
    for (const p of SHEET_IDS) {
      const L = impose(s, p, 'short');
      L.front.forEach((f, i) => {
        const b = L.back[i];
        near(b.y, SHEETS[p].h - f.y - SIZES[s].h, `${s}/${p} slot ${i} y`);
        near(b.x, f.x, `${s}/${p} slot ${i} x`);
      });
    }
  }
});

test('outer edges get bleed; shared edges are cut through', () => {
  const L = impose('eu', 'a4');
  assert.deepEqual(L.front[0].bleed, { top: true, bottom: false, left: true, right: false });
  assert.deepEqual(L.front[9].bleed, { top: false, bottom: true, left: false, right: true });
  assert.deepEqual(L.front[4].bleed, { top: false, bottom: false, left: true, right: false });
});

// Pull slot positions out of the rendered HTML, page by page.
function slots(html) {
  return html.split('<div class="page sheet').slice(1).map((pg) =>
    [...pg.matchAll(/<div class="slot" data-slot="(\d+)" data-r="(\d+)" data-c="(\d+)" data-card="\d+" data-person="\d+" style="left:([\d.]+)mm;top:([\d.]+)mm;width:([\d.]+)mm;height:([\d.]+)mm"><div class="side [^"]*" style="--w:[\d.]+mm;--h:[\d.]+mm;left:(-?[\d.]+)mm;top:(-?[\d.]+)mm">/g)].map((m) => {
      const [slot, r, c, left, top, , , sl, st] = m.slice(1).map(Number);
      // The trim box of the card on the sheet.
      return { slot, r, c, x: left + sl + BLEED, y: top + st + BLEED };
    }),
  );
}

test('rendered sheets: backs sit behind their fronts, page after page (team of 4, 3 copies each)', () => {
  const team = ['Ann Lee', 'Bo Chen', 'Cy Diaz', 'Di Eko'].map((name) => ({ name, email: `${name.split(' ')[0].toLowerCase()}@x.example` }));
  for (const [size, sheet, duplex] of [['eu', 'a4', 'long'], ['us', 'letter', 'long'], ['eu', 'a4', 'short'], ['square', 'letter', 'long']]) {
    const L = impose(size, sheet, duplex);
    const html = renderCards(team, { size, sheet, duplex, copies: 3 });
    const pages = slots(html);
    const sheets = Math.ceil((4 * 3) / L.up);
    assert.equal(pages.length, sheets * 2, `${size}/${sheet}: fronts and backs alternate`);
    for (let s = 0; s < sheets; s++) {
      const front = pages[s * 2];
      const back = pages[s * 2 + 1];
      assert.equal(front.length, back.length);
      front.forEach((f, i) => {
        const b = back[i];
        assert.equal(b.slot, f.slot);
        if (duplex === 'long') {
          near(b.x, SHEETS[sheet].w - f.x - SIZES[size].w, `${size}/${sheet} sheet ${s} slot ${i} x`);
          near(b.y, f.y, `${size}/${sheet} sheet ${s} slot ${i} y`);
        } else {
          near(b.y, SHEETS[sheet].h - f.y - SIZES[size].h, `${size}/${sheet} sheet ${s} slot ${i} y`);
          near(b.x, f.x, `${size}/${sheet} sheet ${s} slot ${i} x`);
        }
      });
    }
    // The same card (and so the same person) is on the front and the back of each slot.
    const parts = html.split('<div class="page sheet').slice(1);
    const cards = (pg) => [...pg.matchAll(/data-card="(\d+)"/g)].map((m) => Number(m[1]));
    for (let s = 0; s < sheets; s++) {
      assert.deepEqual(cards(parts[s * 2 + 1]), cards(parts[s * 2]), `${size}/${sheet} sheet ${s}: same cards front and back`);
      const who = (pg) => [...pg.matchAll(/data-card="\d+" data-person="(\d+)"/g)].map((m) => Number(m[1]));
      assert.deepEqual(who(parts[s * 2 + 1]), who(parts[s * 2]));
    }
    const people = parts.filter((_, i) => i % 2 === 0).flatMap((pg) => [...pg.matchAll(/data-person="(\d+)"/g)].map((m) => Number(m[1])));
    assert.deepEqual(people, [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3], 'three copies of each person, in order');
  }
});

test('rendered sheets: a full sheet per person by default, crop marks and a slug', () => {
  const html = renderCards([{ name: 'Ann Lee' }], { sheet: 'a4' });
  assert.equal((html.match(/<div class="slot"/g) || []).length, 20, '10 fronts and 10 backs');
  assert.match(html, /@page\{size:210mm 297mm;margin:0\}/);
  assert.equal((html.match(/<svg class="marks"/g) || []).length, 2);
  assert.match(html, /<span>10-up<\/span>/);
  assert.match(html, /duplex, flip on long edge/);
  const L = impose('eu', 'a4');
  const marks = html.match(/<path d="([^"]+)" stroke="#000"/)[1].split('M').filter(Boolean);
  assert.equal(marks.length, 2 * (L.cols + 1) + 2 * (L.rows + 1));
  const front = renderCards([{ name: 'Ann Lee' }], { sheet: 'letter', back: false });
  assert.equal((front.match(/class="page sheet/g) || []).length, 1);
});
