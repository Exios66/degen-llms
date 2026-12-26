"""What lives in the reef and what stands beside it: sharks, rays, a whale shark, a turtle, fish of the reef, corals and weed, the jaws to be photographed in, panels, what the old casino left on the sea bed.
Animals look towards +z and hang about their own middle; the browser bends them as they swim (docs/js/gfx/voxel/sea.js). Corals take a dye."""
from vkit import *
from scipy.interpolate import PchipInterpolator as Smooth

mixed = lambda a, b, t: a + (b - a) * t


def body(v, L, rows, skin, full=2.0):
    """rows of [place from the nose 0 to the tail 1, half width, height above, depth below, middle] in lengths; skin(u, up, x, y, z) -> (tones, number), up -1 belly .. 1 back"""
    A = np.array(rows, float); f = [Smooth(A[:, 0], A[:, i]) for i in range(1, 5)]; e = v.h * .55
    def at(x, y, z): u = np.clip(.5 - z / L, 0, 1); w, t, b, m = (g(u) * L for g in f); q = y - m; h = np.where(q > 0, t, b); return u, np.maximum(w, e), np.maximum(h, e), q
    def inside(x, y, z): u, w, h, q = at(x, y, z); return (np.abs(z) <= L / 2) & ((np.abs(x) / w) ** full + (np.abs(q) / h) ** full <= 1)
    def paint(i, j, k, x, y, z): u, w, h, q = at(x, y, z); return skin(u, q / h, x, y, z)
    W, T, B = A[:, 1].max() * L + v.h, (A[:, 2] + A[:, 4]).max() * L + v.h, (A[:, 3] - A[:, 4]).max() * L + v.h; v.sdf(inside, (-W, -B, -L / 2), (W, T, L / 2), paint)


def fin(v, rf, rb, tf, tb, c, thick=.03, bow=.12, n=26):
    """a sheet from its root (front, back) to its tip (front, back), the rear edge hollow"""
    rf, rb, tf, tb = (np.array(p, float) for p in (rf, rb, tf, tb)); ch = rb - rf
    v.hull(lambda u, w: mixed(mixed(rf, rb, u), mixed(tf, tb, u), w) + ch * math.sin(pi * w) * bow * (.6 - 1.6 * u), n, n, c, thick, 'under')


def counter(back, flank, belly, edge=-.15, more=None):
    """dark above, pale below, a broken edge between; more(u, up, x, y, z, number) may put tones 3, 4… on it"""
    def skin(u, up, x, y, z):
        n = up + .07 * np.sin(z * 9 + 2 * np.sin(z * 5)) + .05 * np.sin(z * 41 + x * 30); t = np.where(n > .45, 0, np.where(n > edge, 1, 2)); return (back, flank, belly, *(more.tones if more else ())), (more(u, up, x, y, z, t) if more else t)
    return skin


def told(*tones):
    def d(f): f.tones = tones; return f
    return d


DARK = 'paint #14181c'; TOOTH = 'paint #f6f2e4'


# ── the large ones ──
@thing('sea_shark', cell=.0125, hang=True, third=1)
def shark(v, L=2.4):
    """a sand tiger: slim snout, open teeth, two dorsal fins alike, rusty spots"""
    B, F, W = 'paint #5e6256', 'paint #83836f', 'paint #dedbca'
    @told('paint #5f4a34', DARK, TOOTH, 'paint #c9b46a')
    def more(u, up, x, y, z, t):
        s = np.sin(z * 17.3 + 5) * np.sin(y * 31 + z * 7) * np.sin(z * 5.1 + x * 40); t = np.where((s > .52) & (up > -.1) & (u > .2) & (u < .92), 3, t)
        for i in range(5): t = np.where((np.abs(u - .205 - .014 * i) < .0032) & (np.abs(up - .05) < .42), 4, t)
        line = .055 + .055 * np.clip((-up) * 1.0, 0, 1); m = (u > .035) & (u < .125) & (np.abs(up + .30 + (u - .04) * 3.2) < .20); t = np.where(m, 4, t); t = np.where(m & (np.mod(np.floor(z / .0125), 2) == 0), 5, t); e = np.hypot((u - .088) * L, (up - .28) * .045 * L / 2); return np.where(e < .019, np.where(e < .011, 4, 6), t)
    body(v, L, [[0, .006, .006, .006, .004], [.025, .020, .015, .014, .004], [.07, .036, .031, .029, .002], [.13, .047, .047, .047, 0], [.24, .062, .071, .061, 0], [.38, .067, .082, .070, 0], [.55, .055, .066, .056, .002], [.70, .035, .043, .037, .006], [.82, .019, .025, .022, .010], [.89, .013, .019, .017, .015], [1, .006, .008, .008, .062]], counter(B, F, W, -.2, more))
    sharkfins(v, L, .115, .112, F, B)


def sharkfins(v, L, dorsal, second, F, B, at_=(.47, .57)):
    z = lambda u: L * (.5 - u); q = L
    for s in (-1, 1): fin(v, (s * .045 * q, -.020 * q, z(.27)), (s * .045 * q, -.030 * q, z(.395)), (s * .225 * q, -.085 * q, z(.425)), (s * .215 * q, -.086 * q, z(.44)), F, .03 * L / 2.4); fin(v, (s * .024 * q, -.036 * q, z(.60)), (s * .020 * q, -.034 * q, z(.67)), (s * .080 * q, -.082 * q, z(.66)), (s * .074 * q, -.080 * q, z(.69)), F, .02 * L / 2.4)
    d = at_[0]; fin(v, (0, .066 * q, z(d - .03)), (0, .052 * q, z(d + .115)), (0, (.075 + dorsal) * q, z(d + .115)), (0, (.068 + dorsal) * q, z(d + .13)), B, .03 * L / 2.4); fin(v, (0, .032 * q, z(.675)), (0, .024 * q, z(.775)), (0, second * q, z(.765)), (0, (second - .006) * q, z(.78)), B, .02 * L / 2.4); fin(v, (0, -.020 * q, z(.72)), (0, -.014 * q, z(.78)), (0, -.090 * q, z(.775)), (0, -.086 * q, z(.80)), F, .02 * L / 2.4)
    fin(v, (0, .024 * q, z(.865)), (0, .010 * q, z(.985)), (0, .190 * q, z(1.065)), (0, .180 * q, z(1.085)), B, .026 * L / 2.4, .25); fin(v, (0, .006 * q, z(.865)), (0, .012 * q, z(.965)), (0, -.085 * q, z(.965)), (0, -.080 * q, z(.98)), F, .02 * L / 2.4)


@thing('sea_hammer', cell=.0125, hang=True, third=1)
def hammer(v, L=2.5):
    """a scalloped hammerhead: a high dorsal fin, eyes at the ends of its head"""
    B, F, W = 'paint #5b6872', 'paint #8795a0', 'paint #e6e8e2'
    @told(DARK)
    def more(u, up, x, y, z, t):
        for i in range(5): t = np.where((np.abs(u - .195 - .013 * i) < .003) & (np.abs(up - .02) < .40), 3, t)
        return t
    body(v, L, [[0, .012, .010, .010, 0], [.03, .036, .022, .020, 0], [.12, .050, .048, .040, 0], [.24, .062, .076, .056, 0], [.38, .062, .084, .060, 0], [.55, .048, .062, .046, .002], [.72, .029, .037, .029, .006], [.84, .016, .021, .018, .010], [.90, .012, .018, .016, .016], [1, .006, .008, .008, .060]], counter(B, F, W, -.05, more))
    sharkfins(v, L, .20, .072, F, B, (.30,)); q = L
    def head(x, y, z): a = np.abs(x) / (.150 * q); m = .487 * q - .030 * q * a ** 2 + .008 * q * np.cos(a * 6); return (a < 1) & (np.abs(z - m + .012 * q) < .036 * q * (1 - .25 * a ** 6)) & (np.abs(y - .004 * q) < np.maximum(.019 * q * (1 - .35 * a ** 4), v.h * .6))
    v.sdf(head, (-.16 * q, -.03 * q, .40 * q), (.16 * q, .04 * q, .54 * q), bands(lambda x, y, z: y < .000 * q, B, W))
    for s in (-1, 1): v.ball(s * .150 * q, .004 * q, .458 * q, .010 * q, .013 * q, .015 * q, 'paint #cfc59a'); v.ball(s * .156 * q, .004 * q, .460 * q, .007 * q, .008 * q, .009 * q, DARK)


