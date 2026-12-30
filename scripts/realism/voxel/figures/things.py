"""python things.py: what people carry, and the few things the game puts on them (souvenirs, boxing gloves, a wheelchair) -> docs/assets/people/things.vox.
0, 0, 0 is where the hand holds it, y up, z away from whoever holds it; the wheelchair stands on the floor and its wheel turns round 0, 0, 0; badge, lanyard and gloves lie where figure-things.js hangs them.
docs/js/gfx/figure-things.js joins them to the body of whoever has them, so that both are one draw. Each has three levels like a figure. The dye (4) is what the game chooses."""
import os
import numpy as np
import build, native, voxfile
from base import Figure, Paints, STUFFS, mix, put
from shapes import Tube, capsule, egg, path
THINGS = []
def thing(name, cell, lo, hi, sizes=(1, 2, 3)):
    """sizes: how much larger the cubes are on each level; 1 for thin things, or they would vanish"""
    def keep(fn): THINGS.append((name, cell, lo, hi, sizes, fn)); return fn
    return keep
def box(x, y, z, x0, x1, y0, y1, z0, z1): return (x > x0) & (x < x1) & (y > y0) & (y < y1) & (z > z0) & (z < z1)
WHITE, DARK, STEEL, GOLD, GLASS = 0xf4f0e6, 0x1c1c22, 0xb9bcc4, 0xe0ac4a, 0xdcecee
class Ink:
    def __init__(self, paint): self.p = paint
    def __call__(self, c, stuff='satin'): return self.p(c, stuff)
    def dye(self, k=1.0, stuff='satin'): return self.p(0xf2f2f2, stuff, dye=4, light=round(k, 2))
@thing('drink', .01, (-.05, -.08, -.05), (.05, .10, .05), (1, 1, 2))
def drink(i, x, y, z, o): r = np.hypot(x, z); put(o, (r < .036) & (np.abs(y) < .06), i(GLASS, 'lens')); put(o, (r < .036) & (y > -.05) & (y < .03), i(0xe08a3a, 'lens')); put(o, (np.abs(x + .010) < .006) & (np.abs(z) < .006) & (y > 0) & (y < .09), i(0xd8406e)); put(o, (np.hypot(x - .032, y - .062) < .021) & (np.abs(z) < .006), i(0x8fc04a))
@thing('phone', .01, (-.05, -.09, -.03), (.05, .09, .02), (1, 1, 1))
def phone(i, x, y, z, o): b = box(x, y, z, -.04, .04, -.08, .08, -.02, 0); put(o, b, i.dye(1, 'leather')); put(o, b & (z < -.01), i(DARK, 'leather')); put(o, b & (z < -.01) & (np.abs(x) < .03) & (np.abs(y) < .06), i(0x7ac4e0, 'lens'))
@thing('tray', .015, (-.20, -.02, -.20), (.20, .22, .20), (1, 2, 3))
def tray(i, x, y, z, o):
    r = np.hypot(x, z); put(o, (r < .185) & (y > 0) & (y < .015), i(STEEL, 'metal')); put(o, (r < .185) & (r > .165) & (y > 0) & (y < .03), i(STEEL, 'metal'))
    for a, b, c in ((.075, .06, 0xf0c860), (-.075, .06, 0xd8606a), (.0, -.09, 0xf0c860)): d = np.hypot(x - a, z - b); put(o, (d < .034) & (y > .015) & (y < .03), i(GLASS, 'lens')); put(o, (d < .011) & (y > .015) & (y < .09), i(GLASS, 'lens')); put(o, (d < .034) & (y > .09) & (y < .18), i(GLASS, 'lens')); put(o, (d < .034) & (y > .09) & (y < .15), i(c, 'lens'))
