"""Rooms of the evening in cubes: a lounge under the roof (one long bend of blue lacquer, lit wood below it, bronze, black stone, charts of stars) and a supper club (tufted velvet, drapes, a small stage).
Sizes in metres unless it says cells. `T = night(H)` holds the looks of cubes_seas and those of this file. A name that begins with a capital R as first argument also places lamps, letters or things in the room."""
import math
import numpy as np
import carpets, masonry
from cubes_seas import *
from cubes_hotel import pave, s5

AMBER, CANDLE, MOON = (1, .70, .42), (1, .66, .36), (.66, .76, 1.)


def night(H, about=(15.5, 23.5)):
    T = seas(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    one('nightlac', [0x142548], rough=.22, vary=.03, coat=.8, tilt=.03); one('coal', [0x241f27], rough=.8, vary=.05); one('dusk', [0x33262b], rough=.8, vary=.05); one('darkbronze', [0x4a3626], rough=.38, metal=.7, vary=.06, tilt=.2); one('nero', [0x141217, 0x1a171d, 0x211d25, 0x4a4149], veins(44, .014, 7, slab=20), rough=.08, vary=.05, tilt=.05); one('stone', [0x8b8076, 0x968a7e, 0x7f756c], veins(30, 0, 5, slab=12), rough=.5, vary=.06)
    one('smoked', [0x37231a, 0x412a1f, 0x4c3225], lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .5, j * .05, k * .5, 31) + .5 * noise(i * 1.7, j * .3, k * 1.7, 32), 0, 2.99) // 1, rough=.40, vary=.05, coat=.4)
    wood = lambda u, j: np.clip(1.6 + 1.7 * noise(u * .16, j * .85, u * 0, 41) + .5 * noise(u * .7, j * 2.1, u * 0, 42), 0, 3.99) // 1; tones = [0xc4622a, 0xe07d38, 0xf09a50, 0xffb670]; lit = dict(rough=.5, glow=.95, vary=.04, grain=1)
    T.sunwood = L(tones, lambda i, j, k: wood(np.arctan2((i + .5) * CELL - about[0], about[1] - (k + .5) * CELL) * 400, j), **lit); T.sunwood_z = L(tones, lambda i, j, k: wood(k * 1., j), **lit); T.sunwood_x = L(tones, lambda i, j, k: wood(i * 1., j), **lit)
    T.liquor = L([0xffb24a, 0xff9a34, 0xffc873], speck([2, 2, 1], 71, 4), grain=1, rough=.4, glow=1.7, vary=.03); T.star1 = L([0xfff0d4], grain=1, rough=.4, glow=5, vary=.1); T.navy1 = L([0x1f3560], rough=.9, vary=.1, grain=1); T.ochre1 = L([0xb8852e], rough=.9, vary=.1, grain=1); return T


def pedestal_(R, H, look, x, z, thing='orchid_bowl', h=1.0, r=.17, s=.9, name='pedestals'):
    """a slim column with a bowl of flowers, for corners without room for a palm"""
    with H.group(name, cut=0): drum(H, x, z, 0, r, 0, h - .05, look); drum(H, x, z, 0, r + .05, h - .05, h, look); drum(H, x, z, 0, r + .05, 0, .08, look)
    put(R, 'flowers', (x, z, 0, s, h), model=thing)


def brighter(R, k, *layers):
    """at the end of build(): the lamps that light floor and seats (spots under the ceiling, and everything in the named layers) k times as strong"""
    for l in R.lamps:
        if l['layer'] in layers or l['kind'] == 'spot' and l['layer'] == 'always': l['power'] *= k


def bend(H, look, c, r0, r1, y0, y1, z1, round_=0., lean=0., ribs=None):
    """a piece of a ring lying about c = (x, z), north of z1: from r0 to r1, its inner side bent like a drum by round_, leaning out by `lean` a metre of height. ribs: (how many a full turn, wide): only these pieces of it"""
    m, h = (y0 + y1) / 2, (y1 - y0) / 2; R = r1 + abs(lean) * (y1 - y0)
    def inside(X, Y, Z):
        r = np.hypot(X - c[0], Z - c[1]) - lean * (Y - y0); a = r0 + round_ * (1 - np.sqrt(np.clip(1 - ((Y - m) / h) ** 2, 0, 1))); q = (r >= a) & (r < r1)
        if ribs: t = np.arctan2(X - c[0], c[1] - Z) * ribs[0] / TAU_; q = q & (np.abs(t - np.round(t)) * TAU_ * r0 / ribs[0] < ribs[1] / 2)
        return q
    H.shape_(c[0] - R, y0, c[1] - R, c[0] + R, y1, min(z1, c[1] + R), look, inside)


