"""The hall of the reef in cubes: a flooded temple court round an open tank with a galleon in it; in the north a colossal face that pours water between two windows on the deep, glass columns of jellies along carved walls, a touch pool, the golden crocodile, a radio at the bottom of the sea; warm fire against blue water."""
import math
import numpy as np
from shapes import quad, at, join
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_reef import *

X0, X1, Z0, Z1 = 2.0, 28.0, 2.0, 32.6; TOP = 6.0; WARM = (1, .72, .40); GLOW = (1, .82, .56); SEA = (.30, .80, 1.0); DEEP = (.12, .46, 1.0); FIRE = (1, .56, .20)
DYES = [0xff5a3c, 0xff8a1e, 0xf23c8c, 0x9a5cf0, 0xffcf3a, 0x2fc8b4, 0xff7fa8, 0x4a8cff, 0xe83a52, 0x7ad84a]
TANK = (9.0, 7.0, 22.0, 17.0); LEVEL = .95; TUBES = [(3.2, 7.2, 0), (3.1, 17.6, 1), (26.9, 7.2, 1), (26.9, 11.6, 0), (26.9, 18.6, 2), (3.2, 24.6, 2)]; TONES_ = [[[0xff8ac0, 0xffd6b0], [0xffb0a0, 0xff8ad0]], [[0x7ff0d0, 0xd0a8ff], [0xb89aff, 0x8af0e0]], [[0xffb45a, 0xfff0c0], [0x7ab8ff, 0xffc890]]]
WIN = [(3.05, 12.15), (18.85, 27.75)]; COLS = [(10.6, 20.6, 1.2), (20.2, 20.6, .9), (9.6, 26.6, 1.0), (22.0, 26.6, .7)]


