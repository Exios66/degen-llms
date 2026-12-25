#!/bin/bash
# build.sh [MODULE...] : pictures if they are missing, then every model of the named modules (all without a name), then the list and the materials.
set -e; cd "$(dirname "$0")"; export WORK="${WORK:-/tmp/things}"; mkdir -p "$WORK"/{lib/tex,parts,pic}
[ -f "$WORK/lib/leaf.json" ] || python leaf.py; [ -f "$WORK/lib/tex/oak_c.webp" ] || [ -f "$WORK/lib/tex/wood_c.webp" ] || python tex.py; [ -f "$WORK/lib/art.json" ] || python art.py
[ -f "$WORK/lib/tex/flame_c.webp" ] || python flame.py; [ -f "$WORK/pic/sym.png" ] || python sym.py; [ -f "$WORK/lib/art2.json" ] || python art2.py
for m in ${@:-street street2 plants cars bigcars lobby casino bar room pool extra}; do python -W ignore make.py "$m."; done; python collect.py
