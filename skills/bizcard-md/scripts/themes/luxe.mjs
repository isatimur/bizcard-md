// Luxe: black stock with gold foil. A high-contrast Didone for the name,
// widely tracked geometric capitals for the details, hairline foil rules,
// and a foil monogram in a double ring on the back.

const BLACK = '#0f0e0d';
const IVORY = '#ebe4d3';
const DIDONE = '"Bodoni Moda","Didot","Bodoni 72","Noto Naskh Arabic",serif';
const GEO = '"Jost","Futura","Avenir Next","Century Gothic","Noto Kufi Arabic",sans-serif';
// Brushed gold: warm darks, a bright band, a second softer band.
const FOIL = 'linear-gradient(118deg,#7d5e26 0%,#c9a45a 18%,#f6e3a6 31%,#fff6d4 36%,#c89c4c 50%,#9b7533 62%,#e8cd86 78%,#b58d43 92%,#7a5a22 100%)';
const foilText = `background-image:${FOIL};background-size:100% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent`;

export default {
  id: 'luxe',
  label: 'Dark luxe foil',
  mood: 'Black stock, gold foil Didone, tracked capitals; a foil monogram in a double ring.',
  fonts: ['Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700', 'Jost:wght@300;400;500'],
  qr: { dark: BLACK, light: '#efe6cc' },
  front: (ctx) => ({
    body: `<div class="lx-top"><p class="lx-company" dir="auto">${ctx.company || '&#8203;'}</p>${ctx.hasLogo ? ctx.logo('lx-logo') : `<p class="lx-mini" dir="auto">${ctx.initials}</p>`}</div>
<div class="lx-id"><h1 class="lx-name" dir="auto">${ctx.name}</h1>${ctx.title ? `<p class="lx-title" dir="auto">${ctx.title}</p>` : ''}</div>
<div class="lx-foot"><i class="lx-rule" aria-hidden="true"></i>${ctx.contacts.map((c) => `<p>${ctx.val(c)}</p>`).join('')}${ctx.socials.map((s) => `<p dir="auto">${s}</p>`).join('')}${ctx.address ? `<p class="lx-addr" dir="auto">${ctx.address}</p>` : ''}</div>`,
  }),
  back: (ctx) => ({
    body: `<div class="lx-back${ctx.hasQr ? ' has-qr' : ''}">
<div class="lx-center"><div class="lx-seal"><i class="lx-ring" aria-hidden="true"></i><p class="lx-mono" dir="auto">${ctx.initials}</p></div>${ctx.message ? `<p class="lx-msg" dir="auto">${ctx.message}</p>` : ''}${ctx.company ? `<p class="lx-company" dir="auto">${ctx.company}</p>` : ''}</div>
${ctx.qr('lx-qr')}
</div>`,
  }),
  css: `
.theme-luxe{--pad:5.5mm;background:radial-gradient(130% 120% at 25% 15%,#1d1b18 0%,${BLACK} 55%,#070707 100%);color:${IVORY};font-family:${GEO};font-weight:300;font-size:calc(var(--scale,1) * 7pt)}
.theme-luxe .safe{justify-content:space-between}
.theme-luxe .safe>*{flex:none}
.theme-luxe .lx-top{display:flex;justify-content:space-between;align-items:flex-start;gap:3mm}
.theme-luxe .lx-company{font-weight:400;font-size:.78em;letter-spacing:.34em;text-transform:uppercase;${foilText}}
.theme-luxe .lx-mini{font-family:${DIDONE};font-style:italic;font-size:1.5em;line-height:1;${foilText}}
.theme-luxe img.lx-logo{height:6mm;max-width:22mm;--logo-pos:right center;filter:sepia(1) saturate(2.2) hue-rotate(-8deg) brightness(1.05)}
.theme-luxe .lx-name{font-family:${DIDONE};font-weight:500;font-size:2.55em;line-height:1;letter-spacing:-.01em;padding-bottom:.06em;${foilText}}
.theme-luxe .lx-title{margin-top:.55em;font-weight:400;font-size:.78em;letter-spacing:.3em;text-transform:uppercase;color:rgba(235,228,211,.72)}
.theme-luxe .lx-foot{display:flex;flex-direction:column;gap:.18em;font-size:.98em;letter-spacing:.04em}
.theme-luxe .lx-foot p{white-space:nowrap}
.theme-luxe .lx-rule{display:block;width:11mm;height:.22mm;margin-bottom:1.6mm;background:${FOIL}}
.theme-luxe .lx-addr{white-space:normal!important;color:rgba(235,228,211,.7)}
.theme-luxe.size-square .lx-name{font-size:2.05em}
.theme-luxe.side-back{background:radial-gradient(90% 90% at 50% 45%,#1f1c18 0%,${BLACK} 60%,#060606 100%)}
.theme-luxe .lx-back{display:flex;align-items:center;justify-content:center;height:100%;gap:6mm}
.theme-luxe .lx-center{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2.2mm;min-width:0}
.theme-luxe .lx-seal{position:relative;width:20mm;height:20mm;display:grid;place-items:center;flex:none}
.theme-luxe .lx-ring{position:absolute;inset:0;border-radius:50%;background:${FOIL};-webkit-mask:radial-gradient(circle,transparent 9.55mm,#000 9.6mm,#000 9.85mm,transparent 9.9mm),radial-gradient(circle,transparent 8.75mm,#000 8.8mm,#000 8.92mm,transparent 8.97mm);mask:radial-gradient(circle,transparent 9.55mm,#000 9.6mm,#000 9.85mm,transparent 9.9mm),radial-gradient(circle,transparent 8.75mm,#000 8.8mm,#000 8.92mm,transparent 8.97mm)}
.theme-luxe .lx-mono{font-family:${DIDONE};font-style:italic;font-weight:500;font-size:7.6mm;line-height:1;letter-spacing:-.03em;padding:0 .08em .08em;${foilText}}
.theme-luxe .lx-msg{font-family:${DIDONE};font-style:italic;font-weight:400;font-size:1.12em;line-height:1.35;color:${IVORY};max-width:58mm}
.theme-luxe .lx-back .lx-company{font-size:.72em}
.theme-luxe .lx-qr{width:19mm;flex:none;padding:.7mm;background:${FOIL}}
.theme-luxe .lx-back.has-qr{justify-content:space-between}
.theme-luxe .lx-back.has-qr .lx-center{align-items:flex-start;text-align:start}
.theme-luxe.size-square .lx-back.has-qr{flex-direction:column;justify-content:center;gap:2.5mm}
.theme-luxe.size-square .lx-back.has-qr .lx-center{align-items:center;text-align:center}
.theme-luxe.size-square .lx-back.has-qr .lx-seal{display:none}
.theme-luxe.size-square .lx-qr{width:18mm}
`,
};
