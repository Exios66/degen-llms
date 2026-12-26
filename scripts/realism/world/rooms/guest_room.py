"""Your room, 24-118: a corner of the tower with the whole boulevard in its north wall. Walnut boards, linen walls with bronze joints, raised ceilings with light behind their edges; bed, sitting corner, desk and table where the walk has them, and an open bath of pale stone behind a wall of its own."""
from modern import *

H = 3.3; X0, X1, Z0, Z1 = 7, 23, 7, 28; GLASS = 6.42; WALL, WARM = lin(0xc9bba6), (1, .83, .62)
LAMP = 'lamp_room'      # the lamps one switches on: full by night, a third by day


def build(R):
    R.world = dict(place='guest_room', bearing=8, gain=2.6, portals=[((15, 1.75, GLASS - .12), (0, 0, 1), 15.6, 3.0)]); days = {'day_' + h: dict(spp=20, less=2) for h in ('dawn', 'morning', 'noon', 'gold', 'dusk', 'night')}; R.layers = {'always': dict(spp=28), LAMP: dict(spp=28, share=[[-6, 1], [4, .7], [16, .34]]), **days}
    R.sizes = {0: (1536, 1536)}; R.white = (1.72, 1.90, 2.22); R.cell = 60; R.look = f'always+{LAMP}'; R.extra['grade'] = {'contrast': 1.12}; R.extra['city'] = dict(place='guest_room', bearing=8)
    R.volume = (7.5, 7.4, 22.5, 27.6, 1.5, [.35, 1.1, 2.0, H - .35]); R.probes = [((12, 1.7, 14), (X0, 0, GLASS), (X1, H, Z1)), ((19.4, 1.7, 23.4), (16.1, 0, 18.2), (X1, H, Z1))]; R.camera = dict(roof=H + .02, min=[X0 + .3, Z0 + 1], max=[X1 - .3, 36], walls=[X0, X1, Z1], dist=6.6, look=1.45); R.signed = ['guest_corridor']
    R.views = dict(game=((15, 2.75, 27.0), (15, 2.0, 18), 46), bed=((16.6, 2.5, 17.2), (20.6, 1.1, 11.4), 54), living=((12.2, 2.6, 19.4), (10.4, 1.5, 12), 50), bath=((19.4, 2.6, 27.6), (19.6, 1.2, 21), 60), dine=((13.2, 2.5, 27.6), (9.2, 1.2, 21), 60), window=((15, 1.7, 13), (15, 1.8, 6), 60), south=((15, 1.7, 9), (15, 1.5, 28), 60))
    rooms(R); living(R); bed(R); dining(R); bath(R)


