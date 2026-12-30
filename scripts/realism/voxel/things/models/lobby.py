"""what stands in the registration lobby"""
from vkit import *
BRASS = 'gold #cda45a'; DEEP = 'gold #94703a'; WAL = grain('wood #5a3820', 'wood #4c2e1a', 'wood #66422a', ax='x', w=(5, 3, 2)); WALY = grain('wood #5a3820', 'wood #4c2e1a', 'wood #66422a', ax='y', w=(5, 3, 2)); CREAM = '#e4dac6'


def cloth(st, c, dark=.88, share=.22, dye=False, seed=0):
    """a woven stuff: one tone and a slightly darker one here and there"""
    n = lambda q: '#%02x%02x%02x' % tuple(int(int(c[i:i + 2], 16) * q) for i in (1, 3, 5)); d = ' dye' if dye else ''; return speck(f'{st} {c}{d}', f'{st} {n(dark)}{d}', w=(1 - share, share), seed=seed)
def darker(c, q): return '#%02x%02x%02x' % tuple(int(int(c[i:i + 2], 16) * q) for i in (1, 3, 5))


def cushion(v, x0, x1, y0, y1, z0, z1, c, pipe=None, r=.05, puff=0.):
    """a filled cushion: soft corners, a seam round its middle; puff: how far the top is domed"""
    v.box(x0, x1, y0, y1, z0, z1, c, r=r)
    if puff: v.ball((x0 + x1) / 2, y1 - .01, (z0 + z1) / 2, (x1 - x0) / 2 * .9, puff, (z1 - z0) / 2 * .9, c, p=2.6)
    if pipe: h = v.h; m = (y0 + y1) / 2; v.sdf(lambda x, y, z: (np.abs(y - m) <= h * .5) & ((x < x0 + h) | (x > x1 - h) | (z < z0 + h) | (z > z1 - h)), (x0, y0, z0), (x1, y1, z1), pipe, 'paint')


def pillow(v, x, y, z, w, c, seam, ry=0, rx=-22, rz=0, th=.075):
    """a scatter cushion on its edge, plump in the middle, its corners drawn out"""
    if v.h > .02 and not rz:      # in cubes of 2.5 cm a leaning one falls to crumbs: upright, puffed in whole steps, its seam all round
        with v.at(x, y, z, ry=ry): h = v.h; n = round(w / h / 2); k = n * h; v.box(-k, k, 0, 2 * k, -h, h, seam); [v.box(-k + a * h, k - a * h, a * h, 2 * k - a * h, -(1 + d) * h, (1 + d) * h, c) for a, d in ((1, 1), (3, 2))]
        return
    with v.at(x, y + w * .5, z, ry=ry, rx=rx, rz=rz):
        k = w / 2; f = lambda X, Y, Z: (np.maximum(np.abs(X), np.abs(Y)) <= k * (1 - .10 * (1 - np.minimum(np.abs(X), np.abs(Y)) / k) ** 2 * 0 - .07 * (1 - (np.minimum(np.abs(X), np.abs(Y)) / k) ** 2))) & (np.abs(Z) <= np.maximum(th * (1 - (np.abs(X) / k) ** 2.4) * (1 - (np.abs(Y) / k) ** 2.4), v.h * .52)); v.sdf(f, (-k, -k, -th), (k, k, th), c); v.sdf(lambda X, Y, Z: f(X, Y, Z) & (np.maximum(np.abs(X), np.abs(Y)) > k * .93 - v.h * .5) & (np.abs(Z) < v.h * .6), (-k, -k, -th), (k, k, th), seam, 'paint')


def seating(v, W, n, st='cloth', c=CREAM, D=.90, H=.86, sit=.45, cush=None, pillows=(), tuft=False, dye=True):
    """a sofa: plinth, arms with a rolled top, back, loose cushions with a dark joint between them; W wide, for n"""
    body = cloth(st, c, .93, .15, dye=dye); loose = cloth(st, cush or darker(c, 1.04), .94, .12, dye=dye, seed=5); d_ = ' dye' if dye else ''; pipe = f'{st} {darker(c, .62)}{d_}'; deep = f'{st} {darker(c, .42)}{d_}'; w = W / 2; d = D / 2; aw = .20; h = v.h
    for x in (-1, 1):
        for z in (-1, 1): a = x * (w - .10); b = z * (d - .10); v.box(a - .025, a + .025, 0, .10, b - .025, b + .025, BRASS)
    v.box(-w + .05, w - .05, .10, .125, -d + .05, d - .05, 'wood #3a271b'); v.box(-w + .05, w - .05, .125, .275, -d + .05, d - .025, body); v.box(-w + aw, w - aw, .275, .30, -d + .05, d - .05, deep)
    v.box(-w + aw, w - aw, .30, H - .10, -d, -d + .15, body); v.box(-w + aw - .05, w - aw + .05, H - .15, H - .05, -d - .025, -d + .15, body, r=.05)
    for x in (-1, 1): v.box(*sorted((x * (w - .025), x * (w - aw + .025))), .125, .55, -d, d - .025, body); v.box(*sorted((x * w, x * (w - aw))), .525, .65, -d, d, body, r=.0625); q = sorted((x * w, x * (w - aw))); v.sdf(lambda X, Y, Z: (X > q[0]) & (X < q[1]) & (Z > d - .026) & (np.abs(Y - .5125) < h * .5), (q[0], .45, d - .05), (q[1], .55, d), pipe, 'paint'); v.box(*q, .125, .15, d - .05, d, pipe, mode='paint')
    iw = W - 2 * aw; q = round(iw / n / h) * h
    for i in range(n):
        a = -q * n / 2 + q * i; b = a + q; a += h * (i > 0) * .5; b -= h * (i < n - 1) * .5
        v.box(a, b, .30, sit, -d + .15, d, loose, r=.03); v.sdf(lambda X, Y, Z: (np.abs(Y - .3875) < h * .5) & (Z > d - h * 1.01), (a, .3, d - .05), (b, sit, d), pipe, 'paint')
        with v.at(0, sit, -d + .15, rx=-9): v.box(a, b, 0, H - sit + .015, 0, .175, loose, r=.055); v.sdf(lambda X, Y, Z: (Z > .1) & (np.minimum(np.minimum(X - a, b - X), np.minimum(H - sit + .015 - Y, 9)) < h * 1.4) & (np.minimum(np.minimum(X - a, b - X), np.minimum(H - sit + .015 - Y, 9)) > h * .4) & (Y > .05), (a, 0, .1), (b, H - sit + .05, .2), pipe, 'paint') if not tuft else None
        if tuft:
            m = round((b - a) / .175)
            for j in range(m):
                for k in (0, 1): X = a + (b - a) * (j + .5) / m; v.box(X - h / 2, X + h / 2, sit + .12 + .13 * k, sit + .12 + .13 * k + h, -d + .2, -d + .36, deep, mode='paint')
    for i in range(1, n): a = -q * n / 2 + q * i; v.box(a - h * .5, a + h * .5, .30, H, -d + .15, d, mode='cut'); v.box(a - h * .5, a + h * .5, .30, H - .1, -d + .15, -d + .20, deep); v.box(a - h * .5, a + h * .5, .30, sit - h, -d + .2, d - .05, deep)
    for x, c2, st2, ry in pillows: pillow(v, x, sit, -d + .43, .42, cloth(st2, c2), f'{st2} {darker(c2, .62)}', ry)


