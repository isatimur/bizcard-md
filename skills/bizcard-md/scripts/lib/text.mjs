// Text helpers: HTML escaping, text direction, line breaks and initials.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Escape, then turn each newline into <br>. */
export function lines(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split('\n')
    .map((l) => esc(l.trim()))
    .filter(Boolean)
    .join('<br>');
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const ARABIC = /\p{Script=Arabic}/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

/** True when any string in the value (deep) holds Arabic script. */
export function hasArabic(value) {
  return ARABIC.test(JSON.stringify(value ?? ''));
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

const seg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const firstGrapheme = (word) => (seg ? seg.segment(word)[Symbol.iterator]().next().value?.segment : [...word][0]) || '';

/** Initials for a monogram: first letter of the first and last word. */
export function initials(name) {
  const words = String(name ?? '')
    .split(/[\s\-‐–]+/u)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+/u, ''))
    .filter((w) => w && !/^(al|el|de|da|do|dos|van|von|der|la|le|du|di|bin|ibn|ال)$/iu.test(w));
  if (!words.length) return '';
  const first = firstGrapheme(words[0]);
  const last = words.length > 1 ? firstGrapheme(words[words.length - 1].replace(/^ال/u, '')) : '';
  return (first + last).toLocaleUpperCase();
}

/** A website for print: no scheme, no "www.", no trailing slash. */
export function displayUrl(url) {
  return String(url ?? '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}
