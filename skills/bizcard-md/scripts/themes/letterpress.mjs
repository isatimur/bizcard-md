// Letterpress: navy ink pressed deep into soft cotton stock.
// Cormorant small caps, letterspaced; the impression comes from a dark top
// edge and a lit bottom edge on every letter. The back carries a blind
// (inkless) monogram pressed into the paper.

const PAPER = '#eeece5';
const INK = '#1b2745';
const SERIF = '"Cormorant Garamond","Cormorant","EB Garamond",Garamond,"Noto Naskh Arabic",serif';
const SC = '"Cormorant SC","Cormorant Garamond",Garamond,"Noto Naskh Arabic",serif';
// Cotton fibre: fine speckle plus long faint strands, drawn as SVG noise.
const FIBRE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .3 0 0 0 0 .26 0 0 0 .11 0'/%3E%3C/filter%3E%3Cfilter id='b'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .35' numOctaves='2' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .4 0 0 0 0 .38 0 0 0 0 .33 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23a)'/%3E%3Crect width='100%25' height='100%25' filter='url(%23b)'/%3E%3C/svg%3E")`;
// Inked impression: the top edge of the letter sits in shadow, the bottom catches light.
const PRESS = 'text-shadow:0 -.22pt .05pt rgba(10,14,30,.42),0 .32pt .12pt rgba(255,255,255,.92)';
// Blind impression: no ink, only the dent.
const BLIND = 'color:#e6e3db;text-shadow:0 -.5pt .3pt rgba(40,36,28,.30),0 .55pt .25pt rgba(255,255,255,.98),0 0 .1pt rgba(40,36,28,.15)';

const DOT = '<i class="lp-dot" aria-hidden="true">·</i>';
// Centred lines: phone · website, then email, then socials. Short lines keep the type large.
const contactLines = (ctx) => {
  const by = (k) => ctx.contacts.find((c) => c.key === k);
  const rows = [[by('phone'), by('website')].filter(Boolean).map(ctx.val), [by('email')].filter(Boolean).map(ctx.val), ctx.socials.map((s) => `<span dir="auto">${s}</span>`)];
  return rows
    .filter((r) => r.length)
    .map((r, i) => `<p class="lp-contacts${i === 2 ? ' lp-socials' : ''}">${r.join(DOT)}</p>`)
    .join('');
};