@thing('sofa_2')
def sofa2(v): seating(v, 2.4, 2, pillows=((-.76, '#1f5a5e', 'velvet', 12), (.76, '#c08a34', 'velvet', -12)))
@thing('sofa_3')
def sofa3(v): seating(v, 2.7, 3, 'velvet', '#22545a', cush='#2a5f65', pillows=((-.92, CREAM, 'cloth', 12), (.92, '#c08a34', 'velvet', -14)))
@thing('sofa_leather')
def sofal(v): seating(v, 1.9, 2, 'leather', '#6e3a20', tuft=True)


@thing('lounge_chair')
def lounge(v):
    """a tub chair on a brass ring: a low back that comes round to both sides"""
    c = cloth('velvet', '#1f6468', dye=True); s_ = 'velvet #154548 dye'; v.cyl(0, 0, 0, .05, .28, c=BRASS); v.cyl(0, 0, .05, .10, .08, c=DEEP); v.cyl(0, 0, .10, .15, .345, c=BRASS); v.cyl(0, 0, .15, .30, .36, c=c)
    def shell(x, y, z):
        r = np.hypot(x, z * 1.02); a = np.abs(np.arctan2(x, -z)); top = .56 + .27 * np.maximum(0, np.cos(a * .62)) ** 2.2; k = r - .375 - .02 * (y - .3) / .4; e = np.abs(k) - .055; edge = np.maximum(y - top + .03, 0); return (np.hypot(np.maximum(e + .03, 0), edge) <= .035) & (a < 2.25) & (y >= .15)
    v.sdf(shell, (-.5, .15, -.5), (.5, .9, .5), c); f = lambda x, y, z: (np.round((np.arctan2(x, -z) + 3.2) / tau * 26 * 3).astype(int) % 3 == 0) & (np.hypot(x, z) > .385) & (y < .8); v.sdf(f, (-.5, .30, -.5), (.5, .9, .5), s_, 'paint')
    v.lathe([(.29, .30), (.315, .33), (.315, .42), (.28, .45)], 0, .02, cloth('velvet', '#26757a', dye=True, seed=3), sq=2.6)
    pillow(v, 0, .45, -.20, .35, 'cloth #f0e8d8', f'cloth {darker(CREAM, .75)}')


@thing('coffee_table_round', far='draw')
def coffee(v):
    big = v.h > .03; v.cyl(0, 0, .40, .45, .55, c='marble #ece6da'); v.cyl(0, 0, .35, .40, .45, c=BRASS); v.cyl(0, 0, 0, .05, .45, c=BRASS); v.cyl(0, 0, .05, .06, .35, c=WAL, mode='under'); n = 8 if big else 16; h = v.h
    for i in range(n):      # rods from ring to ring, all of one length, left like right
        a = tau * (i + .5) / n; x, z = (math.copysign((math.floor(abs(.40 * q) / h) + .5) * h, q) for q in (math.sin(a), math.cos(a))); v.box(x - h / 2, x + h / 2, .05, .35, z - h / 2, z + h / 2, BRASS)
    v.box(-.35, -.05, .45, .475, .05, .25, 'cloth #1f5a5e'); v.box(-.325, -.075, .475, .5, .05, .25, 'paper #e9e2d2'); v.box(-.325, -.075, .5, .525, .05, .25, 'cloth #b98a3a')


@thing('side_table')
def side_table(v): v.cyl(0, 0, .525, .55, .25, c='marble #2f2e31'); v.cyl(0, 0, .50, .525, .15, c=BRASS); v.box(-.025, .025, .025, .525, -.025, .025, BRASS); v.cyl(0, 0, 0, .025, .20, c=BRASS)


@thing('stanchion', cell=.0125, tidy=None)
def stanchion(v):
    v.lathe([(.156, 0), (.156, .0125), (.144, .025), (.10, .0375), (.05, .05), (.03, .0625)], c=BRASS); v.cyl(0, 0, .0625, .95, .0255, c=BRASS)
    for y, r in ((.0875, .038), (.8375, .038), (.95, .038)): v.cyl(0, 0, y, y + .025, r, c=BRASS)
    v.ball(0, 1.0, 0, .0375, c=BRASS); v.cyl(0, 0, .8875, .925, .042, c=DEEP)


