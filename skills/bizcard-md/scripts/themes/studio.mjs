// Studio: a design studio's colour-block card. Cobalt field with giant
// cropped initials in sunflower, an expressive variable grotesk at heavy
// weight, and a sunflower back with the message set big.

const INK = '#121212';
const COBALT = '#2140ff';
const SUN = '#ffd23f';
const PINK = '#ff8fb1';
const SANS = '"Bricolage Grotesque","Avenir Next","Helvetica Neue",Arial,"Noto Kufi Arabic",sans-serif';

export default {
  id: 'studio',
  label: 'Studio colour block',
  mood: 'Cobalt block with giant cropped initials, heavy expressive grotesk, sunflower back.',
  fonts: ['Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..800'],
  qr: { dark: INK, light: '#ffffff' },
  front: (ctx) => ({
    art: `<div class="st-block"><span class="st-big" dir="auto">${ctx.initials}</span></div><i class="st-dot"></i>`,
    body: `<div class="st-col">
<div class="st-head">${ctx.hasLogo ? ctx.logo('st-logo') : ctx.company ? `<p class="st-company" dir="auto">${ctx.company}</p>` : ''}</div>
<div class="st-id"><h1 class="st-name" dir="auto">${ctx.name}</h1>${ctx.title ? `<p class="st-title" dir="auto">${ctx.title}</p>` : ''}</div>
<div class="st-contacts">${ctx.contacts.map((c) => `<p>${ctx.val(c)}</p>`).join('')}${ctx.socials.map((s) => `<p dir="auto">${s}</p>`).join('')}${ctx.address ? `<p class="st-addr" dir="auto">${ctx.address}</p>` : ''}</div>
</div>`,
  }),
  back: (ctx) => ({
    art: '<i class="st-arc"></i>',
    body: `<div class="st-back${ctx.hasQr ? ' has-qr' : ''}">
<p class="st-msg" dir="auto">${ctx.message || ctx.company || ctx.name}</p>
<div class="st-row">${ctx.company && ctx.message ? `<p class="st-pill" dir="auto">${ctx.company}</p>` : '<p></p>'}${ctx.qr('st-qr')}</div>
</div>`,
  }),
  css: `
.theme-studio{--pad:4.5mm;--block:calc(var(--w) * .36);background:#fff;color:${INK};font-family:${SANS};font-size:calc(var(--scale,1) * 7.2pt);line-height:1.22;font-variation-settings:"opsz" 14}
.theme-studio .st-block{position:absolute;top:0;bottom:0;inset-inline-start:0;width:calc(var(--b) + var(--block));background:${COBALT};overflow:hidden}
.theme-studio .st-big{position:absolute;inset-inline-start:calc(var(--b) + 2.2mm);bottom:calc(var(--b) - 4.2mm);font-family:${SANS};font-weight:800;font-size:23mm;line-height:.8;letter-spacing:-.01em;color:${SUN};font-variation-settings:"opsz" 96,"wdth" 75;white-space:nowrap}
.theme-studio .st-dot{position:absolute;top:calc(var(--b) + 4mm);inset-inline-start:calc(var(--b) + var(--block) - 2.6mm);width:5.2mm;height:5.2mm;border-radius:50%;background:${PINK}}
.theme-studio .st-col{display:flex;flex-direction:column;justify-content:space-between;height:100%;margin-inline-start:calc(var(--block) - var(--pad) + 5.5mm)}
.theme-studio .st-col>*{flex:none}
.theme-studio .st-company{font-weight:700;font-size:.92em;letter-spacing:.01em;color:${COBALT}}
.theme-studio img.st-logo{height:5.5mm;max-width:26mm}
.theme-studio .st-name{font-weight:800;font-size:2.05em;line-height:.95;letter-spacing:-.018em;word-spacing:.04em;font-variation-settings:"opsz" 48,"wdth" 90}
.theme-studio .st-title{margin-top:.35em;font-weight:500;font-size:1.02em;color:${COBALT}}
.theme-studio .st-contacts{font-size:.98em;font-weight:500;display:flex;flex-direction:column;gap:.1em}
.theme-studio .st-contacts p{white-space:nowrap}
.theme-studio .st-addr{white-space:normal!important;color:#555;font-weight:400}
.theme-studio.size-square{--block:0mm}
.theme-studio.size-square .st-block{inset-inline-start:0;width:auto;inset-inline-end:0;bottom:auto;height:calc(var(--b) + var(--h) * .34)}
.theme-studio.size-square .st-big{font-size:17mm;bottom:-3.2mm;inset-inline-start:calc(var(--b) + 3mm)}
.theme-studio.size-square .st-dot{top:calc(var(--b) + var(--h) * .34 - 2.6mm);inset-inline-start:auto;inset-inline-end:calc(var(--b) + 5mm)}
.theme-studio.size-square .st-col{margin-inline-start:0;padding-top:calc(var(--h) * .34 - var(--pad) + 3mm)}
.theme-studio.size-square .st-head{display:none}
.theme-studio.size-square .st-name{font-size:1.7em}
.theme-studio.size-square .st-contacts{font-size:.9em}
.theme-studio.side-back{background:${SUN}}
.theme-studio .st-arc{position:absolute;inset-inline-end:calc(var(--b) - 9mm);top:calc(var(--b) - 9mm);width:26mm;height:26mm;border-radius:50%;background:${COBALT}}
.theme-studio .st-back{display:flex;flex-direction:column;justify-content:space-between;height:100%}
.theme-studio .st-msg{font-weight:750;font-size:1.85em;line-height:1.04;letter-spacing:-.012em;word-spacing:.06em;max-width:54mm;font-variation-settings:"opsz" 36,"wdth" 92}
.theme-studio .st-back.has-qr .st-msg{font-size:1.65em}
.theme-studio .st-row{display:flex;justify-content:space-between;align-items:flex-end;gap:3mm}
.theme-studio .st-pill{font-weight:700;font-size:.9em;padding:.35em .9em .4em;border-radius:99px;background:${INK};color:${SUN};white-space:nowrap}
.theme-studio .st-qr{width:17mm;flex:none;padding:.6mm;background:#fff;border-radius:1mm}
.theme-studio.size-square .st-msg{font-size:1.55em;max-width:29mm}
.theme-studio.size-square .st-back.has-qr .st-msg{font-size:1.3em}
.theme-studio.size-square .st-qr{width:15mm}
`,
};