@thing('suitcase', .025, (-.25, -1.05, -.2), (.25, .05, .15))
def suitcase(i, x, y, z, o): c = i.dye(1, 'leather'); b = ((np.abs(x) / .205) ** 8 + (np.abs(y + .70) / .265) ** 8 + (np.abs(z + .03) / .115) ** 8) < 1; put(o, b, c); put(o, b & (np.abs(np.abs(x) - .1) < .0126), i.dye(.72, 'leather')); put(o, box(np.abs(x), y, z, .1, .15, -1.0, -.95, -.13, .07) & ~b, i(DARK)); put(o, box(np.abs(x), y, z, .075, .1, -.45, .0, -.025, 0), i(STEEL, 'metal')); put(o, box(x, y, z, -.1, .1, -.025, .025, -.025, 0), i(DARK)); put(o, b & box(x, y, z, .05, .1, -.6, -.5, .05, .2), i(WHITE))
@thing('bag', .0125, (-.17, -.36, -.08), (.17, .03, .08), (1, 2, 3))
def bag(i, x, y, z, o): c = i.dye(1, 'leather'); w = .150 - .06 * np.clip((y + .325) / .2, 0, 1); b = (y > -.325) & (y < -.125) & (((np.abs(x) / w) ** 6 + (np.abs(z) / .05) ** 6) < 1); put(o, b, c); put(o, b & (y > -.1625), i.dye(.7, 'leather')); put(o, b & (np.abs(x) < .02) & (np.abs(y + .1625) < .02) & (z > .02), i(GOLD, 'metal')); r = np.hypot(x / .066, (y + .13) / .13); put(o, (np.abs(r - .93) < .11) & (y > -.13) & (np.abs(z) < .0125), i.dye(.7, 'leather'))
@thing('shopping', .0125, (-.17, -.50, -.10), (.17, .03, .10), (1, 2, 3))
def shopping(i, x, y, z, o):
    a = box(x, y, z, -.15, .10, -.4625, -.15, -.025, .075); b = box(x, y, z, -.05, .1375, -.4125, -.1625, -.0875, -.025); put(o, a, i.dye(1, 'cloth')); put(o, a & (np.abs(y + .30) < .05) & (np.abs(x + .025) < .05) & (z > .06), i(GOLD, 'metal')); put(o, b, i(WHITE, 'cloth')); put(o, a & (y > -.1625), i.dye(.75, 'cloth')); put(o, box(x, y, z, -.10, .05, -.15, -.125, 0, .05), i(0xf6c8d4, 'cloth'))
    r = np.hypot((x + .0) / .07, (y + .15) / .15); put(o, (np.abs(r - .94) < .09) & (y > -.15) & (np.abs(z) < .0125), i(DARK))
@thing('towel', .0125, (-.18, -.32, -.07), (.18, .03, .07), (1, 2, 3))
def towel(i, x, y, z, o): r = np.hypot(np.maximum(y + .034, 0), z); on = (np.abs(x) < .16) & (r < .056) & (r > .040) & (y > np.where(z > 0, -.29, -.24)); put(o, on, i.dye(1, 'cloth')); put(o, on & (np.abs(y + .2125) < .0126), i.dye(.72, 'cloth'))
@thing('camera', .0125, (-.08, -.05, -.03), (.08, .07, .09), (1, 1, 2))
def camera(i, x, y, z, o): b = box(x, y, z, -.075, .075, -.0375, .0375, -.025, .025); put(o, b, i(DARK, 'leather')); put(o, box(x, y, z, -.075, .075, .0125, .0375, -.025, .025), i(STEEL, 'metal')); put(o, box(x, y, z, -.025, .025, .0375, .0625, -.025, .025), i(DARK, 'leather')); r = np.hypot(x, y); put(o, (r < .034) & (z > .025) & (z < .0625), i(STEEL, 'metal')); put(o, (r < .022) & (z > .025) & (z < .075), i(0x1a2c50, 'lens'))
BALLOONS = ((0, 1.22, 0, None), (.19, 1.08, -.06, GOLD), (-.17, 1.02, -.09, WHITE))
@thing('balloon', .03, (-.36, .84, -.27), (.39, 1.44, .18), (1, 2, 2))
def balloon(i, x, y, z, o):
    for a, b, c, k in BALLOONS: ink = i.dye(1, 'leather') if k is None else i(k, 'leather'); put(o, egg(np.stack([x, y, z], -1), (a, b, c), (.135, .150, .165, .135, .135), 2.1) <= 0, ink); put(o, (np.hypot(x - a, z - c) < .022) & (np.abs(y - b + .175) < .02), ink)