def tambour(H, T, x0, x1, zb, zf, bow, h=1.10, name=None):
    """a bar that swells towards its guests: staves of smoked wood with a thread of brass between them, light under a slab of black stone, a rail for the feet"""
    cx, half = (x0 + x1) / 2, (x1 - x0) / 2; f = lambda X, e=0.: zf - bow * ((X - cx) / half) ** 2 + e; b = lambda X, e=0.: zb - bow * ((X - cx) / half) ** 2 + e; box_ = lambda y0, y1, look, e0, e1, side=0.: H.shape_(x0 - side - .05, y0, zb - bow - .3, x1 + side + .05, y1, zf + .3, look, lambda X, Y, Z: (Z >= b(X, e0)) & (Z < f(X, e1)) & (X > x0 - side) & (X < x1 + side))
    box_(0, .10, T.black1, 0, -.10); box_(.10, h - .10, T.smoked1, 0, -.05); H.shape_(x0, .125, zf - bow - .2, x1, h - .125, zf + .1, T.smoked1, lambda X, Y, Z: (Z < f(X)) & (Z >= f(X, -.06)) & (np.mod(X, .15) < .126)); H.shape_(x0, .125, zf - bow - .2, x1, h - .125, zf + .1, T.gold1, lambda X, Y, Z: (Z < f(X, -.026)) & (Z >= f(X, -.06)) & (np.mod(X, .15) >= .126)); box_(.10, .125, T.line1, 0, .0); box_(h - .125, h - .10, T.amber1, .1, 0.); box_(h - .10, h - .05, T.black1, 0, -.02); box_(h - .05, h, T.nero1, -.05, .14, .05); H.shape_(x0 - .05, h - .075, zf - bow - .2, x1 + .05, h - .05, zf + .3, T.line1, lambda X, Y, Z: (Z >= f(X, .09)) & (Z < f(X, .13)))
    H.shape_(x0 + .1, .20, zf - bow - .2, x1 - .1, .25, zf + .3, T.brass1, lambda X, Y, Z: (Z >= f(X, .12)) & (Z < f(X, .17)))
    for x in np.linspace(x0 + .4, x1 - .4, max(2, round((x1 - x0) / 1.4))): x = round(x / CELL) * CELL; z = f(x); H.box(x, .10, z - .1, x + .025, .20, z + .15, T.brass1)
    return f


def steppedbottles(R, T, x0, x1, z, rows=2, foot=.95, rise=.30, d=.16, seed=0, power=1.2):
    """a low wall of bottles in steps before lit glass, facing south, its back a plain panel; z: its north side. One looks over it"""
    H = R.hall; top = foot + rise * (rows - 1); deep = .22 + d * (rows - 1) * 1.; H.box(x0, 0, z, x1, foot - .05, z + deep + .1, T.smoked1); H.box(x0, 0, z, x1, .10, z + deep + .05, T.black1); H.box(x0 - .025, foot - .05, z - .025, x1 + .025, foot, z + deep + .15, T.nero1); H.box(x0, foot - .075, z, x1, foot - .05, z + deep + .125, T.line1); w = H.wall(x0, 0, z + deep + .1, 0); L = q_(x1 - x0); m = round((x1 - x0) / .62); [w.panel(round(L * i / m) + 1, 6, round(L * (i + 1) / m) - 1, q_(foot) - 5, [(1, 1, T.line1), (None, 0, T.nightlac1)]) for i in range(m)]
    n = round((x1 - x0) / 1.0); W = (x1 - x0) / n; g = np.random.default_rng(seed)
    for k in range(rows):
        y = foot + rise * k; a = z + d * (rows - 1 - k)
        if k: H.box(x0, foot, a, x1, y - .025, a + d, T.liquor); H.box(x0, y - .025, z, x1, y, a + d + .02, T.line1)
        put(R, f'bottles{k}', *[(x0 + (i + .5) * W, a + (d / 2 if k < rows - 1 or rows == 1 else d / 2 + .0) + (.05 if k == 0 else .02), 0 if g.random() < .5 else 180, min(1, W / .98), s5(y * 1.)) for i in range(n)], model=f'lit_bottles_{(k + seed) % 3 + 1}', lo=True, cut=0)
    H.box(x0, foot, z, x1, top + .42, z + .05, T.smoked1); H.box(x0 + .05, top, z + .05, x1 - .05, top + .30, z + .075, T.liquor); H.box(x0 - .025, top + .42, z - .025, x1 + .025, top + .445, z + .10, T.line1)
    for x in (x0, x1 - .1): H.box(x, foot, z, x + .1, top + .42, z + .15, T.smoked1); H.box(x - .0, top + .445, z - .0, x + .1, top + .47, z + .15, T.gold1)
    [R.lamp('area', at=(x, top + .12, z + deep + .28), to=(0, -.35, 1), power=power * (x1 - x0) / 3, size=((x1 - x0) / 3 * .95, .45), color=(1, .66, .32)) for x in (x0 + (x1 - x0) * (i + .5) / 3 for i in range(3))]