@thing('rope_140', cell=.0125, hang=True, tidy=None)
def rope(v):
    P = [(.7 * u, .915 - .235 * (1 - abs(u) ** 2.2), 0) for u in np.linspace(-.93, .93, 41)]; v.tube(P, .0215, 'velvet #9c1a2e dye')
    for s in (-1, 1): v.tube([(s * .70, .92, 0), (s * .655, .895, 0), (s * .63, .872, 0)], [.018, .03, .03], BRASS)


# ── palms and flowers ──
def frond(v, P, side, n, long, greens, droop=.35, rib='leaf #6f7a34', taper=.5, first=.18, thick=False, wide=1):
    """a feathered leaf along the points P: n leaflets on each side, `long` metres where they are longest, hanging by `droop`"""
    P = spline(np.array(P, float), 40); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; v.line(P, rib)
    for i in range(n):
        t = first + (1 - first) * (i + .5) / n; j = np.searchsorted(d, t * d[-1]).clip(1, len(P) - 1); p = P[j]; f = P[j] - P[j - 1]; f /= np.linalg.norm(f); s = np.cross(f, (0, 1, 0)); s /= np.linalg.norm(s) + 1e-9; q = (t - first) / (1 - first); L = long * (.55 + .45 * math.sin(pi * min(1, q * 1.15 + .12))) * (1 - max(0, q - .75) * 1.6)
        for e in (-1, 1):
            w = s * e * (1 - .45 * q) + f * (.42 + .75 * q); w /= np.linalg.norm(w); Q = [p + w * L * u + np.array([0, -droop * L * u * u, 0]) for u in np.linspace(0, 1, 6)]; g = greens[(i * 2 + (e > 0)) * 7 % len(greens)]; v.line(Q, g, 'under')
            if wide > 1: v.line([q_ + f * v.h for q_ in Q[1:-1]], g, 'under')
    v.line([P[-1], P[-1] + (P[-1] - P[-3]) * 1.5], greens[0], 'under')