def build(R):
    R.volume = (2.8, 4.4, 27.2, 32.0, 2.05, [.4, 1.4, 2.9, 4.8]); R.world = None; R.cubes = True; R.even = True; R.cell = 60; R.layers = {'always': dict(spp=26, gain=.85)}; R.look = 'always'
    R.extra['materials'] = INKS | {'glass': dict(color=[.93, .97, .97], glass=True, metal=0, rough=.02, tint=.03, specular=.22)}; R.extra['grade'] = {'contrast': 1.24, 'sat': 1.12, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.extra['water'] = False
    box_ = ((X0, 0, Z0), (X1, TOP, Z1)); R.probes = [((15.5, 2.3, 20), *box_), ((15.5, 2.3, 5.6), *box_), ((5.6, 2.3, 13), *box_), ((24.6, 2.3, 13), *box_)]
    R.camera = dict(roof=TOP - .2, min=[X0 + .9, Z0 + 1], max=[X1 - .9, 40], end=Z1 - .35, back=.05, walls=[X0, X1, Z1], pitch=12.5, dist=7.8); R.signed = ['reef_tunnel']; R.seats = []; R.keep = ['tikiTorch:live:0', 'poolGary:live:0.025']; R.extra['sea'] = life(); R.extra['spouts'] = [[15.5 + .07 * k, 1.98, 3.98, .02, .42, 0] for k in range(-2, 3)]
    R.views = dict(game=((15.5, 3.4, 30.6), (15.5, 1.3, 21), 46), tank=((15.5, 3.3, 26.4), (15.5, 1.3, 15), 46), head=((15.5, 2.9, 13.5), (15.5, 2.0, 4), 52), lagoon=((7.6, 3.0, 13.6), (7.6, 1.8, 4), 50), west=((6, 3.2, 24.6), (4.4, 1.3, 14), 46), east=((25, 3.2, 27), (24.4, 1.2, 18), 46), plan=((15, 32, 16.1), (15, 0, 16), 60))
    H = R.hall = masonry.Hall((.6, -.9, -.4), (30.0, 6.4, 33.4)); H.seeds = [(15.5, 2, 20), (7.6, 2.6, 2.4), (23.3, 2.6, 2.4), (29.0, 1.5, 15.5), (15.5, .2, 8)]; T = reef(H); H.fields[''] = {'cut': 0}
    T.abyss_v1 = H.look([0x1c1452, 0x241a66], speck([2, 1], 301, 9), rough=.9, vary=.05); T.rune = H.look([0x5affe0], rough=.4, glow=3.4, vary=0, wins=1)
    R.coarse = dict(one=('', 'flanks', 'roof', 'depths', 'tankbed'), twice=dict(tankbed=(4, None)))
    shell_(R, H, T); ground_(R, H, T); north(R, H, T); tank(R, H, T); tubes_(R, H, T); pools(R, H, T); small(R, H, T); lights(R); growth(R)


def shell_(R, H, T):
    H.box(.6, -.9, -.4, 30, 6.4, 33.4, T.temple); H.box(X0, 0, Z0, X1, TOP, Z1, None)
    # a coffered roof with openings of blue light
    with H.group('roof', cut=0):
        H.box(X0, TOP, Z0, X1, TOP + .1, Z1, T.hollow)
        for x in np.arange(X0, X1 + .1, 3.25): H.box(x - .2, TOP - .3, Z0, x + .2, TOP, Z1, T.temple)
        for z in np.arange(Z0 + .4, Z1, 3.25): H.box(X0, TOP - .2, z - .2, X1, TOP, z + .2, T.temple)
    for x, a, s in ((X0, 90, 1), (X1, -90, -1)):
        w = H.wall(x, 0, 15.5, a); q = lambda z: int(round((15.5 - z) / CELL)) * s
        with H.group('flanks', dry=1, cut=0):
            for z0, z1, seed in (((2.0, 32.6, 0),) if s > 0 else ((2.0, 13.6, 1), (17.4, 32.6, 2))): lo, hi = sorted((q(z0), q(z1))); flank(H, T, w, lo, hi, 5, 132, seed)
    # the gate of the tunnel in the east, a round mouth of bronze under a face
    x = X1; H.box(x - .45, 0, 13.6, x, 3.35, 17.4, T.temple); H.box(x - .55, 3.35, 13.5, x, 3.55, 17.5, T.carved1); f = H.wall(x - .45, 0, 15.5, -90)
    for u in (-70, 46): f.cells(u, 10, 0, u + 24, 126, 1, T.carved1); M = fishes(24, 24, 24); [masked(f, M == 1, u, v, 1, 2, T.fired1) for v in (22, 60, 98)]
    H.shape_(x - .6, 0, 14.0, x + 1.7, 3.0, 17.0, None, lambda X, Y, Z: (np.abs(Z - 15.5) < 1.2) & ((Y < 1.7) | (np.hypot(Z - 15.5, Y - 1.7) < 1.2))); H.shape_(x - .5, 0, 14.0, x - .4, 3.2, 17.0, T.verdigris1, lambda X, Y, Z: (((np.abs(Z - 15.5) < 1.35) & (Y < 1.7)) | ((np.hypot(Z - 15.5, Y - 1.7) < 1.35) & (Y >= 1.7))) & ~((np.abs(Z - 15.5) < 1.2) & ((Y < 1.7) | (np.hypot(Z - 15.5, Y - 1.7) < 1.2))))
    H.box(x + 1.5, 0, 14.2, x + 1.7, 3, 16.8, T.abyss1)
    for k in (.3, .9, 1.45): H.shape_(x + k, 0, 14.2, x + k + .1, 3.0, 16.8, T.bronze1, lambda X, Y, Z: ((np.abs(Z - 15.5) < 1.2) & ((Y < 1.7) | (np.hypot(Z - 15.5, Y - 1.7) < 1.2))) & ~((np.abs(Z - 15.5) < 1.1) & ((Y < 1.7) | (np.hypot(Z - 15.5, Y - 1.7) < 1.1))))
    colossus(H, T, (x - .35, 3.5, 15.7), -66, .84, lit=True)
    with H.group('roof', cut=0): H.box(X0, TOP, Z0, X1, 6.4, Z1, T.hollow)
    for z, s in ((6.0, 4.0), (13.0, 5.0), (21.0, 4.4), (28.4, 5.0)): roots(H, T, (X0 + .42, TOP, z), (1, 0), 4, s, int(z))
    for z, s in ((9.4, 4.6), (12.9, 3.2), (21.6, 5.0), (29.0, 4.4)): roots(H, T, (X1 - .42, TOP, z), (-1, 0), 4, s, int(z) + 7)
    with H.group('sign_e', cut=1, gives=1): H.box(24.6, 2.62, 14.05, 26.7, 3.0, 14.1, T.water_stone1); w = H.wall(25.65, 2.62, 14.1, 0); w.frame(-42, 0, 42, 15, 1, 1, T.bronze1); [H.box(25.65 + s * .8 - .025, 3.0, 14.05, 25.65 + s * .8 + .025, TOP - .2, 14.1, T.bronze1) for s in (-1, 1)]
    words(R, 'Reef Tunnel', 25.65, 2.72, 14.104, size=.21, depth=.012, mat='glow_letters', res=3, side=False, cut=0, gives='sign_e')


def ground_(R, H, T):
    H.box(X0 - .1, -.5, Z0, X1 + 1.7, 0, Z1, None); G = Ground(H, (1.8, 1.8, 29.8, 32.8), TONES + ['temple', 'carved', 'basalt', 'water_stone', 'verdigris', 'fired', 'bronze', 'hollow', 'lapis', 'turq']); on = G.on; X, Z = G.X, G.Z; G.slabs(on(-99, -99, 99, 99), 'carved', 24, 'hollow', 'fired')
    # the ring way: black water-stone where the light lies, in it sharks of bronze, borders of waves
    ring_ = on(5.4, 4.6, 25.2, 20.2) & ~on(8.6, 6.6, 22.4, 17.4); G.slabs(ring_, 'basalt', 18, 'water_stone'); e = np.minimum.reduce([X - 5.4, 25.2 - X, Z - 4.6, 20.2 - Z]); G.paint(ring_ & (e < .08), 'bronze'); t = np.where(np.minimum(X - 5.4, 25.2 - X) < np.minimum(Z - 4.6, 20.2 - Z), Z, X)
    b = ring_ & (e > .12) & (e < .52); u = np.mod(t, .55) - .275; r = np.hypot(u, e - .32); a = np.arctan2(e - .32, u); G.paint(b, 'lapis'); G.paint(b & (np.abs(np.mod(r - a * .11 / math.pi, .11) - .055) < .030) & (r < .20), 'turq'); G.paint(ring_ & (e > .52) & (e < .60), 'bronze')
    def shark(cx, cz, way, k, col):
        p, q = ((X - cx) * way, (Z - cz) * way) ; p, q = p / k, q / k; body = (np.abs(p) < .95) & (np.abs(q - .10 * np.sin(p * 2)) < .20 * np.clip(1 - np.abs(p - .15) / .95, 0, 1) ** .55); tail = (p < -.78) & (p > -1.15) & (np.abs(q - .10 * np.sin(p * 2)) < (-p - .70) * .75); f = (p > -.05) & (p < .42) & (np.abs(q) < .55 * (p + .05) ** 0 * np.clip((.42 - p) / .47, 0, 1) + .0) & (np.abs(q) > .1); G.paint(ring_ & (body | tail | f), col); G.paint(ring_ & (np.hypot(p - .70, np.abs(q) - .07) < .035), 'basalt')
    for i, x in enumerate((8.6, 12.2, 15.8, 19.4, 22.8)): shark(x, 18.95, 1 if i % 2 else 1, .95, 'bronze' if i % 2 else 'verdigris')
    for i, x in enumerate((9.4, 12.6, 18.4, 21.6)): shark(x, 5.95, -1, .60, 'bronze' if i % 2 else 'verdigris')
    # the compass of sharks in the south
    cx, cz = 15.5, 22.8; d = np.hypot(X - cx, Z - cz); an = np.arctan2(X - cx, cz - Z)
    for r_, k in ((2.7, 'bronze'), (2.6, 'basalt'), (2.1, 'bronze'), (2.04, 'lapis'), (.98, 'bronze'), (.92, 'water_stone')): G.paint(d < r_, k)
    G.paint((d < 2.5) & (d > 2.2) & (np.mod(an / (2 * math.pi) * 36, 1) < .5) & (np.abs(np.abs(an) - math.pi / 2) < .42), 'turq'); G.paint((d < 2.5) & (d > 2.2) & (np.mod(an / (2 * math.pi) * 36, 2) < .5) & (np.abs(np.abs(an) - math.pi / 2) < .42), 'fired')
    for i in range(5):
        a = i * 2 * math.pi / 5; w = np.angle(np.exp(1j * (an - a))); p, q = w * 1.5 / .62, (d - 1.52) / .62; body = (np.abs(p) < .95) & (np.abs(q) < .26 * np.clip(1 - np.abs(p - .15) / .95, 0, 1) ** .55); tail = (p < -.76) & (p > -1.12) & (np.abs(q) < (-p - .68) * .85); f = (p > -.1) & (p < .36) & (q > .1) & (q < .62 * np.clip((.36 - p) / .46, 0, 1)); G.paint(body | tail | f, 'carved')
    s = np.abs(np.mod(an / (2 * math.pi) * 8, 1) - .5) * 2; G.paint((d < .86) & (s > .25 + d * .85), 'bronze'); G.paint(d < .16, 'turq')
    with H.group('floor', mirror=1, cut=0): G.lay(T)
    roundwords(R, 'MIND THE SHARKS', cx, cz, 2.35, .24, 0, step=9.0, top=True, mat='glow_letters'); roundwords(R, 'THEY MIND YOU', cx, cz, 2.35, .24, 180, step=9.0, mat='glow_letters')
    # a moat south of the court, before the lens: black water behind a low curb
    H.box(X0, -.45, 28.6, X1, 0, Z1, None); H.box(X0, -.5, 28.6, X1, -.40, Z1, T.reefrock); H.box(X0, -.4, 28.25, X1, .30, 28.6, T.temple1); H.box(X0, .30, 28.2, X1, .35, 28.65, T.carved1); w = H.wall(15, 0, 28.25, 180); M = fishes(1032, 10, 22); masked(w, M == 1, -516, 1, 0, 1, T.fired1)


def north(R, H, T):
    """two windows on the deep, between them the face that pours"""
    H.box(X0, 0, Z0, X1, TOP, 4.0, T.temple)
    for i, (a, b) in enumerate(WIN):
        back = T.abyss_v1 if i else T.abyss1; H.box(a, .80, .2, b, 4.45, 4.0, None); H.box(a, .8, .0, b, 4.45, .2, back); H.box(a - .3, .75, .2, a, 4.5, 3.7, T.reefrock); H.box(b, .75, .2, b + .3, 4.5, 3.7, T.reefrock); H.box(a, 4.45, .2, b, 4.5, 3.8, back)
        P = np.random.default_rng(40 + i)
        with H.group('depths', dry=1, cut=0):
          for _ in range(26): x, z = P.uniform(a, b), P.uniform(.4, 3.5); rr = P.uniform(.25, .7) * (1.25 - z / 4.4); hh = P.uniform(.25, .9) * (1.3 - z / 3.6); H.shape_(max(a, x - rr), .8, max(.2, z - rr), min(b, x + rr), .8 + hh + .05, min(3.6, z + rr), T.reefrock, lambda X, Y, Z: ((X - x) / rr) ** 2 + ((Z - z) / rr) ** 2 + ((Y - .8) / hh) ** 2 < 1)
        with H.group('depths', dry=1, cut=0): H.box(a, .75, .2, b, .85, 3.75, T.sand)
        w = H.wall((a + b) / 2, 0, 4.0, 0); n = int(round((b - a) / 2 / CELL)); w.frame(-n - 4, 30, n + 4, 180, 4, 3, T.bronze1); w.cells(-n - 6, 0, 0, n + 6, 10, 5, T.temple1); w.cells(-n - 6, 26, 0, n + 6, 30, 6, T.carved1); M = scrolls(2 * n, 14, 20); w.cells(-n, 11, 0, n, 25, 1, T.hollow1); masked(w, M == 1, -n, 11, 1, 3, T.carved1)
        for u in (-n // 3, n // 3): w.cells(u - 2, 30, -4, u + 2, 180, 1, T.verdigris1); w.cells(u - 1, 30, 1, u + 1, 180, 2, T.bronze1)
        w.cells(-n - 6, 180, 0, n + 6, 184, 7, T.carved1); w.cells(-n - 6, 184, 0, n + 6, 204, 3, T.hollow1); M = scrolls(2 * n + 12, 18, 20); masked(w, M == 1, -n - 6, 185, 3, 5, T.carved1); w.cells(-n - 6, 204, 0, n + 6, 208, 8, T.carved1)
        R.add('glass', quad((a, .8, 3.96), (b, .8, 3.96), (b, 4.45, 3.96), (a, 4.45, 3.96)), dens=0, mirror=0)
        with H.group(f'line{i}', light=0, cut=0): H.box(a + .1, 4.42, 3.80, b - .1, 4.445, 3.86, T.aqua_glow1)
    # the idol: a terrace, a colossal face with a spring in its mouth, a basin
    for k, (e, d, y) in enumerate(((2.55, 5.5, .15), (2.35, 5.2, .30), (2.15, 4.9, .45))): H.box(15.5 - e, 0 if k == 0 else y - .15, 3.4, 15.5 + e, y, d - .55, T.temple1 if k else T.carved1)
    H.box(12.75, 0, 3.4, 18.25, TOP, 4.0, T.temple); H.shape_(13.0, .45, 2.6, 18.0, 5.6, 4.0, None, lambda X, Y, Z: (np.abs(X - 15.5) < 2.05) & ((Y < 3.6) | (np.hypot(X - 15.5, Y - 3.6) < 2.05)) & (Y < 5.55)); H.box(13.4, .4, 2.4, 17.6, 5.7, 2.6, T.fired1); w = H.wall(15.5, 0, 4.0, 0)
    for s in (-1, 1): w.cells(s * 92 - 10, 18, 0, s * 92 + 10, 150, 6, T.temple); w.cells(s * 92 - 13, 18, 0, s * 92 + 13, 28, 8, T.carved1); w.cells(s * 92 - 13, 142, 0, s * 92 + 13, 152, 8, T.carved1)
    colossus(H, T, (15.5, .45, 2.95), 0, 1.66, lit=True); H.shape_(15.1, 1.80, 3.8, 15.9, 2.05, 4.5, T.hollow1, lambda X, Y, Z: (np.hypot((X - 15.5) / .30, (Y - 1.93) / .06) < 1) & (Z < 4.18))
    turned(H, 15.5, .30, 4.42, [(0, .36, .50, T.temple1), (.36, .44, .56, T.carved1), (.10, .44, .44, None), (.09, .12, .44, T.turq1)]); roots(H, T, (17.0, 5.6, 4.2), (0, 1), 3, 4.0, 91); roots(H, T, (13.9, 5.6, 4.2), (0, 1), 3, 2.6, 92)
    for x, k in ((12.4, 1), (18.6, 2)): obelisk_(H, T, x, 5.2, 3.6, k)


def obelisk_(H, T, x, z, h, seed):
    """a stele with runes that burn"""
    block(H, T, (x - .5, z - .5, x + .5, z + .5), [(0, .15, .10, T.temple1), (.15, .40, .05, T.carved1), (.40, .45, .075, T.bronze1)]); e = lambda Y: .40 - .12 * (Y - .45) / (h - .9); H.shape_(x - .5, .45, z - .5, x + .5, h - .45, z + .5, T.carved1, lambda X, Y, Z: np.maximum(np.abs(X - x), np.abs(Z - z)) < e(Y)); H.shape_(x - .5, h - .45, z - .5, x + .5, h, z + .5, T.bronze1, lambda X, Y, Z: np.maximum(np.abs(X - x), np.abs(Z - z)) < .30 * (1 - (Y - h + .45) / .45))
    g = np.random.default_rng(seed); w = H.wall(x, 0, z + .5, 0)
    for r in range(4):      # signs of the deep: a wave, an eye, a fish hook, a star
        v = 34 + r * 21; d = -int(round((.5 - e((v + 6) * CELL)) / CELL)); M = np.zeros((14, 14), int); a, b = np.meshgrid(np.arange(14) - 6.5, np.arange(14) - 6.5, indexing='ij'); k = (r + seed) % 4; M[[np.abs(b - 2.6 * np.sin(a * .9)) < 1.0, (np.abs(np.hypot(a, b * 1.7) - 6) < .8) | (np.hypot(a, b) < 1.6), ((np.abs(a) < .8) & (b > -3)) | ((np.abs(np.hypot(a - 2.5, b + 2.5) - 2.6) < .8) & (b < -2)), (np.abs(a) < .8) | (np.abs(b) < .8) | (np.abs(np.abs(a) - np.abs(b)) < .7)][k] & (np.hypot(a, b) < 7)] = 1; masked(w, M == 1, -7, v, d - 3, d, None); masked(w, M == 1, -7, v, d - 4, d - 2, T.rune)


def tank(R, H, T):
    x0, z0, x1, z1 = TANK; H.box(x0, -.75, z0, x1, 0, z1, None); H.box(x0 - .35, -.8, z0 - .35, x1 + .35, -.70, z1 + .35, T.sand); H.ring((x0 - .30, z0 - .30, x1 + .30, z1 + .30), -.8, .40, .30, T.temple1); H.ring((x0 - .35, z0 - .35, x1 + .35, z1 + .35), .35, .40, .40, T.carved1); H.ring((x0 - .35, z0 - .35, x1 + .35, z1 + .35), 0, .05, .05, T.hollow1)
    for w, L in H.faces((x0 - .30, z0 - .30, x1 + .30, z1 + .30)).values(): n = q_(L); M = fishes(n - 8, 11, 22); masked(w, M == 1, 4, 2, 0, 1, T.fired1)
    P = np.random.default_rng(3)       # the bed: dunes of sand, rocks
    X = np.arange(x0, x1, .05) + .025; Z = np.arange(z0, z1, .05) + .025; A, B = np.meshgrid(X, Z, indexing='ij'); h = -.55 + .16 * soft(A, B, 2.6, 61) + .035 * np.sin(B * 9 + 2 * np.sin(A)) + .25 * np.clip((9 - B) / 2, 0, 1)
    with H.group('tankbed', dry=1, cut=0):
        H.shape_(x0, -.7, z0, x1, .3, z1, T.sand, lambda a, y, b: y < -.55 + .16 * soft(a + 0 * b, b + 0 * a, 2.6, 61) + .035 * np.sin(b * 9 + 2 * np.sin(a)) + .25 * np.clip((9 - b) / 2, 0, 1))
        for _ in range(34):
            x, z = P.uniform(x0 + .3, x1 - .3), P.uniform(z0 + .2, z1 - .3)
            if abs(x - 15) < 4.6 and abs(z - 11.3) < 1.8: continue
            r = P.uniform(.25, .75); q = P.uniform(.3, .8); H.shape_(max(x0, x - r), -.7, max(z0, z - r), min(x1, x + r), -.5 + q, min(z1, z + r), T.reefrock, lambda a, y, b: ((a - x) / r) ** 2 + ((b - z) / r) ** 2 + ((y + .6) / q) ** 2 < 1)
    # panes and their posts, a rail of bronze
    posts = [(x, z) for x in np.linspace(x0, x1, 6) for z in (z0 - .1, z1 + .1)] + [(x, z) for x in (x0 - .1, x1 + .1) for z in np.linspace(z0, z1, 5)[1:-1]]
    for x, z in posts: H.box(x - .05, .40, z - .05, x + .05, 1.40, z + .05, T.verdigris1)
    H.ring((x0 - .15, z0 - .15, x1 + .15, z1 + .15), 1.35, 1.40, .10, T.bronze1)
    for a, b in (((x0, z1 + .1), (x1, z1 + .1)), ((x1, z0 - .1), (x0, z0 - .1)), ((x0 - .1, z0), (x0 - .1, z1)), ((x1 + .1, z1), (x1 + .1, z0))): R.add('glass', quad((a[0], .4, a[1]), (b[0], .4, b[1]), (b[0], 1.36, b[1]), (a[0], 1.36, a[1])), dens=0, mirror=0)
    with H.group('tank_light', light=0, cut=0): H.ring((x0, z0, x1, z1), .425, .45, .025, T.aqua_glow1)
    H.box(12.05, .42, z1 + .15, 15.35, .98, z1 + .25, T.water_stone1); w = H.wall(13.7, .42, z1 + .25, 0)      # beside the way of the guest, who would stand before it
    w.frame(-66, 0, 66, 22, 1, 1, T.bronze1); words(R, 'Shark Reef', 13.7, .57, z1 + .254, size=.34, depth=.014, mat='glow_letters', side=False, res=3)


def tubes_(R, H, T):
    """columns of glass with jellies: a foot and a crown of bronze and stone"""
    for i, (x, z, v) in enumerate(TUBES):
        turned(H, x, 0, z, [(0, .15, .86, T.temple1), (.15, .50, .74, T.carved1), (.50, .55, .80, T.bronze1), (.55, .62, .76, T.temple1), (.25, .40, .765, T.fired1)])
        with H.group(f'tube_light{i}', light=0, cut=0): turned(H, x, 0, z, [(.62, .645, .60, T.aqua_glow1)])
        with H.group(f'crown{i}', cut=1): turned(H, x, 0, z, [(3.70, 3.78, .76, T.temple1), (3.78, 3.84, .80, T.bronze1), (3.84, 4.10, .74, T.carved1), (4.10, 4.20, .84, T.temple1)]); [H.box(x + .70 * math.cos(a) - .03, .55, z + .70 * math.sin(a) - .03, x + .70 * math.cos(a) + .03, 3.75, z + .70 * math.sin(a) + .03, T.bronze1) for a in (math.radians(-150), math.radians(-30))]
        n = 20; c = [(x + .69 * math.cos(a), z + .69 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)]
        for a, b in zip(c[:-1], c[1:]): R.add('glass', quad((b[0], .62, b[1]), (a[0], .62, a[1]), (a[0], 3.7, a[1]), (b[0], 3.7, b[1])), dens=0, mirror=0)


def pools(R, H, T):
    # a pool to put a hand in: a ring of rock, sand, starfish
    x, z = 7.4, 22.4; r_ = lambda X, Z: 1.86 + .07 * np.sin(np.arctan2(Z - z, X - x) * 7 + 1) + .05 * np.sin(np.arctan2(Z - z, X - x) * 13); H.shape_(x - 2.1, 0, z - 2.1, x + 2.1, .56, z + 2.1, T.reefrock1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < r_(X, Z) - .10 * (Y / .55) ** 2) & ((np.hypot(X - x, Z - z) > 1.48 - .10 * np.sin(np.arctan2(Z - z, X - x) * 9)) | (Y < .12 + .05 * np.sin(X * 6) * np.sin(Z * 7))))
    H.shape_(x - 1.6, .05, z - 1.6, x + 1.6, .20, z + 1.6, T.sand1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < 1.5) & (Y < .13 + .05 * np.sin(X * 6) * np.sin(Z * 7)))
    # the island of the golden one, behind low glass
    a, b, c, d = 20.7, 20.7, 26.1, 24.5; H.ring((a, b, c, d), 0, .36, .30, T.temple1); H.ring((a - .05, b - .05, c + .05, d + .05), .33, .38, .38, T.carved1); H.box(a + .3, 0, b + .3, c - .3, .08, d - .3, T.turq1)
    for w, L in H.faces((a, b, c, d)).values(): n = q_(L); M = scrolls(n - 8, 10, 14); masked(w, M == 1, 4, 2, 0, 1, T.fired1)
    H.shape_(a + .3, .05, b + .3, c - .3, .62, d - .3, T.sand1, lambda X, Y, Z: ((X - 23.4) / 1.95) ** 2 + ((Z - 22.55) / 1.15) ** 2 + (Y / .52) ** 2 < 1); H.shape_(a + .3, .05, b + .3, c - .3, 1.0, d - .3, T.reefrock1, lambda X, Y, Z: ((X - 21.6) / .5) ** 2 + ((Z - 21.4) / .35) ** 2 + (Y / .55) ** 2 < 1)
    for px, pz in ((a + .1, b + .1), (c - .1, b + .1), (a + .1, d - .1), (c - .1, d - .1), (23.4, d - .1), (23.4, b + .1)): H.box(px - .04, .38, pz - .04, px + .04, 1.02, pz + .04, T.bronze1)
    H.ring((a + .05, b + .05, c - .05, d - .05), .98, 1.03, .10, T.bronze1)
    for p, q in (((a, d - .1), (c, d - .1)), ((c, b + .1), (a, b + .1)), ((a + .1, b), (a + .1, d)), ((c - .1, d), (c - .1, b))): R.add('glass', quad((p[0], .38, p[1]), (q[0], .38, q[1]), (q[0], .98, q[1]), (p[0], .98, p[1])), dens=0, mirror=0)
    # broken columns, beds with palms along the walls
    for i, (x, z, h) in enumerate(COLS): column(H, T, x, z, 4.8, .33, 0, h, 60 + i)
    for q in ((26.9, 23.3, 27.95, 25.9), (2.05, 19.9, 3.05, 22.5)): bed(H, T, q, .42, 'temple1')


