"""The sports book in cubes: a stadium indoors. Buttoned leather and slats of walnut, rings of light in the roof, tiers with a lamp between the armchairs, betting counters, cups behind glass, banners, horses, a stable.
Sizes in metres unless it says cells. `T = book(H)` holds the looks of cubes_seas and those of this file.
A name that begins with a capital R as first argument also places lamps, letters, screens or things in the room."""
import copy, math
import numpy as np
import ornament as orn
from carpets import star5
from cubes_seas import *

ICE = (.50, .78, 1)
TEAMS = (('red', 'star'), ('navy', 'spade'), ('amberk', 'bolt'), ('green', 'club'), ('plum', 'heart'), ('sky', 'fin'))


def book(H):
    T = seas(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    grain = lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .3, j * .04, k * .3, 91) + .5 * noise(i * .9, j * .3, k * .9, 92), 0, 2.99) // 1
    one('slat', [0x7d4322, 0x8f5029, 0xa05e32], grain, rough=.42, vary=.05, coat=.35); one('hide', [0x18294a, 0x1b2e52], speck([1, 1], 93), rough=.42, vary=.06, coat=.3); one('cognac', [0xa84c1e, 0xb55624], speck([1, 1], 94), rough=.42, vary=.06, coat=.3); one('night', [0x16336f, 0x1a3b7e], speck([1, 1], 95), rough=.95, vary=.05)
    one('ice', [0x7cc4ff], rough=.4, glow=2.4, vary=0, wins=1); T.carpet_ = L([0x5a1a20, 0x641e24, 0x521820], speck([3, 3, 2], 99), rough=.97, vary=.10); one('timber', [0x7a5232, 0x8a6040, 0x9a6e4a], grain, rough=.8, vary=.08); one('straw', [0xd8b45c, 0xc49a44, 0xe6c878], speck([2, 2, 1], 96), rough=.95, vary=.12); one('steel', [0x9aa4b0], rough=.3, metal=1, vary=.05, tilt=.3)
    for n, c in dict(red=0xb3202c, navy=0x1d3b7a, amberk=0xe0a030, green=0x1c7a48, plum=0x5a2468, sky=0x2f8fc0, cream=0xf2ead8).items(): one('cloth_' + n, [c], rough=.9, vary=.08)
    return T


def limb(H, P, r0, r1, look, smooth=12, k=1.0, o=(0, 0, 0), flat=1.0):
    """a bent rod from points, its radius from r0 to r1; look: one, or f(share of the way) -> look"""
    P = np.array(P, float) * k; t = np.linspace(0, 1, 160); s = np.linspace(0, 1, len(P)); Q = np.stack([np.interp(t, s, P[:, c]) for c in range(3)], 1)
    for _ in range(smooth): Q[1:-1] = (Q[:-2] + Q[1:-1] * 2 + Q[2:]) / 4
    L = np.linalg.norm(np.diff(Q, axis=0), axis=1).sum(); n = max(4, int(L / max(CELL, min(r0, r1) * k * .5))); ix = np.linspace(0, 159, n).astype(int)
    for p, u in zip(Q[ix], t[ix]): r = (r0 + (r1 - r0) * u) * k; ball(H, (o[0] + p[0], o[1] + p[1], o[2] + p[2]), (r, r, r * flat), look(u) if callable(look) else look)


