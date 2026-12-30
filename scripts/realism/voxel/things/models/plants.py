"""Plants, all their own: leaves are bands and clumps of cubes, never skins with holes in them"""
from vkit import *
import vox_bloom as bloom, vox_lobby as lobby
leaf, unit, frond, palm = bloom.leaf, bloom.unit, lobby.frond, lobby.palm
SOIL = speck('soil #3c2c20', 'soil #4a382a', 'soil #33251b'); BOX = ['leaf #28502c', 'leaf #356336', 'leaf #417441', 'leaf #54884c']; OLIVE = ['leaf #3f5a30', 'leaf #52703a', 'leaf #678548', 'leaf #7c9a58']


def noise(q, seed): i = np.floor(q).astype(int); return hash3(i[:, 0], i[:, 1], i[:, 2], seed)


def foliage(v, d, lo, hi, tones, clump=.05, rough=.05, seed=1, mode='add', flower=None, share=.0):
    """clipped green: d(x, y, z) is how far a place lies outside; the skin goes in and out by clumps of leaves, the deep ones dark. flower: tones strewn over it"""
    def f(x, y, z): p = np.stack([x, y, z], -1); e = d(x, y, z) + rough * (noise(p / clump, seed) - .5) * 1.3 + rough * .5 * (noise(p / clump * 2, seed + 1) - .5); return e <= 0
    def c(i, j, k, x, y, z):
        p = np.stack([x, y, z], -1); e = d(x, y, z); t = noise(p / clump, seed); n = np.clip((1 - t) * 2.2 + (noise(p / clump * 2, seed + 7) - .4) * 1.4 + (y - lo[1]) / (hi[1] - lo[1]) * .8, 0, len(tones) - 1).astype(int)
        if flower: b = noise(p / clump * (1, 1, 1), seed + 3) < share; n = np.where(b, len(tones) + (noise(p / clump, seed + 4) * len(flower)).astype(int), n)
        return [*tones, *(flower or [])], n
    v.sdf(f, lo, hi, c, mode)


def rounded(w, h, dp, r=.06, y0=0):
    return lambda x, y, z: (lambda q: np.sqrt((np.maximum(q, 0) ** 2).sum(0)) + np.minimum(q.max(0), 0) - r)(np.stack([np.abs(x) - w / 2 + r, np.abs(y - y0 - h / 2) - h / 2 + r, np.abs(z) - dp / 2 + r]))


@thing('hedge', seed=1)
def hedge(v): foliage(v, rounded(2.0, .78, .52), (-1.05, 0, -.32), (1.05, .84, .32), BOX, .05, .045)
@thing('hedge_low', seed=2)
def hedge_low(v): foliage(v, rounded(1.0, .32, .28, .04), (-.55, 0, -.2), (.55, .38, .2), BOX, .05, .04, 3)
@thing('shrub_round', seed=3)
def shrub(v): v.cyl(0, 0, 0, .1, .05, c='bark #4a3a2a'); foliage(v, lambda x, y, z: np.sqrt(x * x + ((y - .43) / .93) ** 2 + z * z) - .43, (-.5, .02, -.5), (.5, .92, .5), BOX, .05, .06, 5)


