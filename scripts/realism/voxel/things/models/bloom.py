"""Flowers and leaves in cubes, and the large things of the lobby: lion, urn, lily, piano, wedding arch"""
from vkit import *
BRASS = 'gold #cda45a'; unit = lambda q: np.asarray(q, float) / (np.linalg.norm(q) + 1e-9)


def basis(d):
    d = unit(d); a = unit(np.cross((0, 1, 0) if abs(d[1]) < .95 else (1, 0, 0), d)); return a, np.cross(d, a), d


def rose(v, p, d, r, tones, mode='add'):
    """an open rose: a dark heart sunk between three petals, five broad ones round them, light and mid by turns. tones: dark fold, petal, light rim"""
    a, b, d = basis(d); p = np.asarray(p, float); g = v.h / r
    def at(x, y, z): q = np.stack([x, y, z], -1) - p; u, w, h = q @ a, q @ b, q @ d; return np.hypot(u, w) / r, np.arctan2(w, u) / tau, h / r
    def shape(x, y, z): R, t, h = at(x, y, z); k = (t * 5) % 1; edge = 1 - .16 * (np.abs(k - .5) > .40); return ((R / edge) ** 2 + (h / .80) ** 2 <= 1) & ~((R < .20 + g * .3) & (h > .80 - g * 1.4))
    def paint(x, y, z): R, t, h = at(x, y, z); inner = R < .56; k = np.where(inner, (t * 3 + .2) % 1, (t * 5) % 1); n = np.where(inner, np.floor(t * 3 + .2) + 1, np.floor(t * 5)); heart = R < .20 + g * .3; seam = (np.abs(k - .5) > .5 - g * .22) & (R > .3); return np.where(heart | (seam & (h > -.2)), 0, np.where(inner, 1, np.where(n % 2 == 0, 2, 1)))
    if v.h > .02: shape = lambda x, y, z: (lambda R, t, h: R ** 2 + (h / .82) ** 2 <= 1)(*at(x, y, z)); paint = lambda x, y, z: (lambda R, t, h: np.where((R < .34) & (h > 0), 0, np.where((t * 5) % 2 < 1, 2, 1)))(*at(x, y, z))      # in large cubes: a heart and light and dark petals
    v.sdf(shape, p - r, p + r, bands(paint, *tones), mode)