@thing('sea_whale', cell=.025, hang=True, third=1)
def whale(v, L=6.0):
    """a whale shark: rows of white dots between pale lines on slate blue"""
    B, F, W = 'paint #2a4152', 'paint #3d5a6c', 'paint #dfe6e2'
    @told('paint #d8e8ea', 'paint #587687', DARK)
    def more(u, up, x, y, z, t):
        c = z / .16; k = np.floor(c); ring = np.arctan2(x, np.maximum(y, -9)) * 2.9; r = np.mod(ring + .5 * np.mod(k, 2), 1) - .5; d = np.hypot((np.mod(c, 1) - .5) * .16, r * .11 * (1 + .6 * (u > .15))); up_ = up > -.28; t = np.where(up_ & (np.mod(c, 1) < .13), 4, t); t = np.where(up_ & (d < np.where(u < .16, .022, .034)), 3, t)
        for i in range(5): t = np.where((np.abs(u - .215 - .014 * i) < .0030) & (np.abs(up - .0) < .38), 5, t)
        e = np.hypot((u - .045) * L, (up + .15) * .12); return np.where((u < .012) & (np.abs(up) < .45), 5, np.where(e < .045, 5, t))
    body(v, L, [[0, .070, .016, .018, 0], [.012, .092, .030, .030, 0], [.06, .104, .050, .052, 0], [.16, .108, .078, .074, 0], [.30, .104, .098, .084, 0], [.45, .086, .088, .076, 0], [.62, .056, .060, .052, .004], [.78, .029, .033, .029, .010], [.88, .016, .021, .019, .018], [1, .006, .009, .009, .070]], counter(B, F, W, -.42, more), 2.3)
    z = lambda u: L * (.5 - u); q = L; G = speck(F, B, w=(3, 2))
    for s in (-1, 1): fin(v, (s * .080 * q, -.030 * q, z(.25)), (s * .080 * q, -.040 * q, z(.34)), (s * .29 * q, -.085 * q, z(.42)), (s * .272 * q, -.085 * q, z(.45)), G, .09, n=48); fin(v, (s * .034 * q, -.040 * q, z(.60)), (s * .030 * q, -.038 * q, z(.655)), (s * .085 * q, -.085 * q, z(.66)), (s * .080 * q, -.084 * q, z(.685)), G, .06)
    fin(v, (0, .075 * q, z(.47)), (0, .055 * q, z(.57)), (0, .175 * q, z(.565)), (0, .168 * q, z(.595)), G, .08, n=40); fin(v, (0, .040 * q, z(.68)), (0, .032 * q, z(.735)), (0, .082 * q, z(.735)), (0, .079 * q, z(.755)), G, .05); fin(v, (0, .030 * q, z(.88)), (0, .018 * q, z(.965)), (0, .225 * q, z(1.045)), (0, .212 * q, z(1.08)), G, .08, .2, 48); fin(v, (0, .010 * q, z(.88)), (0, .014 * q, z(.95)), (0, -.105 * q, z(.985)), (0, -.098 * q, z(1.01)), G, .06, .2, 40)


def wings(v, S, fore, rear, up, low, thick=(.060, .026), wide=.5, lift=.03):
    """the flat body of a ray, S from tip to tip"""
    def shape(x, y, z):
        a = np.abs(x) / (wide * S); q = np.clip(a, 0, 1); zf, zr = fore(q) * S, rear(q) * S; t = np.clip((zf - z) / np.maximum(zf - zr, 1e-3), 0, 1); foil = np.sin(pi * t ** .65) ** .8; mid = np.exp(-(q / .24) ** 2); m = lift * S * q * q; return (a <= 1) & (z <= zf) & (z >= zr) & (y - m <= np.maximum(foil * (.012 * (1 - q) + mid * thick[0]) * S, v.h * .55)) & (m - y <= np.maximum(foil * (.012 * (1 - q) + mid * thick[1]) * S, v.h * .55))
    def paint(i, j, k, x, y, z): q = np.clip(np.abs(x) / (wide * S), 0, 1); top = y > lift * S * q * q - v.h * .52 * (q > .3) - .001; (a, n), (b, m) = up(x / S, z / S), low(x / S, z / S); return (*a, *b), np.where(top, n, m + len(a))
    v.sdf(shape, (-wide * S, -.06 * S, -.45 * S), (wide * S, .12 * S, .40 * S), paint)


def belly(x, z):
    t = np.zeros(x.shape, int)
    for i in range(5): t = np.where((np.abs(z + .02 - .035 * i + .0) < .006) & (np.abs(np.abs(x) - .062) < .018), 1, t)
    return ('paint #ece9de', 'paint #8a8280'), np.where((np.abs(z - .135) < .008) & (np.abs(x) < .035), 1, t)


dots_ = lambda x, z, p, r: (np.hypot(np.mod(x + .5 * p * np.mod(np.floor(z / p), 2) + .013 * np.sin(z * 31), p) - p / 2, np.mod(z, p) - p / 2) < r * (.72 + .28 * np.sin(np.floor(x / p) * 7 + np.floor(z / p) * 3)))


@thing('sea_ray', cell=.0125, hang=True, third=1)
def ray(v, S=1.5):
    """a spotted eagle ray"""
    wings(v, S, lambda q: .17 - .24 * q ** 1.35 + .05 * np.exp(-(q / .14) ** 2), lambda q: -.20 + .11 * np.sin(pi * q ** .9) - .13 * q ** 3, lambda x, z: (('paint #26303e', 'paint #303c4c', 'paint #e4ebe4'), np.where(dots_(x, z, .052, .017), 2, np.where(np.sin(x * 40) * np.sin(z * 33) > .3, 1, 0))), belly)
    v.ball(0, .012 * S, .20 * S, .060 * S, .042 * S, .085 * S, bands(lambda x, y, z: y < .004 * S, 'paint #303c4c', 'paint #ece9de')); [v.ball(s * .058 * S, .022 * S, .205 * S, .012 * S, .015 * S, .018 * S, DARK) for s in (-1, 1)]; v.tube([(0, .015 * S, -.17 * S), (0, .025 * S, -.45 * S), (0, .012 * S, -.80 * S), (0, .02 * S, -1.05 * S)], [.016, .010, .006, .004], DARK, n=8)


@thing('sea_manta', cell=.025, hang=True, third=1)
def manta(v, S=2.9):
    """a manta: black above with two pale shoulders, horns before its mouth"""
    def up(x, z): a = np.abs(x); sh = (np.hypot((a - .15) / .11, (z - .02 - .25 * (a - .15)) / .045) < 1); return ('paint #1a212b', 'paint #232c38', 'paint #c5d0d2'), np.where(sh, 2, np.where(np.sin(x * 21) * np.sin(z * 17) > .35, 1, 0))
    wings(v, S, lambda q: .20 - .30 * q ** 1.6, lambda q: -.23 + .10 * np.sin(pi * q) - .14 * q ** 3, up, belly, (.056, .024))
    for s in (-1, 1): v.tube([(s * .078 * S, 0, .17 * S), (s * .075 * S, -.008 * S, .25 * S), (s * .060 * S, -.022 * S, .33 * S)], [.05, .045, .03], 'paint #1a212b', n=5); v.ball(s * .105 * S, .018 * S, .165 * S, .014 * S, .014 * S, .020 * S, DARK)
    v.tube([(0, .01 * S, -.20 * S), (0, .02 * S, -.45 * S), (0, .012 * S, -.72 * S)], [.03, .015, .01], DARK, n=6)


@thing('sea_sting', cell=.0125, hang=True, third=1)
def sting(v, S=.62):
    """a small ray for a pool to stroke it in: round, sand-coloured, blue spots"""
    wings(v, S, lambda q: .40 * np.sqrt(np.maximum(0, 1 - q ** 2.2)), lambda q: -.42 * np.sqrt(np.maximum(0, 1 - q ** 1.9)), lambda x, z: (('paint #a98a5c', 'paint #96774c', 'paint #3a78c8'), np.where(dots_(x, z, .17, .042), 2, np.where(np.sin(x * 30) * np.sin(z * 26) > .2, 1, 0))), belly, (.10, .02), lift=0)
    [v.ball(s * .13 * S, .085 * S, .20 * S, .035 * S, .040 * S, .045 * S, DARK) for s in (-1, 1)]; v.tube([(0, .01, -.40 * S), (0, .02, -.72 * S), (0, .01, -1.05 * S)], [.018, .012, .006], 'paint #96774c', n=6)


