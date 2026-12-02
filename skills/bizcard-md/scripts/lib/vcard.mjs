// Build a compact vCard 3.0 for the QR code on the back of a card.
// The QR encoder holds at most 213 bytes, so optional fields drop out in a
// fixed order (address, then title, website, company) until the card fits.

export const QR_MAX_BYTES = 213;

const bytes = (s) => new TextEncoder().encode(s).length;

/** Escape a vCard text value: backslash, comma, semicolon, newline. */
export function vEsc(value) {
  return String(value ?? '')
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/[,;]/g, (c) => `\\${c}`)
    .replace(/\r\n?|\n/g, '\\n');
}

function nameParts(name) {
  const words = String(name ?? '').trim().split(/\s+/);
  if (words.length < 2) return [words[0] || '', ''];
  return [words[words.length - 1], words.slice(0, -1).join(' ')];
}

const website = (url) => {
  const u = String(url ?? '').trim();
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
};

/**
 * The vCard text and the optional fields it had to leave out.
 * Throws when even name, phone and email do not fit.
 */
export function buildVcard(doc) {
  const [family, given] = nameParts(doc.name);
  const core = [`N:${vEsc(family)};${vEsc(given)};;;`, `FN:${vEsc(doc.name)}`];
  if (doc.phone) core.push(`TEL:${vEsc(doc.phone)}`);
  if (doc.email) core.push(`EMAIL:${vEsc(doc.email)}`);
  // Optional fields, most important first. They drop from the end.
  const optional = [];
  if (doc.company) optional.push(['company', `ORG:${vEsc(doc.company)}`]);
  if (doc.website) optional.push(['website', `URL:${vEsc(website(doc.website))}`]);
  if (doc.title) optional.push(['title', `TITLE:${vEsc(doc.title)}`]);
  if (doc.address) optional.push(['address', `ADR:;;${vEsc(doc.address)};;;;`]);
  const wrap = (body) => ['BEGIN:VCARD', 'VERSION:3.0', ...body, 'END:VCARD'].join('\n');
  const dropped = [];
  let text = wrap([...core, ...optional.map((o) => o[1])]);
  while (bytes(text) > QR_MAX_BYTES && optional.length) {
    dropped.unshift(optional.pop()[0]);
    text = wrap([...core, ...optional.map((o) => o[1])]);
  }
  if (bytes(text) > QR_MAX_BYTES) {
    throw new Error(`the QR vCard needs ${bytes(text)} bytes for name, phone and email; the limit is ${QR_MAX_BYTES}. Shorten them or set "qr": false`);
  }
  return { text, dropped };
}
