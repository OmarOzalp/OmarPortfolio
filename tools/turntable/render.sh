#!/usr/bin/env bash
# Neutral renders of the turntable for the site and LinkedIn.
# Copies the original project into WORK, swaps in the neutral textures from make_textures.py,
# runs the project's own Blender script, and writes projects/turntable/{hero,exploded}.jpg.
#
# Usage: TT_SRC=<original project> ASSETS=<make_textures --work dir> [WORK=<dir>] tools/turntable/render.sh [samples]
set -euo pipefail

: "${TT_SRC:?set TT_SRC to the original turntable project folder}"
: "${ASSETS:?set ASSETS to the --work folder used with make_textures.py}"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$REPO/projects/turntable"
WORK="${WORK:-$ASSETS/render}"
SAMPLES="${1:-64}"

mkdir -p "$WORK/screen"
rsync -a --delete "$TT_SRC/cad" "$TT_SRC/print" "$TT_SRC/tex" "$WORK/"
rsync -a --delete "$TT_SRC/screen/build" "$WORK/screen/"

cp "$ASSETS/label.png" "$WORK/tex/label_cobalt.png"
cp "$OUT/cover.jpg" "$WORK/screen/build/slides/cover.jpg"
cp "$OUT/playing.jpg" "$WORK/screen/build/band_play.jpg"
mkdir -p "$WORK/print/preview/guide"

for shot in gal_front guide_exploded; do
  blender -b -P "$WORK/cad/preview_blender.py" -- "$shot" "$SAMPLES" > "$WORK/blender_$shot.log" 2>&1
  grep -q RENDERED "$WORK/blender_$shot.log" || { echo "render failed: $shot (see $WORK/blender_$shot.log)" >&2; exit 1; }
done

python3 - "$WORK/print/preview/guide" "$OUT" <<'EOF'
import os, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
for shot, name in (('gal_front', 'hero'), ('guide_exploded', 'exploded')):
    im = Image.open(os.path.join(src, shot + '.png')).convert('RGB')
    im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(os.path.join(out, name + '.jpg'), quality=82, optimize=True)
    print('wrote', name + '.jpg', im.size)
EOF