@thing('balloon', .0125, (-.19, -.02, -.10), (.21, 1.06, .03), (1, 1, 2))
def strings(i, x, y, z, o):
    for a, b, c, _ in BALLOONS: put(o, path(np.stack([x, y, z], -1), [(0, 0, 0), (a * .25, (b - .2) * .4, c * .25), (a, b - .18, c)], .0065) <= .0002, i(WHITE))
@thing('cane', .0125, (-.03, -.93, -.03), (.03, .04, .05), (1, 1, 2))
def cane(i, x, y, z, o): put(o, (np.abs(x) < .0125) & (np.abs(z) < .0125) & (y > -.92) & (y < .01), i(0x5a3420, 'leather')); put(o, (np.abs(x) < .0125) & (np.abs(z) < .0125) & (y < -.89) & (y > -.92), i(DARK)); put(o, egg(np.stack([x, y, z], -1), (0, 0, 0), (.028, .028, .028), 2) <= 0, i(GOLD, 'metal'))
@thing('broom', .0125, (-.18, -1.11, -.04), (.18, .37, .04), (1, 1, 2))
def broom(i, x, y, z, o): put(o, (np.abs(x) < .0125) & (np.abs(z) < .0125) & (y > -.98) & (y < .3625), i(0xa87a48, 'leather')); put(o, box(x, y, z, -.1625, .1625, -1.0125, -.975, -.025, .025), i(0x7a4a2a, 'leather')); put(o, box(x, y, z, -.1625, .1625, -1.10, -1.0125, -.025, .025), i(0xe0c070, 'cloth'))
@thing('chair', .025, (-.25, .05, -.40), (.25, 1.0, .52), (1, 1, 3))
def chair(i, x, y, z, o):
    s, K = i(STEEL, 'metal'), i(DARK, 'leather'); a = np.abs(x); q = (a > .20) & (a < .225); put(o, q & (z > -.20) & (z < -.175) & (y > .275) & (y < .95), s); put(o, q & (z > -.35) & (z < -.175) & (y > .925) & (y < .95), K); put(o, q & (z > -.20) & (z < .25) & (np.abs(y - .4375) < .0126), s); put(o, q & (z > .225) & (z < .25) & (y > .1) & (y < .45), s); put(o, q & (z > -.20) & (z < .175) & (np.abs(y - .6625) < .0126), s); put(o, q & (z > .15) & (z < .175) & (y > .44) & (y < .675), s); put(o, (a > .175) & (a < .225) & (z > -.15) & (z < .125) & (y > .675) & (y < .70), K)
    put(o, (a < .2) & (z > -.2) & (z < .225) & (y > .4) & (y < .45), i.dye(1, 'cloth')); put(o, (a < .2) & (z > -.225) & (z < -.2) & (y > .5) & (y < .9), i.dye(1, 'cloth')); put(o, (a > .025) & (a < .175) & (z > .275) & (z < .475) & (y > .1) & (y < .125), K); put(o, (a > .15) & (a < .2) & (z > .225) & (z < .3) & (y > .1) & (y < .125), s); put(o, (a > .2) & (a < .225) & (np.hypot(y - .125, z - .24) < .064), K)