@thing('sea_turtle', cell=.0125, hang=True, third=1)
def turtle(v, L=.95):
    """a green turtle: scutes with rays of amber, flippers with scales"""
    R = (.40 * L, .20 * L, .48 * L); C = [(0, .33 - .20 * k) for k in range(5)] + [(s * .23, .24 - .20 * k) for k in range(4) for s in (-1, 1)]; C += [(.44 * math.cos(a), .46 * math.sin(a)) for a in np.linspace(0, tau, 22, endpoint=False)]; C = np.array(C)
    def shell(i, j, k, x, y, z):
        p = np.stack([x / (2 * R[0]), z / (2 * R[2])], -1); d = np.linalg.norm(p[:, None] - C[None], axis=2); o = np.sort(d, 1); near = np.argmin(d, 1); a = np.arctan2(p[:, 1] - C[near, 1], p[:, 0] - C[near, 0]); return ('paint #2e2a18', 'paint #6d5a2a', 'paint #a8823c', 'paint #4c4a22'), np.where(o[:, 1] - o[:, 0] < .026, 0, np.where(np.sin(a * 9 + near * 2) > .35, 2, np.where(np.sin(a * 9 + near * 2) > -.4, 1, 3)))
    out = lambda x, z: np.hypot(x / R[0], z / R[2]) * (1 + .10 * np.maximum(0, -z / R[2]) ** 6)
    v.sdf(lambda x, y, z: (y >= 0) & (out(x, z) ** 2 + (y / R[1]) ** 2.2 <= 1), (-R[0], 0, -R[2]), (R[0], R[1], R[2]), shell); v.sdf(lambda x, y, z: (y < 0) & (out(x, z) ** 2 + (y / (R[1] * .42)) ** 2 <= 1), (-R[0], -.1 * L, -R[2]), (R[0], 0, R[2]), 'paint #e0d29c')
    S = speck('paint #5c5f34', 'paint #46481f', 'paint #cfc089', w=(5, 3, 3)); v.ball(0, .015 * L, .60 * L, .075 * L, .072 * L, .13 * L, S); v.ball(0, .0, .49 * L, .07 * L, .055 * L, .10 * L, S); [v.ball(s * .066 * L, .035 * L, .655 * L, .014 * L, .020 * L, .020 * L, DARK) for s in (-1, 1)]; v.box(-.05 * L, .05 * L, -.03 * L, -.018 * L, .66 * L, .725 * L, 'paint #cfc089')
    for s in (-1, 1): fin(v, (s * .26 * L, 0, .36 * L), (s * .32 * L, -.02 * L, .16 * L), (s * .86 * L, -.06 * L, .06 * L), (s * .80 * L, -.06 * L, -.05 * L), S, .035, .35); fin(v, (s * .22 * L, -.01 * L, -.32 * L), (s * .10 * L, -.02 * L, -.42 * L), (s * .42 * L, -.05 * L, -.56 * L), (s * .30 * L, -.05 * L, -.64 * L), S, .03)


# ── the small ones ──
def fish(v, L, tall, wide, skin, fork=.15, sail=1.28, fins=None, c='paint #ffffff'):
    """a reef fish; skin(u, up) -> (tones, number)"""
    a = tall / 2; l = L * .82; z = lambda u: L * (.41 - .82 * u); q = L
    A = [[0, .012, .03, .03, 0], [.08, wide * .62, a * .55, a * .42, 0], [.24, wide, a * .98, a * .88, 0], [.42, wide * .98, a * 1.08, a, 0], [.66, wide * .6, a * .70, a * .70, 0], [.88, wide * .24, a * .28, a * .28, 0], [1, .02, a * .24, a * .24, 0]]; A = [[r[0], *(k / .82 for k in r[1:])] for r in A]
    def full(u, up, x, y, z_): (t, n) = skin(u, up); e = np.hypot((u - .13) * l, (up - .18) * a * q * .6); return (*t, DARK, TOOTH), np.where(e < (.011 if L < .5 else .016), len(t), np.where(e < (.0165 if L < .5 else .030), len(t) + 1, n))
    body(v, l, A, full); f = fins or c; t = v.h
    v.poly([(z(.88), q * a * .16), (z(1.0), q * a * .22), (z(1.22), q * fork), (z(1.29), q * fork * .92), (z(1.10), 0), (z(1.29), -q * fork * .92), (z(1.22), -q * fork), (z(1.0), -q * a * .22), (z(.88), -q * a * .16)], 0, t, f, 'x', 'under')
    for s in (-1, 1): fin(v, (s * q * wide * .7, 0, z(.30)), (s * q * wide * .7, -.05 * q, z(.32)), (s * q * wide * 1.7, .0, z(.48)), (s * q * wide * 1.6, -.07 * q, z(.47)), f, t, n=8)
    fin(v, (0, q * a * .70, z(.22)), (0, q * a * .42, z(.80)), (0, q * a * sail, z(.42 if sail < 2 else .86)), (0, q * a * sail * .78, z(.88 if sail < 2 else 1.1)), f, t); fin(v, (0, -q * a * .60, z(.52)), (0, -q * a * .36, z(.82)), (0, -q * a * 1.2, z(.66)), (0, -q * a * .9, z(.88)), f, t)


def striped(*bars): return lambda u: np.select([np.abs(u - a) < w for a, w in bars], [True] * len(bars), False)
small = dict(cell=.0125, hang=True)


@thing('fish_clown', **small)
def clown(v): b, w = striped((.20, .065), (.48, .075), (.78, .055)), striped((.20, .040), (.48, .050), (.78, .032)); fish(v, .26, .42, .11, lambda u, up: (('paint #f2791c', 'paint #17120f', 'paint #fbf6ea'), np.where(w(u), 2, np.where(b(u), 1, 0))), fins='paint #ee6f16')
@thing('fish_tang', **small)
def tang(v): fish(v, .30, .58, .08, lambda u, up: (('paint #f7d21e', 'paint #eec010'), (up > .4) * 1), fins='paint #f2c414')
@thing('fish_blue', **small)
def blue(v): m = lambda u, up: (np.hypot((u - .44) / .30, (up - .30) / .55) < 1) & ~(np.hypot((u - .46) / .13, (up - .12) / .30) < 1); fish(v, .28, .52, .08, lambda u, up: (('paint #1f5fd6', 'paint #0b1030', 'paint #f6cc1c'), np.where(u > .90, 2, np.where(m(u, up), 1, 0))), fins=bands(lambda x, y, z: z < -.10, 'paint #1a50bc', 'paint #f6cc1c'))
@thing('fish_idol', **small)
def idol(v): b = striped((.10, .045), (.37, .10), (.84, .05)); fish(v, .30, .76, .075, lambda u, up: (('paint #f8f4e6', 'paint #15151a', 'paint #f3c22c'), np.where(b(u), 1, np.where((u > .5) & (u < .80), 2, 0))), sail=2.5, fins='paint #f1ecd8')
@thing('fish_jack', **small)
def jack(v): fish(v, .34, .27, .08, lambda u, up: (('paint #4f8794', 'paint #c5dde0', 'paint #f1f6f4', 'paint #f0c93c'), np.where(np.abs(up - .10) < .14, 3, np.where(up > .25, 0, np.where(up > -.3, 1, 2)))), fork=.20, fins='paint #8fb6bc')
@thing('fish_parrot', **small)
def parrot(v): fish(v, .38, .40, .11, lambda u, up: (('paint #1f9c9a', 'paint #3fc6b2', 'paint #f0709a', 'paint #f2b84a'), np.where(u < .07, 3, np.where(np.sin(u * 60) * np.sin(up * 9) > .55, 2, np.where(up > .2, 0, 1)))), fins='paint #ef7ba0')
@thing('fish_anthia', **small)
def anthia(v): fish(v, .20, .36, .10, lambda u, up: (('paint #ff6a4a', 'paint #ff9a5c', 'paint #c04ad0'), np.where(np.abs(up + .05 - (u - .15) * .5) < .16, 2, np.where(up < -.2, 1, 0))), fork=.20, fins='paint #ff7f6a')


@thing('sea_grouper', cell=.0125, hang=True)
def grouper(v): fish(v, .95, .40, .15, lambda u, up: (('paint #a8713c', 'paint #7c4e28', 'paint #e8cda0'), np.where(np.sin(u * 47 + up * 3) * np.sin(up * 11 + u * 13) > .35, 1, np.where(up < -.55, 2, 0))), fork=.12, fins='paint #8a5a30')


# ── what grows ──
LIGHT = speck('petal #f4f4f4 dye', 'petal #dedede dye', 'petal #ffffff dye', w=(3, 2, 2)); DEEP = 'petal #a8a8a8 dye'; TIP = 'petal #fff3e2'; ROCK = speck('stone #6d6157', 'stone #5a5048', 'stone #7f7468', 'stone #8a5a78', w=(5, 4, 3, 1))


@thing('coral_stag', cell=.025, third=1)
def stag(v):
    """staghorn: arms that fork, pale tips"""
    g = v.rng; v.ball(0, .02, 0, .16, .10, .16, DEEP)
    def arm(p, d, r, l, k):
        q = p + d * l; v.tube([p, (p + q) / 2 + g.normal(size=3) * l * .06, q], [r, r * .85], LIGHT)
        if not k: v.ball(*(q + d * .02), max(r * .8, .02), c=TIP); return
        for _ in range(2 + (g.random() < .4)): e = d + g.normal(size=3) * .55; e[1] = abs(e[1]) * .7 + .35; arm(q, e / np.linalg.norm(e), r * .78, l * g.uniform(.62, .85), k - 1)
    for i in range(7): a = i * tau / 7 + g.uniform(-.3, .3); d = np.array([math.cos(a) * .62, .85, math.sin(a) * .62]); arm(np.array([0, .04, 0.]), d / np.linalg.norm(d), .036, .27, 2)


@thing('coral_table', cell=.025, third=1)
def table(v):
    """plates on short feet, one over the other"""
    for x, z, y, r in ((0, 0, .34, .52), (.26, .16, .58, .36), (-.24, .20, .16, .34)):
        v.lathe([(.05, 0), (.045, y * .5), (.10, y)], x, z, DEEP); v.sdf(lambda X, Y, Z, x=x, z=z, y=y, r=r: (np.hypot(X - x, Z - z) < r * (1 + .07 * np.sin(np.arctan2(Z - z, X - x) * 9 + x * 9))) & (np.abs(Y - y - .10 * (np.hypot(X - x, Z - z) / r) ** 2) < .026), (x - r * 1.1, y - .05, z - r * 1.1), (x + r * 1.1, y + .15, z + r * 1.1), bands(lambda X, Y, Z, x=x, z=z, r=r: np.where(np.hypot(X - x, Z - z) > r * .88, 2, (np.sin(np.hypot(X - x, Z - z) * 70 + np.arctan2(Z - z, X - x) * 6) > .2) * 1), 'petal #f2f2f2 dye', 'petal #c9c9c9 dye', TIP))


