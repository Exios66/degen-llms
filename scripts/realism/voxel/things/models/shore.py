"""The furniture of the wave pool's beach: racks, chairs, signs, carts, lamps and what drifts on the water. The larger ones are drawn as shapes in ../../../world/beach.py and turned into cubes here, colour by colour; words stay sharp."""
import functools
from vkit import *

WORLD_ = os.path.abspath(HERE + '/../../world'); PLAIN = dict(paint='p_paint', enamel='p_gloss', steel='p_steel', brass='p_metal', bronze='p_metal', glow_lamp='p_glow', glow_soft='p_soft', stucco='p_plain', sandstone='p_plain', sand='p_plain', soil='p_plain')
RED, WHITE, CREAM, NAVY, TEAK, BLACK = 'paint #b01f27', 'paint #f1f0ec', 'paint #e8dfc6', 'paint #1b2f86', 'wood #8a5a34', 'paint #1b1b1e'; SAND = ('soil #dcc69c', 'soil #d5bd90', 'soil #e2cea8')


@functools.lru_cache(1)
def shapes_():
    """world/beach.py, with letters that know what they are: their faces carry a number nobody else has, one for each word"""
    names = [f[:-3] for f in os.listdir(WORLD_) if f.endswith('.py')]; mine = {n: sys.modules.pop(n) for n in names if n in sys.modules}; sys.path.insert(0, WORLD_)      # ../../props has files of the same names
    import beach, shapes; sys.path.remove(WORLD_); [sys.modules.pop(n, None) for n in names]; sys.modules.update(mine); shapes.letters.folder = os.environ.get('FONTS', WORLD_ + '/fonts'); draw = beach.letters; count = [0]
    def told(*a, **k): count[0] += 1; g = draw(*a, **k); g.s = [1000 + count[0]] * len(g.f); return g
    def pointer(*a, **k): count[0] += 1; g = arrow(*a, **k); g.s = [1000 + count[0]] * len(g.f); return g
    arrow = beach.arrow; beach.arrow = pointer; beach.letters = told; return beach


def solid(v, d, paint=None):
    """{material: shape} into the grid: every closed piece filled, open ones as sheets; paint(material, colour) -> another tone"""
    import kit; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    parts = []; words = set()
    for m, g in d.items():
        name = PLAIN.get(m, m if m in kit.NAMES else 'p_plain'); F = g.f; told = np.where(np.array(g.s) >= 1000, np.array(g.s), 0)
        _, w = np.unique(np.round(g.v * 2e4).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); a = np.array([(w[f[0]], w[i]) for f in F for i in f[1:]]); _, part = connected_components(coo_matrix((np.ones(len(a)), a.T), shape=(w.max() + 1,) * 2), directed=False); of = np.array([part[w[f[0]]] for f in F])
        for q in [('t', told == k) for k in np.unique(told[told > 0])] + [(k, (of == k) & (told == 0)) for k in np.unique(of)]:
            ix = np.flatnonzero(q[1])
            if not len(ix): continue
            used, inv = np.unique(np.concatenate([F[i] for i in ix]), return_inverse=True); inv = inv.ravel(); L = np.cumsum([0] + [len(F[i]) for i in ix]); p = kit.Part(g.v[used] @ SWAP, [[int(e) for e in inv[a:b]] for a, b in zip(L[:-1], L[1:])]); p.uv = np.zeros((L[-1], 2)); C = np.array([(*g.c[i][:3], 1.) for i in ix]).clip(0, 1); p.m = kit.NAMES.index(name)
            one = np.ptp(C, 0).max() < 1e-6 or q[0] == 't'; p.c = C[0] if one else np.repeat(C, np.diff(L), 0); q[0] == 't' and words.add(id(p)); parts.append(p)
    v.take(parts, paint=paint and (lambda p, i, c: paint(kit.NAMES[p.m], c, p)), words=words); [setattr(p, 'm', kit.NAMES.index('p_skin')) for p in v.g.parts if kit.NAMES[p.m] == 'p_plain']; v.lift()      # words of the same stuff as the cubes would take their place in a bake


def from_shapes(name, *a, paint=None, **k):
    def draw(v): q = getattr(shapes_(), name)(*a, **k); solid(v, q[0] if isinstance(q, tuple) else q, paint)
    return draw


