# Emerging Ocean Energy Development — Editorial Maritime Monograph Deck

A Swiss-architectural & luxury editorial HTML5 presentation deck featuring **WebGL fluid water-caustic & 35mm analog grain shaders**, **geometric wave-crescent aperture masking**, **fine-art chiaroscuro maritime photography**, and **zero-build Markdown authoring** via [`slides.md`](./slides.md).

## Running the Deck

### Option A — Local Web Server (Recommended: auto-syncs `slides.md`)
```bash
python3 -m http.server 8080
```
Open **http://localhost:8080**. Save edits in [`slides.md`](./slides.md) and refresh (or press **`R`**) to update immediately.

### Option B — Direct Finder Open (`index.html`)
Double-click [`index.html`](./index.html). Press **`E`** anytime to edit slides in the built-in **Markdown Studio**, drag-and-drop any `.md` file onto the window, or export `slides.md`.

---

## Editorial Layouts (`layout:`)

Slides in [`slides.md`](./slides.md) are separated by `---`.

| `layout:` | Visual Architecture |
| :--- | :--- |
| `cover` | **Split-Band Brutalist Cover**: Warm chalk top band + matte obsidian field, sculptural offshore monolith photography, vertical rotated year badge, pillar axis with `↗` vector, and 4-column architectural footer + telemetry barcode |
| `apertures` | **5 Crescent Wave-Lens Masking**: High-contrast editorial serif headline (`*italic*` accents), boxed summary note, 5 geometric D-crescent lenses slicing continuous animated ocean photography, and right-hand numbered index (`01.`–`05.`) |
| `editorial-split` | **Chiaroscuro Split**: Tightly stacked two-tone uppercase display (`WHITE \| PEWTER`), short architectural rule, hairline-divided feature rows with `44×44` minimalist `1.25px` SVG line icons (`[wave]`, `[radar]`, `[shield]`, `[anchor]`, `[port]`, `[fuel]`), and sharp-framed fine-art photography |
| `dossier` | **4-Column Swiss Grid**: Full-height vertical hairline dividers, numbered indices with `↗` vectors, minimal geometric emblems, and bottom technical spec footers (`` `TRL 8–9 · ...` ``) |
| `ledger` | **Swiss Specification Matrix**: Heavy top datum rule, tabular numerals, automatic 9-segment visual TRL bar meters (`TRL 8–9`), and bottom trajectory callout |
| `chronicle` | **Architectural Horizon Roadmap**: Panoramic ocean horizon strip above a 4-station horizontal timeline datum |

## WebGL Atmospheric Moods (`scene:`)
- `obsidian` — Matte carbon with subtle silver chiaroscuro water sheen
- `amber-dusk` — Warm burnt-bronze coastal dusk fading into deep slate swells
- `storm-slate` — North Atlantic steel-silver storm wave refraction
- `abyssal-caustics` — Submerged deep-water natural caustic web
- `petrol-current` — Dark naval slate with restrained periwinkle-cobalt highlights

## Keyboard Shortcuts
- `←` / `→` / `Space` — Previous / Next slide
- `E` — Open **Markdown Studio**
- `G` — Open **Slide Index**
- `S` — Open **Speaker Notes**
- `P` — Pause / Play WebGL motion
- `F` — Fullscreen
- `R` — Hot-reload `slides.md`