def small(R, H, T):
    put = putter(R); put('reef_galleon', (14.8, 11.3, 0, 1, -.10), crisp=1); put('feeding_jetty', (23.35, 11.5), crisp=1); words(R, 'FEEDING 2 PM', 23.35, 1.14, 11.5 + .716, size=.115, depth=.004, mat='glow_letters', side=False, res=3); words(R, 'KEEP YOUR HANDS', 23.35, 1.0, 11.5 + .716, size=.095, depth=.004, mat='glow_letters', side=False, res=3)
    put('reef_deck', (5.4, 12.5, 90), crisp=1); put('club_speaker', (3.2, 10.4, 90), (3.2, 14.6, 90)); put('golden_croc', (23.5, 22.6, 72, 1.0, .46), crisp=1); put('reef_wanted', (12, 24.9, 14), crisp=1)
    for t, y, s in (('WANTED', 1.62, .15), ('FOR CHIPS', .73, .085), ('AND FRIES', .60, .085)): q = math.radians(14); o = .0465; words(R, t, 12 + math.sin(q) * o, y, 24.9 + math.cos(q) * o, 14, size=s, depth=.004, mat='enamel', c=0x4a2a18, side=False, res=3)
    for name, x, z, a, b in (('panel_croc', 19.8, 24.9, 'GOLDEN CROC', 'Seldom blinks. Never tips.'), ('panel_tiger', 11.4, 17.85, 'SAND TIGER', 'Looks furious. Is not.'), ('panel_hammer', 19.6, 17.85, 'HAMMERHEAD', '360 degree vision. Saw you.'), ('panel_jelly', 21.2, 5.0, 'MOON JELLY', '95% water, 5% attitude')):
        put(name, (x, z), crisp=1); words(R, a, x, .72 + .137, z + .041, size=.062, depth=.004, mat='glow_letters', side=False, res=3); words(R, b, x, .72 + .078, z + .041, size=.042, depth=.004, mat='glow_letters', side=False, res=3)
    put('reef_bench', (12.4, 26.4), (18.6, 26.4)); put('reef_ruin', (6.6, 26.6, 8), (25.6, 26.6, 176)); put('fire_bowl', (13.35, 4.95, 0, .8, .15), (17.65, 4.95, 0, .8, .15))
    with H.group('fm', cut=1): H.box(5.35, 2.35, 11.7, 5.45, 2.75, 13.3, T.water_stone1); w = H.wall(5.45, 2.35, 12.5, 90); w.frame(-32, 0, 32, 16, 1, 1, T.bronze1); [H.box(5.375, 2.75, 12.5 + s * .7 - .025, 5.425, TOP - .2, 12.5 + s * .7 + .025, T.bronze1) for s in (-1, 1)]
    words(R, 'REEF FM', 5.454, 2.455, 12.5, 90, size=.22, depth=.012, mat='glow_letters', side=False, res=3); put('palm_fan_s', (27.45, 24.0, 30, .85, .38), (2.6, 21.6, 80, .85, .38)) if 0 else None