for n_, c_, f_ in (('surf_rack', .0125, from_shapes('surf_rack')), ('beach_buggy', .0125, from_shapes('buggy')), ('lounger_stack', .0125, from_shapes('stack_of_loungers', 7)), ('light_tower', .025, from_shapes('light_tower')), ('lamp_mast', .025, from_shapes('lamp_mast')),
                   ('notice_pool', .0125, from_shapes('notice', 'WAVE POOL RULES', ['No running', 'No diving', 'No standing on the wall', 'Sound the horn once', 'The sea decides'])), ('notice_reef', .0125, from_shapes('notice', 'SHARK REEF', ['Tunnel this way', 'Five species', 'One camera', 'Do not tap'])), ('notice_seen', .0125, from_shapes('notice', 'SIGHTINGS', ['9:10  shark', '9:11  a hat', '9:40  shark', '9:41  Kevin, 11']))): thing(n_, cell=c_, seed=5, far='half', tidy=3)(f_)


@thing('garden_sign', cell=.0125, seed=5, far='half')
def garden_sign(v):
    """the resort's own signpost: a cream board of slats, black letters and arrows, on a post that is cream above and black below. The board ends on a whole 5 cm, so that the letters lie on it at every level"""
    rows = [('MOOREA BEACH CLUB', -1), ('WEST / EAST\nLAGOON POOLS', 1), ('BEACHSIDE BALLROOM', -1), ('LAZY RIVER', 1), ('BIKINI BAR', 1), ('WET DECK', 1)]; w = .65; y = 2.15; paint = 'paint #efe6cf'; v.box(-.05, .05, .4, .95, -.05, .05, CREAM); v.box(-.05, .05, 0, .4, -.05, .05, BLACK); v.box(-w - .05, w + .05, .9, .95, -.05, .05, BLACK)
    for text, s in rows:
        lines = text.split('\n'); h = .175 if len(lines) == 1 else .325; v.box(-w, w, y - h, y, -.05, .05, paint); v.box(-w, w, y - h, y - h + .025, -.05, .05, 'paint #b9ab88'); m = y - h / 2 + .0125
        v.g.grid(lambda u, k, s=s: ((u - .5) * .062, (k - .5) * .085 * (1 - u if s > 0 else u), 0), 1, 1, m='plain', c='#17171a', at=(-w + .09, -.0515, m), r=(90, 0, 0))
        for i, q in enumerate(lines): v.g.text(q, .112, .002, 'figb', 'LEFT', at=(-w + .165 + (.06 if i else 0), -.0515, m + ((len(lines) - 1) * .5 - i) * .135), r=(90, 0, 0), m='plain', c='#17171a')
        y -= h
    sys.modules['vox_club'].fronts(v, 0)      # letters 2 mm high need no sides


@thing('reef_board', cell=.025, seed=5, far='half')
def reef_board(v):
    """the name over the way to the reef: navy in a teak frame, letters of cream. 10 cm thick, so that they lie on it at every level"""
    v.box(-1.15, 1.15, 0, .45, -.05, .05, 'wood #7a4d2c'); v.box(-1.10, 1.10, .05, .40, 0, .05, 'paint #16286b')
    v.g.text('Shark Reef', .27, .002, 'marc', 'CENTER', at=(0, -.0515, .225), r=(90, 0, 0), m='plain', c='#efe6cf'); sys.modules['vox_club'].fronts(v, 0)


def canopy(v, x, z, r, rim, top, tones, n=8, flute=.05, lip=.10, over=1.):
    """the cloth of a parasol: n fields that hang a little between their ribs, a lip at the rim. It is as thick as its steps are high, so that no light comes through in any size of cube"""
    h = v.h; part = lambda X, Z: (np.arctan2(Z - z, X - x) / tau + 1.0001) * n
    def f(X, Y, Z):
        q = part(X, Z) % 1; edge = r * (1 - flute * np.sin(pi * q)); t = np.hypot(X - x, Z - z) / edge; H = lambda t: np.floor((rim + (top - rim) * (1 - t) ** over) / h + .5) * h; u = np.minimum(t, 1.); thick = h * (1.01 + np.ceil((top - rim) / r * 1.3)); return (t <= 1) & (Y < H(u)) & (Y > H(u) - np.where(t > 1 - 1.5 * h / r, max(lip, h * 1.01), thick))
    v.sdf(f, (x - r, rim - lip - h, z - r), (x + r, top + h, z + r), bands(lambda X, Y, Z: np.floor(part(X, Z)) % len(tones), *tones))


