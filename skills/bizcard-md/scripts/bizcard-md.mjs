#!/usr/bin/env node
// bizcard-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderCards, renderPreview } from './lib/render.mjs';
import { csvToPeople } from './lib/csv.mjs';
import { buildVcard } from './lib/vcard.mjs';
import { SIZES, SIZE_IDS, DEFAULT_SIZE, SHEETS, SHEET_IDS, DUPLEX_IDS, impose } from './lib/sizes.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `bizcard-md ${VERSION}: print-ready business cards with bleed and crop marks

Usage:
  bizcard-md validate <card.json> [--csv team.csv]
  bizcard-md render   <card.json> [--csv team.csv] [--theme <id>] [--size eu|us|square]
                      [--sheet a4|letter] [--duplex long|short] [--copies <n>]
                      [--no-back] [--guides] [--out cards.html]
  bizcard-md preview  <card.json> [--themes a,b,c] [--size eu|us|square] [--out previews.html]
  bizcard-md vcard    <card.json>                     print the vCard the QR code holds
  bizcard-md pdf      <cards.html> [--out cards.pdf]  (needs Playwright)
  bizcard-md themes [--json]
  bizcard-md help | --version

Without --sheet, render writes one page per card side: trim size plus 3 mm
bleed. With --sheet, it imposes the cards on A4 or US Letter with crop marks,
fronts and backs on alternate pages, ready for double-sided printing.

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Sizes:  ${SIZE_IDS.map((id) => `${id} (${SIZES[id].label})`).join(', ')}
Sheets: ${SHEET_IDS.join(', ')}; ${SIZE_IDS.map((id) => `${id} ${impose(id, 'a4').up}-up on A4, ${impose(id, 'letter').up}-up on Letter`).join('; ')}
Options:
  --csv <file>    One card per row; columns: name, title, company, phone, email,
                  website, address, socials (split on |), message.
  --copies <n>    Cards per person on sheets (default: a full sheet each).
  --duplex        long (default): flip on the long edge; short: on the short edge.
  --guides        Print the trim and safe-area guides too (for proofs).
  --no-back       Fronts only.
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'no-back', 'guides']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readText(file, what) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${what} ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the card JSON file.');
  const text = readText(file, 'card');
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Read the card (and the team CSV), validate every card, print warnings, throw on errors. */
function loadCards(file, csvFile) {
  const base = readDoc(file);
  if (csvFile === true) throw new UsageError('--csv needs a file name.');
  let docs = [base];
  if (csvFile) {
    const { errors } = validate(base);
    if (errors.length) throw new Error(`${file}: ${plural(errors.length, 'problem')}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
    try {
      docs = csvToPeople(readText(csvFile, 'CSV'), base);
    } catch (e) {
      throw new Error(`${csvFile}: ${e.message.replace(/^CSV: /, '')}`);
    }
  }
  const problems = [];
  docs.forEach((doc, i) => {
    const where = csvFile ? `${csvFile} row ${i + 2} (${doc.name || 'no name'})` : file;
    const { errors, warnings } = validate(doc);
    for (const w of warnings) process.stderr.write(`warning: ${where}: ${w}\n`);
    for (const e of errors) problems.push(csvFile ? `${where}: ${e}` : e);
  });
  if (problems.length) {
    throw new Error(`${file}${csvFile ? ` + ${csvFile}` : ''}: ${plural(problems.length, 'problem')}\n${problems.map((e) => `  - ${e}`).join('\n')}`);
  }
  return docs;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: card.json -> card.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const docs = loadCards(file, args.csv);
      process.stdout.write(`ok: ${file}${args.csv ? ` + ${args.csv}` : ''} is valid (${plural(docs.length, 'card')})\n`);
      return;
    }
    case 'render': {
      const theme = option(args.theme, THEME_IDS, 'theme');
      const size = option(args.size, SIZE_IDS, 'size');
      const sheet = option(args.sheet, SHEET_IDS, 'sheet');
      const duplex = option(args.duplex, DUPLEX_IDS, 'duplex') || 'long';
      let copies;
      if (args.copies !== undefined) {
        copies = Number(args.copies);
        if (!Number.isInteger(copies) || copies < 1 || copies > 1000) throw new UsageError('--copies needs a whole number from 1 to 1000.');
        if (!sheet) throw new UsageError('--copies works with --sheet a4 or --sheet letter.');
      }
      const docs = loadCards(file, args.csv);
      const t = theme || docs[0].theme || DEFAULT_THEME;
      const s = size || docs[0].size || DEFAULT_SIZE;
      const back = !args['no-back'];
      const out = typeof args.out === 'string' ? args.out : nextTo(file, sheet ? `-${sheet}.html` : '.html');
      write(out, renderCards(docs, { theme: t, size: s, sheet, duplex, copies, back, guides: Boolean(args.guides), webfonts }));
      if (sheet) {
        const L = impose(s, sheet, duplex);
        const cards = docs.length * (copies ?? L.up);
        const sheets = Math.ceil(cards / L.up);
        process.stdout.write(`wrote ${out}: theme ${t}, ${SIZES[s].label}, ${L.up}-up on ${SHEETS[sheet].label}, ${plural(sheets, 'sheet')}, ${plural(sheets * (back ? 2 : 1), 'page')}${back ? `, duplex: flip on ${duplex} edge` : ''}\n`);
      } else {
        process.stdout.write(`wrote ${out}: theme ${t}, ${SIZES[s].label} + 3 mm bleed, ${plural(docs.length, 'card')}, ${plural(docs.length * (back ? 2 : 1), 'page')}\n`);
      }
      return;
    }
    case 'preview': {
      const [doc] = loadCards(file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((x) => x.trim()).filter(Boolean) : undefined;
      if (args.themes === true) throw new UsageError(`--themes needs a list such as ${THEME_IDS.slice(0, 3).join(',')}`);
      for (const t of themes || []) option(t, THEME_IDS, 'themes');
      const size = option(args.size, SIZE_IDS, 'size');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      const html = renderPreview(doc, { themes, size, webfonts });
      write(out, html);
      const shown = (html.match(/<figure class="preview">/g) || []).length;
      process.stdout.write(`wrote ${out}: ${plural(shown, 'theme')}, front and back\n`);
      return;
    }
    case 'vcard': {
      const [doc] = loadCards(file);
      const { text, dropped } = buildVcard(doc);
      process.stdout.write(`${text}\n`);
      if (dropped.length) process.stderr.write(`note: left out ${dropped.join(', ')} to fit the QR code\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${plural(pages, 'page')}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(12)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
