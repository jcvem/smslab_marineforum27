#!/usr/bin/env bash
# Syncs external slides.md into the embedded fallback inside index.html & wind_globe_deck.html
set -euo pipefail
node -e '
const fs = require("fs");
const md = fs.readFileSync("./slides.md", "utf8").trim();
let html = fs.readFileSync("./index.html", "utf8");
html = html.replace(
  /(<script type="text\/markdown" id="deck-markdown">)[\s\S]*?(<\/script>)/,
  `$1\n${md}\n  $2`
);
fs.writeFileSync("./index.html", html, "utf8");
fs.writeFileSync("./wind_globe_deck.html", html, "utf8");
console.log("Synced slides.md into index.html and wind_globe_deck.html (" + md.split(/\n---\s*\n/).length + " slides).");
'
