"""Takes the glint of the moon off a dark glass face in a packed view: the game's own moon wanders, a baked one would stand still.

    python glint.py web/NAME x y radius      in pixels of the full picture; then install.py again
"""
import json, math, sys

import numpy as np
from PIL import Image

name = sys.argv[1]; x, y, r = map(float, sys.argv[2:5]); J = json.load(open(name + '.json')); m = J['layers']['day_night']; L = math.log2(1 + m['S'] * m['k'])
file = name + '.day_night.webp'; v = np.asarray(Image.open(file).convert('RGB')).astype(np.float32); c = (np.exp2(v / 255 * L) - 1) / m['k']
yy, xx = np.mgrid[:v.shape[0], :v.shape[1]]; d = np.hypot(xx - x, yy - y) / r; k = np.clip((1.25 - d) / .25, 0, 1)[..., None]
# the face above the glint says how dark the glass is without it
base = np.median(c[(d > 1.3) & (d < 1.45) & (yy < y)], 0); c = c * (1 - k) + np.minimum(c, base * 1.15) * k
Image.fromarray((np.log2(1 + c * m['k']) / L * 255 + .5).clip(0, 255).astype(np.uint8)).save(file, quality=76, method=6)
