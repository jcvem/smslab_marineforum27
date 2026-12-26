# Role & Goal

Build a single-file, full-bleed 16:9 interactive HTML presentation deck inspired by the "Wind Globe" aesthetic (`deep-green`, `sans-display`, `full-bleed`, `balanced`, `orbital`).
Topic: **Emerging Ocean Energy Development: Key Engineering Challenges & Maritime Opportunities** (25-minute keynote in Traditional Chinese with key English engineering terms).

---

# 1. Core Visual System & Palette

- **Background (Abyssal Deep Green):** `#061618` to `#0B2226` radial gradient — never pure black, never bright blue.
- **Primary Ink (Crisp White):** `#F4F7F6` for headlines and primary routes; `#94ABA8` (65% opacity) for eyebrows, captions, and secondary labels.
- **Signature Accent (Jade / Seafoam Stream):** `#34D399` / `#2DD4BF` for animated wind/ocean current particles, active highlights, and positive benchmarks.
- **Risk / Alert Accent (Coral Amber):** `#F97316` / `#EF4444` used *sparingly* ONLY for cable failure risks, 75–80% insurance claims, 70% external damage blind spot, liquefaction layers, and repair gaps.
- **Hairlines & Dividers:** `1px solid rgba(244, 247, 246, 0.14)` for clean instrument-like precision.

---

# 2. Persistent Orbital Canvas Layer (The Signature Element)

Render a **persistent full-bleed `<canvas>` background layer** behind all slides:

- **Orthographic Globe / Taiwan Strait Projection:** Draw a subtle, wireframe/graticule orthographic globe centered on the Western Pacific & Taiwan (`121°E, 23.5°N`) with delicate coastline vectors (Taiwan, Taiwan Strait, Kuroshio eastern corridor, North Sea reference).
- **Animated Jade Wind & Current Streamlines:** Run a smooth 60fps particle flow field (250–400 fine glowing jade/teal trails) representing NE monsoon winds and the Kuroshio Current.
- **Crisp White Routes:** Draw glowing white arcs/paths for offshore wind export cables and Kuroshio/telecom routes.
- **Orbital Transitions Between Slides:** On every slide change, smoothly interpolate (ease-in-out cubic, 900ms) the globe's rotation, zoom scale, and opacity—for example:
  - *Cover & Global Context:* Wide orbital view of the Western Pacific, Taiwan glowing at center.
  - *Taiwan vs. North Sea:* Smoothly pan/split or rotate globe from North Sea (`3°E, 56°N`) to Taiwan Strait (`120°E, 24°N`).
  - *Deepwater / Cable Detail Slides:* Dim the globe to 15–20% opacity and slow the particle drift so foreground infographics and SVG diagrams command 100% attention.
  - *Weather Window / Typhoon Slides:* Intensify the NE monsoon particle speed and angle diagonally across the Taiwan Strait.

---

# 3. Typography & Layout Rules

- **Font Stack:** `Noto Sans TC` + `Inter` (or `Space Grotesk`) for geometric `sans-display` headings; `JetBrains Mono` with `font-variant-numeric: tabular-nums` for all KPIs, GW capacities, percentages, and timelines.
- **Strict Slide Hierarchy (Balanced & Spacious):**
  1. **Eyebrow (top):** Small uppercase / tracked category label (e.g., `TAIWAN STRAIT · 2025 INCIDENTS`).
  2. **Headline (H2):** One sharp, bold takeaway sentence (max 14–18 Chinese characters) with the key metric or phrase highlighted in Jade (`#2DD4BF`) or Coral (`#F97316`).
  3. **Hero Infographic / Giant Number:** Occupies 55–65% of the visual weight.
  4. **Minimal Narrative Copy:** Maximum 1–2 concise lines at the bottom; keep all detailed explanations in a toggleable **Speaker Notes** drawer (`N` key).
- **No Cluttered Boxes:** Avoid heavy drop shadows, thick card borders, or bullet-point walls. Use clean typographic alignment, hairlines, and generous negative space.

---

# 4. Big-Typography Infographics & Motion Choreography

Animate each slide's primary visual on entry (staggered 120ms, crisp ease-out):

- **KPI Counter Animations:** Count up key numbers (`13.1%`, `4.9 GW`, `75–80%`, `85.7%`, `187`) smoothly on slide entry.
- **Slide 2 (5x Growth):** Giant `13.1%` vs `>30%` split + animated 3-step vertical bar (`4.9 GW` → `18.3–19.9 GW` → `24.7–27.9 GW`) with hatched range caps and a `5×` callout.
- **Slide 4 (Cost vs. Claim Asymmetry):** Two tall, clean 100% stacked bars side-by-side: `9%` (deep teal) vs. `75–80%` (vibrant coral), anchored by three hairline KPI pills (`~62 days`, `€0.7–1.5M`, `4 constraints`).
- **Slide 5 (2025 Incidents):** Three minimal typographic columns with a **7-dot matrix** (6 coral dots, 1 muted dot) illustrating `85.7%` (6/7 human-caused faults) alongside `DKK 300M` and `0 damage vs. collapse`.
- **Slide 7 (Dynamic Cable Hotspots):** Clean technical SVG of a floating turbine + lazy-wave dynamic cable with **4 pulsing coral hotspot rings** (Hang-off, Buoyancy modules, Touchdown point, End termination) + a `~50 m` drift callout.
- **Slide 8 (70% Monitoring Blind Spot):** Full-width horizontal split bar (`≈30%` Internal in jade-blue vs. `≈70%` External/Environmental in coral) that sweeps left-to-right on entry.
- **Slide 10 (Weather Window):** 12-month horizontal calendar strip (`Jan`–`Dec`, with `Apr–Oct` illuminated in jade) stacked above a clean horizontal **Range Overlap Chart** (`0.0–3.0 m` $H_s$) showing winter waves (`1.47–2.61 m`) colliding with Jack-up limits (`1.5–2.5 m`).
- **Slide 11 (Mobile Seabed):** Three crisp technical SVG cross-sections (`>10 m` Liquefaction, `1.3 m / 6 mo` Scour, `Free Span` Sand Wave migration) with subtle animated sediment/wave motion.
- **Slide 13 (Readiness Matrix):** Minimal traffic-light dot matrix (Established / Emerging / Remaining Gaps) without heavy table borders, highlighting `2028` (Orient Adventurer overseas charter).
- **Slide 15 (Take-Home Callback):** Four oversized horizontal anchor metrics (`75–80%` · `Apr–Oct` · `>10 m` · `≈70%`) above four crisp concluding lines and contact info.

---

# 5. Technical & Interactive Requirements

- **Single Self-Contained HTML File** (inline CSS + vanilla JS + Canvas2D + inline SVG; no build step required, works offline via `file://`).
- **Hash Routing & Navigation:** Sync URL hash (`#/1` to `#/15`); support `←`/`→`, `Space`, `Home`/`End`, click/swipe, `F` for fullscreen, `G` for slide overview grid, and `N` for toggleable speaker notes.
- **Minimal HUD:** Subtle slide counter (`04 / 15`) and ultra-thin `2px` jade progress bar at the very bottom edge.
- **Responsive Scaling:** Lock to a crisp 16:9 stage that scales cleanly to any projector or widescreen monitor without scrollbars or text clipping.

---

# 6. Slide Content to Populate

[Paste the 15-slide content blueprint here]