def rooms(R):
    WN, WW, WE, WS = wall(X0, 0, Z0, 0), wall(X0, 0, Z1, 90), wall(X1, 0, Z0, -90), wall(X1, 0, Z1, 180); W, D = X1 - X0, Z1 - Z0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0
    # ── window wall: a sill of stone, bronze posts, one pane to the ceiling ──
    y0, y1 = .24, H - .02; R.add('marble_cream', join([box(X0, .215, GLASS - .05, X1, y0, Z0 + .03, .006, 'nwe')]), dens=26); R.add('plaster', quad((X0, 0, Z0), (X1, 0, Z0), (X1, .215, Z0), (X0, .215, Z0), c_=WALL), dens=18)
    n = 8; w = W / n
    for i in range(n + 1): x = X0 + w * i; R.add('bronze', box(max(X0, x - .03), y0, GLASS - .05, min(X1, x + .03), y1, GLASS + .07, .006), dens=0)
    R.add('bronze', join([box(X0, y0, GLASS - .05, X1, y0 + .05, GLASS + .07, .006), box(X0, y1 - .06, GLASS - .05, X1, y1, GLASS + .07, .006)]), dens=0); R.add('city_glass', quad((X0, y0, GLASS), (X1, y0, GLASS), (X1, y1, GLASS), (X0, y1, GLASS)), dens=0)
    R.add('plaster', join([quad((X0, 0, Z0), (X0, 0, GLASS), (X0, H, GLASS), (X0, H, Z0), c_=WALL), quad((X1, 0, GLASS), (X1, 0, Z0), (X1, H, Z0), (X1, H, GLASS), c_=WALL)]), dens=18); R.add('plaster', soffit(H, (X0, GLASS - .05, X1, Z0 + .02), (), LINEN), dens=14)
    [R.add(m, at(g, x, y0 + .001, GLASS + .20).turn(0), dens=0) for x in () for m, g in grille(1.2, .1).items()]
    # curtains: a sheer fall of cloth at either side, the heavy one before it, held back
    for s in (-1, 1):
        e = X0 if s < 0 else X1; R.add('p_linen', at(drape(1.9, H - .05, 17, .035, c=cloth(lin(0xe9e3d6)), seed=5 + s), e - s * 1.55, 0, Z0 + .05), dens=22); R.add('p_velvet', at(drape(1.25, H - .05, 9, .06, (1.02, .5), s, cloth(lin(0x9c8763)), 9 + s), e - s * .66, 0, Z0 + .13), dens=26); R.add('goldleaf', tieback(e - s * .34, 1.03, .60).move(0, 0, Z0 + .13), dens=0)
    R.add('plaster', join([box(X0, H - .16, Z0 + .34, X1, H, Z0 + .37, 0, 'nwet' if False else 'wet', LINEN)]), dens=18)      # the board that hides the rail
    # ── walls: linen in fields with bronze joints, a skirting of walnut ──
    def linen(basis, a, b, seed=0, hi=H, c=WALL):
        o, U, V, N = basis; k = max(1, round((b - a) / 1.5)); w = (b - a) / k; R.add('p_linen', join([quad(o + U * (a + w * i + .004) + V * .13, o + U * (a + w * (i + 1) - .004) + V * .13, o + U * (a + w * (i + 1) - .004) + V * hi, o + U * (a + w * i + .004) + V * hi, 1, 2, cloth(c)) for i in range(k)]).plane(U, V), dens=20)
        for i in range(1, k): p = a + w * i; R.add('brass', join([quad(*[o + U * u + V * v + N * .001 for u, v in ((p - .004, .13), (p + .004, .13), (p + .004, hi), (p - .004, hi))])]), dens=0)
        q = [(o + U * b)[[0, 2]], (o + U * a)[[0, 2]]]; R.add('p_wood', sweep([(0, .13), (.012, .13), (.014, .125), (.014, 0)], q, False, c=WOOD(EBONY)), dens=18)
    linen(WW, 0, D); linen(WE, 0, 11); R.add('plaster', soffit(H, (X0, Z0, X1, Z1), FIELDS, LINEN), dens=16)
    # behind the table: a wall of walnut staves
    # south wall with the hall of the door
    R.add('p_linen', sheet(WS, W, H, [(X1 - 17, 0, X1 - 14, 2.6)], cloth(WALL)), dens=10); R.add('plaster', join([sheet(wall(14, 0, 29, 90), 1, 2.6, (), WALL), sheet(wall(17, 0, 28, -90), 1, 2.6, (), WALL), sheet(wall(17, 0, 29, 180), 3, 2.6, (), WALL), soffit(2.6, (14, 28, 17, 29))]), dens=10); lay(R, room_door(), 16, 15.5, .042, 28.99, 180); down(R, 15.5, 2.59, 28.5, 3)
    # ── ceilings ──
    for i, q in enumerate(FIELDS): cove(R, *q, H, power=1.0 if i < 3 else .8, color=(1, .81, .60) if i < 3 else (1, .88, .74))
    # ── floors ──
    g = ground(P := plan('guest_room')).difference(sh.box(0, 0, 40, Z0)); stone = sh.box(16, 18, 23, 28); wood = g.difference(stone); R.add('floor_wood', boards(poly(wood), .185, 2.0, 5).tint(WOOD(lin(0x7d6654), .86)), dens=22); inner = sh.box(16.34, 18.5, 22.66, 27.66); R.add('marble_brown', slabs(poly(stone.difference(inner).intersection(g)), 1.1, 0, 7, vary=.07), dens=22); R.add('marble_cream', slabs(poly(inner), .8, 0, 8, origin=(16.34, 18.5), vary=.05).tint((1.0, 1.02, 1.06)), dens=22); R.add('brass', slabs(sh.box(15.985, 19.0, 16.0, 28), None, None, 9, 0, y=.002), dens=0); R.add('floor_wood', floor(X0, Z0, X1, 29, -.003, (.25, .2, .17)), dens=0)
    # lamps in the plain parts of the ceiling
    for x, z in ((15.3, 9.4), (15.3, 13.2), (15.3, 17.2), (15.3, 21), (15.3, 25)): down(R, x, H, z, 5.0, 74)
    for z in (9.2, 11.9): down(R, 7.55, H, z, 3.4, 58)


FIELDS = [(8.1, 8.6, 14.1, 16.6), (16.7, 8.6, 22.0, 16.6), (8.1, 19.6, 14.1, 26.4), (17.2, 20.3, 22.0, 26.8)]


def put(R, name, *spots, cut=None, **k):
    R.thing(name, **k, **({} if cut is None else {'cut': cut}))
    for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)


def carpet(R, x, z, w, d, field, band, line, seed=0): R.add('carpet_cut', at(strokes(w, d, field, band, line, seed), x, 0, z), dens=26)


