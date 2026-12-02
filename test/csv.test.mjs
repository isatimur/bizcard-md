// Team CSV: parsing the cases real exports hit, merging rows over the card,
// and clear errors for the mistakes people make.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, csvToPeople, headerKey } from '../skills/bizcard-md/scripts/lib/csv.mjs';

test('parse: BOM, CRLF, quoted commas, escaped quotes, newlines in quotes, blank lines', () => {
  const text = '﻿name,title\r\n"Ward, Ann","Says ""hi"""\r\n\r\n"Bo\nChen",Dev\n';
  assert.deepEqual(parseCsv(text), [['name', 'title'], ['Ward, Ann', 'Says "hi"'], ['Bo\nChen', 'Dev']]);
  assert.throws(() => parseCsv('name\n"open'), /no closing quote/);
  assert.equal(headerKey(' Job Title '), 'job_title');
});

test('rows merge over the base card; empty cells keep the base value', () => {
  const base = { $schema: 'x', name: 'Company', company: 'Halden', website: 'h.example', theme: 'swiss', qr: true };
  const people = csvToPeople('Name,Title,Phone,Socials\nAnn Lee,Fitter,,@ann | ann.example\nBo Chen,,+1 202 555 0100,\n', base);
  assert.equal(people.length, 2);
  assert.deepEqual(people[0], { name: 'Ann Lee', company: 'Halden', website: 'h.example', theme: 'swiss', qr: true, title: 'Fitter', socials: ['@ann', 'ann.example'] });
  assert.equal(people[1].phone, '+1 202 555 0100');
  assert.equal(people[1].title, undefined);
  assert.equal(base.name, 'Company', 'the base card is not changed');
});

test('clear errors: empty file, no name column, unknown column, header only, extra cells', () => {
  assert.throws(() => csvToPeople(''), /empty/);
  assert.throws(() => csvToPeople('title\nX'), /needs a "name" column/);
  assert.throws(() => csvToPeople('name,theme\nA,mono'), /unknown column "theme"/);
  assert.throws(() => csvToPeople('name,title\n'), /no people/);
  assert.throws(() => csvToPeople('name\nA,B'), /row 2 has more cells/);
});
