"""The members' club upstairs in cubes: carved teak and oxblood, cusped arches from the palaces of the Mughals and star lattices from Fez, woven hangings, pierced lanterns of brass and coloured glass, a hearth.
Sizes in metres unless it says cells. `T = raj(H)` holds the looks of cubes_salon and those of this file. A name that begins with a capital R as first argument also places lamps, letters or things in the room."""
import math
import numpy as np
import carpets
import ornament as orn
from scipy.ndimage import distance_transform_edt as far
from cubes_salon import *
from cubes_book import limb
from cubes_hotel import pave, wool, s5

EMBER, SPICE = (1, .56, .26), (1, .74, .46); q2 = lambda m: q_(m) // 2 * 2
WEAVE = (0x5a1420, 0x8c2a24, 0x173648, 0xc8923e, 0xe8d6ae, 0x2e6a5e, 0xb8562e, 0x24141a)      # 0 madder 1 brick 2 indigo 3 gold 4 cream 5 sea 6 saffron 7 near black


def raj(H):
    T = salon(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    grain = lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .5, j * .05, k * .5, 61) + .5 * noise(i * 1.7, j * .3, k * 1.7, 62), 0, 2.99) // 1
    one('teak', [0x4a2413, 0x5a2e18, 0x6b3a20], grain, rough=.45, vary=.06, coat=.3); one('teakdark', [0x2a130b, 0x331810], grain, rough=.5, vary=.05, coat=.25); one('teaklight', [0x8a4f28, 0x9a5b30], grain, rough=.42, vary=.06, coat=.35); one('oxblood', [0x5c1218, 0x661820], rough=.7, vary=.05); one('soot', [0x1a1110], rough=.95, vary=.1); one('jewel', [0x2a0f22], rough=.6, vary=.05)
    T.stencil = (T.oxblood1, L([0xa8702c], rough=.4, metal=1, vary=.08, tilt=.4, grain=1)); T.weave = [L([c], rough=.95, vary=.12, grain=1) for c in WEAVE]; T.ember = L([0xff5a1c, 0xffa040, 0xc8300e], speck([2, 1, 2], 5, 2), grain=1, rough=.8, glow=2.6, vary=.1); T.flame = L([0xffc864], grain=1, rough=.4, glow=6, vary=0); T.wax = L([0xf4e6c4], grain=1, rough=.6, glow=.35, vary=.02)
    T.glassy = {n: L(c, speck([1, 1], 6, 3), grain=1, rough=.3, glow=g, vary=.05) for n, c, g in (('amber', [0xffa840, 0xffbc5c], 2.4), ('ruby', [0xf0402c, 0xff5c3c], 1.9), ('rose', [0xff8a58, 0xffa070], 2.1), ('sea', [0x4fd0b0, 0x70e0c4], 1.5))}
    T.net = L([0x5a2e18], rough=.45, vary=.05, grain=1, wins=1); T.netlight = L([0x9a5b30], rough=.42, vary=.05, grain=1, wins=1); one('vermil', [0x9c2a1c, 0xa83222], rough=.45, vary=.05, coat=.4); T.darkiron = L([0x2a211c], rough=.5, vary=.05, grain=1); T.silver = L([0xc9b8a4], rough=.12, metal=1, vary=.02, grain=1); one('nero', [0x16120f, 0x1d1713, 0x261d18, 0x5a4630], veins(44, .014, 7, slab=20), rough=.08, vary=.05, tilt=.05); T.gilded = L([0xd69a40, 0xc88c34, 0xe2aa50], speck([3, 2, 1], 17, 3), rough=.34, metal=.85, vary=.05, tilt=.2, grain=1); T.saffron = L([0xb8561c], rough=.55, vary=.06, grain=1); T.curls = L([0x2c4a66], rough=.5, vary=.08, grain=1); T.marigold = L([0xf08a1c, 0xf4b030], speck([1, 1], 4), rough=.8, vary=.1, grain=1); return T


# ── drawings, in cells ──
def cusped(n, m, a, spring, point=.55, lobes=4, bite=.10):
    """an arch with scalloped edges -> mask [n][m] of the opening, a: half its width, spring: where it begins to bend; all in cells"""
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); u = np.abs(i + .5 - n / 2); v = j + .5 - spring; c = a * point; r = np.hypot(u + c, np.maximum(v, 0)); top = math.sqrt((a + c) ** 2 - c * c); t = np.arctan2(np.maximum(v, 0), u + c) / math.atan2(top, c); s = np.mod(t * lobes, 1); R = (a + c) * (1 - bite * .55) + (a + c) * bite * (np.sin(np.pi * s) ** .55 - .45); R = np.where(t > 1 - .5 / lobes, (a + c) * (1 + bite * .15), R); return np.where(v < 0, u < a, r < R)


def khatam(w, h, P=20, off=(0, 0)):
    """a lattice of eight-pointed stars and crosses: True where a bar runs"""
    i, j = np.meshgrid(np.arange(w) + off[0], np.arange(h) + off[1], indexing='ij'); x, y = np.abs(np.mod(i, P) - P / 2 + .5), np.abs(np.mod(j, P) - P / 2 + .5); s = np.minimum(np.maximum(x, y), (x + y) / math.sqrt(2)); r = P * .34; return (np.abs(s - r) < .62) | ((np.minimum(x, y) < .6) & (np.maximum(x, y) > r + 1)) | (np.abs(np.maximum(x, y) - P / 2) < .6) * 0 > 0


def mandala(n, tones=(7, 0, 3, 2, 4, 6, 5)):
    """a round of petals within petals, n cells wide -> -1 outside, else numbers of WEAVE"""
    i, j = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); x, y = i + .5 - n / 2, j + .5 - n / 2; r = np.hypot(x, y) / (n / 2); a = np.arctan2(y, x) / TAU_; out = np.full((n, n), -1); k, m, g, b, w, s, e = tones; px = 2 / n
    out[r < 1] = k
    for lo, hi, petals, fill, rim, core in ((.70, .98, 24, m, g, s), (.44, .74, 16, b, g, w), (.20, .47, 8, m, g, e), (0, .22, 8, s, w, g)):
        out[r < hi - .02 if lo else r < hi] = np.where(out[r < hi - .02 if lo else r < hi] < 0, -1, k) if lo else k; t = np.abs(np.mod(a * petals, 1) - .5) * 2; u = np.clip((r - lo) / (hi - lo), 0, 1); wide = np.sin(np.pi * np.clip(.12 + .88 * u, 0, 1)) ** .6; q = (r > lo) & (r < hi) & (t < wide); out[q] = rim; ed = np.minimum((wide - t) / petals * np.pi * r, (hi - r)) / px; out[q & (ed > 1.1)] = fill; out[q & (ed > 3.2)] = core; ed2 = np.abs(r - lo) / px; out[(ed2 < .8) & (r < 1)] = g
    out[(r > .965) & (r < 1)] = g; return out


