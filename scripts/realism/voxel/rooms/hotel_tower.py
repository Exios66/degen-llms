"""The lift hall at the foot of the tower in cubes: the house's one room of the thirties. Walnut between lines of brass on a foot of black marble, a ceiling of leaf gold behind hidden light, the clock whose every hour is five
laid in the floor and the wheels that drive it under glass, seven lifts with their needles in the north wall, a tower of bottles in one corner, a cabinet of salt and beef in the other. The plan is the walk's."""
import math
import numpy as np
import carpets, masonry
import ornament as orn
from cubes_hotel import *
from cubes_seas import MATS, ball, drum, put, rope, words as lit
from shapes import lathe

H_ = 4.4; X0, X1, Z0, Z1 = 3, 27, 3, 28; TOP = 3.5; LIFTS = [(5.2, 0, 30), (8.5, 1, 80), (12.0, 0, 115), (15.5, 1, 60), (18.5, 0, 100), (21.5, 1, 140), (24.8, 0, 45)]; CX, CZ, RAD = 15.5, 13.0, 4.1
TRAYS = [(12.9, 5.2, 18.1, 11.6), (12.9, 14.4, 18.1, 26.8), (4.6, 5.2, 11.4, 15.8), (19.6, 5.2, 25.4, 15.8), (4.6, 17.8, 11.4, 26.8), (19.6, 17.8, 25.4, 26.8)]


def build(R):
    R.volume = (3.4, 3.4, 26.6, 27.6, 1.95, [.4, 1.3, 2.6, H_ - .3]); R.world = None; R.layers = {'always': dict(spp=30, gain=.84)}; R.look = 'always'; R.cubes = True; R.even = True; R.extra['materials'] = {**{k: dict(v) for k, v in MATS.items()}, 'silvered': dict(color=[.86, .88, .87], rough=.03, metal=1)}; R.extra['grade'] = {'contrast': 1.26, 'sat': 1.0, 'bloom': .07}; R.extra['deep'] = [.5, 2.0]
    R.white = (1.42, 1.51, 1.76); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',)); R.probes = [((15.5, 1.8, 18.5), (X0, 0, Z0), (X1, H_, Z1))]; R.camera = dict(roof=H_ - .02, min=[X0 + .4, Z0 + 1], max=[X1 - .4, 36], end=27.7, front=True, back=.10, walls=[X0, X1, 27.91]); R.signed = ['registration_lobby', 'guest_corridor', 'guest_room', 'delano_wing', 'skyfall_lounge', 'gentlemans_club']; R.keep = []; R.seats = [(6.2, 11.4), (25.8, 12.8), (7.78, 21.6), (9.42, 21.6), (21.58, 25.4), (26.22, 23.2)]
    R.views = dict(game=((15.5, 2.9, 23.5), (15.5, 2.0, 14.5), 46), lifts=((15.5, 2.9, 12.5), (15.5, 2.0, 3.5), 46), desk=((8.5, 2.9, 17.5), (8.5, 2.0, 8.5), 46), wine=((9.6, 2.5, 27.4), (6.4, 1.6, 19.4), 60), steak=((20.8, 2.5, 27.4), (23.6, 1.6, 19), 60), clock=((15.5, 3.6, 19.8), (15.5, .2, 13), 60), plan=((15.5, 28, 15.6), (15.5, 0, 15.5), 56))
    H = R.hall = masonry.Hall((.6, -.2, 1.0), (29.4, 5.5, 30.2)); H.seeds = [(15.5, 1.5, 18)]; T = suite(H); H.fields[''] = {'cut': 0}; more(H, T)
    shell(R, H, T); lifts(R, H, T); ceiling(R, H, T); ground(R, H, T); clockworks(R, H, T); desks(R, H, T); wine(R, H, T); beef(R, H, T); furnish(R, H, T); lintel(R, X0 - .2, X1 + .2, H_, 27.44)