def bed(v, w, d, y0, tones, seed=1, high=.22, n=420):
    """bedding plants: a low cushion of green with flowers of five petals on it"""
    foliage(v, lambda x, y, z: np.maximum(rounded(w, high * 2, d, .10, y0 - high)(x, y, z), y0 - y), (-w / 2 - .05, y0, -d / 2 - .05), (w / 2 + .05, y0 + high + .06, d / 2 + .05), OLIVE[:3], .05, .07, seed); rng = np.random.default_rng(seed); H = v.a; done = []
    for i in range(n):
        x, z = rng.uniform(-w / 2, w / 2), rng.uniform(-d / 2, d / 2)
        if any((x - a) ** 2 + (z - b) ** 2 < .0052 for a, b in done): continue
        k = [int(math.floor(q / v.h)) - v.lo[j] for q, j in ((x, 0), (z, 2))]
        if not (0 <= k[0] < v.a.shape[0] and 0 <= k[1] < v.a.shape[2]): continue
        col_ = np.flatnonzero(v.a[k[0], :, k[1]])
        if not len(col_): continue
        done.append((x, z)); y = (col_[-1] + 1 + v.lo[1]) * v.h; t = tones[int(noise(np.array([[x / .28, 0, z / .28]]), seed)[0] * len(tones)) % len(tones)]; h = v.h; x = math.floor(x / h) * h; z = math.floor(z / h) * h; v.box(x - h, x + 2 * h, y, y + h, z, z + h, t); v.box(x, x + h, y, y + h, z - h, z + 2 * h, t); v.box(x, x + h, y + h, y + 2 * h, z, z + h, 'petal #f3dc7a' if t != 'petal #f2b51e' else 'petal #8a4a16')


for n_, s_, c_ in (('flowerbed_petunia', 1, ['petal #c02a78', 'petal #7a3a9c', 'petal #e889b4', 'petal #f4eef4']), ('flowerbed_marigold', 2, ['petal #f2b51e', 'petal #e8781c', 'petal #f7d14a']), ('flowerbed_red', 3, ['petal #c4202c', 'petal #f6f2ea', 'petal #d83a3a'])):
    thing(n_, seed=s_, far='half', tidy=None)(lambda v, c_=c_, s_=s_: bed(v, 1.15, .95, 0, c_, s_))


@thing('planter_trough', seed=5, far='half', tidy=None)
def trough(v):
    st = speck('stone #dcd3c0', 'stone #d2c8b3', 'stone #e6dece', w=(6, 2, 2)); v.box(-.95, .95, 0, .05, -.25, .25, st); v.box(-1.0, 1.0, .05, .45, -.30, .30, st); v.box(-1.025, 1.025, .45, .50, -.325, .325, st); v.box(-.94, .94, .45, .50, -.24, .24, None, mode='cut'); v.box(-.95, .95, .42, .45, -.25, .25, SOIL); v.box(-.9, .9, .125, .15, .29, .30, 'stone #b8ad98', mode='paint'); v.box(-.9, .9, .35, .375, .29, .30, 'stone #b8ad98', mode='paint')
    bed(v, 1.85, .50, .45, ['petal #c02a78', 'petal #7a3a9c', 'petal #e889b4', 'petal #f4eef4'], 5, .15, 380)
    for i in range(9): x = -.85 + i * .21; v.tube([(x, .55, .24), (x + .02, .52, .345), (x + .03, .40 - .05 * (i % 3), .36)], .02, OLIVE[1 + i % 2]); v.box(x, x + .05, .36 - .05 * (i % 3), .41 - .05 * (i % 3), .35, .40, ('petal #c02a78', 'petal #e889b4')[i % 2])


@thing('bougainvillea', seed=6, far='half')
def bougainvillea(v):
    for a in range(5): t = a * 1.257; v.tube([(.05 * math.cos(t), 0, .05 * math.sin(t)), (.10 * math.cos(t + .5), .30, .10 * math.sin(t + .5)), (.35 * math.cos(t), .62, .35 * math.sin(t))], [.035, .028, .02], 'bark #5a4634')
    B = [(0, .80, 0, .52), (.48, .68, .12, .36), (-.46, .66, .18, .38), (.10, .62, .46, .34), (-.12, .66, -.46, .34), (.42, .84, -.30, .32), (-.38, .92, -.22, .34)]
    foliage(v, lambda x, y, z: np.min([np.sqrt((x - a) ** 2 + ((y - b) / .85) ** 2 + (z - c) ** 2) - r for a, b, c, r in B], 0), (-1, .2, -1), (1, 1.4, 1), OLIVE[:3], .075, .10, 3, flower=['petal #b01e6a', 'petal #c83482', 'petal #dc5a9c'], share=.62)


