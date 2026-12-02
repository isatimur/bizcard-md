// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.
// A theme exports { id, label, mood, fonts, qr, css, front(ctx), back(ctx) }.
// front and back return { art, body }: art fills the bleed box, body sits
// inside the safe area. ctx holds escaped strings only (see lib/render.mjs).

import letterpress from './letterpress.mjs';
import swiss from './swiss.mjs';
import luxe from './luxe.mjs';
import studio from './studio.mjs';
import mono from './mono.mjs';

export const THEMES = Object.fromEntries([letterpress, swiss, luxe, studio, mono].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'swiss';
