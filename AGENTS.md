# Slide Deck Engineering & Typography Rules

All future revisions to `slides.md`, `index.html`, and `wind_globe_deck.html` **MUST** follow these non-negotiable rules:

## 1. Minimum Font Size Floor (Auditorium Legibility — NEVER VIOLATE)
- **Absolute Hard Floor**: **No slide content font size in CSS or SVG may be smaller than `16pt` (`21.33px` at 96 DPI — use `>= 21.5px` or `>= 16pt`)**.
- **Preferred Minimum for Body & Primary Content**: **`18pt` (`24px`)** wherever layout comfort allows, since auditorium screen size and projector resolution are unknown in advance.
- Applies to all slide copy, headers, eyebrows, captions, photo metadata tags, table cells, glossary entries, and SVG `<text>` annotations.
- **Explicit Exceptions (keep compact so they do not compete with main slide visuals)**:
  1. **Citations & References**: `.cite-sup` (`0.58em` superscript) and `.ref-item` / `.ref-num` (`14.5px` / `13px` on the References appendix slide).
  2. **Interactive Presenter Chrome, Slide Controls & Modals**: `.tool-pill` (`14px`), `.hud-counter-corner` / `.hud-nav-btn` (`18px`), `.lazywave-hud` / `.lazywave-hud-badge` (`16px` / `15px`), `.orbital-pan-btn` (`18px`), `.notes-drawer-label` / `.notes-drawer-body` (`16px` / `21px`), `.dlg-head h1` (`19px`), `.thumb-caption` (`13px`), `.md-editor-area` (`17px`), and `.lightbox-meta` / `.lightbox-cap` (`14px` / `18px`).
- Always run `./sync_offline.sh` after editing `slides.md` or `index.html`; it enforces the `16pt` (`21.33px`) floor automatically on all non-exempt selectors and fails on any violation.

## 2. CJK Line-Breaking & Unbroken Parentheses
- Keep `word-break: normal; overflow-wrap: break-word; line-break: strict;` on `html, body` (never `word-break: keep-all`, which causes CJK grid blowouts).
- Keep all `(...)` and `（...）` groups unbroken on a single line via `.paren-keep` with a preceding `<wbr>`.
- Lock all multi-column CSS grids to `minmax(0, 1fr)` with `min-width: 0` on column children so no slide column can ever push adjacent columns off the `1600 × 900` stage.

## 3. Offline Sync
- Keep `index.html` and `wind_globe_deck.html` strictly in sync with `slides.md` via `./sync_offline.sh`.