def strokes(w, d, field, band, line, seed=0, y=.014):
    """a hand-knotted rug of today: a plain ground with long soft strokes in two tones, a narrow edge"""
    g = np.random.default_rng(seed); core = sh.box(-w / 2 + .07, -d / 2 + .07, w / 2 - .07, d / 2 - .07); rim = sh.box(-w / 2, -d / 2, w / 2, d / 2).difference(core); A, B_ = [], []
    for i in range(int(w * d * 1.5)):
        x, z = (g.random(2) - .5) * (w, d); L = .5 + 1.3 * g.random(); a = math.radians(-24 + 10 * g.standard_normal()); p = [(x + math.cos(a) * t * L + .05 * math.sin(4 * t + i), z + math.sin(a) * t * L) for t in np.linspace(-.5, .5, 6)]; (A if i % 3 else B_).append(sh.LineString(p).buffer(.012 + .035 * g.random(), cap_style='round', quad_segs=2))
    a = sh.unary_union(A).intersection(core).simplify(.004); b = sh.unary_union(B_).intersection(core).difference(a).simplify(.004); one = lambda q, t, i: slabs(poly(q), None, None, i, 0, vary=0, y=y).tint(t); return join([one(rim, line, 1), one(core.difference(a).difference(b), field, 2), one(a, band, 3), one(b, line, 4), sweep([(0, y), (.007, .007), (.007, 0)], rect(-w / 2, -d / 2, w / 2, d / 2), True, c=line)])


def living(R):
    carpet(R, 10, 12, 5.4, 4.8, lin(0x55606a), lin(0x3c4854), lin(0x8a7a62), 3)
    # the television on its long low cupboard, its back to the town
    lay(R, cabinet(3.7, .56, .5, 5), 30, 9.8, 0, 9.42); R.thing('tv_wall'); R.put('tv_wall', 9.8, 9.60, 0, 1.18, 1.16); lay(R, {'p_dark': join([box(-.86, -.51, -.03, .86, .51, 0, .004, c=(.12, .12, .13)), box(-.05, -.62, -.02, .05, -.4, .02, .003, c=(.12, .12, .13)), box(-.28, -.602, -.10, .28, -.590, .14, .003, c=(.12, .12, .13))])}, 20, 9.8, 1.16, 9.60)
    put(R, 'orchid_bowl', (11.25, 9.66, 0, .85, .56)); lay(R, {'p_paint': join([box(-.13 + .035 * i, 0, -.09, -.10 + .035 * i, .2 + .03 * (i % 2), .07, .002, 'b', c) for i, c in enumerate((lin(0x7a2530), lin(0x23555e), lin(0xb08a45), lin(0x3a3a44)))])}, 0, 8.35, .56, 9.66)
    # minibar
    lay(R, cabinet(.96, .95, .56, 1), 30, 12.5, 0, 9.32); cold(R, 12.5, 9.885); put(R, 'drinks_tray', (12.28, 9.62, 20, .9, .95)); [put(R, b, (x, z, r, 1, .95)) for b, x, z, r in (('bottle_1', 12.62, 9.5, 0), ('bottle_2', 12.74, 9.55, 30), ('bottle_4', 12.86, 9.48, 60))]
    put(R, 'sofa_2', (10, 14.2, 180), tint=(.42, .62, .86), only=('p_linen',)); put(R, 'lounge_chair', (7.95, 12.0, 78), (12.35, 12.35, -78), (16.6, 13.75, 200), (12.6, 26.6, -150)); put(R, 'coffee_table_round', (10, 12.3, 0, 1.1)); morning_after(R, 10, 12.3, .465)
    put(R, 'telescope', (16.9, 8.4, 180)); put(R, 'kentia', (13.1, 16.0, 20, .82), model='kentia_brass'); put(R, 'writing_desk', (15.5, 12.45, 0, 1.1)); bill(R, 15.2, 12.62, .835); carpet(R, 15.4, 13.0, 3.3, 2.7, lin(0x6b5a48), lin(0x57483a), lin(0xa08a68), 8)
    put(R, 'side_table', (7.55, 13.4)); put(R, 'candle_trio', (7.55, 13.4, 0, .8, .55)); R.lamp('point', at=(7.55, .86, 13.4), power=.03, radius=.03, color=(1, .6, .28))
    put(R, 'painting_1', (7.02, 14.6, 90, 1.15, 1.65)); lay(R, picture_lamp(.5), 0, 7.02, 2.33, 14.6, 90); R.lamp('area', at=(7.17, 2.44, 14.6), to=(-.18, -1, 0), power=.8, size=(.05, .5), color=WARM); reading(R, 7.6, 15.9)


def reading(R, x, z, r=0): put(R, 'floor_lamp', (x, z, r), lamp=LAMP); R.lamp('point', layer=LAMP, at=(x, 1.44, z), power=.75, radius=.12, color=WARM); R.lamp('spot', layer=LAMP, at=(x, 1.62, z), to=(0, 1, 0), power=1.2, angle=110, radius=.1, color=WARM)