@thing('cypress', cell=.05, seed=7)
def cypress(v):
    v.cyl(0, 0, 0, .4, .09, c='bark #5a4838'); R = lambda y: np.interp(y, [.15, .5, 1.4, 2.6, 4.0, 5.0, 5.4], [.22, .42, .52, .48, .33, .14, .02])
    foliage(v, lambda x, y, z: np.hypot(x, z) - R(y) * (1 + .13 * np.cos(np.arctan2(x, z) * 7 + np.floor(y / .45) * 1.9) * np.minimum(1, (y % .45) / .2)), (-.65, .15, -.65), (.65, 5.4, .65), ['leaf #1f3f2a', 'leaf #2a5234', 'leaf #37633e'], .10, .09, 2)


def barrel(v, x, z, r):
    n = int(r * 70); f = lambda X, Y, Z: (lambda t, e: e - (r - .022 - .022 * np.abs(np.sin(t * n / 2))))(np.arctan2(X - x, Z - z), np.sqrt((X - x) ** 2 + ((Y - r * .86) / .92) ** 2 + (Z - z) ** 2))
    crest = lambda X, Y, Z: np.where(np.abs(np.sin(np.arctan2(X - x, Z - z) * n / 2)) > .90, np.where(np.floor(Y / v.h).astype(int) % 3 == 0, 2, 1), 0); v.sdf(lambda X, Y, Z: f(X, Y, Z) <= 0, (x - r, 0, z - r), (x + r, r * 1.9, z + r), bands(crest, 'leaf #55753c', 'leaf #7d9c50', 'petal #ecd487'))
    v.cyl(x, z, r * 1.60, r * 1.72, r * .34, c=speck('petal #e9cf7c', 'petal #f2e0a0')); [v.box(x + r * .3 * math.cos(a) - .0125, x + r * .3 * math.cos(a) + .0125, r * 1.70, r * 1.70 + .04, z + r * .3 * math.sin(a) - .0125, z + r * .3 * math.sin(a) + .0125, 'petal #e8a21e') for a in np.arange(7) * .9]


@thing('cactus_barrel', cell=.0125, seed=8, far='half')
def cactus_barrel(v): barrel(v, -.09, 0, .25); barrel(v, .25, .10, .13)


@thing('cactus_saguaro', seed=9, far='half')
def saguaro(v):
    def arm(P, r):
        P = spline(np.array(P, float), 40); T = P[1:] - P[:-1]
        def near(x, y, z): q = np.stack([x, y, z], -1); return (((q[:, None] - P[None, :-1]) ** 2).sum(-1)).argmin(1)
        def f(x, y, z): i = near(x, y, z); q = np.stack([x, y, z], -1) - P[i]; up = T[i] / np.linalg.norm(T[i], axis=1)[:, None]; q = q - up * (q * up).sum(1, keepdims=True); s = np.cross(up, (0, 0, 1.)); s /= np.linalg.norm(s, axis=1)[:, None] + 1e-9; w = np.cross(s, up); t = np.arctan2((q * s).sum(1), (q * w).sum(1)); return np.linalg.norm(q, axis=1), t, i
        lo = P.min(0) - r; hi = P.max(0) + r; end = lambda x, y, z: np.sqrt((x - P[-1][0]) ** 2 + (y - P[-1][1]) ** 2 + (z - P[-1][2]) ** 2) <= r * .92
        v.sdf(lambda x, y, z: (lambda e, t, i: (e <= r - .03 * (np.cos(t * 12) < -.1)) & (i < len(P) - 2))(*f(x, y, z)) | end(x, y, z), lo, hi, lambda i, j, k, x, y, z: (['leaf #3c5e38', 'leaf #54794a', 'petal #d9cfa2'], (lambda e, t, n: np.where(np.cos(t * 12) < -.1, 0, np.where((np.cos(t * 12) > .55) & (j % 4 == 0), 2, 1)))(*f(x, y, z))))
    arm([(0, 0, 0), (0, 1.0, 0), (.01, 2.2, 0), (0, 3.28, 0)], .19); arm([(.12, 1.35, 0), (.34, 1.36, .02), (.46, 1.52, .02), (.47, 1.9, .02), (.46, 2.45, 0)], .125); arm([(-.12, 1.05, 0), (-.32, 1.06, -.02), (-.42, 1.22, -.02), (-.43, 1.6, -.02), (-.42, 1.95, 0)], .115)
    for x, y, r in ((0, 3.46, .13), (.46, 2.55, .08), (-.42, 2.05, .07)):
        for i in range(5): a = i * 1.257; v.box(x + r * math.cos(a) - .025, x + r * math.cos(a) + .025, y - .025, y + .05, r * math.sin(a) - .025, r * math.sin(a) + .025, 'petal #f5efe0'); v.box(x + r * math.cos(a) - .0125, x + r * math.cos(a) + .0125, y + .05, y + .075, r * math.sin(a) - .0125, r * math.sin(a) + .0125, 'petal #e8b83a')


