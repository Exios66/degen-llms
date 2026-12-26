"""The bridge and the car park: boards that show the way, a clock for the tram, candles in the shape of a heart, and what stands between fine cars."""
from vkit import *
import kit
WHITE = 'lacquer #e9ebec'; DARK = 'lacquer #1b2430'; NAVY = 'lacquer #13294f'; STEEL = 'steel #b4b9bf'; IRON = 'iron #33373d'; GOLD = 'gold #dcae52'; TEAK = grain('wood #8a5a34', 'wood #96643c', 'wood #7b4e2c', ax='x', n=12, thick=2); BLK = 'rubber #17181a'; CREAM = 'soft #fff0cf'; TEAL = 'lacquer #0f6a72'; RED = 'lacquer #c22a30'; YEL = 'lacquer #f0b51c'
veh = lambda: sys.modules['vox_vehicles']


def arrow(v, x, y, way, k=.055, z=.075):
    P = [(-1, -.18), (.05, -.18), (.05, -.75), (1, 0), (.05, .75), (.05, .18), (-1, .18)]; a = {'right': 0, 'up': pi / 2, 'left': pi, 'down': -pi / 2}[way]; v.poly([(x + k * (p * math.cos(a) - q * math.sin(a)), y + k * (p * math.sin(a) + q * math.cos(a))) for p, q in P], z, z + .0125, CREAM)


def board(*ways):
    """a slab of navy glass in a steel frame; a line for each place, its arrow before it; read from the south"""
    def draw(v):
        w = .52; h = .62 + .26 * len(ways); v.box(-w - .05, w + .05, 0, .05, -.15, .15, STEEL); v.box(-w, w, .05, 2.05, -.05, .05, NAVY); v.box(-w - .025, -w, .05, 2.075, -.0625, .0625, STEEL); v.box(w, w + .025, .05, 2.075, -.0625, .0625, STEEL); v.box(-w, w, 2.05, 2.075, -.0625, .0625, STEEL); v.box(-w + .05, w - .05, 1.86, 1.885, .05, .0625, GOLD); v.box(-w, w, .05, .30, .05, .0625, STEEL)
        for i, (t, way) in enumerate(ways):
            y = 1.68 - .27 * i; arrow(v, -w + .12, y, way, z=.05); q = v.g.text(t, .150, .010, 'figb', at=(0, -.0522, 0), r=(90, 0, 0), m='soft', c='#fff0cf', track=1.03); z = q.v[:, 2]; x = q.v[:, 0]; q.v[:, 2] += y - (z.max() - .5 * .70 * .150); q.v[:, 0] += (-w + .24) - x.min(); v.box(-w + .06, w - .06, y - .135, y - .1225, .05, .0625, 'lacquer #2a4c86')
        for j, (hh, c) in enumerate(((.34, '#3f7ab8'), (.52, '#e0a040'), (.26, '#3f7ab8'), (.44, '#c8506a'), (.30, '#3f7ab8'))): v.box(-.42 + .175 * j, -.30 + .175 * j, .36, .36 + hh * .9, .05, .0625, f'lacquer {c}')
    return draw


for name_, ways_ in (('wayfinder_bridge', (('Luxor', 'left'), ('Convention', 'up'), ('Shoppes', 'down'))), ('wayfinder_hall', (('Convention', 'up'), ('Shoppes', 'down')))): thing(name_, cell=.0125, far='half', third=1)(board(*ways_))