@thing('coral_fan', cell=.025, third=1)
def fan(v):
    """a sea fan, flat, of fine ribs"""
    g = v.rng; v.ball(0, .02, 0, .09, .07, .08, DEEP)
    for i in range(13):
        a = math.radians(-68 + 136 * i / 12); L = .82 * (.74 + .26 * math.cos(a * 1.2)) * g.uniform(.92, 1.06); P = [(math.sin(a * (.35 + .65 * t)) * L * t, .03 + math.cos(a * (.35 + .65 * t)) * L * t, .05 * math.sin(3 * t + i * .7)) for t in np.linspace(0, 1, 12)]; v.tube(P, [.026, .016, .01], LIGHT)
        if i % 2: v.tube([P[6], (P[9][0] + .05, P[9][1] + .02, P[9][2]), (P[11][0] + .09, P[11][1] - .03, P[11][2])], .01, LIGHT)
    for k in range(6): R = .82 * (.26 + .115 * k); v.line([(math.sin(a) * R * .92, .03 + math.cos(a) * R * .92, .05 * math.sin(a * 5 + k)) for a in np.linspace(-1.0, 1.0, 18)], DEEP)


@thing('coral_tube', cell=.025, third=1)
def tubes(v):
    """a family of organ pipes, dark inside"""
    for x, z, h, r in ((0, 0, .86, .085), (.17, .05, .60, .075), (-.16, .07, .70, .08), (.07, .19, .44, .07), (-.08, -.17, .52, .07), (.21, -.13, .36, .06), (-.24, -.08, .30, .06)): v.lathe([(r * .7, 0), (r * .85, h * .5), (r * 1.15, h - .03), (r * 1.05, h)], x, z, LIGHT); v.cyl(x, z, h - .15, h + .02, r * .62, c=None or 'petal #3a2a3a', mode='paint'); v.cyl(x, z, h - .05, h + .03, r * .62, c=DEEP, mode='cut'); v.ring(r * 1.05, .012, x, h - .012, z, TIP)


@thing('coral_brain', cell=.025, third=1)
def brain(v):
    """a brain coral: winding valleys over a dome"""
    w = lambda x, y, z: np.sin(30 * x + 2.4 * np.sin(17 * z + 1) + 11 * y) + .5 * np.sin(23 * z + 2.0 * np.sin(19 * x + 2)); v.sdf(lambda x, y, z: np.sqrt((x / .46) ** 2 + ((y - .04) / .36) ** 2 + (z / .43) ** 2) < 1 - .055 * (np.abs(w(x, y, z)) < .42), (-.48, 0, -.46), (.48, .42, .46), bands(lambda x, y, z: (np.abs(w(x, y, z)) < .42) * 1, 'petal #f6f6f6 dye', 'petal #8e8e8e dye'))


@thing('coral_finger', cell=.025, third=1)
def fingers(v):
    """soft coral: thick fingers with open stars"""
    g = v.rng; v.ball(0, .04, 0, .26, .12, .24, DEEP); C = speck('petal #f0f0f0 dye', 'petal #d6d6d6 dye', 'petal #fff6ea', w=(5, 3, 2))
    for i in range(15): a = i * 2.4; q = math.sqrt((i + .3) / 15) * .24; h = .52 * (1 - q * 1.3) * g.uniform(.75, 1.1); v.tube([(math.cos(a) * q, .05, math.sin(a) * q), (math.cos(a) * q * 1.4, h * .6, math.sin(a) * q * 1.4), (math.cos(a) * q * 1.7, h, math.sin(a) * q * 1.7)], [.045, .05, .04], C, n=5)


@thing('coral_anemone', cell=.0125, third=1)
def anemone(v):
    """an anemone: a crown of arms with bright tips"""
    g = v.rng; v.lathe([(.11, 0), (.09, .08), (.14, .16)], 0, 0, 'petal #8a4a6a')
    for i in range(46): a = i * 2.4; q = math.sqrt((i + .4) / 46); h = .34 - .16 * q; r = .12 * q; P = [(math.cos(a) * r, .14, math.sin(a) * r), (math.cos(a) * (r + .06 * q), .14 + h * .55, math.sin(a) * (r + .06 * q)), (math.cos(a + .5) * (r + .15 * q), .14 + h, math.sin(a + .5) * (r + .15 * q))]; v.tube(P, [.014, .011], LIGHT, n=6); v.ball(*P[-1], .018, c=TIP)


@thing('coral_barrel', cell=.025, third=1)
def barrel(v):
    """a barrel sponge with ribs"""
    rib = lambda x, z: 1 + .07 * np.cos(np.arctan2(z, x) * 14); f = lambda y: np.interp(y, [0, .15, .45, .70, .78], [.20, .27, .32, .30, .26]); v.sdf(lambda x, y, z: (np.hypot(x, z) < f(y) * rib(x, z)) & ~((y > .30) & (np.hypot(x, z) < f(y) - .07)), (-.36, 0, -.36), (.36, .78, .36), bands(lambda x, y, z: (np.hypot(x, z) < f(y) - .05) * 2 + (rib(x, z) < .96) * 1, 'petal #f0f0f0 dye', 'petal #b4b4b4 dye', 'petal #5a4a5a'))


@thing('sea_weed', cell=.025, third=1)
def weed(v):
    """long ribbons of kelp that lean with the swell"""
    g = v.rng; C = ('leaf #5f7a2a', 'leaf #7d9434', 'leaf #a8ae48')
    for i in range(6):
        a = i * 2.4; h = g.uniform(1.6, 2.5); ph = g.uniform(0, 6); st = lambda t: np.array([math.cos(a) * .16 + .16 * t * math.sin(ph + t * 4) + .22 * t * t, h * t, math.sin(a) * .16 + .10 * t * math.cos(ph + t * 3)]); v.line([st(t) for t in np.linspace(0, 1, 20)], C[0])
        for k in range(int(h * 7)): t = (k + 1) / (h * 7); p = st(t); s = 1 if k % 2 else -1; d = np.array([s * .9, .35, math.sin(k * 1.7) * .6]); l = .30 * (1 - .5 * t); q = p + d * l; v.hull(lambda u, w, p=p, q=q: p + (q - p) * u + np.array([0, (w - .5) * .11 * math.sin(pi * min(1, u * 1.1 + .06)) + .05 * math.sin(u * 5), 0]), 10, 4, C[1 + k % 2])


@thing('sea_star', cell=.0125)
def star(v): v.sdf(lambda x, y, z: (np.hypot(x, z) < .055 + .085 * np.abs(np.cos(np.arctan2(z, x) * 2.5)) ** 2.5) & (y < .045 - .25 * np.hypot(x, z)), (-.15, 0, -.15), (.15, .05, .15), bands(lambda x, y, z: (np.sin(x * 190) * np.sin(z * 190) > .5) * 1, 'petal #f4f4f4 dye', 'petal #ffe9c8'))


# ── beside the glass ──
BONE = 'stone #efe4ca'; TEAK = grain('wood #6a3f20', 'wood #7b4b28', 'wood #5a341a', ax='x', n=14, thick=2)


@thing('shark_jaws', cell=.0125, far='half')
def jaws(v):
    """the jaws of something as long as a coach, wide enough to stand in, on a block of sandstone"""
    S = 'stone #d2ad72'; v.box(-1.22, 1.22, 0, .10, -.44, .44, 'stone #8d5f38'); v.box(-1.20, 1.20, .10, .20, -.42, .42, S); v.box(-1.18, 1.18, .1125, .125, -.4375, .4375, 'gold #e0b45a'); cy = 1.36; el = lambda t, r: (math.sin(t) * r * 1.0, cy + math.cos(t) * r * 1.10)
    for r, w, z, c in ((1.0, .125, 0, BONE), (.90, .085, .05, 'petal #b8545a'), (.88, .07, -.06, 'petal #a24850')): v.tube([(*el(t, r), z) for t in np.linspace(0, tau, 72, endpoint=False)], w, c, closed=True)
    for s in (-1, 1): v.ball(s * 1.04, cy, -.02, .15, .34, .17, BONE)
    for row in range(3):
        for i in range(24):
            t = (i + .5 * (row % 2)) / 24 * tau; k = .75 + .45 * abs(math.cos(t)); r = .88 - .02 * row; x, y = el(t, r); d = np.array([-math.sin(t), -math.cos(t) * 1.1]); d /= np.linalg.norm(d); n = np.array([d[1], -d[0]]); a = .075 * k; h = .30 * k; z = .10 - .075 * row; v.poly([(x + n[0] * a, y + n[1] * a), (x + n[0] * a * .5 + d[0] * h * .55, y + n[1] * a * .5 + d[1] * h * .55), (x + d[0] * h, y + d[1] * h), (x - n[0] * a * .5 + d[0] * h * .55, y - n[1] * a * .5 + d[1] * h * .55), (x - n[0] * a, y - n[1] * a)], z - .014, z + .014, 'porcelain #fdf8ea')
    v.box(-.86, .86, .20, .225, .24, .42, 'stone #8d5f38')


