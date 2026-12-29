#!/usr/bin/env bash
# Syncs external slides.md into the embedded fallback inside index.html & wind_globe_deck.html
# and enforces the mandatory >= 16pt (21.33px) auditorium minimum font-size floor.
set -euo pipefail
python3 - <<'PY'
import pathlib, re, sys

MIN_PT = 16.0
MIN_PX = MIN_PT * 4.0 / 3.0  # 21.333... px at 96 DPI

md = pathlib.Path("./slides.md").read_text(encoding="utf-8").strip()
html = pathlib.Path("./index.html").read_text(encoding="utf-8")

# 1. Enforce mandatory >= 16pt font-size floor across CSS and SVG
# Explicit exceptions per AGENTS.md: inline citations, references ledger, and quiet presenter interactive chrome/modals.
EXEMPT_SELECTORS = {
    ".cite-sup", ".ref-item", ".ref-num",
    ".tool-pill", ".hud-counter-corner", ".hud-nav-btn",
    ".lazywave-hud", ".lazywave-hud-badge", ".orbital-pan-btn",
    ".notes-drawer-label", ".notes-drawer-body",
    ".dlg-head h1", ".thumb-caption", ".md-editor-area",
    ".lightbox-meta", ".lightbox-cap",
}
violations = []
css = html.split("</style>", 1)[0]
cur_sel = ""
for i, line in enumerate(css.splitlines(), 1):
    st = line.strip()
    if st.endswith("{"):
        cur_sel = st[:-1].strip()
    if cur_sel in EXEMPT_SELECTORS:
        continue
    for m in re.finditer(r"font-size:\s*([^;]+);", line):
        val = m.group(1).strip()
        if val.startswith("max(16pt") or val.startswith("var(--font-min"):
            continue
        nm = re.match(r"^([\d.]+)(px|pt)$", val)
        if not nm:
            violations.append(f"CSS L{i} ({cur_sel}): non-absolute font-size '{val}' (use >= 16pt / >= 21.5px)")
            continue
        num, unit = float(nm.group(1)), nm.group(2)
        px = num if unit == "px" else num * 4.0 / 3.0
        if px < MIN_PX - 0.01:
            violations.append(f"CSS L{i} ({cur_sel}): font-size {val} ({px * 0.75:.1f}pt) < 16pt floor")

js = html.split("<script>", 1)[1]
for i, line in enumerate(js.splitlines(), 1):
    for m in re.finditer(r"font-size['\"]?\s*:\s*['\"]([\d.]+)(px|pt)?['\"]", line):
        num = float(m.group(1))
        unit = m.group(2) or "px"
        px = num if unit == "px" else num * 4.0 / 3.0
        if px < MIN_PX - 0.01:
            violations.append(f"SVG/JS +{i}: font-size {m.group(1)}{unit} ({px * 0.75:.1f}pt) < 16pt floor")

if violations:
    print("ERROR: Mandatory >= 16pt (21.33px) font-size floor violated:", file=sys.stderr)
    for v in violations:
        print("  -", v, file=sys.stderr)
    sys.exit(1)

# 2. Sync slides.md into embedded deck-markdown
pattern = re.compile(r'(<script type="text/markdown" id="deck-markdown">)[\s\S]*?(</script>)')
if not pattern.search(html):
    sys.exit("ERROR: <script type=\"text/markdown\" id=\"deck-markdown\"> not found")

new_html = pattern.sub(lambda m: f"{m.group(1)}\n{md}\n  {m.group(2)}", html, count=1)
pathlib.Path("./index.html").write_text(new_html, encoding="utf-8")
pathlib.Path("./wind_globe_deck.html").write_text(new_html, encoding="utf-8")

slide_count = len(re.split(r"\n---\s*\n", md))
print(f"Font-size floor check PASSED (all CSS & SVG text >= 16pt / 21.33px).")
print(f"Synced slides.md into index.html and wind_globe_deck.html ({slide_count} slides).")
PY