def parasol(tones, dark):
    def draw(v):
        v.lathe([(.25, 0), (.25, .05)], c='stone #b9b3a6'); v.lathe([(.075, .05), (.075, .30)], c='steel #a9adb2'); v.box(-.025, .025, .3, 2.40, -.025, .025, WHITE)
        canopy(v, 0, 0, 1.36, 1.95, 2.42, tones); v.box(-.05, .05, 2.40, 2.475, -.05, .05, dark)
        if v.h < .03: [v.tube([(0, 1.55, 0), (math.cos(a) * .78, 2.02, math.sin(a) * .78)], .0125, WHITE) for a in np.arange(8) * tau / 8]
    return draw
thing('parasol_red', cell=.025, far='draw')(parasol(('cloth #b01f27', 'cloth #a51b23'), 'cloth #8c141b')); thing('parasol_cream', cell=.025, far='draw')(parasol(('cloth #efe6cf', 'cloth #e4d9be'), 'cloth #d2c5a4'))


@thing('parasol_closed', cell=.025, far='draw')
def parasol_closed(v):
    """tied up: a slim spindle of red folds on a white pole"""
    v.lathe([(.25, 0), (.25, .05)], c='stone #b9b3a6'); v.lathe([(.075, .05), (.075, .25)], c='steel #a9adb2'); v.box(-.025, .025, .25, 1.2, -.025, .025, WHITE); c = lambda X, Y, Z: np.where((Y > 1.60) & (Y < 1.65), 2, np.floor((np.arctan2(Z, X) / tau + 1) * 8 + .5).astype(int) % 2); r = lambda Y: np.interp(Y, [1.10, 1.18, 1.45, 1.62, 1.75, 2.1, 2.5], [.13, .17, .145, .105, .135, .10, .045])
    v.sdf(lambda X, Y, Z: np.hypot(X, Z) <= r(np.floor(Y / .10) * .10 + .05), (-.2, 1.10, -.2), (.2, 2.5, .2), bands(c, 'cloth #b01f27', 'cloth #92181f', 'cloth #6f1016')); v.box(-.025, .025, 2.5, 2.6, -.025, .025, WHITE)


@thing('ice_cart', cell=.0125, far='draw', tidy=3)
def ice_cart(v):
    """a white cart on two spoked wheels, a parasol over it; from afar the wheels are discs"""
    big = v.h > .02; W, D = 'lacquer #efece4', 'paint #c23541'; v.box(-.65, .6, .45, 1.0, -.35, .35, W); v.box(-.65, .6, .55, .65, -.35, .35, D, mode='paint'); v.box(-.7, .65, 1.0, 1.05, -.4, .4, 'steel #c9ccd0'); [v.lathe([(.15, 1.05), (.15, 1.1)], x, 0, 'steel #b4b8bd') for x in (-.36, 0, .36)]
    for z in (-.4, .4):      # a tyre, a rim, eight spokes and a hub; in large cubes tyre and disc
        s = lambda a, b: (min(z, z + math.copysign(a, z)), max(z, z + math.copysign(b, z)))
        if big: v.cyl(.3, .325, z - .025, z + .025, .325, c='rubber #232326', ax='z'); v.cyl(.3, .325, z - .025, z + .025, .24, c='steel #b4b8bd', ax='z')
        else:
            v.cyl(.3, .325, z - .025, z + .025, .325, c='rubber #232326', ax='z', hole=.275); v.cyl(.3, .325, z - .0125, z + .0125, .285, c='steel #c9ccd0', ax='z', hole=.25); v.cyl(.3, .325, z - .025, z + .025, .05, c='steel #c9ccd0', ax='z'); [v.line([(.3, .325, z), (.3 + math.cos(a) * .27, .325 + math.sin(a) * .27, z)], 'steel #c9ccd0', w=2) for a in np.arange(8) * tau / 8]
    v.box(.275, .325, .3, .35, -.4, .4, 'steel #8d9196'); v.box(-.6, -.55, 0, .45, -.025, .025, 'steel #8d9196'); [v.box(.6, .85, .85, .9, z - .025, z + .025, 'steel #c9ccd0') for z in (-.25, .25)]; v.box(.85, .9, .85, .9, -.275, .275, 'wood #7b4c2b')
    v.g.text('ICE CREAM', .15, .004, 'figb', at=(-.025, -.3515, .74), r=(90, 0, 0), m='plain', c='#a81a26'); v.box(-.475, -.425, 1.05, 2.4, -.125, -.075, WHITE); canopy(v, -.45, -.1, 1.05, 2.0, 2.42, ('cloth #c23541', 'cloth #f3eee2'), n=10); v.box(-.5, -.4, 2.4, 2.5, -.15, -.05, 'cloth #c23541')