@thing('photo_kiosk', cell=.0125, far='half')
def kiosk(v):
    """a machine that takes pictures, a camera as large as a suitcase on its head"""
    T, D, G = 'lacquer #0f7f88', 'lacquer #0b3340', 'gold #e0b45a'; v.box(-.52, .52, 0, .10, -.36, .36, D); v.box(-.43, .43, .10, 1.80, -.29, .17, T, r=.05); v.box(-.45, .45, .10, .15, -.31, .19, G); v.box(-.45, .45, 1.74, 1.78, -.31, .19, G)
    v.box(-.37, .37, 1.05, 1.67, .16, .20, D); v.box(-.33, .33, 1.09, 1.63, .19, .2125, 'paint #0a1420')
    w = lambda x, y: (np.hypot((x + .02) / .24, (y - 1.40) / .075) < 1) | ((x > -.32) & (x < -.20) & (np.abs(y - 1.40) < (-.18 - x) * 1.1)) | ((np.abs(x + .02 - (y - 1.44) * -.3) < .06 - (y - 1.44) * .45) & (y > 1.44) & (y < 1.56)); v.sdf(lambda x, y, z: z < .2126, (-.32, 1.10, .20), (.32, 1.62, .2126), bands(lambda x, y, z: np.where(w(x, y), 3, np.where(y > 1.52 + .02 * np.sin(x * 20), 0, np.where(y > 1.36 + .02 * np.sin(x * 17 + 2), 1, 2))), 'soft #7fe6ea', 'soft #2f9fc4', 'soft #14578c', 'soft #e8f4f2'), 'paint')
    for x, y, a, b in ((-.29, 1.58, 1, -1), (.29, 1.58, -1, -1), (-.29, 1.14, 1, 1), (.29, 1.14, -1, 1)): v.line([(x + a * .08, y, .215), (x, y, .215), (x, y + b * .07, .215)], 'soft #fff8e4')
    with v.at(0, .93, .22, rx=20): v.box(-.40, .40, -.04, .04, -.12, .15, D); v.cyl(-.12, .03, .04, .075, .065, c='glow #ff4a34'); v.cyl(-.12, .03, .035, .055, .085, c=G); v.box(.10, .28, .04, .0525, .0, .05, 'soft #ffd98a')
    v.box(-.26, .02, .52, .56, .16, .18, 'paint #05080c'); v.box(-.23, -.01, .42, .56, .19, .20, 'paint #f4f0e4'); v.box(-.21, -.03, .455, .545, .20, .2125, 'paint #2a9ab8')
    v.box(-.40, .40, 1.86, 2.34, -.20, .20, 'leather #23202a', r=.06); v.box(-.40, .40, 2.20, 2.24, -.21, .21, 'steel #b9bcc0'); v.box(-.32, -.04, 2.34, 2.44, -.14, .14, 'leather #2e2a38'); v.cyl(.22, 0, 2.34, 2.39, .06, c='glow #ff5a4a'); v.cyl(0, 2.07, .20, .36, .21, c=G, ax='z'); v.cyl(0, 2.07, .34, .3625, .17, c='lacquer #16202c', ax='z'); v.ball(0, 2.07, .33, .135, .135, .07, 'lacquer #2cb4d0'); v.box(-.07, -.02, 2.11, 2.15, .38, .40, 'glow #ffffff'); v.box(.24, .36, 2.24, 2.31, .20, .22, 'soft #fff4d8')


def portrait(name, w, h, cell=.0125, side='x', turn=False):
    """an animal of ours as a flat picture: numbers of its tones and the tones"""
    r = REG[name]; m = V(cell, r['seed']); r['fn'](m); m.trim(); a = m.a; a = a.transpose(1, 0, 2) if side == 'y' else a; k = a.shape[0] - 1 - np.argmax(a[::-1] > 0, 0); flat = np.take_along_axis(a, k[None], 0)[0]; flat = flat.T if side == 'y' else flat
    if side == 'x': flat = flat.T      # [z][y] of the side view, nose to the right
    s = min(w / flat.shape[0], h / flat.shape[1]); n = (max(1, int(flat.shape[0] * s)), max(1, int(flat.shape[1] * s))); i = ((np.arange(n[0]) + .5) / s).astype(int).clip(0, flat.shape[0] - 1); j = ((np.arange(n[1]) + .5) / s).astype(int).clip(0, flat.shape[1] - 1); return flat[np.ix_(i, j)], m.tones