@thing('wheel', .025, (-.03, -.33, -.33), (.05, .33, .33), (1, 1, 2))
def wheel(i, x, y, z, o): r = np.hypot(y, z); on = (x > -.0) & (x < .025); put(o, on & (r < .305) & (r > .272), i(DARK)); put(o, on & (r < .272) & (r > .245), i(STEEL, 'metal')); put(o, on & (r < .25) & ((np.abs(y) < .0125) | (np.abs(z) < .0125)), i(STEEL, 'metal')); put(o, (r < .04) & (x > 0) & (x < .05), i.dye(1, 'metal'))
@thing('badge', .01, (-.03, -.03, -.01), (.03, .03, .03), (1, 1, 2))
def badge(i, x, y, z, o): r = np.hypot(x, y); put(o, (r < .026) & (z > 0) & (z < .01), i.dye(.8, 'metal')); put(o, (r < .015) & (z > 0) & (z < .02), i.dye(1, 'metal'))
@thing('wristband', .01, (-.06, -.02, -.07), (.06, .02, .07), (1, 1, 2))
def wristband(i, x, y, z, o): r = np.hypot(x / .046, z / .050); put(o, (r < 1.05) & (r > .72) & (np.abs(y) < .01), i.dye(1, 'satin'))
@thing('lanyard', .015, (-.09, -.33, -.09), (.09, .06, .07), (1, 1, 2))
def lanyard(i, x, y, z, o):
    """0, 0, 0 is on the breast bone under the collar"""
    front = np.interp(y, [-.30, -.16, -.10, .0, .06], [.012, .022, .015, .0, -.028]); w = np.interp(y, [-.22, .05], [.006, .070]); put(o, (np.abs(np.abs(x) - w) < .0085) & (y > -.225) & (z > front - .012) & (z < front + .012), i.dye(1, 'cloth')); c = (np.abs(x) < .038) & (y > -.31) & (y < -.21) & (z > .008) & (z < .038); put(o, c, i(WHITE)); put(o, c & (y > -.25), i.dye(.8, 'cloth'))
def glove(i, x, y, z, o): P = np.stack([x, y, z], -1); put(o, egg(P, (0, -.060, -.012), (.062, .058, .070, .060, .050), 2.6) <= 0, i.dye(1, 'leather')); put(o, capsule(P, (-.045, -.030, -.02), (-.050, -.070, -.035), .024) <= 0, i.dye(.85, 'leather')); put(o, (np.hypot(x / .046, z / .046) < 1) & (y > -.012) & (y < .05), i(WHITE, 'leather'))
thing('gloveL', .0125, (-.09, -.15, -.09), (.08, .06, .07))(glove)
thing('gloveR', .0125, (-.08, -.15, -.09), (.09, .06, .07))(lambda i, x, y, z, o: glove(i, -x, y, z, o))
THIN = {'suitcase'}   # whose bars must not get lost in larger cubes
def write(path):
    P = voxfile.Palette(); stuff = {k: P.stuff(**v) for k, v in STUFFS.items()}; paints = Paints(); ink = Ink(paints); out = []; cut = []; many = {}; coarse = Figure.coarse
    for name, cell, lo, hi, sizes, fn in THINGS:
        for level, k in enumerate(sizes):
            c = cell; a = np.floor(np.array(lo) / (c * k) - 1e-6).astype(int) * k; b = np.ceil(np.array(hi) / (c * k) + 1e-6).astype(int) * k; q = np.stack(np.meshgrid(*[(np.arange(u, v) + .5) * c for u, v in zip(a, b)], indexing='ij'), -1); g = np.zeros(q.shape[:3], int); fn(ink, q[..., 0], q[..., 1], q[..., 2], g); g = g.astype(np.uint16); g = coarse(None, g, k, .24 if name in THIN and k < 3 else None) if k > 1 else g; cut.append((name, level, c * k, a // k, g))
    ids = np.zeros(4096, np.uint16)
    for i, t in enumerate(paints.list, 1): ids[i] = P.tone((i >> 8, i & 255, 0), stuff[t['stuff']])
    for name, level, c, lo, g in cut: G = np.pad(ids[g], 1); p = voxfile.part(name, G, P, c, seen=native.air(G), at=(lo - 1) * c, bone='hips', level=level, frame=[1, 0, 0, 0, 1, 0, 0, 0, 1], origin=[0, 0, 0]); out.append(p); many.setdefault(name, [0, 0, 0])[level] += len(p['rects']) * 2
    return voxfile.write(path, P, out, paint=paints.list), many
if __name__ == '__main__':
    n, many = write(build.OUT + 'things.vox'); print(f'{n / 1024:.0f} KB', *(f'{k} {"/".join(map(str, v))}' for k, v in many.items()), sep='\n')
