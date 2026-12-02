# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `bizcard-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing contact details, writes a card JSON file, validates it, shows three themes side by side and renders the cards.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `vcard`, `pdf` and `themes`.
- Card sizes EU 85 × 55 mm, US 3.5 × 2 in and square 55 × 55 mm. One card per page side with 3 mm bleed, and trim and safe-area guides on screen.
- Imposed sheets on A4 and US Letter (10-up for EU and US cards) with crop marks, a slug line and backs mirrored for long-edge or short-edge duplex. Tests check that every back lands behind its front.
- Team cards from a CSV file, one card per row, merged over a shared card.
- Optional vCard QR code on the back. The encoder comes from menu-md and is tested with an independent decoder.
- Five themes: `letterpress`, `swiss`, `luxe`, `studio` and `mono`.
- Right-to-left cards for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/bizcard-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/bizcard-md/releases/tag/v0.1.0