@thing('tram_board', cell=.0125, far='half', third=1)
def tram(v):
    """a slim post with a lit panel: the next tram, always in four minutes"""
    v.box(-.32, .32, 0, .05, -.22, .22, STEEL); v.box(-.28, .28, .05, 1.95, -.08, .08, WHITE); v.box(-.28, .28, 1.95, 2.0, -.09, .09, TEAL); v.box(-.28, .28, .05, .16, -.09, .09, TEAL); v.box(-.24, .24, 1.02, 1.86, .08, .0925, DARK); v.box(-.24, .24, .62, .98, .08, .0925, TEAL)
    for t, s, y, c in (('TRAM', .17, 1.70, '#fff0cf'), ('4 min', .185, 1.36, '#ffb648')): q = v.g.text(t, s, .010, 'figb', at=(0, -.0947, 0), r=(90, 0, 0), m='soft', c=c, track=1.04); z = q.v[:, 2]; q.v[:, 2] += y - (z.max() - .35 * s)
    v.box(-.18, .18, 1.14, 1.16, .0925, .105, CREAM); [v.ball(x, 1.15, .10, .03, .03, .0125, 'soft #ffb648' if x == -.18 else CREAM) for x in (-.18, 0, .18)]
    v.box(-.16, .16, .72, .88, .0925, .105, WHITE); [v.box(x, x + .07, .80, .86, .105, .1175, DARK) for x in (-.14, -.035, .07)]; [v.ball(x, .73, .105, .025, .025, .0125, BLK) for x in (-.10, .10)]


@thing('candle_heart', cell=.0125, far='half')
def heart(v):
    """petals strewn in the shape of a heart, candles round it"""
    f = lambda a: (16 * math.sin(a) ** 3 * .070, -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a) + 2) * .070); g = np.random.default_rng(4)
    for i in range(260):
        a = g.uniform(0, tau); r = g.uniform(.80, 1.0); x, z = f(a); x = x * r + g.normal(0, .02); z = z * r + g.normal(0, .02); v.box(x - .025, x + .025, 0, .0125, z - .0125, z + .0125, ('velvet #c81f3c', 'velvet #e25574', 'velvet #a3142c')[i % 3])
    for i in range(14):
        x, z = f(tau * (i + .5) / 14); x *= 1.10; z *= 1.10; h = .12 + (i % 3) * .05; v.cyl(x, z, 0, .0125, .055, c=GOLD); v.cyl(x, z, .0125, h, .035, c='wax #f6ecd6'); kit.flames(v.g, (x, -z, h + .005), .055, .022, 1, i)


# ── cars in more colours ──
def sporty(paint, line, stripe=None):
    def draw(v):
        veh().car(v, paint, line, belt=.85, nose=.65, hood=.80, deck=.90, roof=1.30, sill=.175, A=(.90, .05), C=(-1.70, -.80), posts=(), doors=(.80, -.60), trim=BLK, face='mesh', rim='steel #54575c', n=5, roof_in=.17, top=BLK if stripe is None else paint)
        v.box(-.80, .80, 1.05, 1.075, -2.475, -2.225, BLK); [v.box(s * .55, s * .60, .90, 1.05, -2.40, -2.30, BLK) for s in (-1, 1)]; [v.box(s * .92, s * 1.0, .45, .60, -.95, -.72, BLK, mode='paint') for s in (-1, 1)]
        if stripe: [v.sdf(lambda x, y, z: (np.abs(x) > .075) & (np.abs(x) < .225), (-.23, .55, a), (.23, 1.31, b), stripe, 'paint') for a, b in ((.95, 2.44), (-.80, .05), (-2.46, -1.70))]
    return draw


for name_, a_, b_, s_ in (('car_sport_yellow', '#e8b010', '#8a6606', None), ('car_sport_blue', '#1c4fae', '#0d2a62', 'lacquer #f0efea'), ('car_sport_green', '#12633c', '#07331e', 'lacquer #f0efea')): thing(name_, far='half', lean=2)(sporty(f'lacquer {a_}', f'lacquer {b_}', s_))


@thing('car_coupe', far='half', lean=2)
def coupe(v): veh().car(v, 'lacquer #5a1522', 'lacquer #2c0910', belt=.90, nose=.72, hood=.86, deck=.92, roof=1.38, A=(.92, .18), C=(-1.95, -.98), posts=(), doors=(.80, -.55), style='multi', n=12, face='upright', rim='chrome #d5d9de')


