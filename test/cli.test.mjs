// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/bizcard-md/scripts/bizcard-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'bizcard-md.mjs');
const ENGINE = path.join(root, 'skills', 'bizcard-md', 'scripts', 'bizcard-md.mjs');
const example = path.join(root, 'examples', 'developer.json');
const team = path.join(root, 'examples', 'halden-team.json');
const teamCsv = path.join(root, 'examples', 'halden-team.csv');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bizcard-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /10-up on A4/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(1 card\)/);
  const bad = run(['validate', write('bad.json', { title: '', body: 'x', theme: 'neon' })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(bad.stderr, /"name" is required/);
  assert.match(bad.stderr, /use one of: letterpress/);
  const broken = run(['validate', write('broken.json', '{ "name": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + '{"name":"Ada Brook"}')]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate a team: every CSV row is checked, with its row number', () => {
  const ok = run(['validate', team, '--csv', teamCsv]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /4 cards/);
  const csv = write('bad.csv', 'name,email\nAnn Lee,ann@x.example\n,bo@x.example\nCy Diaz,not-an-email\n');
  const bad = run(['validate', team, '--csv', csv]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /row 3 .*"name" is required/);
  assert.match(bad.stderr, /row 4 \(Cy Diaz\): "email"/);
});

test('render one card: trim plus bleed pages, size and theme flags apply', () => {
  const out = path.join(tmp, 'out', 'card.html');
  const r = run(['render', example, '--theme', 'luxe', '--size', 'square', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme luxe, Square 55 × 55 mm \+ 3 mm bleed, 1 card, 2 pages/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="side side-front theme-luxe size-square"/);
  assert.match(html, /@page\{size:61mm 61mm;margin:0\}/);
});

test('render a team on sheets: CSV, copies, duplex', () => {
  const out = path.join(tmp, 'team.html');
  const r = run(['render', team, '--csv', teamCsv, '--sheet', 'letter', '--copies', '5', '--duplex', 'short', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /10-up on US Letter, 2 sheets, 4 pages, duplex: flip on short edge/);
  const html = fs.readFileSync(out, 'utf8');
  assert.equal((html.match(/<div class="slot"/g) || []).length, 40);
  assert.match(html, /Priya Raman/);
});

test('render defaults the output next to the input file', () => {
  const input = write('ada.json', { name: 'Ada Brook' });
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'ada.html')));
  assert.equal(run(['render', input, '--sheet', 'a4']).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'ada-a4.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders the chosen themes; vcard prints the QR text', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'letterpress,studio', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /2 themes/);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure class="preview">/g) || []).length, 2);
  const v = run(['vcard', example]);
  assert.equal(v.status, 0, v.stderr);
  assert.match(v.stdout, /^BEGIN:VCARD\nVERSION:3.0\n/);
  assert.match(v.stdout, /FN:Kenji Arroyo/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--size', 'a7']).status, 2);
  assert.equal(run(['render', example, '--sheet']).status, 2);
  assert.equal(run(['render', example, '--copies', '3']).status, 2, '--copies needs --sheet');
  assert.equal(run(['render', example, '--sheet', 'a4', '--copies', '0']).status, 2);
  assert.equal(run(['render', example, '--csv']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