def dyed(R, name, k): R.thing(f'{name}_{k}', name, False, tint=[1.15 * c for c in lin(DYES[k])[:3]], mirror=0)


def growth(R):
    g = np.random.default_rng(22); names = ['coral_stag', 'coral_table', 'coral_fan', 'coral_tube', 'coral_brain', 'coral_finger', 'coral_anemone', 'coral_barrel']; done = []
    def grow(x, z, y, s):
        if any(math.hypot(x - a, z - b) < .38 * (s + t) for a, b, t in done): return
        done.append((x, z, s)); i = int(g.integers(8)); q = int(g.integers(5)) * 2 + i % 2; dyed(R, names[i], q); R.put(f'{names[i]}_{q}', float(x), float(z), float(g.uniform(-35, 35) if i == 2 else g.uniform(0, 360)), float(s), float(y))
    for cx, cz in ((11.2, 15.7), (19.6, 15.8), (19.8, 8.2), (11, 8.2)):
        for _ in range(22): a, r = g.uniform(0, 6.3), abs(g.normal()) * .8; x, z = cx + r * 1.7 * math.cos(a), cz + r * .7 * math.sin(a); 9.4 < x < 21.6 and 7.4 < z < 16.6 and grow(x, z, -.50, g.uniform(.6, 1.15))
    for i, (a, b) in enumerate(WIN):
        for _ in range(46): x, z = g.uniform(a + .3, b - .3), 3.55 - abs(g.normal()) * 1.1; z > .7 and grow(x, z, .80 + (.12 if z < 2.8 else 0), g.uniform(.6, 1.15))
        for x in (a + .5, b - .6): R.thing('sea_weed', None, False, mirror=0); R.put('sea_weed', x, 2.2, 60 * x, 1.0, .8)
    for i in range(6): grow(3.4 + 4.6 * i, 30.2 + .8 * (i % 2), -.42, .9)
    for k, (x, z) in zip((0, 1, 8, 4, 2), ((6.7, 22.9), (8.0, 22.0), (7.9, 23.1), (6.9, 21.7), (8.4, 22.8))): dyed(R, 'sea_star', k); R.put(f'sea_star_{k}', x, z, 70 * k, .9, .13)
    put = putter(R); put('lotus_pads', (5.2, 30.0, 0, 1.2, -.10), (11.0, 30.6, 90, 1.2, -.10), (19.8, 30.0, 40, 1.2, -.10), (25.6, 30.5, 10, 1.2, -.10), (21.6, 23.7, 0, .8, .24), (25.2, 21.6, 90, .8, .24), mirror=0)