@thing('car_cabrio', far='half', lean=2)
def cabrio(v):
    """a long rose coloured car of the fifties without its roof; three can sit in it"""
    P = 'lacquer #dc6a88'; L_ = 'lacquer #7e2f45'; W = 'lacquer #f3efe6'; CH = 'chrome #d5d9de'; S = 'leather #f0e6d4'; m = veh(); keep = m.pane; m.pane = lambda *a, **k: None
    try: m.car(v, P, L_, belt=.90, nose=.74, hood=.86, deck=.90, roof=1.40, A=(.95, .40), C=(-1.30, -1.10), posts=(), doors=(.80, -.50), style='steel', rim='chrome #d5d9de', face='bars')
    finally: m.pane = keep
    v.box(-1, 1, .925, 1.5, -1.6, 1.1, mode='cut'); v.box(-.80, .80, .45, 1.0, -1.35, .62, mode='cut'); v.box(-.80, .80, .40, .45, -1.35, .62, 'cloth #7a2f44')
    for z in (-.28, -1.18): v.box(-.72, .72, .45, .60, z, z + .48, S, r=.03); v.box(-.72, .72, .55, 1.02, z - .12, z + .02, S, r=.04); [v.box(x, x + .025, .62, 1.0, z + .02, z + .045, P) for x in np.arange(-.60, .61, .24)]
    v.box(-.84, .84, .90, .95, .62, .92, P); v.box(-.80, .80, .80, .90, .56, .66, W); v.ring(.18, .014, .38, .98, .46, W, 'z')
    for x in (-.80, .80): v.box(x - .02, x + .02, .92, 1.36, .84, .88, CH)
    v.box(-.82, .82, 1.34, 1.38, .82, .88, CH); m.pane(v, [(-.78, .95, .86), (.78, .95, .86), (.78, 1.34, .85), (-.78, 1.34, .85)], (.14, .17, .18, .35))
    v.box(-.80, .80, .90, 1.02, -1.66, -1.36, W, r=.03)
    for s_ in (-1, 1): v.box(s_ * .90, s_ * .98, .60, .64, -2.2, 2.1, CH, mode='paint'); v.poly([(-2.46, .88), (-1.55, .92), (-2.40, 1.14), (-2.46, 1.14)], min(s_ * .72, s_ * .86), max(s_ * .72, s_ * .86), P, 'x'); v.box(s_ * .74, s_ * .84, .95, 1.05, -2.50, -2.44, 'glow #ff1a14')


# ── the car park ──
@thing('golf_cart', cell=.0125, far='half', third=1)
def golf(v):
    """a white cart with a striped roof and its bags behind"""
    for z in (.78, -.62):
        for s in (-1, 1): a, b = sorted((s * .58, s * .44)); v.cyl(z, .21, a, b, .21, c=BLK, ax='x'); a, b = sorted((s * .59, s * .50)); v.cyl(z, .21, a, b, .12, c=STEEL, ax='x')
    v.box(-.50, .50, .24, .34, -1.05, 1.02, IRON); v.poly([(.55, .34), (1.10, .34), (1.12, .60), (.92, .86), (.62, .92), (.55, .80)], -.54, .54, 'lacquer #f3f0e8', 'x'); v.poly([(-1.08, .34), (-.05, .34), (-.05, .60), (-.35, .66), (-1.08, .66)], -.54, .54, 'lacquer #f3f0e8', 'x'); v.box(-.545, .545, .52, .56, -1.08, 1.0, TEAL, mode='paint')
    v.box(-.48, .48, .66, .78, -.52, -.04, 'leather #cfa873', r=.03); v.box(-.48, .48, .80, 1.18, -.60, -.50, 'leather #cfa873', r=.03); v.ring(.15, .014, -.24, 1.0, .46, BLK, 'z'); [v.box(s * .30, s * .44, .66, .72, 1.10, 1.125, 'glow #fff3dc') for s in (-1, 1)]
    for x in (-.50, .50):
        for z in (.86, -.95): v.box(x - .015, x + .015, .60, 1.86, z - .015, z + .015, STEEL)
    v.box(-.62, .62, 1.86, 1.92, -1.12, 1.02, bands(lambda x, y, z: np.floor((z + 4) / .22) % 2, TEAL, 'lacquer #f3f0e8'), r=.03)
    for x, c in ((-.24, 'leather #7a3a24'), (.22, 'leather #1d4a3a')): v.cyl(x, -.92, .66, 1.30, .12, c=c); v.cyl(x, -.92, 1.06, 1.10, .125, c=GOLD); [v.cyl(x + d, -.92 + e, 1.30, 1.30 + h, .012, c=STEEL) or v.box(x + d - .03, x + d + .03, 1.30 + h, 1.35 + h, -.95 + e, -.90 + e, STEEL) for d, e, h in ((-.05, .03, .22), (.04, -.03, .16), (.02, .05, .27))]