# ── walls and roof ──
def clubwall(R, T, w, u0, u1, h, foot=1.15, top=4.25, bay=1.3, slats=True, lit=.35):
    """a stretch of wall: leather buttoned in tall cushions, a line of light, slats of walnut before the dark, under the ceiling a frieze of stars"""
    H = R.hall; a, b = q_(u0), q_(u1); f, t, v = q_(foot), q_(top), q_(h); G, M = T.line1, T.mahogany1
    if b - a < 3: return
    w.cells(a, 0, 0, b, 5, 3, T.black1); w.cells(a, 5, 0, b, 6, 3, G); w.cells(a, 6, 0, b, f, 1, T.night1); n = max(1, round((b - a) / 14))
    for i in range(n): p, q = a + round((b - a) * i / n), a + round((b - a) * (i + 1) / n); w.cells(p + 1, 7, 1, q - 1, f - 5, 2, T.cognac1); w.cells(p + 2, 8, 2, q - 2, f - 6, 3, T.cognac1); [w.cells((p + q) // 2 - 1, y, 3, (p + q) // 2 + 1, y + 1, 4, T.gold1) for y in range(14, f - 9, 10)]
    w.cells(a, f - 4, 0, b, f, 4, M); w.cells(a, f - 1, 0, b, f, 5, G); w.cells(a, f, 0, b, f + 2, 1, T.ice1); w.cells(a, f + 2, -1, b, t, 0, T.night, 'full')
    if slats: [w.cells(u, f + 5, 0, u + 4, t, 3, T.slat1) for u in range(a + (b - a) % 6 // 2, b - 3, 6)]
    w.cells(a, t, 0, b, t + 3, 5, M); w.cells(a, t - 1, 0, b, t, 4, G); w.cells(a, t + 3, 0, b, v, 1, T.hide); w.cells(a, v - 3, 0, b, v, 5, M); w.cells(a, v - 4, 0, b, v - 3, 4, G); n = max(1, round((b - a) / 26)); s = 18; X, Y = orn.mids(s, s); S = np.zeros((s, s, 2), np.uint16); m = star5(X - s / 2, -(Y - s / 2), 8.2); S[m, :1] = T.gold1.ids()[0]; S[star5(X - s / 2, -(Y - s / 2), 5.0), 1] = T.gold1.ids()[1]; mid = (t + 3 + v - 4) // 2 - s // 2
    if v - t > 24: [w.stamp(S, a + round((b - a) * (i + .5) / n) - s // 2, mid, 1) for i in range(n)]
    if lit: A = (w.cell((a + b) // 2, f + 3, 9) + H.lo) * CELL; L = (b - a) * CELL; R.lamp('area', at=tuple(A), to=(-float(w.N[0]) * .5, 1, -float(w.N[2]) * .5), power=lit * L, size=(L * .95, .05), color=ICE)


def fin(R, T, w, u, h, wide=.36, deep=.22):
    """a rib of the stadium: dark walnut with a line of light down its middle, a shoe of brass"""
    a, n, d, v = q_(u), q_(wide / 2), q_(deep), q_(h); w.cells(a - n - 1, 0, 0, a + n + 1, 8, d + 1, T.black1); w.cells(a - n, 8, 0, a + n, v, d, T.walnut1); w.cells(a - n - 1, 8, 0, a + n + 1, 10, d + 1, T.gold1); w.cells(a - n, 10, d, a - n + 1, v, d + 1, T.gold1); w.cells(a + n - 1, 10, d, a + n, v, d + 1, T.gold1); w.cells(a - 1, 14, d - 1, a + 1, v - 6, d, T.ice1); w.cells(a - n - 1, v - 6, 0, a + n + 1, v - 4, d + 2, T.gold1); w.cells(a - n - 1, v - 4, 0, a + n + 1, v, d + 3, T.walnut1)


def rings(R, T, cx, cz, a, b, y, steps=3, rise=.32, gap=1.05, power=.55):
    """the roof of a stadium: ovals that rise one inside the other, a line of light behind every lip, spokes between them, the night in the middle with small stars; -> its height"""
    H = R.hall
    for i in range(steps):
        p, q = a - i * gap, b - i * gap; y0 = y + i * rise; y1 = y0 + rise; e = lambda X, Z, d=0., p=p, q=q: np.hypot((X - cx) / (p + d), (Z - cz) / (q + d)); box_ = (cx - p - .4, cz - q - .4, cx + p + .4, cz + q + .4)
        H.shape_(box_[0], y0 - .1 * (i == 0), box_[1], box_[2], y1, box_[3], None, lambda X, Y, Z: e(X, Z) < 1); H.shape_(box_[0], y1, box_[1], box_[2], y1 + .05, box_[3], T.night, lambda X, Y, Z: e(X, Z, .15) < 1); H.shape_(box_[0], y0 - .05, box_[1], box_[2], y1, box_[3], T.walnut1, lambda X, Y, Z: (e(X, Z) >= 1) & (e(X, Z, .10) < 1)); H.shape_(box_[0], y0 - .05, box_[1], box_[2], y0, box_[3], T.gold1, lambda X, Y, Z: (e(X, Z, .0) >= 1) & (e(X, Z, .05) < 1))
        H.shape_(box_[0], y0 + .05, box_[1], box_[2], y0 + .10, box_[3], T.walnut1, lambda X, Y, Z: (e(X, Z, -.22) >= 1) & (e(X, Z) < 1)); H.shape_(box_[0], y0 + .10, box_[1], box_[2], y0 + .15, box_[3], T.ice, lambda X, Y, Z: (e(X, Z, -.12) >= 1) & (e(X, Z, -.05) < 1)); n = 16
        for k in range(n): t = (k + .5) * TAU_ / n; R.lamp('area', at=(cx + (p - .16) * math.sin(t), y0 + .20, cz + (q - .16) * math.cos(t)), to=(-.5 * math.sin(t), 1, -.5 * math.cos(t)), power=power, size=(p * .4, .05), color=ICE)
    p, q = a - steps * gap + .2, b - steps * gap + .2; top = y + steps * rise; n = 24
    for i in range(steps):      # ribs from ring to ring
        P, Q = a - i * gap, b - i * gap; Y = y + (i + 1) * rise
        for k in range(n): t = k * TAU_ / n; dots(H, [(cx + (P - u) * math.sin(t), Y - .02, cz + (Q - u) * math.cos(t)) for u in np.linspace(.0, gap, 60)], T.slat1, 2)
    g = np.random.default_rng(3)
    for _ in range(90):
        u, t = math.sqrt(g.random()) * .92, g.uniform(0, TAU_); x, z = cx + p * u * math.sin(t), cz + q * u * math.cos(t); H.box(x, top - .025, z, x + .025, top, z + .025, T.bulb1 if g.random() < .7 else T.ice1)
    return top


def floods(R, T, x, y, z, r, power=30, to=(0, -1, 0)):
    """a rack of floodlights hung from the roof, twelve lamps in a frame of steel"""
    H = R.hall; W = H.wall(x, y, z, r); W.cells(-18, -10, 0, 18, 12, 3, T.black1); W.frame(-19, -11, 19, 13, 1, 4, T.steel1)
    for i in range(4):
        for k in range(3): W.cells(-16 + i * 8 + 1, -8 + k * 7, 3, -16 + i * 8 + 7, -8 + k * 7 + 5, 4, T.light1)
    for s in (-14, 13): W.cells(s, 12, 0, s + 1, 60, 1, T.steel1, 'empty')
    a = math.radians(r); R.lamp('spot', at=(x + .2 * math.sin(a), y, z + .2 * math.cos(a)), to=to, power=power, angle=75, blend=.9, radius=.25, color=(1, .95, .86))


def ticker(R, T, name, x, y, z, r, w, h=.36):
    screen(R, T, name, x, y, z, r, w, h, .06, .9, (1, .80, .5), frame=2)


def emblem(kind, n=26):
    """a team's sign -> mask [n][n]"""
    X, Y = orn.mids(n, n); x, y = (X - n / 2) / (n / 2), (Y - n / 2) / (n / 2); c = lambda a, b, r: np.hypot(x - a, y - b) < r; foot = (np.abs(x) < .10 + np.clip(-y - .45, 0, 1) * .55) & (y < -.1) & (y > -.88)
    if kind == 'star': return star5(X - n / 2, -(Y - n / 2), n * .48)
    if kind == 'heart': return ((x * x * 1.35 + (y + .05) ** 2 * 1.35 - .62) ** 3 - x * x * (y + .05) ** 3 * 2.2) < 0
    if kind == 'spade': return (((x * x * 1.5 + (-y + .15) ** 2 * 1.5 - .62) ** 3 - x * x * (-y + .15) ** 3 * 2.4) < 0) | foot
    if kind == 'club': return c(0, .38, .36) | c(-.40, -.12, .36) | c(.40, -.12, .36) | c(0, .05, .22) | foot
    if kind == 'bolt': return orn.inside([(.18, .92), (-.52, -.08), (-.06, -.08), (-.22, -.92), (.52, .14), (.06, .14)], x, y)
    return (orn.inside([(-.85, -.42), (-.30, .10), (.28, .85), (.20, .25), (.42, -.42)], x, y)) | ((np.abs(y + .62 - .08 * np.sin(x * 9)) < .09) & (np.abs(x) < .92))      # a fin over a wave


def banner(H, T, w, u, v, team, k=1.0, d=2):
    """a champion's banner on a rod of brass, cut to a point below; v: its rod"""
    n, m = q_(.42 * k), q_(1.55 * k); a, b = q_(u), q_(v); tone, kind = team; X, Y = np.meshgrid(np.arange(2 * n), np.arange(m), indexing='ij'); s = np.abs(X - n + .5) / n; low = m * .20 * (1 - s); inside_ = Y >= m * .20 - low; B = np.zeros((2 * n, m, 1), np.uint16); C, F = getattr(T, f'cloth_{tone}1').ids()[0], T.cloth_cream1.ids()[0]; G = T.gold1.ids()[0]; B[inside_, 0] = C; e = (s > 1 - 3 / n) | (Y < m * .20 - low + 3); B[inside_ & e, 0] = G; B[inside_ & (np.abs(Y - m * .84) < 1.1), 0] = F; B[inside_ & (np.abs(Y - m * .30) < 1.1) & ~e, 0] = F; z = int(n * 1.35); E = emblem(kind, z); o = np.argwhere(E); B[o[:, 0] + n - z // 2, o[:, 1] + int(m * .57) - z // 2, 0] = F; w.stamp(B, a - n, b - m, d)
    w.cells(a - n - 3, b, d - 1, a + n + 3, b + 2, d + 1, T.brass1); [w.cells(x, b - 1, 0, x + 1, b + 1, d, T.brass1) for x in (a - n + 4, a + n - 5)]; [w.cells(x, b - 1, d - 1, x + 2, b + 3, d + 2, T.gold1) for x in (a - n - 5, a + n + 3)]


def pennants(H, T, x0, x1, z, y, sag=.35, step=.34):
    """a string of small flags across the room"""
    tones = [getattr(T, f'cloth_{n}1') for n in ('red', 'amberk', 'navy', 'cream', 'green')]; n = round((x1 - x0) / step); f = lambda x: y - sag * (1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2); dots(H, [(x, f(x), z) for x in np.arange(x0, x1, .01)], T.cloth_cream1)
    for i in range(n):
        c = x0 + (i + .5) * step
        for k in range(13): h = .125 * (1 - k / 13); H.box(c - h, f(c) - .025 * (k + 1), z - .0125, c + h, f(c) - .025 * k, z + .0125, tones[i % 5])


# ── seats and counters ──
def tier(R, T, x, z, y, n=4, ends=True):
    """a row of leather armchairs looking north, `y` above the floor, a walnut box with a lamp between each two"""
    H = R.hall; w = n * 1.3 + .1; x0, x1, z0, z1 = x - w / 2, x + w / 2, z - .9, z + .9
    if y:
        H.box(x0, 0, z0, x1, y - .025, z1, T.walnut1); H.box(x0, y - .025, z0, x1, y, z1, T.carpet_)
        for W, L in H.faces((x0, z0, x1, z1)).values(): N = q_(L); W.cells(0, q_(y) - 2, 0, N, q_(y), 1, T.gold1); W.cells(0, 0, 0, N, 3, 1, T.black1); W.cells(2, q_(y) - 3, 0, N - 2, q_(y) - 2, 1, T.ice1); m = max(1, round(L / .9)); y > .3 and [W.panel(round(N * i / m) + 3, 5, round(N * (i + 1) / m) - 3, q_(y) - 4, [(1, 1, T.line1)]) for i in range(m)]
    put(R, 'recliner_cognac', *[(x + (i - (n - 1) / 2) * 1.3, z + .04, 180, 1, y) for i in range(n)], cut=1); C = [x + (i - (n - 2) / 2) * 1.3 for i in range(n - 1)]
    for c in C: H.box(c - .15, y, z - .25, c + .15, y + .56, z + .30, T.walnut1); H.box(c - .175, y + .56, z - .275, c + .175, y + .60, z + .325, T.black1); H.box(c - .175, y + .535, z - .275, c + .175, y + .56, z + .325, T.line1)
    put(R, 'seatlamp', *[(c, z + .12, 0, .62, y + .60) for c in C], model='drum_lamp', lo=True); [R.lamp('point', at=(c, y + .86, z + .12), power=.30, radius=.08, color=COVE) for c in C]


def cashdesk(R, T, x0, x1, z0, z1, title, tone, look, h=1.10):
    """a stretch of the betting counter: walnut and leather, its name in light on the front, a slab of black marble"""
    H = R.hall; H.box(x0, 0, z0, x1, h - .05, z1 - .05, T.walnut1); H.box(x0, 0, z0, x1, .10, z1, T.black1); H.box(x0 - .025, h - .05, z0 - .05, x1 + .025, h, z1 + .12, T.black1); H.box(x0, h - .075, z0, x1, h - .05, z1 + .075, T.gold1); w = H.wall((x0 + x1) / 2, 0, z1 - .05, 0); n = q_((x1 - x0) / 2); v = q_(h) - 5; w.cells(-n, 4, 0, n, 5, 2, T.gold1); m = max(2, round((x1 - x0) / .32))
    for i in range(m): a, b = -n + round(2 * n * i / m), -n + round(2 * n * (i + 1) / m); w.cells(a + 1, 6, 0, b - 1, 12, 2, T.hide1)
    w.cells(-n + 3, 13, 0, n - 3, v - 1, 2, T.night1); w.frame(-n + 2, 12, n - 2, v, 1, 3, T.gold1); words(R, title, (x0 + x1) / 2, .47, z1 + .005, 0, .27, .03, 'neon', wide=x1 - x0 - .7, tone=tone); R.lamp('area', at=((x0 + x1) / 2, h - .08, z1 + .16), to=(0, -1, -.5), power=1.4, size=(x1 - x0 - .4, .05), color=tone)
    for s in (x0 + .06, x1 - .06): H.box(s - .06, 0, z0, s + .06, h - .05, z1 + .025, look); H.box(s - .085, .10, z0, s + .085, .15, z1 + .05, T.gold1)


def cup(H, T, x, y, z, k=1.0, look=None, kind=0):
    """a trophy on its block"""
    G = look or T.gold1; H.box(x - .07 * k, y, z - .07 * k, x + .07 * k, y + .05, z + .07 * k, T.mahogany1); y += .05; P = ((.055, .0), (.05, .025), (.02, .05), (.018, .12), (.05, .15), (.085, .20), (.095, .30), (.085, .34)) if kind == 0 else ((.06, 0), (.03, .03), (.025, .20), (.06, .22), (.02, .26), (.05, .32), (.06, .38), (.03, .44))
    P = np.array(P) * k; H.shape_(x - .12 * k, y, z - .12 * k, x + .12 * k, y + P[-1, 1], z + .12 * k, G, lambda X, Y, Z: np.hypot(X - x, Z - z) <= np.maximum(np.interp(Y - y, P[:, 1], P[:, 0]), .0177))
    if kind == 0: [dots(H, [(x + s * (.09 + .05 * math.sin(a)) * k, y + (.26 + .06 * math.cos(a)) * k, z) for a in np.linspace(0, math.pi, 30)], G) for s in (-1, 1)]
    else: ball(H, (x, y + .50 * k, z), (.05 * k, .05 * k, .05 * k), G)


def trophies(R, T, x, z, w=2.4, d=.6, h=1.75, name='case', seed=0):
    """a case of glass full of cups"""
    H = R.hall; x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; H.box(x0, 0, z0, x1, .55, z1, T.walnut1); H.box(x0, 0, z0, x1, .10, z1, T.black1); H.box(x0 - .025, .55, z0 - .025, x1 + .025, .60, z1 + .025, T.black1); H.box(x0, .60, z0, x1, h, z0 + .05, T.hide1); H.box(x0 - .025, h, z0 - .025, x1 + .025, h + .10, z1 + .025, T.walnut1); H.box(x0 - .05, h + .10, z0 - .05, x1 + .05, h + .125, z1 + .05, T.gold1); W = H.wall(x, 0, z1, 0); n = q_(w / 2); [W.panel(-n + round(2 * n * i / 4) + 2, 6, -n + round(2 * n * (i + 1) / 4) - 2, 20, [(1, 1, T.line1), (2, 0, None), (None, 0, T.hide1)]) for i in range(4)]
    for a in (x0 + .0125, x1 - .0125): H.box(a - .0125, .60, z1 - .025, a + .0125, h, z1, T.gold1)
    H.box(x0 + .05, 1.18, z0 + .05, x1 - .05, 1.205, z1 - .10, T.gold1); g = np.random.default_rng(seed); silver = T.chrome1
    for i in range(6): cup(H, T, x0 + .25 + i * (w - .5) / 5, .60, z + (.05 if i % 2 else -.06), g.uniform(.95, 1.3), (T.gold1, silver, T.gold1, T.bronze1)[int(g.integers(4))], int(g.integers(2)))
    for i in range(5): cup(H, T, x0 + .40 + i * (w - .8) / 4, 1.205, z - .04, g.uniform(.75, .95), (T.gold1, silver, T.gold1)[int(g.integers(3))], i % 2)
    R.add('glass', quad((x0, .60, z1 - .01), (x1, .60, z1 - .01), (x1, h, z1 - .01), (x0, h, z1 - .01)), dens=0, gives=name); R.lamp('area', at=(x, h - .03, z + .08), power=2.2, size=(w * .9, .2), color=WARM)


# ── horses ──
BAY, GREY, CHESTNUT = ((0xa85c28, 0xb66a32), (0xd8d2c8, 0xc6c0b6), (0xc8702c, 0xd67e38))
def horse(H, T, x, y, z, way=1, k=1.0, coat=BAY, leap=True, tack=0xb3202c):
    """a horse along x at the top of its leap, `y` the height of its breast; way: 1 looks east. Rump, shoulder and jaw stand out of the barrel, the belly is a tone darker, mane, tail and legs are black"""
    L = H.look; hair = dict(rough=.5, vary=.05, grain=1, coat=.3);
    dark = [sum(int((c >> n & 255) * .66) << n for n in (16, 8, 0)) for c in coat]; B = L(list(coat), speck([2, 1], 97, 2), **hair); U = L(dark, speck([2, 1], 97, 2), **hair); D = L([0x1c120e], rough=.6, vary=.06, grain=1); W = L([0xf6eee0], rough=.6, vary=.03, grain=1); S = L([tack], rough=.8, vary=.06, grain=1); o = (x, y, z); a = math.radians(14 if leap else 0); c, s = math.cos(a), math.sin(a); tip = lambda P: [(way * (p * c - q * s), p * s + q * c, r) for p, q, r in P]; go = lambda P, r0, r1, look, **kw: limb(H, tip(P), r0, r1, look, o=o, k=k, **kw)
    go([(-.50, -.05, 0), (0, -.08, 0), (.44, -.04, 0)], .235, .225, U, flat=.86); go([(-.50, .03, 0), (0, .02, 0), (.46, .07, 0)], .225, .215, B, flat=.95)
    for e in (-1, 1): go([(-.66, .02, .08 * e), (-.46, .02, .08 * e)], .225, .21, B, smooth=0); go([(.40, -.02, .09 * e), (.50, .14, .07 * e)], .19, .18, B, smooth=0)      # rump and shoulder
    go([(.46, .10, 0), (.74, .44, 0), (.98, .72, 0)], .215, .125, B, flat=.76); go([(.98, .76, 0), (1.10, .69, 0)], .135, .125, B, flat=.86); go([(1.08, .70, 0), (1.26, .58, 0), (1.42, .46, 0)], .115, .078, B, flat=.88); go([(1.05, .60, 0), (1.08, .62, 0)], .10, .10, B, flat=.8)
    go([(1.10, .815, 0), (1.27, .69, 0), (1.44, .54, 0)], .035, .030, W, smooth=0); go([(1.425, .425, 0), (1.44, .43, 0)], .066, .062, U, smooth=0)
    for e in (-1, 1): go([(.96, .86, .06 * e), (1.0, 1.03, .075 * e)], .042, .016, B, smooth=0); go([(1.13, .745, .098 * e), (1.15, .735, .098 * e)], .024, .024, D, smooth=0); go([(1.46, .47, .045 * e), (1.465, .47, .045 * e)], .015, .015, D, smooth=0)
    for i in range(9): u = i / 8; go([(.44 + .52 * u, .36 + .55 * u, 0), (.36 + .52 * u, .40 + .56 * u, 0)], .055, .035, D, smooth=0)      # mane, blown back in tufts
    go([(.98, .93, 0), (1.12, .84, 0)], .04, .025, D, smooth=0); go([(-.82, .14, 0), (-1.06, .20, 0), (-1.32, .04, 0), (-1.50, -.22, 0)], .055, .085, D); go([(-1.45, -.15, 0), (-1.58, -.38, 0)], .075, .03, D)
    fore = [[(.46, -.10, .13), (.80, -.10, .14), (.74, -.42, .14), (.62, -.50, .14)], [(.46, -.10, -.13), (.86, -.02, -.14), (.84, -.36, -.14), (.72, -.46, -.14)]] if leap else [[(.46, -.10, e), (.47, -.55, e), (.47, -1.0, e)] for e in (.13, -.13)]
    hind = [[(-.58, -.02, .14), (-.84, -.26, .15), (-1.10, -.34, .15), (-1.42, -.58, .15)], [(-.58, -.02, -.14), (-.80, -.32, -.15), (-1.06, -.44, -.15), (-1.34, -.72, -.15)]] if leap else [[(-.58, -.05, e), (-.54, -.45, e), (-.66, -.65, e), (-.62, -1.0, e)] for e in (.14, -.14)]
    for P, r, sock in [(p, .105, i == 0) for i, p in enumerate(fore)] + [(p, .155, i == 1) for i, p in enumerate(hind)]: go(P, r, .042, lambda u, sock=sock: B if u < .52 else D if u < .74 or u > .93 else W if sock else D, smooth=4)
    go([(-.12, .24, 0), (.18, .25, 0)], .145, .145, S, smooth=0); go([(-.14, .325, 0), (.02, .32, 0), (.16, .36, 0)], .085, .065, D, smooth=2)      # cloth and saddle
    for e in (-1, 1): go([(.04, .30, .21 * e), (.05, -.05, .28 * e)], .018, .018, D, smooth=0); go([(.02, -.09, .28 * e), (.08, -.09, .28 * e)], .02, .02, T.brass1, smooth=0); go([(1.32, .53, .10 * e), (.86, .54, .16 * e), (.30, .38, .12 * e)], .013, .013, S, smooth=3); go([(1.02, .83, .11 * e), (1.32, .55, .098 * e)], .013, .013, S, smooth=0)
    for m, r_, g in ((1.20, .62, .125), (1.32, .53, .112)): t = np.linspace(0, TAU_, 90); dots(H, np.array([(o[0] + p * k, o[1] + q * k, o[2] + r * k) for p, q, r in tip([(m + .62 * g * math.sin(b), r_ + .78 * g * math.sin(b), g * .92 * math.cos(b)) for b in t])]), S)      # a slim bridle


def stallhorse(H, T, x, z, coat, blaze=True, turn=0, mane=0x1e120c):
    """a horse that looks out over the half door of its stall, its head turned aside by so many degrees, so that one sees its profile: eye, jaw, nostril, a slim red halter"""
    L = H.look; hair = dict(rough=.5, vary=.05, grain=1, coat=.3); dark = [sum(int((c >> n & 255) * .72) << n for n in (16, 8, 0)) for c in coat]; B = L(list(coat), speck([2, 1], 98, 2), **hair); U = L(dark, speck([2, 1], 98, 2), **hair); D = L([0x1e120c], rough=.6, vary=.06, grain=1); M = L([mane], rough=.6, vary=.06, grain=1); W = L([0xf6eee0], rough=.6, vary=.03, grain=1); o = (x, 0, z); a = math.radians(turn); c, s = math.cos(a), math.sin(a)
    def go(P, r0, r1, look, smooth=0, bend=1., **kw):      # the turn grows along the neck
        limb(H, [(p * c + (q + .12) * s, y, -p * s + (q + .12) * c - .12) for p, y, q in P], r0, r1, look, smooth, o=o, **kw)
    limb(H, [(0, .95, -.62), (0, 1.28, -.40), (0, 1.70, -.12)], .235, .135, B, o=o); limb(H, [(0, .95, -.40), (0, 1.22, -.22), (0, 1.50, -.06)], .16, .10, U, o=o); go([(0, 1.77, -.12), (0, 1.74, .02)], .135, .13, B); go([(0, 1.74, .02), (0, 1.62, .22), (0, 1.45, .40)], .115, .080, B, 4); go([(0, 1.60, -.02), (0, 1.58, .03)], .10, .10, B)
    go([(0, 1.42, .41), (0, 1.40, .42)], .072, .068, U if mane != 0x1e120c else D); blaze and go([(0, 1.835, .08), (0, 1.70, .245), (0, 1.53, .435)], .034, .032, W)
    for e in (-1, 1): go([(.07 * e, 1.88, -.12), (.095 * e, 2.04, -.09)], .042, .018, B); go([(.118 * e, 1.745, .06), (.118 * e, 1.735, .08)], .026, .026, D); go([(.050 * e, 1.455, .455), (.050 * e, 1.45, .46)], .016, .016, D); go([(.125 * e, 1.80, -.05), (.112 * e, 1.60, .20)], .013, .013, T.cloth_red1)
    limb(H, [(0, 1.34, -.60), (0, 1.66, -.36), (0, 1.92, -.20)], .07, .05, M, o=o); go([(0, 1.92, -.16), (0, 1.88, .03)], .05, .03, M)
    t = np.linspace(0, TAU_, 100); [dots(H, np.array([(x + p * c + (q + .12) * s, y, z - p * s + (q + .12) * c - .12) for p, y, q in [(g * math.cos(b) * .98, yy + .70 * g * math.sin(b), zz + .72 * g * math.sin(b)) for b in t]]), T.cloth_red1) for yy, zz, g in ((1.56, .28, .118),)]


def stable(R, T, x, z, w=6.0, d=1.6, n=3):
    """a row of stalls under a roof of shingles, a horse at every door but the last, lanterns, straw"""
    H = R.hall; x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; M, D = T.timber1, T.walnut1; H.box(x0, 0, z0, x1, .05, z1, T.straw1); H.box(x0, 0, z0, x1, 2.75, z0 + .05, T.timber); W_ = (w - .15) / n
    for i in range(n + 1): c = x0 + .075 + i * W_; H.box(c - .075, 0, z1 - .15, c + .075, 2.55, z1, D); H.box(c - .05, 0, z0, c + .05, 2.1 if 0 < i < n else 2.55, z1 - .15, M); H.box(c - .10, 0, z1 - .175, c + .10, .15, z1 + .025, T.black1); H.box(c - .10, 2.40, z1 - .175, c + .10, 2.45, z1 + .025, T.gold1)
    for i in range(n):
        a, b = x0 + .15 + i * W_, x0 + i * W_ + W_; f = H.wall((a + b) / 2, 0, z1 - .05, 0); m = q_((b - a) / 2); f.cells(-m, 3, -2, m, 44, 0, M); [f.cells(u, 3, 0, u + 1, 44, 1, D) for u in range(-m, m, 5)]; f.frame(-m, 3, m, 44, 3, 2, D); f.cells(-m, 44, -3, m, 46, 3, D); B = np.zeros((2 * m, 41, 1), np.uint16); B[orn.curve([(2, 2), (2 * m - 3, 38)], 2 * m, 41, 3)] = D.ids()[0]; f.stamp(B, -m, 3, 1); f.cells(m - 6, 26, 2, m - 3, 30, 3, T.brass1)
        g = np.random.default_rng(i); H.shape_(a, .05, z0 + .05, b, .30, z1 - .2, T.straw1, lambda X, Y, Z: Y < .10 + .14 * dice(np.floor(X / .05).astype(int), i, np.floor(Z / .05).astype(int), 4))
        stallhorse(H, T, (a + b) / 2 + (-.10, .06, .10)[i % 3], z1 - .10, (BAY, GREY, CHESTNUT)[i % 3], i != 1, (36, -34, -38)[i % 3], (0x1e120c, 0x8e8880, 0xf0d8a4)[i % 3]); R.lamp('area', at=((a + b) / 2, 2.35, z + .2), power=2.8, size=(1.2, .5), color=(1, .80, .52)); R.lamp('spot', at=((a + b) / 2, 2.36, z1 + .95), to=(0, -.62, -1), power=9, angle=58, blend=.8, radius=.06, color=(1, .88, .70))
    for i in range(16):      # shingles, row over row
        t = i / 15; zz = z1 + .30 - t * (d + .30); yy = 2.48 + t * .52; H.box(x0 - .10, yy, zz - .15, x1 + .10, yy + .05, zz, T.slat1 if i % 2 else T.timber1); [H.box(c, yy, zz - .025, c + .025, yy + .05, zz, D) for c in np.arange(x0 - .05 + (i % 2) * .15, x1 + .1, .30)]
    H.box(x0 - .125, 2.44, z1 + .28, x1 + .125, 2.50, z1 + .325, D)
    for i in (1, 2): c = x0 + .075 + i * W_; H.box(c - .06, 1.62, z1 + .02, c + .06, 1.65, z1 + .14, T.gold1); H.box(c - .05, 1.65, z1 + .03, c + .05, 1.82, z1 + .13, T.bulb1); H.box(c - .06, 1.82, z1 + .02, c + .06, 1.86, z1 + .14, T.gold1); R.lamp('point', at=(c, 1.74, z1 + .24), power=.5, radius=.07, color=COVE)


def fence(H, T, x, z, wide=1.7, h=.55, y=0):
    """rails in red and white between two wings, across the way of a horse that goes along x"""
    R_, W = T.cloth_red1, T.cloth_cream1
    for s in (-1, 1): c = z + s * (wide / 2 + .06); H.box(x - .30, y, c - .04, x + .30, y + .05, c + .04, W); [H.box(x + a - .03, y, c - .03, x + a + .03, y + h + .22, c + .03, W) for a in (-.25, 0, .25)]; H.box(x - .30, y + h + .10, c - .03, x + .30, y + h + .15, c + .03, R_); [H.box(x + a - .04, y + h + .22, c - .04, x + a + .04, y + h + .26, c + .04, T.gold1) for a in (-.25, 0, .25)]
    for k in range(3): yy = y + h * (k + 1) / 3 - .06; [H.box(x - .035, yy, z - wide / 2 + i * wide / 7, x + .035, yy + .07, z - wide / 2 + (i + 1) * wide / 7, R_ if (i + k) % 2 else W) for i in range(7)]


def field(w, d):
    """a football field as a rug [w][d], its length along the first way -> 0, 1 turf in two greens 2 chalk 3 left end 4 right end 5 gold"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); m = 10; end = int(w * .085); L = w - 2 * m - 2 * end; u = i - m - end; yard = L / 10; out = (np.floor(u / yard).astype(int) % 2) * 1; out[u < 0] = 3; out[u >= L] = 4
    for k in range(11): out[np.abs(u - k * yard) < 1.6] = 2
    for k in range(51): c = np.abs(u - k * yard / 5) < .8; out[c & (((np.abs(j - d * .38) < 5) | (np.abs(j - d * .62) < 5)) | (b < m + 14)) & (u >= 0) & (u < L)] = 2
    DIG = {'0': ('111', '101', '101', '101', '111'), '1': ('010', '110', '010', '010', '111'), '2': ('111', '001', '111', '100', '111'), '3': ('111', '001', '111', '001', '111'), '4': ('101', '101', '111', '001', '001'), '5': ('111', '100', '111', '001', '111')}; q = 6
    for k in range(1, 10):
        for n, c in enumerate(str(min(k, 10 - k) * 10)):
            for y, r in enumerate(DIG[c]):
                for x, v in enumerate(r):
                    if v == '1': X = int(m + end + k * yard + (-24 if n == 0 else 6) + x * q); Y = int(d * .70) + y * q; out[X:X + q, Y:Y + q] = 2
    for c, r in ((m + end // 2, 1), (w - m - end // 2, -1)):
        for q_ in (.25, .5, .75): f = star5((i - c), (j - d * q_), end * .34); out[f] = 5
    s = star5(i - w / 2, j - d / 2, d * .17); out[s] = 5; out[star5(i - w / 2, j - d / 2, d * .12)] = 3; out[(b < m)] = 2; out[b < 3] = 5; return out


def snackcart(R, T, x, z, w=1.75, d=.75):
    """a cart with a striped roof: hot dogs that go round, cheese"""
    H = R.hall; x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; A, B = T.cloth_red1, T.cloth_cream1; H.box(x0, .22, z0, x1, .95, z1, A); H.box(x0 - .025, .95, z0 - .025, x1 + .025, 1.0, z1 + .025, T.steel1); H.box(x0, .22, z0, x1, .27, z1 + .025, T.gold1); W = H.wall(x, 0, z1, 0); n = q_(w / 2); W.frame(-n + 2, 13, n - 2, 36, 1, 1, T.gold1)
    for s in (-1, 1):
        c = x + s * (w / 2 - .32); H.shape_(c - .26, 0, z1 - .06, c + .26, .5, z1 + .06, T.black1, lambda X, Y, Z: np.abs(np.hypot(X - c, Y - .24) - .21) < .035); H.shape_(c - .26, 0, z1 - .06, c + .26, .5, z1 + .06, T.gold1, lambda X, Y, Z: (np.hypot(X - c, Y - .24) < .18) & ((np.abs(np.mod(np.arctan2(X - c, Y - .24) / TAU_ * 8, 1) - .5) < .12) | (np.hypot(X - c, Y - .24) < .05)))
        [H.box(x + s * (w / 2 - .03) - .0125, 1.0, zz - .0125, x + s * (w / 2 - .03) + .0125, 2.25, zz + .0125, T.gold1) for zz in (z0 + .03, z1 - .03)]
    m = 14
    for i in range(m): a, b = x0 - .10 + (w + .2) * i / m, x0 - .10 + (w + .2) * (i + 1) / m; L = A if i % 2 else B; H.box(a, 2.25, z0 - .15, b, 2.30, z1 + .20, L); H.box(a, 2.12, z1 + .175, b, 2.25, z1 + .20, L); H.box(a + .025, 2.08, z1 + .175, b - .025, 2.12, z1 + .20, L); H.box(a, 2.30, z0 - .05, b, 2.35, z1 + .05, L)
    sausage = H.look([0xb0482a, 0xc05a34], speck([1, 1], 5), rough=.35, vary=.06, grain=1); bun = H.look([0xe0b070], rough=.8, vary=.08, grain=1); H.box(x0 + .1, 1.0, z - .18, x - .05, 1.05, z + .22, T.steel1)
    for i in range(7): H.box(x0 + .16 + i * .09, 1.05, z - .14, x0 + .21 + i * .09, 1.10, z + .16, sausage)
    for i in range(4): H.box(x + .10 + i * .15, 1.0, z - .10, x + .21 + i * .15, 1.06, z + .16, bun); H.box(x + .14 + i * .15, 1.06, z - .12, x + .17 + i * .15, 1.085, z + .18, sausage)
    for i, c in enumerate((T.cloth_red1, T.cloth_amberk1)): H.box(x1 - .14 + i * .08 - .08, 1.0, z0 + .10, x1 - .09 + i * .08 - .08, 1.17, z0 + .15, c)
    words(R, 'Nachos & dogs', x, .55, z1 + .012, 0, .17, .012, 'neon_soft', wide=w - .3, tone=(1., .80, .42)); R.lamp('area', at=(x, 2.06, z + .1), power=2.6, size=(w * .8, .3), color=WARM)


def tack(R, T, x, z):
    """what a stable needs: a saddle on its bock, a bale, a bucket, two apples"""
    H = R.hall; M = T.timber1; leather_ = T.cognac1; H.box(x - .75, .62, z - .04, x + .05, .70, z + .04, M); [H.box(x + a - .03, 0, z + b - .03, x + a + .03, .66, z + b + .03, M) for a in (-.68, -.02) for b in (-.22, .22)]; [H.box(x + a - .03, .30, z - .22, x + a + .03, .36, z + .22, M) for a in (-.68, -.02)]
    H.shape_(x - .70, .55, z - .30, x + .0, 1.02, z + .30, leather_, lambda X, Y, Z: (np.abs(Y - (.86 - .9 * (Z - z) ** 2 * 2.2 + .28 * (X - x + .35) ** 2)) < .035) & (np.abs(X - x + .35) < .30)); H.box(x - .10, .86, z - .06, x - .04, 1.0, z + .06, T.walnut1); [H.box(x - .38, .32, z + s * .29 - .0125, x - .355, .62, z + s * .29 + .0125, leather_) for s in (-1, 1)]; [H.box(x - .42, .28, z + s * .29 - .0125, x - .315, .305, z + s * .29 + .0125, T.steel1) for s in (-1, 1)]
    H.box(x + .20, 0, z - .30, x + .80, .42, z + .15, T.straw1); [H.box(x + a, -.0, z - .3125, x + a + .025, .435, z + .1625, T.walnut1) for a in (.32, .64)]; drum(H, x + .42, z + .30, 0, .11, 0, .24, T.steel1); drum(H, x + .42, z + .30, 0, .085, .20, .25, T.night1); [ball(H, (x + a, .46, z + b), (.045, .045, .045), T.cloth_red1) for a, b in ((.40, -.05), (.52, .02))]