export default {
  id: 'letterpress',
  label: 'Letterpress',
  mood: 'Navy ink pressed deep into cotton stock; letterspaced small caps; a blind monogram on the back.',
  fonts: ['Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Cormorant+SC:wght@500;600;700'],
  qr: { dark: INK, light: PAPER },
  front: (ctx) => ({
    body: `<div class="lp-top">${ctx.hasLogo ? ctx.logo('lp-logo') : ctx.company ? `<p class="lp-company" dir="auto">${ctx.company}</p>` : ''}</div>
<div class="lp-mid"><h1 class="lp-name" dir="auto">${ctx.name}</h1>${ctx.title ? `<p class="lp-title" dir="auto">${ctx.title}</p>` : ''}</div>
<div class="lp-rule" aria-hidden="true"><i></i><b></b><i></i></div>
<div class="lp-foot">${contactLines(ctx)}${ctx.address ? `<p class="lp-addr" dir="auto">${ctx.address}</p>` : ''}</div>`,
  }),
  back: (ctx) => ({
    body: `<div class="lp-back${ctx.hasQr ? ' has-qr' : ''}">
<div class="lp-seal"><div class="lp-ring" aria-hidden="true"></div><p class="lp-mono" dir="auto">${ctx.initials}</p></div>
${ctx.message || ctx.company ? `<div class="lp-words">${ctx.message ? `<p class="lp-msg" dir="auto">${ctx.message}</p>` : ''}${ctx.company ? `<p class="lp-company lp-company-back" dir="auto">${ctx.company}</p>` : ''}</div>` : ''}
${ctx.qr('lp-qr')}
</div>`,
  }),
  css: `
.theme-letterpress{--pad:5mm;background-color:${PAPER};background-image:${FIBRE},radial-gradient(120% 90% at 30% 20%,rgba(255,255,255,.55),rgba(255,255,255,0) 60%),linear-gradient(180deg,#f1efe9,#e9e7df);color:${INK};font-family:${SERIF};font-size:calc(var(--scale,1) * 7.6pt)}
.theme-letterpress .safe{justify-content:space-between;align-items:center;text-align:center}
.theme-letterpress .safe>*{flex:none;max-width:100%}
.theme-letterpress .lp-top{min-height:1em}
.theme-letterpress .lp-company{font-family:${SC};font-weight:600;font-size:.86em;letter-spacing:.32em;text-transform:lowercase;font-variant:small-caps;padding-inline-start:.32em;${PRESS}}
.theme-letterpress img.lp-logo{height:6.5mm;max-width:30mm;--logo-pos:center;filter:grayscale(1) contrast(1.15) brightness(.55) sepia(.25) hue-rotate(185deg) saturate(1.6);mix-blend-mode:multiply}
.theme-letterpress .lp-name{font-family:${SC};font-weight:600;font-size:2.15em;line-height:1.02;letter-spacing:.12em;padding-inline-start:.12em;${PRESS}}
.theme-letterpress .lp-title{margin-top:.35em;font-style:italic;font-size:1.22em;letter-spacing:.01em;${PRESS}}
.theme-letterpress .lp-rule{display:flex;align-items:center;gap:1.6mm;width:24mm}
.theme-letterpress .lp-rule i{flex:1;height:.28mm;background:${INK};box-shadow:0 -.15pt 0 rgba(10,14,30,.35),0 .3pt 0 rgba(255,255,255,.9)}
.theme-letterpress .lp-rule b{width:1.1mm;height:1.1mm;background:${INK};transform:rotate(45deg);box-shadow:0 .3pt 0 rgba(255,255,255,.9)}
.theme-letterpress .lp-foot{display:flex;flex-direction:column;align-items:center;gap:.25em}
.theme-letterpress .lp-contacts{font-size:1.06em;font-weight:500;letter-spacing:.03em;white-space:nowrap;${PRESS}}
.theme-letterpress .lp-socials{font-style:italic;font-weight:400}
.theme-letterpress .lp-dot{font-style:normal;margin:0 .55em;opacity:.7}
.theme-letterpress .lp-addr{font-size:1em;font-style:italic;line-height:1.25;${PRESS}}
.theme-letterpress.size-square .lp-name{font-size:1.8em}
.theme-letterpress.size-square .lp-contacts{display:flex;flex-direction:column;align-items:center}
.theme-letterpress.size-square .lp-dot{display:none}
.theme-letterpress.size-square .lp-rule{width:16mm}
.theme-letterpress.side-back .safe{justify-content:center}
.theme-letterpress .lp-back{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.4mm;width:100%;height:100%}
.theme-letterpress .lp-seal{position:relative;display:grid;place-items:center;width:23mm;height:23mm;flex:none}
.theme-letterpress .lp-ring{position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 .5pt .4pt rgba(40,36,28,.28),inset 0 -.5pt .3pt rgba(255,255,255,.95),0 .5pt .3pt rgba(255,255,255,.95),0 -.4pt .3pt rgba(40,36,28,.22)}
.theme-letterpress .lp-ring::after{content:"";position:absolute;inset:1.3mm;border-radius:50%;box-shadow:inset 0 .4pt .3pt rgba(40,36,28,.24),inset 0 -.4pt .3pt rgba(255,255,255,.95)}
.theme-letterpress .lp-mono{font-family:${SERIF};font-style:italic;font-weight:500;font-size:8.6mm;line-height:1;letter-spacing:-.02em;${BLIND}}
.theme-letterpress .lp-words{display:flex;flex-direction:column;align-items:center;gap:.45em;max-width:62mm}
.theme-letterpress .lp-msg{font-style:italic;font-size:1.16em;line-height:1.3;${PRESS}}
.theme-letterpress .lp-company-back{font-size:.8em}
.theme-letterpress .lp-back.has-qr{display:grid;grid-template-columns:auto 1fr auto;align-items:center;column-gap:4mm}
.theme-letterpress .lp-back.has-qr .lp-seal{width:19mm;height:19mm}
.theme-letterpress .lp-back.has-qr .lp-mono{font-size:7mm}
.theme-letterpress .lp-back.has-qr .lp-words{align-items:center}
.theme-letterpress .lp-qr{width:20mm;padding:.9mm;border-radius:.6mm;box-shadow:inset 0 .4pt .3pt rgba(40,36,28,.25),inset 0 -.4pt .3pt rgba(255,255,255,.95)}
.theme-letterpress.size-square .lp-back.has-qr{display:flex;flex-direction:column;gap:2mm}
.theme-letterpress.size-square .lp-back.has-qr .lp-seal{display:none}
.theme-letterpress.size-square .lp-qr{width:19mm}
`,
};