@thing('charger', cell=.0125, far='half')
def charger(v):
    """a post to load a car at: a lit ring, a plug in its cradle"""
    v.box(-.26, .26, 0, .06, -.20, .20, STEEL); v.box(-.22, .22, .06, 1.62, -.13, .13, WHITE, r=.03); v.box(-.17, .17, .98, 1.48, .13, .1425, DARK); v.box(-.23, .23, .72, .76, -.14, .14, TEAL); v.g.text('EV', .19, .010, 'figb', at=(0, -.1447, 1.27), r=(90, 0, 0), m='soft', c='#8ff0b4'); v.box(-.12, .12, 1.08, 1.11, .1425, .155, 'soft #5fe08c'); v.box(-.12, .02, 1.14, 1.16, .1425, .155, CREAM); v.box(-.05, .05, .56, .70, .13, .20, BLK); v.tube([(0, .58, .18), (.16, .30, .24), (.30, .42, .16), (.24, .90, .06)], .018, BLK)


@thing('pay_station', cell=.0125, far='half', third=1)
def pay(v):
    """where a guest pays for the hours"""
    v.box(-.34, .34, 0, .06, -.24, .24, IRON); v.box(-.30, .30, .06, 1.72, -.18, .18, YEL, r=.02); v.box(-.32, .32, 1.72, 2.02, -.20, .20, DARK); q = v.g.text('Pay here', .125, .010, 'figb', at=(0, -.2022, 1.85), r=(90, 0, 0), m='soft', c='#fff0cf'); v.box(-.24, .24, 1.14, 1.58, .18, .1925, DARK); v.g.text('$48', .20, .010, 'figb', at=(0, -.1947, 1.38), r=(90, 0, 0), m='soft', c='#ffb648'); v.box(-.18, .18, 1.22, 1.24, .1925, .205, CREAM)
    for i in range(3): [v.box(-.22 + .085 * j, -.16 + .085 * j, .82 + .085 * i, .88 + .085 * i, .18, .1925, STEEL) for j in range(3)]
    v.box(.08, .22, .98, 1.02, .18, .20, BLK); v.box(.10, .20, .84, .92, .18, .1925, 'soft #5fe08c'); v.box(-.20, .20, .40, .56, .18, .20, IRON); v.box(-.16, .16, .44, .52, .20, .2125, BLK)


@thing('ramp_gate', cell=.0125, far='half')
def gate(v):
    """a barrier: a white cabinet, a striped arm to the left of it"""
    v.box(-.20, .20, 0, .05, -.20, .20, IRON); v.box(-.16, .16, .05, 1.05, -.16, .16, YEL, r=.02); v.box(-.17, .17, 1.05, 1.10, -.17, .17, DARK); v.cyl(0, .0, 1.10, 1.20, .05, c='glow #ffa040'); v.box(-2.70, .10, .86, .95, .16, .20, bands(lambda x, y, z: np.floor((x + 6) / .30) % 2, 'lacquer #f3f0e8', RED)); v.box(.10, .32, .84, .97, .15, .21, IRON); v.box(-2.70, -2.62, .86, .95, .15, .21, 'glow #ff3a24'); v.box(-.10, .10, .60, .80, .16, .1725, DARK); v.box(-.06, .06, .68, .72, .1725, .185, CREAM)


@thing('tyre_stack', cell=.0125, far='half')
def tyres(v):
    for x, z, n in ((-.36, 0, 4), (.36, .06, 3)):
        for i in range(n): d = .02 * (i % 2); v.cyl(x + d, z, .20 * i, .20 * i + .1875, .32, c=BLK, hole=.17); v.cyl(x + d, z, .20 * i + .0125, .20 * i + .175, .17, c=STEEL, hole=.13); v.cyl(x + d, z, .20 * i + .075, .20 * i + .1, .325, c='rubber #26272a')


