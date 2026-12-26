"""The white castle at the end of the boulevard, in cubes: courses of chalk on a splayed grey foot, battlements with pointed gaps over a row of small arches, lancets with light behind them, a gatehouse with its portcullis, planks and chains, shields, flagstones, the rose of the house for the pavement.
Metres unless it says cells. castle(H, T) adds the stuffs to a box of looks of cubes_street."""
import math
import numpy as np
import ornament as orn
from cubes_street import *
from masonry import CELL, dice, noise, speck, veins

KEEP = ['flag', 'flag2', 'flag3', 'joint', 'grit', 'grit2', 'royal', 'crimson', 'plum', 'gilt', 'chalk_pave', 'slate', 'turf', 'turf2', 'plank_', 'tan', 'tan2']


def castle(H, T):
    L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    def ashlar(i, j, k):      # courses of 40 cm, blocks of 90
        c = j // 8; a = np.where(c % 2 == 0, 0, 9); u = i + k + a; return np.where((j % 8 == 0) | (u % 18 == 0), 3, np.searchsorted([.50, .80], dice(u // 18, c, 0 * k, 181)))
    one('chalk', [0xf3eee1, 0xe9e2d2, 0xfaf7ee, 0xcdc4b0], ashlar, rough=.66, vary=.05); one('chalk_trim', [0xfcf9f1, 0xf5f0e4], speck([3, 1], 182, 5), rough=.55, vary=.04); one('rubble', [0x97918a, 0x88827b, 0xa7a19a, 0x6f6a64], lambda i, j, k: np.where((j % 5 == 0) | ((i + k + (j // 5 % 2) * 5) % 11 == 0), 3, np.searchsorted([.45, .78], dice((i + k + (j // 5 % 2) * 5) // 11, j // 5, 0 * k, 183))), rough=.75, vary=.07)
    one('oak', [0x5f3d22, 0x6c4729, 0x50321b], lambda i, j, k: np.searchsorted([.45, .8], dice(i // 5, 0 * j, k // 40, 184)), rough=.55, vary=.08); one('oak_dark', [0x3a2415, 0x452b19], speck([2, 1], 185), rough=.5, vary=.08); one('forged', [0x3c3f45, 0x33363c], speck([2, 1], 186), rough=.35, metal=.9, vary=.06, tilt=.3); one('gild', [0xf2bd4e, 0xe6ae40], speck([2, 1], 187), rough=.26, metal=1, vary=.05, tilt=.4, wins=1)
    pol = dict(rough=.42, vary=.07, tilt=.14)
    for n, t, f in (('flag', [0xb9b0a2, 0xaea596, 0xc4bcae], [3, 2, 2]), ('flag2', [0x9d968b, 0x938c81], [2, 1]), ('flag3', [0xcfc7b8, 0xd8d1c4], [2, 1]), ('joint', [0x6f685e, 0x665f55], [2, 1]), ('grit', [0xc9b590, 0xbda983, 0xd6c49f], [3, 2, 2]), ('grit2', [0xab9770, 0xa08c66], [2, 1]), ('chalk_pave', [0xf1eadb, 0xe8e0cf], [2, 1]), ('slate', [0x2b2d3a, 0x323443, 0x25262f], [3, 2, 1])): one(n, t, speck(f, 190 + len(n)), **pol)
    for n, t in (('royal', [0x2146a8, 0x1c3d95]), ('crimson', [0xb01f2c, 0xa01a26]), ('plum', [0x5b2f92, 0x50287f]), ('gilt', [0xe5a72c, 0xdb9c24])): one(n, t, speck([3, 1], 196), rough=.30, vary=.07, tilt=.12); one(n + '_matt', t, speck([3, 1], 196), rough=.50, vary=.07)
    one('turf', [0x4c8f35, 0x57a03d, 0x3f7f2c], speck([3, 2, 2], 201), rough=.9, vary=.12); one('turf2', [0x6fb04a, 0x64a441], speck([2, 1], 202), rough=.9, vary=.12); one('plank_', [0x6c4729, 0x5f3d22], lambda i, j, k: dice(i // 8, 0 * j, 0 * k, 203) > .5, rough=.5, vary=.08); one('tan', [0xd0a066, 0xc4955c, 0xdcb079], speck([3, 2, 2], 204), rough=.95, vary=.12); one('tan2', [0xb08048, 0xa67640], speck([2, 1], 205), rough=.95, vary=.12)
    one('torch_lit', [0xffb45a, 0xffa040], speck([2, 1], 206), rough=.6, glow=3.0, vary=.1); one('lancet_lit', [0xffc878, 0xffb85c, 0xffd898], speck([3, 2, 1], 207), rough=.6, glow=2.2, vary=.06); return T


# ── walls ──
def battlements(H, T, q, y, sides='nsew', h=.45, tooth=.50, gap=.30, look='chalk1', d=.20, corbels=True):
    """a parapet on the edges of a block q whose top is y: small pointed arches that carry it, a string course, teeth with pointed gaps and a gilt thread. -> its top"""
    P, W = getattr(T, look), T.chalk_trim1; out = .10; x0, z0, x1, z1 = q; o = lambda s, e: e if s in sides else 0
    Q = lambda e: (x0 - o('w', e), z0 - o('n', e), x1 + o('e', e), z1 + o('s', e)); H.box(Q(out)[0], y - .05, Q(out)[1], Q(out)[2], y + .30, Q(out)[3], P); a = Q(out + .025); H.box(a[0], y - .05, a[1], a[2], y, a[3], W); H.box(a[0], y + .225, a[1], a[2], y + .275, a[3], W)
    for s, (w, L) in H.faces(Q(out), y).items():
        if s not in sides: continue
        n = q_(L); k = max(1, int(round(L / (tooth + gap)))); p = n / k; D = q_(d); t = q_(gap) / 2
        if corbels:      # the row of small arches below
            c = max(2, int(round(L / .30))); r = n / c; X, Y = np.meshgrid(np.arange(n) + .5, np.arange(9) + .5, indexing='ij'); u = np.abs(np.mod(X, r) - r / 2) / (r / 2); masked(w, ~((u < .74) & (Y < 8.2 - 6.5 * u ** 2.2)), 0, -11, -4, 0, W)
        M = np.zeros((n, q_(h)), bool); X, Y = np.meshgrid(np.arange(n) + .5, np.arange(q_(h)) + .5, indexing='ij'); u = np.abs(np.mod(X + p / 2, p) - p / 2); M = u > np.clip(t * (Y / (q_(h) * .45)) ** .7, 0, t); v0 = q_(.30); masked(w, M, 0, v0, -D, 0, P); edge = M & (Y > q_(h) - 2); masked(w, edge, 0, v0, -D - 1, 1, W)
    return y + .30 + h


def shield(w, T, u, v, kind=0, k=16, d=0):
    """a shield on a wall, k cells high: quarters, a chevron, a cross, a lily; gilt edge"""
    n = int(k * .86) // 2 * 2; X, Y = np.meshgrid(np.arange(-n // 2, n // 2) + .5, np.arange(k) + .5, indexing='ij'); half = lambda e: (n / 2 - e) * np.clip((Y - e) / (k * .52), 0, 1) ** .55; on = (np.abs(X) < half(0)); in_ = (np.abs(X) < half(1.6)) & (Y < k - 1.5) & (Y > 1.6); C = (T.crimson1, T.royal1, T.plum1, T.royal1)[kind % 4]; at_ = lambda m, a, b, look: masked(w, m, u - n // 2, v, d + a, d + b, look)
    at_(on, 0, 1, T.gilt1); at_(in_, 0, 2, C)
    if kind % 4 == 0: at_(in_ & ((X > 0) ^ (Y > k * .55)), 1, 2, T.chalk_trim1)
    elif kind % 4 == 1: at_(in_ & (np.abs(Y - k * .72 + np.abs(X) * .9) < k * .10), 2, 3, T.gild1)
    elif kind % 4 == 2: at_(in_ & ((np.abs(X) < k * .075) | (np.abs(Y - k * .62) < k * .075)), 2, 3, T.gild1)
    else: l = k * .30; at_(in_ & (((np.abs(X) < l * .28 * np.clip((k * .92 - Y) / (k * .25), 0, 1)) & (Y > k * .25)) | ((np.abs(np.hypot(np.abs(X) - l * .55, Y - k * .52) - l * .38) < 1.0) & (Y > k * .46)) | ((np.abs(Y - k * .42) < .8) & (np.abs(X) < l * .7))), 2, 3, T.gild1)


def lancets(w, T, u, v, h=40, wide=10, pair=True, lit=None, d=0):
    """one or two pointed windows with light behind small panes; its middle at u (cells). `lit`: a group of the hall for what glows"""
    for c in ((u - wide // 2 - 3, u + wide // 2 + 3) if pair else (u,)):
        n = wide + 8; X, Y = np.meshgrid(np.arange(-n // 2, n // 2) + .5, np.arange(h + 6) + .5, indexing='ij'); ins = lambda e: np.abs(X) < (wide / 2 + e) * np.clip((h + e * 1.6 - Y) / (h * .38), 0, 1) ** .62; at_ = lambda m, a, b, look: masked(w, m, c - n // 2, v, d + a, d + b, look)
        at_(ins(2.2), 0, 1, T.chalk_trim1); at_(ins(0), -4, 1, None); bars = ins(0) & ((np.abs(X) < .6) | (np.mod(Y, 8) < 1)); at_(ins(0), -5, -4, T.lancet_lit1); at_(bars, -4, -3, T.oak_dark1)
        w.cells(c - n // 2 + 1, v - 2, d, c + n // 2 - 1, v, d + 3, T.chalk_trim1)


def curtain(H, T, a, b, z, h=2.6, d=.6, along='x', sides='nsew', front='s', bay=2.4, seed=1, shields=True, foot=.45, win=True, tooth=.5):
    """a wall from a to b along an axis: grey splayed foot, courses of chalk, windows and shields by turns, battlements on top. -> its top"""
    q = (a, z - d / 2, b, z + d / 2) if along == 'x' else (z - d / 2, a, z + d / 2, b); e = lambda s, k: k if s in sides else 0; x0, z0, x1, z1 = q; H.box(x0, 0, z0, x1, h, z1, T.chalk)
    for i, k in enumerate((.10, .075, .05, .025)): H.box(x0 - e('w', k), (0, .25, .35, .40)[i], z0 - e('n', k), x1 + e('e', k), (.25, .35, .40, foot)[i], z1 + e('s', k), T.rubble1)
    H.box(x0 - e('w', .05), foot, z0 - e('n', .05), x1 + e('e', .05), foot + .05, z1 + e('s', .05), T.chalk_trim1); top = battlements(H, T, q, h, sides, tooth=tooth)
    for s in front:
        w, L = H.faces(q)[s]; n = max(1, int(round(L / bay)))
        for i in range(n):
            c = q_(L * (i + .5) / n); v = q_(h) - 62
            if win and (i + seed) % 2 == 0: lancets(w, T, c, v - 4, 40, 10)
            elif shields: shield(w, T, c, v + 4, (i // 2 + seed) % 4, 26)
    return top


def gatehouse(R, H, T, x, z, facing, gap=2.4, d=1.1, h=4.2, door=2.9, side=.55, portcullis=.62, board=True):
    """a square gate between (round towers stand beside it as things): a pointed arch in rings, the points of the portcullis, a sunk board for the name, battlements. -> wall of the front, its board's middle (cells v)"""
    w = H.wall(x, 0, z, facing); D = d / 2; g = gap / 2; p, r = w.cell(q_(-g - side), 0, q_(-D)), w.cell(q_(g + side), 0, q_(D)); p, r = (np.minimum(p, r) + H.lo) * CELL, (np.maximum(p, r) + H.lo) * CELL; q = (p[0], p[2], r[0], r[2]); H.box(q[0], 0, q[1], q[2], h, q[3], T.chalk); H.box(q[0] - .05, 0, q[1] - .05, q[2] + .05, .45, q[3] + .05, T.rubble1); battlements(H, T, q, h, 'nsew' if facing % 180 == 0 else 'nsew')
    G, V = q_(g), q_(door); n = 2 * G + 24; X, Y = np.meshgrid(np.arange(-n // 2, n // 2) + .5, np.arange(V + 14) + .5, indexing='ij'); ins = lambda e: np.abs(X) < (G + e) * np.clip((V + e * 1.25 - Y) / (V * .42), 0, 1) ** .56; D_ = q_(D)
    masked(w, ins(0), -n // 2, 0, -D_ - 3, D_ + 3, None)
    for s in (1, -1):
        f = w if s > 0 else H.wall(*((w.cell(0, 0, 0) + H.lo) * CELL), facing + 180); ring = lambda a, b: ins(b) & ~ins(a); masked(f, ring(0, 4), -n // 2, 0, D_ - 2, D_ + 2, T.chalk_trim1); masked(f, ring(4, 5.2), -n // 2, 0, D_ - 2, D_ + 1, T.gild1); masked(f, ring(5.2, 9), -n // 2, 0, D_ - 2, D_ + 1, T.chalk_trim1); k = ring(0, 9) & (np.mod(np.arctan2(Y - V * .5, np.abs(X)) * 13, 1) < .10); masked(f, k, -n // 2, 0, D_ - 2, D_ + 1, T.chalk1)
        f.cells(-G - 9, 0, D_ - 2, -G, 16, D_ + 3, T.rubble1); f.cells(G, 0, D_ - 2, G + 9, 16, D_ + 3, T.rubble1)
    # the portcullis, drawn up
    M = ins(-1) & (Y > V * (1 - portcullis * .5)); M &= (np.mod(X, 7) < 2) | (np.mod(Y, 8) < 2); masked(w, M, -n // 2, 0, 0, 2, T.forged1)
    for u in range(-G + 3, G - 1, 7): t = int(V * (1 - portcullis * .5)); m = ins(-1)[:, t][u + n // 2] if 0 <= u + n // 2 < n else False; m and (w.cells(u, t - 3, 0, u + 2, t, 2, T.forged1), w.cells(u, t - 5, 0, u + 1, t - 3, 1, T.forged1))
    v0, v1 = V + 13, q_(h) - 13; c = (v0 + v1) // 2; W_ = G + q_(side) - 6
    if board: w.cells(-W_, v0, D_ - 1, W_, v1, D_, T.royal1, None); w.frame(-W_ - 2, v0 - 2, W_ + 2, v1 + 2, 2, 2, T.gild1, D_ - 1)
    return H.wall(*((w.cell(0, 0, D_) + H.lo) * CELL), facing), c


def drawbridge(H, T, x0, z0, x1, z1, y=.05, along='x'):
    """planks laid across, iron along the edges"""
    H.box(x0, 0, z0, x1, y, z1, T.oak1); n = int(round(((x1 - x0) if along == 'x' else (z1 - z0)) / .20))
    for i in range(1, n): (H.box(x0 + .20 * i - .0125, y - .025, z0, x0 + .20 * i + .0125, y, z1, T.oak_dark1) if along == 'x' else H.box(x0, y - .025, z0 + .20 * i - .0125, x1, y, z0 + .20 * i + .0125, T.oak_dark1))
    for a in (0, 1): (H.box(x0, 0, (z0, z1 - .10)[a], x1, y + .05, (z0 + .10, z1)[a], T.forged1) if along == 'x' else H.box((x0, x1 - .10)[a], 0, z0, (x0 + .10, x1)[a], y + .05, z1, T.forged1))


def chain(H, T, a, b, sag=.0, step=.10):
    """links from a to b"""
    a, b = np.array(a, float), np.array(b, float); n = max(2, int(np.linalg.norm(b - a) / step))
    for i in range(n + 1): t = i / n; p = a + (b - a) * t - np.array([0, sag * 4 * t * (1 - t), 0]); e = (.05, .025) if i % 2 else (.025, .05); H.box(p[0] - .025, p[1] - e[0], p[2] - .025, p[0] + .025, p[1] + e[0], p[2] + .025, T.forged1)


# ── the ground ──
def flags(G, where, seed=3):
    """broken flagstones: rows of differing depth, stones of differing length"""
    X, Z = G.X, G.Z; row = np.floor(Z / .60).astype(int); s = .7 + .5 * dice(row, 0 * row, 0 * row + 2, seed); off = dice(row, 0 * row, 0 * row + 7, seed) * 1.0; u = (X + off) / s; c = np.floor(u).astype(int); r = dice(c, row, 0 * c, seed); G.paint(where, 'flag'); G.paint(where & (r > .62), 'flag3'); G.paint(where & (r < .22), 'flag2'); G.paint(where & ((np.mod(Z, .60) < .05) | (np.mod(u, 1) * s < .05)), 'joint')


def heraldic(G, q, along='z', c=15.0):
    """a way of slate between gilt lines, a border of crimson and blue lozenges, lilies of gold down its middle"""
    x0, z0, x1, z1 = q; X, Z = (G.X, G.Z) if along == 'z' else (G.Z, G.X); a0, a1, b0 = (x0, x1, z0) if along == 'z' else (z0, z1, x0); m = G.on(*q); G.paint(m, 'slate'); e = np.minimum(X - a0, a1 - X); G.paint(m & (e < .10), 'gilt'); b = m & (e > .15) & (e < .75); G.paint(b, 'gilt'); f = b & (e > .20) & (e < .70); k = np.floor(np.mod(Z - b0, 1.0) / .5); G.paint(f, 'crimson'); G.paint(f & (k == 1), 'royal'); s = np.abs(np.mod(Z - b0, .5) - .25) + np.abs(e - .45); G.paint(f & (s < .22), 'chalk_pave'); G.paint(f & (s < .10), 'gilt'); G.paint(f & (np.mod(Z - b0, .5) < .05), 'gilt')
    u, t = np.abs(X - c), np.mod(Z - b0, 2.0) - 1.0; t = -t if along == 'z' else t; lily = ((u < .10 * np.clip((.52 - t) / .30, 0, 1)) & (t > -.05)) | ((np.abs(np.hypot(u - .20, t - .12) - .15) < .05) & (t > .02)) | ((np.abs(t + .05) < .05) & (u < .24)) | ((u < .09 * np.clip((t + .42) / .3, 0, 1)) & (t < -.05)) | ((np.abs(np.hypot(u - .14, t + .20) - .09) < .04) & (t < -.14)); G.paint(m & (e > .85) & lily, 'gilt'); w = u + np.abs(np.abs(t) - 1.0); G.paint(m & (w < .30), 'crimson'); G.paint(m & (w < .12), 'gilt')


ROSE = ['gild', 'slate', 'royal_matt', 'chalk_pave', 'crimson_matt', 'turf', 'plum_matt', 'gilt']


def tudor(r=3.0):
    """a medallion: a ring for words, a ring of lilies, the double rose -> numbers for ROSE; read from the south"""
    GOLD, SLATE, BLUE, WHITE, RED, GREEN, PLUM, OCH = range(8); n = q_(r); X, Z = np.meshgrid((np.arange(-n, n) + .5) * CELL, (np.arange(-n, n) + .5) * CELL, indexing='ij'); Y = -Z; d = np.hypot(X, Z); an = np.degrees(np.arctan2(X, Y)) % 360; M = np.full(d.shape, -1)
    for a, c in ((r, GOLD), (r - .05, SLATE), (r - .50, GOLD), (r - .55, BLUE), (r - 1.15, GOLD), (r - 1.20, PLUM)): M[d < a] = c
    b = (d > r - 1.15) & (d < r - .55); s = (np.mod(an, 22.5) - 11.25) * np.radians(1) * (r - .85); t = d - (r - .85); u = np.abs(s); lily = ((u < .075 * np.clip((.26 - t) / .2, 0, 1)) & (t > -.03)) | ((np.abs(np.hypot(u - .13, t - .06) - .09) < .028) & (t > .0)) | ((np.abs(t + .03) < .028) & (u < .16)) | ((u < .06) & (t < 0) & (t > -.20)); M[b & lily] = GOLD; M[b & (np.abs(np.mod(an, 22.5)) < .55)] = GOLD
    k = (r - 1.25)
    def petals(rad, off, c, edge): a = np.mod(an + off, 72) - 36; w = rad * (.80 + .20 * np.cos(np.radians(a * 5 / 1.0)) ** 2) * np.clip(1.06 - np.abs(a) / 36 * .16, 0, 1); M[d < w] = edge; M[(d < w - .05) & (np.abs(a) < 35)] = c
    a = np.mod(an, 72) - 36; g = np.abs(np.abs(a) - 36); M[(d < k * .99) & (g < 9 * (1 - d / k) * 2.4)] = GREEN; petals(k * .86, 0, RED, GOLD); petals(k * .50, 36, WHITE, GOLD); M[d < k * .17] = GOLD; M[(d < k * .13) & ((np.round(X / .05) + np.round(Y / .05)) % 2 == 0)] = RED; return M