@thing('guard_chair', cell=.0125, seed=5, far='half', tidy=3)
def guard_chair(v): solid(v, shapes_().guard_chair()); v.box(-.45, .45, 1.2, 1.4375, .45, .475, WHITE); v.g.text('LIFEGUARD', .165, .004, 'figb', at=(0, -.4760, 1.318), r=(90, 0, 0), m='skin', c='#b01f27'); v.box(.45, .9125, 3.55, 3.7, -.4125, -.4, RED); v.box(.45, .9125, 3.4, 3.55, -.4125, -.4, 'paint #e8b52c')


def beach_palm(h, lean):
    """a fan palm of the garden: a slim leaning trunk with soft rings, a short skirt of dry leaves, single arching fans round it in the shape of a star. The farthest level (v.lean) has fewer leaves, each of them whole"""
    feather = sys.modules['vox_plants'].feather
    def f(v):
        far = getattr(v, 'lean', False); c = v.h; q = lambda y: (np.round(lean[0] * (y / h) ** 2 / c) * c, np.round(lean[1] * (y / h) ** 2 / c) * c); R = lambda y: (.11 if far or c > .08 else .125 + .075 * np.exp(-y / .35) + .03 * (1 - y / h)); p = max(.20, 2 * c); B = ('bark #6f5541', 'bark #806650', 'bark #8b7059')
        v.sdf(lambda x, y, z: np.maximum(abs(x - q(y)[0]), abs(z - q(y)[1])) <= .1 if far or c > .08 else np.hypot(x - q(y)[0], z - q(y)[1]) <= R(y), (-.3 - abs(lean[0]), 0, -.3 - abs(lean[1])), (.3 + abs(lean[0]), h, .3 + abs(lean[1])), bands(lambda x, y, z: np.where((y / p) % 1 < c / p * .99, 0, 1 + (hash3(np.floor(y / p).astype(int), 0, 0, 2) > .5)), *B))
        if c > .08: v.box(-.2, .2, 0, 2 * c, -.2, .2, B[1])
        x, z = q(h); G = (['leaf #4f7a3b', 'leaf #5b8745'], ['leaf #426a36', 'leaf #4d763d'], ['leaf #6f974e', 'leaf #7da458']); T = ['leaf #a08a58', 'leaf #8a7446', 'leaf #b39c68']; n = 8 if far else 18
        for i in range(n): a = i * tau / n; k = i % 3; w = lambda r, y: (x + r * math.cos(a), h + y, z + r * math.sin(a)); v.tube([w(.10, .1), w(.27, -.15 - .1 * k), w(.24, -.60 - .15 * k)], max(.05, c * .75), T[k])
        for n, o, up, end, tones, turn in ((6, 1.50, .22, -.95, G[1], .1), (6, 1.78, .85, -.10, G[0], .6), (3, 1.10, 1.30, .85, G[2], .3)) if far else ((8, 1.55, .22, -1.0, G[1], .1), (8, 1.82, .88, -.12, G[0], .6), (6, 1.35, 1.42, .72, G[2], .3)):
            for i in range(n): a = (i + turn) * tau / n + .13 * math.sin(i * 4.3 + n); e, g = math.cos(a), math.sin(a); b = o * (1 + .06 * math.sin(i * 3.1 + o)); at_ = lambda r, y: (x + e * r, h + .15 + y, z + g * r); feather(v, [at_(.05, 0), at_(b * .40, up * .72), at_(b * .72, up), at_(b, end)], .42, tones, tones[1] if far or c > .08 else 'leaf #93a052', first=.14, droop=.35)
    return f