@thing('tool_chest', cell=.0125, far='half')
def tools(v):
    """a red chest on castors, a jack before it"""
    v.box(-.42, .42, .10, .94, -.24, .24, RED, r=.015); v.box(-.43, .43, .94, .99, -.25, .25, IRON); [v.box(-.39, .39, .16 + .13 * i, .27 + .13 * i, .24, .2525, 'lacquer #d8393e') for i in range(6)]; [v.box(-.30, .30, .235 + .13 * i, .25 + .13 * i, .2525, .2775, STEEL) for i in range(6)]
    for x in (-.34, .34):
        for z in (-.18, .18): v.cyl(z, .05, x - .02, x + .02, .05, c=BLK, ax='x')
    v.box(-.30, -.05, .99, 1.09, -.10, .10, TEAL); v.box(.02, .30, .99, 1.01, -.04, .0, STEEL); v.box(.26, .34, .99, 1.02, -.07, .03, STEEL); v.box(.05, .30, .99, 1.02, .08, .12, YEL)


@thing('drive_cabinet', cell=.0125, far='half', third=1)
def drive(v):
    """a machine to sit down at and drive the boulevard"""
    B = 'lacquer #2b1b66'; M = 'lacquer #d8418e'
    v.poly([(-.62, 0), (.30, 0), (.30, .70), (.12, .90), (-.02, 1.60), (.20, 1.74), (.20, 2.06), (-.62, 2.06)], -.52, .52, B, 'x')
    for s in (-1, 1): a, b = sorted((s * .52, s * .555)); v.poly([(-.60, .05), (.28, .05), (.28, .72), (.10, .92), (-.04, 1.60), (.18, 1.74), (.18, 2.02), (-.60, 2.02)], a, b, M, 'x'); a, b = sorted((s * .555, s * .5675)); v.poly([(-.50, .20), (.18, .20), (.18, .60), (-.14, 1.00), (-.50, 1.55)], a, b, B, 'x')
    v.box(-.46, .46, 1.77, 2.03, .20, .2125, 'lacquer #180f3a'); q = v.g.text('Strip Drive', .150, .010, 'marc', at=(0, -.2147, 1.855), r=(90, 0, 0), m='soft', c='#ffd98a')
    # the picture: a road into the evening, in cubes
    def scene(x, y, z): Y = (y - .98) / .56; X = np.abs(x) / .42; return np.where(Y < .5, np.where(X < .12 + (.5 - Y) * 1.5, np.where((X < .03) & (np.floor(Y * 14) % 2 == 0), 3, 0), 1), np.where((np.hypot(x, (Y - .55) * .56) < .13), 4, np.where(Y < .55 + .16 * (np.floor((x + 1) / .07) * 7 % 4) / 3 + .05, 5, 2)))
    v.sdf(lambda x, y, z: np.abs((z - .115) + (y - .90) * .2) < .035, (-.42, .98, -.12), (.42, 1.54, .20), bands(scene, 'soft #30323e', 'soft #6a3a78', 'soft #ff7a58', 'soft #ffe9b0', 'soft #ffd060', 'soft #3a2468'))
    v.box(-.48, .48, .72, .80, .12, .40, 'lacquer #180f3a'); v.ring(.15, .018, 0, .92, .38, BLK, 'z'); v.box(-.02, .02, .80, .94, .30, .37, IRON); v.box(-.14, .14, .91, .935, .36, .39, IRON); [v.box(x, x + .05, .80, .82, .30, .35, c) for x, c in ((-.34, 'glow #ff5040'), (.29, 'glow #ffd040'))]
    v.box(-.30, .30, 0, .10, .30, 1.05, IRON); v.box(-.25, .25, .10, .40, .62, 1.02, M, r=.02); v.box(-.23, .23, .40, .50, .60, 1.02, 'leather #1c1822', r=.03); v.box(-.23, .23, .45, 1.10, .98, 1.10, 'leather #1c1822', r=.03); v.box(-.15, .15, 1.0, 1.06, .965, .98, M)


@thing('car_golden', far='half', lean=2)
def golden(v): sporty('gold #e2b257', 'gold #8a6426')(v)