def lights(R):
    L = lambda x, y, z, to, p, size=(1, 1), c=WARM: R.lamp('area', 'always', at=(x, y, z), to=to, power=p, size=size, color=c); S = lambda x, y, z, to, p, a=70, c=WARM: R.lamp('spot', 'always', at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.08, color=c)
    # the tank is a lamp from below and above
    for x in (11.2, 15.5, 19.8): L(x, 5.7, 10.4, (0, -1, .1), 105, (3.4, 4), SEA); L(x, 1.0, 16.4, (0, -.35, 1), 70, (3.4, .4), (.25, .85, 1)); L(x, 1.0, 7.6, (0, -.35, -1), 48, (3.4, .4), (.25, .85, 1))
    for z in (9.5, 14.5): L(9.5, 1.0, z, (-1, -.35, 0), 50, (.4, 3.5), (.25, .85, 1)); L(21.5, 1.0, z, (1, -.35, 0), 50, (.4, 3.5), (.25, .85, 1))
    S(18.4, 5.5, 15.6, (-.6, -1, -.9), 150, 56, (1, .88, .66)); S(11.0, 5.5, 15.4, (.6, -1, -.8), 100, 56, (.70, .92, 1))
    # the deep behind the panes
    for i, (a, b) in enumerate(WIN):
        for x in (a + 1.6, (a + b) / 2, b - 1.6): c = SEA if i == 0 else (.55, .45, 1.0); L(x, 4.36, 2.2, (0, -1, .05), 36, (2.4, 2.6), c); L(x, 3.8, 3.6, (0, -.5, 1), 64, (2.4, .8), c)
    # the face between fires
    S(13.35, .95, 5.5, (.75, .8, -1), 34, 70, FIRE); S(17.65, .95, 5.5, (-.75, .8, -1), 26, 70, FIRE); S(15.5, 5.6, 8.0, (0, -.75, -1), 36, 50, GLOW); S(15.5, .7, 5.0, (0, 1, -.35), 12, 80, (.3, .9, 1))
    # carved walls: small floods from the foot, a wash over the court
    for z in (5.2, 9.0, 12.6, 16.0, 19.6, 22.8, 26.4, 29.6): S(X0 + .75, .15, z, (-.42, 1, 0), 10, 90, WARM)
    for z in (5.2, 9.4, 12.6, 18.2, 20.6, 23.4, 26.6, 29.8): S(X1 - .75, .15, z, (.42, 1, 0), 10, 90, WARM)
    for x in (6.0, 10.8, 15.5, 20.2, 25.0): S(x, 5.6, 25.6, (0, -1, -.55), 34, 88, (1, .90, .76)); S(x, 5.6, 21.6, (0, -1, -.35), 40, 84, (.55, .90, 1))
    for x in (5.6, 25.4): [S(x, 5.6, z, (0, -1, -.25), 34, 84, (.62, .92, 1)) for z in (8.6, 13.6, 18.0)]
    for x in (8, 23): S(x, 5.5, 6.2, (0, -1, -.1), 14, 80, (.8, .92, 1))
    L(15.5, 4.8, 32.2, (0, -.5, -1), 60, (20, 1.0), (.86, .94, 1.0)); [L(x, 1.6, 31.6, (0, -1, -.2), 9, (5, 1.4), (.25, .8, 1)) for x in (6, 15, 24)]
    # columns of jellies, the crocodile, the pool, the radio, the gate
    for x in (11.2, 15.5, 19.8): L(x, 1.3, 12, (0, 1, 0), 46, (3.6, 8), (.25, .80, 1))      # what the water throws at the ceiling
    for x, z, v in TUBES: c = [(1, .45, .75), (.45, 1, .85), (1, .70, .35)][v]; R.lamp('point', 'always', at=(x, 2.2, z), power=26, radius=.45, color=c) if hasattr(R, 'point') else [L(x, y, z, (d[0], -.1, d[1]), 5, (.5, 1.2), c) for y in (2.2,) for d in ((0, 1), (1 if x < 15 else -1, 0))]
    S(23.4, 5.4, 25.2, (0, -1, -.55), 60, 46, (1, .80, .46)); S(7.4, 5.4, 24.4, (0, -1, -.40), 44, 46, (.75, .95, 1)); S(6.8, 5.2, 13.6, (-.35, -1, -.3), 34, 60, GLOW); S(12.0, 4.6, 27.2, (0, -1, -.75), 34, 40, GLOW)
    L(X1 + 1.2, 2.7, 15.5, (-1, -.5, 0), 24, (.6, 2), SEA); S(26.2, 1.0, 17.6, (.7, 1, -.8), 40, 70, FIRE)


