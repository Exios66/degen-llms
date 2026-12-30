"""The high limit salon in cubes: black lacquer and rosewood, painted silk between gilt posts, screens of lattice before lamplight, a round gate, lustres of crystal, a bar of onyx, a court with an old bonsai.
Sizes in metres unless it says cells. `T = salon(H)` holds the looks of cubes_seas and those of this file; T.rose is the same box with rosewood for mahogany and black lacquer for stone.
A name that begins with a capital R as first argument also places lamps, letters, screens or things in the room."""
import copy, math
import numpy as np
import drawings_salon as art
import ornament as orn
from cubes_seas import *

BLOOM = (1, .80, .74)


def salon(H):
    T = seas(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    grain = lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .05, j * .5, k * .05, 61) + .5 * noise(i * .3, j * 1.7, k * .3, 62), 0, 2.99) // 1
    one('rosewood', [0x4c1712, 0x5c1e16, 0x6b271b], grain, rough=.48, vary=.05, coat=.25); one('lacquer', [0x15100f], rough=.38, vary=.04, coat=.35); one('cinnabar', [0x8c1a1c], rough=.28, vary=.05, coat=.7); one('celadon', [0x2f6a58], rough=.3, vary=.05, coat=.6)
    one('paper', [0xffd8a0, 0xffcf8e], speck([2, 1], 71), rough=.6, glow=1.15, vary=.04); one('onyx', [0xffb45c, 0xff9a3c, 0xffcf8c, 0xe87a2a], lambda i, j, k: np.clip(1.6 + 1.5 * np.sin((i + k) * .13 + j * .20 + 2.6 * noise(i * .06, j * .06, k * .06, 72)) + .4 * noise(i * .4, j * .4, k * .4, 73), 0, 3.99) // 1, rough=.35, glow=1.5, vary=.04)
    one('leafed', [0xeab655, 0xe0a848, 0xf2c56c, 0xd89c40], lambda i, j, k: np.floor(dice(i // 8, j // 8, k // 8, 74) * 4), rough=.30, metal=1, vary=.05, tilt=.35)      # squares of gold leaf
    T.drops = L([0xfff6e8, 0xf4e2c2, 0xffffff, 0xd8b888], lambda i, j, k: np.searchsorted([.42, .76, .92], dice(i, j // 2, k, 75)), grain=1, rough=.10, glow=2.3, vary=.10, tilt=.8, coat=1)
    T.painted = [L([c], rough=r, vary=.05, grain=1, metal=m) for c, r, m in ((0x1a4a4c, .55, 0), (0x6a4a2c, .55, 0), (0xb48a4c, .5, 0), (0xdc8490, .55, 0), (0xf4e8d4, .55, 0), (0xe6b456, .32, 1), (0x3f8a62, .55, 0), (0x7fb878, .55, 0), (0x18181a, .5, 0), (0xc8303a, .5, 0), (0xe8c878, .4, 0))]
    R_ = copy.copy(T); [setattr(R_, a + g, getattr(T, b + g)) for a, b in (('mahogany', 'rosewood'), ('walnut', 'lacquer'), ('ebony', 'lacquer'), ('burgundy', 'cinnabar'), ('teal', 'celadon')) for g in ('', '1')]
    D = copy.copy(R_); [setattr(D, a + g, getattr(T, b + g)) for a, b in (('white', 'rosewood'), ('ivory', 'lacquer'), ('honey', 'rosewood'), ('column', 'lacquer'), ('brown', 'black'), ('pale', 'black')) for g in ('', '1')]; R_.dark = D; T.rose = R_; T.lac = D; return T


# ── walls ──
def lattice(T, w, h, per=24, look=None, back=1):
    """a screen of thin gold bars before lit paper, bay after bay -> block [w][h][3]: paper, air, bars. Sizes in cells"""
    B = np.zeros((w, h, 3), np.uint16); p, l = (look or T.paper1).ids(), T.line1.ids()[0]; i, j = np.meshgrid(np.arange(w), np.arange(h), indexing='ij'); back and B[:, :, 0].__setitem__(slice(None), np.array(p)[(np.floor(dice(i // 2, j // 2, 0, 5) * len(p))).astype(int)]); n = max(1, round(w / per)); G = np.zeros((w, h), bool)
    for b in range(n):
        x0, x1 = round((w - 1) * b / n), round((w - 1) * (b + 1) / n); G[[x0, x1]] = True; c, m = (x0 + x1) // 2, h // 2; a, e = (x1 - x0) // 4, h // 4; G[x0 + a, e:h - e] = True; G[x1 - a, e:h - e] = True; G[x0 + a:x1 - a + 1, [e, h - 1 - e]] = True; G[c, :e] = True; G[c, h - e:] = True; G[x0:x0 + a, m] = True; G[x1 - a:x1, m] = True; r = np.hypot(i - c, j - (h - 1) / 2); G |= np.abs(r - max(2.2, h * .13)) < .6
    G[:, [0, h - 1]] = True; B[G, 2] = l; return B


def silkwall(R, T, w, u0, u1, seeds, h=4.45, foot=.85, top=3.72, bay=1.55, lit=.5, low=None):
    """a stretch of wall: rosewood below, painted silk between posts of black lacquer and gold, over it a band of lattice with lamplight behind. low: silk only from this height on, for what stands before it"""
    H = R.hall; a, b = q_(u0), q_(u1); M, K, G = T.rosewood1, T.lacquer1, T.line1; f, t, v = q_(foot), q_(top), q_(h)
    if b - a < 3: return
    w.cells(a, 0, 0, b, 5, 2, T.black1); w.cells(a, 5, 0, b, 6, 2, G); w.cells(a, 6, 0, b, f, 1, T.rosewood); w.cells(a, f - 4, 0, b, f - 1, 3, K); w.cells(a, f - 1, 0, b, f, 3, G); w.cells(a, f, -1, b, t, 0, T.painted[0], 'full')
    n = max(1, round((b - a) / q_(bay)))
    for i in range(n):
        p, q = a + round((b - a) * i / n), a + round((b - a) * (i + 1) / n); m = 2 if (q - p) > 40 else 1
        for k in range(m): c, d = p + 3 + round((q - p - 6) * k / m) + (k > 0), p + 3 + round((q - p - 6) * (k + 1) / m) - 1; d - c > 8 and w.panel(c, 10, d, f - 6, [(1, 1, G), (2, 0, None), (1, 2, K), (None, 0, T.lacquer1)], 1)
        c, d = p + 3, q - 3; g = low and q_(low) or f; W_, V = d - c - 4, t - f - 8
        if d - c > 14:
            w.frame(c, f + 2, d, t - 2, 1, 2, K); w.frame(c + 1, f + 3, d - 1, t - 3, 1, 2, G); s = seeds and seeds[i % len(seeds)]
            if s: P = art.silk(W_, V, s, crane=s % 3 == 0 and not low, moon=s % 5 == 2, flip=i % 2 == 1); ids = np.array([l.ids()[0] for l in T.painted], np.uint16)[P]; ids[P == 0] = 0; w.stamp(ids[:, :, None], c + 2, f + 4, -1)
        for e in (p, q): w.cells(max(a, e - 3), f, 0, min(b, e + 3), t, 2, K); w.cells(max(a, e - 1), f + 3, 2, min(b, e + 1), t - 3, 3, G)
    w.cells(a, t, 0, b, t + 3, 4, K); w.cells(a, t + 3, 0, b, t + 4, 3, G); w.cells(a, v - 2, 0, b, v, 4, K); w.stamp(lattice(T, b - a, v - t - 6), a, t + 4, 0)
    if lit:
        A = (w.cell((a + b) // 2, t + 10, 10) + H.lo) * CELL; L = (b - a) * CELL; R.lamp('area', at=tuple(A), to=(float(w.N[0]), .25, float(w.N[2])), power=lit * L, size=(L * .95, .3), color=COVE)


def post(H, T, x, z, r=.24, y1=4.8):
    """a round column of black lacquer on a stone drum: rings of gold, a sleeve of cinnabar, a bracket of four arms under the beam"""
    e = r + .10; drum(H, x, z, 0, e, 0, .10, T.black1); drum(H, x, z, 0, e - .025, .10, .125, T.gold1); drum(H, x, z, 0, r + .05, .125, .30, T.black1); drum(H, x, z, 0, r + .025, .30, .35, T.gold1); drum(H, x, z, 0, r, .35, y1 - .55, T.lacquer1); drum(H, x, z, 0, r + .0125, .75, 1.35, T.cinnabar1)
    for y in (.70, 1.35, y1 - .95): drum(H, x, z, 0, r + .025, y, y + .05, T.gold1)
    n = 14
    for k in range(n): a = k * TAU_ / n; dots(H, [(x + (r + .012) * math.sin(a + q * .16), .80 + .5 * (q % 1.0001), z + (r + .012) * math.cos(a + q * .16)) for q in np.linspace(0, 1, 60)], T.gold1)
    drum(H, x, z, 0, r + .05, y1 - .55, y1 - .50, T.gold1); H.box(x - r, y1 - .50, z - r, x + r, y1 - .40, z + r, T.cinnabar1)
    for i, s in enumerate((.42, .60, .78)):
        y = y1 - .40 + i * .13
        for a, b in ((s, .10), (.10, s)): H.box(x - a, y, z - b, x + a, y + .075, z + b, T.cinnabar1); H.box(x - a, y + .075, z - b, x + a, y + .10, z + b, T.gold1)


def beams(R, T, box_, y, cells, power=1.3, deep=.25, field=None):
    """a ceiling of rosewood beams, in every square a dark field with a flower drawn in one line of gold, and one soft lamp"""
    H = R.hall; x0, z0, x1, z1 = box_; nx, nz = cells; s5 = lambda v: round(v / .05) * .05; X = [s5(x0 + (x1 - x0) * i / nx) for i in range(nx + 1)]; Z = [s5(z0 + (z1 - z0) * i / nz) for i in range(nz + 1)]; b = .15; G, M, K = T.line1, T.rosewood1, T.lacquer1
    for i in range(nx):
        for k in range(nz):
            q = (X[i] + b, Z[k] + b, X[i + 1] - b, Z[k + 1] - b); H.box(q[0], y - .05, q[1], q[2], y + deep, q[3], None); H.box(q[0] - .05, y + deep, q[1] - .05, q[2] + .05, y + deep + .05, q[3] + .05, field or T.rosewood); H.ring(q, y - .025, y, -.05, M); H.ring(q, y, y + deep + .05, -.05, T.rosewood); H.ring(q, y + .05, y + .10, .05, M); H.ring(q, y + .10, y + .125, .075, G); H.ring(q, y + deep - .05, y + deep, .10, K); w, d = q[2] - q[0], q[3] - q[1]; cx, cz = s5((q[0] + q[2]) / 2), s5((q[1] + q[3]) / 2)
            n, m = q_(w - .3) // 2 * 2, q_(d - .3) // 2 * 2; I, J = np.meshgrid(np.arange(n) - n / 2 + .5, np.arange(m) - m / 2 + .5, indexing='ij'); r = np.hypot(I, J); C = np.zeros((n, m), int); e = min(n, m) * .5; C[np.abs(r - e * .86) < .7] = 1; an = np.arctan2(I, J); C[(np.abs(r - e * (.62 + .10 * np.cos(an * 8))) < .8)] = 2; ids = np.array([0, T.cinnabar1.ids()[0], G.ids()[0]], np.uint16)[C]; H.stamp(ids[:, None, :], H.c(cx, 0) - n // 2, H.c(y + deep, 1) - 1, H.c(cz, 2) - m // 2)
            lamp(H, T, cx, y + deep, cz); R.lamp('spot', at=(cx, y + deep - .04, cz), power=power * 3.2, angle=80, blend=.9, radius=.06, color=WARM)


def moongate(R, T, x, z, cy, r, deep=.3):
    """a round gate in a wall that faces south: rings of lacquer, cinnabar and gold round it, clouds of gold in its corners"""
    H = R.hall; f = lambda e: (lambda X, Y, Z: np.hypot(X - x, Y - cy) < r + e); H.shape_(x - r - .5, -.05, z - deep, x + r + .5, cy + r + .5, z + .3, None, lambda X, Y, Z: (np.hypot(X - x, Y - cy) < r) & (Y > 0))
    ring = lambda a, b, d0, d1, look: H.shape_(x - r - .5, 0, z + d0, x + r + .5, cy + r + .5, z + d1, look, lambda X, Y, Z: (np.hypot(X - x, Y - cy) >= r + a) & (np.hypot(X - x, Y - cy) < r + b)); ring(-.05, 0, -deep, .10, T.gold1); ring(0, .10, 0, .125, T.lacquer1); ring(.10, .15, 0, .10, T.gold1); ring(.15, .28, 0, .075, T.cinnabar1); ring(.28, .32, 0, .10, T.gold1)
    for k in range(40): a = k * TAU_ / 40; X, Y = x + (r + .215) * math.sin(a), cy + (r + .215) * math.cos(a); Y > .1 and dots(H, [(X + p, Y + q, z + .085) for p in (-.02, 0, .02) for q in (-.02, 0, .02)], T.gold1)


def lustre_(R, T, x, y, z, r=.9, tiers=4, drop=1.1, power=8., name='lustre'):
    """a round lustre: hoops of gilt brass, each smaller and lower, curtains of crystal strings between them, candles on the great hoop; it hangs from y"""
    H = R.hall
    with H.group(name, light=0, cut=0):
        G, C = T.gold1, T.drops; drum(H, x, z, 0, .16, y - .05, y, G); drum(H, x, z, 0, .05, y - drop * .45, y - .05, T.brass1); top = y - drop * .40
        for k in range(tiers):
            a = r * (1 - k / tiers * .82); h0 = top - k * drop * .11; h1 = h0 - drop * (.20 + .055 * k); drum(H, x, z, a - .05, a + .025, h0 - .025, h0 + .05, G); n = int(TAU_ * a / .07)
            for i in range(n): t = i * TAU_ / n; q = h1 - .05 * abs(math.sin(i * math.pi / 7)); H.box(x + a * math.sin(t) - .0125, q, z + a * math.cos(t) - .0125, x + a * math.sin(t) + .0125, h0 - .025, z + a * math.cos(t) + .0125, C)
            for i in range(6): t = i * TAU_ / 6 + k * .5; dots(H, [(x + a * s * math.sin(t), h0 + .02 + (1 - s) * .10, z + a * s * math.cos(t)) for s in np.linspace(0, 1, 90)], T.brass1)
        n = 12
        for i in range(n): t = i * TAU_ / n; X, Z = x + (r + .04) * math.sin(t), z + (r + .04) * math.cos(t); H.box(X - .025, top + .05, Z - .025, X + .025, top + .15, Z + .025, T.ivory1); H.box(X - .0125, top + .15, Z - .0125, X + .0125, top + .215, Z + .0125, T.bulb1)
        ball(H, (x, top - tiers * drop * .11 - drop * .42, z), (.09, .10, .09), C); drum(H, x, z, 0, .03, top - tiers * drop * .11 - drop * .30, top, C)
    R.lamp('area', at=(x, top - drop * .75, z), power=power, size=(r * 1.5, r * 1.5), color=GLOW); R.lamp('area', at=(x, top + .22, z), to=(0, 1, .01), power=power * .14, size=(r * 1.7, r * 1.7), color=COVE)


# ── bars ──
def shelves(R, T, x0, x1, z, y0=.95, y1=2.75, rows=3, d=.30, glow=None, seed=0, power=1.0, frame=None, name=None):
    """the wall behind a bar that faces south: cupboards, a slab, shelves of glass before lit onyx, bottles on them. z: the wall"""
    H = R.hall; M, K, G = frame or T.rosewood1, T.lacquer1, T.line1; w = H.wall(x0, 0, z, 0); L, D = q_(x1 - x0), q_(d); v0, v1 = q_(y0), q_(y1); w.cells(0, 0, 0, L, v0 - 2, D + 3, M); w.cells(0, 0, 0, L, 4, D + 1, T.black1); w.cells(0, v0 - 2, 0, L, v0, D + 5, T.black1); w.cells(0, v0 - 3, 0, L, v0 - 2, D + 4, G); m = max(1, round((x1 - x0) / .55)); [w.panel(round(L * i / m) + 2, 7, round(L * (i + 1) / m) - 2, v0 - 6, [(1, 1, G), (2, 0, None), (None, 0, K)], D + 3) for i in range(m)]
    w.cells(0, v0, 0, L, v1, 1, glow or T.onyx1); n = max(1, round((x1 - x0) / 1.05))
    for i in range(n + 1): u = min(max(round(L * i / n), 2), L - 2); w.cells(u - 2, v0, 0, u + 2, v1, D, M); w.cells(u - 1, v0, D, u + 1, v1, D + 1, G)
    w.cells(-1, v1, 0, L + 1, v1 + 5, D + 1, M); w.cells(-1, v1 + 1, D + 1, L + 1, v1 + 2, D + 2, G); w.cells(-2, v1 + 5, 0, L + 2, v1 + 7, D + 3, K); w.cells(-2, v1 + 4, 0, L + 2, v1 + 5, D + 2, G); step = (y1 - y0) / (rows + .15); g = np.random.default_rng(seed); W_ = (x1 - x0) / n
    for k in range(rows):
        y = y0 + step * k + (.0 if k == 0 else .06)
        if k: w.cells(2, q_(y) - 1, 1, L - 2, q_(y), D - 1, G)
        put(R, f'{name or "bottles"}{k}', *[(x0 + (i + .5) * W_, z + d * .55, 0 if g.random() < .5 else 180, min(1, (W_ - .14) / .98), q_(y) * CELL) for i in range(n)], model=f'lit_bottles_{(k + seed) % 3 + 1}', lo=True, cut=0)
    R.lamp('area', at=((x0 + x1) / 2, (y0 + y1) / 2, z + d + .16), to=(0, -.2, 1), power=power * (x1 - x0), size=((x1 - x0) * .9, (y1 - y0) * .8), color=(1, .66, .34))


def longbar(R, T, x0, x1, z0, z1, h=1.10, front=None, top=None, lit=True, bay=.62, brass=True):
    """a counter facing south: padded or panelled front in frames of gold, a line of light under the slab, a rail for the feet"""
    H = R.hall; M, K, G = T.rosewood1, T.lacquer1, T.line1; S = top or T.black1; H.box(x0, 0, z0, x1, h - .05, z1 - .05, M); H.box(x0, 0, z0, x1, .10, z1 - .10, T.black1); H.box(x0 - .05, h - .05, z0 - .05, x1 + .05, h, z1 + .15, S); H.box(x0 - .025, h - .075, z0, x1 + .025, h - .05, z1 + .10, G); w = H.wall(x0, 0, z1 - .05, 0); L = q_(x1 - x0); n = max(1, round((x1 - x0) / bay)); v = q_(h) - 6
    for i in range(n):
        a, b = round(L * i / n) + 1, round(L * (i + 1) / n) - 1; w.panel(a, 6, b, v, [(1, 2, G), (1, 1, K), (None, 1, front or T.celadon1)])
        for k, y in enumerate(range(12, v - 4, 6)): [w.cells(u, y, 1, u + 1, y + 1, 2, T.gold1) for u in range(a + 5 + 3 * (k % 2), b - 4, 6)]
    if lit: w.cells(0, v + 1, 0, L, v + 2, 3, T.amber1); R.lamp('area', at=((x0 + x1) / 2, h - .10, z1 + .06), to=(0, -1, .25), power=.9 * (x1 - x0), size=((x1 - x0) * .95, .05), color=COVE)
    if brass: H.box(x0 + .1, .20, z1 + .10, x1 - .1, .225, z1 + .125, T.brass1); [H.box(x - .0125, .10, z1 - .10, x + .0125, .225, z1 + .125, T.brass1) for x in np.linspace(x0 + .25, x1 - .25, max(2, round((x1 - x0) / 1.2)))]


# ── the court ──
def bonsai(H, T, x, y, z, k=1.0, name='pads'):
    """an old pine: a trunk that has thought it over twice, boughs, cushions of needles in three greens, a few blossoms"""
    bark = H.look([0x4a3324, 0x5a4030, 0x6b4e3a], speck([2, 2, 1], 81), rough=.9, vary=.1, grain=1); needles = [H.look([c], rough=.8, vary=.14, grain=1) for c in (0x1f4a30, 0x2c6340, 0x3f7e4e)]; petal = H.look([0xf0b6bc], rough=.6, vary=.06, grain=1)
    def limb(P, r0, r1):
        P = np.array(P) * k; t = np.linspace(0, 1, 160); s = np.linspace(0, 1, len(P)); Q = np.stack([np.interp(t, s, P[:, c]) for c in range(3)], 1)
        for _ in range(12): Q[1:-1] = (Q[:-2] + Q[1:-1] * 2 + Q[2:]) / 4
        for p, u in zip(Q[::3], t[::3]): r = (r0 + (r1 - r0) * u) * k; ball(H, (x + p[0], y + p[1], z + p[2]), (r, r, r), bark)
    limb([(0, 0, 0), (.18, .22, .02), (.02, .52, 0), (-.24, .78, .02), (-.10, 1.05, 0), (.10, 1.22, 0)], .15, .05); limb([(.0, .52, 0), (.36, .66, .06), (.74, .66, .10)], .07, .03); limb([(-.22, .76, 0), (-.56, .80, .06), (-.92, .70, .08)], .07, .03); limb([(-.08, 1.04, 0), (.24, 1.04, -.04), (.52, 1.10, -.06)], .05, .025)
    for a in (.3, 1.7, 2.9, 4.2, 5.3): limb([(0, .06, 0), (.18 * math.sin(a), .02, .18 * math.cos(a)), (.34 * math.sin(a), -.05, .34 * math.cos(a))], .07, .03)
    g = np.random.default_rng(4)
    for px, py, pz, r in ((.80, .74, .10, .34), (.46, .72, .02, .20), (-.96, .78, .08, .34), (-.62, .88, .04, .22), (.56, 1.17, -.06, .27), (.12, 1.30, 0, .36), (-.20, 1.20, .06, .24)):
        X0, Y0, Z0 = x + px * k, y + py * k, z + pz * k; r *= k
        for n, look in enumerate(needles):
            def pad(X, Y, Z, n=n): i, j, l = np.floor(X / CELL).astype(int), np.floor(Y / CELL).astype(int), np.floor(Z / CELL).astype(int); d = np.hypot((X - X0) / r, (Z - Z0) / (r * .82)); q = (Y - Y0) / (r * .42); e = np.where(q > 0, d * d + q * q, d * d + (q * 2.6) ** 2) + .30 * (dice(i // 2, j // 2, l // 2, 7) - .5); t = np.clip(np.floor((q + .55) * 1.8 + dice(i, j, l, 9) * .9 - .3), 0, 2); return (e < 1) & (t == n)
            H.shape_(X0 - r * 1.3, Y0 - r * .5, Z0 - r * 1.3, X0 + r * 1.3, Y0 + r * .8, Z0 + r * 1.3, look, pad)
        for _ in range(5): a = g.uniform(0, TAU_); q = r * g.uniform(.2, .85); h = Y0 + r * .42 * math.sqrt(max(0, 1 - (q / r) ** 2)); H.box(X0 + q * math.sin(a), h - .025, Z0 + q * math.cos(a) * .82, X0 + q * math.sin(a) + .05, h + .025, Z0 + q * math.cos(a) * .82 + .05, petal)


def vitrine(R, T, x, z, e=.45, foot=.90, top=1.95, name='vitrine'):
    """a pillar of lacquer with a case of glass on it, its edges of gold, a lamp under its lid"""
    H = R.hall; q = lambda d, y0, y1, look: H.box(x - e - d, y0, z - e - d, x + e + d, y1, z + e + d, look); q(0, 0, .10, T.black1); q(-.05, .10, foot - .05, T.lacquer1); q(-.025, .10, .125, T.gold1); q(-.025, foot - .075, foot - .05, T.gold1); q(0, foot - .05, foot, T.black1); q(-.05, top, top + .05, T.lacquer1); q(-.025, top + .05, top + .075, T.gold1); q(-.10, foot, foot + .025, T.cinnabar1)
    for w, L in H.faces((x - e + .05, z - e + .05, x + e - .05, z + e - .05)).values(): n = q_(L); w.panel(3, 7, n - 3, q_(foot) - 6, [(1, 1, T.gold1), (2, 0, None), (1, 1, T.brass1), (None, 0, T.cinnabar1)])
    for a in (-1, 1): [H.box(x + a * (e - .06) - .0125, foot, z + b * (e - .06) - .0125, x + a * (e - .06) + .0125, top, z + b * (e - .06) + .0125, T.gold1) for b in (-1, 1)]
    s = e - .06
    for a, b in ([(1, 1), (-1, 1)], [(1, -1), (1, 1)], [(-1, 1), (-1, -1)]): R.add('glass', quad((x + b[0] * s, foot, z + b[1] * s), (x + a[0] * s, foot, z + a[1] * s), (x + a[0] * s, top, z + a[1] * s), (x + b[0] * s, top, z + b[1] * s)), dens=0, gives=name)
    R.lamp('area', at=(x, top - .03, z), power=2.6, size=(e, e), color=(1, .93, .82))


def console(H, T, w, u, wide=.9, h=.82, deep=.34):
    """a slim table of black lacquer against a wall: turned-in feet, an apron with a line of gold and a cloud"""
    a, n, d, v = q_(u), q_(wide / 2), q_(deep), q_(h); K, G = T.lacquer1, T.line1; w.cells(a - n - 1, v - 2, 0, a + n + 1, v, d + 1, K); w.cells(a - n - 1, v - 3, 0, a + n + 1, v - 2, d + 1, G); w.cells(a - n, v - 8, 0, a + n, v - 3, d - 1, T.cinnabar1); w.cells(a - n + 1, v - 7, d - 1, a + n - 1, v - 6, d, G)
    for s in (-1, 1): x = a + s * (n - 2); [w.cells(x - 2, 0, z, x + 2, v - 3, z + 3, K) or w.cells(x - 2, 0, z, x + 2, 2, z + 3, G) for z in (0, d - 3)]
    w.cells(a - n + 2, 7, 2, a + n - 2, 9, d - 2, K); w.cells(a - n + 2, 9, 2, a + n - 2, 10, d - 2, G)


def overfront(R, x0, x1, y, top, look, z=27.45, front=28.0):
    """over the open front of a low hall the eye looks past the edge of the ceiling: there the ceiling ends at z, a notch goes up to `top`, its back is a board of cubes. Returns that board as a wall that looks south, u from x0. What stood in the notch (beams, cornices) is gone; it must lie .47 m behind the front of `R.camera walls`, before which nothing is drawn"""
    H = R.hall
    with H.group('overfront', cut=0, mirror=0): H.box(x0 - .1, y, z - .10, x1 + .1, top + .1, front + .1, look); H.box(x0, y - .30, z, x1, top, front, None)
    R.add('mahogany', quad((x0 - .2, top - .05, z - .01), (x1 + .2, top - .05, z - .01), (x1 + .2, top + 2.5, z - .01), (x0 - .2, top + 2.5, z - .01)), dens=0, cut=0); return H.wall(x0, 0, z, 0)