def cold(R, x, z):
    """the fridge: a glass front, light inside, bottles and a small box with two rings in it"""
    w, h = .84, .74; b = {}; put_ = lambda m, *g: b.setdefault(m, []).extend(g); put_('p_plain', quad((-w / 2, .13, -.36), (w / 2, .13, -.36), (w / 2, .13 + h, -.36), (-w / 2, .13 + h, -.36), c_=(.75, .78, .8)))
    lay(R, {'p_soft': quad((-w / 2, .13, .002), (w / 2, .13, .002), (w / 2, .13 + h, .002), (-w / 2, .13 + h, .002), c_=(.30, .37, .40))}, 0, x, 0, z); lay(R, {'p_steel': join([panel(wall(-w / 2, 0, .001, 0), 0, .13, w, .13 + h, (1, 1, 1), k=.4), tube([(w / 2 - .07, .35, .03), (w / 2 - .07, .68, .03)], .008, 7), box(-w / 2 + .02, .36, .004, w / 2 - .02, .368, .02), box(-w / 2 + .02, .60, .004, w / 2 - .02, .608, .02)])}, 0, x, 0, z)
    c = [(.55, .06, .04), (.7, .42, .08), (.08, .32, .12), (.05, .2, .42), (.75, .7, .6), (.25, .08, .35)]; g = []
    for j, y in enumerate((.368, .608)):
        for i in range(8): u = -w / 2 + .09 + i * .095; hh = .13 + .05 * ((i * 5 + j * 3) % 3) / 2; g.append(lathe([(.026, 0), (.026, hh * .6), (.011, hh * .8), (.011, hh)], 9, c[(i * 2 + j * 3) % 6]).move(u, y, .02)) if not (j == 0 and i in (3, 4)) else None
    g.append(box(-.06, .368, .012, .06, .42, .035, .006, 'n', (.28, .03, .08))); g += [lathe([(.026, 0), (.026, .09)], 9, c[i % 6]).move(-w / 2 + .10 + i * .068, .13, .02) for i in range(10)]
    lay(R, {'p_gloss': join(g), 'brass': join([tube([(s * .018 + .014 * math.cos(t), .445 + .014 * math.sin(t), .034) for t in np.linspace(0, 2 * math.pi, 14)], .0028, 5) for s in (-1, 1)])}, 0, x, 0, z); R.lamp('area', at=(x, .52, z + .05), to=(0, -.1, 1), power=.35, size=(.7, .6), color=(.82, .95, 1))


def morning_after(R, x, z, y):
    """what is left on the table: a slice in its box, a hand of cards, some chips, two glasses"""
    lay(R, {'p_paint': join([box(-.19, 0, -.19, .19, .03, .19, .002, 'b', lin(0xd8c9a8)), box(-.19, 0, 0, .19, .34, .012, .002, '', lin(0xcbb892)).turn(-14, 'x').move(0, .03, -.19)]), 'p_plain': join([Geo([(-.06, .036, .12), (.07, .036, .13), (.02, .036, -.10)], [(0, 1, 2)], c=lin(0xd98a2e)), tube([(-.065, .04, .125), (.075, .04, .135)], .012, 6, c=lin(0xb87434)), *[at(disc(.013, 8, c=lin(0xa32a1c)), a, .038, b) for a, b in ((0, .07), (.03, .02), (.0, -.03))]])}, 0, x - .2, y, z - .1, 16)
    put(R, 'card_hand', (x + .16, z + .22, 30, 1.1, y + .004), (x + .30, z + .10, 75, 1.1, y + .004), (x - .05, z + .30, -20, 1.1, y + .004)); put(R, 'chip_stacks', (x + .25, z - .12, 20, 1, y)); put(R, 'glass_tumblers', (x + .02, z + .02, 40, .6, y)); put(R, 'wine_glass', (x - .02, z - .34, 0, 1, y), (x + .33, z - .27, 0, 1, y))


def bill(R, x, z, y): lay(R, {'p_paint': join([box(-.055, 0, -.12, .055, .0015, .12, 0, 'b', (.86, .84, .80)), *[box(-.04, .0016, -.10 + .018 * i, .02 + .02 * (i % 2), .0018, -.097 + .018 * i, 0, 'b', (.1, .1, .12)) for i in range(11)]])}, 0, x, y, z, 12)


