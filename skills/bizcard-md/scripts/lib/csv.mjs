// Team CSV: one row per person. RFC 4180 parser with the cases real exports
// hit: BOM, CRLF or LF or CR, quoted commas, "" escapes, newlines in quotes.
// Parser adapted from certificate-md (MIT).

/** Columns a team CSV may have. Everything else comes from the card JSON. */
export const PERSON_FIELDS = ['name', 'title', 'company', 'phone', 'email', 'website', 'address', 'socials', 'message'];

/** Parse CSV text into an array of rows (arrays of strings). */
export function parseCsv(input) {
  let text = String(input ?? '');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let wasQuoted = false;
  let line = 1;
  let quoteLine = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else {
        if (c === '\n') line++;
        field += c;
      }
      continue;
    }
    if (c === '"' && field === '' && !wasQuoted) {
      quoted = true;
      wasQuoted = true;
      quoteLine = line;
    } else if (c === ',') {
      row.push(field);
      field = '';
      wasQuoted = false;
    } else if (c === '\r' || c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      wasQuoted = false;
      if (c === '\r' && text[i + 1] === '\n') i++;
      line++;
    } else field += c;
  }
  if (quoted) throw new Error(`CSV: the quoted field that starts on line ${quoteLine} has no closing quote`);
  if (field !== '' || wasQuoted || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

/** Normalise a header cell: "Job Title" -> "job_title". */
export function headerKey(cell) {
  return cell.trim().toLowerCase().replace(/[^\p{L}\p{N}_.-]+/gu, '_').replace(/^_+|_+$/g, '');
}

/**
 * Turn CSV text into one card document per row, each merged over the base
 * card. The header row needs a "name" column. Empty cells keep the base value.
 * The "socials" cell splits on "|".
 */
export function csvToPeople(text, base = {}) {
  const rows = parseCsv(text);
  if (rows.length === 0) throw new Error('CSV: the file is empty. Add a header row with a "name" column, then one row per person.');
  const header = rows[0].map(headerKey);
  const unknown = header.filter((k) => k && !PERSON_FIELDS.includes(k));
  if (unknown.length) throw new Error(`CSV: unknown column${unknown.length > 1 ? 's' : ''} ${unknown.map((k) => `"${k}"`).join(', ')}; use: ${PERSON_FIELDS.join(', ')}`);
  if (!header.includes('name')) throw new Error(`CSV: the header row needs a "name" column (found: ${rows[0].join(', ')})`);
  if (rows.length === 1) throw new Error('CSV: the file has a header but no people. Add one row per person.');
  return rows.slice(1).map((cells, i) => {
    if (cells.slice(header.length).some((c) => c.trim() !== '')) {
      throw new Error(`CSV: row ${i + 2} has more cells than the header. Quote values that hold commas.`);
    }
    const doc = { ...base };
    delete doc.$schema;
    header.forEach((key, col) => {
      const value = (cells[col] ?? '').trim();
      if (!key) return;
      // A person needs their own name: an empty name cell fails validation for that row.
      if (key === 'name' && value === '') return void (doc.name = '');
      if (value === '') return;
      doc[key] = key === 'socials' ? value.split('|').map((s) => s.trim()).filter(Boolean) : value.replace(/\\n/g, '\n');
    });
    return doc;
  });
}