def panel(which, side='x'):
    def draw(v):
        """a sloping board on two posts: an animal in relief over a field for its name (the room writes it)"""
        for s in (-1, 1): v.box(s * .40 - .025, s * .40 + .025, 0, .82, -.06, -.01, 'steel #9a7a48'); v.box(s * .40 - .07, s * .40 + .07, 0, .025, -.12, .06, 'steel #7c6038')
        with v.at(0, .72, 0):
            v.box(-.52, .52, 0, .72, -.05, .0, 'stone #8d5f38'); v.box(-.50, .50, .02, .70, 0, .025, speck('stone #dcbb84', 'stone #d2ad72', w=(2, 1))); v.box(-.46, .46, .235, .66, .0125, .0375, 'paint #0d4a63'); v.box(-.46, .46, .06, .205, .0125, .0375, 'paint #0a2c3c')
            for a, b, c, d in ((-.475, .475, .66, .675), (-.475, .475, .22, .235), (-.475, .475, .045, .06), (-.475, -.46, .045, .675), (.46, .475, .045, .675)): v.box(a, b, c, d, .0125, .05, 'gold #e0b45a')
            v.sdf(lambda x, y, z: (z > .03) & (np.mod(x * 1.2 + .05 * np.sin(y * 9), .24) < .05 * (y - .2) / .4), (-.46, .24, .03), (.46, .655, .0375), 'paint #17708a', 'paint')
            M, tones = portrait(which, 66, 29, side=side); n = M.shape; o = (-n[0] // 2, int(.447 / v.h) - n[1] // 2)
            for t in np.unique(M):
                if t: I = np.argwhere(M == t); c = f"{tones[t]['stuff']} #{''.join('%02x' % q for q in tones[t]['rgb'])}"; y0 = int(round(.72 / v.h)); v.write(np.concatenate([np.stack([I[:, 0] + o[0], I[:, 1] + o[1] + y0, np.full(len(I), 3 + d)], 1) for d in (0, 1)]), c)
    return draw




# ── what the old casino left behind ──
@thing('deep_slot', cell=.0125, far='half')
def slot(v):
    """a machine on a lean in the sand with an octopus on a streak"""
    R, G = 'lacquer #b3263e', 'gold #e0b45a'
    with v.at(0, 0, 0, rz=-7, rx=4):
        v.box(-.44, .44, -.10, 1.30, -.30, .28, R, r=.06); v.box(-.40, .40, .62, 1.04, .26, .31, 'paint #f6e0a8'); v.box(-.36, .36, .66, 1.0, .30, .3125, 'paint #1a1014')
        for i, c in enumerate(('paint #d2342c', 'paint #d2342c', 'paint #f6b02a')): x = (i - 1) * .235; v.box(x - .10, x + .10, .68, .98, .3125, .3375, 'soft #fff6e4'); v.ball(x, .82, .34, .065, .065, .03, c); v.line([(x, .88, .345), (x + .03, .93, .345)], 'paint #2c7a34')
        v.box(-.40, .40, 1.08, 1.24, .27, .30, 'soft #ffc64a'); [v.ball(-.36 + .12 * i, 1.16, .305, .03, c='glow #fff0c0') for i in range(7)]; v.box(-.34, .34, .36, .50, .26, .46, G, r=.03); v.box(-.30, .30, .50, .52, .30, .44, 'paint #2a1a10'); [v.box(-.44 + a, -.42 + a, 0, 1.3, .27, .30, G) for a in (0, .86)]
        for i in range(9): v.cyl(-.22 + .055 * i, .38, .50, .53 + .02 * (i % 3), .03, c=G)
        v.tube([(-.46, .70, 0), (-.56, .72, 0), (-.58, 1.10, .02)], .02, 'chrome #c9ccd0'); v.ball(-.58, 1.14, .02, .06, c='lacquer #d2342c')
    O = 'petal #ee6238'; x0, z0 = .92, .42; v.ball(x0, .66, z0 - .06, .26, .34, .27, O); v.ball(x0, .34, z0, .27, .20, .26, O)
    for s in (-1, 1): v.ball(x0 + s * .13 - .02, .47, z0 + .20, .07, .075, .07, 'paint #fff2d4'); v.box(x0 + s * .13 - .06, x0 + s * .13 + .02, .455, .485, z0 + .255, z0 + .28, 'paint #140c12')
    arms = [[(x0 - .15, .32, z0 + .05), (x0 - .45, .50, z0 - .02), (x0 - .95, .95, z0 - .20), (x0 - 1.42, 1.18, z0 - .32), (x0 - 1.50, 1.05, z0 - .28)], [(x0 - .10, .26, z0 + .15), (x0 - .35, .40, z0 + .22), (x0 - .60, .52, z0 + .06), (x0 - .72, .60, z0 - .02)]] + [[(x0 + math.cos(a) * .16, .24, z0 + math.sin(a) * .16), (x0 + math.cos(a) * .40, .07, z0 + math.sin(a) * .36), (x0 + math.cos(a + .3) * .66, .06, z0 + math.sin(a + .3) * .55), (x0 + math.cos(a + .8) * .64, .12, z0 + math.sin(a + .8) * .54), (x0 + math.cos(a + 1.1) * .52, .16, z0 + math.sin(a + 1.1) * .44)] for a in (-1.2, -.4, .4, 1.1, 1.8, 2.5)]
    for P in arms: v.tube(P, [.075, .06, .045, .03, .02], O, n=8)
    v.cyl(x0 + .2, z0 + .55, .02, .08, .10, c='lacquer #2f6fd0')


@thing('deep_wheel', cell=.025, far='half')
def wheel(v):
    """a roulette wheel in its bowl, tilted in the sand"""
    with v.at(0, .30, 0, rx=17, rz=-6):
        v.lathe([(.78, -.26), (1.08, -.08), (1.12, .06), (1.0, .09)], 0, 0, grain('wood #5a2f18', 'wood #6b3a1e', ax='x', n=12, thick=2), hole=[(.0, -.26), (.80, -.0799), (.98, .09)]); v.cyl(0, 0, -.26, -.10, .80, c='wood #4a2814'); v.ring(1.0, .02, 0, .09, 0, 'gold #e0b45a')
        ring = lambda x, y, z: np.where(np.hypot(x, z) < .52, 4, np.where(np.mod(np.arctan2(z, x) / tau * 30, 1) < .10, 3, np.where(np.floor(np.mod(np.arctan2(z, x) / tau * 30, 30)) == 0, 2, np.mod(np.floor(np.mod(np.arctan2(z, x) / tau * 30, 30)), 2)))); v.sdf(lambda x, y, z: (np.hypot(x, z) < .86) & (y > -.10) & (y < -.02), (-.88, -.10, -.88), (.88, -.02, .88), bands(ring, 'lacquer #b3263e', 'lacquer #17131a', 'lacquer #1f8a4a', 'gold #e0b45a', 'gold #c99a44')); v.lathe([(.50, -.03), (.10, .10), (.05, .16), (.08, .20), (.04, .26)], 0, 0, 'gold #e0b45a'); [v.tube([(0, .17, 0), (math.cos(a) * .20, .17, math.sin(a) * .20)], .018, 'gold #ffd98a') or v.ball(math.cos(a) * .22, .17, math.sin(a) * .22, .035, c='gold #ffd98a') for a in np.arange(4) * pi / 2]; v.ball(.70, .02, .1, .035, c='porcelain #ffffff')


@thing('deep_dice', cell=.0125, far='half')
def dice(v):
    """two dice as large as hat boxes and a scatter of chips"""
    for x, z, s, a, b, c in ((-.30, 0, .24, 24, 30, 14), (.42, .22, .20, -20, 62, -18)):
        with v.at(x, s * 1.12, z, ry=b, rx=a, rz=c):
            v.box(-s, s, -s, s, -s, s, 'lacquer #e23b52', r=s * .22)
            for f, pips in enumerate(([(0, 0)], [(-1, -1), (1, 1)], [(-1, -1), (0, 0), (1, 1)], [(-1, -1), (1, 1), (-1, 1), (1, -1)], [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)])):
                for p, q in pips: u, w = p * s * .5, q * s * .5; P = [(u, w, s), (u, w, -s), (s, u, w), (-s, u, w), (u, s, w), (u, -s, w)][f]; v.ball(*P, s * .17, c='porcelain #fffaf0', mode='paint')
    g = v.rng; C = ('lacquer #b3263e', 'lacquer #2f6fd0', 'lacquer #1f8a4a', 'lacquer #f0bc34', 'lacquer #2a2232')
    for i in range(13):
        x, z = g.uniform(-1.0, 1.1), g.uniform(-.1, .75); n = int(g.integers(1, 5)); c = C[i % 5]
        for k in range(n): v.cyl(x + .012 * k, z, .055 * k, .055 * k + .05, .12, c=bands(lambda X, Y, Z, x=x + .012 * k, z=z: ((np.mod(np.arctan2(Z - z, X - x) / tau * 6, 1) < .3) & (np.hypot(X - x, Z - z) > .07)) * 1, c, 'paint #fff6e4'))


FONT = {'L': '10000 10000 10000 10000 10000 10000 11111', 'U': '10001 10001 10001 10001 10001 10001 01110', 'C': '01110 10001 10000 10000 10000 10001 01110', 'K': '10001 10010 10100 11000 10100 10010 10001', 'Y': '10001 10001 01010 00100 00100 00100 00100'}


@thing('deep_sign', cell=.0125, far='half')
def lucky(v):
    """a sign of the old house, half sunk: LUCKY in bulbs, the last letter still burning"""
    with v.at(0, .02, 0, rz=8, rx=-9):
        v.box(-1.12, 1.12, .06, .74, -.07, .0, 'lacquer #8e1f34'); [v.box(a, b, c, d, -.07, .025, 'gold #c99a44') for a, b, c, d in ((-1.15, 1.15, .72, .76), (-1.15, 1.15, .04, .08), (-1.15, -1.11, .04, .76), (1.11, 1.15, .04, .76))]
        for i, ch in enumerate('LUCKY'):
            for r, line in enumerate(FONT[ch].split()):
                for c, on in enumerate(line):
                    if on == '1': x, y = -.99 + i * .415 + c * .070, .62 - r * .070; lit = ch == 'Y'; v.box(x - .034, x + .034, y - .034, y + .034, .0, .030, 'soft #35c8e8' if lit else 'paint #f2d9a0'); v.ball(x, y, .036, .019, c='glow #9ff4ff' if lit else 'paint #b89a62')
        [v.box(x - .03, x + .03, -.25, .10, -.05, -.0, 'steel #6d6a62') for x in (-.8, .8)]


@thing('reef_bench', cell=.0125, far='half')
def bench(v):
    """a bench of two carved blocks and a teak seat"""
    S = speck('stone #e2bf85', 'stone #d8b277', 'stone #ecca94', w=(4, 2, 2))
    for s in (-1, 1): v.box(s * .72 - .13, s * .72 + .13, 0, .36, -.23, .23, S, r=.03); v.box(s * .72 - .16, s * .72 + .16, 0, .05, -.26, .26, 'stone #8d5f38'); v.ring(.09, .012, s * .72, .20, .235, 'stone #8d5f38', ax='z'); v.ball(s * .72, .20, .23, .035, c='stone #8d5f38')
    for k in range(5): v.box(-.98, .98, .36, .43, -.255 + .104 * k, -.165 + .104 * k, TEAK)


@thing('reef_urn', cell=.0125, far='half')
def urn(v):
    """an amphora on its side with an eel that looks out"""
    C = bands(lambda x, y, z: (np.mod(z * 6, 1) < .18) * 1, 'stone #b8643a', 'stone #7a3a22')
    with v.at(0, .24, 0, rx=84): v.lathe([(.06, -.55), (.16, -.42), (.25, -.10), (.24, .12), (.13, .32), (.10, .40), (.14, .48)], 0, 0, C); v.cyl(0, 0, .30, .50, .085, c='paint #1a1210', mode='cut')
    v.tube([(0, .24, .30), (.03, .30, .62), (-.02, .40, .74)], [.055, .06, .05], speck('petal #6fae3a', 'petal #5a9430', 'petal #d8e06a', w=(3, 2, 1)), n=8); [v.ball(-.02 + s * .035, .425, .775, .013, c=DARK) for s in (-1, 1)]


