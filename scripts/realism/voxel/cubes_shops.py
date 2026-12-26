"""An arcade of shops in cubes: a vault of coffers with a strip of sky, shop fronts one can look into and the goods that lie there, a canal with its bridge, moving stairs, booths. Used by rooms/mandalay_place.py and the fair."""
import math
import numpy as np
import ornament as orn
from shapes import quad
from masonry import CELL
from cubes_seas import seas
from cubes_modern import modern
from cubes_hotel import flat, lintel
from cubes_street import Ground, masked, turned, block
from cubes_boulevard import words, roundwords, putter, INKS
from cubes_classic import dentils, beads, lamp
import cubes_seas as sea_
from cubes_classic import speck
from masonry import noise, dice

q_ = lambda m: int(round(m / CELL)); s5 = lambda v: round(v / .05) * .05; WARM = (1, .80, .54); SOFT = (1, .90, .76); COOL = (.80, .90, 1)
GOODS = dict(red=0xc4242e, rose=0xe0688c, blush=0xf0b8b8, plum=0x5c2350, violet=0x7a52b8, navy=0x1c2f62, blue=0x2f78c8, aqua=0x37b6b4, teal=0x0f6a6c, green=0x2f8a4c, lime=0xa8c83c, yellow=0xf2c02c, orange=0xee7a26, tan=0xb9824c, brown=0x5a3420, white=0xf6f1e6, black=0x1c1a1f, grey=0x8d9096)
G_ = lambda T, n: getattr(T, 'c_' + n + '1')