def blade(v, P, long, tones, rib):
    """a feathered leaf for large cubes: a closed arching blade, its leaflets as two greens by turns with a saw's edge, a lighter rib"""
    P = spline(np.array(P, float), 60); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(4, int(d[-1] * .72 / v.h))
    for i in range(n):
        q = i / (n - 1); j = np.searchsorted(d, (.40 + .60 * q) * d[-1]).clip(1, len(P) - 1); f = P[j] - P[j - 1]; f /= np.linalg.norm(f) + 1e-9; s = np.cross(f, (0, 1, 0)); s /= np.linalg.norm(s) + 1e-9; L = long * math.sin(pi * min(1, .12 + .86 * q)) ** .6 * (1 if i % 2 else .7)
        for e in (-1, 1): v.line([P[j] + (s * e + f * .35) * L * u - (0, .30 * L * u * u, 0) for u in np.linspace(0, 1, 5)], tones[i // 2 % 2], 'under')
    v.line(P, rib)


def palm(v, y0, n, high, reach, greens, r=.05, leaf=.42, lift=.8, leaflets=0, droop=.35, stems=True, turn=.4):
    """a parlour palm's crown out of a pot at height y0"""
    leaflets = leaflets or max(6, int(reach * 11 * min(1, .028 / v.h))); far = v.h >= .05      # in large cubes: green ribs and flat, longer leaflets, or a frond looks like a garland
    for i in range(n):
        a = turn + i * 2.39996 + v.rng.uniform(-.2, .2); k = (i + .5) / n; up = high * (1.0 - .42 * k) * v.rng.uniform(.93, 1.05); out = reach * (.55 + .5 * k) * v.rng.uniform(.92, 1.08); c, s = math.cos(a), math.sin(a); b = r * (.4 + .6 * k)
        P = [(c * b, y0, s * b), (c * (b + out * .10), y0 + up * .45, s * (b + out * .10)), (c * out * .38, y0 + up * .86, s * out * .38), (c * out * .72, y0 + up * .98, s * out * .72), (c * out, y0 + up * (.80 - .15 * k), s * out)]
        if far and leaf >= .4:      # clear arching blades, not a cloud of bricks: a ring of long ones, some upright ones in it
            m = 8 if v.h > .06 else 11
            if i >= m: break
            a = turn + i * 2.39996; k = i / (m - 1); up = high * (1.02 - .36 * k); out = reach * (.50 + .56 * k); c, s = math.cos(a), math.sin(a); blade(v, [(c * b, y0, s * b), (c * (b + out * .12), y0 + up * .52, s * (b + out * .12)), (c * out * .42, y0 + up * .90, s * out * .42), (c * out * .78, y0 + up * .92, s * out * .78), (c * out * 1.02, y0 + up * (.74 - .20 * k), s * out * 1.02)], leaf * .44, (greens[i % 2], greens[1 + i % 2 * 2]), 'leaf #86924a'); continue
        frond(v, P, None, leaflets, leaf * (.85 + .3 * v.rng.random()) * (1.15 if far else 1), greens, droop * (.3 if far else 1), first=.3 if far else .34, wide=2 if v.h < .03 else 1, **({'rib': greens[2]} if far else {}))
        if far: v.line(spline(np.array(P, float), 40)[:16], 'leaf #6f7a34')


GREENS = ['leaf #2f5e33', 'leaf #3a6c38', 'leaf #264f2c', 'leaf #467a3f', 'leaf #2b5a35']
SOIL = speck('soil #4a3626', 'soil #38281c', 'soil #5a4632')


def brasspot(v, r, h, c=BRASS):
    """a fluted brass pot with a rolled rim and a foot"""
    v.lathe([(r * .74, 0), (r * .74, .025), (r * .66, .05), (r * .80, h * .30), (r * .94, h * .62), (r * .96, h - .05)], c=c); n = 18 if v.h < .04 else 0; n and v.sdf(lambda x, y, z: (np.cos(np.arctan2(x, z) * n) < -.35) & (np.hypot(x, z) > r * .62), (-r, .075, -r), (r, h - .075, r), DEEP, 'paint'); v.cyl(0, 0, h - .05, h, r * 1.04, c=c); v.cyl(0, 0, h - .025, h, r * .90, c=SOIL)


@thing('kentia_brass', seed=4, tidy=2, far='draw')
def kentia(v): brasspot(v, .27, .45); palm(v, .45, 12, 2.45, 1.42, GREENS, leaf=.46)


@thing('borne', seed=6, tidy=2, far='draw')
def borne(v):
    c = cloth('velvet', '#9c1f33', dye=True); d = 'velvet #741424 dye'; v.cyl(0, 0, 0, .10, .90, c=WAL); v.cyl(0, 0, .10, .125, .925, c=BRASS); v.lathe([(.95, .125), (.975, .15), (.975, .35), (1.0, .375), (1.0, .425), (.97, .45)], c=c); v.sdf(lambda x, y, z: np.hypot(x, z) > .94, (-1.1, .35, -1.1), (1.1, .375, 1.1), BRASS, 'paint'); n = 40
    v.h < .04 and v.sdf(lambda x, y, z: (np.hypot(x, z) > .93) & (np.round((np.arctan2(x, z) + pi) / tau * n * 4) % 4 == 0), (-1.1, .125, -1.1), (1.1, .175, 1.1), BRASS, 'paint')
    R = lambda y: .525 - .025 * np.floor((y - .45) / .125 + 1e-6); a = lambda x, z: (np.arctan2(x, z) + pi) / tau * 16 % 1; v.sdf(lambda x, y, z: np.hypot(x, z) <= R(y), (-.6, .45, -.6), (.6, .95, .6), 'velvet #9c1f33 dye')      # an upright back in sixteen panels with two rows of buttons
    v.sdf(lambda x, y, z: (np.minimum(a(x, z), 1 - a(x, z)) * np.hypot(x, z) * tau / 16 < .0126) & (np.hypot(x, z) > .3), (-.6, .45, -.6), (.6, .95, .6), d, 'paint')
    for i in range(16 if v.h < .04 else 0):
        q = (i + .5) / 16 * tau - pi
        for y in (.5875, .7875): r = float(R(np.array(y))); v.box(*[r * math.sin(q) + s * .0125 for s in (-1, 1)], y - .0125, y + .0125, *[r * math.cos(q) + s * .0125 for s in (-1, 1)], BRASS)
    v.cyl(0, 0, .95, 1.0, .45, c=WAL); v.cyl(0, 0, .975, 1.0, .46, c=BRASS, mode='under'); v.cyl(0, 0, .975, 1.0, .36, c=SOIL); palm(v, 1.0, 11, 1.95, 1.22, GREENS, leaf=.42, r=.08)


@thing('orchid_bowl', cell=.0125, seed=6, tidy=3)
def orchid(v):
    v.lathe([(.09, 0), (.13, .02), (.175, .06), (.19, .11), (.185, .125)], c='lacquer #1c1d22'); v.cyl(0, 0, .1125, .125, .165, c=speck('leaf #5d7a3a', 'soil #4a3626', 'leaf #6f8a45'))
    G = ['leaf #3c7a3a', 'leaf #2f6632', 'leaf #4c8a42']
    for i in range(9):
        a = i * 2.4; L = .17 + .05 * (i % 3) / 2; c, s = math.cos(a), math.sin(a); P = spline(np.array([(c * .03, .12, s * .03), (c * L * .5, .12 + .10, s * L * .5), (c * L, .12 + .06, s * L)]), 14)
        for j, p in enumerate(P): w = .034 * math.sin(pi * (j + 1.2) / 16) ** .6; v.line([p + np.array([-s, 0, c]) * w, p - np.array([-s, 0, c]) * w], G[i % 3], 'under')
    W = ['petal #fbf8f4', 'petal #f3ecf0']
    def flower(p, n, k):
        """five petals round a rosy lip, looking along n"""
        n = np.array(n, float); n /= np.linalg.norm(n); a = np.cross(n, (0, 1, 0)); a /= np.linalg.norm(a); b = np.cross(a, n); r = .036
        def f(x, y, z): q = np.stack([x - p[0], y - p[1], z - p[2]], -1); d = q @ n; u, w = q @ a, q @ b; t = np.arctan2(u, w); R = np.hypot(u, w); return (np.abs(d - .25 * R) < v.h * .62) & (R < r * (.62 + .42 * np.abs(np.cos(t * 2.5))))
        v.sdf(f, p - .05, p + .05, W[k % 2]); v.write(np.floor(p / v.h + n * .9)[None].astype(int), 'petal #c2417a'); v.write(np.floor((p - b * v.h) / v.h + n * .9)[None].astype(int), 'petal #e8b23a')
    for i in range(5):
        a = i * 1.257 + .4; c, s = math.cos(a), math.sin(a); H = .44 + .07 * (i % 3); R = .20 + .03 * (i % 2); P = spline(np.array([(c * .03, .12, s * .03), (c * .06, .12 + H * .62, s * .06), (c * R * .6, .12 + H, s * R * .6), (c * R * 1.25, .12 + H * .86, s * R * 1.25)]), 40); v.line(P, 'leaf #5a7f35')
        for j, t in enumerate((.60, .70, .80, .90, .99)): p = P[int(t * 39)]; e = 1 if j % 2 else -1; q = p + np.array([-s * e * .032, .005, c * e * .032]); flower(q, (c * .8 - s * e * .5, .12, s * .8 + c * e * .5), i + j)


# ── luggage ──
def case(v, x, y, z, w, h, d, c, trim='steel #b9bcc0', ribs=0, straps=None, handle='y', ry=0, rx=0, rz=0, corners=None):
    """a suitcase standing on (x, y, z); ribs: a hard shell; straps: leather with two belts"""
    with v.at(x, y, z, ry=ry, rx=rx, rz=rz):
        v.box(-w / 2, w / 2, 0, h, -d / 2, d / 2, c, r=.03)
        if ribs: v.sdf(lambda X, Y, Z: (np.abs(np.abs(Z) - d / 2) < v.h * 1.1) & (np.floor((X + w / 2) / (w / (2 * ribs + 1))).astype(int) % 2 == 1) & (Y > .05) & (Y < h - .05), (-w / 2, 0, -d / 2), (w / 2, h, d / 2), 'lacquer ' + darker(c.split()[1], .72) + (' dye' if 'dye' in c else ''), 'paint')
        v.sdf(lambda X, Y, Z: np.abs(Z) < v.h * .6, (-w / 2 - .01, 0, -d / 2), (w / 2 + .01, h + .01, d / 2), trim, 'paint')
        if straps:
            for s in (-1, 1): v.sdf(lambda X, Y, Z: np.abs(np.abs(X) - w * .28) < v.h * 1.1, (-w / 2, 0, -d / 2), (w / 2, h + .01, d / 2), straps, 'paint')
            for s in (-1, 1): a = s * w * .28; v.box(a - v.h * 1.1, a + v.h * 1.1, h * .62, h * .62 + v.h * 2, d / 2 - v.h, d / 2 + v.h * .5, BRASS)
        if corners:
            for a in (-1, 1):
                for b in (0, 1): v.sdf(lambda X, Y, Z: (np.abs(X * a - w / 2) < .06) & (np.abs(Y - b * h) < .06), (-w / 2 - .01, 0, -d / 2 - .01), (w / 2 + .01, h + .01, d / 2 + .01), corners, 'paint')
        v.box(-.075, .075, h + v.h, h + v.h * 2, -v.h * .5, v.h * .5, straps or 'rubber #202226'); [v.box(q - v.h * .5, q + v.h * .5, h, h + v.h, -v.h * .5, v.h * .5, straps or 'rubber #202226') for q in (-.075 + v.h * .5, .075 - v.h * .5)]


@thing('suitcase_leather', cell=.0125)
def suitcase(v): case(v, 0, 0, 0, .66, .46, .24, 'leather #8a4f28 dye', BRASS, straps='leather #4a2814', corners='leather #5c331a')


def trolley(v, c='lacquer #23555c dye', w=.42, h=.62, d=.25):
    """a cabin case on four wheels, its handle pulled out"""
    for x in (-1, 1):
        for z in (-1, 1): a, b = x * (w / 2 - .05), z * (d / 2 - .05); v.cyl(b, .025, a - .0125, a + .0125, .026, c='rubber #1a1b1e', ax='x'); v.box(a - .025, a + .025, .0375, .0625, b - .025, b + .025, 'plastic #33363b')
    with v.at(0, .0625, 0): v.box(-w / 2, w / 2, 0, h, -d / 2, d / 2, c, r=.045); v.sdf(lambda X, Y, Z: (np.abs(Z) > d / 2 - .014) & (np.floor((X + w / 2) / .0375).astype(int) % 2 == 1) & (Y > .06) & (Y < h - .06) & (np.abs(X) < w / 2 - .04), (-w / 2, 0, -d / 2), (w / 2, h, d / 2), 'matt #000', 'cut'); v.sdf(lambda X, Y, Z: np.abs(Z) < v.h * 1.01, (-w / 2 - .01, 0, -d / 2), (w / 2 + .01, h + .01, d / 2), 'plastic #2a2d31', 'paint'); v.box(-.0875, .0875, h * .55, h * .55 + .0375, d / 2 - .0125, d / 2 + .0125, 'steel #c9ccd0')
    for x in (-1, 1): v.box(x * .09 - .00625, x * .09 + .00625, h + .05, 1.0, -.08, -.0675, 'chrome #d9dce0')
    v.box(-.1125, .1125, 1.0, 1.0375, -.0875, -.0625, 'rubber #1d1f22')
@thing('suitcase_trolley', cell=.0125)
def suitcase_trolley(v): trolley(v)


def cart(v):
    """a bell captain's cart: carpeted deck, four brass posts that meet in two arches, a rail to hang coats on"""
    w, d = .50, .29
    for x in (-1, 1):
        for z in (-1, 1): v.cyl(z * (d - .04), .075, x * (w - .06) - .025, x * (w - .06) + .025, .076, c='rubber #1f2023', ax='x'); v.cyl(z * (d - .04), .075, x * (w - .06) - .0375, x * (w - .06) + .0375, .03, c='steel #b9bcc0', ax='x'); v.box(x * (w - .06) - .025, x * (w - .06) + .025, .15, .1625, z * (d - .04) - .025, z * (d - .04) + .025, 'steel #b9bcc0')
    v.box(-w - .05, w + .05, .1625, .225, -d - .05, d + .05, BRASS, r=.03); v.box(-w - .0125, w + .0125, .2125, .2375, -d - .0125, d + .0125, cloth('cloth', '#8c1f2b', .85, .3)); v.sdf(lambda x, y, z: (np.abs(np.abs(x) - w + .04) < .007) & (np.abs(z) < d - .03) | (np.abs(np.abs(z) - d + .04) < .007) & (np.abs(x) < w - .03), (-w, .225, -d), (w, .2375, d), 'cloth #d9b25e', 'paint')
    for x in (-1, 1):
        P = [(x * w, .225, -d)] + [(x * w, 1.42, -d)] + [(x * w, 1.42 + .28 * math.sin(a), -d * math.cos(a)) for a in np.linspace(.12, pi - .12, 15)] + [(x * w, 1.42, d), (x * w, .225, d)]; v.tube(P, .019, BRASS)
        for z in (-1, 1): v.ball(x * w, .2375, z * d, .034, .02, .034, BRASS)
    v.tube([(-w, 1.70, 0), (w, 1.70, 0)], .019, BRASS); [v.ball(x * w, 1.725, 0, .036, c=BRASS) for x in (-1, 1)]; [v.tube([(-w, .62, z * d), (w, .62, z * d)], .0125, BRASS) for z in (-1,)]
@thing('luggage_cart', cell=.0125, far='half')
def luggage_cart(v): cart(v)
@thing('luggage_cart_loaded', cell=.0125)
def luggage_cart_loaded(v):
    cart(v); y = .2375; case(v, -.12, y, .02, .68, .24, .46, 'leather #7a4524', BRASS, straps='leather #40230f', corners='leather #54301a'); case(v, .02, y + .25, -.02, .60, .20, .42, 'lacquer #28585e', ribs=5); case(v, -.10, y + .46, .0, .46, .17, .34, 'leather #b98a4a', BRASS, straps='leather #6a4522'); v.box(-.36, -.10, y + .64, y + .80, -.10, .10, cloth('cloth', '#7d2030'), r=.06); case(v, .40, y, .02, .16, .62, .42, 'lacquer #20242c', ribs=2)


@thing('luggage_pile', cell=.0125)
def luggage_pile(v):
    case(v, -.42, 0, .02, .72, .28, .50, 'leather #8a4f28', BRASS, straps='leather #4a2814', corners='leather #5c331a'); case(v, .36, 0, -.02, .70, .24, .48, 'lacquer #23555c', ribs=6); case(v, -.36, .305, -.02, .58, .22, .42, 'lacquer #a52c36', ribs=5, ry=8); case(v, .34, .265, 0, .56, .20, .40, 'leather #c2985a', BRASS, straps='leather #6a4522', ry=-7); case(v, -.33, .55, -.02, .44, .16, .32, 'leather #3a4a63', BRASS, straps='leather #20283a', ry=-4)
    v.box(.16, .56, .49, .72, -.14, .12, cloth('cloth', '#3f6a4a'), r=.09); v.box(.18, .54, .60, .6125, -.15, .13, 'leather #5c3a1f', mode='paint'); v.tube([(.26, .70, 0), (.30, .82, 0), (.42, .82, 0), (.46, .70, 0)], .014, 'leather #5c3a1f'); 
    with v.at(.80, 0, .10, ry=14): trolley(v, 'lacquer #c08a2e', .34, .50, .22)


# ── at the counter ──
@thing('table_lamp', cell=.0125)
def table_lamp(v):
    v.lathe([(.085, 0), (.085, .02)], c=BRASS); v.lathe([(.05, .02), (.095, .07), (.115, .14), (.10, .22), (.06, .28), (.03, .31)], c=speck('porcelain #1f6a70', 'porcelain #267a80', w=(4, 1))); v.cyl(0, 0, .30, .325, .034, c=BRASS); v.cyl(0, 0, .3125, .38, .0125, c=BRASS); shade(v, .3625, .24, .195, .135); v.cyl(0, 0, .60, .625, .0125, c=BRASS)
def shade(v, y, h, r0, r1, x=0, z=0, c='soft #ffdfae', rim='cloth #cbb48a'):
    """a linen shade lit from inside, with a braid at both ends"""
    t = v.h * 1.5; v.lathe([(r0, y), (r1, y + h)], x, z, c, hole=[(r0 - t, y), (r1 - t, y + h)]); v.sdf(lambda X, Y, Z: (Y < y + v.h) | (Y > y + h - v.h), (x - r0, y, z - r0), (x + r0, y + h, z + r0), rim, 'paint'); v.cyl(x, z, y + v.h * 2, y + v.h * 3, r0 * .6, c='glow #ffd9a0', mode='under')
@thing('floor_lamp', cell=.0125)
def floor_lamp(v): v.lathe([(.15, 0), (.15, .0125), (.13, .025), (.03, .0375)], c=BRASS); v.cyl(0, 0, .025, 1.36, .0135, c=BRASS); v.ball(0, .72, 0, .03, c=BRASS); shade(v, 1.30, .30, .235, .165); v.cyl(0, 0, 1.6, 1.6375, .0125, c=BRASS)


@thing('floor_lantern', cell=.0125)
def floor_lantern(v):
    """a glass lantern on a brass post"""
    v.lathe([(.155, 0), (.155, .0125), (.14, .0375), (.05, .05), (.025, .0875)], c=BRASS); v.cyl(0, 0, .075, 1.20, .0255, c=BRASS); v.ball(0, .62, 0, .04, c=BRASS); v.lathe([(.03, 1.15), (.09, 1.20), (.11, 1.2125)], c=BRASS); v.cyl(0, 0, 1.2125, 1.2375, .1255, c=BRASS); v.cyl(0, 0, 1.2375, 1.36, .036, c='soft #ffe6bf'); v.cyl(0, 0, 1.36, 1.3875, .0125, c='glow #ffc66a')
    for i in range(6): a = tau * i / 6; v.line([(.112 * math.sin(a), 1.23, .112 * math.cos(a)), (.112 * math.sin(a), 1.60, .112 * math.cos(a))], BRASS)
    v.lathe([(.1255, 1.60), (.1255, 1.6125), (.11, 1.625), (.06, 1.675), (.03, 1.70)], c=BRASS); v.ball(0, 1.72, 0, .024, c=BRASS); v.g.lathe([(.106, 1.24), (.106, 1.60)], m='glass', c='#f6f2e822', seg=24)


@thing('desk_bell', cell=.00625, tidy=None)
def desk_bell(v): v.cyl(0, 0, 0, .0125, .044, c='lacquer #1b1c20'); v.lathe([(.040, .0125), (.040, .03), (.034, .048), (.018, .06), (.006, .064)], c=BRASS); v.cyl(0, 0, .0625, .075, .0065, c=BRASS); v.cyl(0, 0, .075, .0875, .0125, c=BRASS)


@thing('monitor', cell=.0125)
def monitor(v):
    v.box(-.125, .125, 0, .0125, -.09, .09, 'steel #aeb2b8'); v.box(-.025, .025, .0125, .20, -.0375, -.0125, 'steel #aeb2b8'); v.box(-.275, .275, .1625, .50, -.0125, .0125, 'plastic #1c1e22'); v.box(-.10, .10, .2375, .425, -.0375, -.0125, 'plastic #24262b'); import kit; v.g.quad(.5275, .3125, kit.ART('desk_screen'), (0, -.0132, .3312), m='screen')


@thing('keyboard', cell=.00625, tidy=None)
def keyboard(v):
    v.box(-.225, .15, 0, .0125, -.0625, .0625, 'plastic #2a2d32'); v.sdf(lambda x, y, z: (np.floor((x + .21875) / .00625).astype(int) % 4 < 3) & (np.floor((z + .05625) / .00625).astype(int) % 4 < 3), (-.21875, .0125, -.05625), (.14375, .01875, .05), 'plastic #43474e'); v.box(-.10, .04375, .0125, .01875, .03125, .04375, 'plastic #43474e'); v.ball(.22, 0, 0, .031, .026, .05, 'plastic #2a2d32')


@thing('phone', cell=.0125, tidy=None)
def phone(v):
    v.poly([(-.10, 0), (.10, 0), (.10, .025), (-.10, .0875)], -.12, .12, 'lacquer #1d1f24', ax='x'); b = lambda x, y, z: y >= .0; v.sdf(lambda x, y, z: (np.floor((x - .0) / .0125).astype(int) % 2 == 0) & (np.floor((z + .05) / .0125).astype(int) % 2 == 0) & (x > .01) & (x < .10) & (z > -.03) & (z < .08), (0, .02, -.05), (.12, .1, .1), 'plastic #e8e4da', 'paint'); v.box(.0125, .1, .05, .1, -.0875, -.05, 'soft #9fd6c8', mode='paint')
    v.box(-.1, -.05, .0625, .0875, -.10, .10, 'lacquer #15161a'); v.box(-.1, -.05, .05, .10, -.11, -.06, 'lacquer #15161a', r=.012); v.box(-.1, -.05, .04, .0875, .06, .11, 'lacquer #15161a', r=.012)


@thing('console_table', cell=.0125)
def console(v):
    v.box(-.80, .80, .8125, .85, -.20, .20, WAL); v.box(-.80, .80, .80, .8125, -.20, .20, BRASS); v.box(-.75, .75, .70, .80, -.175, .175, WAL)
    for x in (-.375, .375): v.box(x - .35, x + .35, .7125, .7875, .175, .1875, WAL); v.ball(x, .75, .1937, .016, c=BRASS)
    for x in (-1, 1):
        for z in (-1, 1): v.box(*sorted((x * .75, x * .7125)), 0, .70, *sorted((z * .175, z * .1375)), WALY); v.box(*sorted((x * .7625, x * .70)), 0, .05, *sorted((z * .1875, z * .125)), BRASS)
    v.box(-.7125, .7125, .15, .175, -.14, .14, WAL)
    with v.at(-.3, .85, 0): v.lathe([(.05, 0), (.06, .0125), (.13, .05), (.17, .10)], c='porcelain #1f5d63', hole=[(0, .0125), (.10, .05), (.155, .10)]); [v.ball(.06 * math.cos(i * 1.26), .07 + .02 * (i % 2), .06 * math.sin(i * 1.26), .034, c=('matt #c9542c', 'matt #d99a2b')[i % 2]) for i in range(5)]


@thing('tea_urn', cell=.0125)
def tea_urn(v):
    v.lathe([(.11, 0), (.11, .0125), (.08, .025), (.03, .05), (.03, .125), (.08, .1375), (.105, .15)], c=BRASS); v.cyl(0, 0, .15, .1625, .112, c=BRASS); v.cyl(0, 0, .1625, .44, .0875, c=bands(lambda x, y, z: (y > .39).astype(int), 'soft #7a3f12', 'soft #9c5a20')); v.lathe([(.112, .50), (.112, .5125), (.09, .53), (.04, .555)], c=BRASS); v.ball(0, .58, 0, .022, c=BRASS); v.box(-.0125, .0125, .175, .20, .10, .16, BRASS); v.box(-.0125, .0125, .15, .175, .1375, .1625, BRASS); v.box(-.00625, .00625, .20, .2375, .125, .1375, BRASS); v.g.lathe([(.1, .1625), (.106, .20), (.106, .47), (.1, .50)], m='glass', c='#fff4e61c', seg=28)
@thing('glass_tumblers', cell=.0125, tidy=None)
def tumblers(v):
    v.box(-.21, .21, 0, .0125, -.15, .15, BRASS); v.sdf(lambda x, y, z: (np.abs(x) > .197) | (np.abs(z) > .137), (-.2125, .0125, -.15), (.2125, .025, .15), BRASS)
    for i in range(3):
        for j in range(3): v.g.lathe([(0, .014), (.032, .014), (.034, .018), (.037, .105)], ((i - 1) * .11, (j - 1) * .085, 0), m='glass', c='#eef6f640', seg=16)


@thing('notice_stand', cell=.0125)
def notice(v):
    v.lathe([(.16, 0), (.16, .0125), (.14, .025), (.03, .0375)], c=BRASS); v.cyl(0, 0, .025, .85, .0135, c=BRASS); 
    with v.at(0, .84, 0, rx=-14): v.box(-.30, .30, 0, .76, -.0125, .0125, BRASS); v.box(-.275, .275, .025, .735, -.0125, .0125, 'paper #f0e8d6')
    import kit; v.g.quad(.55, .71, kit.ART('notice'), (0, .092 - .018, .84 + .369), r=(90 - 14, 0, 0), m='print')


@thing('balloon_bunch', cell=.0125, seed=3, tidy=None, far='draw')
def balloons(v):
    C = ('#c8283c', '#e8b23a', '#1f7a80', '#f2ede2', '#c8283c', '#e8b23a', '#1f7a80'); v.box(-.05, .05, 0, .05, -.05, .05, BRASS, r=.02)
    for i, (x, y, z) in enumerate(((0, 2.16, 0), (.24, 1.98, .08), (-.23, 1.95, .10), (.05, 1.86, -.25), (.12, 1.72, .24), (-.20, 1.70, -.15), (.26, 1.68, -.13))):
        v.lathe([(.012, y - .185), (.055, y - .14), (.115, y - .05), (.135, y + .03), (.115, y + .11), (.06, y + .155), (.012, y + .165)], x, z, 'lacquer ' + C[i]); v.box(x - .012, x + .012, y - .20, y - .1875, z - .012, z + .012, 'lacquer ' + darker(C[i], .8)); string(v, [(x, y - .2, z), (x * .75, (y - .2) * .66, z * .75), (x * .2, .5, z * .2), (0, .04, 0)]); v.sdf(lambda X, Y, Z: (X - x + .06) ** 2 + (Y - y - .07) ** 2 + (Z - z - .09) ** 2 < .022 ** 2, (x - .1, y, z), (x, y + .12, z + .15), 'lacquer #ffffff', 'paint')


@thing('lobby_directory', cell=.0125, far='half')
def directory(v):
    """the hall's signpost: a dark board in a brass frame under a small gable, sharp gilt words and arrows"""
    v.g.lo = True; INK = 'lacquer #16242b'; G = 'gold #e3b45c'; v.box(-.40, .40, 0, .025, -.20, .20, 'marble #201f22'); v.box(-.375, .375, .025, .05, -.175, .175, BRASS)
    for s in (-1, 1): v.box(s * .45, s * .50, .05, 1.90, -.025, .025, BRASS); v.box(s * .425, s * .525, .0, .05, -.15, .15, BRASS); v.box(s * .4375, s * .5125, 1.90, 1.925, -.0375, .0375, G); v.ball(s * .475, 1.96, 0, .0375, c=G)
    v.box(-.45, .45, .10, .15, -.0125, .0125, BRASS); v.box(-.45, .45, .75, 1.85, -.025, .025, INK); v.box(-.45, .45, .75, .775, -.025, .0375, BRASS); v.box(-.45, .45, 1.825, 1.85, -.025, .0375, BRASS); [v.box(s * .425, s * .45, .75, 1.85, -.025, .0375, BRASS) for s in (-1, 1)]
    for i in range(10): v.box(-.45 + i * .0375, .45 - i * .0375, 1.85 + i * .0125, 1.8625 + i * .0125, -.025, .025, BRASS)
    v.box(-.375, .375, 1.625, 1.6375, .025, .0375, G); word = lambda t, x, y, size, align='LEFT': v.g.text(t, size, .004, 'marc', align=align, at=(x, -.0255, y), r=(90, 0, 0), m='skin', c='#f6dca0'); word('Directory', 0, 1.725, .15, 'CENTER')
    for i, (t, way) in enumerate((('Casino', 'n'), ('Elevators', 'e'), ('Self parking', 'w'), ('Las Vegas Strip', 's'))):
        y = 1.525 - i * .20; word(t, -.23, y, .115); turn = math.radians(dict(n=0, e=90, s=180, w=270)[way]); at = lambda a, b: (-.32 + a * math.cos(turn) + b * math.sin(turn), -.031, y + .005 - a * math.sin(turn) + b * math.cos(turn))
        for q in (((-.045, .005), (.045, .005), (0, .055), (0, .055)), ((-.014, -.05), (.014, -.05), (.014, .005), (-.014, .005))): c = [np.array(at(*k)) for k in q]; v.g.grid(lambda u, w, c=c: tuple((c[0] * (1 - u) + c[1] * u) * (1 - w) + (c[3] * (1 - u) + c[2] * u) * w), 1, 1, m='skin', c='#f0bd62')
    for p in v.g.parts:      # only the letters' faces: their edges are a hair high and would weigh ten times as much
        n = [np.cross(p.v[f[1]] - p.v[f[0]], p.v[f[2]] - p.v[f[0]]) for f in p.f]; keep = [i for i, k in enumerate(n) if -k[1] > .5 * (np.linalg.norm(k) + 1e-12)]; p.uv = p.uv if p.uv is None else np.asarray(p.uv)[np.repeat(np.isin(np.arange(len(p.f)), keep), [len(f) for f in p.f])]; p.f = [p.f[i] for i in keep]