# ── the Shark Reef ──
@thing('reef_galleon', cell=.03, lo=.06)
def galleon(v, L=7.8):
    """a galleon on the floor of a tank, her side stove in, sails in rags, lamps still lit in the cabin; bow to +x"""
    P = bands(lambda x, y, z: np.where(np.mod(y, .20) < .026, 3, (np.floor(y / .20) * 7 + np.floor(x / 2.1 + np.floor(y / .20) * .37) * 5) % 3), 'wood #7a5236', 'wood #8c6242', 'wood #684228', 'wood #3a281c'); D = 'wood #3a281c'; G = 'gold #c99a44'; S = 'cloth #c6b68e'; hw = lambda u: 1.12 * np.sqrt(np.maximum(0, 1 - np.abs((u + .12) / 1.12) ** 3.2)); top = lambda u: 1.35 + .5 * u * u + np.where(u < -.55, .5, 0); h = L / 2
    with v.at(0, -.10, 0, rx=11):
        def hull(x, y, z):
            u = x / h; f = np.clip(np.abs(z) / np.maximum(hw(u), 1e-3), 0, 1.4); keel = top(u) * (1 - np.sqrt(np.maximum(0, 1 - np.minimum(f, 1) ** 1.5))) ** .9; d = y - keel; hole = (z > .2) & (np.hypot((x - .55) / 1.05, (y - .75) / .48) < 1 + .12 * np.sin(x * 9) + .08 * np.sin(y * 23)); return (f < 1.03) & (d > -.02) & (d < .11 + .10 * f) & (y < top(u)) & ~hole & (np.abs(u) < 1)
        v.sdf(hull, (-h, -.05, -1.2), (h, 2.5, 1.2), P)
        for i in range(13):
            u = -.90 + i * .148; w = float(hw(u)); t = float(top(u)); v.tube([(u * h, t * (1 - math.sqrt(max(0, 1 - abs(a) ** 1.5))) ** .9 + .10, a * w * .94) for a in np.linspace(-1, 1, 15)], .05, D)
        for s in (-1, 1): v.tube([(u * h, float(top(u)) + .02, s * float(hw(u))) for u in np.linspace(-.97, .97, 30)], .045, 'wood #a87a4a')
        for i in range(25):
            u = -.9 + i * .073
            if i % 7 == 5 or 11 < i < 16: continue
            v.box(u * h - .125, u * h + .125, float(top(max(u, -.54))) * .86 - .03, float(top(max(u, -.54))) * .86 + .02, -float(hw(u)) * .9, float(hw(u)) * .9, ('wood #7d5638', 'wood #8c6242', 'wood #6e4830')[i % 3])
        c = -h * .80; v.box(c - .70, c + .70, 1.5, 2.42, -.84, .84, P); v.box(c - .82, c + .82, 2.42, 2.52, -.96, .96, D)
        for i in range(3):
            x = c - .44 + i * .44; v.box(x - .16, x + .16, 1.80, 2.22, .84, .875, 'soft #ffc060'); v.box(x - .20, x - .16, 1.76, 2.26, .84, .90, G); v.box(x + .16, x + .20, 1.76, 2.26, .84, .90, G); v.box(x - .20, x + .20, 2.22, 2.26, .84, .90, G); v.box(x - .20, x + .20, 1.76, 1.80, .84, .90, G); v.box(x - .0125, x + .0125, 1.8, 2.22, .85, .90, G)
        for i in range(10): v.box(c - .76 + i * .165, c - .72 + i * .165, 2.52, 2.80, .88, .92, G)
        v.box(c - .80, c + .80, 2.80, 2.85, .86, .94, G); v.tube([(c + .4, 2.5, -.5), (c + .4, 3.05, -.5)], .025, D); v.ball(c + .4, 3.15, -.5, .10, .13, .10, 'glow #ffc060')
        for x, H, lean, cut_ in ((-.5, 3.3, .05, 0), (1.7, 2.6, -.16, 1)):
            q = lambda y, dx=0, dz=0: (x + dx + lean * y, .8 + y, dz); v.tube([q(0), q(H)], [.085, .05], D); v.tube([q(H * .74, 0, -1.25), q(H * .74, .1, 1.15)], .04, D); v.lathe([(.05, .8 + H * .84), (.24, .8 + H * .84), (.28, .8 + H * .93)], x + lean * H * .88, 0, P)
            def sail(a, b, q=q, H=H): z = -1.1 + 2.2 * a; rag = .95 + .28 * math.sin(a * 11 + 1) + .18 * math.sin(a * 23); y = H * .72 - b * rag; return np.array(q(y, .10 + .25 * math.sin(pi * b) + .05 * math.sin(a * 14), z))
            v.hull(sail, 60, 34, S, .03)
            for ex, ez in ((1.5, .95), (-1.4, .95), (1.4, -.95), (-1.3, -.95)): v.line([(q(H * .84)[0] * (1 - t) + (x + ex) * t, (.8 + H * .84) * (1 - t) + 1.5 * t - .25 * math.sin(pi * t), ez * t) for t in np.linspace(0, 1, 14)], 'cloth #b89a68')
        v.tube([(h * .93, 1.75, 0), (h * 1.16, 2.5, 0)], [.07, .04], D); v.ball(h * .985, 1.55, 0, .13, .26, .13, G); v.ball(h * 1.01, 1.88, 0, .09, .11, .09, G)
    g = v.rng; W = speck('leaf #5f7a2a', 'leaf #7d9434', w=(2, 1)); [v.tube([(x, 1.45, 1.05), (x + .04, 1.0, 1.16), (x - .03, 1.45 - l, 1.18)], [.045, .02], W) for x, l in ((-1.6, .8), (-.9, 1.1), (2.0, .9), (2.6, .7), (-2.4, 1.0))]
    v.box(.25, .85, 0, .30, 1.45, 1.80, P); v.box(.22, .88, .12, .16, 1.42, 1.83, G); v.cyl(.55, 1.62, 0, 0, .1, c=D) if 0 else None; v.ball(.55, .30, 1.62, .26, .12, .15, 'gold #f0c050'); [v.cyl(.55 + g.normal() * .4, 1.95 + abs(g.normal()) * .25, 0, .025 + .025 * (i % 3), .06, c='gold #f0c050') for i in range(34)]


@thing('golden_croc', cell=.0125, far='half')
def croc(v, L=2.5):
    """the crocodile of gold, on her belly, jaws a hand's breadth open; looks to +z"""
    G, D = 'gold #e2a83c', 'gold #a8741e'; P = Smooth(np.linspace(0, 1, 9), [.02, .05, .09, .17, .27, .30, .24, .11, .02])
    def back(x, y, z): u = np.clip(.5 + z / L, 0, 1); w = np.where(z < 0, np.interp(u, [0, .2, .4, .5], [.025, .09, .20, .29]), np.interp(u, [.5, .60, .70, .74], [.29, .27, .19, .17])); h = w * .72; q = y - .13 - .10 * np.interp(u, [0, .3, .5, .8], [0, .3, 1, .8]); bend = .16 * np.sin((u - .5) * 6) * (u < .5); X = x - bend; plate = .018 * (np.mod(z, .10) < .05) * (np.mod(np.abs(X) + .035, .11) < .06) * (q > 0); return (np.abs(z) < L / 2) & (z < .62) & ((X / w) ** 2 + (q / np.where(q > 0, h, h * .7)) ** 2 < (1 + plate / .1) ** 2)
    v.sdf(back, (-.6, 0, -L / 2), (.6, .75, .62), bands(lambda x, y, z: ((np.mod(z, .10) < .018) | (np.mod(np.abs(x) + .035, .11) < .018)) * 1, G, D))
    for z in np.arange(-1.15, .5, .10): u = .5 + z / L; b = .16 * math.sin((u - .5) * 6) * (u < .5); y = .13 + .10 * float(np.interp(u, [0, .3, .5, .8], [0, .3, 1, .8])) + .72 * float(np.interp(u, [0, .2, .4, .5, .6, .7], [.025, .09, .20, .29, .27, .19])); [v.poly([(z - .05, y - .03), (z - .015, y + .055), (z + .045, y - .03)], b + s * (.02 if u < .3 else .07) - .012, b + s * (.02 if u < .3 else .07) + .012, D, 'x') for s in ((0,) if u < .3 else (-1, 1))]
    v.ball(0, .27, .68, .19, .12, .20, G); jaw = lambda y0, y1, r: v.hull(lambda a, b: np.array([(a - .5) * 2 * mixed(.17, .105, b ** .7) * (1 + .12 * math.sin(b * 9)), y0 + (y1 - y0) * b + .04 * math.cos((a - .5) * pi), .74 + r * b]), 24, 40, G, .055); jaw(.29, .345, .56); jaw(.17, .115, .52); v.ball(0, .37, 1.27, .075, .045, .06, G); [v.ball(s * .035, .41, 1.29, .018, c=DARK) for s in (-1, 1)]
    for s in (-1, 1):
        v.ball(s * .105, .385, .73, .062, .06, .075, G); v.ball(s * .135, .40, .765, .034, c='glow #a8ff70'); v.box(s * .165 - .006, s * .165 + .007, .37, .43, .755, .775, DARK)
        for i in range(9): z = .80 + .052 * i; w = .17 - .062 * ((z - .74) / .56) ** .7; v.poly([(z - .016, .27 + .055 * (z - .74) / .56), (z, .205 + .05 * (z - .74) / .56), (z + .016, .27 + .055 * (z - .74) / .56)], s * w - .012, s * w + .012, TOOTH, 'x')
        for z, a in ((.34, .35), (-.42, -.25)): v.tube([(s * .22, .20, z), (s * .42, .17, z - a * .2), (s * .47, .06, z + .12)], [.085, .065, .05], G, n=8); [v.tube([(s * .47, .04, z + .12), (s * (.47 + .05 * t), .02, z + .27)], [.032, .018], G, n=4) for t in (-1, 0, 1, 2)]