def hanging(w, h, kind=0, seed=1):
    """a woven hanging with a border of teeth -> numbers of WEAVE [w][h], h upwards. kind: 0 a wheel of petals, 1 a tree with birds, 2 rows of paisley"""
    i, j = np.meshgrid(np.arange(w), np.arange(h), indexing='ij'); g0 = (2, 0, 5, 7)[seed % 4]; out = np.full((w, h), g0); b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, h - 1 - j)); inn = b >= 9; alt = 1 if g0 != 0 else 2
    dotty = (np.mod(i + j, 8) == 0) & (np.mod(i - j, 8) == 0); out[dotty] = 3 if g0 == 7 else alt
    if kind == 0:
        n = min(w - 20, h - 20) // 2 * 2; M = mandala(n, (7, 0 if g0 != 0 else 2, 3, 2 if g0 != 2 else 1, 4, 6, 5)); a, c = (w - n) // 2, (h - n) // 2; s = out[a:a + n, c:c + n]; s[M >= 0] = M[M >= 0]
        if h - n > 40:
            for y0 in (c - 1, c + n + 1): pass
            for sy in (0, 1): q = hanging_leaf(w - 20, (h - n) // 2 - 12, up=sy); y0 = 10 if sy == 0 else c + n + 2; s = out[10:10 + q.shape[0], y0:y0 + q.shape[1]]; s[q[:, :s.shape[1]] >= 0] = q[:, :s.shape[1]][q[:, :s.shape[1]] >= 0]
    elif kind == 1:
        rng = np.random.default_rng(seed); c = w / 2; trunk = [(c, 9), (c + 2, h * .25), (c - 2, h * .45), (c, h * .62)]; out[orn.curve(trunk, w, h, 5, 2.4)] = 6
        for k in range(9): s = 1 if k % 2 else -1; y0 = h * (.28 + .055 * k); L = w * (.36 - .018 * k); pts = [(c, y0), (c + s * L * .5, y0 + h * .05), (c + s * L, y0 + h * .035)]; out[orn.curve(pts, w, h, 2.2, 1)] = 6; [leaf_(out, c + s * L * t, y0 + h * (.05 - .02 * abs(t - .5)) + d, 5 if (k + int(t * 10)) % 3 else 3, s, 4.6) for t in (.35, .6, .85) for d in (-4, 4)]; blossom(out, c + s * L, y0 + h * .04, 5.0, (4, 1, 3)[k % 3])
        blossom(out, c, h * .80, 8, 4); [leaf_(out, c + s * 9, h * .76 + 7 * k, 5, s, 5) for s in (-1, 1) for k in (0, 1)]; [bird(out, c + s * w * .26, h * .15, s) for s in (-1, 1)]; out[(j >= 9) & (j < 9 + 4 + 2 * np.sin(i * .5)) & inn] = 5
    else:
        P, Q = 26, 34; x = np.mod(i + (j // Q % 2) * P // 2, P) - P / 2 + .5; y = np.mod(j, Q) - Q / 2 + .5; f = np.where(j // Q % 2, -1, 1); c = 5.5; d = np.hypot((x * f + np.clip(y, 0, 99) * -.42 * 1.0) * (1 + np.clip(y, 0, 99) * .10), np.where(y > 0, y * .60, y)); T_ = out.copy()
        for r, t in ((10.5, 3), (9, 1 if g0 != 1 else 0), (6.6, 3), (5.4, 4), (3.2, 5), (1.6, 3)): T_[d < r] = t
        out[inn] = T_[inn]
    for lo, hi, t in ((0, 1, 7), (1, 2, 3), (2, 7, 0 if g0 != 0 else 2), (7, 8, 3), (8, 9, 7)): out[(b >= lo) & (b < hi)] = t
    run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, h - 1 - j), j, i); m = np.abs(np.mod(run, 8) - 4); out[(b >= 2) & (b < 7) & (m < (b - 1.5) * .8)] = 4; out[(b >= 2) & (b < 7) & (m < (b - 4) * .8)] = 6; return out


def hanging_leaf(w, h, up=0):
    i, j = np.meshgrid(np.arange(w), np.arange(max(1, h)), indexing='ij'); out = np.full(i.shape, -1); n = max(1, w // 22); u = np.mod(i / w * n, 1) - .5; r = np.hypot(u * w / n, j - h / 2); a = np.arctan2(j - h / 2, u * w / n) / TAU_; R = min(9.5, h / 2 - 1); p = R * (.72 + .28 * np.cos(a * TAU_ * 8)); out[r < p] = 3; out[r < p - 1.3] = 6; out[r < R * .45] = 4; out[r < R * .22] = 0; return out


def blossom(out, x, y, r, c):
    i, j = np.meshgrid(np.arange(out.shape[0]), np.arange(out.shape[1]), indexing='ij'); d = np.hypot(i + .5 - x, j + .5 - y); a = np.arctan2(j + .5 - y, i + .5 - x); p = r * (.70 + .30 * np.abs(np.cos(a * 3))); out[d < p + 1] = 3; out[d < p] = c; out[d < r * .38] = 6; out[d < r * .18] = 7


def leaf_(out, x, y, c, s, r):
    i, j = np.meshgrid(np.arange(out.shape[0]), np.arange(out.shape[1]), indexing='ij'); u, v = (i + .5 - x) * s, j + .5 - y; q = u * .8 + v * .6; p = -u * .6 + v * .8; out[(np.abs(q) < r) & (np.abs(p) < r * .42 * np.cos(q / r * 1.5))] = c


def bird(out, x, y, s):
    """a peacock, its train hanging behind it"""
    i, j = np.meshgrid(np.arange(out.shape[0]), np.arange(out.shape[1]), indexing='ij'); u, v = (i + .5 - x) * -s, j + .5 - y; t = np.clip((u + 4) / 16, 0, 1); out[(u > -4) & (u < 12) & (np.abs(v + 1 - u * .1) < 1.8 + 2.4 * t)] = 5; out[(np.abs(u - 8) < 1.2) & (np.abs(v + .2) < 1.2)] = 3; out[(np.abs(u - 4) < 1) & (np.abs(v + .5) < 1)] = 3; out[(u / 5.2) ** 2 + ((v - 1) / 3.4) ** 2 < 1] = 2 if out[0, 0] != 2 else 4; out[(np.abs(u + 4.5 + v * .1) < 1.4) & (v > 1) & (v < 9)] = 5; out[np.hypot(u + 5.4, v - 9.5) < 2] = 4; out[(u < -7) & (u > -9.5) & (np.abs(v - 9.3) < .8)] = 3; out[(np.abs(u) < .8) & (v < -1.5) & (v > -5)] = 3


# ── walls ──
def carved(H, T, w, a, b, v0, v1, P=20, d=1, ground=None, bar=None):
    """a panel of stars and crosses cut in teak, between cells a, b and v0, v1"""
    if b - a < 6: return
    n, m = b - a, v1 - v0; K = khatam(n, m, P, ((P - n % P) // 2 if n % P else 0, (P - m % P) // 2 if m % P else 0)); B = np.zeros((n, m, 1), np.uint16); B[K, 0] = (bar or T.teaklight1).ids()[0]; w.cells(a, v0, d - 1, b, v1, d, ground or T.teakdark1); w.stamp(B, a, v0, d)


def rajwall(R, T, w, u0, u1, h, plan_, dado=.95, top=3.55, lit=.5):
    """a stretch of wall: carved dado, then bays between slim posts, by turns a hanging (0, 1, 2: its kind) or a lattice before lamplight ('j'), each under a cusped arch; over them a frieze of small lit arches"""
    H = R.hall; a, b = q2(u0), q2(u1); G = T.line1; f, t, v = q2(dado), q2(top), q2(h)
    if b - a < 8: return
    w.cells(a, 0, 0, b, 6, 4, T.teakdark1); w.cells(a, 6, 0, b, 7, 4, G); w.cells(a, 7, 0, b, f, 2, T.teak1); w.cells(a, f - 3, 0, b, f, 5, T.teak1); w.cells(a, f, 0, b, f + 1, 4, G); w.cells(a, f + 1, -1, b, t, 0, T.oxblood, 'full'); n = len(plan_)
    for k, kind in enumerate(plan_):
        p, q = a + (b - a) * k // n // 2 * 2, a + (b - a) * (k + 1) // n // 2 * 2; carved(H, T, w, p + 6, q - 6, 11, f - 6, 16, 3); w.frame(p + 4, 9, q - 4, f - 4, 2, 4, T.teak1); wide = (q - p) * CELL; N, M = q - p, t - f - 1; O = cusped(N, M, N / 2 - 9, M - int((N / 2 - 9) * 1.05) - 9)
        if kind == 'j':
            S = khatam(N, M, 16, ((16 - N % 16) // 2, 0)); B = np.zeros((N, M, 3), np.uint16); pap = np.array(T.paper1.ids())[(dice(*np.meshgrid(np.arange(N) // 2, np.arange(M) // 2, [0], indexing='ij'), 5)[:, :, 0] * len(T.paper1.ids())).astype(int)]; B[:, :, 0] = pap; B[:, :, 2][S] = T.net.ids()[0]; w.stamp(B, p, f + 1, 0); lit and R.lamp('area', at=tuple((w.cell((p + q) // 2, (f + t) // 2, 9) + H.lo) * CELL), to=tuple(float(x) for x in w.N), power=lit * 2.2, size=(wide * .7, 1.8), color=SPICE)
        elif kind is not None: F = hanging(N - 14, M - 12, kind, k * 3 + kind + int(u0)); ids = np.array([l.ids()[0] for l in T.weave], np.uint16)[F]; w.stamp(np.repeat(ids[:, :, None], 1, 2), p + 7, f + 7, 0)
        arch(H, T, w, p, f + 1, N, M, O, 4)
    for k in range(n + 1): c = min(max(a + (b - a) * k // n // 2 * 2, a + 3), b - 3); w.cells(c - 3, 7, 0, c + 3, t, 6, T.teak1); w.cells(c - 1, f + 4, 6, c + 1, t - 6, 7, G); w.cells(c - 4, f - 3, 0, c + 4, f + 3, 8, T.teak1); w.cells(c - 4, t - 5, 0, c + 4, t, 8, T.teak1); w.cells(c - 4, t - 6, 0, c + 4, t - 5, 8, G)
    # the frieze
    w.cells(a, t, 0, b, t + 3, 7, T.teak1); w.cells(a, t + 3, 0, b, t + 4, 7, G); m = v - t - 10; k = max(1, round((b - a) / 20)); w.cells(a, t + 4, 0, b, v - 6, 1, T.oxblood1)
    for e in range(k): p, q = a + round((b - a) * e / k), a + round((b - a) * (e + 1) / k); O = cusped(q - p, m, (q - p) / 2 - 2.5, m - (q - p) / 2 - 3, lobes=3); B = np.zeros((q - p, m, 3), np.uint16); B[~O] = T.teak1.ids()[1]; e % 4 == 1 and w.cells(p, t + 4, 0, q, v - 6, 1, T.paper1); X_, Y_ = np.meshgrid(np.arange(q - p) - (q - p) / 2 + .5, np.arange(m) - m * .42 + .5, indexing='ij'); r_ = np.hypot(X_, Y_); a_ = np.arctan2(Y_, X_); e % 4 != 1 and B[:, :, 0].__setitem__((r_ < 5.2 * (.6 + .4 * np.abs(np.cos(a_ * 3)))) & O, T.line1.ids()[0]); w.stamp(B, p, t + 4, 1)
    w.cells(a, v - 6, 0, b, v - 3, 6, T.teak1); w.cells(a, v - 4, 6, b, v - 3, 7, G); w.cells(a, v - 3, 0, b, v, 9, T.teakdark1); lit and R.lamp('area', at=tuple((w.cell((a + b) // 2, t + 10, 12) + H.lo) * CELL), to=(float(w.N[0]), .2, float(w.N[2])), power=lit * (b - a) * CELL * .8, size=((b - a) * CELL * .95, .3), color=SPICE)


def arch(H, T, w, u, v, n, m, O, deep, d=0, look=None):
    """teak round a cusped opening O (cells n by m) at u, v on a wall, gold along its edge, vines in its corners"""
    L = np.array((look or T.teak1).ids()); g = T.line1.ids()[0]; e = far(~O); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); base = L[(noise(i * .5, j * .06, 0 * i, 7) * 1.4 + 1.5).clip(0, len(L) - 1).astype(int)]; S = ~O; B = np.zeros((n, m, deep + 1), np.uint16); B[S] = 0
    for k in range(deep): B[:, :, k][S] = base[S]
    B[:, :, deep][S & (e >= 1.6) & (e < 2.7)] = g; b = np.minimum(np.minimum(i, n - 1 - i), m - 1 - j); C = S & (e > 4.2) & (b > 3); dark, light = T.teakdark1.ids()[0], T.teaklight1.ids()[0]; B[:, :, deep - 1][C] = dark
    for s in (0, 1): cx = 12 if s == 0 else n - 13; cy = m - 13; r = np.hypot(i - cx, j - cy); an = np.arctan2(j - cy, (i - cx) * (1 if s == 0 else -1)); curl = np.abs(np.mod(r / 5.4 - an / TAU_, 1) - .5) * 5.4; B[:, :, deep - 1][C & (curl < 1.0)] = light; p = 5.4 * (.68 + .32 * np.abs(np.cos(an * 3))); B[:, :, deep][C & (r < p)] = g; B[:, :, deep][C & (r < 1.8)] = light
    w.stamp(B, u, v, d)


def archwindow(R, T, w, u, wide, foot, h, d=-12, deep=10):
    """a window over the town under a cusped arch: a deep reveal, the arch in front, a thin bronze net in its head, a pane behind"""
    H = R.hall; n, m = q2(wide), q2(h); a, v0 = q_(u) - n // 2, q_(foot); w.cells(a, v0, d - 6, a + n, v0 + m, 0, None); O = cusped(n, m, n / 2 - 9, m - int((n / 2 - 9) * .92) - 9, point=.42, lobes=5); arch(H, T, w, a, v0, n, m, O, 4); w.cells(a - 2, v0 - 5, d - 6, a + n + 2, v0, 8, T.teak1); w.cells(a - 2, v0 - 1, 8, a + n + 2, v0, 9, T.line1)
    for x in (a + n // 3, a + n - n // 3): w.cells(x - 1, v0, d - 1, x + 1, v0 + m, d + 1, T.teakdark1)
    w.cells(a, v0 + m - q2(1.0), d - 1, a + n, v0 + m - q2(1.0) + 2, d + 1, T.teakdark1); o = (w.o + H.lo) * CELL; p = lambda x, y: o + w.U * x * CELL + w.N * d * CELL + np.array([0, y * CELL, 0]); R.add('city_glass', quad(p(a, v0), p(a + n, v0), p(a + n, v0 + m), p(a, v0 + m)), dens=0)


# ── lamps ──
def moorish(R, T, x, y, z, r, tone, top, power=.6, layer='always', n=8):
    """a pierced lantern of brass round coloured glass on a chain; y its middle"""
    H = R.hall; G, C = T.brass1, T.glassy[tone]; prof = lambda v: np.where(v > 0, np.sqrt(np.clip(1 - v ** 2, 0, 1)) ** .8, np.sqrt(np.clip(1 - np.abs(v) ** 1.6, 0, 1)) * (1 - .15 * np.abs(v))); h = r * 1.35
    def body(which):
        def inside(X, Y, Z):
            v = (Y - y) / h; q = np.hypot(X - x, Z - z); R0 = r * prof(np.clip(v, -1, 1)); a = np.arctan2(X - x, Z - z) / TAU_ * n; t = v * n * .42; k1 = np.abs(np.mod(a + t, 1) - .5); k2 = np.abs(np.mod(a - t, 1) - .5); net = (k1 < .13) | (k2 < .13) | (np.abs(np.abs(v) - .80) < .09) | (np.abs(v) > .93); on = (np.abs(v) < 1) & (q < R0); return on & (net if which else ~net)
        return inside
    lo, hi = (x - r - .05, y - h - .05, z - r - .05), (x + r + .05, y + h + .05, z + r + .05); H.shape_(*lo, *hi, C, body(0)); H.shape_(*lo, *hi, G, body(1)); drum(H, x, z, 0, max(.03, r * .32), y + h - .02, y + h + .06, G); ball(H, (x, y - h - .04, z), (.03, .05, .03), G); X, Z = round(x / CELL) * CELL, round(z / CELL) * CELL; H.box(X, y + h, Z, X + CELL, top, Z + CELL, T.brass1)
    power and R.lamp('point', layer=layer, at=(x, y - h - .12, z), power=power, radius=.10, color={'amber': SPICE, 'ruby': (1, .46, .30), 'rose': (1, .62, .42), 'sea': (.55, 1, .86)}[tone])


def cloud_(R, T, x, z, w, d, n, top, seed=0, low=2.75, high=3.7, tones=('amber', 'ruby', 'rose', 'amber', 'sea'), name='lanterns', power=2.2):
    """a cloud of lanterns, the large ones apart, one lamp for all"""
    g = np.random.default_rng(seed); at = []; k = 0
    with R.hall.group(name, cut=0, light=0):
        while len(at) < n and k < 900:
            k += 1; r = (.23, .16, .19, .14)[len(at) % 4]; X, Y, Z = x + g.uniform(-w / 2, w / 2), g.uniform(low, high), z + g.uniform(-d / 2, d / 2)
            if all(abs(X - a) > (r + b) * 1.15 or abs(Y - c) > (r + b) * 1.8 for a, c, b in at): at.append((X, Y, r)); moorish(R, T, X, Y, Z, r, tones[len(at) % len(tones)], top, 0)
    R.lamp('area', at=(x, low - .35, z), power=power, size=(w, d), color=SPICE); R.lamp('area', at=(x, high + .3, z), to=(0, 1, .01), power=power * .5, size=(w, d), color=SPICE)


def candelabra(R, T, x, z, h=1.5, name=None):
    """a tall iron branch with seven candles"""
    H = R.hall
    with H.group(name or f'branch{x:.0f}_{z:.0f}', cut=1, gives=1):
        I = T.darkiron; drum(H, x, z, 0, .19, 0, .05, I); drum(H, x, z, 0, .12, .05, .10, I); drum(H, x, z, 0, .035, .10, h - .25, I); [ball(H, (x, y, z), (.06, .05, .06), T.gold1) for y in (.45, .85)]
        for k in range(7):
            a = k * TAU_ / 6; X, Z = (x, z) if k == 6 else (x + .25 * math.sin(a), z + .25 * math.cos(a)); y = h - .10 if k == 6 else h - .28; k < 6 and dots(H, [(x + .25 * s * math.sin(a), h - .45 - .10 * math.sin(s * math.pi) + s * .17, z + .25 * s * math.cos(a)) for s in np.linspace(0, 1, 60)], I); drum(H, X, Z, 0, .05, y, y + .025, T.gold1); drum(H, X, Z, 0, .03, y + .025, y + .20, T.wax); drum(H, X, Z, 0, .018, y + .20, y + .275, T.flame)
    R.lamp('point', at=(x, h + .25, z), power=.9, radius=.12, color=SPICE)


# ── what stands ──
def hearth(R, T, x, z, w=3.5, h=3.5, d=.95):
    """a chimneypiece of carved teak: a cusped mouth lined with black stone, logs and embers (the flames are the game's), a shelf with candles, over it a sunburst mirror between lattices. z: the wall behind it"""
    H = R.hall; W = H.wall(x, 0, z, 0); n = q2(w / 2); D = q2(d); v = q2(1.62)
    with H.group('hearth', cut=0):
        W.cells(-n, 0, 0, n, v, D, T.teak1); W.cells(-n - 2, 0, 0, n + 2, 5, D + 2, T.teakdark1); N, M = 80, v - 10; O = cusped(N, M, 31, 24, lobes=4); X = np.repeat(O[:, :, None], D, 2); lo = W.cell(-N // 2, 2, 6); H.cells(*lo, *(lo + np.array([N, M, D - 6])), None, X[:, :, :D - 6].astype(bool)); W.cells(-34, 2, 4, 34, 2 + M - 8, 6, T.soot1); arch(H, T, W, -N // 2, 2, N, M, O, 4, D); W.cells(-n, 0, D, n, 3, D + 14, T.black1); W.cells(-n, 3, D, n, 4, D + 14, T.nero1); W.cells(-n, 3, D + 13, n, 4, D + 14, T.line1)
        for s in (-1, 1): a, b = sorted((s * 42, s * (n - 2))); carved(H, T, W, a, b, 12, v - 12, 14, D + 1); W.frame(a - 1, 10, b + 1, v - 10, 2, 3, T.teaklight1, D); W.cells(a - 1, 9, D, b + 1, 10, D + 3, T.line1)
        W.cells(-n - 3, v, 0, n + 3, v + 5, D + 6, T.teak1); W.cells(-n - 3, v - 1, 0, n + 3, v, D + 5, T.line1); W.cells(-n - 4, v + 5, 0, n + 4, v + 7, D + 8, T.teakdark1); t = q2(h); W.cells(-n, v + 7, 0, n, t, 14, T.teak1); m = 52; N, M = 2 * m, t - v - 11; O = cusped(N, M, 38, 26, lobes=5); W.cells(-40, v + 9, 13, 40, t - 5, 14, T.silver); arch(H, T, W, -m, v + 8, N, M, O, 4, 14)
        for s in (-1, 1): a, b = sorted((s * (m + 1), s * (n - 1))); W.cells(a, v + 10, 13, b, t - 4, 14, T.paper1); K = khatam(b - a, t - v - 14, 14); B = np.zeros((*K.shape, 2), np.uint16); B[K] = T.netlight.ids()[0]; W.stamp(B, a, v + 10, 14)
        W.cells(-n - 2, t, 0, n + 2, t + 4, 18, T.teak1); W.cells(-n - 2, t + 3, 0, n + 2, t + 4, 19, T.line1)
        for k, (a, y, e) in enumerate(((-.42, .13, 0), (.02, .16, .10), (-.22, .30, .06))): e += .10; o = (W.o + H.lo) * CELL; limb(H, [(a, y, .42 + e), (a + .45, y + .02, .50 + e * .4), (a + .85, y, .40 + e)], .075, .065, T.soot1, o=(o[0], o[1], o[2]))
        W.cells(-24, 4, 12, 24, 6, D - 6, T.ember)
        for s in (-1, 1):
            for k, hh in enumerate((9, 13, 7)): a = s * (n - 8 - k * 7); W.cells(a - 2, v + 7, D - 6, a + 2, v + 7 + hh, D - 2, T.wax); W.cells(a - 1, v + 7 + hh, D - 5, a + 1, v + 10 + hh, D - 3, T.flame)
    zf = z + d; R.lamp('area', at=(x, .62, zf - .30), to=(0, .05, 1), power=9, size=(1.3, .8), color=EMBER); R.lamp('point', at=(x, .55, zf - .35), power=1.4, radius=.18, color=EMBER); [R.lamp('point', at=(x + s * (w / 2 - .4), 2.2, zf - .05), power=.6, radius=.1, color=SPICE) for s in (-1, 1)]


def seated(R, T, x, z, y=0):
    """the smiling one on his lotus, gilded, before a wheel of carved teak, a table with offerings"""
    H = R.hall; G, D = T.gilded, T.teakdark1; Y = y
    with H.group('idol', cut=1, gives=1):
        H.box(x - 1.15, 0, z - .75, x + 1.15, .30, z + .75, T.teak1); H.box(x - 1.175, .30, z - .775, x + 1.175, .325, z + .775, T.line1); H.box(x - 1.0, .325, z - .62, x + 1.0, .55, z + .62, T.teakdark1); H.box(x - 1.05, .55, z - .67, x + 1.05, .60, z + .67, T.teak1); w = H.wall(x, 0, z + .75, 0); carved(H, T, w, -44, 44, 2, 10, 8, 1); [w.cells(a - 1, 14, -5, a + 1, 21, -4, T.gold1) for a in range(-36, 37, 6)]
        for k, (r, n, yy, up) in enumerate(((.74, 18, .60, .20), (.64, 18, .70, .22))):
            for i in range(n): a = (i + .5 * k) * 360 / n; blade(H, (x + (r - .16) * math.sin(math.radians(a)), yy, z - .05 + (r - .16) * math.cos(math.radians(a)) * .82), a, [(0, 0), (.12, .02), (.19, .10), (.17, up)], .12, G, T.gold1, cup=.3)
        drum(H, x, z - .05, 0, .60, .60, .82, G); b = lambda c, r, look=G: ball(H, (x + c[0], c[1], z + c[2]), r, look); robe = T.saffron
        for s in (-1, 1): b((s * .40, .96, .10), (.30, .14, .26), robe); b((s * .16, .92, .28), (.30, .10, .15), robe); limb(H, [(s * .30, 1.62, -.04), (s * .42, 1.32, .02), (s * .22, 1.10, .26), (s * .05, 1.08, .32)], .105, .06, G if s > 0 else robe, o=(x, 0, z)); b((s * .27, 1.62, -.04), (.13, .12, .13), G if s > 0 else robe); b((s * .185, 2.02, -.02), (.035, .10, .05), G)
        b((0, 1.18, -.04), (.33, .34, .24), G); b((0, 1.50, -.04), (.33, .24, .20), G); dots(H, [(x - .30 + .55 * t, 1.66 - .62 * t + .02 * e, z + .04 + .19 * math.sin(math.pi * (.2 + .6 * t)) + .012 * f) for t in np.linspace(0, 1, 60) for e in range(-3, 4) for f in range(-3, 2)], robe); b((0, 1.76, -.04), (.10, .10, .10), G); b((0, 1.98, -.02), (.185, .22, .19), G); b((0, 2.12, -.05), (.18, .12, .17), T.curls); b((0, 2.26, -.05), (.08, .08, .08), T.curls); b((0, 1.08, .30), (.13, .05, .08), G)
        f = H.wall(x, 1.98, z + .16, 0); [f.cells(s * 4 - 2, 0, -1, s * 4 + 2, 1, 3, D) for s in (-1, 1)]; f.cells(-1, -3, 0, 1, 1, 3, G); f.cells(-3, -5, 0, 3, -4, 2, D); [f.cells(s * 4 - 1, -4, -1, s * 4 + 1, -3, 2, D) for s in (-1, 1)]; f.cells(0, 3, 1, 1, 4, 3, T.gold1)
        c = H.wall(x, 1.78, z - .42, 0); n = 124; i, j = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); r = np.hypot(i - n / 2 + .5, j - n / 2 + .5); a = np.arctan2(j - n / 2 + .5, i - n / 2 + .5) / TAU_; B = np.zeros((n, n, 3), np.uint16); on = r < 56 + 5 * np.abs(np.sin(a * TAU_ * 12)); B[on, :2] = T.teak1.ids()[1]; B[(np.abs(r - 54) < 1) | (np.abs(r - 40) < 1), 2] = T.line1.ids()[0]; t = np.abs(np.mod(a * 24, 1) - .5); B[(r > 41) & (r < 53) & (t < .34 * np.sin(np.pi * np.clip((r - 40) / 14, 0, 1)) + .04), 2] = T.gold1.ids()[0]; B[(r > 24) & (r < 39) & (np.abs(np.mod(a * 16, 1) - .5) < .16), 2] = T.teaklight1.ids()[0]; B[(j < 12)] = 0; c.stamp(B, -n // 2, -n // 2, 0)
        for s in (-1, 1): H.box(x + s * .78 - .05, .60, z + .36, x + s * .78 + .05, .78, z + .46, T.wax); H.box(x + s * .78 - .025, .78, z + .385, x + s * .78 + .025, .85, z + .435, T.flame); ball(H, (x + s * .55, .66, z + .48), (.10, .06, .10), T.brass1); ball(H, (x + s * .55, .72, z + .48), (.075, .05, .075), T.marigold)
    R.lamp('spot', at=(x, 3.9, z + 2.4), to=(0, -.72, -.75), power=15, angle=34, blend=.9, radius=.08, color=SPICE); [R.lamp('point', at=(x + s * .78, 1.0, z + .5), power=.35, radius=.06, color=EMBER) for s in (-1, 1)]


def lowtable(H, T, x, z, w=1.3, d=.8, h=.42, tray=True):
    """a low table of teak, its top a star of brass; cups, a pot, a candle"""
    x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; H.box(x0, h - .075, z0, x1, h - .025, z1, T.teak1); H.box(x0 - .05, h - .025, z0 - .05, x1 + .05, h, z1 + .05, T.teaklight1); [H.box(a, 0, b, a + .10, h - .075, b + .10, T.teak1) for a in (x0 + .05, x1 - .15) for b in (z0 + .05, z1 - .15)]
    for W, L in H.faces((x0 + .05, z0 + .05, x1 - .05, z1 - .05)).values(): n = q_(L); O = cusped(n - 8, 12, (n - 8) / 2 - 2, 3, lobes=5); B = np.zeros((n - 8, 12, 2), np.uint16); B[~O] = T.teaklight1.ids()[0]; W.stamp(B, 4, 3, -2)
    n, m = q_(w) - 2, q_(d) - 2; i, j = np.meshgrid(np.arange(n) - n // 2, np.arange(m) - m // 2, indexing='ij'); K = khatam(n, m, 12, (6 - n // 2 % 12, 6 - m // 2 % 12)); e = np.minimum(np.minimum(i + n // 2, n // 2 - i), np.minimum(j + m // 2, m // 2 - j)); B = np.where((K & (e > 3)) | (e == 2), T.line1.ids()[0], 0).astype(np.uint16)[:, None, :]; H.stamp(B, H.c(x, 0) - n // 2, H.c(h, 1) - 1, H.c(z, 2) - m // 2)
    if tray: drum(H, x, z, 0, .19, h, h + .025, T.brass1); ball(H, (x - .06, h + .10, z - .04), (.07, .07, .07), T.brass1); H.box(x - .18, h + .10, z - .05, x - .10, h + .125, z - .025, T.brass1); H.box(x - .0725, h + .16, z - .05, x - .0475, h + .20, z - .025, T.gold1); [drum(H, x + a, z + b, 0, .025, h + .025, h + .08, T.glassy['ruby' if k % 2 else 'sea']) for k, (a, b) in enumerate(((.08, .06), (.10, -.07), (-.02, .11)))]; drum(H, x + w * .32, z, 0, .035, h, h + .10, T.wax); drum(H, x + w * .32, z, 0, .015, h + .10, h + .16, T.flame)


def folding(R, T, x, z, name, seed=0, w=3.0, h=1.95):
    """a screen of four leaves painted like hangings, its foot in a zigzag"""
    H = R.hall
    with H.group(name, cut=1, gives=1):
        n = q2(w / 4)
        for k in range(4):
            u = q2(-w / 2) + k * n; s = -.10 if k % 2 else .10; W = H.wall(x, 0, z + s, 0); W.cells(u, 2, -2, u + n, q2(h), 1, T.teak1); F = hanging(n - 6, q2(h) - 12, 2 if k in (0, 3) else 1, seed + k); ids = np.array([l.ids()[0] for l in T.weave], np.uint16)[F]; W.stamp(ids[:, :, None], u + 3, 7, 1); W.cells(u, 0, -2, u + 4, 2, 1, T.gold1); W.cells(u + n - 4, 0, -2, u + n, 2, 1, T.gold1); W.frame(u, 2, u + n, q2(h), 1, 2, T.line1, 0)
            O = cusped(n, 14, n / 2 - 4, 0, lobes=3); B = np.zeros((n, 14, 3), np.uint16); B[O] = T.teak1.ids()[1]; W.stamp(B, u, q2(h), -2); k and H.box(x + u * CELL - .05, .3, z - .10, x + u * CELL + .05, .4, z + .10, T.brass1)


def jalistand(R, T, x, z, name, w=2.5, h=2.15):
    """a standing lattice of stars in a carved frame under a cusped arch"""
    H = R.hall
    with H.group(name, cut=1, gives=1):
        W = H.wall(x, 0, z, 0); n, m = q2(w / 2), q2(h); W.cells(-n, 0, -5, n, 6, 5, T.teakdark1); W.cells(-n, 6, -5, n, 7, 5, T.line1); K = khatam(2 * n - 8, m - 14, 16, (0, 2)); B = np.zeros((*K.shape, 3), np.uint16); B[K] = T.netlight.ids()[0]; W.stamp(B, -n + 4, 8, -1)
        for s in (-1, 1): a, b = sorted((s * n, s * (n - 5))); W.cells(a, 7, -4, b, m, 4, T.teak1); H.box(x + s * (w / 2 - .06) - .05, h, z - .05, x + s * (w / 2 - .06) + .05, h + .10, z + .05, T.gold1)
        W.cells(-n, 7, -3, n, 10, 3, T.teak1); N, M = 2 * n - 8, 26; O = cusped(N, M, N / 2 - 4, -18, point=.9, lobes=9); B = np.zeros((N, M, 5), np.uint16); B[~O] = T.teak1.ids()[0]; W.stamp(B, -n + 4, m - 28, -2); W.cells(-n, m - 3, -4, n, m, 4, T.teak1); W.cells(-n, m - 4, -4, n, m - 3, 5, T.line1)


def wheels(R, T, x, z, r=90):
    """the frame of three prayer wheels; the wheels themselves are the game's and turn"""
    H = R.hall
    with H.group('wheels', cut=1, gives=1):
        W = H.wall(x, 0, z, r); W.cells(-42, 0, -12, 42, 6, 12, T.teakdark1); W.cells(-42, 6, -12, 42, 7, 12, T.line1)
        for u in (-37, -12, 11, 36): W.cells(u - 2, 6, -4, u + 3, 68, 4, T.vermil1); W.cells(u - 3, 50, -5, u + 4, 53, 5, T.gold1)
        W.cells(-46, 68, -7, 46, 73, 7, T.vermil1); W.cells(-46, 67, -6, 46, 68, 7, T.line1); [W.cells(-50 + 4 * k, 73 + 3 * k, -9 + 2 * k, 50 - 4 * k, 76 + 3 * k, 9 - 2 * k, T.teak1 if k % 2 else T.vermil1) for k in range(4)]; W.cells(-3, 85, -2, 3, 91, 2, T.gold1); [W.cells(u - 1, 18, -1, u + 1, 66, 1, T.brass1) for u in (-22, 0, 22)]


def wishtree(R, T, x, z):
    """a small gilded tree full of paper wishes in a lacquer tub (the papers that turn are the game's)"""
    H = R.hall; o = (x, 0, z); g = np.random.default_rng(8)
    with H.group('wishes', cut=1, gives=1):
        drum(H, x, z, 0, .46, 0, .40, T.lacquer1); drum(H, x, z, .40, .49, .375, .425, T.gold1); drum(H, x, z, 0, .42, .35, .40, T.soil1); limb(H, [(0, .35, 0), (.08, .9, .02), (-.04, 1.4, 0)], .09, .06, T.teaklight1, o=o)
        for i in range(9):
            a = i / 9 * TAU_; r = .50 + (i % 3) * .13; y = 1.6 + ((i * 4) % 5) * .13; P = [(0, 1.0 + (i % 3) * .12, 0), (math.cos(a) * r * .5, 1.42 + (i % 2) * .1, math.sin(a) * r * .5), (math.cos(a) * r, y, math.sin(a) * r)]; limb(H, P, .035, .018, T.gold1, o=o)
            for t in (.55, .8, 1.0):
                X = [x + math.cos(a) * r * t, 0, z + math.sin(a) * r * t]; Y = 1.42 + (y - 1.42) * t - .05
                for _ in range(2): c = (T.weave[1], T.weave[4], T.weave[3], T.weave[5])[int(g.integers(4))]; e, f = g.uniform(-.09, .09, 2); H.box(X[0] + e, Y - .28, X[2] + f, X[0] + e + .075, Y - .05, X[2] + f + .025, c); H.box(X[0] + e + .025, Y - .05, X[2] + f, X[0] + e + .05, Y + .02, X[2] + f + .025, T.weave[4])
    R.lamp('spot', at=(x, 4.2, z + 1.0), to=(0, -1, -.4), power=11, angle=38, blend=.9, radius=.07, color=SPICE)


def censer(R, T, x, z, name):
    H = R.hall
    with H.group(name, cut=1, gives=1):
        H.box(x - .30, 0, z - .30, x + .30, .10, z + .30, T.teakdark1); H.box(x - .325, .10, z - .325, x + .325, .125, z + .325, T.line1)
        for k in range(3): a = k * TAU_ / 3; limb(H, [(.16 * math.sin(a), .12, .16 * math.cos(a)), (.24 * math.sin(a), .28, .24 * math.cos(a)), (.14 * math.sin(a), .44, .14 * math.cos(a))], .035, .03, T.gold1, o=(x, 0, z))
        ball(H, (x, .56, z), (.28, .19, .28), T.brass1); drum(H, x, z, 0, .27, .62, .675, T.gold1); ball(H, (x, .74, z), (.21, .17, .21), T.brass1); [H.box(x + .20 * math.sin(k * TAU_ / 10) - .025, .76, z + .20 * math.cos(k * TAU_ / 10) - .025, x + .20 * math.sin(k * TAU_ / 10) + .025, .82, z + .20 * math.cos(k * TAU_ / 10) + .025, T.ember) for k in range(10)]; drum(H, x, z, 0, .05, .90, .96, T.gold1); ball(H, (x, 1.0, z), (.05, .06, .05), T.gold1); [H.box(x + s * .29 - .025, .54, z - .06, x + s * .29 + .05 * s, .64, z + .06, T.gold1) for s in (-1, 1)]
    R.lamp('point', at=(x, 1.2, z + .1), power=.35, radius=.1, color=EMBER)


def column_(H, T, x, z, y1, r=.24, name=None):
    """a carved column of teak: a pot with leaves, a faceted shaft with rings, brackets that spread under the beam"""
    with H.group(name or f'post{z:.0f}', cut=1, gives=1):
        H.box(x - .34, 0, z - .34, x + .34, .10, z + .34, T.black1); H.box(x - .30, .10, z - .30, x + .30, .35, z + .30, T.teak1); H.box(x - .325, .35, z - .325, x + .325, .375, z + .325, T.line1); ball(H, (x, .56, z), (.29, .19, .29), T.teak1); drum(H, x, z, 0, r - .02, .70, y1 - .75, T.teak1); [drum(H, x, z, 0, r + .03, y, y + .05, T.gold1) for y in (.74, 1.25, y1 - 1.25, y1 - .80)]
        H.shape_(x - r - .05, 1.30, z - r - .05, x + r + .05, y1 - 1.25, z + r + .05, T.teaklight1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < r + .01) & (np.abs(np.mod(np.arctan2(X - x, Z - z) / TAU_ * 8 + Y * 1.1, 1) - .5) < .16)); H.box(x - .28, y1 - .75, z - .28, x + .28, y1 - .65, z + .28, T.teak1)
        for i, s in enumerate((.30, .46, .64)): [H.box(x - a, y1 - .65 + i * .2, z - b, x + a, y1 - .45 + i * .2, z + b, T.teak1) for a, b in ((s, .13), (.13, s))]; [H.box(x - a, y1 - .475 + i * .2, z - b, x + a, y1 - .45 + i * .2, z + b, T.line1) for a, b in ((s, .14), (.14, s))]


def persian(w, d, field=0, rim=2, round_=False):
    """a rug with a wheel in its middle, quarters of others in its corners, a border of blossoms -> numbers of WEAVE [w][d]"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); out = np.full((w, d), field); alt = 1 if field != 1 else 0; x, y = np.mod(i - w // 2, 18) - 9 + .5, np.mod(j - d // 2 + 9 * ((i - w // 2) // 18 % 2), 18) - 9 + .5; r = np.hypot(x, y); a = np.arctan2(y, x); p = 4.6 * (.55 + .45 * np.abs(np.cos(a * 2))); out[r < p + .8] = 3; out[r < p - .3] = 6 if field != 6 else 4; out[r < 1.3] = 4; W = 20
    n = (min(w, d) - 2 * W - 6) // 2 * 2; ton = (7, 1 if field == 0 else 0, 3, 5 if field == 2 else 2, 4, 6, 5); M = mandala(n, ton); cx, cy = (w - n) // 2, (d - n) // 2; s = out[cx:cx + n, cy:cy + n]; s[M >= 0] = M[M >= 0]
    if w - n > 60 or d - n > 60 or True:
        m = int(n * .62) // 2 * 2; Q = mandala(m, ton); big = np.full((w + m, d + m), -1)
        for u in (W, w - W):
            for v in (W, d - W): t = big[u:u + m, v:v + m]; t[Q >= 0] = Q[Q >= 0]
        C = big[m // 2:m // 2 + w, m // 2:m // 2 + d]; far_ = np.hypot(i + .5 - w / 2, j + .5 - d / 2) > n / 2 + 2; q = (C >= 0) & far_; out[q] = C[q]
    m = b < W; out[m] = rim; run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, d - 1 - j), j - d // 2, i - w // 2); u = np.mod(run, 22) - 11 + .5; v = b - 10 + .5; r = np.hypot(u, v); a = np.arctan2(v, u); p = 5.4 * (.62 + .38 * np.abs(np.cos(a * 3))); out[m & (r < p + 1)] = 3; out[m & (r < p)] = 1 if rim != 1 else 4; out[m & (r < 2.2)] = 4; e = np.abs(np.abs(u) - 11) + np.abs(v) * .8; out[m & (e < 4)] = 5; out[m & (e < 2)] = 3
    for k, t in ((0, 7), (1, 7), (2, 3), (3, 7), (16, 7), (17, 3), (18, 3), (19, 7)): out[b == k] = t
    return out


def member_desk(R, T, x, z, w=1.1, d=.65, h=1.12):
    """a tall desk of carved teak, lettered in brass, a ledger on it"""
    H = R.hall
    with H.group('desk', cut=1): H.box(x - w / 2, 0, z - d / 2, x + w / 2, h - .05, z + d / 2, T.teak1); H.box(x - w / 2 - .05, h - .05, z - d / 2 - .05, x + w / 2 + .05, h, z + d / 2 + .05, T.teaklight1); H.box(x - w / 2 - .025, h - .075, z - d / 2 - .025, x + w / 2 + .025, h - .05, z + d / 2 + .025, T.line1); H.box(x - w / 2 - .025, 0, z - d / 2 - .025, x + w / 2 + .025, .125, z + d / 2 + .025, T.teakdark1); W = H.wall(x, 0, z + d / 2, 0); n = q_(w / 2); carved(H, T, W, -n + 3, n - 3, 8, 28, 10, 1); W.cells(-n + 2, 30, 0, n - 2, 39, 1, T.teakdark1); W.frame(-n + 1, 29, n - 1, 40, 1, 2, T.line1); H.box(x - .25, h, z - .15, x + .20, h + .05, z + .15, T.cinnabar1); H.box(x - .225, h + .05, z - .14, x + .175, h + .075, z + .14, T.wax)
    words(R, 'Members', x, .80, z + d / 2 + .035, 0, .17, .02, 'brass', font='marc', wide=w - .2)
