"""Halls of steel and glass in cubes: a bridge between two houses, a car park. White steel, polished terrazzo in curves, thin lines of light in their coves. Sizes in metres unless it says cells.
`T = modern(H)` holds the looks; NAME1 is the same without the grain, one cube a dot."""
import math
import numpy as np
from masonry import CELL, dice
from shapes import quad, floor
from cubes_street import *
from cubes_street import q_, noise, speck


def modern(H):
    T = looks(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    one('steelwhite', [0xeef0f1, 0xe6e9eb], speck([4, 1], 301, 5), rough=.34, vary=.03); one('steelgrey', [0xa3a9b0, 0x989ea6], speck([3, 1], 302), rough=.32, metal=.8, vary=.04, tilt=.12); one('graphite', [0x23272f, 0x2a2f38], speck([3, 1], 303, 4), rough=.38, vary=.05); one('brassline', [0xe0b050, 0xd6a546], speck([3, 1], 304), rough=.24, metal=1, vary=.05, tilt=.2)
    pol = dict(rough=.22, vary=.05, tilt=.05)
    for n, t, f in (('terr', [0xe9e3d6, 0xded6c6, 0xf4efe5, 0xb9ab95], [6, 3, 3, 1]), ('terr2', [0xcfc6b5, 0xc4baa8, 0xdbd3c4], [3, 2, 1]), ('navyfloor', [0x16294f, 0x1b3160, 0x111f3e, 0x6f86ad], [6, 3, 3, .5]), ('seafloor', [0x1d7f8c, 0x1a7380, 0x2a93a0], [3, 2, 1]), ('goldfloor', [0xd9a03a, 0xcf962f], [2, 1]), ('coralfloor', [0xd9604a, 0xcf543f], [2, 1]), ('coalfloor', [0x1d2026, 0x23262d, 0x181a1f], [4, 2, 1]), ('resin', [0x7c838b, 0x747b83, 0x858c94], [5, 2, 2]), ('resin2', [0x5e656e, 0x565d66], [3, 1]), ('lineyellow', [0xf2b91e, 0xeab012], [3, 1]), ('linewhite', [0xf3f3ef, 0xe9e9e4], [3, 1])): one(n, t, speck(f, 310 + len(n)), **pol)
    one('teakslat', [0x9a6438, 0xa9713f, 0x8a5830, 0xb47c48], lambda i, j, k: np.clip(1.6 + 1.3 * noise((i + k) * .9, j * .05, i * 0, 321) + .5 * noise((i + k) * 2.1, j * .3, i * 0, 322), 0, 3.99) // 1, rough=.42, vary=.05, coat=.4); one('limewall', [0xe8dfce, 0xe3dac8, 0xece5d6, 0xb9ae9b], lambda i, j, k: np.where((j % 24 == 0) | ((i + k + (j // 24 % 2) * 24) % 48 == 0), 3, np.searchsorted([.4, .75], dice((i + k + (j // 24 % 2) * 24) // 48, j // 24, 0 * k, 323))), rough=.55, vary=.03)
    for n, c in (('litwhite', [0xfff2dc]), ('litamber', [0xffc27a]), ('litrose', [0xff5f9c]), ('litviolet', [0xb070ff]), ('litblue', [0x6a94ff]), ('litcyan', [0x52d4ff]), ('litgreen', [0x5cf0a0])): one(n, c, rough=.5, glow=2.6, vary=.02)
    one('hallglow', [0xffe0b4, 0xffd49c, 0xffeccb], speck([3, 2, 1], 324, 3), rough=.6, glow=1.3, vary=.03); return T


def tray(R, H, T, x0, z0, x1, z1, y, power=4.0, color=(1, .86, .66), layer='lamp_room', w=.10, look='litwhite1', depth=.05):
    """a line of light sunk in a ceiling, with its lamp"""
    along = x1 - x0 > z1 - z0; H.box(x0 - .025, y - depth, z0 - .025, x1 + .025, y, z1 + .025, T.graphite1); H.box(x0, y - depth, z0, x1, y - depth + .025, z1, getattr(T, look)); R.lamp('area', layer, at=((x0 + x1) / 2, y - depth - .03, (z0 + z1) / 2), to=(0, -1, .001), power=power, size=(max(x1 - x0, .08), max(z1 - z0, .08)), color=color)


def flatwords(R, t, x, z, size=.4, r=0, color=0xf3f3ef, y=.006, mat='enamel', font='figb'):
    """a word painted on the floor, read by one who looks to the north (r 0) or, turned against the clock, r 90 to the west; the middle of its capitals at (x, z)"""
    from classic import lin
    from shapes import at, letters
    g = letters(t, size, .004, font, res=2, faces='front').turn(-90, 'x'); g = g.move(0, 0, size * .35); R.add(mat, at(g if color is None else g.tint(lin(color)), x, y, z, r), dens=0, mirror=0)
