// Validate a card document. Zero dependencies: this mirrors schema/bizcard-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { SIZE_IDS } from './sizes.mjs';
import { charCount } from './text.mjs';
import { buildVcard } from './vcard.mjs';

export const LIMITS = { name: 48, title: 70, company: 60, phone: 32, email: 64, website: 64, address: 120, message: 160 };
export const SOCIALS_MAX = 4;
export const SOCIAL_LIMIT = 48;
export const LOGO_MAX = 400000;
export const REQUIRED = ['name'];
export const FIELDS = ['$schema', 'name', 'title', 'company', 'phone', 'email', 'website', 'address', 'socials', 'logo', 'message', 'qr', 'theme', 'size', 'lang'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
/** A logo is an https URL or an inline image (data URI). Nothing else reaches the page. */
export const LOGO = /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|gif|webp|svg\+xml)(;base64)?,[^\s"'<>]+)$/i;

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.name !== 'string' || doc.name.trim() === '') errors.push('"name" is required and must be non-empty text');
  for (const key of ['$schema', 'title', 'company', 'phone', 'email', 'website', 'address', 'logo', 'message', 'theme', 'size', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) {
      errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}. A card has little room: shorten it.`);
    }
  }
  if (typeof doc.email === 'string' && doc.email && !EMAIL.test(doc.email.trim())) errors.push(`"email" is "${doc.email}"; write it as name@domain.tld`);
  if (doc.socials !== undefined) {
    if (!Array.isArray(doc.socials) || doc.socials.some((s) => typeof s !== 'string')) errors.push('"socials" must be a list of text, such as ["github.com/kenji", "@kenji.codes"]');
    else {
      if (doc.socials.length > SOCIALS_MAX) errors.push(`"socials" has ${doc.socials.length} entries; the limit is ${SOCIALS_MAX}`);
      doc.socials.forEach((s, i) => {
        if (charCount(s) > SOCIAL_LIMIT) errors.push(`"socials[${i}]" has ${charCount(s)} characters; the limit is ${SOCIAL_LIMIT}`);
      });
    }
  }
  if (typeof doc.logo === 'string') {
    if (doc.logo.length > LOGO_MAX) errors.push(`"logo" is ${doc.logo.length} characters; the limit is ${LOGO_MAX}. Use a smaller image or an https URL.`);
    else if (!LOGO.test(doc.logo)) errors.push('"logo" must be an https:// URL or a data:image/png, jpeg, gif, webp or svg+xml URI');
  }
  if (doc.qr !== undefined && typeof doc.qr !== 'boolean') errors.push('"qr" must be true or false');
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.size === 'string' && !SIZE_IDS.includes(doc.size)) errors.push(`"size" is "${doc.size}"; use one of: ${SIZE_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.qr === true && !errors.length) {
    if (!doc.phone && !doc.email) warnings.push('the QR code holds a contact with no phone and no email; add one of them');
    try {
      const { dropped } = buildVcard(doc);
      if (dropped.length) warnings.push(`the QR vCard leaves out ${dropped.join(', ')} to fit; the card itself still prints them`);
    } catch (e) {
      errors.push(e.message);
    }
  }
  return { errors, warnings };
}