for n_, h_, l_, s_ in (('palm_beach_s', 5.2, (.15, .05), 31), ('palm_beach_m', 6.6, (.30, -.10), 32), ('palm_beach_l', 8.0, (.45, .15), 33)): thing(n_, cell=.05, seed=s_, far='draw', tidy=2, lean=2)(beach_palm(h_, l_))


@thing('volley_net', cell=.025, far='half', tidy=2)
def volley_net(v):
    w = 5.6
    for s in (-1, 1): x = s * 2.8; v.box(x - .05, x + .05, 0, 2.45, -.05, .05, 'steel #a9adb2'); v.box(x - .1, x + .1, .1, 1.5, -.1, .1, 'cloth #1b2f86'); v.box(x - .1, x + .1, 1.45, 1.5, -.1, .1, 'cloth #f0eadd'); [v.line([(x, 2.35, 0), (x + s * .9, .02, z)], 'cloth #f0eadd') for z in (-.8, .8)]
    sag = lambda x: .05 * math.cos(math.pi * x / w); xs = np.arange(-2.7, 2.71, .15)
    for y, b in ((2.35, .075), (1.42, .05)): [v.box(x, x + .025, y - sag(x) - b, y - sag(x), -.0125, .0125, 'cloth #f0eadd') for x in np.arange(-2.75, 2.75, .025)]
    for x in xs: v.g.quad(.008, .9, None, (x, 0, 1.83 - sag(x)), (90, 0, 0), m='plain', c='#1b1b1e'); v.g.quad(.008, .9, None, (x, 0, 1.83 - sag(x)), (90, 0, 180), m='plain', c='#1b1b1e')
    for y in np.arange(1.53, 2.27, .13): [v.g.quad(w - .1, .008, None, (0, 0, y - .025), (90, 0, r), m='plain', c='#1b1b1e') for r in (0, 180)]


@thing('beach_post', cell=.0125, far='half')
def beach_post(v): v.lathe([(.05, 0), (.05, .80), (.035, .8375), (.02, .85)], c=speck(TEAK, 'wood #7d4f2c', w=(3, 1))); v.lathe([(.0625, .68), (.0625, .74)], c='cloth #cdb27c')
@thing('beach_rope', cell=.0125, far='half', tidy=2)
def beach_rope(v): v.tube([(-.9 + 1.8 * t, .71 - .16 * (1 - (2 * t - 1) ** 2), 0) for t in np.linspace(0, 1, 15)], .0185, speck('cloth #cdb27c', 'cloth #b89a62', w=(2, 1)))