def tuft(v, n, high, out, w, tones, rib, thin=False, y0=0, seed=1, bend=.5):
    rng = np.random.default_rng(seed)
    for i in range(n):
        k = (i + .5) / n; a = i * 2.39996; c, s = math.cos(a), math.sin(a); o = out * (.25 + .75 * k) * rng.uniform(.85, 1.1); h = high * (1 - .55 * k ** 1.6) * rng.uniform(.88, 1.08); P = [(c * .03, y0, s * .03), (c * o * .45, y0 + h * .66, s * o * .45), (c * o * .85, y0 + h * (1 - .12 * bend), s * o * .85), (c * o * 1.12, y0 + h * (1 - bend * (.25 + .5 * k)), s * o * 1.12)]
        if thin: v.line(spline(np.array(P), 14), tones[i % len(tones)], 'under')
        else: leaf(v, P, w, tones[i % len(tones)], rib, .3, 'under')


@thing('yucca', cell=.0125, seed=10, far='half')
def yucca(v): v.ball(0, .08, 0, .10, .12, .10, c='bark #7a6a4c'); tuft(v, 54, 1.02, .52, .05, ['leaf #5d7f58', 'leaf #6d9066', 'leaf #4e6e4c'], 'leaf #a9b87c', bend=.35)
@thing('grass_tuft', cell=.0125, seed=11, far='draw', tidy=None)
def grass(v): tuft(v, 120 if v.h < .02 else 46, .50, .28, .01, ['leaf #7f8f4e', 'leaf #93a25c', 'leaf #b8a968', 'leaf #6c7f44'], None, True, bend=.7); v.ball(0, .02, 0, .06, .05, .06, c='leaf #5c6a3c')
@thing('agave', cell=.0125, seed=12, far='half')
def agave(v):
    for i in range(34):
        k = (i + .5) / 34; a = i * 2.39996; c, s = math.cos(a), math.sin(a); o = .16 + .46 * k; h = .66 * (1 - k) ** .8 + .10; P = [(c * .05, .03, s * .05), (c * o * .55, .05 + h * .42, s * o * .55), (c * o, .06 + h * .90, s * o), (c * (o + .02), .10 + h, s * (o + .02))]; leaf(v, P, .135, ('leaf #5f8a7c', 'leaf #6e998a', 'leaf #527a6e')[i % 3], None, .45, 'add'); v.line([P[-1], (c * (o + .03), .145 + h, s * (o + .03))], 'bark #5a3a28')


