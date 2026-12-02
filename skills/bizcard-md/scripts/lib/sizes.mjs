// Card sizes, sheet sizes and the imposition maths. All lengths in millimetres.

export const SIZES = {
  eu: { w: 85, h: 55, label: 'EU 85 × 55 mm' },
  us: { w: 88.9, h: 50.8, label: 'US 3.5 × 2 in' },
  square: { w: 55, h: 55, label: 'Square 55 × 55 mm' },
};
export const SIZE_IDS = Object.keys(SIZES);
export const DEFAULT_SIZE = 'eu';

export const SHEETS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const SHEET_IDS = Object.keys(SHEETS);

export const DUPLEX_IDS = ['long', 'short'];

/** Bleed around every card side. */
export const BLEED = 3;
/** Safe area: keep text this far inside the trim line. */
export const SAFE = 3;
/** Smallest sheet margin: room for the bleed and the crop marks. */
export const MIN_MARGIN = 8;
/** Most cards on one sheet. */
export const MAX_UP = 10;

const round = (n) => Math.round(n * 1000) / 1000;

/**
 * Lay cards out on a sheet in a grid with shared cuts (cards touch, one cut
 * between neighbours). The grid is centred, so the back of every card lands
 * on the back of its own front when the sheet is printed on both sides.
 *
 * duplex "long": flip on the long edge (book style), columns mirror.
 * duplex "short": flip on the short edge (tumble), rows mirror.
 */
export function impose(sizeId, sheetId, duplex = 'long') {
  const size = SIZES[sizeId];
  const sheet = SHEETS[sheetId];
  if (!size) throw new Error(`unknown size "${sizeId}"; use one of: ${SIZE_IDS.join(', ')}`);
  if (!sheet) throw new Error(`unknown sheet "${sheetId}"; use one of: ${SHEET_IDS.join(', ')}`);
  if (!DUPLEX_IDS.includes(duplex)) throw new Error(`unknown duplex "${duplex}"; use one of: ${DUPLEX_IDS.join(', ')}`);
  const maxCols = Math.floor((sheet.w - 2 * MIN_MARGIN) / size.w);
  const maxRows = Math.floor((sheet.h - 2 * MIN_MARGIN) / size.h);
  // The biggest full grid that fits, capped at MAX_UP cards.
  let cols = 1;
  let rows = 1;
  for (let c = 1; c <= maxCols; c++) {
    for (let r = 1; r <= maxRows; r++) {
      if (c * r <= MAX_UP && c * r > cols * rows) [cols, rows] = [c, r];
    }
  }
  const x0 = round((sheet.w - cols * size.w) / 2);
  const y0 = round((sheet.h - rows * size.h) / 2);
  const cell = (r, c) => ({
    r,
    c,
    x: round(x0 + c * size.w),
    y: round(y0 + r * size.h),
    // Outer edges get bleed; shared edges are cut through.
    bleed: { top: r === 0, bottom: r === rows - 1, left: c === 0, right: c === cols - 1 },
  });
  const front = [];
  const back = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      front.push(cell(r, c));
      back.push(duplex === 'long' ? cell(r, cols - 1 - c) : cell(rows - 1 - r, c));
    }
  }
  const markLen = round(Math.min(5, Math.max(2, Math.min(x0, y0) - BLEED - 1.5)));
  return { size, sheet, cols, rows, up: cols * rows, x0, y0, front, back, markLen, duplex };
}