def shops(H):
    """the stuffs of the classic halls and of the modern ones, and what is sold"""
    T = seas(H); [setattr(T, k, v) for k, v in vars(modern(H)).items() if not hasattr(T, k)]; L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    ash = lambda i, j, k: np.where((j % 20 == 0) | ((i + k + (j // 20 % 2) * 20) % 40 == 0), 3, np.searchsorted([.45, .8], dice((i + k + (j // 20 % 2) * 20) // 40, j // 20, 0 * k, 611)))
    one('ashlar', [0xefdfc0, 0xe9d6b4, 0xf4e8ce, 0xcdb48a], ash, rough=.6, vary=.04); one('trimstone', [0xf7eedb, 0xf2e6cf], speck([3, 1], 612, 4), rough=.5, vary=.04); one('verdigris', [0x1c5650, 0x216059], speck([2, 1], 613, 3), rough=.42, vary=.06); one('nightpaint', [0x1e1428, 0x241930], speck([2, 1], 614, 4), rough=.4, vary=.05)
    pol = dict(rough=.17, vary=.05, tilt=.06); one('f_cream', [0xf2e6cd, 0xecdebf, 0xe5d4b2], lambda i, j, k: np.floor(dice(i // 20, 0 * j, k // 20, 621) * 2.99), **pol); one('f_rose', [0xd99a86, 0xcf8c78, 0xe2a998], speck([3, 2, 1], 622, 3), **pol); one('f_gold', [0xdca548, 0xd0983c], speck([2, 1], 623), **pol); one('f_plum', [0x4a1c3a, 0x561f44, 0x40182f], speck([3, 2, 1], 624, 3), **pol); one('f_green', [0x1d5a4a, 0x226654, 0x184c3f], speck([3, 2, 1], 625, 3), **pol); one('f_ink', [0x241a2c, 0x2b2033, 0x1f1626, 0x6a4c58], speck([5, 3, 3, .3], 626, 2), **pol); one('f_tan', [0xc79a68, 0xbd8f5d], speck([2, 1], 627, 4), **pol); one('f_white', [0xfaf5ea, 0xf3ecdc], speck([2, 1], 628, 4), **pol); one('f_teal', [0x1b7a7c, 0x208587], speck([2, 1], 629, 3), **pol)
    for n, c in GOODS.items(): one('c_' + n, [c], rough=.55, vary=.05)
    one('plaid', [0xc4242e, 0x1c2f62, 0xf2c02c], lambda i, j, k: np.where((i + k) % 8 == 0, 2, np.where(j % 6 < 2, 1, 0)), rough=.9, vary=.05)
    one('gem', [0xbfe8ff, 0xffffff, 0x8fd0ff], speck([2, 2, 1], 631), rough=.06, glow=1.1, vary=.1, tilt=.6); one('ruby', [0xff2a4c], rough=.08, glow=.8, vary=.1, tilt=.5); one('emerald', [0x18d078], rough=.08, glow=.6, vary=.1, tilt=.5)
    one('daylit', [0xfff1da, 0xffe9c8], speck([2, 1], 632, 3), rough=.6, glow=1.5, vary=.03); one('shelflit', [0xffe8c4], rough=.5, glow=2.2, vary=0); one('bread', [0xd99a4a, 0xc8843a, 0xe6b062], speck([2, 1, 1], 633), rough=.7, vary=.1); one('water_in', [0x0d6a78, 0x118090, 0x0b5866], speck([2, 1, 1], 634, 2), rough=.2, vary=.06); one('glazed', [0x17848a, 0x1f979c, 0x127078, 0xf0d9a0], lambda i, j, k: np.where((j % 8 == 0), 3, np.floor(dice((i + k) // 4, j // 4, 0 * k, 635) * 2.99)), rough=.2, vary=.07)
    T.paper1 = L([0xf7f0e0], rough=.9, vary=.02, grain=1); return T


# ── small drawings of goods, one letter a cube ──
ART = {
    'bag': """
.....gggggg.....
....g......g....
...g........g...
...g........g...
.aaaaaaaaaaaaaa.
aaaaaaaaaaaaaaaa
aabaabaabaabaaba
abaabaabaabaabaa
aaaaaaaggaaaaaaa
aaaaaaaggaaaaaaa
aabaabaabaabaaba
abaabaabaabaabaa
aaaaaaaaaaaaaaaa
.gg..........gg.""",
    'tote': """
....bbbbbb....
...b......b...
...b......b...
..b........b..
aaaaaaaaaaaaaa
aaaaaaaaaaaaaa
aaagggggggaaaa
aaagaaaaagaaaa
aaagaaaaagaaaa
aaagggggggaaaa
aaaaaaaaaaaaaa
aaaaaaaaaaaaaa
bbbbbbbbbbbbbb""",
    'clutch': """
....gggggg....
..g........g..
.aaaaaaaaaaaa.
aaaaaaaaaaaaaa
abababggababab
aaaaaaggaaaaaa
aaaaaaaaaaaaaa
.aaaaaaaaaaaa.""",
    'shoe': """
..aaa.............
.aaaaab...........
.aaaabwab.........
.aaabwabwaa.......
.aabbbbbbbaaaa....
bbaaaaabbaaaaaaa..
baaaabbaaaaaaaaaa.
wwwwwwwwwwwwwwwwww
.wwwwwwwwwwwwwwww.""",
    'heel': """
aa..........
aaa.........
aaaa........
b.aaaa......
b..aaaaa....
b...aaaaaaa.
b.....aaaaaa
b.......bbbb""",
    'tee': """
...aaa....aaa...
.aaaaaa..aaaaaa.
aaaaaaaaaaaaaaaa
aaaaaaaaaaaaaaaa
aaa.aaaaaaaa.aaa
.a..aabbbbaa..a.
....aabbbbaa....
....aabbbbaa....
....aaaaaaaa....
....aaaaaaaa....
....aaaaaaaa....
....aaaaaaaa....""",
    'mug': """
aaaaa..
aaaaaaa
abbba.a
abbba.a
aaaaaaa
aaaaa..""",
    'globe': """
..wwwww..
.wccccCw.
wcccgcccw
wccgggccw
wcgggggcw
.wwwwwww.
..rrrrr..
.rrrrrrr.""",
    'tower': """
...g...
...a...
..aaa..
..aba..
..aaa..
..aba..
..aaa..
.aabaa.
.aaaaa.
gggggggg""",
    'bear': """
.aa....aa.
.aaaaaaaa.
.akaaaaka.
.aaabbaaa.
..aaaaaa..
.aaggggaa.
aaaaaaaaaa
a.abbbba.a
..abbbba..
..aaaaaa..
.aaa..aaa.""",
    'ring': """
.....cc.....
....cccc....
....cccc....
.....cc.....
...gggggg...
..gg....gg..
.gg......gg.
.gg......gg.
.gg......gg.
..gg....gg..
...gggggg...""",
    'hat': """
...aaaa...
..aaaaaa..
..aaaaaa..
..bbbbbb..
aaaaaaaaaa""",
    'cup': """
aaaaaa.
aaaaaaa
aaaaaaa
.aaaa..""",
    'roll': """
.aaaa.
aabaab
aaaaaa""",
    'dice': """
aaaaaa
abaaba
aaaaaa
aaaaaa
abaaba
aaaaaa""",
}
ART = {k: [r for r in v.strip('\n').split('\n')] for k, v in ART.items()}


def art(w, name, u, v, d0, d1, look, k=1, middle=True):
    """a drawing on a wall, its foot at v: look by letter"""
    rows = ART[name][::-1]; n = max(map(len, rows)); u = u - n * k // 2 if middle else u; A = np.array([[r[i] if i < len(r) else '.' for r in rows] for i in range(n)])
    for c in np.unique(A):
        if c == '.' or c not in look: continue
        masked(w, np.repeat(np.repeat(A == c, k, 0), k, 1), u, v, d0, d1 + (c in 'gb' and d1 - d0 > 1), look[c])
    return n * k


def tint(T, a, b='white', **k): return dict(a=G_(T, a), b=G_(T, b), g=T.gold1, w=T.c_white1, k=T.c_black1, c=T.gem1, C=T.c_white1, r=T.c_red1, **k)


def gown(H, T, x, y, z, a, b, wide=.42, train=0., tall=1.0, sleeve=False):
    """an evening dress on a dummy: a stand, a pleated skirt in two tones, a waist, a bust, a neck of brass"""
    A, B = getattr(T, 'c_' + a + '1'), getattr(T, 'c_' + b + '1'); k = tall; prof = [(.03, wide), (.20, wide * .84), (.55, wide * .60), (.88, .175), (1.02, .118), (1.16, .145), (1.30, .165), (1.40, .13), (1.44, .075)]; Y_ = [p[0] * k for p in prof]; R_ = [p[1] for p in prof]
    turned(H, x, y, z, [(0, .025, .20, T.brass1), (.025, 1.62 * k, .02, T.brass1), (1.58 * k, 1.66 * k, .05, T.walnut1)])
    def body(which):
        def f(X, Y, Z):
            h = Y - y; r = np.interp(h, Y_, R_); Q = Z - z; Q = np.where(Q > 0, Q / (1 + train * 1.6 * np.clip(1 - h / .5, 0, 1)), Q); d = np.hypot(X - x, Q * 1.18); an = np.arctan2(X - x, Q); fold = np.where(h < .92 * k, .5 + .5 * np.cos(an * 13), .5); inn = d < r * (.90 + .13 * fold); band = np.abs(h - .97 * k) < .035
            return inn & (((fold < .28) | band) if which else ~((fold < .28) | band))
        return f
    for i, look in enumerate((A, B)): H.shape_(x - wide - .15, y + .025, z - wide - .15, x + wide + .15, y + 1.44 * k, z + wide + .15 + train * wide, look, body(i))
    if sleeve: [H.shape_(x + s * .16 - .10, y + 1.10 * k, z - .08, x + s * .16 + .10, y + 1.42 * k, z + .08, A, lambda X, Y, Z, s=s: np.hypot(X - x - s * (.13 + .22 * (1.40 * k - Y + y)), Z - z) < .05) for s in (-1, 1)]


def bust(H, T, x, y, z, gem='gem1'):
    """a neck of black velvet with a chain of gold and a stone"""
    turned(H, x, y, z, [(0, .025, .11, T.gold1), (.025, .15, (.10, .10), T.c_black1), (.15, .23, (.10, .045), T.c_black1), (.23, .34, .042, T.c_black1)]); g = getattr(T, gem)
    H.shape_(x - .12, y + .05, z, x + .12, y + .28, z + .16, T.gold1, lambda X, Y, Z: (np.abs(np.hypot(X - x, (Y - y - .24) * .72) - .078) < .014) & (Y < y + .26) & (Z - z < .13) & (Z - z > .05)); H.box(x - .025, y + .10, z + .10, x + .025, y + .15, z + .14, g)


def board_(H, T, x, y, z, a, b, tall=2.0, wide=.26, stripe=True):
    """a surf board on its tail, its belly towards the south"""
    A, B, W = G_(T, a), G_(T, b), T.c_white1; w_ = lambda Y: wide * np.sqrt(np.clip(1 - np.abs((Y - y) / tall * 2 - 1 + .08) ** 2.6, 0, 1)); f = lambda k: (lambda X, Y, Z: {0: np.abs(X - x) < w_(Y), 1: (np.abs(X - x) < w_(Y)) & (np.abs(Y - y - tall * (.60 + .05 * np.sin((X - x) * 14))) < tall * .10), 2: np.abs(X - x) < .013}[k])
    H.shape_(x - .3, y, z - .025, x + .3, y + tall, z + .025, A, f(0)); H.shape_(x - .3, y, z, x + .3, y + tall, z + .025, B, f(1)); stripe and H.shape_(x - .3, y + .05, z, x + .3, y + tall - .05, z + .025, W, f(2))


# ── the vault ──
def vault(R, H, T, cx, half, spring, rise, z0, z1, bays, glass=(60, 120), name='vault'):
    """a barrel vault: ribs with a gold edge, in every bay two rows of sunk panels with rosettes to both sides, along the crown panes under the sky"""
    W, G, I = T.trimstone1, T.line1, T.verdigris1; L = (z1 - z0) / bays; T.vaultblue = T.vaultblue if hasattr(T, 'vaultblue') else H.look([0x2a7d7c, 0x2f8886], speck([2, 1], 641, 3), rough=.55, vary=.05, grain=1); X0, X1 = cx - half - .35, cx + half + .35; TOP = spring + rise + .35
    pol = lambda X, Y: (np.hypot((X - cx) / half, (Y - spring) / rise), np.degrees(np.arctan2((Y - spring) / rise, (X - cx) / half)))
    n = 3; span = glass[0] - 6; step = span / n
    with H.group(name, cut=0):
        for b in range(1):      # one bay is drawn, the others are its copies
            a, e = z0 + b * L, z0 + (b + 1) * L; box_ = (X0, spring, a, X1, TOP, e)
            def zone(X, Y, Z):
                r, t = pol(X, Y); t = np.minimum(t, 180 - t); u = np.minimum(Z - a, e - Z); rib = u < .15; k = (t - 6) / step; i = np.clip(np.floor(k), 0, n - 1); s = (k - i); arc = np.minimum(s, 1 - s) * step * math.pi / 180 * half * .82; zz = np.mod(Z - a - .15, (L - .3) / 2); lon = np.minimum(zz, (L - .3) / 2 - zz); m = np.minimum(arc, lon); cof = ~rib & (t > 6) & (t < 6 + span); sky = ~rib & (t > glass[0] + 2.2); mid = np.hypot(((s - .5) * step * math.pi / 180 * half * .82), zz - (L - .3) / 4); an = np.arctan2(zz - (L - .3) / 4, (s - .5))
                return r, t, u, rib, m, cof, sky, mid, an
            H.shape_(*box_, T.trimstone, lambda X, Y, Z: (lambda r, *_: (r > .94) & (r < 1.115))(*zone(X, Y, Z)))
            H.shape_(*box_, T.vaultblue, lambda X, Y, Z: (lambda r, t, u, rib, m, cof, *_: cof & (m > .16) & (r < 1.075) & (r > .9))(*zone(X, Y, Z)))
            H.shape_(*box_, None, lambda X, Y, Z: (lambda r, t, u, rib, m, cof, sky, mid, an: (r < np.where(rib, .965, np.where(cof & (m > .16), 1.050, np.where(cof & (m > .10), 1.026, 1.0)))) | sky & (r < 1.4))(*zone(X, Y, Z)))
            H.shape_(*box_, G, lambda X, Y, Z: (lambda r, t, u, rib, m, cof, sky, mid, an: ((cof & (np.abs(m - .115) < .015) & (r > 1.014) & (r < 1.034)) | (cof & (mid < .17 + .05 * np.cos(an * 8)) & (r > 1.034) & (r < 1.060)) | ((np.abs(u - .075) < .014) & (r > .955) & (r < .975))))(*zone(X, Y, Z)))
            H.shape_(*box_, T.trimstone1, lambda X, Y, Z: (lambda r, t, u, rib, m, cof, sky, mid, an: cof & (mid < .06) & (r > 1.02) & (r < 1.05))(*zone(X, Y, Z)))
            # bars of the skylight
            H.shape_(*box_, I, lambda X, Y, Z: (lambda r, t, u, rib, m, cof, sky, mid, an: sky & (r > .985) & (r < 1.02) & ((np.abs(np.mod(t - glass[0] - 2.2, 9.27) - 0) < .55) | (np.abs(np.mod(Z - a, L / 2) - L / 4) < .026) | (t < glass[0] + 3.4) | (np.abs(X - cx) < .05)))(*zone(X, Y, Z)))
        i0, i1, j0 = H.c(X0, 0), H.c(X1, 0), H.c(spring, 1); j1 = H.c(TOP, 1); k = [H.c(z0 + b * L, 2) for b in range(bays + 1)]; one = H.grid[i0:i1, j0:j1, k[0]:k[1]].copy()
        for b in range(1, bays): H.grid[i0:i1, j0:j1, k[b]:k[b + 1]] = one[:, :, :k[b + 1] - k[b]]
    A = np.linspace(glass[0] + 2, 180 - glass[0] - 2, 9); P = [(cx - (half * 1.03) * math.cos(math.radians(a)), spring + rise * 1.03 * math.sin(math.radians(a))) for a in A]; [R.add('city_glass', quad((p[0], p[1], z0), (p[0], p[1], z1), (q[0], q[1], z1), (q[0], q[1], z0)), dens=0, cut=1) for p, q in zip(P, P[1:])]


def lunette(R, H, T, cx, y, r, z, deep=1.4):
    """a fan of iron and glass over a door; z: the face of the wall"""
    I, G = T.verdigris1, T.gold1; d = lambda X, Y: np.hypot(X - cx, Y - y); box_ = lambda a, b, e=.25: (cx - r - e, y - .15, a, cx + r + e, y + r + e, b)
    H.shape_(*box_(z - .1, z + .10), T.trimstone1, lambda X, Y, Z: (d(X, Y) < r + .20) & (Y > y - .10)); H.shape_(*box_(z - .1, z + .15), G, lambda X, Y, Z: (np.abs(d(X, Y) - r - .06) < .02) & (Y > y - .10)); H.shape_(*box_(z - deep, z + .2), None, lambda X, Y, Z: (d(X, Y) < r) & (Y > y)); H.box(cx - r - .25, y - .15, z - .1, cx + r + .25, y, z + .15, T.trimstone1); H.box(cx - r - .25, y - .075, z + .15, cx + r + .25, y - .025, z + .175, G)
    an = lambda X, Y: np.degrees(np.arctan2(Y - y, X - cx)); H.shape_(*box_(z - .15, z - .05), I, lambda X, Y, Z: (d(X, Y) < r) & (Y > y) & ((np.abs(d(X, Y) - r * .34) < .03) | (np.abs(d(X, Y) - r * .68) < .025) | (d(X, Y) > r - .05) | (Y < y + .05) | ((np.abs(np.mod(an(X, Y) + 10, 20) - 10) * math.pi / 180 * d(X, Y) < .022) & (d(X, Y) > r * .34))))
    R.add('city_glass', quad((cx - r, y, z - .12), (cx + r, y, z - .12), (cx + r, y + r, z - .12), (cx - r, y + r, z - .12)), dens=0)


def archpane(R, H, T, x, z, r, wide, foot, spring, deep=.5, name=None):
    """a tall arched window with bars of green iron on a wall, a sill of stone, a gilt band round it; the town behind it"""
    I, G, W = T.verdigris1, T.gold1, T.trimstone1; w = H.wall(x, 0, z, r); n = q_(wide / 2); f, s = q_(foot), q_(spring); top = s + n; e = 9; D = q_(deep); U, V = np.meshgrid(np.arange(-n - e, n + e) + .5, np.arange(f, top + e) + .5, indexing='ij'); dist = np.where(V < s, np.abs(U), np.hypot(U, V - s)); m = lambda c: c
    masked(w, dist < n + e, -n - e, f, -1, 2, W); masked(w, (dist > n + 2) & (dist < n + 4), -n - e, f, 2, 3, G); w.cells(-n - e - 2, f - 6, -1, n + e + 2, f, 5, W); w.cells(-n - e - 2, f - 2, 5, n + e + 2, f - 1, 6, G); masked(w, dist < n, -n - e, f, -D - 20, 3, None)
    bars = (dist < n) & ((dist > n - 2) | (np.abs(np.mod(U + n * .25, n * .5) - n * .25) < 1) & (V < s) | (np.abs(np.mod(V - f, 24) - 0) < 1) & (V < s) | (np.abs(V - s) < 1.1) | (V > s) & (np.abs(np.hypot(U, V - s) - n * .5) < 1.1) | (V > s) & (np.hypot(U, V - s) > n * .5) & (np.abs(np.mod(np.degrees(np.arctan2(V - s, U)) + 15, 30) - 15) * np.pi / 180 * np.hypot(U, V - s) < 1.0)); masked(w, bars, -n - e, f, -5, -2, I)
    a = math.radians(r); N = np.array([math.sin(a), 0, math.cos(a)]); Uv = np.array([math.cos(a), 0, -math.sin(a)]); p = lambda u, y: tuple(np.array([x, 0, z]) + Uv * u + N * -.09 + np.array([0, y, 0])); h = wide / 2; R.add('city_glass', quad(p(-h, foot), p(h, foot), p(h, spring + h), p(-h, spring + h)), dens=0)


# ── shop fronts ──
def carveroom(H, q, y0, y1, wall_, floor, ceil, thick=.05):
    x0, z0, x1, z1 = q; t = thick; H.box(x0 - t, y0 - t, z0 - t, x1 + t, y1 + t, z1 + t, wall_); H.box(x0, y0, z0, x1, y1, z1, None); H.box(x0, y0 - t, z0, x1, y0, z1, floor); H.box(x0, y1, z0, x1, y1 + t, z1, ceil)


def shelf(H, T, w, u0, u1, v, d0, d1, look=None, lit=True): w.cells(u0, v - 1, d0, u1, v, d1, look or T.walnut1); lit and w.cells(u0 + 1, v - 2, d1 - 3, u1 - 1, v - 1, d1 - 1, T.shelflit1)


def goods(R, H, T, kind, xm, wide, z0, z1, y=.10):
    """what stands and hangs in a shop, seen from the south: back wall at z0, glass at z1"""
    w = H.wall(xm, y, z0, 0); n = q_(wide / 2); d = z1 - z0; g = np.random.default_rng(len(kind) * 7)
    if kind == 'gowns':
        for u in range(-n, n, 6): w.cells(u, 0, 0, u + 3, 100, 3, T.c_blush1); w.cells(u + 3, 0, 0, u + 6, 100, 2, T.c_rose1)
        w.cells(-n, 100, 0, n, 104, 5, T.gold1); m = 22; w.frame(-m, 18, m, 86, 3, 5, T.gold1, 3); w.cells(-m + 3, 21, 3, m - 3, 83, 4, T.c_white1)      # a looking glass in the middle
        H.box(xm - wide / 2 + .1, y, z1 - 1.45, xm + wide / 2 - .1, y + .10, z1 - .15, T.f_white); H.box(xm - wide / 2 + .1, y + .075, z1 - .175, xm + wide / 2 - .1, y + .10, z1 - .15, T.gold1)
        for dx, a, b, k, tr in ((-1.18, 'red', 'plum', .44, .5), (-.12, 'aqua', 'teal', .50, .9), (.98, 'yellow', 'orange', .40, .2)): gown(H, T, xm + dx, y + .10, z1 - .85, a, b, k, tr)
    elif kind == 'jewels':
        w.cells(-n, 0, 0, n, 104, 1, T.c_navy1)
        for k in range(-2, 3): c = k * 27; w.frame(c - 12, 34, c + 12, 92, 2, 3, T.gold1); w.cells(c - 10, 36, 0, c + 10, 90, 1, T.shelflit1 if k % 2 == 0 else T.c_black1); art(w, 'ring', c, 48 if k % 2 == 0 else 46, 1, 3, {'c': (T.gem1, T.ruby1, T.emerald1)[k % 3], 'g': T.gold1}, 2 if k % 2 else 1) if k % 2 else [w.cells(c - 8, 36 + 14 * j, 1, c + 8, 37 + 14 * j, 5, T.gold1) or [w.cells(c - 6 + 5 * i, 37 + 14 * j, 2, c - 4 + 5 * i, 40 + 14 * j, 4, (T.gem1, T.ruby1, T.emerald1)[(i + j) % 3]) for i in range(3)] for j in range(4)]
        for dx, gem in ((-1.25, 'ruby1'), (-.45, 'gem1'), (.35, 'emerald1'), (1.1, 'gem1')):
            x = xm + dx; H.box(x - .28, y, z1 - .75, x + .28, y + .75, z1 - .20, T.c_navy1); H.box(x - .30, y + .75, z1 - .775, x + .30, y + .80, z1 - .175, T.gold1); H.box(x - .27, y + .80, z1 - .74, x + .27, y + .825, z1 - .21, T.c_white1); bust(H, T, x, y + .825, z1 - .50, gem); H.wall(x, y, z1 - .20, 0).frame(-8, 4, 8, 26, 1, 1, T.gold1); [H.box(x + s * .19 - .025, y + .825, z1 - .32, x + s * .19 + .025, y + .875, z1 - .27, T.gold1) for s in (-1, 1)]
    elif kind == 'bags':
        w.cells(-n, 0, 0, n, 104, 1, T.c_blush1); P = [('bag', 'red', 'plum'), ('tote', 'tan', 'brown'), ('clutch', 'black', 'gold'), ('bag', 'teal', 'aqua'), ('clutch', 'rose', 'violet'), ('bag', 'white', 'tan'), ('tote', 'navy', 'white'), ('bag', 'yellow', 'orange'), ('tote', 'green', 'lime')]; c_ = (2 * n - 8) // 5
        for i in range(5):
            for j in range(3): u = -n + 4 + i * c_; v = 14 + j * 28; w.frame(u, v, u + c_ - 2, v + 25, 2, 9, T.walnut1); w.cells(u + 2, v + 2, 0, u + c_ - 4, v + 23, 1, T.shelflit1 if (i + j) % 2 == 0 else T.c_white1); k, a, b = P[(i * 4 + j * 2) % 9]; art(w, k, u + c_ // 2 - 1, v + 2, 2, 7, tint(T, a, b if b != 'gold' else 'grey'))
        H.box(xm - .9, y, z1 - .95, xm + .5, y + .55, z1 - .35, T.f_white); H.box(xm - .95, y + .55, z1 - 1.0, xm + .55, y + .60, z1 - .30, T.gold1); f = H.wall(xm - .2, y + .60, z1 - .75, 0); art(f, 'bag', 0, 0, 0, 10, tint(T, 'red', 'plum'), 2)
        for dx, a, b in ((-1.35, 'orange', 'yellow'), (1.1, 'violet', 'rose')): turned(H, xm + dx, y, z1 - .55, [(0, .05, .24, T.gold1), (.05, .72, .20, T.f_white), (.72, .77, .24, T.gold1)]); art(H.wall(xm + dx, y + .77, z1 - .64, 0), 'bag', 0, 0, 0, 6, tint(T, a, b))
    elif kind == 'shoes':
        w.cells(-n, 0, 0, n, 104, 1, T.c_black1); [w.cells(-n, v, 0, n, v + 2, 1, T.litamber1) for v in (12, 96)]; C = [('red', 'white'), ('blue', 'yellow'), ('lime', 'black'), ('orange', 'navy'), ('aqua', 'rose'), ('violet', 'yellow'), ('white', 'red'), ('yellow', 'blue')]
        for j in range(4):
            v = 20 + 19 * j; w.cells(-n + 3, v - 2, 0, n - 3, v, 9, T.c_white1); w.cells(-n + 4, v - 3, 5, n - 4, v - 2, 8, T.shelflit1)
            for i in range(6): a, b = C[(i * 3 + j * 5) % 8]; art(w, 'shoe', -n + 15 + i * ((2 * n - 26) // 5), v, 2, 8, tint(T, a, b))
        turned(H, xm - .35, y, z1 - .85, [(0, .10, .62, T.c_orange1), (.10, .45, .55, T.c_black1), (.45, .50, .62, T.c_orange1)]); art(H.wall(xm - .35, y + .50, z1 - 1.05, 0), 'shoe', 0, 0, 0, 15, tint(T, 'orange', 'navy'), 2)      # the great shoe
        for k, (a, b) in enumerate((('blue', 'white'), ('green', 'yellow'), ('red', 'yellow'))): H.box(xm + .75, y + .16 * k, z1 - .75, xm + 1.25, y + .16 * k + .15, z1 - .40, G_(T, a)); H.box(xm + .725, y + .16 * k + .125, z1 - .775, xm + 1.275, y + .16 * k + .15, z1 - .375, G_(T, b))
        art(H.wall(xm + 1.0, y + .48, z1 - .68, 0), 'shoe', 0, 0, 0, 6, tint(T, 'red', 'yellow'))


def awning(w, u0, u1, v, deep, looks_, drop=.30, k=6):
    """a striped awning, its hem in scallops"""
    d = q_(deep); s = q_(drop) / d
    for i in range(u0, u1):
        c = looks_[((i - u0) // k) % len(looks_)]
        q = ((i - u0) % k) - k / 2 + .5; h = v - int(d * s); w.cells(i, h - 3 - int(max(0, 3.2 - abs(q) * .9)), d - 1, i + 1, h, d, c); [w.cells(i, v - int(q2 * s) - 2, q2, i + 1, v - int(q2 * s), q2 + 1, c) for q2 in range(d)]


STYLES = {      # body of the front, its panels, letters' board, inner wall, floor, awning
    'gowns': dict(body='c_plum1', trim='gold1', board='nightpaint1', inside='c_blush', floor='f_rose', awn=('c_blush1', 'c_rose1')),
    'jewels': dict(body='c_navy1', trim='gold1', board='c_navy1', inside='c_navy', floor='f_ink', awn=None),
    'bags': dict(body='trimstone1', trim='gold1', board='verdigris1', inside='c_blush', floor='f_white', awn=('c_white1', 'c_green1')),
    'shoes': dict(body='c_black1', trim='c_orange1', board='c_black1', inside='c_black', floor='f_tan', awn=('c_orange1', 'c_black1')),
}


def storefront(R, H, T, name, x0, x1, zf, kind, size=.27, back=.45, height=3.40, top=4.6):
    """a shop let into the wall at z = 2 with its front at zf: plinth, window, glass door, board with its name, an awning"""
    S = STYLES[kind]; B, M, F = getattr(T, S['body']), getattr(T, S['trim']), getattr(T, S['board']); xm = s5((x0 + x1) / 2); n = q_((x1 - x0) / 2); H.box(x0, 0, 2, x1, top, zf, T.ashlar); carveroom(H, (x0 + .15, back, x1 - .15, zf - .20), .10, 2.95, getattr(T, S['inside']), getattr(T, S['floor']), T.trimstone)
    w = H.wall(xm, 0, zf, 0); a, b = -n + 9, n - 9; door = (b - 34, b); W = (a, b - 38); v1 = q_(2.55)
    # frame: plinth, pilasters, panels
    w.cells(-n, 0, -6, n, 4, 2, T.black1); w.cells(-n, 4, -6, n, q_(height), 0, B)
    for p, q, f in ((*W, 15), (*door, 2)): w.cells(p, f, -40, q, v1, 0, None)
    w.cells(W[0], 15, -9, W[1], 17, 3, T.trimstone1); w.cells(W[0], 14, 0, W[1], 15, 2, M); H.box(xm + door[0] * CELL, 0, zf - .25, xm + door[1] * CELL, .10, zf, T.black1); H.box(xm + door[0] * CELL, .05, zf - .10, xm + door[1] * CELL, .075, zf + .0, M)
    for u in (-n, W[1], n - 9): e = min(u + (9 if u != W[1] else 4), n); w.cells(u, 4, 0, e, v1 + 4, 2, B); w.cells(u + 1, 8, 2, e - 1, 9, 3, M); w.frame(u + 1, 10, e - 1, v1, 1, 1, M, 2); w.cells(u - 1 if u > -n else u, v1 + 1, 0, min(e + 1, n), v1 + 4, 4, M)
    for p, q, f in ((*W, 17), (*door, 4)): w.frame(p, f, q, v1, 1, 2, M, -5); mid = v1 - 14; w.cells(p, mid, -5, q, mid + 1, -3, M)
    [w.cells(u, 17, -5, u + 1, v1, -3, M) for u in ([W[0] + (W[1] - W[0]) // 2] if kind in ('bags', 'jewels') else [])]; w.cells(door[0] + 4, 38, -3, door[0] + 6, 62, -1, M); w.cells(door[1] - 14, 50, -4, door[1] - 6, 56, -3, T.paper1)
    for p, q, f in ((*W, 17), (*door, 4)): g = lambda u, v: (xm + u * CELL, v * CELL, zf - .11); R.add('glass', quad(g(p, f), g(q, f), g(q, v1), g(p, v1)), dens=0)
    # board and cornice
    h0, h1 = v1 + 6, q_(height) - 4; w.cells(-n, h0, 0, n, h1, 2, F); w.frame(-n + 1, h0 + 1, n - 1, h1 - 1, 1, 1, M, 2); w.cells(-n, h1, 0, n, h1 + 2, 5, T.trimstone1); w.cells(-n, h1 + 2, 0, n, h1 + 4, 7, T.trimstone1); w.cells(-n, h1 - 1, 0, n, h1, 3, M); w.band(dentils(T.trimstone1, 2, 2, 2, 3), -n, n, h1 - 3, 2)
    words(R, name, xm, (h0 + h1) / 2 * CELL - size * .36, zf + .05 + .004, size=size, depth=.03, mat='glow_letters', res=3)
    S['awn'] and awning(w, W[0] - 2, W[1] + 2, v1 + 3, .55, [getattr(T, c) for c in S['awn']], .28)
    goods(R, H, T, kind, xm - .02 if kind != 'gowns' else xm - .12, x1 - x0 - .40, back, zf - .25)
    # upper storey: a gallery of blind arches with a lattice
    v0, v2 = h1 + 6, q_(top); m = max(2, round((x1 - x0) / 1.0)); w.cells(-n, v0, 0, n, v0 + 1, 2, T.gold1)
    for i in range(m):
        p, q = -n + round(2 * n * i / m) + 4, -n + round(2 * n * (i + 1) / m) - 4; U, V = np.meshgrid(np.arange(p, q) + .5 - (p + q) / 2, np.arange(v0 + 3, v2 - 4) + .5, indexing='ij'); s = v2 - 4 - (q - p) / 2 * .7; e = (q - p) / 2; dist = np.where(V < s, np.abs(U), np.hypot(U, (V - s) / .7)); masked(w, dist < e, p, v0 + 3, -3, 0, None); masked(w, dist < e, p, v0 + 3, -4, -3, T.verdigris1); masked(w, (dist < e) & ((np.mod(U + V, 7) < 1.2) | (np.mod(U - V, 7) < 1.2)), p, v0 + 3, -3, -2, T.gold1); masked(w, (dist < e) & (dist > e - 1.6), p, v0 + 3, -3, 1, T.trimstone1)
    c = SOFT if kind != 'jewels' else COOL; R.lamp('area', at=(xm, 2.92, zf - .9), to=(0, -1, -.15), power=30, size=(x1 - x0 - .8, .9), color=c); R.lamp('area', at=(xm, 2.90, back + .45), to=(0, -.9, -.6), power=17, size=(x1 - x0 - .8, .2), color=c); R.lamp('area', at=(xm, height + .28, zf + .10), to=(0, 1, .12), power=1.6, size=(x1 - x0 - .4, .08), color=WARM); R.lamp('area', at=(xm, 2.45, zf + .62), to=(0, -1, .1), power=5, size=(x1 - x0 - .8, .1), color=WARM)


def cornershop(R, H, T, name, q, side, kind):
    """a pavilion against a side wall, open to the aisle and to the south: round corner post, windows on two sides, its roof a deck with a balustrade of gold. side 1: its long face to the east"""
    x0, z0, x1, z1 = q; surf = kind == 'surf'; B, M, F, I = (T.c_teal1, T.gold1, T.c_teal1, T.c_white) if surf else (T.c_plum1, T.gold1, T.c_plum1, T.c_blush); name_ = 'shop_' + kind; top = 3.05; A = (T.c_aqua1, T.c_white1) if surf else (T.c_yellow1, T.c_violet1)
    with H.group(name_, cut=1, gives=1):
        H.box(x0, 0, z0, x1, .15, z1, T.black1); H.box(x0 + .05, .10, z0 + .05, x1 - .05, .15, z1 - .05, T.teakslat if surf else T.f_white); H.box(x0, .15, z0, x1, top + .60, z0 + .10, I); H.box(x0, top, z0, x1, top + .60, z1, B); H.box(x0 + .10, top - .05, z0 + .10, x1 - .10, top, z1 - .10, T.trimstone)
        wx = x0 if side > 0 else x1; wa, wb = sorted((wx, wx + side * .05)); H.box(wa, .15, z0, wb, top, z1, I)
        # posts
        ix = x1 if side > 0 else x0; P = [(ix - side * .15, z1 - .15), (ix - side * .15, z0 + .15), (wx + side * .15, z1 - .15), (ix - side * .15, (z0 + z1) / 2 + .55)]
        for x, z in P: turned(H, x, 0, z, [(.0, .20, .17, T.black1), (.20, .25, .165, M), (.25, top - .15, .11, T.c_white1 if surf else T.gold1), (top - .15, top - .10, .15, M), (top - .10, top, .17, B)])
        # plinths and glass
        S = H.wall((x0 + x1) / 2, 0, z1, 0); n = q_((x1 - x0) / 2); S.cells(-n + 6, 6, -6, n - 6, 18, -1, B); S.cells(-n + 6, 18, -7, n - 6, 20, 0, T.trimstone1); S.frame(-n + 12, 8, n - 12, 16, 1, 1, M, -1); W = H.wall(ix, 0, (z0 + z1) / 2, 90 * side); m = q_((z1 - z0) / 2); lo, hi = (-m + 6, -q_(.55) - 6) if side > 0 else (q_(.55) + 6, m - 6)
        lo, hi = (lo, hi) if lo < hi else (hi, lo); W.cells(lo, 6, -6, hi, 18, -1, B); W.cells(lo, 18, -7, hi, 20, 0, T.trimstone1); W.frame(lo + 4, 8, hi - 4, 16, 1, 1, M, -1)
        # board round both faces, awnings, the deck
        v0, v1 = q_(top), q_(top + .60)
        for f, k in ((S, n), (W, m)):
            f.cells(-k, v0, 0, k, v1, 2, F); f.frame(-k + 2, v0 + 2, k - 2, v1 - 2, 1, 1, M, 2); f.cells(-k, v1 - 1, 0, k, v1 + 1, 5, T.trimstone1); f.cells(-k, v0 - 1, 0, k, v0 + 1, 3, M); awning(f, -k + 2, k - 2, v0, .45, A, .22, 7)
        H.ring((x0, z0, x1, z1), top + .60, top + .625, .12, T.trimstone1); H.ring((x0 + .05, z0 + .05, x1 - .05, z1 - .05), top + .85, top + .90, .05, M); [H.box(x - .0125, top + .625, z - .0125, x + .0125, top + .85, z + .0125, M) for x, z in [(x, z1 - .075) for x in np.arange(x0 + .1, x1, .15)] + [(ix - side * .075, z) for z in np.arange(z0 + .1, z1, .15)]]
    kw = dict(cut=0, gives=name_); y = top + .30 - .30 * .36; xm = (x0 + x1) / 2; zm = (z0 + z1) / 2; words(R, name, xm, y, z1 + .05 + .004, size=.30, depth=.03, mat='glow_letters', res=3, **kw); words(R, name, ix + side * (.05 + .004), y, zm, 90 * side, .30, .03, 'glow_letters', res=3, **kw)
    g = [((x0 + .3, z1 - .10), (x1 - .3, z1 - .10))]; [R.add('glass', quad((a[0], .5, a[1]), (b[0], .5, b[1]), (b[0], 2.70, b[1]), (a[0], 2.70, a[1])), dens=0, cut=1, gives=name_) for a, b in g]; gx = ix - side * .10; za, zb = zm + .7, z1 - .3; R.add('glass', quad(*((gx, .5, zb), (gx, .5, za), (gx, 2.7, za), (gx, 2.7, zb)) if side > 0 else ((gx, .5, za), (gx, .5, zb), (gx, 2.7, zb), (gx, 2.7, za))), dens=0, cut=1, gives=name_)
    with H.group(name_ + '_goods', cut=1, gives=1):
        w = H.wall(xm, .15, z0 + .10, 0); wide = x1 - x0 - .2; k = q_(wide / 2)
        if surf:
            U, V = np.meshgrid(np.arange(2 * k) + .5, np.arange(112) + .5, indexing='ij'); w.cells(-k, 0, 0, k, 112, 1, T.c_aqua1); [masked(w, V < h + 7 * np.sin(U / 11 + p) + 3 * np.sin(U / 5 + p * 2), -k, 0, 0, d, c) for h, p, d, c in ((66, 0, 2, T.c_blue1), (44, 1.4, 3, T.c_teal1), (26, 2.8, 4, T.c_navy1))]; masked(w, np.hypot(U - 2 * k * .72, V - 88) < 14, -k, 0, 1, 2, T.c_yellow1)
            for i, (a, b, t) in enumerate((('orange', 'yellow', 2.15), ('white', 'red', 2.3), ('aqua', 'navy', 2.05), ('yellow', 'blue', 2.25), ('rose', 'white', 1.95), ('lime', 'teal', 2.2))): board_(H, T, x0 + .55 + i * .66, .20, z0 + .45 + .08 * (i % 2), a, b, t)
            H.box(x0 + .3, .55, z0 + .30, x1 - .4, .60, z0 + .66, T.teakslat1); tx = xm - side * .1; H.box(tx - .95, .15, z1 - 1.75, tx + .95, .75, z1 - .95, T.teakslat1); H.box(tx - 1.0, .75, z1 - 1.8, tx + 1.0, .80, z1 - .90, T.trimstone1); f = H.wall(tx, .80, z1 - 1.15, 0)
            for i, (a, b) in enumerate((('orange', 'white'), ('blue', 'yellow'), ('red', 'white'), ('lime', 'navy'))): art(f, 'hat', -28 + i * 19, 0, -4, 5, tint(T, a, b), 1)
            f2 = H.wall(xm, .55, z1 - .45, 0); [art(f2, 'tee', -52 + i * 26, 14, -1, 1, tint(T, a, b), 1) or 0 for i, (a, b) in enumerate((('aqua', 'white'), ('yellow', 'orange'), ('white', 'blue'), ('red', 'yellow'), ('navy', 'aqua')))]; f2.cells(-k + 10, 27, -1, k - 10, 28, 0, T.gold1)
        else:
            w.cells(-k, 0, 0, k, 112, 1, T.c_violet1); C = list(GOODS)
            for j in range(4):
                v = 16 + 24 * j; w.cells(-k + 2, v - 2, 0, k - 2, v, 12, T.c_white1); w.cells(-k + 4, v - 3, 7, k - 4, v - 2, 10, T.shelflit1)
                for i in range(10): u = -k + 11 + i * ((2 * k - 22) // 9); art(w, ('globe', 'bear', 'mug', 'tower', 'dice', 'globe', 'bear', 'hat', 'tower', 'mug')[(i * 3 + j) % 10], u, v, 3, 9, tint(T, ('red', 'tan', 'yellow', 'aqua', 'rose', 'orange', 'green', 'white')[(i * 5 + j * 3) % 8], ('white', 'navy', 'black')[(i + j) % 3]))
            f2 = H.wall(xm, .55, z1 - .45, 0); f2.cells(-k + 10, 66, -1, k - 10, 67, 0, T.gold1); [art(f2, 'tee', -52 + i * 26, 53, -1, 1, tint(T, a, b), 1) for i, (a, b) in enumerate((('rose', 'white'), ('white', 'red'), ('black', 'yellow'), ('blue', 'white'), ('orange', 'violet')))]
            tx = xm + side * .2; turned(H, tx, .15, z1 - 1.35, [(0, .10, .60, T.black1), (.10, .60, .55, T.c_violet1), (.60, .65, .62, T.gold1), (.65, .70, .60, T.c_white1), (.70, 1.0, .10, T.gold1), (1.0, 1.05, .40, T.c_white1)]); [art(H.wall(tx + .42 * math.sin(a), .85, z1 - 1.35 + .42 * math.cos(a), 0), ('globe', 'bear', 'mug')[i % 3], 0, 0, -2, 2, tint(T, ('red', 'tan', 'aqua')[i % 3], 'white')) for i, a in enumerate(np.linspace(-1.5, 1.5, 6))]; art(H.wall(tx, 1.20, z1 - 1.38, 0), 'globe', 0, 0, -4, 4, tint(T, 'red'), 2)
    R.lamp('area', at=(xm, top - .10, zm), to=(0, -1, 0), power=40, size=(x1 - x0 - .8, z1 - z0 - 1), color=SOFT); R.lamp('area', at=(xm, top - .08, z0 + .9), to=(0, -.8, -.6), power=13, size=(x1 - x0 - .8, .2), color=SOFT); R.lamp('area', at=(xm, 2.6, z1 + .5), to=(0, -1, .1), power=5, size=(x1 - x0 - .8, .1), color=WARM); R.lamp('area', at=(ix + side * .5, 2.6, zm), to=(side * .1, -1, 0), power=5, size=(.1, z1 - z0 - .8), color=WARM)


# ── moving stairs ──
def movingstairs(R, H, T, x, label, up, name):
    """the case of an escalator rising north to a hall behind the wall: panelled side walls, glass, rails; the steps are the game's"""
    y_ = lambda Z: np.clip(3.0 * (7.15 - Z) / 4.2, 0, 3.0); G, P, K = T.gold1, T.c_plum1, T.c_black1
    with H.group(name, cut=1, gives=1):
        for s in (-1, 1):
            a, b = sorted((x + s * .66, x + s * .80)); H.shape_(a, 0, 2.0, b, 3.3, 7.6, P, lambda X, Y, Z: Y < y_(Z) + .20); o, i = sorted((x + s * .80, x + s * .825)); H.shape_(o, 0, 2.0, i, 3.3, 7.6, G, lambda X, Y, Z: (np.abs(Y - y_(Z) - .16) < .02) | (Y < .10) & (Y > .05) | (np.abs(Y - y_(Z) + .10) < .013) & (Y > .15)); H.shape_(a, 0, 2.0, b, 4.1, 7.6, K, lambda X, Y, Z: (np.abs(Y - y_(Z) - .92) < .04) & (Z < 7.45) | (np.abs(np.hypot(Z - 7.30, Y - .56) - .38) < .045) & (Z > 7.30))
            c, d = sorted((x + s * .63, x + s * .66)); H.shape_(c, 0, 2.0, d, 3.4, 7.5, T.litamber1, lambda X, Y, Z: np.abs(Y - y_(Z) - .165) < .014)
        H.shape_(x - .66, 0, 2.0, x + .66, 3.1, 7.6, T.graphite1, lambda X, Y, Z: Y < y_(Z) - .30); H.box(x - .80, 0, 7.15, x + .80, .05, 8.0, T.steelgrey1); H.box(x - .60, .05, 7.15, x + .60, .075, 7.20, T.lineyellow1); H.box(x - .66, 2.80, 2.0, x + .66, 3.0, 2.95, T.steelgrey1)
        [H.box(x - .55 + .1 * k, .05, 7.25, x - .525 + .1 * k, .06, 7.9, T.graphite1) for k in range(12)]
    f = lambda z: 3.0 * (7.15 - z) / 4.2; [R.add('glass', quad((x + s * .73, f(7.1) + .2, 7.1), (x + s * .73, f(2.95) + .2, 2.95), (x + s * .73, f(2.95) + .88, 2.95), (x + s * .73, f(7.1) + .88, 7.1)), dens=0, cut=1, gives=name) for s in (-1, 1)]
    # the hall above
    H.box(x - .95, 2.9, 1.9, x + .95, 5.55, 2.0, T.ashlar); H.shape_(x - 1.1, 2.9, 2.0, x + 1.1, 5.7, 2.1, T.trimstone1, lambda X, Y, Z: (np.abs(X - x) < .95) & (Y < 4.75) | (np.hypot(X - x, Y - 4.75) < .95)); H.shape_(x - 1.1, 2.9, 2.0, x + 1.1, 5.7, 2.125, G, lambda X, Y, Z: (lambda d: np.abs(d - .84) < .02)(np.where(Y < 4.75, np.abs(X - x), np.hypot(X - x, Y - 4.75)))); H.shape_(x - .8, 3.0, .7, x + .8, 5.6, 2.2, None, lambda X, Y, Z: (np.abs(X - x) < .75) & (Y < 4.75) | (np.hypot(X - x, Y - 4.75) < .75)); H.shape_(x - .8, 3.0, .6, x + .8, 5.6, .7, T.daylit, lambda X, Y, Z: (np.abs(X - x) < .80) & (Y < 4.75) | (np.hypot(X - x, Y - 4.75) < .80)); H.box(x - .8, 2.95, .6, x + .8, 3.0, 2.0, T.steelgrey)
    b = H.wall(x, 3.0, .70, 0); [b.cells(u, 0, 0, u + 1, 90, 1, T.walnut1) for u in (-20, 19)]; b.cells(-30, 34, 0, 30, 36, 1, T.walnut1); w = H.wall(x, 4.02, 2.0, 0); w.cells(-30, 0, -3, 30, 17, 3, T.nightpaint1); w.frame(-31, -1, 31, 18, 1, 4, G, -3); words(R, label, x, 4.02 + .07, 2.0 + .079, size=.27, depth=.02, mat='glow_letters', res=3); R.lamp('area', at=(x, 5.0, 1.4), to=(0, -1, .5), power=10, size=(1.1, .5), color=SOFT)
    c = (0, 6, 12) if up else (12, 6, 0); [b.cells(-h, 8 + 2 * j, 1, h, 10 + 2 * j, 2, T.litgreen1 if up else T.litamber1) for j, h in enumerate(range(8, 0, -2) if up else range(2, 10, 2))]


# ── canal ──
def canal(R, H, T, q, h=.15, down=.55):
    """a basin of glazed tiles with a broad rim of stone, lamps under the rim"""
    x0, z0, x1, z1 = q; r = .28; i = (x0 + r, z0 + r, x1 - r, z1 - r); H.box(x0, -down - .05, z0, x1, h, z1, T.trimstone); H.box(x0 - .05, 0, z0 - .05, x1 + .05, .05, z1 + .05, T.f_green); H.ring((x0 - .025, z0 - .025, x1 + .025, z1 + .025), h - .05, h - .025, .025, T.gold1); H.box(i[0], -down, i[1], i[2], h, i[3], None); H.box(i[0], -down - .05, i[1], i[2], -down, i[3], T.water_in); H.ring(i, -down, h - .05, -.05, T.glazed1); H.ring(i, h - .05, h - .025, .025, T.gold1, -.05)
    n = max(1, round((z1 - z0) / 2)); [R.lamp('area', at=(x, -.12, i[1] + (i[3] - i[1]) * (k + .5) / n), to=(s, -.5, 0), power=1.7, size=(.1, 1.2), color=(.35, .9, 1)) for k in range(n) for x, s in ((i[0] + .06, 1), (i[2] - .06, -1))]


def bridgerail(R, H, T, x0, x1, z, name):
    """a balustrade of stone with a lamp on each end post"""
    W = T.trimstone1; G = T.gold1
    with H.group(name, cut=1, gives=1):
        H.box(x0, 0, z - .125, x1, .10, z + .125, W); H.box(x0, .60, z - .125, x1, .70, z + .125, W); H.box(x0, .575, z - .10, x1, .60, z + .10, G); n = round((x1 - x0 - .4) / .22)
        for k in range(n): turned(H, s5(x0 + .2 + (x1 - x0 - .4) * (k + .5) / n), .10, z, [(0, .05, .06, W), (.05, .12, .03, W), (.12, .28, (.045, .062), W), (.28, .40, (.055, .025), W), (.40, .475, .05, W)])
        for x in (x0, x1): H.box(x - .175, 0, z - .175, x + .175, .75, z + .175, W); H.box(x - .20, .75, z - .20, x + .20, .80, z + .20, G); [H.wall(x, 0, z + s * .175, 0 if s > 0 else 180).frame(-5, 5, 5, 26, 1, 1, G) for s in (-1, 1)]; turned(H, x, .80, z, [(0, .05, .08, G), (.05, .80, .025, T.verdigris1), (.40, .45, .05, G)]); [turned(H, x + dx, 1.55, z, [(0, .03, .05, G), (.03, .20, (.08, .08), T.milk1), (.20, .23, .05, G)]) for dx in (-.15, 0, .15)]; H.box(x - .15, 1.52, z - .025, x + .15, 1.55, z + .025, T.verdigris1); R.lamp('point', 'lamp_room', at=(x, 1.95, z), power=1.6, radius=.12, color=WARM)


def fountain(R, H, T, x, z, y=-.55):
    """three bowls one over the other between petals of rose stone, a bud of gold on top; the threads of water and the fish are the game's"""
    S, G, C = T.f_tan1, T.gold1, T.f_rose1; H.shape_(x - 1.2, y, z - 1.2, x + 1.2, .22, z + 1.2, S, lambda X, Y, Z: np.hypot(X - x, Z - z) < np.where(Y > .08, 1.10, 1.0)); H.shape_(x - 1.2, .14, z - 1.2, x + 1.2, .19, z + 1.2, G, lambda X, Y, Z: np.abs(np.hypot(X - x, Z - z) - 1.10) < .03)
    for n, r0, r1, y0, y1, look, o in ((14, .45, .98, .22, .52, C, 0), (10, .30, .72, .34, .72, T.c_blush1, .3)):
        def f(X, Y, Z): d = np.hypot(X - x, Z - z); a = np.arctan2(X - x, Z - z); t = (d - r0) / (r1 - r0); h = y0 + (y1 - y0) * np.clip(t, 0, 1) ** 1.4; w = .5 * np.sqrt(np.clip(1 - (2 * np.clip(t, 0, 1) - .72) ** 2 * .9, 0, 1)); w = np.where(t > .72, .5 * np.sqrt(np.clip(1 - ((t - .72) / .28) ** 2, 0, 1)), .5); return (t >= 0) & (t <= 1) & (np.abs(Y - h) < .032) & (np.abs(np.mod(a * n / (2 * math.pi) + o, 1) - .5) < w * .94)
        H.shape_(x - r1, y0 - .05, z - r1, x + r1, y1 + .06, z + r1, look, f)
    turned(H, x, .20, z, [(0, .35, (.34, .18), S), (.35, .70, (.14, .16), S), (.70, .95, (.22, .70), S), (.95, 1.10, (.72, 1.0), S), (1.10, 1.15, 1.0, G, .92), (1.05, 1.10, .92, T.c_aqua1), (1.05, 1.45, (.16, .11), S), (1.45, 1.60, (.10, .18), S), (1.60, 1.76, (.22, .50), S), (1.76, 1.82, .52, G, .46), (1.74, 1.79, .46, T.c_aqua1)])
    H.shape_(x - .25, 1.95, z - .25, x + .25, 2.40, z + .25, G, lambda X, Y, Z: np.hypot(X - x, Z - z) < .20 * np.sin(np.clip((Y - 1.93) / .47, 0, 1) * math.pi) ** .8 * (.86 + .14 * np.cos(6 * np.arctan2(X - x, Z - z)))); turned(H, x, 2.36, z, [(0, .10, .035, T.milk1)]); [R.lamp('spot', at=(x + a * 1.5, .05, z + b * 1.5), to=(-a * .7, 1.0, -b * .7), power=8, angle=70, blend=.9, radius=.08, color=c) for a, b, c in ((1, 1, (.6, .95, 1)), (-1, 1, (.6, .95, 1)), (1, -1, WARM), (-1, -1, WARM))]


def moor(H, T, x, z, a, name, y=-.55):
    with H.group(name, cut=1, gives=1):
        H.shape_(x - .1, y, z - .1, x + .1, 1.35, z + .1, G_(T, a), lambda X, Y, Z: (np.hypot(X - x, Z - z) < .072) & (np.mod(Y * 2.6 + np.arctan2(X - x, Z - z) / (2 * math.pi), 1) < .5)); H.shape_(x - .1, y, z - .1, x + .1, 1.35, z + .1, T.c_white1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < .072) & (np.mod(Y * 2.6 + np.arctan2(X - x, Z - z) / (2 * math.pi), 1) >= .5)); turned(H, x, 1.35, z, [(0, .05, .11, T.gold1), (.05, .20, .08, T.milk1), (.20, .25, .11, T.gold1), (.25, .34, (.08, .02), T.gold1)])


# ── booths ──
def booth(R, H, T, x, z, w, d, title, look, name, accent='gold1', size=.30, counter=1.05):
    """a stand with a counter to the south and a wall at its back, so that somebody has a metre and a half between them; its name on a board that two posts carry"""
    x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; B = getattr(T, look); G = getattr(T, accent)
    with H.group(name, cut=1, gives=1):
        H.box(x0, 0, z1 - .55, x1, .10, z1 - .05, T.black1); H.box(x0, .10, z1 - .50, x1, counter - .05, z1 - .05, B); H.box(x0 - .05, counter - .05, z1 - .60, x1 + .05, counter, z1, T.f_white); H.box(x0 - .025, counter - .075, z1 - .55, x1 + .025, counter - .05, z1 - .025, G); W = H.wall(x, 0, z1 - .05, 0); n = q_(w / 2); W.cells(-n, 4, 0, n, 5, 1, G); m = max(3, round(w / .8))
        for i in range(m): p, q = -n + round(2 * n * i / m) + 2, -n + round(2 * n * (i + 1) / m) - 2; W.panel(p, 8, q, q_(counter) - 6, [(1, 1, G), (2, 0, None), (1, 1, G)])
        for s in (-1, 1): p, q = sorted((x + s * w / 2, x + s * (w / 2 - .10))); H.box(p, 0, z0, q, 1.0, z1 - .5, B); H.box(p, 1.0, z0, q, 1.05, z1 - .5, G); c = x + s * (w / 2 - .10); turned(H, c, counter, z1 - .28, [(0, .05, .09, G), (.05, 2.45 - counter, .04, G), (2.40 - counter, 2.45 - counter, .09, G)])
        H.box(x0, 0, z0, x1, 2.75, z0 + .10, B); H.box(x0, 2.45, z1 - .38, x1, 3.05, z1 - .18, B); F = H.wall(x, 2.45, z1 - .18, 0); F.frame(-n, 0, n, 24, 1, 1, G); F.frame(-n + 3, 3, n - 3, 21, 1, 1, G); [F.cells(u, v, 0, u + 1, v + 1, 2, T.bulb1) for u in range(-n + 4, n - 3, 6) for v in (1, 22)]; H.box(x0, 3.0, z0, x1, 3.05, z1 - .18, B); H.box(x0 + .1, 2.95, z0 + .1, x1 - .1, 3.0, z1 - .4, T.trimstone)
    words(R, title, x, 2.75 - size * .36, z1 - .18 + .029, size=size, depth=.03, mat='glow_letters', res=3, cut=0, gives=name); R.lamp('area', at=(x, 2.93, z), to=(0, -1, 0), power=15, size=(w - .6, .8), color=SOFT); R.lamp('area', at=(x, 2.4, z1 + .25), to=(0, -1, .05), power=6, size=(w - .4, .1), color=WARM); return H.wall(x, 0, z0 + .10, 0), n


# ── lanterns ──
def lantern(R, H, T, x, y, z, up, name, power=5, k=1.0):
    """a six sided lantern of gold and warm glass on a rod from `up`"""
    G = T.gold1
    with H.group(name, cut=1, gives=1, mirror=1): turned(H, x, y, z, [(-.12 * k, 0, (.02, .10 * k), G), (0, .03, .21 * k, G), (.03, .50 * k, (.16 * k, .20 * k), T.milk1), (.50 * k, .54 * k, .26 * k, G), (.54 * k, .72 * k, (.24 * k, .04), G), (.72 * k, up - y, .02, G)]); H.shape_(x - .3, y, z - .3, x + .3, y + .52 * k, z + .3, G, lambda X, Y, Z: (lambda d, a, r: (d < r + .03) & (d > r - .01) & ((np.abs(np.mod(a * 6 / (2 * math.pi) + .5, 1) - .5) * 2 * math.pi / 6 * d < .016) | (np.abs(np.mod(Y - y, .24 * k) - .12 * k) < .013)))(np.hypot(X - x, Z - z), np.arctan2(X - x, Z - z), (.16 + .04 * (Y - y) / (.5 * k)) * k))
    R.lamp('point', 'lamp_room', at=(x, y - .22, z), power=power, radius=.15, color=WARM)