# ── palms of the street ──
def trunk(v, h, r0, r1, lean=(0, 0), boots=True):
    big = v.h > .08; near = lambda a: np.round(a / v.h) * v.h if big else a      # in large cubes the trunk keeps one width and moves aside by whole cubes
    q = lambda y: (near(lean[0] * (y / h) ** 2), near(lean[1] * (y / h) ** 2)); R = lambda y: np.where(y < .3, r0 + .02, (r0 + r1) / 2 - .01) if big else r1 + (r0 - r1) * np.exp(-y / .35) + (r0 - r1) * .35 * (1 - y / h)
    def c(x, y, z): t = np.arctan2(x - q(y)[0], z - q(y)[1]) / tau; p = .15 if v.h < .08 else 3 * v.h; k = np.floor(y / p).astype(int); return np.where((y / p) % 1 < .34, 0, np.where(np.floor((t + (k % 2) * .5 / 8) * 8).astype(int) % 2 == 0, 1, 2)) if boots else np.where((y / .20) % 1 < .27, 0, 1 + (hash3(k, k * 0, k * 0, 2) > .5))
    v.sdf(lambda x, y, z: np.hypot(x - q(y)[0], z - q(y)[1]) <= R(y) - (.03 * ((y / .15) % 1 < .34) if boots and v.h < .08 else 0), (-r0 - abs(lean[0]), 0, -r0 - abs(lean[1])), (r0 + abs(lean[0]), h, r0 + abs(lean[1])), bands(c, *(('bark #5c4632', 'bark #846a4c', 'bark #93785a') if boots else ('bark #7a6650', 'bark #9a866a', 'bark #a8957a')))); return q(h)