def bed(R):
    z0 = 11.9; carpet(R, 19.75, 11.9, 3.6, 5.2, lin(0x8c8375), lin(0x776d5f), lin(0xb7ab96), 12)
    # wall behind the bed: walnut with upholstered fields, light behind its upper edge
    b = {}; B = wall(X1, 0, z0 - 2.6, -90); R.add('p_wood', join([box(X1 - .05, 0, z0 - 2.6, X1, 1.72, z0 + 2.6, .004, 'e', WOOD(WALNUT))]), dens=26); n = 7; w = 5.0 / n; R.add('p_boucle', join([at(pad(w - .012, .52, .05, cloth(lin(0xb19c7e))), X1 - .05, .77 + .56 * j, z0 - 2.5 + w * (i + .5), -90) for i in range(n) for j in range(2)]), dens=30); R.add('brass', box(X1 - .056, 1.72, z0 - 2.6, X1 - .05, 1.728, z0 + 2.6), dens=0); R.lamp('area', at=(X1 - .03, 1.76, z0), to=(.0, 1, .0), power=1.0, size=(.03, 5.0), color=WARM)
    put(R, 'bed_king', (21.82, z0, -90)); put(R, 'nightstand', (22.68, z0 - 1.55, -90), (22.68, z0 + 1.55, -90), lamp=LAMP); [(R.lamp('point', layer=LAMP, at=(22.62, .98, z0 + s * 1.55), power=.42, radius=.09, color=WARM), R.lamp('spot', layer=LAMP, at=(22.62, 1.14, z0 + s * 1.55), to=(0, 1, 0), power=1.0, angle=105, radius=.08, color=WARM)) for s in (-1, 1)]
    # the bench at its foot, with yesterday's jacket
    lay(R, {'p_velvet': join([box(-.72, .32, -.21, .72, .47, .21, .045, c=cloth(lin(0x2f5a5e)))]), 'p_wood': box(-.70, .27, -.19, .70, .325, .19, .004, '', WOOD(WALNUT)), 'brass': join([tube([(x, 0, z), (x * .97, .28, z * .9)], [.010, .014], 8) for x in (-.64, .64) for z in (-.15, .15)])}, 30, 20.28, 0, z0, 90)
    suitcase(R, 19.9, 15.1, -18); put(R, 'painting_2', (22.98, 15.6, -90, 1.15, 1.65)); lay(R, picture_lamp(.5), 0, 22.98, 2.33, 15.6, -90); R.lamp('area', at=(22.83, 2.44, 15.6), to=(.18, -1, 0), power=.8, size=(.05, .5), color=WARM)
    for x, z in ((18.0, 10.0), (18.0, 14.8)): down(R, x, H + .24, z, 2.6, 62)


