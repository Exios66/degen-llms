"""Betty's Bar in cubes: turquoise and cream with a striped awning, bamboo, puffer fish for lamps, tuck and roll, neon. A clam for a stage, a volcano that erupts, the back of an old pink car to sit in.
Sizes in metres unless it says cells. `T = pub(H)` holds the looks of cubes_salon and those of this file. A name that begins with a capital R as first argument also places lamps, letters or things in the room."""
import copy, math
import numpy as np
import ornament as orn
from carpets import star5
from cubes_salon import *
from cubes_book import limb

PINK, AQUA = (1, .45, .62), (.45, 1, .95)
AWN = 10      # cells: a stripe of the awning, as on the front of the house


def pub(H):
    T = salon(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    one('turq', [0x15868a, 0x178e92], speck([3, 1], 41), rough=.38, vary=.05, coat=.5); one('deep', [0x0b3f4a, 0x0d4650], speck([2, 1], 42), rough=.5, vary=.05); one('board', [0x4e2f1c, 0x5a3822, 0x684328, 0x432718], lambda i, j, k: np.floor(dice(k // 6, (i + 37 * (k // 6)) // 56, 0, 57) * 4), rough=.30, vary=.05, coat=.35, tilt=.05); one('creme', [0xe6d6b2, 0xdfcea8], speck([2, 1], 43), rough=.45, vary=.05, coat=.3); one('pinky', [0xe8769c, 0xe26c94], speck([3, 1], 44), rough=.28, vary=.04, coat=.8); one('coral', [0xe8604e], rough=.42, vary=.05, coat=.35)
    cane = lambda i, j, k: np.where(np.mod(j, 22) < 1, 0, 1 + np.clip(1.5 + 1.5 * noise((i + k) * .4, j * .05, 0 * i, 45), 0, 2.99) // 1); one('cane', [0x8a6630, 0xb98c48, 0xc89c56, 0xd6ae68], cane, rough=.5, vary=.07, coat=.3); one('mat', [0x92693a, 0x9a703e, 0xa47a46], lambda i, j, k: np.floor(dice(i // 8, k // 80 + (i // 8) % 2, 0, 58) * 3), rough=.55, vary=.07, coat=.2)
    one('sea', [0x1d9ca4, 0x27acb0, 0x1a8c98, 0x5ed4cc], lambda i, j, k: np.clip(1.5 + 2.2 * noise(i * .12, 0 * j, k * .12, 46), 0, 3.99) // 1, rough=.05, coat=1, vary=.04, tilt=.12, glow=.18); one('foam', [0xd8fff4], rough=.3, glow=.5, vary=.04); one('lava', [0xd82404, 0xf04206, 0xff6a0c, 0xff9a22], lambda i, j, k: np.clip(1.5 + 2.4 * noise(i * .25, j * .25, k * .25, 47), 0, 3.99) // 1, rough=.5, glow=.80, vary=.05)
    one('rock', [0x4a3038, 0x3a2630, 0x5c4044, 0x33222c], lambda i, j, k: np.floor(dice(i // 5, j // 4, k // 5, 48) * 4), rough=.85, vary=.12); one('sand', [0xdcc08c, 0xd0b27c], speck([1, 1], 49), rough=.95, vary=.1); one('pearl', [0xf6d9d0, 0xf2cdc6, 0xfae6dc], speck([2, 1, 1], 50, 2), rough=.25, coat=.8, vary=.04, tilt=.2); one('duck', [0xffc82a], rough=.4, vary=.04, coat=.4); one('popc', [0xfff2c4, 0xf4dc90], speck([1, 1], 51), rough=.8, vary=.1)
    one('chrome_', [0xb8c4c8], rough=.16, metal=1, vary=.04, tilt=.2); one('aqualit', [0x5cdcd0, 0x84ecdc, 0x42c4c0], lambda i, j, k: np.clip(1.5 + 2 * noise(i * .10, j * .10, k * .10, 52), 0, 2.99) // 1, rough=.4, glow=.60, vary=.04); one('felt_', [0x0f7a70], speck([1, 1], 53), rough=.95, vary=.06); one('tikiwood', [0x6a4022, 0x7a4c2a, 0x5a341a], speck([2, 2, 1], 54, 3), rough=.6, vary=.1)
    for n, c, g in (('puff_gold', [0xffc46a, 0xffb650], .95), ('puff_pink', [0xff8a9a, 0xff7488], .85), ('puff_aqua', [0x7af0d8, 0x62e0cc], .75)): one(n, c, speck([2, 1], 55, 2), rough=.5, glow=g, vary=.05)
    for n, c in (('gold', [0xe8862c, 0xd97724]), ('pink', [0xe0506a, 0xd0425e]), ('aqua', [0x22a596, 0x1a9488])): one('fish_' + n, c, speck([2, 1], 56, 2), rough=.45, glow=.34, vary=.05)
    one('honey_', [0xa4682f, 0x935a28, 0xb4763a, 0x85502a], lambda i, j, k: np.floor(dice(k // 6, (i + 37 * (k // 6)) // 44, 0, 59) * 4), rough=.30, vary=.05, coat=.35, tilt=.05)
    return T


def awning(H, T, w, u0, u1, v, deep=.55, drop=.30):
    """a striped awning from a wall: turquoise and cream, its hem in scallops, a rail of brass"""
    a, b, y, d = q_(u0), q_(u1), q_(v), q_(deep); k = q_(drop) / d; stripes = [(T.turq1, T.creme1)[(i // AWN) % 2] for i in range(b - a)]
    for m in range(0, b - a, AWN):
        c = stripes[m]; e = min(m + AWN, b - a)
        for q in range(d): t = y - int(q * k); w.cells(a + m, t - 2, q, a + e, t, q + 1, c)
        for i in range(m, e): q = (i - m) - AWN / 2 + .5; w.cells(a + i, y - int(d * k) - 3 - int(4.8 - abs(q) * .85), d - 1, a + i + 1, y - int(d * k), d, c)
    w.cells(a, y - 1, 0, b, y + 2, 2, T.gold1); [w.cells(x, y - int(d * k) - 1, 0, x + 1, y - int(d * k), d - 1, T.brass1) for x in (a + 3, b - 4)]


def pubwall(R, T, w, u0, u1, h, low=.95, top=2.95, bay=1.38):
    """panels of turquoise in cream lines, over them bamboo in frames, then a hem of awning and a dark band for the neon"""
    H = R.hall; a, b = q_(u0), q_(u1); f, t, v = q_(low), q_(top), q_(h); G = T.line1
    if b - a < 3: return
    w.cells(a, 0, 0, b, 4, 2, T.black1); w.cells(a, 4, 0, b, f - 2, 1, T.turq); w.cells(a, f - 3, 0, b, f, 3, T.creme1); w.cells(a, f - 1, 0, b, f, 4, G); n = max(1, round((u1 - u0) / bay)); w.cells(a, f, 0, b, t, 1, T.cane1)
    for u in range(a, b, 4): w.cells(u, f, 1, min(u + 3, b), t, 2, T.cane1)
    for y in (f + 1, (f + t) // 2, t - 4): w.cells(a, y, 2, b, y + 3, 3, T.tikiwood1)
    for i in range(n): p, q = a + round((b - a) * i / n), a + round((b - a) * (i + 1) / n); w.panel(p + 3, 6, q - 3, f - 5, [(1, 1, T.creme1), (2, 0, None), (1, 1, G), (None, 0, T.turq1)], 1); w.cells(p - 2, f, 1, p + 2, t, 4, T.tikiwood1); w.cells(p - 1, 4, 1, p + 1, f - 3, 3, T.creme1)
    w.cells(a, t, 0, b, t + 3, 5, T.creme1); w.cells(a, t + 2, 0, b, t + 3, 6, G); w.cells(a, t + 3, 0, b, v, 1, T.deep); w.cells(a, v - 3, 0, b, v, 5, T.creme1); w.cells(a, v - 4, 0, b, v - 3, 6, G)


def tinceiling(R, T, box_, y, cells=(5, 6), power=.5):
    """fields of deep turquoise in cream beams, a star of an atomic age in each, small lamps where the beams cross"""
    H = R.hall; x0, z0, x1, z1 = box_; n, m = cells; X, Z = np.linspace(x0, x1, n + 1), np.linspace(z0, z1, m + 1); H.shape_(x0, y - .05, z0, x1, y, z1, T.tikiwood1, lambda X, Y, Z: Y > y - .03); H.shape_(x0, y - .05, z0, x1, y - .025, z1, T.mat1, lambda X, Y, Z: np.mod(np.floor(X / CELL), 8) < 6)
    for x in X: H.box(x - .10, y - .15, z0, x + .10, y, z1, T.tikiwood1); H.box(x - .05, y - .175, z0, x + .05, y - .15, z1, T.turq1)
    for z in Z: H.box(x0, y - .15, z - .10, x1, y, z + .10, T.tikiwood1); H.box(x0, y - .175, z - .05, x1, y - .15, z + .05, T.turq1)
    s = 60; I, J = orn.mids(s, s); r, a = np.hypot(I - s / 2, J - s / 2), np.arctan2(I - s / 2, J - s / 2); w_ = np.abs(np.mod(a / TAU_ * 8, 1) - .5); S = np.where((r < 27 * np.where(np.mod(np.floor(a / TAU_ * 8 + 0), 2) == 0, 1, .62)) & (w_ > .5 - 1.5 / np.maximum(r, 3)), 1, 0); S[r < 4] = 2; ids = np.array([0, T.gold1.ids()[0], T.bulb1.ids()[0]], np.uint16)[S]
    for i in range(n):
        for k in range(m): (i + k) % 2 == 0 and H.stamp(ids[:, None, :], H.c((X[i] + X[i + 1]) / 2, 0) - s // 2, H.c(y - .05, 1) - 1, H.c((Z[k] + Z[k + 1]) / 2, 2) - s // 2)
    for x in X[1:-1]:
        for z in Z[1:-1]: H.box(x - .05, y - .20, z - .05, x + .05, y - .175, z + .05, T.gold1); H.box(x - .025, y - .25, z - .025, x + .025, y - .20, z + .025, T.bulb1); R.lamp('point', at=(x, y - .32, z), power=power, radius=.05, color=COVE)


def puffer(R, T, x, y, z, r=.30, look='puff_gold', top=4.3, way=0, power=.5):
    """a puffer fish that is a lamp, on a rope; all in cubes of 5 cm, so that it is a fish from afar as well: a coloured back, a belly full of light, eyes, a mouth, fins, a few stout spines"""
    H = R.hall; B, F = getattr(T, look + '1'), getattr(T, 'fish_' + look[5:] + '1'); g5 = lambda v: math.floor(v / .05 + .5) * .05; x, y, z = g5(x), g5(y), g5(z); n = round(r / .05); a = math.radians(way); f, s_ = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a)); e = np.arange(-n - 3, n + 3)
    def one(p, look_, only=None): H.box(x + p[0] * .05, y + p[1] * .05, z + p[2] * .05, x + p[0] * .05 + .05, y + p[1] * .05 + .05, z + p[2] * .05 + .05, look_, only)
    I, J, K = np.meshgrid(e, e, e, indexing='ij'); P = np.stack([I, J, K], -1).reshape(-1, 3); q = P + .5; S = q[:, 0] * s_[0] + q[:, 2] * s_[1]; D = q[:, 0] * f[0] + q[:, 2] * f[1]; V = q[:, 1]; ball_ = (S / n) ** 2 + (V / (n * .94)) ** 2 + (D / n) ** 2 <= 1.02
    for p, v, d in zip(P[ball_], V[ball_], D[ball_]): one(p, F if v > .2 * n - .25 * max(d, 0) else B)
    for u in range(14):      # spines on back and flanks, none on the face
        c = 1 - 2 * (u + .5) / 14; w = u * 2.399963; t = math.sqrt(1 - c * c); d = np.array([t * math.sin(w), c, t * math.cos(w)])
        if d[0] * f[0] + d[2] * f[1] > .55: continue
        for m in (n + .4, n + 1.2): one(np.floor(d * m).astype(int), T.creme1, 'empty')
    at_ = lambda s, v, d: np.floor(np.array([s * s_[0] + d * f[0], v, s * s_[1] + d * f[1]]) + 1e-6).astype(int)
    for e_ in (-1, 1):
        for s in (1.5, 2.5):
            for v in (1.5, 2.5):
                for d in (n - 2.5, n - 1.5, n - .5): one(at_(e_ * s, v, d), T.creme1)
        one(at_(e_ * 1.5, 1.5, n + .5), T.black1); one(at_(e_ * 1.5, 1.5, n - .5), T.black1)
        for v, m in ((-.5, 2), (.5, 2), (1.5, 1)): [one(at_(e_ * (n + .5 + k), v, -.5), T.coral1) for k in range(m)]
    for s in (-.5, .5): one(at_(s, -.5, n + .5), T.coral1); one(at_(s, -.5, n - .5), T.coral1)
    for v, m in ((-1.5, 2), (-.5, 1), (.5, 1), (1.5, 2)): [one(at_(s, v, -n - .5 - k), T.coral1) for k in range(m) for s in (-.5, .5)]
    H.box(x - .025, y + r * .9, z - .025, x + .025, top, z + .025, T.tikiwood1, 'empty'); R.lamp('point', at=(x, y - r - .14, z), power=power, radius=.12, color={'puff_gold': COVE, 'puff_pink': PINK, 'puff_aqua': AQUA}[look])


def booth(R, T, x, z, s, seat, trim, name):
    """two benches back to back with the neighbours, a table between; s: 1 the wall is west, -1 east"""
    H = R.hall; x0, x1 = x - .92, x + .92
    for e in (-1, 1):
        b0, b1 = sorted((z + e * 1.28, z + e * 1.12)); H.box(x0, 0, b0, x1, 1.20, b1, trim); H.box(x0, 0, b0, x1, .10, b1, T.black1); H.box(x0, 1.20, b0, x1, 1.225, b1, T.gold1); c0, c1 = sorted((z + e * 1.12, z + e * .60)); H.box(x0, .10, c0, x1, .34, c1, trim); H.box(x0, 0, c0, x1, .10, c1, T.black1); H.box(x0, .34, c0, x1, .45, c1, seat); f0, f1 = sorted((z + e * 1.12, z + e * 1.02)); H.box(x0, .45, f0, x1, 1.15, f1, seat)
        for u in np.arange(x0 + .10, x1 - .05, .15): H.box(u, .50, min(f0, f1) - .025 * (e > 0), u + .025, 1.12, max(f0, f1) + .025 * (e < 0), trim, 'full'); H.box(u, .425, c0, u + .025, .45, c1, trim, 'full')
        H.box(x0, 1.10, min(f0, f1) - .025 * (e > 0), x1, 1.15, max(f0, f1) + .025 * (e < 0), T.creme1)
    t0, t1 = (x0, x1 - .10) if s > 0 else (x0 + .10, x1); H.box(t0, .70, z - .36, t1, .745, z + .36, T.creme1); H.shape_(t0 - .025, .695, z - .385, t1 + .025, .75, z + .385, T.chrome_1, lambda X, Y, Z: (np.abs(Z - z) > .36) | (X < t0) | (X > t1)); H.box(x - .05, .05, z - .05, x + .05, .70, z + .05, T.chrome_1); H.box(x - .28, 0, z - .22, x + .28, .05, z + .22, T.black1); w = x - s * .70
    H.box(w - .03, .75, z - .10, w + .02, .90, z - .05, T.coral1); H.box(w - .03, .75, z + .0, w + .02, .90, z + .05, T.duck1); H.box(w - .02, .75, z + .10, w + .06, .95, z + .125, T.creme1); q = x + s * .1
    for e in (-1, 1): drum(H, q, z + e * .20, 0, .10, .75, .7625, T.white_stone1); ball(H, (q, .785, z + e * .20), (.075, .035, .075), T.popc1 if e > 0 else T.coral1); drum(H, q + .22, z + e * .14, 0, .038, .75, .88, T.coral1 if e > 0 else T.aqualit1)


def backbar(R, T, x0, x1, z, h=3.15):
    """shelves of bottles before lit sea glass under an awning, a clam and the name of the house over it"""
    H = R.hall; P = copy.copy(T); P.onyx1 = T.aqualit1; P.lacquer1 = T.turq1; mid = (x0 + x1) / 2; shelves(R, P, x0, x1, z, .95, 2.45, 3, .30, seed=1, power=.55, frame=T.tikiwood1, name='betty'); w = H.wall(mid, 0, z, 0); awning(H, T, w, -(x1 - x0) / 2 - .2, (x1 - x0) / 2 + .2, 3.02, .62, .30)


def rollbar(R, T, x0, x1, z0, z1, h=1.10):
    """the counter: rolls of turquoise leather between bands of chrome, a cream top with a round edge, coral light under it"""
    H = R.hall; H.box(x0, 0, z0, x1, h - .05, z1 - .10, T.turq1); H.box(x0, 0, z0, x1, .10, z1 - .05, T.black1); H.box(x0 - .05, h - .05, z0 - .05, x1 + .05, h, z1 + .15, T.creme1); H.box(x0 - .075, h - .04, z0 - .075, x1 + .075, h - .015, z1 + .175, T.chrome_1); w = H.wall(x0, 0, z1 - .10, 0); L = q_(x1 - x0); v = q_(h) - 5
    for i in range(0, L - 5, 6): w.cells(i, 9, 0, i + 5, v - 4, 1, T.turq1); w.cells(i + 1, 9, 1, i + 4, v - 4, 2, T.turq1)
    for y in (7, 18, v - 3): w.cells(0, y, 0, L, y + 2, 3, T.chrome_1)
    w.cells(0, v - 1, 0, L, v, 3, T.coral_glow1); [w.cells(u - 2, 4, 0, u + 2, v, 4, T.creme1) for u in (2, L // 3, 2 * L // 3, L - 2)]; R.lamp('area', at=((x0 + x1) / 2, h - .10, z1 + .04), to=(0, -1, .3), power=1.0 * (x1 - x0), size=((x1 - x0) * .95, .05), color=(1, .55, .35)); H.box(x0 + .1, .20, z1 + .08, x1 - .1, .225, z1 + .105, T.chrome_1)


def jukebox(R, T, x, z, w=1.40, h=1.75, d=.72):
    """an arch of tubes of light round a window with records, buttons, a grille like a fan"""
    H = R.hall; z0, z1 = z - d / 2, z + d / 2; r = w / 2; c = h - r; arch = lambda e: (lambda X, Y, Z: (np.abs(X - x) < r - e) & (Y < c) | (np.hypot(X - x, Y - c) < r - e)); ring = lambda a, b, look, p: H.shape_(x - r, .10, z1 - .05, x + r, h, z1 + p, look, lambda X, Y, Z: arch(a)(X, Y, Z) & ~arch(b)(X, Y, Z)); H.shape_(x - r, 0, z0, x + r, h, z1, T.tikiwood1, arch(0)); H.box(x - r - .025, 0, z0, x + r + .025, .10, z1 + .05, T.black1)
    for a, b, L, p in ((0, .05, T.gold1, .025), (.05, .10, T.coral_glow1, .05), (.10, .125, T.gold1, .05), (.125, .175, T.bulb1, .05), (.175, .20, T.gold1, .05), (.20, .25, T.aqualit1, .05), (.25, .275, T.gold1, .025)): ring(a, b, L, p)
    H.shape_(x - r, 1.02, z1 - .20, x + r, h, z1, None, arch(.275)); H.shape_(x - r, 1.02, z1 - .20, x + r, h, z1 - .175, T.capiz1, arch(.275)); drum(H, x, z1 - .13, 0, .0, 0, 0, T.black1)
    for s in (-.22, 0, .22): H.shape_(x + s - .10, 1.06, z1 - .10, x + s + .10, 1.40, z1 - .075, T.black1, lambda X, Y, Z: np.hypot(X - x - s, Y - 1.24) < .10); H.shape_(x + s - .10, 1.06, z1 - .10, x + s + .10, 1.40, z1 - .05, T.coral1, lambda X, Y, Z: np.hypot(X - x - s, Y - 1.24) < .04)
    H.box(x - r + .27, .94, z1 - .05, x + r - .27, 1.02, z1 + .10, T.chrome_1); [H.box(x - .38 + i * .065, .96, z1 + .10, x - .345 + i * .065, .99, z1 + .125, (T.creme1, T.coral1)[i % 2]) for i in range(12)]
    H.shape_(x - .42, .14, z1, x + .42, .90, z1 + .025, T.gold1, lambda X, Y, Z: (np.hypot(X - x, Y - .14) < .74) & (np.abs(X - x) < .42) & (np.mod(np.arctan2(X - x, Y - .10) * 7.0, 1) < .34)); H.shape_(x - .42, .14, z1 - .02, x + .42, .90, z1, T.pinky1, lambda X, Y, Z: np.abs(X - x) < .42); R.lamp('area', at=(x, 1.05, z1 + .22), to=(0, -.1, 1), power=6, size=(1.0, 1.2), color=(1, .62, .45))


def idol(H, T, x, z, h=1.75, v=0):
    """a carved head with coals for eyes"""
    M, D, K = T.tikiwood1, T.ebony1, T.creme1; r = .30; H.shape_(x - .4, 0, z - .4, x + .4, h, z + .4, M, lambda X, Y, Z: np.hypot(X - x, Z - z) < r * (1 - .10 * np.abs(Y / h - .45))); w = H.wall(x, 0, z + .22, 0)
    w.cells(-11, 0, -14, 11, 4, 4, D); w.cells(-9, 14, 0, 9, 24, 4, D); [w.cells(u, 20, 3, u + 2, 23, 5, K) for u in (-7, -4, -1, 2, 5)]; [w.cells(u, 15, 3, u + 2, 18, 5, K) for u in (-5, -2, 1, 4)]; w.cells(-3, 27, 0, 3, 40, 6, M); w.cells(-5, 27, 0, 5, 30, 6, M); w.cells(-11, 48, 0, 11, 52, 5, M); [w.cells(s * 6 - 3, 40, 0, s * 6 + 3, 47, 3, D) or w.cells(s * 6 - 1, 42, 2, s * 6 + 1, 45, 4, T.amber1) for s in (-1, 1)]
    [w.cells(s * 11 - 2, 24, -4, s * 11 + 2, 36, 2, M) for s in (-1, 1)]; [w.cells(-10 + i * 4, 54, 0, -8 + i * 4, 62 + (i % 2) * 3, 4, (T.coral1, T.turq1)[(i + v) % 2]) for i in range(5)]; [dots(H, [(x + .29 * math.sin(a), y, z + .29 * math.cos(a)) for a in np.linspace(0, TAU_, 160)], T.gold1, 2) for y in (.62, 1.33)]


def clam(R, T, x, z, r=1.55, way=-28):
    """a stage in the lower shell, the upper one stands open behind it: ribs of rose and cream, bulbs along its lip"""
    H = R.hall; a = math.radians(way); loc = lambda X, Z: ((X - x) * math.cos(a) - (Z - z) * math.sin(a), (X - x) * math.sin(a) + (Z - z) * math.cos(a)); lip = lambda t: 1 - .06 * np.abs(np.sin(t * 7))
    with H.group('clam', cut=1): 
        H.shape_(x - r - .1, 0, z - r - .1, x + r + .1, .26, z + r + .1, T.pearl1, lambda X, Y, Z: (lambda p, q: np.hypot(p, q) < r * (.88 + .12 * Y / .26) * lip(np.arctan2(p, q)))(*loc(X, Z))); H.shape_(x - r, .225, z - r, x + r, .25, z + r, T.pinky1, lambda X, Y, Z: (lambda p, q: np.hypot(p, q) < r * .90)(*loc(X, Z))); H.shape_(x - r - .1, .10, z - r - .1, x + r + .1, .14, z + r + .1, T.gold1, lambda X, Y, Z: (lambda p, q: (np.hypot(p, q) < r * .95 * lip(np.arctan2(p, q))) & (np.hypot(p, q) > r * .8))(*loc(X, Z)))
        for t in np.linspace(-1.4, 1.4, 17): p, q = math.sin(t + a) * r * .97, math.cos(t + a) * r * .97; H.box(x + p - .025, .26, z + q - .025, x + p + .025, .31, z + q + .025, T.bulb1)
    with H.group('shell', cut=1, gives=1, hide=past(x, z, r)):      # the upper shell: a fan that leans back
        top = 2.25; n = 420; P, C = [], []
        for u in np.linspace(-1.25, 1.25, n):
            long = 1.0 + .10 * math.cos(u * 1.2) - .05 * abs(math.sin(u * 9.5)); s = np.linspace(.04, 1, 260); e = np.sin(s * math.pi * .56) / math.sin(math.pi * .56); p = np.sin(u) * s * r * 1.12 * long; y = .18 + np.cos(u * .92) * s ** .85 * top * long + .12 * (1 - s); q = -r * .56 - .30 * np.sin(s * math.pi) - .06 * abs(math.sin(u * 9.5)); P.append(np.stack([x + p * math.cos(a) + q * math.sin(a), y, z - p * math.sin(a) + q * math.cos(a)], 1)); C.append(np.where(s > .965, 2, (abs(math.sin(u * 9.5)) < .28) * 1) * np.ones(len(s), int))
        dots(H, np.concatenate(P), [T.pearl1, T.pinky1, T.gold1], 2, np.concatenate(C).astype(int))
        for u in np.linspace(-1.2, 1.2, 15): long = 1.0 + .10 * math.cos(u * 1.2) - .05 * abs(math.sin(u * 9.5)); p, y, q = math.sin(u) * r * 1.12 * long, .18 + math.cos(u * .92) * top * long, -r * .56 + .04; H.box(x + p * math.cos(a) + q * math.sin(a) - .025, y - .05, z - p * math.sin(a) + q * math.cos(a) - .025, x + p * math.cos(a) + q * math.sin(a) + .025, y, z - p * math.sin(a) + q * math.cos(a) + .025, T.bulb1)
    f = (math.sin(a), math.cos(a)); R.lamp('area', at=(x + f[0] * 1.2, .40, z + f[1] * 1.2), to=(-f[0], 1.0, -f[1]), power=7, size=(1.8, .1), color=(1, .62, .55)); R.lamp('spot', at=(x + f[0] * 2.2, 4.1, z + f[1] * 2.2), to=(-f[0] * .62, -1, -f[1] * .62), power=60, angle=52, blend=.8, radius=.08, color=(1, .90, .80))


def volcano(R, T, x, z, r=1.58, h=1.2):
    """a cone of rock in a pool, rivers of lava, small palms, a hut, a family of ducks"""
    H = R.hall; cone = lambda y: .27 + .70 * np.clip(1 - y / h, 0, 1) ** 1.3
    with H.group('pool', cut=0):
        drum(H, x, z, 0, r, 0, .05, T.black1); drum(H, x, z, r - .16, r, .05, .36, T.turq1); drum(H, x, z, r - .19, r + .03, .36, .42, T.creme1); drum(H, x, z, r + .0, r + .025, .20, .23, T.gold1); drum(H, x, z, 0, r - .16, .05, .28, T.sea1); drum(H, x, z, 1.13, 1.17, .28, .2925, T.foam1); H.shape_(x - 1.2, .25, z - 1.2, x + 1.2, .325, z + 1.2, T.sand1, lambda X, Y, Z: np.hypot(X - x, Z - z) < 1.12 - .5 * (Y - .25) - .06 * np.sin(np.arctan2(X - x, Z - z) * 5))
    with H.group('volcano', cut=1, gives=1, hide=past(x, z, 1.1)):
        H.shape_(x - 1.1, .30, z - 1.1, x + 1.1, h, z + 1.1, T.rock1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < cone(Y) * (1 + .10 * noise(X / .16, Y / .16, Z / .16, 7))) & ~((np.hypot(X - x, Z - z) < .22) & (Y > h - .25))); drum(H, x, z, 0, .23, h - .30, h - .10, T.lava1); W = lambda k: (.5, 1.75, 3.3, 4.75, 5.7)[k]
        for k in range(5):
            y = np.linspace(.33, h - .02, 500); t = W(k) + .20 * np.sin(y * 5 + k); wide = .045 + .035 * (1 - y / h) + .012 * np.sin(y * 17 + k)
            for d_ in (0, .025):
                for b in np.linspace(-1, 1, 15): q = cone(y) * 1.07 + d_; dots(H, np.stack([x + np.sin(t + b * wide / q) * q, y, z + np.cos(t + b * wide / q) * q], 1), T.lava1, 1)
            q = 1.10; dots(H, [(x + math.sin(W(k) + b) * q, .3375, z + math.cos(W(k) + b) * q) for b in np.linspace(-.12, .12, 20)], T.lava1, 2)
        for a, k in ((1.0, .95), (-.95, .85), (2.7, .9)):      # palms
            px, pz = x + 1.0 * math.sin(a), z + 1.0 * math.cos(a); P = [(px + .16 * u * u * math.sin(a), .30 + u * .62 * k, pz + .16 * u * u * math.cos(a)) for u in np.linspace(0, 1, 60)]; dots(H, P, T.cane1, 2); e = P[-1]; [blade(H, e, yaw, [(0, 0), (.14, .06), (.28, -.02), (.36, -.14)], .055, T.leaf1, notch=6) for yaw in range(0, 360, 45)]
        a = -.35; hx, hz = x + 1.0 * math.sin(a), z + 1.0 * math.cos(a); H.box(hx - .14, .30, hz - .12, hx + .14, .50, hz + .12, T.cane1); H.box(hx - .04, .30, hz + .10, hx + .04, .44, hz + .125, T.amber1); [H.box(hx - .20 + i * .025, .50 + i * .025, hz - .18 + i * .025, hx + .20 - i * .025, .525 + i * .025, hz + .18 - i * .025, T.cane1) for i in range(7)]
        for i, t in enumerate((.05, .38, .70, 2.6, 4.2)): duck(H, T, x + 1.27 * math.sin(t), .28, z + 1.27 * math.cos(t), 1.45 if i == 0 else 1.0, i == 0)
    R.lamp('area', at=(x, h + .25, z), to=(0, 1, 0), power=9, size=(.8, .8), color=(1, .42, .16)); [R.lamp('area', at=(x + s * math.sin(t), .55, z + s * math.cos(t)), to=(math.sin(t), .2, math.cos(t)), power=2.6, size=(.7, .4), color=(1, .5, .22)) for s in (1.28,) for t in (.5, 1.75, 3.3, 4.75)]


def duck(H, T, x, y, z, k=1.0, hat=False):
    """it looks south"""
    ball(H, (x, y + .045 * k, z), (.06 * k, .045 * k, .08 * k), T.duck1); ball(H, (x, y + .11 * k, z + .035 * k), (.042 * k, .042 * k, .042 * k), T.duck1); H.box(x - .0125, y + .09 * k, z + .075 * k, x + .025, y + .115 * k, z + .11 * k, T.coral1)
    if hat: H.box(x - .05, y + .16 * k, z - .0, x + .05, y + .1725 * k + .01, z + .10, T.black1); H.box(x - .03, y + .165 * k, z + .02, x + .03, y + .165 * k + .06, z + .08, T.black1)


def tailfin(R, T, x, z, w=2.85):
    """the back of an old pink car with a bench in it: fins with their lamps for arms, bumper, two chrome bullets, a plate"""
    H = R.hall; P, C, K = T.pinky1, T.chrome_1, T.creme1; x0, x1 = x - w / 2, x + w / 2; z0, z1 = z - .55, z + .55; H.box(x0 + .28, .12, z0, x1 - .28, .34, z1 - .10, P); H.box(x0 + .28, .34, z0 + .28, x1 - .28, .46, z1 - .06, K); H.box(x0 + .28, .34, z0, x1 - .28, .92, z0 + .22, P); H.box(x0 + .28, .46, z0 + .20, x1 - .28, .90, z0 + .32, K); H.box(x0 + .28, .92, z0, x1 - .28, .96, z0 + .24, C)
    for u in np.arange(x0 + .40, x1 - .30, .15): H.box(u, .48, z0 + .32, u + .025, .88, z0 + .345, P); H.box(u, .46, z0 + .34, u + .025, .4725, z1 - .08, P)
    for s in (-1, 1):
        a, b = sorted((x + s * (w / 2), x + s * (w / 2 - .30))); H.shape_(a, .12, z0, b, 1.30, z1 + .02, P, lambda X, Y, Z: Y < .62 + .62 * np.clip((Z - z0) / (z1 - z0), 0, 1) ** 1.6 - (np.abs(X - (a + b) / 2) > .10) * .22); H.box(a, .60, z0, b, .625, z1 + .03, C, 'full'); c = (a + b) / 2
        for y in (.86, 1.0): H.shape_(c - .08, y - .08, z1, c + .08, y + .08, z1 + .12, T.rose_glow1, lambda X, Y, Z: np.hypot(X - c, Y - y) < .065 * (1 - np.clip((Z - z1) / .13, 0, 1) * .8)); H.shape_(c - .1, y - .1, z1, c + .1, y + .1, z1 + .04, C, lambda X, Y, Z: (np.hypot(X - c, Y - y) < .09) & (np.hypot(X - c, Y - y) > .062))
        H.box(a - .0, .0, z0 + .1, b, .14, z1 - .1, T.black1); H.shape_(c - .16, .14, z1, c + .16, .46, z1 + .14, C, lambda X, Y, Z: np.hypot(X - c, Y - .30) < .14 * np.sqrt(np.clip(1 - ((Z - z1) / .14) ** 2, 0, 1)) + .01)
    H.box(x0 + .05, .16, z1 - .06, x1 - .05, .30, z1 + .04, C); H.box(x0 + .05, .22, z1 + .04, x1 - .05, .24, z1 + .06, T.black1); H.box(x0 + .28, 0, z0 + .05, x1 - .28, .12, z1 - .12, T.black1); H.box(x - .22, .14, z1 + .04, x + .22, .33, z1 + .07, K); words(R, 'BETTY 56', x, .235, z1 + .072, 0, .11, .008, 'enamel', wide=.40, tone=(.06, .30, .32)); R.lamp('area', at=(x, .9, z1 + .35), to=(0, -.3, -1), power=1.0, size=(2.6, .2), color=PINK)


def scorpion(R, T, x, z):
    """a table of cane, on it a bowl with a flame, eight straws"""
    H = R.hall; drum(H, x, z, 0, .46, .40, .45, T.tikiwood1); drum(H, x, z, .43, .48, .39, .46, T.gold1); drum(H, x, z, 0, .34, 0, .05, T.black1); H.shape_(x - .3, .05, z - .3, x + .3, .40, z + .3, T.cane1, lambda X, Y, Z: np.abs(np.hypot(X - x, Z - z) - .13 - .10 * np.abs(Y - .22) / .18) < .035); H.shape_(x - .24, .45, z - .24, x + .24, .62, z + .24, T.turq1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < .10 + .12 * (Y - .45) / .16) & ~((Y > .55) & (np.hypot(X - x, Z - z) < .17))); drum(H, x, z, .17, .225, .60, .625, T.creme1); drum(H, x, z, 0, .17, .55, .575, T.coral_glow1); drum(H, x, z, 0, .06, .575, .65, T.rock1)
    H.shape_(x - .06, .65, z - .06, x + .06, .86, z + .06, T.amber1, lambda X, Y, Z: np.hypot(X - x - .015 * np.sin(Y * 30), Z - z) < .05 * np.sin(np.clip((Y - .63) / .23, 0, 1) * math.pi) + .006)
    for k in range(8): a = k * TAU_ / 8 + .2; dots(H, [(x + (.10 + .13 * u) * math.sin(a), .58 + .22 * u, z + (.10 + .13 * u) * math.cos(a)) for u in np.linspace(0, 1, 30)], (T.coral1, T.creme1, T.duck1, T.pinky1)[k % 4])
    R.lamp('point', at=(x, 1.0, z), power=.8, radius=.08, color=(1, .66, .35))


def shuffle(R, T, x, z, w=4.1, d=.72):
    """a long table of maple with pucks in red and blue"""
    H = R.hall; x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; H.box(x0, .62, z0, x1, .84, z1, T.tikiwood1); H.box(x0 + .05, .78, z0 + .05, x1 - .05, .84, z1 - .05, None); H.box(x0 + .20, .78, z0 + .12, x1 - .20, .81, z1 - .12, T.cane1); H.box(x0 + .05, .775, z0 + .05, x1 - .05, .78, z1 - .05, T.felt_1, 'empty'); H.box(x0 - .02, .82, z0 - .02, x1 + .02, .845, z0 + .05, T.chrome_1); H.box(x0 - .02, .82, z1 - .05, x1 + .02, .845, z1 + .02, T.chrome_1); [H.box(e - .035, .82, z0, e + .035, .845, z1, T.chrome_1) for e in (x0 + .02, x1 - .02)]
    for u in (.62, 1.0, 1.38): [H.box(x + s * (w / 2 - u) - .0125, .80, z0 + .12, x + s * (w / 2 - u) + .0125, .8125, z1 - .12, T.coral1, 'full') for s in (-1, 1)]
    for i, (a, b) in enumerate(((-1.5, .05), (-1.1, -.10), (-.7, .12), (.9, -.06), (1.25, .08), (1.6, -.12))): drum(H, x + a, z + b, 0, .05, .81, .84, (T.coral1, T.turq1)[i % 2]); drum(H, x + a, z + b, 0, .025, .84, .8525, T.chrome_1)
    for e in (-1.55, 1.55): H.box(x + e - .22, .10, z - .28, x + e + .22, .62, z + .28, T.turq1); H.box(x + e - .26, 0, z - .32, x + e + .26, .10, z + .32, T.black1); W = H.wall(x + e, 0, z + .28, 0); W.panel(-7, 6, 7, 23, [(1, 1, T.creme1), (1, 0, None), (1, 1, T.gold1)])
    for s, r in ((1, 0), (-1, 180)): W = H.wall(x, 0, z + s * d / 2, r); W.cells(-60, 27, 0, 60, 31, 1, T.creme1); W.cells(-60, 28, 1, 60, 30, 2, T.coral1)


def photobooth(R, T, x, z, w=1.9, d=.95, h=2.05):
    """a booth against the west wall, a curtain before half of it, four faces nobody meant to make"""
    H = R.hall; x0, x1, z0, z1 = x - d / 2, x + d / 2, z - w / 2, z + w / 2; H.box(x0, 0, z0, x1, h, z1, T.turq1); H.box(x0, 0, z0, x1 + .02, .10, z1, T.black1); f = H.wall(x1, 0, z, 90); n = q_(w / 2); f.cells(-6, 5, -26, n - 6, q_(1.80), 0, None); f.cells(-6, 5, -27, n - 6, q_(1.80), -26, T.creme1); f.cells(-2, 5, -20, 14, 19, -6, T.coral1)
    for u in range(6, n - 7): e = int(1.5 + 1.5 * math.sin(u * 1.1)); f.cells(u, 12, -5 + e, u + 1, q_(1.78), -3 + e, T.pinky1)
    f.cells(-7, q_(1.80), 0, n - 5, q_(1.80) + 2, 2, T.gold1); f.frame(-n, 4, n, q_(1.86), 1, 2, T.chrome_1); f.panel(-n + 5, 28, -10, 68, [(1, 1, T.gold1), (None, 1, T.creme1)]); tone = (T.pearl1, T.cane1, T.pearl1, T.cane1)
    for i in range(4): a, b = -n + 8 + (i % 2) * 11, 30 + (i // 2) * 19; f.cells(a, b, 1, a + 9, b + 16, 2, (T.turq1, T.pinky1, T.duck1, T.coral1)[i]); f.cells(a + 2, b + 6, 2, a + 7, b + 12, 3, tone[i]); f.cells(a + 2, b + 11, 2, a + 7, b + 13, 3, (T.black1, T.lava1, T.tikiwood1, T.duck1)[i]); [f.cells(a + q, b + 9, 3, a + q + 1, b + 10, 4, T.black1) for q in (3, 5)]; f.cells(a + 3, b + 7, 3, a + 6, b + 8, 4, T.coral1); f.cells(a + 1, b, 2, a + 8, b + 6, 3, (T.coral1, T.turq1, T.black1, T.pinky1)[i])
    f.cells(-n, q_(1.86), 0, n, q_(h) + 6, 3, T.creme1); f.frame(-n, q_(1.86), n, q_(h) + 6, 1, 4, T.gold1); words(R, 'Photos', x1 + .085, 2.035, z, 90, .20, .02, 'neon', wide=1.5, tone=(1., .36, .42)); g = H.wall(x, 0, z1, 0); g.panel(-q_(d / 2) + 3, 8, q_(d / 2) - 3, 70, [(1, 1, T.creme1), (2, 0, None), (1, 1, T.gold1)]); R.lamp('area', at=(x + .1, 1.75, z + .4), power=2.0, size=(.4, .7), color=WARM); R.lamp('area', at=(x1 + .25, 2.05, z), to=(1, -.6, 0), power=1.0, size=(.1, 1.6), color=PINK)


def popcorn(R, T, x, z):
    """a red cart on two gold wheels, its glass box full, a striped roof; nothing in it is thinner than 5 cm"""
    H = R.hall; g5 = lambda v: math.floor(v / .05 + .5) * .05; x, z = g5(x), g5(z); G, C, K = T.gold1, T.coral1, T.creme1; H.box(x - .35, .25, z - .25, x + .35, .80, z + .25, C); H.box(x - .40, .80, z - .30, x + .40, .85, z + .30, G); H.box(x - .35, .25, z + .25, x + .35, .30, z + .30, G); H.box(x - .30, .40, z + .25, x + .30, .70, z + .275, K); H.box(x - .275, .425, z + .275, x + .275, .675, z + .3, C)
    for s in (-1, 1):      # wheels at both ends, across the way of the cart
        a, b = sorted((x + s * .35, x + s * .45)); H.shape_(a, 0, z - .25, b, .45, z + .25, G, lambda X, Y, Z: np.hypot(Y - .225, Z - z) < .225); H.shape_(*sorted((x + s * .40, x + s * .45))[:1], 0, z - .25, max(x + s * .40, x + s * .45), .45, z + .25, C, lambda X, Y, Z: (np.hypot(Y - .225, Z - z) < .165) & (np.hypot(Y - .225, Z - z) > .055))
    for e in (-1, 1): H.box(x - .35, 0, z + e * .2 - .025, x - .30, .25, z + e * .2 + .025, T.black1); H.box(x + .30, 0, z + e * .2 - .025, x + .35, .25, z + e * .2 + .025, T.black1)
    H.shape_(x - .30, .85, z - .20, x + .30, 1.25, z + .20, T.popc1, lambda X, Y, Z: Y < 1.20 - 1.1 * ((X - x) ** 2 + (Z - z) ** 2) + .05 * dice(np.floor(X / .05).astype(int), 0, np.floor(Z / .05).astype(int), 5)); [H.box(x + min(a, a + .05 * -np.sign(a)), .85, z + min(b, b + .05 * -np.sign(b)), x + max(a, a + .05 * -np.sign(a)), 1.50, z + max(b, b + .05 * -np.sign(b)), G) for a in (-.35, .35) for b in (-.25, .25)]
    for i in range(9): a = x - .45 + .10 * i; L = (C, K)[i % 2]; H.box(a, 1.50, z - .35, a + .10, 1.60, z + .35, L); H.box(a, 1.40, z + .30, a + .10, 1.50, z + .35, L); H.box(a, 1.60, z - .20, a + .10, 1.65, z + .20, L)
    H.box(x - .15, 1.65, z - .05, x + .15, 1.70, z + .05, G); words(R, 'Popcorn', x, .505, z + .302, 0, .12, .01, 'neon_soft', wide=.50, tone=(1., .85, .45)); R.lamp('area', at=(x, 1.46, z), power=1.1, size=(.5, .4), color=WARM)


def darts(R, T, w, u, v):
    """a cabinet with a board of darts, chalk to both sides"""
    H = R.hall; a, b = q_(u), q_(v); w.cells(a - 24, b - 16, 0, a + 24, b + 16, 3, T.tikiwood1); w.frame(a - 24, b - 16, a + 24, b + 16, 1, 4, T.gold1); [w.cells(p, b - 13, 3, p + 9, b + 13, 4, T.black1) for p in (a - 22, a + 13)]; s = 26; I, J = orn.mids(s, s); r, t = np.hypot(I - s / 2, J - s / 2), np.arctan2(I - s / 2, J - s / 2); q = np.mod(np.floor(t / TAU_ * 20 + .5), 2) == 0; D = np.where(r < 12.6, np.where(q, 1, 2), 0); m = ((r > 10) & (r < 11.4)) | ((r > 5.6) & (r < 7)); D[m] = np.where(q, 3, 4)[m]; D[r < 2.2] = 4; D[r < 1.0] = 3; ids = np.array([0, T.black1.ids()[0], T.creme1.ids()[0], T.coral1.ids()[0], T.turq1.ids()[0]], np.uint16)[D]; w.stamp(ids[:, :, None], a - s // 2, b - s // 2, 3)
    for x, y in ((3, 2), (-4, 6), (1, -5)): w.cells(a + x, b + y, 4, a + x + 1, b + y + 1, 8, T.chrome_1); w.cells(a + x - 1, b + y - 1, 7, a + x + 2, b + y + 2, 9, T.duck1)
    [w.cells(a + p, b - 9 + 5 * i, 4, a + p + 2 + (i * 7 + (p > 0) * 3) % 4, b - 8 + 5 * i, 5, T.creme1) for p in (-20, 15) for i in range(4)]


FACES = (('Kevin', 0), ('Kevin', 1), ('Also Kevin', 2), ('The Parrot', 3), ('Dart Dave', 4), ('Table 9', 5), ("Kevin's Mum", 6), ('You?', 7))
def banned(R, T, x, z):
    """eight frames, each drawn with a few cubes, on the west wall; x, z: its middle on the wall"""
    H = R.hall; w = H.wall(x, 0, z, 90); back = [T.turq1, T.coral1, T.duck1, T.pinky1]; w.cells(-62, q_(2.42), 4, 62, q_(2.42) + 14, 6, T.burgundy1); w.frame(-62, q_(2.42), 62, q_(2.42) + 14, 1, 7, T.gold1); words(R, 'Banned for life', x + .185, 2.595, z, 90, .22, .012, 'neon_soft', wide=2.7, tone=(1., .82, .5))
    for i, (n, k) in enumerate(FACES):
        u, v = -58 + (i % 4) * 30, q_(1.76) if i < 4 else q_(1.10); w.cells(u, v, 3, u + 26, v + 24, 5, T.gold1 if i % 3 == 0 else T.ebony1); w.cells(u + 2, v + 2, 4, u + 24, v + 22, 5, T.creme1); w.cells(u + 3, v + 7, 5, u + 23, v + 21, 6, back[k % 4]); c = u + 13; skin, hair = (T.pearl1, T.tikiwood1) if k not in (3,) else (T.jade1, T.jade1)
        if k == 5: w.cells(c - 8, v + 13, 6, c + 8, v + 15, 7, T.tikiwood1); [w.cells(c + p, v + 7, 6, c + p + 2, v + 13, 7, T.tikiwood1) for p in (-7, 5)]
        elif k == 7: [w.cells(c + p, v + y, 6, c + p + a, v + y + b, 7, T.burgundy1) for p, y, a, b in ((-3, 17, 6, 2), (2, 14, 2, 3), (-1, 11, 3, 3), (-1, 8, 2, 2))]
        else:
            w.cells(c - 6, v + 7, 6, c + 6, v + 10, 7, (T.deep1, T.deep1, T.deep1, T.jade1, T.burgundy1, T.deep1, T.pinky1)[k]); w.cells(c - 4, v + 10, 6, c + 4, v + 17, 7, skin); w.cells(c - 4, v + 16, 6, c + 4, v + 19, 7, (T.tikiwood1, T.tikiwood1, T.black1, T.coral1, T.duck1, T.black1, T.creme1)[k]); [w.cells(c + p, v + 14, 7, c + p + 1, v + 15, 8, T.black1) for p in (-3, 2)]
            w.cells(c - 1, v + 11, 7, c + 2, v + 12, 8, T.coral1)
            if k == 1: w.cells(c - 3, v + 12, 7, c + 3, v + 13, 8, T.tikiwood1)
            if k == 2: w.cells(c - 6, v + 17, 6, c + 6, v + 18, 8, T.black1)
            if k == 3: w.cells(c - 1, v + 11, 7, c + 1, v + 14, 9, T.duck1)
        words(R, n, x + .165, (v + 4.4) * CELL, z - (u + 13) * CELL, 90, .075, .006, 'enamel', wide=.48, tone=(.12, .03, .04))
        if k < 5 or k == 6: w.cells(u + 4, v + 8, 8, u + 22, v + 9, 9, T.rose_glow1)
    R.lamp('area', at=(x + .55, 2.75, z), to=(-.7, -.9, 0), power=2.2, size=(.05, 3.0), color=WARM)


MORE = dict(
    cherries=[('green', [(-.18, -.10), (-.06, .22), (.12, .46)]), ('green', [(.20, -.06), (.18, .22), (.12, .46)]), ('green', [(.12, .46), (.30, .52), (.40, .40), (.12, .46)]), ('coral', arc(-.22, -.26, .17, .17, 0, 360)), ('coral', arc(.22, -.22, .17, .17, 0, 360)), ('ivory', arc(-.24, -.24, .08, .08, 90, 180, 8))],
    rocket=[('aqua', [(-.14, -.26), (-.16, .10), (0, .56), (.16, .10), (.14, -.26), (-.14, -.26)]), ('coral', [(-.15, -.06), (-.32, -.34), (-.14, -.26)]), ('coral', [(.15, -.06), (.32, -.34), (.14, -.26)]), ('ivory', arc(0, .12, .07, .07, 0, 360, 16)), ('gold', [(-.08, -.30), (0, -.58), (.08, -.30)])],
    martini=[('aqua', [(-.32, .34), (.32, .34), (0, -.04), (-.32, .34)]), ('aqua', [(0, -.04), (0, -.44)]), ('aqua', [(-.18, -.44), (.18, -.44)]), ('green', arc(.04, .22, .06, .06, 0, 360, 12)), ('coral', [(-.12, .08), (.24, .56)])],
    pineapple=[('gold', arc(0, -.14, .24, .34, 0, 360)), ('gold', [(-.20, .04), (.18, -.34)]), ('gold', [(.20, .04), (-.18, -.34)]), ('green', [(0, .20), (-.24, .44)]), ('green', [(0, .20), (0, .56)]), ('green', [(0, .20), (.24, .44)]), ('green', [(-.12, .20), (-.32, .28)]), ('green', [(.12, .20), (.32, .28)])],
    star=[('gold', [(.46 * (1 if i % 2 == 0 else .42) * math.sin(i * math.pi / 5), .46 * (1 if i % 2 == 0 else .42) * math.cos(i * math.pi / 5)) for i in range(11)]), ('pink', arc(0, 0, .58, .58, 0, 360, 48))],
    eightball=[('ivory', arc(0, 0, .42, .42, 0, 360, 48)), ('aqua', arc(0, .10, .10, .10, 0, 360, 16)), ('aqua', arc(0, -.13, .13, .13, 0, 360, 16)), ('coral', arc(0, 0, .50, .50, 20, 160, 24))], flamingo=SIGNS['flamingo'], palm=SIGNS['palm'])


def floorplan(n, m, where):
    """numbers for the dance floor (0 turquoise 1 cream 2 rose star) and, outside it, deep terrazzo with atomic stars (3 deep 4 gold 5 cream 6 turquoise)"""
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); e = np.zeros((n, m)); e[:] = 0; F = np.full((n, m), 3); s = 60; u, v = np.mod(i + (j // s) * (s // 2), s) - s / 2 + .5, np.mod(j, s) - s / 2 + .5; r, a = np.hypot(u, v), np.arctan2(u, v); k = np.floor(a / TAU_ * 8 + .5); long = np.where(np.mod(k, 2) == 0, 11, 6); F[(np.abs(r * np.sin(a - k * TAU_ / 8)) < 1.0) & (r < long)] = 4; F[r < 2.4] = 5; F[np.mod((i + (j // s) * (s // 2)) // s + j // s, 2) == 1] = 3
    q = 16; D = (i // q + j // q) % 2; t = star5(np.mod(i, q) - q / 2 + .5, np.mod(j, q) - q / 2 + .5, 5.2); C = np.where(D == 0, np.where(t & ((i // q) % 2 == 0), 2, 0), 1); return np.where(where, C, F)


def fairy(R, T, a, b, sag=.45, step=.42, power=.14):
    """a string of small warm bulbs from a to b"""
    H = R.hall; L = math.dist(a, b); f = lambda u: tuple(a[i] + (b[i] - a[i]) * u - (sag * 4 * u * (1 - u) if i == 1 else 0) for i in range(3)); dots(H, [f(u) for u in np.linspace(0, 1, int(L / .012))], T.ebony1); n = int(L / step)
    for i in range(n):
        x, y, z = f((i + .5) / n); H.box(x - .0125, y - .05, z - .0125, x + .0125, y - .025, z + .0125, T.gold1); H.box(x - .025, y - .10, z - .025, x + .025, y - .05, z + .025, T.bulb1)
        if i % 4 == 2: R.lamp('point', at=(x, y - .17, z), power=power * 4, radius=.05, color=COVE)


def surfboard(H, T, w, u, v, long=1.9, wide=.24, body=None, stripe=None, d=3):
    """a board hung upright on the bamboo"""
    n, m = q_(wide), q_(long / 2); i, j = np.meshgrid(np.arange(-n, n), np.arange(-m, m), indexing='ij'); t = (j + .5) / m; k = np.sqrt(np.clip(1 - np.abs(t) ** np.where(t > 0, 2.2, 3.4), 0, 1)) * n; B = np.zeros((2 * n, 2 * m, 2), np.uint16); a = np.abs(i + .5); C, F = (body or T.creme1).ids()[0], (stripe or T.coral1).ids()[0]; B[a < k] = C; B[(a < k) & ((np.abs(t - .35) < .05) | (np.abs(t - .22) < .02) | (a < 1))] = F; B[(a < k) & (a > k - 1.2)] = T.turq1.ids()[0]; w.stamp(B, q_(u) - n, q_(v) - m, d)


# ── over the open front, on the walls, in the floor ──
def bamboofront(R, T, x0, x1, y, top):
    """over the open front, seen by whoever stands near it: a hem of cream and gold, a row of bulbs, canes of bamboo between two ropes, a wave above. In cubes, on the board of overfront()"""
    H = R.hall; W = overfront(R, x0, x1, y, top, T.deep); L = q_(x1 - x0); a, b = q_(y - .25) // 2 * 2, q_(top); W.cells(0, a, 0, L, a + 4, 4, T.creme1); W.cells(0, a + 4, 0, L, a + 6, 4, T.line1); W.cells(0, a + 6, 0, L, a + 14, 2, T.black1); [W.cells(u, a + 8, 2, u + 4, a + 12, 4, T.bulb1) for u in range(6, L - 6, 16)]; W.cells(0, a + 14, 0, L, a + 16, 4, T.line1); c = min(b - 2, a + 48)
    for u in range(0, L, 6): W.cells(u, a + 16, 0, min(u + 5, L), c, 2, T.cane1)
    for v in (a + 20, c - 6): W.cells(0, v, 2, L, v + 4, 4, T.tikiwood1)
    for u in range(0, L, 2):
        v = (a + 31 + round(4 * math.sin(u * .11))) // 2 * 2; W.cells(u, v, 2, u + 2, v + 4, 4, T.turq1); W.cells(u, v + 4, 2, u + 2, v + 6, 4, T.creme1)
    [R.lamp('area', at=(x, y - .1, 27.88), to=(0, 1, -.75), power=2.6, size=(5.0, .06), color=WARM) for x in np.linspace(x0, x1, 7)[1::2]]


def framed(H, w, u, v, n=2):
    """a frame of gold n cells wide round the dark board of a neon drawing (1.3 x 1.24 m) and on the grid of 5 cm, so that the far cubes keep it whole"""
    T = H.pub_; a, b = q_(u) // 2 * 2, q_(v) // 2 * 2; w.frame(q_(u) - 26, q_(v) - 25, q_(u) + 26, q_(v) + 25, 1, 2, T.ebony1); w.frame(a - 28, b - 26, a + 28, b + 26, n, 4, T.line1)


def poster(H, T, w, u, v, kind, nu=36, nv=48):
    """a framed picture on the wall in squares of 2.5 cm: 'isle' a volcano by moonlight, 'wave' a breaker before the sun, 'toast' a coconut with straws"""
    i, j = np.meshgrid((np.arange(nu) + .5) / nu, (np.arange(nv) + .5) / nv, indexing='ij'); T.inks = getattr(T, 'inks', None) or [H.look([c], rough=.55, vary=.03, grain=1) for c in (0x123a56, 0x1c6e8a, 0x46b2b4, 0xf4e6c4, 0xff9a4a, 0xf0543c, 0xffd05a, 0x2a1a24, 0x3f8a46, 0x8a4a2a)]; asp = nv / nu; c = np.zeros((nu, nv), int)
    if kind == 'isle':
        c[:] = np.where(j > .72, 0, np.where(j > .5, 1, 2)); c[np.hypot(i - .74, (j - .82) * asp) < .13] = 3; h = .30 + .42 * np.clip(1 - np.abs(i - .44) / .46, 0, 1) ** 1.5; m = (j < h) & (j > .28); c[m] = 7; c[m & (np.abs(i - .44 - .05 * np.sin(j * 22)) < .035 + .03 * (.7 - j))] = 5; c[(np.hypot(i - .44, (j - .70) * asp) < .10)] = 4; c[np.hypot(i - .44, (j - .70) * asp) < .05] = 6
        c[j <= .28] = 1; c[(j <= .28) & (np.abs(np.mod(j * 18 + np.sin(i * 12) * .3, 1) - .5) < .14)] = 2; c[(np.abs(i - .13 - .10 * (j - .2)) < .022) & (j > .18) & (j < .60)] = 9; [c.__setitem__((np.abs(j - .60 + ((i - .17) * s) ** 2 * 3.4 - k * (i - .17) * s) < .025) & ((i - .17) * s > 0) & ((i - .17) * s < .22), 8) for s in (-1, 1) for k in (.5, -.1)]
    elif kind == 'wave':
        c[:] = np.where(j > .78, 4, np.where(j > .58, 6, 3)); r = np.hypot(i - .62, (j - .66) * asp); c[r < .27] = 5; c[(r < .27) & (np.abs(np.mod(j * 14, 1) - .5) < .14) & (j < .66)] = 6; crest = .34 + .30 * np.exp(-((i - .26) / .20) ** 2); c[j < crest] = 1; c[(j < crest) & (j > crest - .045)] = 3; c[(j < crest - .10) & (np.abs(np.mod(j * 9 - 1.4 * np.sin(i * 5), 1) - .5) < .16)] = 2; q = np.hypot(i - .50, (j - .47) * asp); c[(q < .19) & (q > .14) & (i > .36) & (j > .40)] = 3; c[(j < .12)] = 0; c[(j < .12) & (np.abs(np.mod(i * 9, 1) - .5) < .2) & (np.abs(j - .06) < .02)] = 2
    else:
        c[:] = 5; ray = np.mod(np.arctan2(i - .5, (j - .42) * asp) / (2 * math.pi) * 18, 1) < .5; c[ray] = 4; r = np.hypot((i - .5) / .30, (j - .34) * asp / .27); c[r < 1] = 9; c[(r < 1) & (j > .42)] = 3; c[(r < .86) & (j > .42) & (j < .47)] = 2; c[(np.abs(i - .5 - (j - .4) * .45) < .020) & (j > .44) & (j < .80)] = 3; c[(np.abs(i - .46 + (j - .4) * .30) < .020) & (j > .44) & (j < .74)] = 2; c[np.hypot(i - .30, (j - .56) * asp) < .10] = 6; c[np.hypot(i - .30, (j - .56) * asp) < .035] = 5; c[(np.abs(i - .5) < .4) & (j > .86) & (j < .94)] = 3; c[(np.abs(i - .5) < .34) & (j > .88) & (j < .92)] = 0
    ids = np.array([t.ids()[0] for t in T.inks], np.uint16)[c]; a, b = q_(u) // 2 * 2 - nu // 2, q_(v) // 2 * 2 - nv // 2; w.cells(a - 4, b - 4, 3, a + nu + 4, b + nv + 4, 6, T.ebony1); w.frame(a - 4, b - 4, a + nu + 4, b + nv + 4, 2, 8, T.line1); w.stamp(ids[:, :, None], a, b, 6)
