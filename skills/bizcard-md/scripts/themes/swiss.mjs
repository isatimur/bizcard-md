// Swiss: International Typographic Style. One grotesk, flush left, ragged
// right, a strict column grid, black on white with one signal red. The back
// is a full red field with the company set large in white.

const INK = '#0d0d0d';
const RED = '#e2001a';
const SANS = '"Hanken Grotesk","Helvetica Neue",Helvetica,Arial,"Noto Kufi Arabic",sans-serif';
const LABEL = { phone: 'T', email: 'E', website: 'W' };

export default {
  id: 'swiss',
  label: 'Swiss modernist',
  mood: 'Grotesk on a strict grid, flush left; black, white and one signal red; a red back.',
  fonts: ['Hanken+Grotesk:wght@400;500;600;800'],
  qr: { dark: INK, light: '#ffffff' },
  front: (ctx) => ({
    art: '<i class="sw-bar"></i>',
    body: `<div class="sw-head"><p class="sw-company" dir="auto"><i class="sw-sq" aria-hidden="true"></i>${ctx.company || '&#8203;'}</p>${ctx.logo('sw-logo')}</div>
<div class="sw-id"><h1 class="sw-name" dir="auto">${ctx.name}</h1>${ctx.title ? `<p class="sw-title" dir="auto">${ctx.title}</p>` : ''}</div>
<div class="sw-grid">${ctx.contacts.map((c) => `<p><b>${LABEL[c.key]}</b>${ctx.val(c)}</p>`).join('')}${ctx.socials.map((s) => `<p><b>@</b><span dir="auto">${s.replace(/^@/, '')}</span></p>`).join('')}${ctx.address ? `<p class="sw-addr"><b>A</b><span dir="auto">${ctx.address}</span></p>` : ''}</div>`,
  }),
  back: (ctx) => ({
    body: `<div class="sw-back${ctx.hasQr ? ' has-qr' : ''}">
<div class="sw-top">${ctx.message ? `<p class="sw-msg" dir="auto">${ctx.message}</p>` : '<p></p>'}${ctx.qr('sw-qr')}</div>
<p class="sw-big" dir="auto">${ctx.company || ctx.name}</p>
</div>`,
  }),
  css: `
.theme-swiss{--pad:4.6mm;background:#fff;color:${INK};font-family:${SANS};font-size:calc(var(--scale,1) * 7.2pt);line-height:1.25}
.theme-swiss .sw-bar{position:absolute;inset-inline-start:0;top:0;width:calc(var(--b) + 2.2mm);height:calc(var(--b) + 9mm);background:${RED}}
.theme-swiss .safe{justify-content:space-between}
.theme-swiss .safe>*{flex:none}
.theme-swiss .sw-head{display:flex;justify-content:space-between;align-items:flex-start;gap:3mm}
.theme-swiss .sw-company{font-weight:800;font-size:1em;letter-spacing:-.005em;display:flex;align-items:center;gap:.55em;white-space:nowrap}
.theme-swiss .sw-sq{display:inline-block;width:.7em;height:.7em;background:${RED};flex:none}
.theme-swiss img.sw-logo{height:6mm;max-width:24mm;--logo-pos:right center}
.theme-swiss .sw-name{font-weight:800;font-size:2.25em;line-height:.98;letter-spacing:-.035em}
.theme-swiss .sw-title{margin-top:.3em;font-weight:500;font-size:1.06em;color:#5b5b5b}
.theme-swiss .sw-grid{display:grid;grid-template-columns:1fr 1fr;column-gap:3.5mm;row-gap:.2em;padding-top:1.6mm;border-top:.3mm solid ${INK};font-size:.95em;font-weight:500}
.theme-swiss .sw-grid p{display:flex;gap:.6em;white-space:nowrap;min-width:0}
.theme-swiss .sw-grid b{color:${RED};font-weight:800;width:.8em;flex:none}
.theme-swiss .sw-grid .sw-addr{grid-column:1 / -1;white-space:normal}
.theme-swiss.size-square .sw-grid{grid-template-columns:1fr}
.theme-swiss.size-square .sw-name{font-size:1.9em}
.theme-swiss.side-back{background:${RED};color:#fff}
.theme-swiss .sw-back{display:flex;flex-direction:column;justify-content:space-between;height:100%}
.theme-swiss .sw-top{display:flex;justify-content:space-between;align-items:flex-start;gap:4mm}
.theme-swiss .sw-msg{font-weight:500;font-size:1.05em;line-height:1.3;max-width:44mm}
.theme-swiss .sw-qr{width:19mm;flex:none;outline:.8mm solid #fff}
.theme-swiss .sw-big{font-weight:800;font-size:3.1em;line-height:.92;letter-spacing:-.045em;padding-bottom:.14em}
.theme-swiss .sw-back.has-qr .sw-big{font-size:2.5em;max-width:calc(100% - 23mm)}
.theme-swiss.size-square .sw-big{font-size:2.3em}
.theme-swiss.size-square .sw-back.has-qr .sw-big{font-size:1.8em;max-width:100%}
.theme-swiss.size-square .sw-qr{width:17mm}
`,
};