def suitcase(R, x, z, r):
    """a hard case on a stand of straps, open, full of shirts"""
    c = lin(0x2f4a5c); lay(R, {'p_gloss': join([box(-.40, .46, -.27, .40, .60, .27, .035, 't', c), box(-.40, 0, 0, .40, .54, .09, .035, '', c).turn(-12, 'x').move(0, .60, -.30)]), 'p_wood': join([tube([(s * .30, 0, a), (s * .30, .46, -a)], .014, 6, c=WOOD(WALNUT)) for s in (-1, 1) for a in (-.24, .24)]), 'p_dark': join([box(-.36, .58, -.23, .36, .585, .23, 0, 'b', (.10, .10, .11)), quad((-.35, .63, -.19), (.35, .63, -.19), (.35, 1.08, -.30), (-.35, 1.08, -.30), c_=(.16, .15, .15))])}, 26, x, 0, z, r)
    g = [folded(.21, .30, .08, 3, k).move(-.24 + .24 * (i % 3), .585, -.10 + .22 * (i // 3)) for i, k in enumerate((lin(0xe8e6e0), lin(0x9fb6c8), lin(0xe0d2c0), lin(0xc7d3cf), lin(0xf0eeea), lin(0xb78a8a)))]; lay(R, {'p_linen': join(g)}, 26, x, 0, z, r)


def dining(R):
    carpet(R, 10.8, 22.8, 4.7, 4.3, lin(0x7b4a38), lin(0x65392b), lin(0xb0896a), 21); put(R, 'dining_table', (10.8, 22.8)); put(R, 'dining_chair', *[(10.8 + .92 * math.sin(a), 22.8 + .92 * math.cos(a), math.degrees(a) + 180) for a in (math.radians(q) for q in (0, 90, 180, 270))])
    b = wall(X0, 0, 25.2, 90); R.add('p_wood', at(reeds(5.0, 2.62)['p_wood'], X0 + .004, .13, 23.0, 90), dens=22); R.add('brass', join([box(X0, 2.75, 20.5, X0 + .03, 2.765, 25.5), box(X0, .13, 20.488, X0 + .03, 2.765, 20.5), box(X0, .13, 25.5, X0 + .03, 2.765, 25.512)]), dens=0); R.lamp('area', at=(X0 + .10, H - .03, 23), to=(-.25, -1, 0), power=1.7, size=(.04, 4.8), color=WARM)
    for i, (x, z, y) in enumerate(((10.35, 23.1, 1.92), (10.95, 22.4, 2.08), (11.3, 23.05, 1.80))): lay(R, shade(.17, .17, .26), 0, x, y, z, lamp=LAMP); R.add('p_dark', tube([(x, y + .26, z), (x, H + .24, z)], .004, 5, c=(.1, .1, .1)), dens=0); R.lamp('point', layer=LAMP, at=(x, y - .03, z), power=.55, radius=.12, color=WARM); R.lamp('spot', layer=LAMP, at=(x, y + .30, z), to=(0, 1, 0), power=.6, angle=110, radius=.1, color=WARM)
    room_service(R, 11.8, 18.4); wardrobe(R); put(R, 'balloon_bunch', (13, 20.9)); put(R, 'suitcase_trolley', (7.6, 20.35, 80)); put(R, 'suitcase_leather', (7.62, 20.9, 95)); reading(R, 7.7, 25.75); put(R, 'potted_monstera', (8.4, 27.2, 40, 1.1)); put(R, 'side_table', (13.3, 27.2))


def room_service(R, x, z):
    """a trolley under a white cloth: domes of polished steel, a rose, a pot of coffee"""
    lay(R, {'p_linen': join([floor(-.5, -.32, .5, .32, .80, cloth(lin(0xf2efe8))), *[at(drape(L, .60, round(L / .11), .012, None, 1, cloth(lin(0xf2efe8)), 3 + i, .0), math.sin(math.radians(90 * i)) * o, .20, math.cos(math.radians(90 * i)) * o, 90 * i) for i, (L, o) in enumerate(((1.0, .305), (.64, .485), (1.0, .305), (.64, .485)))]]), 'p_steel': join([tube([(a * .42, .05, b * .25), (a * .42, .3, b * .25)], .012, 6) for a in (-1, 1) for b in (-1, 1)]), 'p_rubber': join([at(lathe([(.0, -.012), (.045, -.012), (.045, .012), (0, .012)], 14, (.05, .05, .05)).turn(90, 'z'), a * .42, .045, b * .25) for a in (-1, 1) for b in (-1, 1)])}, 28, x, 0, z)
    dome = [(.135, 0), (.135, .012), (.125, .02), (.118, .06), (.085, .10), (.03, .122), (.012, .125), (.012, .137), (.018, .148), (.012, .16), (0, .163)]; lay(R, {'p_chrome': join([at(lathe(dome, 30, smooth=60), a, .802, b) for a, b in ((-.28, .02), (.05, -.08))] + [at(lathe([(.05, 0), (.062, .05), (.05, .12), (.03, .15), (.034, .17), (.0, .185)], 20), .32, .802, .08), tube([(.36, .85, .08), (.41, .90, .08), (.42, .95, .08)], [.012, .009, .007], 7)]), 'p_porcelain': join([at(lathe([(.03, 0), (.075, .006), (.078, .01), (0, .008)], 20), .2, .802, .18), at(lathe([(.022, 0), (.036, .03), (.038, .055), (.034, .054), (.0, .012)], 16), .2, .81, .18), at(lathe([(.018, 0), (.028, .05), (.014, .1), (.017, .13), (.012, .128), (0, .1)], 14), -.05, .802, .2)])}, 0, x, 0, z)
    lay(R, {'p_plain': join([tube([(-.05, .9, .2), (-.045, 1.06, .205)], .0025, 5, c=lin(0x2f5a2c)), at(ball(.022, 8, (1, 1.15, 1), lin(0x9a1420)), -.045, 1.075, .205)])}, 0, x, 0, z)


def wardrobe(R):
    """two metres of walnut along the west wall; one door stands open on robes, a suit and the safe"""
    x, z = X0, 18.2; w, h, d = 2.0, 2.5, .62; c = WOOD(WALNUT); g = [box(-w / 2, 0, 0, -w / 2 + .03, h, d, .002, 'nb', c), box(w / 2 - .03, 0, 0, w / 2, h, d, .002, 'nb', c), box(-w / 2 + .03, h - .03, 0, w / 2 - .03, h, d, 0, 'nwe', c), box(-w / 2 + .03, .05, 0, w / 2 - .03, .08, d - .02, 0, 'nweb', c), quad((-w / 2 + .03, .08, .004), (w / 2 - .03, .08, .004), (w / 2 - .03, h - .03, .004), (-w / 2 + .03, h - .03, .004), c_=tuple(np.multiply(c, .8))), box(-w / 2 + .03, 0, d - .06, w / 2 - .03, .05, d - .05, 0, 'nweb', c), box(-.335, .08, 0, -.32, h - .03, d - .03, 0, 'nb', c)]
    g += [box(-w / 2, .055, d, -.335, h - .004, d + .02, .002, 'n', c), box(.34, .055, d, w / 2, h - .004, d + .02, .002, 'n', c), box(0, .055, 0, .66, h - .004, .02, .002, '', c).turn(-100).move(-.33, 0, d + .02)]
    lay(R, {'p_wood': join(g), 'p_steel': tube([(-.32, 2.18, .32), (w / 2 - .03, 2.18, .32)], .013, 8), 'brass': join([box(-.42, .95, d + .02, -.40, 1.35, d + .045, .003), box(.40, .95, d + .02, .42, 1.35, d + .045, .003)]), 'p_dark': join([box(-.26, .08, .1, .16, .34, .5, .008, '', (.16, .16, .17)), box(-.2, .14, .5, .02, .28, .505, 0, 'n', (.06, .06, .07))])}, 26, x, 0, z, 90)
    for i, (u, col) in enumerate(((-.18, (1, 1, 1)), (-.02, (.96, .95, .92)))): lay(R, {m: at(q, 0, 0, 0, 62) for m, q in robe(cloth(lin(0xeae6dc)), 1.12, .46, i).items()}, 26, *at_(x, z, 90, u, .30, 2.13))
    for i, (u, col) in enumerate(((.16, lin(0x1f2733)), (.24, lin(0xe6e2da)))): lay(R, {'p_linen': join([at(pad(.44, .74, .07, cloth(col)), 0, -.42, 0, 70), at(pad(.44, .74, .07, cloth(col)), 0, -.42, 0, 250)])}, 24, *at_(x, z, 90, u, .30, 2.12))
    R.lamp('area', at=(X0 + .34, h - .05, z - .0), power=.9, size=(.05, 1.2), color=WARM); down(R, 8.6, H, z, 3.2, 60)


def at_(x, z, r, u, out, y): a = math.radians(r); return x + math.cos(a) * u + math.sin(a) * out, y, z - math.sin(a) * u + math.cos(a) * out


def bath(R):
    WHITE_ = (.93, .92, .90); z = 18.24; B = wall(16, 0, z, 0); E = wall(X1, 0, 18, -90); stone = lambda b, w, h, holes=(), s=1, **k: R.add('marble_white', clad(b, w, h, 1.2, 1.65, holes, s, .04, c=WHITE_, **k), dens=22)
    # the wall between bed and bath: linen to the north, stone to the south, open at its east end
    stone(B, 6, H, s=31); R.add('p_linen', sheet(wall(22, 0, 18.0, 180), 6, H, (), cloth(WALL)), dens=18); R.add('marble_white', join([sheet(wall(22, 0, z, 90), z - 18, H, (), WHITE_), sheet(wall(16, 0, 18, -90), z - 18, H, (), WHITE_)]), dens=18); R.add('p_wood', sweep([(0, .13), (.012, .13), (.014, 0)], [(16, 18), (22, 18)], False, c=WOOD(EBONY)), dens=0)
    stone(E, 10, H, s=33); put(R, 'painting_3', (17.6, 17.985, 180, 1.0, 1.6)); R.add('bronze', join([box(22, 0, 17.99, 22.02, 2.6, z + .01), box(22.98, 0, 17.99, 23, 2.6, z + .01), box(22, 2.6, 17.99, 23, 2.62, z + .01)]), dens=0); R.add('plaster', join([sheet((V3(22, 2.62, z), V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)), 1, H - 2.62, (), LINEN), sheet((V3(23, 2.62, 18), V3(-1, 0, 0), V3(0, 1, 0), V3(0, 0, -1)), 1, H - 2.62, (), LINEN)]), dens=18)
    # vanity: a slab of stone on walnut, two bowls, a mirror with light behind it
    x, y = 19.5, .86; lay(R, {m: g for m, g in cabinet(4.2, .52, .52, 6, legs=.0, top='p_wood', topc=WOOD(WALNUT)).items()}, 28, x, .22, z); lay(R, {'marble_cream': box(-2.14, .74, 0, 2.14, y, .58, .006, 'n', (1.02, 1.03, 1.05)), 'marble_white': box(-2.14, y, 0, 2.14, y + .10, .02, .003, 'nb', WHITE_)}, 30, x, 0, z)
    M = (3.7, 1.25); R.add('p_chrome', quad((x - M[0] / 2, 1.18, z + .05), (x + M[0] / 2, 1.18, z + .05), (x + M[0] / 2, 1.18 + M[1], z + .05), (x - M[0] / 2, 1.18 + M[1], z + .05), c_=(.86, .88, .88)), dens=0); R.add('bronze', sweep([(0, 0), (0, .055), (.018, .055), (.018, .046)], rect(x - M[0] / 2, 1.18, x + M[0] / 2, 1.18 + M[1]), True, wall(0, 0, z, 0)), dens=0)
    for a, b, to, s in ((x, 1.18 + M[1] + .02, (0, 1, -.35), (M[0], .03)), (x, 1.16, (0, -1, -.35), (M[0], .03))): R.lamp('area', at=(a, b, z + .03), to=to, power=1.5, size=s, color=(1, .87, .70))
    for s in (-1, 1): lay(R, basin(), 0, x + s * 1.05, y, z + .29); lay(R, mixer(), 0, x + s * 1.05, y, z + .075); down(R, x + s * 1.05, H, z + .62, 4.0, 58, (1, .92, .80))
    lay(R, {'p_boucle': join([folded(.30, .20, .13, 4, cloth(lin(0xf4f1ea))).move(0, 0, 0), *[tube([(.32 + .09 * i, .045, -.11), (.32 + .09 * i, .045, .11)], .042, 12, c=cloth(lin(0xf4f1ea))) for i in range(3)]]), 'p_dark': box(.24, 0, -.13, .56, .006, .13, .002, '', (.3, .28, .26))}, 28, x - .2, y, z + .30); lay(R, {'p_glass': join([at(lathe([(.03, 0), (.03, .11), (.012, .125), (.012, .15)], 14, (.75, .62, .35)), i * .08, 0, 0) for i in range(3)]), 'p_plain': join([at(lathe([(.014, .0), (.014, .03), (0, .03)], 10, (.05, .05, .05)), i * .08, .15, 0) for i in range(3)])}, 0, x - .75, y, z + .30); put(R, 'orchid_bowl', (x + 1.82, z + .30, 0, .72, y))
    # reeded glass between the bath and the way in, bamboo before it
    for a, b in ((20.0, 21.0), (22.0, 26.0)):
        n = round((b - a) / .055); g = grid(lambda u, v: (16.12 + .012 * abs(math.sin(math.pi * n * u)), .12 + 2.38 * v, b - (b - a) * u), n * 4, 1); R.add('glass', g, dens=0); R.add('bronze', join([box(16.07, 0, a, 16.17, .12, b, .004), box(16.09, 2.5, a, 16.15, 2.54, b, .003), box(16.09, .12, a, 16.15, 2.5, a + .04, .003), box(16.09, .12, b - .04, 16.15, 2.5, b, .003)]), dens=0)
    put(R, 'bamboo_pot', *[(16.55, q, 90, .80) for q in (20.6, 22.9, 25.2)])
    # the bath, its tap, the duck; the shower in the corner; robes, candles, lanterns
    lay(R, tub(1.8, .84, .58), 34, 18.7, 0, 22.6); R.add('p_dglass', Geo([(18.7 + .74 * math.copysign(abs(math.cos(t)) ** .82, math.cos(t)), .42, 22.6 - .305 * math.copysign(abs(math.sin(t)) ** .82, math.sin(t))) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)], [tuple(range(40))], c=(.42, .58, .56)), dens=0); lay(R, duck(1.25), 0, 18.95, .425, 22.68, 35)
    lay(R, {'p_chrome': join([tube([(0, 0, 0), (0, .92, 0), (0, .98, .03), (0, 1.0, .09), (0, .97, .22), (0, .93, .24)], .016, 10), lathe([(.06, 0), (.06, .01), (.02, .016)], 18), tube([(0, .8, 0), (.1, .8, 0), (.1, .74, .05)], .010, 8)])}, 0, 18.7, 0, 22.02); lay(R, shower(1.5, 1.5), 28, 22.25, 0, 20.9); R.add('marble_white', clad(wall(21.5, 0, 20.88, 0), 1.5, 2.35, .75, 1.17, (), 35, .04, c=(.80, .78, .74)), dens=22); R.add('marble_white', join([sheet(wall(23, 0, 20.88, 180), 1.5, 2.35, (), WHITE_), sheet(wall(21.5, 0, 20.78, -90), .10, 2.35, (), WHITE_), floor(21.5, 20.78, 23, 20.88, 2.35, WHITE_)]).move(0, 0, -.0), dens=18)
    down(R, 22.3, H, 21.6, 4.6, 54, (1, .93, .82)); down(R, 18.7, H + .24, 22.6, 5.0, 46, (1, .90, .76)); down(R, 19.6, H + .24, 24.6, 3.0, 60, (1, .9, .78)); down(R, 22.5, H, 25.6, 3.0, 60, (1, .9, .78))
    lay(R, {'p_wood': box(-.8, 1.72, 0, .8, 1.84, .025, .003, 'n', WOOD(WALNUT)), 'brass': join([tube([(u, 1.78, .02), (u, 1.78, .08), (u, 1.80, .095)], .008, 6) for u in (-.6, -.2, .2, .6)])}, 24, 22.985, 0, 24.6, -90); [lay(R, robe(cloth(lin(0xf1ede4)), 1.18, .5, 3 + i), 30, 22.93, 1.76, 24.6 + u, -90) for i, u in enumerate((-.6, .2))]; lay(R, {'p_boucle': at(drape(.42, .8, 5, .02, c=cloth(lin(0x8fa8a2)), seed=4), 0, -.8, 0)}, 26, 22.93, 1.76, 25.2, -90)
    R.add('carpet_cut', at(rug(1.6, .8, lin(0xe6e0d4), lin(0xd2cabb), lin(0xbdb4a2)), 18.7, 0, 23.75), dens=28)
    put(R, 'candle_trio', (21.1, 24.0, 0, 1.1), (20.85, 24.2, 50, .8)); R.lamp('point', at=(21.1, .34, 24.0), power=.05, radius=.04, color=(1, .58, .26)); [(lay(R, candle_box(h, w), 0, a, 0, b, 20), R.lamp('point', at=(a, h * .62, b), power=.05, radius=.03, color=(1, .6, .28))) for a, b, h, w in ((20.6, 26.4, .5, .24), (20.95, 26.55, .34, .18), (16.45, 18.75, .5, .24))]
    put(R, 'orchid_bowl', (21.9, 27.1, 40, 1.0), (17.6, 27.1, 0, 1.0))
    # globes over the bath
    for a, y_, r in ((18.95, 2.32, .13), (19.4, 2.08, .16), (19.85, 2.42, .11)): lay(R, {'p_soft': ball(r, 12, c=(1.35, 1.1, .82)), 'brass': lathe([(.03, r - .01), (.03, r + .03), (.0, r + .035)], 12)}, 0, a, y_, 21.6, lamp=LAMP); R.add('p_dark', tube([(a, y_ + r, 21.6), (a, H + .24, 21.6)], .003, 5, c=(.1, .1, .1)), dens=0); R.lamp('point', layer=LAMP, at=(a, y_, 21.6), power=.42, radius=r, color=(1, .88, .70))
