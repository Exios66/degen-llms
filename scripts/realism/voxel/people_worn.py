"""Hats, glasses, souvenirs and boxing gloves as cubes: python people_worn.py  -> docs/assets/people/worn.vox (read by docs/js/gfx/voxel/held.js)
The shapes and places are those of ../people/things.py. A part NAME takes the first dye of a look, NAME_trim the second; NAME_lo and NAME_trim_lo are the same from afar.
What is clear (glasses, the veil) stays smooth and stands in the header as in held.vox. Gloves lie in the space of a hand: x to the thumb, y to where the fingers close, z along the arm; 0, 0, 0 is the wrist."""
import math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/things', HERE + '/../people', HERE + '/../props']
import kit, things as made, vkit, voxfile
from vkit import V
pack = __import__('pack')

CELLS = dict(clear=.005, shades=.005, badge=.005, wristband=.005, lanyard=.005, headset=.0075, tiara=.0075)
STUFF = {'p_straw': 'matt', 'p_wool': 'felt', 'p_satin': 'plastic', 'p_cloth': 'cloth', 'p_terry': 'cloth', 'p_knit': 'cloth', 'p_feather': 'petal', 'p_bright': 'gold', 'p_brushed': 'steel', 'p_hide': 'leather', 'p_hard': 'plastic', 'p_shine': 'lacquer'}


def whose(p):
    """0 the look's own colour, 1 its accent, 2 nobody's"""
    a = p.c[3] if p.c.ndim == 1 else p.c[:, 3].mean(); return 1 if a < .35 else 0 if a < .7 else 2


def modelled(name):
    """a thing of ../people/things.py, twice: what takes the first dye with what takes none, and what takes the second"""
    if name == 'wristband':      # .034 round the arm, stretched to whoever wears it
        v = V(.005); v.lathe([(.040, -.0125), (.040, .0125)], c='rubber #ffffff dye', hole=.034); return [v, V(.005)]
    g = kit.G(lo=False); made.THINGS[name][0](g); out = []
    for trim in (0, 1):
        v = V(CELLS.get(name, .01))
        for p in g.parts:
            stuff = STUFF.get(kit.NAMES[p.m])
            if not len(p.f) or not stuff: continue
            w = whose(p)
            # A seam finer than a cube only makes noise.
            size = np.sort(np.ptp(p.v, axis=0))
            if name not in ('clear', 'shades', 'tiara') and size[1] < v.h * .45: continue
            v.part(p, f"{stuff} {vkit.col(p)}{' dye' if w < 2 else ''}" if (w == 1) == bool(trim) else 'matt #010203', .12)
        # What belongs to the other half leaves its place free.
        if 'matt #010203' in v.names: v.a[v.a == v.names['matt #010203']] = 0
        out.append(v)
    return out


def clear(name):
    """the parts of a thing that light goes through, by material as in things/pack.py; None if there are none"""
    if name not in made.THINGS: return None
    g = kit.G(lo=False); made.THINGS[name][0](g); g.parts = [p for p in g.parts if kit.NAMES[p.m] == 'p_clear']; found = pack.keen(g) if g.parts else None
    return {'p_glass': found['p_clear']} if found else None


def glove(side):
    k = 1 if side == 'R' else -1; mitt, band = V(.0125), V(.0125); c = 'leather #ffffff dye'
    mitt.ball(0, .016, .088, .064, .056, .092, c, p=2.3); mitt.ball(.058, .028, .052, .027, .028, .05, c)
    mitt.lathe([(.047, -.085), (.045, .03)], 0, .004, c, 'z'); mitt.lathe([(.05, -.056), (.05, -.006)], 0, .004, 'leather #ffffff', 'z', mode='cut')
    band.lathe([(.05, -.056), (.05, -.006)], 0, .004, 'cloth #ffffff dye', 'z')
    for v in (mitt, band):
        if k < 0: v.a = v.a[::-1].copy(); v.lo[0] = -v.lo[0] - v.a.shape[0]
    return [mitt, band]


if __name__ == '__main__':
    P = voxfile.Palette(); parts = []; sharp = {}
    for name, two in [(n, modelled(n)) for n, (f, m) in made.THINGS.items() if m.get('at') not in ('hand', 'floor', 'hub')] + [(f'glove{s}', glove(s)) for s in 'LR']:
        for v, tail in zip(two, ('', '_trim')):
            if not v.a.any(): continue
            v.tidy(4 if v.h < .01 else 8, False); v.trim(); far = v.half(); far.trim(); parts += [pack.level(v, name + tail, None, P)[1], pack.level(far, f'{name}{tail}_lo', None, P)[1]]
        if glass := clear(name): sharp[name if two[0].a.any() else name + '_trim'] = glass
        print(name, [v.count() for v in two], flush=True)
    print(voxfile.write(HERE + '/../../../docs/assets/people/worn.vox', P, parts, keen=sharp) // 1024, 'KB')