@thing('reef_wanted', cell=.0125, far='half')
def wanted(v):
    """a teak board: a case against a gull"""
    [v.box(s * .55 - .05, s * .55 + .05, 0, 1.95, -.05, .04, TEAK) or v.ball(s * .55, 2.0, 0, .07, c='gold #e0b45a') for s in (-1, 1)]; v.box(-.60, .60, .42, 1.86, -.03, .03, TEAK); v.box(-.50, .50, .50, 1.80, .03, .0425, 'paper #f2e2b8'); v.box(-.36, .36, .86, 1.44, .0425, .055, 'paint #8ac8d8'); v.box(-.36, .36, .86, .96, .055, .0675, 'paint #d8c088')
    for x, y, rx, ry, c in ((0, 1.10, .17, .11, 'paint #f6f4ee'), (-.10, 1.12, .16, .07, 'paint #a9b3bb'), (.12, 1.24, .08, .08, 'paint #f6f4ee')): v.sdf(lambda X, Y, Z, x=x, y=y, rx=rx, ry=ry: np.hypot((X - x) / rx, (Y - y) / ry) < 1, (x - rx, y - ry, .0675), (x + rx, y + ry, .08), c)
    v.box(.19, .30, 1.21, 1.245, .0675, .08, 'paint #f0a02a'); v.box(.13, .155, 1.25, 1.275, .08, .0925, DARK); [v.box(x, x + .025, .94, 1.01, .0675, .08, 'paint #f0a02a') for x in (-.03, .05)]; v.poly([(.24, 1.215), (.36, 1.17), (.27, 1.10)], .08, .0925, 'paint #f2c03c')


@thing('reef_deck', cell=.0125, far='half')
def deck(v):
    """the desk of a radio at the bottom of the sea: a boat's bow, two turntables, a microphone, a line of light"""
    T, D, G = TEAK, 'lacquer #0f5a66', 'gold #e0b45a'; v.box(-1.14, 1.14, 0, .10, -.34, .34, 'stone #8d5f38'); v.box(-1.12, 1.12, .10, .92, -.32, .32, D, r=.05)
    for k in range(5): v.box(-1.14, 1.14, .16 + .15 * k, .19 + .15 * k, -.33, .335, G if k in (0, 4) else 'lacquer #17808c')
    v.sdf(lambda x, y, z: (np.abs(y - .50 - .10 * np.sin(x * 9)) < .035), (-1.1, .3, .32), (1.1, .7, .345), 'soft #6fe8f4'); v.box(-1.2, 1.2, .92, .98, -.40, .40, T); v.box(-1.2, 1.2, .98, .9925, -.40, .40, 'lacquer #20262c', mode='add')
    for s in (-1, 1): x = s * .62; v.box(x - .27, x + .27, .99, 1.04, -.25, .25, 'steel #30363c'); v.cyl(x, 0, 1.04, 1.06, .21, c=bands(lambda X, Y, Z, x=x: np.where(np.hypot(X - x, Z) < .07, 1, 0), 'lacquer #0c0d10', 'paint #f08a3a')); v.tube([(x + .22, 1.08, -.18), (x + .20, 1.09, .06), (x + .11, 1.075, .12)], .011, 'chrome #d8dce0')
    v.box(-.26, .26, .99, 1.05, -.24, .24, 'steel #22272c'); [v.box(-.21 + .075 * i, -.19 + .075 * i, 1.05, 1.0625, -.16, .08, 'soft #9ff0f4') or v.box(-.225 + .075 * i, -.175 + .075 * i, 1.0625, 1.0875, -.10 + .03 * (i % 4), -.06 + .03 * (i % 4), 'plastic #f2ede0') for i in range(6)]; [v.ball(-.20 + .08 * i, 1.065, .16, .018, c='glow #ffb050' if i % 2 else 'glow #6ff0ff') for i in range(6)]
    v.tube([(.30, 1.0, -.30), (.32, 1.30, -.30), (.22, 1.42, -.24)], .012, 'chrome #d8dce0'); v.ball(.20, 1.44, -.23, .045, .06, .045, 'steel #6a7076')


@thing('feeding_jetty', cell=.0125, far='half')
def jetty(v):
    """a jetty of steel and planks beside the tank, a bucket of herring, a pole with a fish on it held out over the water to -x"""
    Y, S = 'paint #f2bf34', 'steel #8f9aa0'
    for x in (-.92, .92): [v.box(x - .05, x + .05, 0, 1.40, s * .60 - .05, s * .60 + .05, S) for s in (-1, 1)]; v.line([(x, .1, -.6), (x, 1.3, .6)], S)
    v.box(-1.0, 1.0, 1.34, 1.42, -.68, .68, S); [v.box(-1.0 + .167 * i, -.86 + .167 * i, 1.42, 1.465, -.68, .68, TEAK) for i in range(12)]
    for s in (-1, 1): [v.box(x - .025, x + .025, 1.46, 2.30, s * .64 - .025, s * .64 + .025, Y) for x in (-.95, 0, .95)]; [v.box(-.97, .97, y, y + .045, s * .64 - .022, s * .64 + .022, Y) for y in (1.88, 2.27)]
    v.box(-.80, .80, .92, 1.32, .66, .70, Y); v.box(-.76, .76, .96, 1.28, .70, .7125, 'paint #1a2a30'); v.lathe([(.13, 1.465), (.17, 1.80)], .45, .25, 'steel #a8b2b8', hole=[(.11, 1.50), (.155, 1.8)]); F = speck('paint #b8ccd8', 'paint #8fa8b8', w=(2, 1)); [v.ball(.40 + .05 * i, 1.84 + .03 * (i % 2), .22 + .035 * i, .03, .10, .045, F) for i in range(4)]
    v.tube([(.30, 1.50, -.30), (-.90, 2.45, -.10), (-1.75, 2.72, .02)], [.022, .014], 'wood #c9a45a'); v.line([(-1.75, 2.72, .02), (-1.75, 2.30, .02)], 'cloth #f0f0e8'); v.ball(-1.75, 2.12, .02, .045, .17, .07, F); v.poly([(-.06, 1.96), (.06, 1.96), (0, 2.02)], -1.77, -1.73, F, 'x')


@thing('jelly_rock', cell=.025, far='half')
def heart(v): v.sdf(lambda x, y, z: (np.hypot(x, z) < .5 * (1 - y / .5) ** .6 * (1 + .18 * np.sin(np.arctan2(z, x) * 5))), (-.6, 0, -.6), (.6, .5, .6), ROCK)


@thing('reef_ruin', cell=.0125, far='half')
def ruin(v):
    """drums of a column that fell, two jars, a starfish"""
    C = 'stone #e2bf85'; M = 'leaf #5f7a34'
    for i in range(3): x = -.78 + .62 * i; z = -.12 + .12 * (i % 2); v.sdf(lambda X, Y, Z, x=x, z=z: (np.hypot(Y - .33, Z - z) < .33 * (1 - .07 * (np.cos(np.arctan2(Y - .33, Z - z) * 12) < -.5))) & (np.abs(X - x) < .27), (x - .3, 0, z - .35), (x + .3, .68, z + .35), bands(lambda X, Y, Z, x=x: ((np.abs(np.abs(X - x) - .20) < .025)) * 1, C, 'stone #b8643a'))
    J = bands(lambda x, y, z: (np.abs(np.mod(y * 7, 1) - .5) < .12) * 1, 'stone #b8643a', 'stone #14707a'); prof = [(.09, 0), (.10, .04), (.22, .28), (.20, .46), (.08, .60), (.08, .70), (.13, .75)]; v.lathe(prof, .93, .32, J); v.cyl(.93, .32, .66, .78, .055, c=DARK, mode='cut'); [v.tube([(.93 + s * .08, .68, .32), (.93 + s * .22, .62, .32), (.93 + s * .20, .46, .32)], .02, 'stone #b8643a') for s in (-1, 1)]
    with v.at(.40, .17, .42, rz=80, ry=20): v.lathe([(a * .75, b * .75 - .25) for a, b in prof], 0, 0, J)
    [v.ball(x, .64, z, .10, .035, .08, M) for x, z in ((-.80, -.12), (-.2, .0), (.42, -.14))]


@thing('sea_moon', cell=.0125, hang=True, far='half')
def moon(v):
    """a moon jelly as it stands on its panel"""
    v.sdf(lambda x, y, z: ((x / .42) ** 2 + (y / .30) ** 2 + (z / .42) ** 2 < 1) & (y > -.02), (-.45, -.05, -.45), (.45, .32, .45), bands(lambda x, y, z: np.where(np.abs(np.hypot(np.abs(z) - .13, y - .15) - .07) < .02, 1, np.where(y < .04, 2, 0)), 'petal #ffb8e0', 'petal #ffffff', 'petal #ff7ac0')); [v.tube([(0, 0, z), (0, -.18, z + .04), (0, -.38, z - .03)], [.02, .012], 'petal #ffd0ea') for z in (-.3, -.18, -.06, .06, .18, .3)]


for n_, w_, s_ in (('tiger', 'sea_shark', 'x'), ('hammer', 'sea_hammer', 'x'), ('ray', 'sea_ray', 'y'), ('turtle', 'sea_turtle', 'x'), ('jelly', 'sea_moon', 'x'), ('croc', 'golden_croc', 'x')): thing('panel_' + n_, cell=.0125, far='half')(panel(w_, s_))
