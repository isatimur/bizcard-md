# bizcard-md

[![CI](https://github.com/isatimur/bizcard-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/bizcard-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/bizcard-md)](https://github.com/isatimur/bizcard-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-1d4a37)](https://isatimur.github.io/bizcard-md/)

Describe yourself in a sentence, get print-ready business cards with crop marks.

![Five business cards made by bizcard-md on a green cutting mat](site/og.png)

bizcard-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/bizcard-md/

## What it does

- Turns a sentence about you into a small card file, and the file into print-ready cards, front and back.
- Prints one card with 3 mm bleed for a print shop, or ten to a sheet of A4 or US Letter with crop marks.
- Mirrors the backs so each one lands behind its own front when you print on both sides.
- Sizes: EU 85 × 55 mm, US 3.5 × 2 in, square 55 × 55 mm.
- Adds an optional QR code on the back. Scan it and a phone saves the contact.
- Makes cards for a whole team from a CSV file.
- Ships five themes, each with its own type, layout and back.
- Escapes all user text, and sets right-to-left cards for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/bizcard-md
/plugin install bizcard-md@bizcard-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/bizcard-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/bizcard-md render card.json --sheet a4
```

## Ask your agent

> Cards for me: Kenji Arroyo, freelance backend developer, Chicago. Put a QR code on the back.

The skill will:

1. Ask for the details it does not have yet, such as a phone number.
2. Write a small `card.json` and validate it.
3. Show your card in three themes, so you can pick one.
4. Render the cards and open them for you to print.

The skill never invents phone numbers, emails or addresses.

## Themes

| | |
| --- | --- |
| ![Letterpress: an Arabic name in a classic serif on cotton stock](site/shots/therapist-front.jpg) **letterpress**: serif on cotton stock | ![Swiss: grotesk name on white with a red square](site/shots/architect-front.jpg) **swiss**: grotesk on a strict grid |
| ![Luxe: gold serif name on near-black](site/shots/photographer-front.jpg) **luxe**: gold foil-like serif on black | ![Mono: a terminal prompt with the name and contacts](site/shots/developer-front.jpg) **mono**: a terminal on a dot grid |
| ![Studio: blue band, big yellow initials, bold name](site/shots/baker-front.jpg) **studio**: colour blocks and big initials | |

More in [skills/bizcard-md/references/themes.md](skills/bizcard-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/bizcard-md.mjs <command>`.

```text
bizcard-md validate <card.json> [--csv team.csv]
bizcard-md render   <card.json> [--csv team.csv] [--theme <id>] [--size eu|us|square]
                    [--sheet a4|letter] [--duplex long|short] [--copies <n>] [--guides] [--no-back] [--out cards.html]
bizcard-md preview  <card.json> [--themes a,b,c] [--size eu|us|square] [--out previews.html]
bizcard-md vcard    <card.json>                     # print the vCard the QR code holds
bizcard-md pdf      <cards.html> [--out cards.pdf]  # only when Playwright is installed
bizcard-md themes
```

The input format is in [skills/bizcard-md/references/schema.md](skills/bizcard-md/references/schema.md) and [schema/bizcard-md.schema.json](schema/bizcard-md.schema.json). The people and businesses in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, imposition, QR, CSV, XSS, CLI and repo tests
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x size, and every sheet, prints at the right size (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

The QR encoder comes from [menu-md](https://github.com/isatimur/menu-md), with its decode test.

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