# ── charts and rugs, as numbers of tones on a grid ──
FIGURES = (((-1.5, -1.2), (-1.1, -.95), (-.75, -.98), (-.42, -.8), (-.55, -.42), (-.05, -.36), (.0, -.74), (-.42, -.8)), ((.55, .30), (.95, .75), (1.12, .98), (1.3, 1.2), (.85, 1.62), (.35, 1.42), (.55, .82), (.95, .75)), ((-1.75, .5), (-1.3, .75), (-1.05, .45), (-.65, .8), (-.35, .5)), ((1.0, -1.5), (1.25, -1.0), (1.75, -.9), (1.35, -.55), (1.5, -.05), (1.02, -.35), (.55, -.1), (.68, -.6), (.3, -.95), (.85, -1.0), (1.0, -1.5)))


def chart(r=2.5):
    """a map of the sky with four figures -> 0 outside 1 night 2 its lighter band 3 brass 4 ivory"""
    n = q_(r) * 2; i, j = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); x, y = (i + .5) * CELL - r, (j + .5) * CELL - r; d = np.hypot(x, y); C = np.where(d < r, 1, 0); u = (x * 1.5 + y) / 1.8; C[(np.abs(u + .25 * np.sin((x - y) * 1.7)) < .42) & (d < r) & (masonry.noise(x * 3, y * 3, 0 * x, 5) > -.15)] = 2; k = r / 2.5
    for a, w in ((2.5, .05), (2.24, .03), (1.55, .025), (.80, .025)): C[(d < a * k) & (d >= (a - w) * k)] = 3
    t = np.mod(np.arctan2(x, -y) / TAU_ * 72, 1); s = np.mod(np.floor(np.arctan2(x, -y) / TAU_ * 72 + .5), 6); C[(np.minimum(t, 1 - t) * d * TAU_ / 72 < .016) & (d < 2.46 * k) & (d > np.where(s == 0, 2.26, 2.38) * k)] = 3; C[(d < .8 * k) & (np.minimum(np.abs(x), np.abs(y)) < .013)] = 3
    for f in FIGURES:
        for a, b in zip(f, f[1:]): a, b = np.array(a) * k, np.array(b) * k; v = b - a; q = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v @ v), 0, 1); C[np.hypot(x - a[0] - q * v[0], y - a[1] - q * v[1]) < .017] = 3
        for a in f: X, Y = np.abs(x - a[0] * k), np.abs(y - a[1] * k); C[(X + Y < .055) | ((X + Y < .11) & (np.minimum(X, Y) < .013))] = 4
    g = np.random.default_rng(11); [C.__setitem__((int((p * math.sin(t) + r) / CELL), int((r - p * math.cos(t)) / CELL)), 4) for p, t in zip(2.15 * k * np.sqrt(g.random(120)), g.random(120) * TAU_)]; return C


def orbits(r=2.5):
    """a round rug: paths of planets, each off the middle of the last -> 0 outside 1 navy 2 deep 3 ochre 4 ivory"""
    n = q_(r) * 2; i, j = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); x, y = (i + .5) * CELL - r, (j + .5) * CELL - r; d = np.hypot(x, y); C = np.where(d < r, 1, 0); C[(d < r) & (d > r - .20)] = 2; C[(d < r - .20) & (d > r - .25)] = 3; C[(d < r) & (d > r - .05)] = 3
    for k in range(6):
        a, b = .26 * math.sin(k * 1.1) * (1 - k / 6), .26 * math.cos(k * 1.1) * (1 - k / 6); q = 1.95 - .34 * k; e = np.hypot(x - a, y - b); C[np.abs(e - q) < (.02 if k % 2 else .045)] = 3 if k % 2 else 2; t = k * 2.1; p = np.hypot(x - a - q * math.sin(t), y - b + q * math.cos(t)); C[p < .13] = 2; C[p < .10] = (3, 4)[k % 2]
    return C


def crescents(w, d, P=20):
    """a rug of half moons laid like scales, cells -> 0 navy 1 deep 2 ochre 3 lighter navy"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); C = np.zeros((w, d), int); h = P // 2
    for s in (0, 1): u = np.mod(i + s * h, P) - h + .5; v = np.mod(j + s * h, P) - 0.; r = np.hypot(u, v - P * .5); m = (v < P * .5) & (r < P * .46); C[m & (r > P * .36)] = 2; C[m & (r < P * .28)] = 3
    b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); C[b < 12] = 1; C[(b == 0) | (b == 11) | (b == 14)] = 2; C[(b == 12) | (b == 13)] = 0; m = np.mod(i + j, 12); C[(b >= 4) & (b < 8) & (m < 5)] = 2; return C


def lay_(H, C, x, z, looks_, y=0., thick=1):
    """numbers C (0: nothing) on the floor, their middle at (x, z)"""
    ids = np.array([0] + [t.ids()[0] for t in looks_], np.uint16)[C]; H.stamp(np.repeat(ids[:, None, :], thick, 1), H.c(x, 0) - C.shape[0] // 2, H.c(y, 1), H.c(z, 2) - C.shape[1] // 2)
