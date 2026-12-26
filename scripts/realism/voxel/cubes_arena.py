"""A fight night in cubes: a ring with apron, ropes and corners, a cube of screens over it, stands with seats and a crowd that sits, waves and holds up foam hands, an upper deck round the corner, trusses, an entrance with a tunnel and flames, turnstiles, giant gloves, a belt under glass.
Used by rooms/ultra_arena.py. The crowd is of the room itself: near seats in 2.5 cm, the deck above in larger strokes, so that a full house costs little."""
import math
import numpy as np
from cubes_fair import *
from cubes_club import rig, line_array
from cubes_seas import screen

SKINS = dict(sk_a=0xf0c39c, sk_b=0xd79a6c, sk_c=0xa86c44, sk_d=0x6f452c)
HAIRS = dict(ha_a=0x2a1c18, ha_b=0x6a4024, ha_c=0xd9a648, ha_d=0x9a3a22, ha_e=0xc9c4bc)
LOUD = dict(red=('red', 'red', 'red', 'white', 'orange', 'yellow'), blue=('blue', 'blue', 'navy', 'white', 'aqua', 'teal'))


def arena(H):
    T = fair(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    for n, c in {**SKINS, **HAIRS}.items(): one(n, [c], rough=.7, vary=.05); T.drape1 = T.c_grey1
    one('concrete', [0x3d3446, 0x382f41, 0x443a4e], speck([4, 2, 1], 901, 3), rough=.7, vary=.06); one('hallwall', [0x1c1526, 0x181221], speck([3, 1], 902, 6), rough=.6, vary=.06); one('roofdark', [0x120d1a, 0x0e0a15], speck([2, 1], 903, 6), rough=.9, vary=.05)
    one('seatred', [0xb02238, 0xa01c32], speck([3, 1], 904, 4), rough=.42, vary=.05); one('seatblue', [0x2450b0, 0x1e469e], speck([3, 1], 905, 4), rough=.42, vary=.05); one('canvas', [0xe0d2ae, 0xd8c9a4, 0xe8dcbc], speck([4, 2, 1], 906, 2), rough=.85, vary=.04); one('ringteal', [0x1a6a72, 0x186068], speck([3, 1], 907, 2), rough=.8, vary=.05)
    F = dict(a_black=[0x17131e, 0x1b1624], a_red=[0xa01a30, 0x92162a], a_reddim=[0x4c1020, 0x44101c], a_blue=[0x1f46b0, 0x1b3e9e], a_bluedim=[0x142458, 0x12204e], a_gold=[0xe0aa48, 0xd49e3e], a_cream=[0xefe2c4, 0xe6d8b8], a_plum=[0x2a1a34, 0x301e3c])
    for i, (n, c) in enumerate(F.items()): one(n, c, speck([3, 1], 910 + i, 3), rough=.16, vary=.05, tilt=.03)
    return T


# ── the crowd ──
def fan_(b, T, g, side, foam=True):
    """one who came for the fight, on a seat whose top is v = 0; b(u0, v0, d0, u1, v1, d1, look) in cells, d to the front. g: numbers of chance"""
    shirt = G_(T, LOUD[side][int(g.integers(6))]); skin = getattr(T, list(SKINS)[int(g.integers(4))] + '1'); hair = getattr(T, list(HAIRS)[int(g.integers(5))] + '1'); legs = (T.c_navy1, T.c_black1, T.c_tan1, T.c_grey1)[int(g.integers(4))]; k = int(g.integers(0, 3)); up = g.random() < .34; m = 2 * int(g.integers(-1, 2))
    c = m // 2
    for a in (-1, 1): p, q = sorted((a * 1, a * 7)); b(p, 0, -6, q, 5, 12, legs); b(p, -16, 7, q - (a > 0), 1, 12, legs); b(p, -18, 7, q - (a > 0), -16, 15, T.c_white1 if legs is not T.c_black1 else T.c_brown1)
    b(-7, 1, -6, 7, 5, 2, shirt); b(-6, 5, -6, 6, 10, 2, shirt); b(-7, 10, -6, 7, 17 + k, 3, shirt); b(-8, 15 + k, -5, 8, 19 + k, 2, shirt); b(-5, 19 + k, -4, 5, 20 + k, 1, shirt); b(-2, 19 + k, -4, 2, 22 + k, 0, skin)
    b(-4 + c, 21 + k, -5, 4 + c, 32 + k, 4, skin); b(-5 + c, 23 + k, -4, 5 + c, 30 + k, 3, skin); [b(e + c, 26 + k, 4, e + 1 + c, 28 + k, 5, T.c_black1) for e in (-3, 2)]; b(-1 + c, 25 + k, 4, 1 + c, 26 + k, 5, skin); b((-2 if up else -1) + c, 23 + k, 4, (2 if up else 1) + c, 24 + k, 5, T.c_red1)
    w = g.random()
    if w < .34: b(-2, 5, 2, 2, 10, 3, T.c_white1); b(-2, 10, 3, 2, 17 + k, 4, T.c_white1); b(-1, 8, 3, 1, 16 + k, 5, G_(T, side))      # a jacket, a shirt, a tie
    elif w < .70: b(-3, 9, 3, 3, 15, 4, T.c_white1 if shirt is not T.c_white1 else G_(T, side))
    kind = g.random()
    if kind < .28: c = G_(T, side); b(-5 + m // 2, 30 + k, -6, 5 + m // 2, 34 + k, 4, c); b(-4 + m // 2, 30 + k, 4, 4 + m // 2, 31 + k, 9, c); b(-5 + m // 2, 25 + k, -6, 5 + m // 2, 30 + k, -3, hair)
    elif kind < .92: c = m // 2; b(-5 + c, 30 + k, -6, 5 + c, 33 + k, 4, hair); b(-4 + c, 33 + k, -5, 4 + c, 34 + k, 3, hair); b(-5 + c, (17 if kind > .62 else 25) + k, -7, 5 + c, 31 + k, -3, hair); [b(e + c, (19 if kind > .62 else 27) + k, -4, e + 1 + c, 31 + k, 1, hair) for e in (-6, 5)]
    for s in (-1, 1):
        lift = up or (g.random() < .12); a, e = sorted((s * 8, s * 11))
        if lift: b(a, 16 + k, -4, e, 34 + k, 0, shirt if s > 0 else skin); b(a, 34 + k, -4, e, 38 + k, 0, skin)
        else: b(a, 6 + k, -4, e, 19 + k, 0, shirt); b(a, 6 + k, 0, e, 10 + k, 8, skin)
        if lift and foam and s > 0 and g.random() < .5:      # a foam hand
            c = T.c_yellow1 if g.random() < .5 else G_(T, side); b(5, 38 + k, -5, 17, 48 + k, 1, c); b(8, 48 + k, -5, 12, 58 + k, 1, c)
        elif s < 0 and not lift and g.random() < .5: c = (T.c_red1, T.c_white1, T.kraft1)[int(g.integers(3))]; b(-13, 10 + k, 4, -7, 18 + k, 10, c); b(-13, 18 + k, 4, -7, 20 + k, 10, T.c_white1)


def spectator(b, T, g, side):
    """one far away: everything on 10 cm"""
    shirt = G_(T, LOUD[side][int(g.integers(6))]); skin = getattr(T, list(SKINS)[int(g.integers(4))] + '1'); hair = getattr(T, list(HAIRS)[int(g.integers(5))] + '1'); legs = (T.c_navy1, T.c_black1, T.c_tan1, T.c_grey1)[int(g.integers(4))]
    b(-8, 0, -4, 8, 4, 12, legs); b(-8, 4, -4, 8, 20, 4, shirt); b(-4, 20, -4, 4, 28, 4, skin); b(-4, 28, -4, 4, 32, 4, G_(T, side) if g.random() < .3 else hair)
    for s in (-1, 1):
        p, q = sorted((s * 8, s * 12))
        if g.random() < .34: b(p, 16, -4, q, 36, 0, shirt); s > 0 and g.random() < .45 and b(4, 36, -4, 16, 48, 0, T.c_yellow1 if g.random() < .5 else G_(T, side))
        else: b(p, 4, -4, q, 20, 0, shirt)


def chair_(b, T, look): b(-10, -4, -8, 10, 0, 10, look); b(-10, 0, -10, 10, 20, -7, look); b(-2, -16, -4, 2, -4, 2, T.c_black1)


def lowstand(R, H, T, x, z, r, n, rows, side, seed, name):
    """the stand of the map: rows of .9, steps of .42, seats every .86; x, z its middle"""
    a = math.radians(r); deep = rows * .9; w = H.wall(x - math.sin(a) * deep / 2, 0, z - math.cos(a) * deep / 2, r); g = np.random.default_rng(seed); wide = q_(n * .43 + .25); lit = getattr(T, 'g_red1' if side == 'red' else 'g_cyan1'); L_ = getattr(T, f'seat{side}1')
    with H.group(name, cut=0):
        for i in range(rows):
            d1 = q_(deep) - i * 36; y = q_(.125 + i * .425); w.cells(-wide, 0, 0, wide, y, d1, T.concrete); w.cells(-wide, y - 1, d1, wide, y, d1 + 1, lit)
            for j in range(n):
                u = round((j - (n - 1) / 2) * 34.4 / 2) * 2; b = lambda u0, v0, d0, u1, v1, e1, look, u=u, y=y, d=d1 - 18: w.cells(u + u0, y + 16 + v0, d + d0, u + u1, y + 16 + v1, d + e1, look); chair_(b, T, L_); g.random() < .78 and fan_(b, T, g, side, i < rows - 1)
        y = q_(.80); D = q_(deep) + 2; w.cells(-wide, y, D, wide, y + 2, D + 2, T.gold1); [w.cells(u, 0, D, u + 2, y, D + 2, T.gold1) for u in np.linspace(-wide, wide - 2, max(3, round(2 * wide / 72))).astype(int)]; w.cells(-wide, 8, D, wide, 9, D + 1, T.gold1)
        for s in (-1, 1): u = -wide if s < 0 else wide - 2; [w.cells(u, q_(.125 + i * .425), D - 2 - i * 36, u + 2, q_(.125 + i * .425) + 32, D - i * 36, T.gold1) for i in range(rows)]; [w.cells(u, q_(.125 + i * .425) + 30, D - (i + 1) * 36, u + 2, q_(.125 + i * .425) + 32, D - i * 36, T.gold1) for i in range(rows)]
    return w


def deck(R, H, T, q, y0, rows=5, deep=.8, rise=.5, ends=(20.2, 13.8), pitch=.7, seed=0):
    """the upper deck round three sides of a plan q = (x0, z0, x1): west to ends[0], east to ends[1], round corners between them; red to the west, blue to the east"""
    x0, z0, x1 = q; D = rows * deep; g = np.random.default_rng(seed); k = [H.carve(*c, T.hallwall, .15) for c in (((x0 - D, y0, z0 - D), (x1 + D, H.roof, z0)), ((x0 - D, y0, z0), (x0, H.roof, ends[0])), ((x1, y0, z0), (x1 + D, H.roof, ends[1])))]
    with H.group('deck', cut=0):
        for i in range(rows):
            a, b, y = i * deep, (i + 1) * deep, y0 + i * rise
            L_ = T.concrete; H.box(x0, y0, z0 - D, x1, y, z0 - a, L_); H.box(x0 - D, y0, z0, x0 - a, y, ends[0], L_); H.box(x1 + a, y0, z0, x1 + D, y, ends[1], L_)
            for cx, s in ((x0, -1), (x1, 1)): c0, c1 = sorted((cx, cx + s * D)); H.shape_(c0, y0, z0 - D, c1, y, z0, L_, lambda X, Y, Z: np.hypot(X - cx, Z - z0) >= a)
            H.box(x0, y - .025, z0 - a, (x0 + x1) / 2, y, z0 - a + .025, T.g_red1); H.box((x0 + x1) / 2, y - .025, z0 - a, x1, y, z0 - a + .025, T.g_cyan1); H.box(x0 - a - .025 if i else x0 - .025, y - .025, z0, x0 - a if i else x0, y, ends[0], T.g_red1); H.box(x1 + a, y - .025, z0, x1 + a + .025, y, ends[1], T.g_cyan1)
        t1 = lambda v: round(v * 10) / 10      # on a grid of 10 cm, so that the deck stays clean when a phone draws it in cubes of that size
        def sit(x, z, y, r, side):
            w = H.wall(t1(x), y, t1(z), r); b = lambda *c: w.cells(*c); L_ = getattr(T, f'seat{side}1'); b(-8, -4, -8, 8, 0, 8, L_); b(-8, 0, -8, 8, 16, -4, L_); g.random() < .80 and spectator(b, T, g, side)
        for i in range(rows):
            m = (i + .5) * deep; y = y0 + i * rise + .40; o = .4 * (i % 2); mid = (x0 + x1) / 2
            for x in np.arange(x0 + .3 + o, x1 - .2, pitch): sit(x, z0 - m, y, 0, 'red' if x < mid else 'blue')
            for z in np.arange(z0 + .4 + o, ends[0] - .3, pitch): sit(x0 - m, z, y, 90, 'red')
            for z in np.arange(z0 + .4 + o, ends[1] - .3, pitch): sit(x1 + m, z, y, -90, 'blue')
            n = max(1, round(m * math.pi / 2 / .8))
            for j in range(n if i else 0): t = math.radians((j + .5) / n * 90); c, e = math.cos(t), math.sin(t); sit(x0 - m * c, z0 - m * e, y, 90 if c > e else 0, 'red'); sit(x1 + m * c, z0 - m * e, y, -90 if c > e else 0, 'blue')


def rail(H, T, q, y, ends):
    """gold rail and band of the deck: the band stands before the wall of the hall, screens or words go on it"""
    x0, z0, x1 = q
    with H.group('band', cut=0):
        for y0, y1, d, L_ in ((y - .70, y + .05, .05, T.c_black1), (y - .75, y - .70, .10, T.gold1), (y + .05, y + .10, .10, T.gold1), (y + .60, y + .65, .05, T.gold1)): H.box(x0, y0, z0, x1, y1, z0 + d, L_); H.box(x0, y0, z0, x0 + d, y1, ends[0], L_); H.box(x1 - d, y0, z0, x1, y1, ends[1], L_)
        for x in np.arange(x0, x1, 1.0): H.box(x, y + .10, z0, x + .05, y + .60, z0 + .05, T.gold1)
        for z in np.arange(z0 + 1, ends[0], 1.0): H.box(x0, y + .10, z, x0 + .05, y + .60, z + .05, T.gold1)
        for z in np.arange(z0 + 1, ends[1], 1.0): H.box(x1 - .05, y + .10, z, x1, y + .60, z + .05, T.gold1)


# ── the ring ──
def ring_(R, H, T, x, z, h=.95, half=3.45, post=2.95):
    P = lambda a: s5(a)
    with H.group('ring', cut=0):
        H.box(x - half, 0, z - half, x + half, h - .10, z + half, T.c_red1); H.box(x - half - .05, h - .10, z - half - .05, x + half + .05, h, z + half + .05, T.canvas)
        r = lambda X, Z: np.hypot(X - x, Z - z); e = lambda X, Z: np.maximum(np.abs(X - x), np.abs(Z - z)); top = lambda f, L_: H.shape_(x - half - .05, h - .05, z - half - .05, x + half + .05, h, z + half + .05, L_, lambda X, Y, Z: f(X, Z))
        top(lambda X, Z: (e(X, Z) > 3.18) & (e(X, Z) < 3.30), T.c_red1); top(lambda X, Z: r(X, Z) < 1.75, T.ringteal1); top(lambda X, Z: (r(X, Z) < 1.75) & (r(X, Z) > 1.63), T.a_gold1); top(lambda X, Z: ((x - X) + (Z - z) > 5.0) & (e(X, Z) < 3.18), T.a_red1); top(lambda X, Z: ((X - x) + (z - Z) > 5.0) & (e(X, Z) < 3.18), T.a_blue1)
        for f in H.faces((x - half, z - half, x + half, z + half)).values():
            W, n = f[0], q_(f[1]); W.cells(0, 0, 0, n, 4, 1, T.c_black1); W.cells(0, 32, 0, n, 34, 1, T.gold1); W.cells(0, 5, 0, n, 6, 1, T.g_red1)
    with H.group('ropes', cut=0):
        for a, b, L_ in ((-1, 1, T.c_red1), (1, -1, T.c_blue1), (-1, -1, T.c_white1), (1, 1, T.c_white1)):
            p, q = x + a * post, z + b * post; H.box(p - .075, h, q - .075, p + .075, h + 1.50, q + .075, T.gold1); H.box(p - .10, h + 1.50, q - .10, p + .10, h + 1.60, q + .10, T.gold1); c, d = p - a * .15, q - b * .15; H.shape_(c - .25, h + .35, d - .25, c + .25, h + 1.40, d + .25, L_, lambda X, Y, Z: (np.abs((X - c) * a + (Z - d) * b) < .10) & (np.abs((X - c) * a - (Z - d) * b) < .22))
        for i, L_ in enumerate((T.c_white1, T.c_red1, T.c_white1, T.c_blue1)):
            y = h + .40 + i * .30
            for s in (-1, 1): H.box(x - post, y, z + s * post - .025, x + post, y + .05, z + s * post + .025, L_, 'empty'); H.box(x + s * post - .025, y, z - post, x + s * post + .025, y + .05, z + post, L_, 'empty')
        for s in (-1, 0, 1):
            for t in (-1, 1): H.box(x + s * 1.45 - .025, h + .40, z + t * post - .0125, x + s * 1.45 + .025, h + 1.35, z + t * post + .0125, T.c_white1, 'empty'); H.box(x + t * post - .0125, h + .40, z + s * 1.45 - .025, x + t * post + .0125, h + 1.35, z + s * 1.45 + .025, T.c_white1, 'empty')
        for a, b, L_ in ((-2.45, 2.4, T.c_red1), (2.45, -2.4, T.c_blue1)): turned(H, x + a, h, z + b, [(.375, .425, .20, L_)]); [H.box(x + a + c - .0125, h, z + b + d - .0125, x + a + c + .0125, h + .375, z + b + d + .0125, T.steel1) for c, d in ((-.12, -.12), (.12, -.12), (-.12, .12), (.12, .12))]; turned(H, x + a + .45, h, z + b, [(0, .25, (.11, .14), T.steel1), (.20, .225, .12, T.water_in1)])
    fit(R, 'ULTRA ARENA  ★  FIGHT NIGHT  ★  ULTRA ARENA', x, .52, z + half + .015, 0, .34, 6.3, depth=.025, font='marc', c=0xf2c45a, cut=0)
    flatwords(R, 'ULTRA', x, z - .22, .95, 0, 0xf0cf8a, y=h + .006); flatwords(R, 'ARENA', x, z + .72, .52, 0, 0xe2b45e, y=h + .006); flatwords(R, 'THE HOUSE ALWAYS GOES THE DISTANCE', x, z + 2.72, .22, 0, 0x8a1c34, y=h + .006); flatwords(R, 'SUNK COST JEWELERS', x, z - 2.55, .34, 0, 0x8a1c34, y=h + .006)
    for a, b in ((-3.75, 2.6), (3.75, -2.6)):      # steps to the corners
        with H.group('ring', cut=0): [H.box(x + a - .30 + (i * .2 if a < 0 else 0), 0, z + b - .4, x + a + .30 - (0 if a < 0 else i * .2), .30 + i * .30 - (.05 if i == 2 else 0), z + b + .4, T.steel1) for i in range(3)]


def cubescreen(R, H, T, x, z, y0, y1, w=4.4, up=9.0):
    """four screens on a frame of steel under chains, a ring of light and a small band of prices below"""
    a = w / 2
    with H.group('cube', cut=0):
        H.box(x - a, y0, z - a, x + a, y1, z + a, T.c_black1); H.box(x - a - .10, y1, z - a - .10, x + a + .10, y1 + .10, z + a + .10, T.gold1); H.box(x - a - .10, y0 - .10, z - a - .10, x + a + .10, y0, z + a + .10, T.gold1); H.box(x - a + .3, y0 - .45, z - a + .3, x + a - .3, y0 - .10, z + a - .3, T.c_black1); H.box(x - a + .25, y0 - .50, z - a + .25, x + a - .25, y0 - .45, z + a - .25, T.gold1); H.box(x - a + .4, y0 - .525, z - a + .4, x + a - .4, y0 - .50, z + a - .4, T.g_sun1); H.box(x - a + .7, y0 - .55, z - a + .7, x + a - .7, y0 - .50, z + a - .7, T.c_black1)
        for s in (-1, 1):
            for t in (-1, 1): p, q = x + s * a, z + t * a; H.box(min(p, p - s * .10), y0, min(q, q - t * .10), max(p, p - s * .10), y1, max(q, q - t * .10), T.gold1); H.box(p - s * .3 - .025, y1 + .1, q - t * .3 - .025, p - s * .3 + .025, up, q - t * .3 + .025, T.steel1)
    screen(R, T, 'bout', x, (y0 + y1) / 2, z + a, 0, w - .5, y1 - y0 - .35, d=.05, power=5, color=(1, .86, .74), frame=2, box_=False, cut=0)
    for s in (-1, 1): screen(R, T, 'fight_tape', x + s * a, (y0 + y1) / 2, z, 90 * s, w - .5, y1 - y0 - .35, d=.05, power=3, color=(1, .8, .7), frame=2, box_=False, cut=0)
    fit(R, 'NO REFUNDS · NO REMATCHES · NO REGRETS', x, y0 - .275, z + a - .29, 0, .17, w - 1.0, depth=.02, mat='glow_letters', c=None, cut=0)


# ── round the ring ──
def ringseats(H, T, x, z, r, n=4, look='c_red'):
    a = math.radians(r)
    with H.group(f'chairs{x}{z}', cut=0):
        for i in range(n):
            k = i - (n - 1) / 2; w = H.wall(x + math.cos(a) * k, 0, z - math.sin(a) * k, r); L_ = getattr(T, look + '1'); w.cells(-9, 16, -9, 9, 18, 9, L_); w.cells(-9, 22, -11, 9, 36, -9, L_); w.cells(-9, 34, -11, 9, 36, -8, T.gold1); [w.cells(u, 0, d, u + 1, 22 if d < 0 else 16, d + 1, T.steel1) for u in (-9, 8) for d in (-10, 7)]


def pressdesk(R, H, T, x, z, w=3.4):
    with H.group('press', cut=0):
        a = w / 2; H.box(x - a, 0, z - .30, x + a, .70, z + .30, T.c_black1); H.box(x - a - .05, .70, z - .375, x + a + .05, .75, z + .375, T.walnut1); H.box(x - a, .10, z + .30, x + a, .65, z + .325, T.c_red1); H.box(x - a - .05, .675, z + .375, x + a + .05, .70, z + .40, T.gold1)
        for i in range(3):
            p = x + (i - 1) * 1.05; H.box(p - .20, .775, z - .10, p + .20, 1.05, z - .05, T.c_black1); H.box(p - .175, .80, z - .125, p + .175, 1.025, z - .10, T.g_cyan1); H.box(p - .20, .75, z - .30, p + .20, .775, z - .10, T.c_grey1); turned(H, p + .32, .75, z + .08, [(0, .11, .04, (T.c_aqua1, T.c_red1, T.c_yellow1)[i])])
        turned(H, x + a - .25, .75, z + .02, [(0, .025, .13, T.walnut1), (.025, .11, (.11, .07), T.gold1), (.11, .14, .02, T.gold1)])
    fit(R, 'BETS CLOSE WHEN SOMEONE FALLS', x, .38, z + .335, 0, .20, w - .3, depth=.02, c=0xffe0a0, cut=0)


def tower(H, T, x, z, name, h=4.2):
    """a lattice mast with four lamps"""
    with H.group(name, cut=1, gives=1):
        H.box(x - .45, 0, z - .45, x + .45, .10, z + .45, T.c_black1); [H.box(s5(x + a - .025), .1, s5(z + b - .025), s5(x + a - .025) + .05, h, s5(z + b - .025) + .05, T.steel1) for a in (-.2, .2) for b in (-.2, .2)]
        for i in range(int(h / .4)):
            y = .15 + i * .4; H.box(x - .2, y, z - .2125, x + .2, y + .025, z - .1875, T.steel1); H.box(x - .2, y, z + .1875, x + .2, y + .025, z + .2125, T.steel1); [H.box(x + s * .2 - .0125, y, z - .2, x + s * .2 + .0125, y + .025, z + .2, T.steel1) for s in (-1, 1)]; o = 1 if i % 2 else -1
            for d in (-.2, .2): dots(H, [(x + o * (-.2 + .4 * t), y + .4 * t, z + d) for t in np.linspace(0, 1, 40)], T.steel1)
        H.box(x - .95, h, z - .10, x + .95, h + .15, z + .10, T.steel1)
        for i in range(4): p = x - .72 + i * .48; H.box(p - .15, h - .28, z + .10, p + .15, h, z + .35, T.c_black1); H.box(p - .11, h - .25, z + .35, p + .11, h - .03, z + .375, (T.g_white1, T.g_red1, T.g_cyan1, T.g_white1)[i])


def gate(H, T, x, z, i=0):
    with H.group('gates', cut=0): H.box(x - .175, 0, z - .5, x + .175, .90, z + .5, T.c_plum1 if i % 2 else T.c_navy1); H.box(x - .20, .90, z - .525, x + .20, .95, z + .525, T.gold1); H.box(x - .10, .95, z + .15, x + .10, .975, z + .42, T.g_mint1); H.box(x + .175, .20, z - .45, x + .20, .225, z + .45, T.g_mint1); H.box(x - .175, 0, z - .5, x + .175, .05, z + .525, T.c_black1); H.box(x - .10, .45, z + .5, x + .10, .65, z + .525, T.c_white1); H.box(x - .07, .54, z + .525, x + .07, .56, z + .54, T.c_red1)


def glovestand(R, H, T, x, z, side):
    c = T.c_red1 if side == 'red' else T.c_blue1; lit = T.g_red1 if side == 'red' else T.g_cyan1
    with H.group(f'glove_{side}', cut=1, gives=1):
        H.box(x - 1.5, 0, z - .75, x + 1.5, .35, z + .75, T.c_black1); H.box(x - 1.525, .35, z - .775, x + 1.525, .40, z + .775, T.gold1); H.box(x - 1.35, .06, z + .75, x + 1.35, .32, z + .775, c)
        for s in (-1, 1): H.box(x + s * 1.3 - .10, .4, z - .55, x + s * 1.3 + .10, 1.90, z - .25, T.c_plum1); H.box(x + s * 1.3 - .025, .5, z - .25, x + s * 1.3 + .025, 1.80, z - .225, lit)
        H.box(x - 1.4, 1.85, z - .575, x + 1.4, 2.10, z - .225, T.c_plum1); H.box(x - 1.425, 2.10, z - .60, x + 1.425, 2.15, z - .20, T.gold1)
    fit(R, 'SULLIVAN  -140' if side == 'red' else 'PETE  +120', x, .19, z + .79, 0, .20, 2.5, depth=.02, c=0xffe8c0, cut=0, gives=f'glove_{side}'); R.lamp('spot', at=(x, 3.9, z + 2.0), to=(0, -1.25, -.85), power=60, angle=52, blend=.8, radius=.10, color=(1, .84, .72))


def beltcase(R, H, T, x, z):
    with H.group('belt', cut=0):
        H.box(x - .70, 0, z - .55, x + .70, .15, z + .55, T.c_black1); H.box(x - .60, .15, z - .45, x + .60, .80, z + .45, T.c_red1); H.box(x - .625, .80, z - .475, x + .625, .85, z + .475, T.gold1); H.box(x - .55, .85, z - .40, x + .55, .875, z + .40, T.c_navy1); H.box(x - .2, .875, z - .2, x + .2, .95, z + .1, T.c_navy1); w = H.wall(x, .95, z - .05, 0); U, V = np.meshgrid(np.arange(-24, 24) + .5, np.arange(-1, 21) + .5, indexing='ij'); masked(w, np.abs(V - 10) < 4.2, -24, -1, 0, 2, T.c_black1); e = np.hypot(U / 1.15, V - 10); masked(w, e < 9.6, -24, -1, 2, 3, T.gold1); masked(w, e < 7.6, -24, -1, 3, 4, T.gold1); masked(w, (e < 6.2) & (e > 5.2), -24, -1, 4, 5, T.c_red1); masked(w, e < 2.6, -24, -1, 4, 5, T.c_red1)
        for s in (-1, 1): masked(w, np.hypot(U - s * 17, V - 10) < 5.2, -24, -1, 2, 3, T.gold1); masked(w, np.hypot(U - s * 17, V - 10) < 2.0, -24, -1, 3, 4, T.c_blue1)
        [H.box(x + a - .0125, .85, z + b - .0125, x + a + .0125, 1.60, z + b + .0125, T.gold1) for a in (-.5875, .5875) for b in (-.4375, .4375)]; H.box(x - .60, 1.60, z - .45, x + .60, 1.625, z + .45, T.gold1)
    lines(R, [('CHAMPION', .12, 0xffdc94), ('OF THE SPREAD', .09, 0xffdc94), ('(minus the points)', .065, 0xffc4a0)], x, .74, z + .46, 0, 1.0, depth=.012, gap=.35, cut=0); R.lamp('area', at=(x, 1.585, z + .1), to=(0, -1, -.1), power=2.2, size=(.9, .4), color=(1, .86, .62))


def punch(R, H, T, x, z):
    with H.group('punch', cut=0):
        H.box(x - .475, 0, z - .5, x + .475, .125, z + .5, T.c_black1); H.box(x - .425, .125, z - .475, x + .425, 2.0, z - .15, T.c_blue1); H.box(x - .45, 2.0, z - .475, x + .45, 2.35, z + .15, T.c_red1); H.box(x - .475, 2.35, z - .50, x + .475, 2.40, z + .175, T.gold1); H.box(x - .33, .60, z - .15, x + .33, 1.35, z - .125, T.c_black1); [H.box(x + s * .40 - .025, .2, z - .15, x + s * .40 + .025, 1.95, z - .125, T.g_red1 if s < 0 else T.g_cyan1) for s in (-1, 1)]; H.box(x - .45, .125, z + .05, x + .45, .15, z + .45, T.c_yellow1)
    fit(R, 'HIT IT', x, 2.18, z + .165, 0, .24, .8, mat='glow_letters', c=None, cut=0); lines(R, [('HIGH SCORE', .085, 0x9ac0ff), ('999', .26, 0xffe07a), ("somebody's nana", .065, 0xffffff)], x, 1.29, z - .115, 0, .6, depth=.01, cut=0); R.lamp('area', at=(x, 1.95, z + .3), to=(0, -1, -.1), power=2.5, size=(.6, .2), color=(1, .84, .62))


def popcorn(R, H, T, x, z):
    g = np.random.default_rng(5)
    with H.group('popcorn', cut=1, gives=1):
        ang = lambda X, Z: np.floor(np.mod(np.arctan2(X - x, Z - z) / math.tau * 12 + .5, 12)).astype(int) % 2; r = lambda X, Y, Z: np.hypot(X - x, Z - z) < .62 + .16 * Y
        H.shape_(x - .9, 0, z - .9, x + .9, 1.0, z + .9, T.c_red1, lambda X, Y, Z: r(X, Y, Z) & (ang(X, Z) == 0)); H.shape_(x - .9, 0, z - .9, x + .9, 1.0, z + .9, T.c_white1, lambda X, Y, Z: r(X, Y, Z) & (ang(X, Z) == 1)); drum(H, x, z, .72, .85, 1.0, 1.05, T.gold1)
        for i in range(64): t = i * 2.4; q = math.sqrt(i / 64) * .70; p = (x + math.cos(t) * q, 1.02 + (1 - (q / .72) ** 2) * .36, z + math.sin(t) * q); s = .075 + .0125 * (i % 3); ball(H, p, (s, s, s), T.c_white1 if i % 4 else T.c_yellow1)
        H.box(x - .42, .35, z + .69, x + .42, .82, z + .80, T.c_red1); H.wall(x, .35, z + .80, 0).frame(-17, 0, 17, 19, 1, 1, T.gold1)
    lines(R, [('SMALL', .20, 0xffe8a0), ('$46', .13, 0xffffff)], x, .78, z + .815, 0, .74, depth=.012, gap=.3, cut=0, gives='popcorn')


def flames(R, H, T, x, y, z):
    with H.group('flames', cut=0):
        turned(H, x, y, z, [(0, .22, (.12, .20), T.c_black1), (.20, .25, .22, T.gold1)]); g = np.random.default_rng(int(x * 9))
        for i in range(9): t = i * 2.4; q = .13 * math.sqrt(i / 9); h = .62 * (1 - i / 11) * (.8 + .4 * g.random()); a, b = x + math.cos(t) * q, z + math.sin(t) * q; H.box(a - .03, y + .22, b - .03, a + .03, y + .22 + h, b + .03, (T.g_peach1, T.g_sun1, T.g_peach1)[i % 3])
    R.lamp('point', at=(x, y + .75, z + .25), power=14, radius=.15, color=(1, .52, .20))


def fascia(R, H, T, x, z, w, d, title, look, name):
    """shell of a stand that is staffed: wall at the back, counter to the south, its name above; as wide and deep as the map says"""
    return booth(R, H, T, x, z, w, d, title, look, name, size=.34, counter=.975)


def terminal(R, H, T, x, z, title, line, look):
    n = f'terminal{x}'
    with H.group(n, cut=0):
        H.box(x - .35, 0, z - .30, x + .35, .10, z + .30, T.c_black1); H.box(x - .275, .10, z - .20, x + .275, 1.60, z + .10, look); H.box(x - .325, 1.60, z - .25, x + .325, 1.85, z + .15, T.c_black1); H.box(x - .325, 1.85, z - .25, x + .325, 1.90, z + .175, T.gold1); H.box(x - .24, .95, z + .10, x + .24, 1.52, z + .125, T.gold1); H.box(x - .21, .98, z + .125, x + .21, 1.49, z + .15, T.c_navy1); H.box(x - .30, .85, z + .10, x + .30, .90, z + .30, T.gold1); [H.box(x - .18 + i * .10, .90, z + .16, x - .11 + i * .10, .925, z + .24, (T.g_red1, T.g_sun1, T.g_mint1, T.g_cyan1)[i]) for i in range(4)]
    fit(R, title, x, 1.725, z + .165, 0, .13, .58, mat='glow_letters', c=None, cut=0); lines(R, [(line, .10, 0xffffff), ('NOW', .10, 0xffd98a)], x, 1.40, z + .16, 0, .38, depth=.01, cut=0); R.lamp('area', at=(x, 1.25, z + .35), to=(0, -.3, 1), power=1.6, size=(.4, .5), color=(.8, .9, 1))
