# Slide Deck Engineering & Typography Rules

All future revisions to `slides.md`, `index.html`, and `wind_globe_deck.html` **MUST** follow these non-negotiable rules:

## 1. Minimum Font Size Floor (Auditorium Legibility — NEVER VIOLATE)
- **Absolute Hard Floor**: **No font size anywhere in CSS or SVG may be smaller than `16pt` (`21.33px` at 96 DPI — use `>= 21.5px` or `>= 16pt`)**.
- **Preferred Minimum for Body & Primary Content**: **`18pt` (`24px`)** wherever layout comfort allows, since auditorium screen size and projector resolution are unknown in advance.
- Applies to all slide copy, headers, eyebrows, captions, photo metadata tags, table cells, footnotes/references, and SVG `<text>` annotations.
- Always run `./sync_offline.sh` after editing `slides.md` or `index.html`; it enforces the `16pt` (`21.33px`) floor automatically and fails on any violation.

## 2. CJK Line-Breaking & Unbroken Parentheses
- Keep `word-break: normal; overflow-wrap: break-word; line-break: strict;` on `html, body` (never `word-break: keep-all`, which causes CJK grid blowouts).
- Keep all `(...)` and `（...）` groups unbroken on a single line via `.paren-keep` with a preceding `<wbr>`.
- Lock all multi-column CSS grids to `minmax(0, 1fr)` with `min-width: 0` on column children so no slide column can ever push adjacent columns off the `1600 × 900` stage.

## 3. Offline Sync
- Keep `index.html` and `wind_globe_deck.html` strictly in sync with `slides.md` via `./sync_offline.sh`.
