// Mono: a developer's card set like a terminal session. JetBrains Mono on
// near-black, amber phosphor for the prompt and the cursor, a faint dot grid.
// The back runs `cat` on the message and offers the contact as a QR code.

const BG = '#0c0d0b';
const TEXT = '#ebe7d9';
const AMBER = '#ffb000';
const DIM = '#7d7a6e';
const TEAL = '#7fd1c1';
const MONO = '"JetBrains Mono","SF Mono",Menlo,Consolas,"Noto Kufi Arabic",monospace';
const KEY = { phone: 'tel', email: 'mail', website: 'web' };

const handle = (ctx) => (ctx.contacts.find((c) => c.key === 'email')?.value.split('@')[0] || 'me').slice(0, 14);

export default {
  id: 'mono',
  label: 'Developer mono',
  mood: 'Terminal session in JetBrains Mono: amber prompt and cursor, key: value contacts, dot grid.',
  fonts: ['JetBrains+Mono:wght@400;500;700;800'],
  qr: { dark: BG, light: TEXT },
  front: (ctx) => ({
    art: '<i class="mo-grid"></i>',
    body: `<p class="mo-prompt" dir="ltr"><span class="mo-path">~/${handle(ctx)}</span> <span class="mo-amb">$</span> whoami</p>
<div class="mo-id"><h1 class="mo-name" dir="auto">${ctx.name}<i class="mo-cursor" aria-hidden="true"></i></h1>${ctx.title || ctx.company ? `<p class="mo-cm" dir="auto"><span class="mo-slash" aria-hidden="true">// </span>${ctx.title}${ctx.title && ctx.company ? ' @ ' : ''}${ctx.company}</p>` : ''}</div>
<dl class="mo-kv">${ctx.contacts.map((c) => `<div><dt>${KEY[c.key]}</dt><dd>${ctx.val(c)}</dd></div>`).join('')}${ctx.socials.map((s) => `<div><dt>at</dt><dd dir="auto">${s}</dd></div>`).join('')}${ctx.address ? `<div class="mo-addr"><dt>loc</dt><dd dir="auto">${ctx.address}</dd></div>` : ''}</dl>`,
  }),
  back: (ctx) => ({
    art: '<i class="mo-grid"></i>',
    body: `<div class="mo-back${ctx.hasQr ? ' has-qr' : ''}">
<div class="mo-words"><p class="mo-prompt" dir="ltr"><span class="mo-amb">$</span> cat hello.txt</p>${ctx.message ? `<p class="mo-msg" dir="auto">${ctx.message}</p>` : `<p class="mo-msg mo-init" dir="auto">[${ctx.initials}]</p>`}${ctx.hasLogo ? ctx.logo('mo-logo') : ''}<p class="mo-exit" dir="ltr"><span class="mo-amb">$</span> <i class="mo-cursor" aria-hidden="true"></i></p></div>
${ctx.hasQr ? `<figure class="mo-qrbox">${ctx.qr('mo-qr')}<figcaption>scan → contact.vcf</figcaption></figure>` : ''}
</div>`,
  }),
  css: `
.theme-mono{--pad:4.4mm;background:${BG};color:${TEXT};font-family:${MONO};font-size:calc(var(--scale,1) * 6.7pt);line-height:1.38;font-variant-ligatures:none}
.theme-mono .mo-grid{position:absolute;inset:0;background-image:radial-gradient(circle,rgba(235,231,217,.13) .18mm,transparent .24mm);background-size:2.5mm 2.5mm;background-position:calc(var(--b) + 1.25mm) calc(var(--b) + 1.25mm)}
.theme-mono .safe{justify-content:space-between}
.theme-mono .safe>*{flex:none}
.theme-mono .mo-prompt{color:${DIM};white-space:nowrap}
.theme-mono .mo-path{color:${TEAL}}
.theme-mono .mo-amb{color:${AMBER};font-weight:700}
.theme-mono .mo-name{font-weight:800;font-size:1.95em;line-height:1.05;letter-spacing:-.035em;color:${TEXT}}
.theme-mono .mo-cursor{display:inline-block;width:.5em;height:.95em;margin-inline-start:.18em;vertical-align:-.1em;background:${AMBER}}
.theme-mono .mo-cm{margin-top:.3em;color:${DIM}}
.theme-mono .mo-slash{color:${AMBER}}
.theme-mono .mo-kv{display:flex;flex-direction:column;gap:.05em}
.theme-mono .mo-kv div{display:flex;gap:.9em;white-space:nowrap}
.theme-mono .mo-kv dt{color:${AMBER};width:2.6em;flex:none;direction:ltr}
.theme-mono .mo-kv dt::after{content:":";color:${DIM}}
.theme-mono .mo-kv .mo-addr{white-space:normal}
.theme-mono .mo-kv dd{min-width:0}
.theme-mono.size-square .mo-name{font-size:1.55em}
.theme-mono.size-square .mo-kv{font-size:.92em}
.theme-mono .mo-back{display:flex;justify-content:space-between;align-items:stretch;gap:4mm;height:100%}
.theme-mono .mo-words{display:flex;flex-direction:column;gap:.5em;min-width:0}
.theme-mono .mo-msg{font-size:1.18em;line-height:1.35;color:${TEXT};max-width:56mm}
.theme-mono .mo-init{font-weight:800;font-size:2.6em;color:${AMBER};letter-spacing:-.04em}
.theme-mono .mo-exit{margin-top:auto;color:${DIM}}
.theme-mono img.mo-logo{height:5mm;max-width:24mm;filter:grayscale(1) invert(1) brightness(1.4)}
.theme-mono .mo-qrbox{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1mm;flex:none}
.theme-mono .mo-qr{width:19mm;border-radius:.6mm;overflow:hidden}
.theme-mono .mo-qrbox figcaption{font-size:.78em;color:${DIM};white-space:nowrap}
.theme-mono.size-square .mo-back.has-qr{flex-direction:column;align-items:stretch;justify-content:space-between;gap:2mm}
.theme-mono.size-square .mo-back.has-qr .mo-exit{display:none}
.theme-mono.size-square .mo-back.has-qr .mo-msg{font-size:1em;max-width:none}
.theme-mono.size-square .mo-back.has-qr .mo-qrbox{align-self:flex-end;align-items:flex-end}
.theme-mono.size-square .mo-qr{width:18mm}
`,
};
