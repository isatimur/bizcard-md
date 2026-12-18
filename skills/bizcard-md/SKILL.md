---
name: bizcard-md
description: Make print-ready business cards from a sentence about a person or a team. Renders front and back as one HTML file, either one card with 3 mm bleed for a print shop or 10-up A4 or US Letter sheets with crop marks and duplex-aligned backs, with an optional vCard QR code. Use when the user wants business cards, visiting cards, contact cards, team cards from a list, or a card with a QR code.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/bizcard-md/
  repository: https://github.com/isatimur/bizcard-md
---

# bizcard-md

Turn a sentence about a person into business cards: a front with the name and contacts, and a back with a short line, a logo or a QR code. The output is one HTML file. The user prints it at home, sends it to a print shop, or saves it as PDF.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/bizcard-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/bizcard-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/bizcard-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/bizcard-md.mjs`.

## Rules

- **Never invent contact details.** Use only the phone numbers, emails, websites, addresses and handles the user gives. A wrong digit on a printed card cannot be fixed. Ask for what is missing.
- **Keep the user's words.** You may shorten a job title or the back line to fit, but show the user the change. Do not add slogans, claims or awards.
- **Keep the user's files.** Do not overwrite or delete their JSON or CSV.
- Write the card in the user's language. Set `lang` (for example `"ar"`) so Arabic, Hebrew, Persian and Urdu read right to left.

## Workflow

### 1. Collect the details

From the user's sentence, take the name, title, company and contacts. Ask in one message for what you do not have yet:

- phone, email, website (at least one way to reach them);
- an optional address, up to four social handles, and a short line for the back;
- a logo (an `https://` URL or a `data:image/...` URI), only if they have one;
- a QR code on the back (`"qr": true`): it holds a vCard, so a phone can save the contact;
- the size: EU 85 × 55 mm (default), US 3.5 × 2 in, or square 55 × 55 mm.

If the user says "no questions", take the defaults: size `eu`, theme `swiss`, QR code off, no back line. Say which defaults you took.

For a team, write one shared card file (company, website, address, logo, back line) and a CSV with one row per person. The CSV header names the columns: `name` is required; `title`, `phone`, `email`, `website`, `address`, `socials` (split on `|`) and `message` are optional. An empty cell keeps the shared value.

### 2. Write the JSON

Write `card.json` in the user's folder. Every field is in [references/schema.md](references/schema.md).

```json
{
  "name": "Kenji Arroyo",
  "title": "Freelance backend developer",
  "phone": "+1 312 555 0143",
  "email": "kenji@arroyo.example",
  "website": "arroyo.example",
  "socials": ["code.arroyo.example"],
  "message": "APIs, data pipelines and the quiet glue between them.",
  "qr": true,
  "theme": "mono",
  "size": "us"
}
```

### 3. Validate

```bash
node "ENGINE" validate card.json
node "ENGINE" validate team.json --csv team.csv
```

Fix every error and run it again. Read the warnings: the QR code holds at most 213 bytes, so it may leave out the address or the title. The printed card still shows them.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side, front and back, and ask the user to pick one. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview card.json --out card-previews.html
node "ENGINE" preview card.json --themes letterpress,luxe,mono --out card-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render and open

Ask how they will print, or take the default (one card for a print shop):

```bash
# One card per page side, trim size + 3 mm bleed. For a print shop.
node "ENGINE" render card.json --theme mono --out card.html

# Ten cards to a sheet with crop marks, backs mirrored for double-sided printing.
node "ENGINE" render card.json --sheet a4 --out card-a4.html
node "ENGINE" render team.json --csv team.csv --sheet letter --copies 10 --out team-letter.html
```

- `--duplex long` (default) for printers that flip on the long edge; `--duplex short` for the short edge.
- `--guides` prints the trim and safe-area guides, for a proof.
- `--no-back` prints fronts only.

Open the HTML. To print: margins "None", "Background graphics" on, scale 100%, and for sheets "Print on both sides" with the same flip edge as `--duplex`.

`node "ENGINE" pdf card.html --out card.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

## Report back

Tell the user the output path, the theme, the size, the sheet and duplex edge if any, and any warnings. Keep it short.

## Troubleshooting

- **Text looks small.** A long title, address or back line shrank the text to fit the safe area. Shorten it.
- **The back does not line up with the front.** The printer flips on the other edge. Render again with `--duplex short` (or `long`), and print at 100% scale.
- **A white edge after cutting.** Cut on the crop marks. One-card pages carry 3 mm bleed; ask the print shop to trim to the card size.
- **The QR code misses a field.** It holds 213 bytes. The validator names what it left out. Shorten the company or website if that field matters.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.

## Related skills

When the job grows past bizcard-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/bizcard-md.

- `letter-md`, when the same details make a letterhead: `/plugin install letter-md@artifacts`
- `onepager-md`, when the card goes out with a one-page sales sheet: `/plugin install onepager-md@artifacts`
- `resume-md`, when the person also needs a CV: `/plugin install resume-md@artifacts`