def hydrangea(v, p, r, tones, seed=0, mode='add'):
    """a ball of small flowers that stand out by a cube, with a dark joint sunk between them"""
    p = np.asarray(p, float); n = max(20, int(4.6 * (r / v.h / 2) ** 2)); i = np.arange(n) + .5; y = 1 - 2 * i / n; t = i * 2.39996 + seed; D = np.stack([np.sqrt(1 - y * y) * np.cos(t), y, np.sqrt(1 - y * y) * np.sin(t)], 1)
    def near(x, yy, z): q = np.stack([x, yy, z], -1) - p; q /= np.linalg.norm(q, axis=1)[:, None] + 1e-9; s = q @ D.T; two = np.partition(s, -2, 1); return s.argmax(1), two[:, -1] - two[:, -2] < .8 / n ** .75
    def shape(x, y, z): return np.sqrt((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) <= r - near(x.ravel(), y.ravel(), z.ravel())[1].reshape(x.shape) * v.h * 1.05
    def paint(x, y, z): k, joint = near(x, y, z); return np.where(joint, 0, 1 + (k * 7 + seed) % (len(tones) - 1))
    if v.h > .02: tones = tones[1:]; shape = lambda x, y, z: np.sqrt((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) <= r; paint = lambda x, y, z: (np.floor(x / v.h) * 7 + np.floor(y / v.h) * 5 + np.floor(z / v.h) * 3 + seed).astype(int) % len(tones)
    v.sdf(shape, p - r, p + r, bands(paint, *tones), mode)


def lily(v, p, d, r, tones, stamen='petal #d08a28'):
    """a star of six petals that bend back. tones: petal, its throat"""
    a, b, d = basis(d); p = np.asarray(p, float)
    for i in range(6):
        t = i * tau / 6 + .26; e = a * math.cos(t) + b * math.sin(t); s = np.cross(d, e); k = .92 if i % 2 else 1.0; w = r * (.30 if i % 2 else .36)
        v.hull(lambda u, q: p + e * (r * k * math.sin(q * 1.75) * .98) + d * (r * .62 * q - r * .50 * max(0, q - .55) ** 1.5 * 2.6) + s * ((u - .5) * 2 * w * math.sin(pi * min(1, q * .93 + .06)) ** .8), 6, 10, bands(lambda x, y, z: np.linalg.norm(np.stack([x, y, z], -1) - p, axis=-1) < r * .40, *tones))
    for i in range(3 if v.h < .02 else 1 if v.h < .03 else 0): t = i * tau / 3; e = a * math.cos(t) + b * math.sin(t); v.line([p + d * r * .2, p + d * r * .62 + e * r * .16], tones[1]); v.line([p + d * r * .66 + e * r * .17, p + d * r * .72 + e * r * .19], stamen)


def bloom(v, p, d, petal, heart):
    """one blossom in cubes of 5 cm: a small cushion of petals with its heart in the middle, clear of its neighbours"""
    p = (np.floor(np.asarray(p) / v.h) + .5) * v.h; d = np.asarray(d); k = int(np.argmax(np.abs(d))); o = np.zeros(3); o[k] = math.copysign(v.h, d[k]); a, b = [np.eye(3)[q] * v.h for q in range(3) if q != k]; cube = lambda q, c: v.box(*np.stack([q - v.h * .45, q + v.h * .45], 1).ravel(), c)
    for e in (a, -a, b, -b): cube(p + e, petal)
    cube(p, petal); cube(p + o, heart)


def leaf(v, P, w, c, rib=None, fold=.25, mode='under'):
    """a broad leaf along the points P (from its stem to its tip), w wide, with a lighter rib"""
    P = spline(np.array(P, float), 12); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; S = np.cross(T, (0, 1, 0)); S /= np.linalg.norm(S, axis=1)[:, None] + 1e-9; U = np.cross(S, T)
    def f(u, q): k = q * (n - 1); i = min(int(k), n - 2); t = k - i; g = (1 - t) * P[i] + t * P[i + 1]; e = (u - .5) * 2; b = w / 2 * math.sin(pi * min(1, q ** .8 * .97 + .03)) ** .75; return g + S[i] * e * b + U[i] * abs(e) * b * fold
    v.hull(f, max(4, int(w / v.h)), max(6, int(np.linalg.norm(np.diff(P, axis=0), axis=1).sum() / v.h)), c, mode=mode)
    if rib: v.line(P, rib, 'paint')


def sprig(v, P, n, r, tones, stem='leaf #6a7a4c'):
    """eucalyptus: a thin stem with round leaves in pairs"""
    P = spline(np.array(P, float), 30); v.line(P, stem, 'under')
    for i in range(n):
        j = int((i + 1) / (n + .3) * 29); f = unit(P[j] - P[j - 1]); s = unit(np.cross(f, (0, 1, .2))); k = r * (1 - .45 * i / n)
        for e in (-1, 1): m = P[j] + s * e * k * 1.05; v.sdf(lambda x, y, z: (lambda q: ((q @ f) ** 2 + (q @ s) ** 2 <= k * k) & (np.abs(q @ np.cross(f, s)) <= v.h * .62))(np.stack([x, y, z], -1) - m), m - k - v.h, m + k + v.h, tones[(i + (e > 0)) % len(tones)], 'under')


ROSES = [('petal #a85f68', 'petal #d58f95', 'petal #e8b4b4'), ('petal #c99a82', 'petal #ecc8b0', 'petal #f7dfcc'), ('petal #cfc1a6', 'petal #efe6d2', 'petal #faf5e8'), ('petal #7a2036', 'petal #a8344c', 'petal #c4566a')]
CREAM = ['petal #a9ad86', 'petal #f4f0e2', 'petal #ebe6d2', 'petal #fbf8ee']; BLUSH = ['petal #a87478', 'petal #eccbc6', 'petal #f3dad4', 'petal #e6bcb8']; LILY = ('petal #fbf9f2', 'petal #dfe6b4')
EUCA = ['leaf #7f9a84', 'leaf #91aa92', 'leaf #6e8a76']; DEEPG = ['leaf #2f5b36', 'leaf #3b6b3f', 'leaf #274e30']


def bouquet(v, y0, high, wide, n=(19, 52, 14, 16), seed=1, trail=.0):
    """a dome of flowers over a vase whose mouth is at height y0. n: hydrangeas, roses, lilies, sprigs"""
    rng = np.random.default_rng(seed); c = np.array([0, y0 + high * .10, 0]); R = np.array([wide / 2, high * .80, wide / 2]); v.ball(*c, *(R * .66), c=speck(*DEEPG, seed=3), cut=lambda x, y, z: y > y0 - .02)
    def spot(i, m, a0=0, lo=-.12, k=1.): h = lo + (1 - lo) * (1 - (i + .5) / m) ** 1.0; t = a0 + i * 2.39996; s = math.sqrt(max(0, 1 - h * h)); d = np.array([s * math.cos(t), h, s * math.sin(t)]); return c + d * R * k, unit(d / R)
    for i in range(n[3]): p, d = spot(i, n[3], .7, -.15, .7); q = p + d * R * .55 + (0, -.04 * (d[1] < .3), 0); o = q + unit(d + (0, -.35 if d[1] < .5 else .3, 0)) * wide * .20; sprig(v, [p, q, o], 7, .020, EUCA)
    for i in range(16): p, d = spot(i, 16, 2.1, -.2, .72); e = p + d * R * (.62 + .1 * (i % 3)); leaf(v, [p, (p + e) / 2 + (0, .03, 0), e], .055, DEEPG[i % 3], 'leaf #5d8a55')
    for i in range(n[0]): p, d = spot(i, n[0], 0, .0, .80); hydrangea(v, p, wide * (.098 + .012 * (i % 3)), CREAM if i % 3 else BLUSH, i)
    for i in range(n[1]): p, d = spot(i, n[1], 1.2, -.10, .92 + .06 * (i % 3)); rose(v, p, d, wide * (.050 + .008 * (i % 2)), ROSES[(0, 2, 1, 0, 1, 2, 3)[i % 7]])
    for i in range(n[2]): p, d = spot(i, n[2], .5, -.02, 1.0); lily(v, p, unit(d + (0, .15, .0)), wide * .088, LILY)


@thing('flower_urn', cell=.0125, seed=4, far='draw')
def flower_urn(v):
    st = speck('stone #e6dfd0', 'stone #dcd4c2', 'stone #efe9dc', w=(6, 2, 2), seed=2); lt = 'stone #efe9dc'
    v.box(-.19, .19, 0, .05, -.19, .19, st); v.box(-.165, .165, .05, .0625, -.165, .165, BRASS); v.lathe([(.15, .0625), (.155, .0875), (.14, .11), (.085, .15), (.062, .20), (.06, .235), (.085, .25), (.085, .275), (.062, .2875)], c=st); v.cyl(0, 0, .25, .275, .092, c=BRASS)
    v.lathe([(.07, .2875), (.13, .32), (.20, .40), (.225, .48), (.215, .56), (.18, .62), (.165, .65), (.18, .675), (.225, .70), (.24, .7125), (.24, .7375)], c=st)
    v.sdf(lambda x, y, z: (np.cos(np.arctan2(x, z) * 16) > .1) & (np.hypot(x, z) > .13) & (y > .30) & (y < .425), (-.25, .3, -.25), (.25, .43, .25), lt, 'paint'); v.sdf(lambda x, y, z: (np.cos(np.arctan2(x, z) * 16) <= -.35) & (np.hypot(x, z) > np.interp(y, [.30, .32, .40, .43], [.075, .112, .183, .20])) & (y > .31) & (y < .425), (-.25, .3, -.25), (.25, .43, .25), None, 'cut')
    v.cyl(0, 0, .4375, .4625, .228, c=BRASS); v.cyl(0, 0, .7125, .7375, .245, c=BRASS); v.cyl(0, 0, .65, .6625, .175, c=BRASS)
    for s in (-1, 1): v.tube([(s * .21, .47, 0), (s * .285, .50, 0), (s * .30, .57, 0), (s * .26, .635, 0), (s * .20, .64, 0)], .017, BRASS, 24)
    bouquet(v, .73, .82, 1.0, seed=3)


@thing('potted_lily', cell=.0125, seed=6, far='draw')
def potted_lily(v):
    """a peace lily: broad arching leaves, white flowers above them"""
    v.lathe([(.13, 0), (.20, .03), (.265, .11), (.285, .20), (.28, .27), (.265, .30)], c='porcelain #24303c'); v.lathe([(.265, .275), (.285, .29), (.285, .3125)], c=BRASS, hole=.255); v.cyl(0, 0, .275, .2875, .25, c=speck('soil #3c2c20', 'soil #4a382a', 'soil #33251b')); v.cyl(0, 0, .0, .025, .14, c=BRASS)
    G = ['leaf #2f6136', 'leaf #39703f', 'leaf #27522f', 'leaf #437a45']; rng = v.rng
    for i in range(30):
        k = (i + .5) / 30; a = i * 2.39996; c, s = math.cos(a), math.sin(a); out = .16 + .50 * k ** .8; top = .30 + (.62 - .34 * k) * rng.uniform(.92, 1.06); b = .05 + .12 * k; m = out * .55
        v.line([(c * b, .28, s * b), (c * (b + (m - b) * .5), .28 + (top - .28) * .75, s * (b + (m - b) * .5)), (c * m, top, s * m)], 'leaf #5d8a4a', 'under'); leaf(v, [(c * m, top, s * m), (c * (m + (out - m) * .5), top + .05 * (1 - k), s * (m + (out - m) * .5)), (c * out, top - .04 - .10 * k, s * out), (c * (out + .10), top - .13 - .17 * k, s * (out + .10))], .135, G[i % 4], 'leaf #6f9c5c', .22)
    for i in range(7):
        a = i * 2.4 + .8; r = .13 + .075 * (i % 3); c, s = math.cos(a), math.sin(a); h = .90 + .06 * (i * 3 % 4); v.line([(c * .04, .28, s * .04), (c * r * .7, .62, s * r * .7), (c * r, h, s * r)], 'leaf #6f9c5c', 'under')
        leaf(v, [(c * (r - .02), h - .01, s * (r - .02)), (c * (r - .035), h + .07, s * (r - .035)), (c * (r - .02), h + .15, s * (r - .02))], .085, 'petal #f6f4ea', None, .5, 'add'); v.tube([(c * (r + .015), h, s * (r + .015)), (c * (r + .01), h + .08, s * (r + .01))], .012, 'petal #e9dc9a')


def lock(v, x, y, t, r0, r1, w, z0, z1, c, edge=None):
    """one lock of a mane seen from the front: a pointed leaf from radius r0 to r1 in the direction t (0 up), clean outline, z0..z1 thick"""
    d = np.array([math.sin(t), math.cos(t)]); s = np.array([d[1], -d[0]]); P = lambda k: [tuple(np.array([x, y]) + d * (r0 + (r1 - r0) * u) + s * e * w * k) for u, e in ((0, -.8), (.35, -1), (.68, -.72), (1, 0), (.68, .72), (.35, 1), (0, .8))]
    if edge: v.poly(P(1), z0, z1 - v.h, edge)
    v.poly(P(.74 if edge else 1), z0, z1, c)


@thing('gilt_lion', cell=.025, seed=2, far='half')
def gilt_lion(v):
    """a seated lion: large calm shapes in three golds, the mane in two rings of thick locks"""
    A = 'gold #e3ba6a'; B = 'gold #bb873c'; C = 'gold #9d763c'; D = 'gold #67491f'; K = 'lacquer #1c140c'
    v.box(-.50, .50, 0, .05, -.75, .75, D); v.box(-.475, .475, .05, .075, -.725, .725, C)
    with v.at(0, .075, 0):
        v.ball(0, .36, -.36, .30, .37, .32, c=A); v.tube([(0, .44, -.34), (0, .68, -.12), (0, .86, .04)], [.28, .285, .28], A)      # rump and back
        v.ball(.27, .275, -.22, .15, .275, .31, c=A); v.box(.20, .40, 0, .10, -.10, .275, A, r=.03)      # haunch, hind paw
        v.box(.10, .285, .05, .84, .15, .35, A, r=.045); v.box(.085, .30, 0, .10, .16, .525, A, r=.03); v.box(0, .11, .10, .80, .05, .275, B, r=.02)      # foreleg, paw, the shade between
        for x0, z in ((.1875, .525), (.30, .275)):
            for t in (-.05, .025): v.box(x0 + t, x0 + t + .025, 0, .075, z - .075, z + .03, D, mode='paint')
        # the bib: three rows of locks, each before the one below
        for j, (y, n, w, z) in enumerate(((.66, 2, .082, .37), (.80, 3, .085, .40), (.95, 3, .088, .42))):
            for i in range(n):
                x = i * .15 + (0 if j % 2 == 0 else .075)
                if x > .31: continue
                lock(v, x, y + .16, pi, 0, .30, w, .10, z - .06 * (x / .3) ** 2, B if j != 1 else A, C)
        # the mane: a dark mass, then two rings
        v.ball(0, 1.20, .02, .40, .44, .27, c=C); v.ball(0, .98, -.02, .33, .34, .24, c=C)
        for i in range(8): lock(v, 0, 1.22, (i + .5) * tau / 16, .25, .565, .104, -.02 - .0 * i, .175, C, D)
        for i in range(8): lock(v, 0, 1.22, i * tau / 14, .17, .455, .092, .075, .275, B, C)
        # head: broad, with a brow, a long nose and a square muzzle
        v.box(0, .2125, 1.05, 1.4375, .10, .40, A, r=.075); v.box(0, .125, 1.025, 1.20, .30, .55, A, r=.03); v.box(0, .10, .975, 1.05, .30, .50, B, r=.02)
        v.box(0, .0625, 1.175, 1.40, .35, .5, A); v.box(0, .0375, 1.40, 1.4625, .30, .425, B); v.box(0, .075, 1.175, 1.2375, .475, .575, K); v.box(0, .05, 1.15, 1.175, .475, .575, K); v.box(0, .0125, 1.075, 1.15, .50, .5625, D); v.box(0, .1125, 1.05, 1.075, .40, .5625, D, mode='paint')
        for x, y in ((.05, 1.125), (.0875, 1.10), (.0875, 1.15)): v.box(x, x + .025, y, y + .025, .5, .6, C, mode='paint')
        v.box(.075, .20, 1.25, 1.325, .30, .425, D); v.box(.075, .20, 1.325, 1.3875, .30, .45, A); v.box(.10, .175, 1.25, 1.325, .40, .4375, K); v.box(.10, .125, 1.30, 1.325, .40, .4375, 'soft #fff2d0'); v.box(.0625, .075, 1.25, 1.325, .30, .425, B)
        v.ball(.235, 1.50, .24, .085, .095, .05, c=A); v.box(.20, .275, 1.4625, 1.5375, .265, .30, C)      # ear
        v.mirror()
        v.tube([(-.08, .10, -.68), (.20, .07, -.70), (.44, .065, -.50), (.47, .06, -.20), (.44, .06, .02)], [.05, .048, .042, .038, .034], A, 40); v.ball(.43, .085, .10, .065, .075, .12, c=C)      # tail


@thing('lobby_lion', cell=.025, seed=2, far='half')
def lobby_lion(v):
    """the lion on his plinth of brown marble with gilt frames: one thing, so that both give way together"""
    B = speck('marble #5a3825', 'marble #63402b', w=(3, 2), seed=4); K = 'marble #201f22'; G = 'gold #e3ba6a'; b = lambda e, y0, y1, c: v.box(-.85 - e, .85 + e, y0, y1, -.85 - e, .85 + e, c)
    FLOWER = ('...##...', '..####..', '.##..##.', '##.##.##', '##.##.##', '.##..##.', '..####..', '...##...')      # all of it in steps of 5 cm, so that it is the same from afar
    b(.15, 0, .10, K); b(.10, .10, .15, B); b(.05, .15, .20, G); b(-.05, .20, .85, B); b(0, .85, .90, G); b(.05, .90, 1.0, B)
    for q in range(4):
        with v.at(ry=90 * q):
            v.box(-.65, .65, .25, .80, .80, .85, G); v.box(-.60, .60, .30, .75, .80, .85, None, mode='cut'); v.box(-.60, .60, .30, .75, .775, .80, K)
            for i, row in enumerate(FLOWER): [v.box(-.20 + j * .05, -.15 + j * .05, .675 - i * .05 + .025, .725 - i * .05 + .025, .80, .85, G) for j, c in enumerate(row) if c == '#']
            for e in (-1, 1): v.box(e * .30, e * .50, .50, .55, .80, .85, G)
    with v.at(0, 1.0, 0): gilt_lion(v)


@thing('grand_piano', cell=.0125, seed=1, far='half')
def grand_piano(v, BL='lacquer #101114', B2='lacquer #1b1c21', a=36):
    GP = 'gold #cf9f50'; RED = 'felt #7a1f2a'; IV = 'porcelain #f4f0e4'
    # outline of the case seen from above: straight on the left (bass), curved on the right; z: -1.40 the tail, .15 the front of the case
    R = [(-.75, .15), (-.75, -1.18), (-.71, -1.32), (-.60, -1.395), (-.44, -1.395), (-.27, -1.33), (-.13, -1.17), (-.02, -.93), (.10, -.72), (.27, -.55), (.45, -.45), (.60, -.36), (.70, -.22), (.75, -.04), (.75, .15)]; q = np.array(R); curve = np.r_[q[:2], spline(q[1:-1], 60), q[-2:]]; inner = np.c_[curve[:, 0].clip(-.71, .71), curve[:, 1]]; mid = np.array([0, -.55]); inner = mid + (curve - mid) * (.945, .957)
    def slab(P, y0, y1, c, holes=()): v.poly([(x, z) for x, z in P], y0, y1, c, 'y', holes=holes)
    slab(curve, .65, .70, BL); slab(curve, .70, 1.0, BL, holes=[inner]); slab(inner, .70, .80, 'wood #b98a52')      # case and soundboard
    plate = mid + (curve - mid) * (.90, .92); plate = [(x, min(z, .0)) for x, z in plate]; slab(plate, .8375, .8625, GP)
    for x, z0, z1 in ((-.52, -1.08, -.02), (-.33, -1.0, -.02), (-.12, -.80, -.02), (.12, -.52, -.02), (.36, -.32, -.02)):      # openings of the iron plate, with strings over them
        w = .075; v.box(x - w, x + w, .80, .8875, z0, z1, None, mode='cut'); v.box(x - w, x + w, .80, .8125, z0, z1, 'wood #c99a60')
        for k in range(-5, 6, 2): v.line([(x + k * .0125, .8625, z1), (x + k * .0125 - .01, .8625, z0)], 'steel #cfd2d6' if x > -.4 else 'gold #b0713c')
    slab([(x, z) for x, z in ((-.70, .02), (.70, .02), (.70, .06), (-.70, .06))], .85, .925, RED); v.box(-.7125, .7125, .7625, 1.0, .05, .1375, BL); v.box(-.7125, .7125, .9, .925, .1375, .15, B2)
    # keys: a white one is two cubes wide
    v.box(-.75, .75, .65, .7125, .10, .70, BL); v.box(-.7125, .7125, .70, .7125, .14, .66, RED); v.box(-.75, -.6375, .70, .85, .10, .70, BL); v.box(.6375, .75, .70, .85, .10, .70, BL); v.box(-.75, .75, .65, .7375, .6625, .70, BL)
    v.box(-.625, .625, .725, .7625, .15, .65, IV)
    for i in range(50):
        x = -.625 + i * .025; v.box(x, x + .025, .7625, .7625 + .0125, .15, .65, IV if i % 2 else 'porcelain #ebe6d8')
    for i in range(1, 50):
        if i % 7 in (3, 0): continue
        x = -.625 + i * .025; v.box(x - .0125, x, .775, .80, .15, .4875, 'lacquer #17171a')
    v.box(-.70, .70, .8375, 1.0, .1375, .15, B2); v.box(-.25, .25, .925, .95, .1375, .15, GP)      # fallboard with a line of gold for the maker's name
    # lid, propped open; hinge on the left
    with v.at(-.75, 1.0, 0, rz=a): v.sdf(lambda x, y, z: inside(curve + (.75, 0), x, z) & (y >= 0) & (y <= .024) & (z < .10), (0, 0, -1.42), (1.52, .024, .12), BL)
    if a: b = math.radians(a); v.line([(.69, .98, -.30), (-.75 + 1.18 * math.cos(b), 1.0 + 1.18 * math.sin(b), -.30)], GP)
    # desk for the notes
    v.box(-.33, .33, 1.0, 1.0125, .02, .10, BL)
    with v.at(0, 1.0, .05, rx=-14): v.box(-.33, .33, .0, .235, 0, .0126, BL); v.box(-.33, .33, 0, .0126, 0, .05, BL); v.box(-.20, -.005, .0126, .20, .0126, .0252, 'paper #f3efe2'); v.box(.005, .20, .0126, .20, .0126, .0252, 'paper #f3efe2')
    # legs, lyre, pedals
    for x, z in ((-.60, .42), (.60, .42), (-.42, -1.12)):
        v.box(x - .075, x + .075, .60, .65, z - .075, z + .075, BL); v.lathe([(.035, .06), (.045, .09), (.04, .13), (.052, .30), (.062, .50), (.05, .54), (.066, .57), (.066, .60)], x, z, BL); v.cyl(x, z, .1375, .15, .046, c=GP); v.cyl(x, z, .5375, .55, .058, c=GP); v.cyl(x, z, 0, .0626, .032, c=GP)
    for s in (-1, 1): v.tube([(s * .05, .65, .16), (s * .10, .50, .16), (s * .065, .34, .16), (s * .09, .18, .17)], .013, BL, 16)
    v.box(-.13, .13, .125, .1875, .10, .20, BL); [v.box(x - .0125, x + .0125, .0625, .075, .16, .30, GP) for x in (-.0625, 0, .0625)]; [v.line([(x, .075, .18), (x, .63, .16)], GP) for x in (-.0625, 0, .0625)]
    # bench
    with v.at(0, 0, 1.12):
        L = lambda x, y, z: np.where((np.abs(np.mod(x + .075, .15) - .075) < .009) & (np.abs(np.mod(z + .06, .12) - .06) < .009), 1, 0); v.box(-.40, .40, .4375, .5125, -.17, .17, bands(L, 'leather #1e1c20', 'leather #0e0d10'), r=.025); v.box(-.40, .40, .375, .4375, -.17, .17, BL)
        for x in (-1, 1):
            for z in (-1, 1): v.box(x * .355 - .025, x * .355 + .025, 0, .375, z * .125 - .025, z * .125 + .025, BL); v.box(x * .355 - .025, x * .355 + .025, 0, .025, z * .125 - .025, z * .125 + .025, GP)


@thing('concert_piano', cell=.0125, seed=1, far='half')
def concert_piano(v):
    """the grand piano with its lid shut and in deep black without a coat: smooth from every side"""
    grand_piano(v, 'paint #060608', 'paint #0b0b0e', 0)


def inside(P, a, b):
    P = np.asarray(P, float); q = np.zeros(len(a), bool); j = len(P) - 1
    for i in range(len(P)): (x0, y0), (x1, y1) = P[i], P[j]; q ^= ((y0 > b) != (y1 > b)) & (a < (x1 - x0) * (b - y0) / (y1 - y0 + 1e-15) + x0); j = i
    return q


@thing('wedding_arch', cell=.017, lo=.025, seed=9, far='draw')
def wedding_arch(v):
    """a round-headed arch of white lattice, roses and green all over it, thickest at the shoulders"""
    W = 'paint #f4f1ea'; path = lambda t: np.array([-1.2, t * 4.2, 0]) if t < .4 else np.array([1.2, (1 - t) * 4.2, 0]) if t > .6 else np.array([-1.2 * math.cos((t - .4) / .2 * pi), 1.68 + 1.02 * math.sin((t - .4) / .2 * pi), 0])
    T = np.r_[np.linspace(0, .4, 12), np.linspace(.4, .6, 26)[1:], np.linspace(.6, 1, 12)[1:]]
    for z in (-.20, .20): v.tube([path(t) + (0, 0, z) for t in T], .019, W)
    for y in np.arange(.15, 1.7, .225): [v.box(s * 1.2 - .0125, s * 1.2 + .0125, y, y + .025, -.20, .20, W) for s in (-1, 1)]
    for t in np.linspace(.41, .59, 9): p = path(t); v.line([p + (0, 0, -.2), p + (0, 0, .2)], W, w=2)
    for s in (-1, 1): v.box(s * 1.2 - .10, s * 1.2 + .10, 0, .025, -.26, .26, W)
    L = 1.68 * 2 + pi * 1.1; way = lambda q: .4 * q / 1.68 if q < 1.68 else 1 - .4 * (L - q) / 1.68 if q > L - 1.68 else .4 + .2 * (q - 1.68) / (L - 3.36)      # metres along the arch
    big = v.h > .045; rng = v.rng; full = lambda q: min(1, .42 + .75 * math.exp(-((q - 1.75) / .75) ** 2) + .75 * math.exp(-((q - L + 1.9) / .60) ** 2)); turn = lambda q: (path(way(q)), unit(path(way(min(L, q + .03))) - path(way(max(0, q - .03)))))
    if big:      # from afar: a round garland of two greens, single blossoms on it in even steps
        for q0 in np.arange(.60, L - .85, .10): p, n = turn(q0); m, _ = turn(q0 + .10); v.tube([p, m], [.085 + .07 * full(q0), .085 + .07 * full(q0 + .1)], speck('leaf #35633a', 'leaf #41764a', w=(2, 1), seed=5))
        kinds = (('petal #fbf8ee', 'petal #e6c66a'), ('petal #eda9b0', 'petal #a8344c'), ('petal #fbf8ee', 'petal #e6c66a'), ('petal #c8566c', 'petal #7a2036'))
        for i, q in enumerate(np.arange(.66, L - .86, .155)):
            p, n = turn(q); u = unit(np.cross(n, (0, 0, 1))); u = u if u @ (p - (0, 1.4, 0)) > 0 else -u; R = .10 + .07 * full(q)
            for j, a in enumerate((-90, 0, 90) if i % 2 else (-50, 50)): t = math.radians(a); d = u * math.cos(t) + np.array([0, 0, 1]) * math.sin(t); bloom(v, p + d * R, d, *kinds[(i + j * 2) % 4])
        return
    for i, q in enumerate(np.arange(.55, L - .75, .016)):      # green first, then flowers over it
        p, n = turn(q); a = i * 2.39996; u = unit(np.cross(n, (0, 0, 1))); d = u * math.cos(a) + np.array([0, 0, 1]) * math.sin(a); f = full(q); b = p + d * (.09, .10, .15)[i % 3] * (.6 + .4 * f) + (0, 0, .06 * math.sin(a)); e = b + d * rng.uniform(.09, .15) * f + n * rng.uniform(-.05, .05) + (0, -.05, 0)
        if i % 4: leaf(v, [p + d * .04, b, e], .055, DEEPG[i % 3], 'leaf #5d8a55')
        else: sprig(v, [p + d * .05, b, e + (0, -.05, 0)], 6, .019, EUCA)
    for q0 in np.arange(.60, L - .85, .10): p, n = turn(q0); m, _ = turn(q0 + .10); v.tube([p, m], [.10 * full(q0), .10 * full(q0 + .1)], speck(*DEEPG, seed=5), mode='under')
    i = 0
    for q in np.arange(.62, L - .82, .088):
        p, n = turn(q); u = unit(np.cross(n, (0, 0, 1))); f = full(q); u = u if u @ (p - (0, 1.4, 0)) > 0 else -u
        for a in (-100, -62, -22, 22, 62, 100, 145, -145):
            i += 1; t = math.radians(a + rng.uniform(-9, 9)); d = u * math.cos(t) + np.array([0, 0, 1]) * math.sin(t); r = (.040 + .018 * f) * rng.uniform(.85, 1.12)
            if (i * 7) % 10 < 9.5 * f - 1: b = p + d * (.10 + .055 * f) + n * rng.uniform(-.03, .03); (hydrangea(v, b, r * 1.35, CREAM, i) if i % 6 == 0 else lily(v, b, d, r * 1.7, LILY) if i % 6 == 3 else rose(v, b, d, r, ROSES[(2, 1, 2, 0, 1)[i % 5]]))
