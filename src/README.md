# The Jukebox - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    JUKEBOX_REPORT=src/content JUKEBOX_OUT=. STRICT=1 python3 src/build.py
    JUKEBOX_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-machines.json`, `*-numbers.json`) become /machines/ and /numbers/, each also published as JSON.\nThe hub's selector lives in `app.js` and `style.css` (`.jk`). Tunes are original and synthesized in the browser.\n`og.py` needs Pillow.\n