@thing('wicker_pod', cell=.0125, far='half')
def wicker_pod(v):
    """a hooded seat of wicker with a pale mattress, open to +z"""
    W = lambda i, j, k, x, y, z: (('wood #6f4e34', 'wood #5c3f29', 'wood #825d3f'), np.where((i // 2 + k // 2 + j // 2) % 2 == 0, 0, np.where(hash3(i // 2, j // 2, k // 2) < .25, 2, 1)))
    v.sdf(lambda x, y, z: (np.hypot(x, z) <= .88) & (y <= .34 - .04 * (np.hypot(x, z) > .85)), (-.9, 0, -.9), (.9, .3375, .9), W); v.cyl(0, 0, .3375, .4875, .82, c='cloth #f0eadd'); v.cyl(0, 0, .4, .4125, .8275, c='cloth #cfc4ac')
    v.sdf(lambda x, y, z: (lambda r, t: (r <= .95) & (r > .90) & (y > .28) & (t < 100) & (t > -8))(np.sqrt(x ** 2 + (y - .35) ** 2 + z ** 2), np.degrees(np.arctan2(y - .35, -z))), (-.96, .28, -.96), (.96, 1.32, .3), W); v.sdf(lambda x, y, z: (lambda r, t: (r <= .965) & (r > .90) & (y > .28) & (((t > 92) & (t < 100)) | ((t > 40) & (t < 46))))(np.sqrt(x ** 2 + (y - .35) ** 2 + z ** 2), np.degrees(np.arctan2(y - .35, -z))), (-.98, .28, -.98), (.98, 1.34, .3), 'cloth #efe6d2')
    for x, r in ((-.42, 12), (0, 0), (.42, -12)):
        with v.at(x, .66, -.52, rx=-22, ry=r): v.ball(0, 0, 0, .21, .19, .08, 'cloth #a82329' if x else 'cloth #f0eadd', p=3.4)


@thing('pool_rails', cell=.0125, far='half', tidy=2)
def pool_rails(v): [v.tube([(s * .9, 0, -.5), (s * .9, .82, -.5), (s * .9, .86, -.36), (s * .9, .52, .42), (s * .9, -.3, .6)], .026, 'chrome #d8dce0', n=26) for s in (-1, 1)]


@thing('sand_bucket', cell=.0125, far=False)
def sand_bucket(v): v.lathe([(.08, 0), (.115, .19), (.1275, .19), (.1275, .2125)], c='plastic #b8242c dye', hole=[(.0, 0), (.0, .02), (.07, .0201), (.1, .2125)]); v.tube([(math.cos(a) * .12, .20 + math.sin(a) * .10, 0) for a in np.linspace(0, math.pi, 13)], .005, 'plastic #f1f0ec'); v.box(.20, .29, 0, .025, -.02, .1, 'plastic #e8b52c'); v.tube([(.245, .02, .1), (.26, .05, .26)], .012, 'plastic #e8b52c')


@thing('beach_bag', cell=.0125, far=False)
def beach_bag(v):
    """what people leave beside a towel: a bag of straw with a towel in it, sandals, the oil and a book"""
    v.lathe([(.18, 0), (.23, .2), (.20, .325)], c=speck('cloth #d6ac68', 'cloth #c29650', w=(3, 2)), sq=2.8); v.ring(.13, .014, 0, .36, 0, 'leather #6a3f24', ax='z'); v.tube([(-.1, .30, 0), (.08, .44, .03)], .055, 'cloth #2a938f')
    for x in (.34, .48): v.box(x, x + .1, 0, .025, .1, .35, 'rubber #e2703a', r=.01); v.line([(x + .01, .035, .2), (x + .05, .05, .15), (x + .09, .035, .2)], 'rubber #f1f0ec')
    v.cyl(.38, -.18, 0, .16, .034, c='plastic #e8b52c'); v.cyl(.38, -.18, .16, .2, .02, c=WHITE)


@thing('hedge_tall', cell=.05, seed=9, far='draw')
def hedge_tall(v):
    """a grown hedge, 4.6 m wide and as high as a man, to stand at the edge of the land: clumps of leaves that push out and fall back, dark between them, an uneven crown. Its back is plain and costs nothing"""
    G = ['felt #1c3a1e', 'felt #274a26', 'felt #335c2e', 'felt #437038', 'felt #588246']; w, dp, c = 4.6, .95, .30
    def clumps(a, b, seed):
        """how far a place lies behind the front of its clump of leaves (0 to 1), and which clump it is: round tufts on a loose grid"""
        far, who = np.full(np.shape(a), 9.), np.zeros(np.shape(a)); A, B = np.floor(a / c).astype(int), np.floor(b / c).astype(int)
        for p in (-1, 0, 1):
            for q in (-1, 0, 1):
                n = hash3(A + p, B + q, 0, seed); d = np.hypot(a / c - (A + p + .2 + .6 * n), (b / c - (B + q + .2 + .6 * hash3(A + p, B + q, 1, seed))) * 1.25) + .55 * hash3(A + p, B + q, 2, seed); near = d < far; far, who = np.where(near, d, far), np.where(near, n, who)
        return np.clip(far, 0, 1.2) / 1.2, who
    def f(X, Y, Z):
        e, _ = clumps(X, Y, 5); g, _ = clumps(Z + 7, Y, 6); t, _ = clumps(X, Z + 3, 7); lean = .10 * np.clip(Y / 2, 0, 1) ** 2
        return (Y < 2.18 + .06 * np.sin(X * 2.1) - .34 * t ** 1.5) & (np.abs(X) < w / 2 - .24 * g ** 1.5) & (np.abs(Z) < dp / 2 - .26 * e ** 1.5 - lean)
    def tone(i, j, k, x, y, z): e, n = clumps(x, y, 5); return G, np.clip(3.4 - 3.2 * e + 1.3 * (n - .5) + .7 * np.clip(y / 2, 0, 1), 0, 4).astype(int)
    v.sdf(f, (-w / 2, 0, -dp / 2), (w / 2, 2.25, dp / 2), tone)