def more(H, T):
    L = H.look; T.boards = L([0x3e2417, 0x47291a, 0x523121], lambda i, j, k: np.clip(1.5 + 1.6 * masonry.noise((i + k) * .5, j * .04, (i + k) // 47 * 3.1, 77), 0, 2.99) // 1, rough=.36, vary=.04, coat=.5, grain=1)
    T.travertine = L([0xd9cbb0, 0xcfbf9f, 0xe2d6be], masonry.veins(34, .05, 11, 2), rough=.14, vary=.03, coat=.5, grain=1); T.pale_stone = L([0xe9dfcb, 0xdccfb6], masonry.veins(30, .04, 13, 1), rough=.14, vary=.03, coat=.5, grain=1)
    T.copper = L([0xc47a50], rough=.3, metal=1, vary=.04, grain=1); T.steel = L([0xb8bcc0], rough=.25, metal=1, vary=.03, grain=1); T.glassgreen = L([0x28553a], rough=.15, vary=.16, coat=1, grain=1); T.glassred = L([0x642430], rough=.15, vary=.16, coat=1, grain=1); T.cap_red = L([0x9a2430], rough=.4, vary=.05, grain=1)
    T.salt = L([0xffb49a, 0xf08f7c, 0xffd0b8, 0xe07a6a], lambda i, j, k: (np.abs(np.sin(((i + (j // 4) % 2 * 4) // 8) * 12.98 + (j // 4) * 78.2) * 4375.5) % 1 * 4).astype(int), rough=.6, glow=1.1, vary=.05, grain=1); T.meat = L([0x7a2a2c, 0x5c1c20, 0x8f3a38], lambda i, j, k: np.clip(1.5 + 2 * masonry.noise(i * .4, j * .25, k * .4, 9), 0, 2.99) // 1, rough=.5, vary=.06, coat=.3, grain=1); T.fat = L([0xf0dcbc], rough=.55, vary=.05, grain=1); T.wine_velvet = L([0x6b1d34], rough=.9, vary=.08, grain=1)


# ── walls ──
def boards(H, T, w, u0, u1, top=TOP, bay=1.2):
    """walnut in tall fields between lines of brass, a foot of black marble, over it a frieze of gilt fans"""
    a, b = q_(u0), q_(u1); G = gilt(T)
    if b - a < 3: return
    v = q_(top); w.cells(a, 0, 0, b, 10, 3, T.black1); w.cells(a, 10, 0, b, 11, 3, G); w.cells(a, 11, 0, b, v, 1, T.boards); n = max(1, round((b - a) * CELL / bay))
    for i in range(n):
        p, q = a + round((b - a) * i / n), a + round((b - a) * (i + 1) / n); w.cells(p, 11, 1, p + 1, v, 2, T.brass1); w.cells(q - 1, 11, 1, q, v, 2, T.brass1)
        if q - p > 24: w.panel(p + 5, 18, q - 5, v - 8, [(1, 1, G), (2, 0, None), (1, 0, T.brass1), (None, 0, T.boards)], 1); c = (p + q) // 2; [w.cells(c - k, v - 14 - abs(k) * 2, 1, c - k + 1, v - 9, 2, G) for k in range(-6, 7, 2)]
    w.cells(a, v, 0, b, v + 1, 4, G); w.cells(a, v + 1, 0, b, v + 13, 1, T.ivory1); fan(w, T, a, b, v + 2); w.cells(a, v + 13, 0, b, v + 15, 3, G); w.cells(a, v + 15, 0, b, v + 17, 2, T.white1)


def fan(w, T, a, b, v, r=10):
    """a row of half suns, one beside the other"""
    x, y = np.meshgrid(np.arange(2 * r + 2) - r - .5, np.arange(r) + .5, indexing='ij'); d = np.hypot(x, y); t = np.degrees(np.arctan2(y, np.abs(x))); m = ((d < r) & (d > r - 1.3)) | (d < 2.6) | ((d < r - 2) & (d > 3.4) & (np.abs(np.mod(t, 22.5) - 11.25) * np.pi / 180 * d < .75)); block = np.where(m, T.gold1.ids()[0], 0).astype(np.uint16)[:, :, None]; n = (b - a) // (2 * r + 2); s = a + ((b - a) - n * (2 * r + 2)) // 2; [w.stamp(block, s + i * (2 * r + 2), v, 1) for i in range(n)]


def line_(H, T, w, L, cuts, top=TOP, u0=0.):
    a = u0
    for p, q in sorted(cuts) + [(L, L)]: p > a + .1 and boards(H, T, w, a, p, top); a = max(a, q)


def shell(R, H, T):
    B = T.black
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.ivory); H.carve((2, 0, 14), (28, 3.0, 17), B); H.carve((14, 0, 28), (17, 3.0, 29), B); W, E = H.wall(X0, 0, Z1, 90), H.wall(X1, 0, Z0, -90)
    line_(H, T, W, 25, [(10.82, 14.18)]); line_(H, T, E, 25, [(10.82, 14.18)])
    for w, u in ((W, 11), (E, 11)):
        a, b, v = q_(u), q_(u + 3), q_(3.0); w.cells(a - 7, v, 0, b + 7, q_(TOP) + 17, 1, T.boards); fan(w, T, a, b, v + 8); w.cells(a - 7, q_(TOP) + 13, 0, b + 7, q_(TOP) + 15, 3, gilt(T)); [(w.cells(a - 1 - 2 * i - 2, 0, 0, a - 1 - 2 * i, v + 2 * i + 3, 5 - i, L_), w.cells(b + 1 + 2 * i, 0, 0, b + 3 + 2 * i, v + 2 * i + 3, 5 - i, L_), w.cells(a - 1 - 2 * i, v + 1 + 2 * i, 0, b + 1 + 2 * i, v + 3 + 2 * i, 5 - i, L_)) for i, L_ in enumerate((gilt(T), T.black1, gilt(T)))]
    # west: over to the Delano; east: the lift to the sixty-fourth floor; south: down to registration
    H.box(1.75, 0, 14, 2, 3.0, 17, T.black1); w = H.wall(2, 0, 17, 90); vestibule(H, T, 1.75, 15.5, 90, 2.7, .95, 2.9, T.white_stone); w.box(.15, 0, -.35, 2.85, 2.85, .1, None); panes(R, w, *doorleaves(H, T, w, 1.5, 2.7, 2.85, d=-7)); R.lamp('area', at=(1.3, 2.82, 15.5), to=(0, -1, 0), power=6, size=(.6, 2.0), color=(.96, .97, 1.)); lit(R, 'Delano', 3.05, 3.12, 15.5, 90, .2, .03, 'brass')
    w = H.wall(28, 0, 14, -90); H.box(28, 0, 14, 28.3, 3.0, 17, T.black1); w.box(.55, 0, -.2, 2.45, 2.5, .1, None); liftdoors(H, T, w, 1.5, 1.9, 2.5, -4); surround(H, T, w, 1.5, 1.9, 2.5); lit(R, 'Skyfall 64', 26.95, 3.12, 15.5, -90, .2, .03, 'brass'); R.lamp('area', at=(27.5, 2.96, 15.5), power=5, size=(.4, 2.2), color=WARM); R.lamp('area', at=(2.5, 2.96, 15.5), power=5, size=(.4, 2.2), color=WARM)
    s = H.wall(17, 0, 29, 180); H.box(14, 0, 29, 17, 3.0, 29.3, T.black1); s.box(.6, 0, -.2, 2.4, 2.4, .1, None); liftdoors(H, T, s, 1.5, 1.8, 2.4, -4)      # the wall in front stays flat: the eye stands behind it, and any relief would hang in the air


def dial(w, T, u, v, angle, r=17):
    """the half dial over a lift and its needle, on the way somewhere"""
    x, y = np.meshgrid(np.arange(2 * r + 4) - r - 1.5, np.arange(r + 3) - .5, indexing='ij'); d = np.hypot(x, y); t = np.degrees(np.arctan2(y, x)); m = np.zeros((*d.shape, 3), np.uint16); up = y > 0; g, k = T.gold1.ids()[0], T.plain_black1.ids()[0]; m[(d < r + 1) & up, 0] = k; m[(d < r + 1) & (d > r - 1) & up, :2] = g; m[(np.abs(y) < .6) & (np.abs(x) < r + 1), :2] = g
    tick = (d < r - 2) & (d > r - 5) & (np.abs(np.mod(t, 20) - 10) * np.pi / 180 * d < .8) & up; m[tick, 1] = T.milk1.ids()[0]; a = math.radians(angle); along = x * math.cos(a) + y * math.sin(a); off = np.abs(-x * math.sin(a) + y * math.cos(a)); m[(along > 0) & (along < r - 4) & (off < .8), 2] = g; m[(d < 2.6) & up, 1:] = g; c = q_(u); w.stamp(m, c - r - 2, q_(v), 0)


def lifts(R, H, T):
    N = H.wall(X0, 0, Z0, 0); line_(H, T, N, 24, [(x - X0 - .90, x - X0 + .90) for x, _, _ in LIFTS], TOP); G = gilt(T)
    for x, open_, a in LIFTS:
        u = x - X0; p, q = q_(u - .90), q_(u + .90); N.cells(p, q_(2.6), 0, q, q_(TOP), 1, T.boards); N.cells(p, q_(TOP), 0, q, q_(TOP) + 1, 4, G); N.cells(p, q_(TOP) + 1, 0, q, q_(TOP) + 13, 1, T.ivory1); N.cells(p, q_(TOP) + 13, 0, q, q_(TOP) + 15, 3, G); fan(N, T, p, q, q_(TOP) + 2)
        for i, L_ in enumerate((T.black1, G, T.black1)): e = 2 * i; [N.cells(c0, 0, 0, c1, q_(2.55) + 2 * i + 2, 5 - i, L_) for c0, c1 in ((q_(u - .75) - e - 2, q_(u - .75) - e), (q_(u + .75) + e, q_(u + .75) + e + 2))]; N.cells(q_(u - .75) - e, q_(2.55) + e, 0, q_(u + .75) + e, q_(2.55) + e + 2, 5 - i, L_)
        dial(N, T, u, 2.80, a)
        if open_:
            z0 = 1.45; H.carve((x - .75, 0, z0), (x + .75, 2.55, Z0), T.leaf_wood1, thick=.05); w = H.wall(x - .75, 0, z0, 0); w.panel(3, 4, 57, 36, [(1, 1, G), (1, 0, T.leaf_wood1), (None, 0, T.walnut1)]); w.panel(3, 40, 57, 98, [(2, 1, G), (None, 0, T.plain_black1)]); w.cells(3, 37, 1, 57, 39, 3, T.brass1); [(s.panel(4, 4, 54, 36, [(1, 1, G), (None, 0, T.walnut1)]), s.panel(4, 40, 54, 98, [(1, 1, G), (None, 0, T.boards)]), s.cells(4, 37, 1, 54, 39, 3, T.brass1)) for s in (H.wall(x - .75, 0, Z0 - .1, 90), H.wall(x + .75, 0, z0 + .05, -90))]
            H.box(x - .75, 0, 2.80, x - .60, 2.55, 2.85, T.bronze1); H.box(x + .60, 0, 2.80, x + .75, 2.55, 2.85, T.bronze1); H.box(x - .45, 2.525, 1.8, x + .45, 2.55, 2.6, T.milk1); R.add('silvered', quad((x - .625, 1.075, z0 + .03), (x + .625, 1.075, z0 + .03), (x + .625, 2.4, z0 + .03), (x - .625, 2.4, z0 + .03), c_=(.84, .80, .72)), dens=0); R.lamp('area', at=(x, 2.50, 2.2), power=7, size=(.9, .8), color=WARM)
        else: N.box(u - .85, 0, -.25, u + .85, 2.65, 0, T.bronze1); N.box(u - .75, 0, -.2, u + .75, 2.55, .025, None); liftdoors(H, T, N, u, 1.5, 2.55, -4)
        c = q_(u + 1.08); N.cells(c, 41, 1, c + 4, 51, 3, T.brass1); N.cells(c + 1, 43, 3, c + 3, 45, 4, T.glow1); N.cells(c + 1, 47, 3, c + 3, 49, 4, T.glow1); R.lamp('spot', at=(x, H_ - .02, 4.3), to=(0, -1, -.35), power=16, angle=66, blend=.8, radius=.05, color=WARM); lamp(H, T, x, H_, 4.3)
    lit(R, 'Tower Lifts', 13.75, 3.81, 3.18, 0, .30, .03, 'neon', tone=(.90, .64, .30), fat=.004, space=1.08, wide=1.8); N.cells(q_(10.75) - 40, q_(3.68), 0, q_(10.75) + 40, q_(4.14), 6, T.plain_black1); N.frame(q_(10.75) - 40, q_(3.68), q_(10.75) + 40, q_(4.14), 1, 7, T.gold1)


def ceiling(R, H, T):
    with H.group('ceiling', cut=0):
        for s, (w, L) in H.walls((X0, Z0, X1, Z1)).items(): crown(H, T, w, 0, L, H_, .7) if s != 's' else None
        for i, q in enumerate(TRAYS):
            (x0, z0, x1, z1, y), (a, b) = tray(H, T, q, H_, .85); A0, B0, A1, B1 = q; cx, cz = (A0 + A1) / 2, (B0 + B1) / 2
            for p, to, L in (((cx, B0 + a), (0, .75, .35), A1 - A0 - .8), ((cx, B1 - a), (0, .75, -.35), A1 - A0 - .8), ((A0 + a, cz), (.35, .75, 0), B1 - B0 - .8), ((A1 - a, cz), (-.35, .75, 0), B1 - B0 - .8)): R.lamp('area', at=(p[0], H_ + b, p[1]), to=to, power=.95 * L, size=(L, .05), color=COVE)
            zs = (cz,) if B1 - B0 < 8 else (cz - 2.7, cz + 2.7)
            for k, z in enumerate(zs):
                with H.group(f'lustre{i}{k}', light=0, cut=0): lustre(H, T, s5(cx), y, s5(z), .55, .75)
                R.lamp('area', at=(cx, y - 1.05, z), power=17, size=(1.1, 1.1), color=WARM); [R.lamp('area', at=(cx + e * .64, y - .55, z), to=(e, .4, 0), power=1.8, size=(.8, .4), color=COVE) for e in (-1, 1)]
        for x, z in ((3.8, 9), (3.8, 21), (26.2, 9), (26.2, 21), (12.15, 8), (18.85, 8), (12.15, 17), (18.85, 17), (12.15, 22), (18.85, 22), (12.15, 26), (18.85, 26), (7.4, 16.8), (23.6, 16.8), (15.5, 13)): lamp(H, T, x, H_, z); R.lamp('spot', at=(x, H_ - .02, z), power=14, angle=66, blend=.8, radius=.05, color=WARM)


# ── floor ──
def ground(R, H, T):
    n, m = q_(26.1), q_(27.7); x0, z0 = 1.95, 1.4; i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); X, Z = x0 + (i + .5) * .025, z0 + (j + .5) * .025; inn = lambda a, b, c, d: (X > a) & (X < c) & (Z > b) & (Z < d); cab = inn(7.75, 1.45, 9.25, 3) | inn(14.75, 1.45, 16.25, 3) | inn(20.75, 1.45, 22.25, 3); hall = inn(X0, Z0, X1, Z1); area = hall | inn(2, 14, 28, 17) | inn(14, 28, 17, 29) | cab; r = np.hypot(X - CX, Z - CZ); clock = r < RAD; path = inn(13.7, 4.3, 17.3, 29) | inn(2, 14.2, 28, 16.8)
    CREAM, BLACK, GREEN, GOLD, WHITE, BROWN = range(6); F = np.zeros((n, m), int); p = 40; a, b = np.mod(i, p), np.mod(j, p); d = np.minimum(a, p - a) + np.minimum(b, p - b); F[d < 9] = GREEN; F[(d == 9)] = GOLD; e = carpets.edge(hall); F[(e < 24)] = BLACK; F[(e == 24) | (e == 18)] = GOLD; F[cab] = BLACK
    # the way: chevrons of green, cream and black
    up = inn(13.7, 4.3, 17.3, 29); c = np.floor_divide(np.where(up, j + np.abs(np.mod(i - q_(13.7 - x0), 48) - 24), i + np.abs(np.mod(j - q_(14.2 - z0), 52) - 26)), 12); k = np.array([CREAM, GREEN, CREAM, BROWN])[np.mod(c, 4)]; f = carpets.edge(path); F[path] = k[path]; F[path & (f < 5)] = BLACK; F[path & ((f == 5) | (f == 6))] = GOLD
    dial_ = clockface(X - CX, Z - CZ); F[clock] = dial_[clock]
    with H.group('floor', mirror=.24, cut=0): pave(H, F, [T.travertine, T.black1, T.green1, T.gold1, T.pale_stone, T.brown1], x0, z0, area, -.05, 1, 2)
    with H.group('rugs', cut=0, mirror=0):
        for (cx, cz, w, d), tones in (((6.8, 12.4, 5.2, 3.8), GREENS), ((24.2, 12.4, 5.2, 3.8), GREENS), ((7.0, 23.4, 7.2, 7.4), WINES), ((23.9, 23.6, 5.8, 7.0), WINES)):
            a, b = q_(w), q_(d); I, J = np.meshgrid(np.arange(a), np.arange(b), indexing='ij'); mask = np.ones((a, b), bool); g = scales(a, b); g = braid(g, carpets.edge(mask), I, J); pave(H, g, wool(H, *tones), s5(cx - w / 2), s5(cz - d / 2), mask, 0, 1, 1)


GREENS = (0x1c4038, 0x12302a, 0x2c6353, 0xb08a4c, 0xc8a878, 0xe8dcc0, 0x5f9080, 0x84653c); WINES = (0x481a22, 0x331016, 0x602a30, 0xa8844a, 0xb06a5c, 0xe4d4b8, 0x7c4240, 0x7c5f3a)


def scales(w, d, P=36):
    """fans one over the other like the scales of a fish, three rings and a small sun in each"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); out = np.zeros((w, d), int); done = np.zeros((w, d), bool); H2 = P // 2; row0 = np.floor_divide(j, H2)
    for s in (0, 1, 2):
        row = row0 + s; cy = row * H2 + 0; x = np.mod(i + (row % 2) * H2 - (w // 2) % P + H2, P) - H2 + .5; y = cy - j - .5 + H2 * 0; r = np.hypot(x, y + 0); on = (r < H2) & ~done; t = np.degrees(np.arctan2(np.abs(x), np.abs(y))); v = np.full(out.shape, 0); v[r > H2 - 1.4] = 3; v[(r < H2 - 4) & (r > H2 - 5.2)] = 7; v[(r < H2 - 6) & (r > 5) & (np.abs(np.mod(t, 30) - 15) * np.pi / 180 * r < .9)] = 6; v[r < 4] = 4; v[r < 2] = 5; out[on] = v[on]; done |= on
    out[~done] = 1; return out


def clockface(x, z):
    """the clock whose every hour is five: a sun of green and gold, twelve Roman fives between lozenges, sixty strokes of brass -> 0 cream 1 black 2 green 3 gold 4 white 5 brown"""
    r = np.hypot(x, z) / RAD; a = np.degrees(np.arctan2(x, -z)) % 360; F = np.full(x.shape, 4); F[r > .985] = 3; F[(r > .905) & (r <= .985)] = 1; q = np.abs(np.mod(a + 3, 6) - 3); big = np.abs(np.mod(a + 15, 30) - 15); F[(r > .92) & (r < .972) & (q < .32)] = 3; F[(r > .915) & (r < .975) & (big < 1.0)] = 3; F[(r > .895) & (r <= .905)] = 3; F[(r <= .612)] = 2; F[(r > .600) & (r <= .612)] = 3
    for k in range(12):
        t = math.radians(k * 30); cx, cz = math.sin(t) * .757 * RAD, -math.cos(t) * .757 * RAD; u = (x - cx) * math.cos(t) + (z - cz) * math.sin(t); v = -((-(x - cx) * math.sin(t) + (z - cz) * math.cos(t))); h = .92; s = (v / h + .5); inside = (s > 0) & (s < 1); left = np.abs(u + .30 * h * s); right = np.abs(u - .30 * h * s); F[inside & (left < .085)] = 1; F[inside & (right < .04)] = 1; F[(np.abs(s - .985) < .028) & ((np.abs(u + .30 * h) < .19) | (np.abs(u - .30 * h) < .14))] = 1
        t = math.radians(k * 30 + 15); cx, cz = math.sin(t) * .757 * RAD, -math.cos(t) * .757 * RAD; u = np.abs((x - cx) * math.cos(t) + (z - cz) * math.sin(t)); v = np.abs(-(x - cx) * math.sin(t) + (z - cz) * math.cos(t)); F[u / .11 + v / .2 < 1] = 3
    for off, tip, A, B in ((15, .50, 0, 5), (0, .585, 3, 1)):
        b = np.mod(a + 15 - off, 30) - 15; wide = 7.5 * np.clip((tip - r) / (tip - .24), 0, 1) * np.clip(r / .12, .4, 1); m = (np.abs(b) < wide) & (r < tip); F[m] = np.where(b < 0, A, B)[m]
    F[r < .235] = 1; return F


def clockworks(R, H, T):
    """what drives it: wheels of brass, copper and steel on a drum of black marble, under a dome of glass"""
    G = T.gold1
    with H.group('works', gives=1, cut=1):
        for a, y0, y1, look in ((.90, 0, .10, T.black1), (.85, .10, .125, G), (.76, .125, .60, T.black1), (.80, .60, .625, G), (.88, .625, .70, T.black1), (.84, .70, .725, G)): drum(H, CX, CZ, 0, a, y0, y1, look)
        drum(H, CX, CZ, .74, .80, .125, .15, G); H.shape_(CX - .85, .15, CZ - .85, CX + .85, .60, CZ + .85, G, lambda X, Y, Z: (np.abs(np.hypot(X - CX, Z - CZ) - .765) < .02) & (np.abs(np.mod(np.degrees(np.arctan2(X - CX, Z - CZ)), 22.5) - 11.25) < 1.6))
        gear = lambda x, z, y, r, n, look, t=.05: H.shape_(CX + x - r - .06, y, CZ + z - r - .06, CX + x + r + .06, y + t, CZ + z + r + .06, look, lambda X, Y, Z: (lambda d, a: ((d < r) & (d > r * .74)) | ((d >= r) & (d < r + .045) & (np.mod(a / (2 * np.pi) * n, 1) < .5)) | ((d < r) & (np.abs(np.sin(a * 2.5)) * d < .028)) | (d < .06))(np.hypot(X - CX - x, Z - CZ - z), np.arctan2(X - CX - x, Z - CZ - z)))
        for q in ((0, .02, .80, .42, 26, G), (.42, -.20, .875, .22, 14, T.copper), (-.38, -.26, .875, .25, 16, T.steel), (-.32, .38, .95, .20, 12, G), (.06, .02, 1.05, .26, 16, T.copper), (.34, .30, .95, .17, 10, T.steel), (-.20, 0, 1.175, .15, 10, G)): gear(*q); H.box(CX + q[0] - .0125, .725, CZ + q[1] - .0125, CX + q[0] + .0125, q[2] + .10, CZ + q[1] + .0125, T.brass1)
        [H.box(CX + .30 * math.cos(a) - .0125, .725, CZ + .02 + .30 * math.sin(a) - .0125, CX + .30 * math.cos(a) + .0125, 1.35, CZ + .02 + .30 * math.sin(a) + .0125, G) for a in (.4, 2.5, 4.6)]; drum(H, CX, CZ + .02, .25, .33, 1.325, 1.35, G); drum(H, CX, CZ, 0, .05, 1.775, 1.825, G); drum(H, CX, CZ, 0, .025, 1.825, 1.90, G)
    R.add('glass', at(lathe([(.80, .725), (.80, 1.10), (.76, 1.36), (.64, 1.57), (.44, 1.71), (.22, 1.77), (.03, 1.785)], 36, smooth=70), CX, 0, CZ), dens=0, gives='works', cut=0); [R.lamp('spot', at=(CX + a, H_ - .05, CZ + b), to=(-a, -3.4, -b), power=16, angle=34, radius=.05, color=WARM) for a, b in ((1.9, 1.7), (-1.9, 1.7))]


# ── the desks ──
def desks(R, H, T):
    for k, (x, w, t) in enumerate(((7.5, 4.8, 'Front Desk'), (23.75, 4.0, 'Concierge'))):
        with H.group(f'desk{k}', gives=1, cut=1): counter(H, T, x, 7.75, w, 1.0, 1.125, .4, 5 if k == 0 else 4)
        # the name over the heads of those who stand before it: on the pigeonholes, and on two posts of brass
        u, z, y = ((7.4, 5.30, 2.225), (23.75, 6.0, 2.225))[k]; own = ('keys', 'desk1')[k]
        with H.group(own, gives=1, cut=1): W = H.wall(u, 0, z, 0); v = q_(y); k and [W.cells(s, 0, -1, s + 2, v, 1, T.gold1) for s in (-26, 24)]; W.cells(-32, v, -2, 32, v + 14, 2, T.plain_black1); W.frame(-33, v - 1, 33, v + 15, 1, 3, T.gold1)
        lit(R, t, u, y + .075, z + .06, 0, .27, .03, 'neon', tone=(.90, .64, .30), fat=.004, space=1.08, wide=1.45, gives=own, cut=0); [R.lamp('spot', at=(x + a, H_ - .02, 8.6), to=(0, -1, -.1), power=11, angle=52, blend=.8, radius=.05, color=WARM) for a in (-1.4, 1.4)]
    # thirty-six pigeonholes
    with H.group('keys', gives=1, cut=1):
        x0, z = 5.8, 5.05; w = H.wall(x0, 0, z, 0); n = q_(3.2); w.cells(0, 0, 0, n, 28, 18, T.walnut1); w.cells(0, 0, 18, n, 5, 19, T.black1); [w.panel(round(n * i / 4) + 3, 8, round(n * (i + 1) / 4) - 3, 25, [(1, 1, gilt(T)), (None, 0, T.leaf_wood1)], 18) for i in range(4)]; w.cells(-1, 28, 0, n + 1, 30, 20, gilt(T)); w.cells(0, 30, 0, n, 84, 4, T.boards); w.cells(-1, 84, 0, n + 1, 87, 18, T.walnut1); w.cells(-1, 87, 0, n + 1, 88, 19, gilt(T)); g = np.random.default_rng(4)
        for i in range(10): c = min(n - 1, round(n * i / 9)); w.cells(c, 30, 4, c + 1, 84, 16, T.leaf_wood1)
        for j in range(5): v = 30 + round(54 * j / 4); w.cells(0, min(v, 83), 4, n, min(v, 83) + 1, 16, T.leaf_wood1)
        for i in range(9):
            for j in range(4):
                c, v = round(n * (i + .5) / 9), 30 + round(54 * j / 4)
                if g.random() > .25: w.cells(c, v + 11, 15, c + 1, v + 12, 17, T.brass1); w.cells(c, v + 6, 16, c + 1, v + 11, 17, T.gold1); w.cells(c - 1, v + 3, 16, c + 2, v + 7, 17, (T.cap_red, T.teal_velvet, T.gold1)[(i + j) % 3])
                if g.random() < .45: w.cells(c - 5, v + 1, 6, c - 1, v + 9, 8, T.linen1)
    R.lamp('area', at=(7.4, 2.5, 6.0), to=(0, -.6, -1), power=4, size=(3.4, .05), color=WARM)
    # the directory
    with H.group('directory', gives=1, cut=1): w = H.wall(19.6, 0, 7.2, 0); w.cells(-14, 0, -4, 14, 2, 8, T.black1); w.cells(-13, 2, -3, 13, 3, 7, gilt(T)); [w.cells(s, 3, 0, s + 2, 30, 3, T.brass1) for s in (-13, 11)]; w.cells(-19, 30, 0, 19, 80, 3, T.plain_black1); w.frame(-20, 29, 20, 81, 1, 5, T.gold1); w.cells(-20, 81, 0, 20, 83, 4, T.brass1); [w.cells(-k, 83 + (12 - k) // 2, 0, k, 84 + (12 - k) // 2, 3, T.gold1) for k in range(12, 0, -2)]
    f = dict(gives='directory', cut=0); lit(R, 'Tower', 19.6, 1.82, 7.285, 0, .13, .01, 'neon', tone=(1., .74, .40), **f)
    for i, (a, b) in enumerate((('Lobby', '1'), ('Delano', '2'), ('Suites', '24'), ('Skyfall', '64'), ('Your luck', 'B2'))): y = 1.60 - .165 * i; [lit(R, t, 19.6 + dx, y, 7.285, 0, .085, .01, 'neon_soft', tone=(1., .92, .78), **f) for t, dx in ((a, -.17), (b, .32))]


# ── two tables to dine at ──
def bottles(H, T, w, u0, v0, n, m, d, seed=0):
    """bottles lying in a rack, their necks towards the guest: a cork's foil in the middle of each"""
    g = np.random.default_rng(seed)
    for i in range(n):
        for j in range(m):
            if g.random() < .06: continue
            u, v = u0 + 5 * i, v0 + 5 * j; w.cells(u, v, d - 6, u + 4, v + 4, d - 2, (T.glassgreen, T.glassred)[int(g.random() < .35)]); w.cells(u + 1, v + 1, d - 2, u + 3, v + 3, d + 1, (T.cap_red, T.gold1, T.bronze1)[int(g.random() * 3)])


def wine(R, H, T):
    """the tower of bottles: four storeys in a cage of brass, light along every shelf"""
    x, z, s, y1 = 5.0, 19.4, .95, 3.45
    with H.group('wine', gives=1, cut=1):
        q = (x - s, z - s, x + s, z + s); b = lambda e, a, c, look: H.box(q[0] - e, a, q[1] - e, q[2] + e, c, q[3] + e, look); b(.05, 0, .25, T.black1); b(.075, .25, .275, T.gold1); b(-.30, .275, y1, T.boards); b(0, y1, y1 + .05, T.black1); b(.05, y1 + .05, y1 + .075, T.gold1); b(-.1, y1 + .075, y1 + .20, T.black1); b(-.075, y1 + .20, y1 + .225, T.gold1)
        for a in (q[0], q[2] - .05):
            for c in (q[1], q[3] - .05): H.box(a, .275, c, a + .05, y1, c + .05, T.gold1)
        for f, (w, L) in H.faces((x - .65, z - .65, x + .65, z + .65), .275).items():
            for k in range(4): v = 2 + 32 * k; w.cells(-12, v - 2, 0, 64, v - 1, 11, T.gold1); w.cells(0, v - 1, 0, 52, v, 1, T.light1 if hasattr(T, 'light1') else T.glow1); w.cells(0, v + 27, 0, 52, v + 28, 8, T.milk1); bottles(H, T, w, 1, v, 10, 5, 7, k * 4 + ord(f[0]))
    for f, (w, L) in H.faces(q, .275).items(): o = (w.o + H.lo) * CELL; p = lambda u, v: o + w.U * u - w.N * .012 + np.array([0, v, 0]); R.add('glass', quad(p(.05, 0), p(L - .05, 0), p(L - .05, y1 - .3), p(.05, y1 - .3)), dens=0, gives='wine', cut=0)
    [R.lamp('area', at=(x + a, y, z + b), to=(-a, -.6, -b), power=2.4, size=(1.3, .08) if a == 0 else (.08, 1.3), color=WARM) for a, b in ((0, .84), (.84, 0), (-.84, 0)) for y in (.95, 1.75, 2.55, 3.35)]
    with H.group('sign_wine', gives=1, cut=1): w = H.wall(6.95, 0, 17.35, 0); pass
    board(R, H, T, 'Aureole', 8.2, 18.6, 'a'); board(R, H, T, 'Stripsteak', 21.9, 18.6, 's'); board(R, H, T, 'Resort Dining', 12.8, 17.6, 'd')
    lit(R, 'Aureole', x, y1 - .20, z + s + .06, 0, .30, .03, 'neon', tone=(1., .56, .36), gives='wine', cut=0)
    with H.group('wine', gives=1, cut=1): w = H.wall(x, 0, z + s, 0); w.cells(-36, q_(y1 - .30), -1, 36, q_(y1 + .10), 2, T.plain_black1); w.frame(-37, q_(y1 - .30) - 1, 37, q_(y1 + .10) + 1, 1, 3, T.gold1)


def board(R, H, T, text, x, z, k):
    """a host's stand with the name of the house on its front: nobody is hidden by it"""
    name = f'stand_{k}'
    with H.group(name, gives=1, cut=1): bar(H, T, (x - .40, z - .20, x + .40, z + .20), 1.075, 1); w = H.wall(x, 0, z + .2, 0); w.cells(-24, 27, 0, 24, 39, 4, T.plain_black1); w.frame(-25, 26, 25, 40, 1, 5, T.gold1); H.box(x - .20, 1.075, z - .05, x + .15, 1.10, z + .15, T.wine_velvet)
    lit(R, text, x, .775, z + .315, 0, .15, .02, 'neon', tone=(1., .80, .48), wide=1.1, gives=name, cut=0)


def beef(R, H, T):
    """the ageing cabinet: a wall of rose salt with light in it, cuts on hooks and on racks behind glass"""
    x, z = 24.55, 18.6; a, b = x - 1.55, x + 1.55
    with H.group('beef', gives=1, cut=1):
        H.box(a, 0, z - .4, b, .40, z + .4, T.black1); H.box(a, .40, z - .4, b, 2.40, z - .3, T.black1); w = H.wall(a, 0, z - .3, 0); n = q_(3.1); w.cells(2, 16, 0, n - 2, 96, 2, T.salt); [H.box(p, .40, z - .4, p + .05, 2.40, z + .4, T.bronze1) for p in (a, b - .05)]; H.box(a, 2.40, z - .4, b, 2.90, z + .4, T.black1); H.box(a, .375, z - .4, b, .40, z + .425, T.gold1); f = H.wall(a, 0, z + .4, 0); f.frame(0, 95, n, 117, 1, 2, T.gold1); [f.cells(c, 16, -2, c + 2, 96, 1, T.bronze1) for c in (40, 82)]; f.panel(4, 3, n - 4, 13, [(1, 1, gilt(T)), (None, 0, T.brown1)]); w.cells(2, 90, 13, n - 2, 91, 14, T.steel); w.cells(2, 48, 4, n - 2, 49, 24, T.steel)
        for i in range(12):
            u = a + .20 + i * .245; k = i % 3; h = (.62, .50, .56)[k]; r = (.10, .12, .085)[k]; H.box(u - .0125, 2.0, z, u + .0125, 2.275, z + .025, T.steel); cy = 2.02 - h / 2
            for look, e in ((T.fat, 0), (T.meat, .025)): H.shape_(u - r - .05, cy - h / 2, z - .1, u + r + .05, cy + h / 2, z + .2, look, lambda X, Y, Z, e=e: ((X - u) / (r * (1 + .35 * (cy - Y) / h) - e * .5)) ** 2 + ((Y - cy) / (h / 2 - e)) ** 2 + ((Z - z - .03 - e * 1.2) / .10) ** 2 < 1)
        for i in range(9):
            u = a + .25 + i * .325; H.shape_(u - .16, .40 if i % 2 else 1.225, z - .12, u + .16, .75 if i % 2 else 1.50, z + .25, T.meat, lambda X, Y, Z, y=(.40 if i % 2 else 1.225): ((X - u) / .145) ** 4 + ((Y - y - .08) / .11) ** 2 + ((Z - z - .06) / .15) ** 2 < 1); y = .40 if i % 2 else 1.225; H.box(u - .125, y + .15, z - .05, u + .125, y + .20, z + .16, T.fat, 'full')
    for p, q in ((a + .05, a + 1.0), (a + 1.05, a + 2.05), (a + 2.1, b - .05)): R.add('glass', quad((p, .40, z + .395), (q, .40, z + .395), (q, 2.38, z + .395), (p, 2.38, z + .395)), dens=0, gives='beef', cut=0)
    R.lamp('area', at=(x, 2.36, z + .1), to=(0, -1, -.3), power=9, size=(2.9, .2), color=(1, .74, .62)); R.lamp('area', at=(x, 1.4, z + .5), to=(0, -.2, 1), power=4, size=(2.9, 1.6), color=(1, .62, .48)); lit(R, 'Stripsteak', x, 2.56, z + .445, 0, .28, .03, 'neon', tone=(1., .46, .26), gives='beef', cut=0)


# ── what stands about ──
def torch(R, H, T, x, z):
    """a standing lamp of the thirties: a fluted stem of brass, a stepped foot, three rings of milk glass"""
    name = f'torch{x:.0f}{z:.0f}'
    with H.group(name, gives=1, cut=1):
        for a, y0, y1, look in ((.20, 0, .05, T.black1), (.16, .05, .075, T.gold1), (.12, .075, .125, T.black1), (.045, .125, 1.55, T.gold1), (.08, .60, .65, T.black1), (.08, 1.50, 1.55, T.gold1), (.12, 1.55, 1.60, T.gold1), (.15, 1.60, 1.70, T.milk1), (.17, 1.70, 1.725, T.gold1), (.20, 1.725, 1.825, T.milk1), (.22, 1.825, 1.85, T.gold1), (.25, 1.85, 1.95, T.milk1), (.26, 1.95, 1.975, T.gold1)): drum(H, x, z, 0, a, y0, y1, look)
    R.lamp('point', at=(x, 1.8, z), power=1.1, radius=.26, color=GLOW); R.lamp('spot', at=(x, 2.0, z), to=(0, 1, 0), power=2.4, angle=110, radius=.15, color=GLOW)


def furnish(R, H, T):
    [torch(R, H, T, x, z) for x, z in ((9.8, 10.3), (21.4, 10.3), (10.7, 17.6), (20.5, 17.2))]
    put(R, 'monitor', (6.3, 7.45, 180, 1, .825), (8.7, 7.45, 180, 1, .825), (24.6, 7.45, 180, 1, .825)); put(R, 'desk_bell', (7.4, 8.05, 0, 1.2, 1.125), (23.3, 8.05, 0, 1.2, 1.125)); put(R, 'orchid_bowl', (5.5, 7.98, 0, .85, 1.125), (25.1, 7.98, 30, .85, 1.125)); put(R, 'table_lamp', (9.35, 7.98, 0, .75, 1.125), (22.0, 7.98, 0, .75, 1.125)); [R.lamp('point', at=(x, 1.5, 7.98), power=.5, radius=.08, color=GLOW) for x in (9.35, 22.0)]; put(R, 'phone', (22.7, 7.95, 160, 1, 1.125))
    put(R, 'sofa_2', (6.8, 11.3), (24.2, 11.3)); put(R, 'coffee_table_round', (6.8, 12.75, 0, .9), (24.2, 12.75, 0, .9)); put(R, 'orchid_bowl', (6.8, 12.75, 0, .9, .48), (24.2, 12.75, 50, .9, .48)); put(R, 'lounge_chair', (5.2, 12.8, 90), (8.4, 12.8, -90), (22.6, 12.8, 90), (25.8, 12.8, -90)); put(R, 'giant_lamp', (3.85, 11.2, 0, .76), (26.15, 11.2, 0, .76)); [R.lamp('point', at=(x, 1.5, 11.2), power=2.2, radius=.22, color=GLOW) for x in (3.85, 26.15)]
    for x, z in ((8.6, 21.6), (5.0, 23.4), (8.6, 25.2), (22.4, 21.8), (25.4, 23.2), (22.4, 25.4)): put(R, 'dining_table', (x, z, 0, .72, .0)); put(R, 'dining_chair', (x - .82, z, 90), (x + .82, z, -90)); put(R, 'candle_glass', (x, z, 0, 1.2, .585)); put(R, 'wine_glass', (x - .25, z + .12, 0, 1, .585), (x + .25, z - .12, 0, 1, .585)); R.lamp('point', at=(x, .74, z), power=.12, radius=.05, color=(1, .62, .32)); R.lamp('spot', at=(x, H_ - .02, z), power=8, angle=40, blend=.8, radius=.05, color=WARM)
    rope(R, 10.2, 18.7, 0, 1, 1.0); rope(R, 20.4, 18.7, 0, 1, 1.0); put(R, 'kentia_brass', (3.65, 17.6, 20, .74)); put(R, 'ginger_pot', (3.7, 26.9, 0, .85), (11, 21.4, 40, .85), (11, 24, 80, .85), (11, 26.9, 10, .85), (20, 21.4, 60, .85), (20, 24, 30, .85), (20, 26.9, 0, .85), (26.3, 26.9, 90, .85)); put(R, 'potted_lily', (13, 26.9, 0, .8), (18, 26.9, 40, .8)); put(R, 'luggage_cart_loaded', (18.4, 23.2, 78)); put(R, 'dress_shoe', (12.9, 3.9, 30))