def life():
    one = lambda n, at_, r, v, **k: {'is': n, 'at': at_, 'r': r, 'v': v, **k}; sh = lambda n, c, at_, r, v, s: {'is': n, 'n': c, 'at': at_, 'r': r, 'v': v, 'spread': s, 'bob': .08}
    cast = [one('sea_shark', (15.5, .42, 12.2), (5.3, 3.9), .75, s=.84, bob=.10), one('sea_shark', (15.5, .38, 12.0), (4.9, 3.6), .70, s=.72, bob=.10, **{'from': .5}), one('sea_hammer', (15.5, .46, 12.1), (5.6, 4.2), -.7, s=.70, bob=.08, **{'from': .25}), one('sea_ray', (18.6, .15, 14.6), (2.2, 1.4), .5, s=.8, bob=.15), one('sea_turtle', (12.0, .42, 14.8), (1.8, 1.2), -.35, s=.8, bob=.15), one('sea_sting', (7.4, .30, 22.4), (.80, .72), .30, bob=.02), one('sea_sting', (7.4, .26, 22.4), (.52, .60), -.26, s=.85, bob=.02),
        one('sea_shark', (7.6, 3.2, 1.9), (3.1, .75), .6, s=.85, bob=.2), one('sea_ray', (7.6, 2.2, 2.6), (3.2, .5), -.55, s=.7, bob=.3), one('sea_turtle', (9.6, 3.6, 2.6), (1.6, .5), .35, s=.7, bob=.25), one('sea_manta', (7.0, 3.9, 1.3), (2.6, .5), -.5, s=.5, bob=.15)]
    shoals = [sh('fish_tang', 16, (7.6, 1.9, 2.9), (3.5, .35), .45, (.3, .3, .8)), sh('fish_anthia', 34, (6.2, 2.6, 2.7), (2.4, .4), -.45, (.4, .4, .9)), sh('fish_blue', 12, (9.4, 1.6, 3.0), (2.0, .3), .4, (.2, .25, .6)), sh('fish_idol', 6, (7.4, 3.3, 3.0), (3.0, .3), .35, (.25, .3, .7)), sh('fish_jack', 22, (15.5, .55, 9.0), (5.2, 1.0), .7, (.35, .18, 1.0)), sh('fish_parrot', 6, (15.5, .5, 15.6), (5.0, .6), -.4, (.25, .15, .8)), sh('fish_tang', 12, (19.2, .55, 15.6), (1.9, .7), .4, (.2, .15, .5)), sh('fish_clown', 10, (11.4, .45, 15.8), (1.2, .4), -.3, (.2, .12, .4)), sh('fish_clown', 6, (23.2, 1.5, 3.1), (1.6, .3), .25, (.2, .2, .4))]
    jellies = [dict(box=[19.2, 1.7, 1.2, 27.4, 4.1, 3.4], n=12, s=.85, cube=.045, tones=[[0xff8ad8, 0xffd0b0], [0x8affe8, 0xd0b0ff], [0xffc08a, 0xff9ab0], [0xb49aff, 0x9ae8ff]])] + [dict(box=[x - .24, 1.5, z - .24, x + .24, 3.3, z + .24], n=3, s=.62, cube=.04, tones=TONES_[v]) for x, z, v in TUBES]
    return dict(depths=[.016, .125, .200, .16], pane=3.95, net=[.70, .40], floor=0, sky=[.55, 1.0, 1.10], cast=cast, shoals=shoals, jellies=jellies, shafts=[[5.0, 2.4, .5, .12], [8.4, 2.0, .7, .12], [10.8, 2.6, .4, .12], [12.6, 11.0, .5, .1], [17.6, 11.6, .6, .1]], top=dict(y=4.44, box=[3.05, .2, 27.75, 3.7]),
        basins=[dict(box=[9.0, 7.0, 22.0, 17.0], y=LEVEL, floor=-.5, tint=[.02, .20, .26], alpha=.14, calm=.35), dict(at=[7.4, 22.4], r=1.56, y=.42, tint=[.02, .22, .26], alpha=.26), dict(box=[21.0, 21.0, 25.8, 24.2], y=.25, tint=[.02, .16, .12], alpha=.42), dict(at=[15.5, 4.42], r=.44, y=.66, tint=[.02, .22, .26], alpha=.35), dict(box=[2.0, 28.6, 28.0, 32.6], y=-.08, tint=[.01, .09, .12], alpha=.55)],
        bubbles=[[4.0, .9, 2.8, 3.2], [11.4, .9, 2.8, 3.2], [20.0, .9, 2.8, 3.2], [13.4, -.4, 13.4, 1.4], [18.2, -.4, 9.4, 1.4]] + [[x, .7, z, 2.6] for x, z, _ in TUBES])
