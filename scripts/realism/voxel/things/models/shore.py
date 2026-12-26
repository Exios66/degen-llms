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
                   ('notice_pool', .0125, from_shapes('notice', 'WAVE POOL RULES', ['No running', 'No diving', 'No standing on the wall', 'Sound the horn once', 'The sea decides'])), ('notice_reef', .0125, from_shapes('notice', 'SHARK REEF', ['Tunnel this way', 'Five species', 'One camera', 'Do not tap'])), ('notice_seen', .0125, from_shapes('notice', 'SIGHTINGS', ['9:10  shark', '9:11  a hat', '9:40  shark', '9:41  Kevin, 11'])),
                   ('garden_sign', .0125, from_shapes('garden_sign', [('MOOREA BEACH CLUB', -1), ('WEST / EAST\nLAGOON POOLS', 1), ('BEACHSIDE BALLROOM', -1), ('LAZY RIVER', 1), ('BIKINI BAR', 1), ('WET DECK', 1)]))): thing(n_, cell=c_, seed=5, far='half', tidy=3)(f_)


@thing('ice_cart', cell=.0125, far='half', tidy=3)
def ice_cart(v):
    d = shapes_().cart(); d = {m: g for m, g in d.items() if m != 'p_linen'}; solid(v, d); x, z = -.45, -.1; v.box(x - .0125, x + .0125, 1.03, 2.45, z - .0125, z + .0125, 'steel #c9ccd0')
    R = lambda y: np.interp(y, (1.95, 2.1, 2.3, 2.4125), (1.05, .93, .45, .05)); part = lambda X, Y, Z: (np.floor((np.arctan2(Z - z, X - x) + math.pi) / (tau / 10)) % 2).astype(int)
    v.sdf(lambda X, Y, Z: (lambda r: (r <= R(Y + .0125)) & (r > R(Y + .05) - .02))(np.hypot(X - x, Z - z)), (x - 1.06, 1.95, z - 1.06), (x + 1.06, 2.4125, z + 1.06), bands(part, 'cloth #d2525e', 'cloth #f3eee2')); v.lathe([(.05, 2.4), (.03, 2.45), (.01, 2.5)], x, z, 'cloth #d2525e')


@thing('guard_chair', cell=.0125, seed=5, far='half', tidy=3)
def guard_chair(v): solid(v, shapes_().guard_chair()); v.box(-.45, .45, 1.2, 1.4375, .45, .475, WHITE); v.g.text('LIFEGUARD', .165, .004, 'figb', at=(0, -.4760, 1.318), r=(90, 0, 0), m='skin', c='#b01f27'); v.box(.45, .9125, 3.55, 3.7, -.4125, -.4, RED); v.box(.45, .9125, 3.4, 3.55, -.4125, -.4, 'paint #e8b52c')


def palms():
    """the slender fan palms of the garden, as high as they stand there"""
    draw = sys.modules['vox_plants'].fan_palm
    for n, h, l, s in (('palm_beach_s', 5.2, (.15, .05), 31), ('palm_beach_m', 6.6, (.30, -.10), 32), ('palm_beach_l', 8.0, (.45, .15), 33)): thing(n, cell=.05, seed=s, far='half', tidy=2)(draw(h, l))
palms()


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