def feather(v, P, wide, greens, rib, first=.10, droop=.30):
    """one long leaf of a palm along the points P: a blade that hangs a little to both sides of its rib, its edge cut into leaflets; drawn for the size of the cube, so that it stays a leaf from afar"""
    h = v.h; P = spline(np.array(P, float), 48); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = int(d[-1] / h * 2.2) + 2; s = np.linspace(0, d[-1], n); C = np.stack([np.interp(s, d, P[:, i]) for i in range(3)], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; S = np.cross(T, (0, 1, 0)); S /= np.linalg.norm(S, axis=1)[:, None] + 1e-9
    t = s / d[-1]; q = np.clip((t - first) / (1 - first), 0, 1); W = wide / 2 * np.where(t < first, 0, np.sin(pi * np.minimum(1, .16 + .60 * q)) ** .9 * (1 - q ** 3.2) * np.minimum(1, q * 6 + .35)); m = max(3, int(wide / 2 / h * 2.2) + 1); step = max(2.0 * h, .10)
    for k in range(m, -1, -1):      # from the edge to the rib
        r = (k + .5) / (m + .5); a = r * W; back = s - a * .75      # leaflets sweep forward
        on = np.ones(n, bool) if r < .45 else (back / step) % 1 < .56
        for e in (-1, 1):
            i = np.flatnonzero(on & (a <= W) & (W > h * .4)); p = C[i] + S[i] * (e * a[i])[:, None]; p[:, 1] -= droop * a[i] * (1 + 1.2 * a[i] / wide)
            I = np.floor(p / h).astype(int); g = (np.floor(back[i] / step).astype(int) + (e > 0)) % len(greens)
            for c in range(len(greens)): v.write(I[g == c], greens[c], 'add' if r < .45 else 'under')
    v.line(C[::2][:-1 if h < .08 else -2], rib, 'add')


def date_palm(h):
    """a slim trunk with a collar of cut stalks and seventeen leaves in three tiers, each of them to be told from the next"""
    def f(v):
        x, z = trunk(v, h, .20, .15); G = ['leaf #4f7748', 'leaf #5f8a50']; L = ['leaf #6c9656', 'leaf #7ba45e']; D = ['leaf #3f6440', 'leaf #4b7246']
        cone = ('bark #a07c4e', 'bark #7c5c38', 'bark #b8935e'); v.sdf(lambda X, Y, Z: np.hypot(X - x, Z - z) <= np.interp(Y, [h - .55, h - .15, h + .15, h + .35], [.15, .27, .25, .10]), (x - .3, h - .55, z - .3), (x + .3, h + .35, z + .3), lambda i, j, k, X, Y, Z: (cone, np.where((np.floor(Y / .10) + np.floor((np.arctan2(X - x, Z - z) / tau + 1) * 12)) % 2 == 0, 0, np.where(Y % .10 < .05, 1, 2))))
        for n, o, up, end, tones, turn in ((6, 2.45, .62, -.95, D, .2), (6, 2.65, 1.35, .10, G, .72), (5, 1.75, 1.95, 1.10, L, .35)):      # low, middle, steep
            for i in range(n):
                a = (i + turn) * tau / n + .10 * math.sin(i * 5.1 + n); c, s = math.cos(a), math.sin(a); b = o * (1 + .07 * math.sin(i * 3.7 + o)); at_ = lambda r, y: (x + c * r, h + .15 + y, z + s * r)
                feather(v, [at_(.08, 0), at_(b * .28, up * .80), at_(b * .62, up), at_(b * .88, up * .55 + end * .45), at_(b, end)], .56, tones, 'leaf #a3a860')
        for i in range(6): a = (i + .5) * tau / 6; q = lambda r, y: (x + r * math.cos(a), h + y, z + r * math.sin(a)); v.h < .08 and v.tube([q(.2, .1), q(.34, -.05), q(.36, -.30)], .05, 'petal #b8742a')      # dates
    return f
thing('palm_date_s', cell=.05, seed=13, far='draw', tidy=2)(date_palm(3.0)); thing('palm_date_m', cell=.05, seed=14, far='draw', tidy=2)(date_palm(6.5))


def fan_palm(h, lean):
    """tall and slim: a small head of narrow leaves over a skirt of dry ones"""
    def f(v):
        x, z = trunk(v, h, .21, .125, lean, False); G = (['leaf #56803f', 'leaf #66914a'], ['leaf #48703a', 'leaf #578343'], ['leaf #779f54', 'leaf #88ae60']); T = ['leaf #a08a58', 'leaf #8a7446', 'leaf #b39c68']
        for i in range(18): a = i * tau / 18; k = i % 3; q = lambda r, y: (x + r * math.cos(a), h + y, z + r * math.sin(a)); v.tube([q(.10, .1), q(.30, -.15 - .1 * k), q(.27, -.75 - .20 * k)], max(.05, v.h * .75), T[k])
        for n, o, up, end, tones, turn in ((7, 1.62, .25, -1.0, G[1], .1), (6, 1.85, .95, -.15, G[0], .6), (5, 1.30, 1.45, .75, G[2], .3)):      # low, middle, steep
            for i in range(n): a = (i + turn) * tau / n + .13 * math.sin(i * 4.3 + n); c, s = math.cos(a), math.sin(a); b = o * (1 + .06 * math.sin(i * 3.1 + o)); at_ = lambda r, y: (x + c * r, h + .15 + y, z + s * r); feather(v, [at_(.05, 0), at_(b * .40, up * .72), at_(b * .72, up), at_(b, end)], .46, tones, 'leaf #a7a85c', first=.16, droop=.40)
    return f
for n_, h_, l_, s_ in (('palm_fan_s', 5.5, (.1, .1), 15), ('palm_fan_m', 9.6, (.35, .1), 16), ('palm_fan_l', 14.4, (.3, -.1), 17)): thing(n_, cell=.05, seed=s_, far='draw', tidy=2)(fan_palm(h_, l_))


# ── in pots ──
def square_pot(v, w, h, c, rim):
    v.box(-w / 2, w / 2, .025, h, -w / 2, w / 2, c); v.box(-w / 2 + .05, w / 2 - .05, 0, .025, -w / 2 + .05, w / 2 - .05, 'matt #16171a'); v.box(-w / 2, w / 2, h - .05, h, -w / 2, w / 2, rim); v.box(-w / 2 + .05, w / 2 - .05, h - .05, h, -w / 2 + .05, w / 2 - .05, None, mode='cut'); v.box(-w / 2 + .05, w / 2 - .05, h - .075, h - .025, -w / 2 + .05, w / 2 - .05, SOIL)
@thing('potted_palm', seed=18, tidy=2, far='draw')
def potted_palm(v): square_pot(v, .45, .45, 'stone #4a4c50', 'gold #cda45a'); palm(v, .42, 11, 1.72, 1.10, lobby.GREENS, leaf=.40)
@thing('potted_palm_l', seed=19, tidy=2, far='draw')
def potted_palm_l(v): square_pot(v, .55, .55, 'stone #4a4c50', 'gold #cda45a'); palm(v, .52, 12, 2.25, 1.42, lobby.GREENS, leaf=.48)


@thing('potted_monstera', cell=.0125, seed=20, far='half')
def monstera(v):
    v.lathe([(.17, 0), (.20, .04), (.26, .30), (.275, .33), (.275, .3875)], c=speck('stone #b4623c', 'stone #a85834', 'stone #bf6d46', w=(6, 2, 1))); v.cyl(0, 0, .35, .3875, .245, c=None, mode='cut'); v.cyl(0, 0, .34, .3625, .25, c=SOIL); G = ['leaf #2d6236', 'leaf #387442', 'leaf #24522d']
    for i in range(17):
        k = (i + .5) / 17; a = i * 2.39996; c, s = math.cos(a), math.sin(a); o = .12 + .40 * k; h = .46 + .56 * (1 - k) ** .8; t = np.array([c * o, .34 + h, s * o]); v.tube([(c * .05, .35, s * .05), (c * o * .45, .35 + h * .75, s * o * .45), t], .013, 'leaf #6a9050'); d = unit((c, -.35 - .35 * k, s)); u = unit(np.cross(d, (0, 1, 0))); r = .36 - .05 * (i % 3)
        g = G[i % 3]; leaf(v, [t - d * r * .18, t + d * r * .4, t + d * r * .75, t + d * r * 1.02], r * .42, g, None, .12, 'add')
        for j in range(5):
            for e in (-1, 1): b = t + d * r * (-.12 + .20 * j); q = b + (u * e * (.50 - .05 * abs(j - 1.5)) + d * (.10 * j - .12)) * r + (0, -.05 * r, 0); leaf(v, [b, (b + q) / 2 + (0, .015, 0), q], r * .185, g, None, .1, 'add')
        v.line([t - d * r * .15, t + d * r * .5, t + d * r * .98], 'leaf #7fae62', 'paint')


@thing('bamboo_pot', cell=.0125, seed=21, far='half')
def bamboo(v):
    v.box(-.45, .45, .025, .45, -.20, .20, 'stone #45474b'); v.box(-.40, .40, 0, .025, -.15, .15, 'matt #16171a'); v.box(-.425, .425, .40, .45, -.175, .175, None, mode='cut'); v.box(-.425, .425, .375, .425, -.175, .175, SOIL); G = ['leaf #5f8a3c', 'leaf #719c48', 'leaf #4e7834', 'leaf #86ad58']; rng = v.rng
    for i in range(13):
        x = -.36 + .06 * i + rng.uniform(-.02, .02); z = rng.uniform(-.11, .11); h = rng.uniform(2.2, 3.1); lx, lz = rng.uniform(-.16, .16), rng.uniform(-.14, .14); at_ = lambda y: np.array([x + lx * (y / 3) ** 2, y, z + lz * (y / 3) ** 2]); c = ('leaf #a3b45c', 'leaf #8fa650', 'leaf #b6b568')[i % 3]; v.tube([at_(y) for y in np.linspace(.40, h, 14)], [.017, .010], c)
        for j, y in enumerate(np.arange(.62 + .03 * i % .2, h, .24)):
            p = at_(y); v.box(p[0] - .02, p[0] + .02, y, y + .0125, p[2] - .02, p[2] + .02, 'leaf #d5d398')
            if y > 1.0:
                for m in range(3): a = rng.uniform(0, tau); d = np.array([math.cos(a), rng.uniform(.1, .5), math.sin(a)]); b = p + d * rng.uniform(.06, .16); v.line([p, b], c, 'under'); [leaf(v, [b, b + (math.cos(a + w) * .08, .01, math.sin(a + w) * .08), b + (math.cos(a + w) * .19, -.07, math.sin(a + w) * .19)], .026, G[(i + j + m) % 4], None, .2) for w in (-.7, 0, .7)]
