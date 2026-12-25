"""The boulevard before the black pyramid: an avenue of ram-headed sphinxes between limestone courts, the great sphinx, the obelisk in its basin, the pylon gate of the hotel, desert gardens; the pyramid itself stands in the picture of the town."""
from boulevard import *
import egypt as eg
from egypt import LIME, OCHRE, RUST, BLUE, GREEN_, INK

NEAR = [(8.4, 11.5), (12.4, 11.5), (17.6, 11.5), (22, 11.5), (3.4, 18.5), (12.4, 18.5), (17.6, 18.5), (26.4, 18.5)]; BEYOND = [(-6, 11.5), (-14, 18.5), (-22, 11.5), (38, 11.5), (46, 18.5), (54, 11.5)]
SANDY = (1.22, 1.02, .78)


def build(R):
    R.world = dict(place='strip_luxor', bearing=225, gain=1.0); R.look = 'day_noon'; R.volume = (0, 0, 30, 32, 2.0, [.4, 1.4, 3.2, 6.0]); R.sizes = {0: (2048, 2048)}; R.cell = 70; R.few = 34000; R.layers = {k: dict(v) for k, v in LAYERS.items()}
    R.probes = [((15, 2.4, 9.0), (-40, 0, -14), (70, 40, 60)), ((15, 2.4, 22), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True}; R.signed = ['strip_sidewalk', 'strip_excalibur', 'luxor_atrium']; R.keep = ['stripTraffic', 'jetliner', 'birdFlock']; R.extra['grade'] = {'contrast': 1.14}
    R.views = dict(game=((15, 4.0, 19.5), (15, 1.7, 8), 46), south=((15, 4.0, 33), (15, 1.7, 21), 46), sphinx=((18.4, 1.9, 11.2), (22.6, 2.0, 4), 50), obelisk=((13.6, 1.8, 11.4), (8, 2.4, 4), 52), gate=((21, 2.0, 13), (28.5, 2.4, 8.5), 50), east=((15, 2.8, 24), (30, 2.2, 16), 54), fountain=((13, 2.2, 28), (6, .8, 21), 50), top=((15, 24, 34), (15, 0, 13), 52))
    add = adder(R); beds = [(7.4, 14.15, 12.4, 15.05), (17.8, 14.15, 22.8, 15.05)]; road(R, add, (0xb08c5c, 0xa07e50, 0xbc9868), beds); under(R, (-3.9, -4.4, 33.9, 11.95), (-3.9, 18.4, 33.9, 35.9)); put_ = putter(R)

    # ── north court: limestone laid in courses, the avenue of dark granite edged with bronze-coloured stone ──
    basin1, basin2 = B_(6.06, 4.06, 10.94, 6.94), B_(5.06, 21.06, 9.94, 24.94); avenue = B_(13.0, -4.6, 17.0, 11.84); side = B_(17.0, 7.6, 29.4, 11.4).difference(B_(17, 7.6, 20.2, 11.4)); sphinx_ = B_(20.6, 1.7, 23.8, 7.5)
    sand = sh.unary_union([B_(3.4, 3.4, 5.6, 8.4), B_(20.0, 1.0, 27.4, 7.2), B_(5.0, 1.6, 11.0, 3.1), B_(-4, -4.6, 13 - .02, 1.4), B_(17.02, -4.6, 34, 1.4)]).difference(basin1)
    court = B_(-4, 1.4, 27.6, 11.84).union(B_(27.6, 7.2, 34, 11.84)).difference(sh.unary_union([avenue, side, sand, basin1, B_(13.2, 11.3, 16.8, 11.84)])); frame = sh.unary_union([B_(-4, 11.0, 34, 11.2), B_(12.6, 1.4, 13.0, 11.84), B_(17.0, 1.4, 17.4, 11.84)]).intersection(court)
    R.add('paving', carpet_of(court.difference(frame), 0, T(0xd9c7a0, 0xcdb98f, 0xe2d2ae, 0xd2bd92), (1.2, .8), 31, .004, vary=.09), dens=26); R.add('granite', carpet_of(frame, 0, [(.80, .62, .50), (.70, .55, .45)], (.6, .4), 32, .003), dens=26)
    path(R, avenue, 13.0, 17.0, -4.6, 11.84); inner = side.buffer(-.34, join_style='mitre'); R.add('granite', carpet_of(side.difference(inner), 0, [(.42, .42, .46), (.36, .36, .40)], (.6, .34), 35, .002), dens=26); R.add('paving', carpet_of(inner, 0, T(0xb68a52, 0xa67c48, 0xc49a60), (.62, .62), 36, .003, turn=45), dens=26)
    R.add('gravel', ground(sand.difference(sphinx_), .004, SANDY), dens=16); R.add('kerb', join([sweep([(-.05, .05), (.05, .05), (.06, .04), (.06, -.02)], list(q.exterior.coords)[:-1] if True else None, True, c=(1.25, 1.12, .92)) for q in getattr(sand, 'geoms', [sand])]), dens=16)
    add(basin(6.05, 4.05, 10.95, 6.95, c=LIME)); add({m: at(g, 8.5, 0, 5.5) for m, g in eg.obelisk(6.9, .98, text='LUXOR').items()}, 30, cut=0)
    add({m: at(g, 28.1, 0, 9.5, -90) for m, g in eg.pylon(2.1, 1.5, 1.7, 5.4, 3.4, .06, 'LUXOR', k=.72).items()}, 34, cut=0); add({m: at(g, 29.0, 0, 7.15, 90) for m, g in eg.enclosure(11, 2.7, seed=5).items()}, 22, cut=0)
    d = {}; put(d, 'stucco', box(28.9, 0, 8.0, 31.4, 3.6, 8.2, 0, 'b', LIME), box(28.9, 0, 10.8, 31.4, 3.6, 11.0, 0, 'b', LIME), box(28.9, 3.4, 8.0, 31.4, 3.6, 11.0, 0, '', LIME)); put(d, 'glow_lobby', quad((31.2, 0, 8.2), (31.2, 0, 10.8), (31.2, 3.4, 10.8), (31.2, 3.4, 8.2)).flip()); d = flat(d); add({m: g for m, g in d.items()}, 10, cut=0); R.lamp('area', 'lamp_windows', at=(30.4, 3.0, 9.5), to=(-1, -.55, 0), power=9, size=(1.8, 1.4), color=(1, .74, .42))
    arch = eg.pylon(3.6, 1.0, .8, 3.7, 2.75, .06, 'MANDALAY BAY', 9, ('falcon', 'king'), .5); add({m: at(g, 15, 0, 1.42) for m, g in arch.items()}, 26, cut=0)
    for a, b, r, x, z in ((0, 16.4, 0, -4.0, -4.7), (0, 16.6, 0, 17.2, -4.7)): add({m: at(g, x, 0, z, r) for m, g in eg.enclosure(b, 1.15, .6, .06, int(z * z) + int(x), text=False).items()}, 12, cut=0)
    for x, z in ((25.8, 7.3), (25.8, 11.4)): add(dict(granite=at(sweep([(-.6, .10), (.0, .10), (.02, .08), (.02, 0)], rect(-.5, -.5, .5, .5), True, c=(.55, .52, .50)), x, 0, z, -62)), 26)
    eg_sign(R, add)

    # ── this side: court with the medallion, the fountain with the glass pyramid ──
    south = B_(-6, 18.16, 36, 36); rose = sh.Point(15, 22).buffer(3.0, quad_segs=20); way = B_(13.0, 18.7, 17.0, 30).difference(rose.buffer(.02)); beds2 = sh.unary_union([B_(4.6, 26.5, 10.6, 27.5), B_(17.9, 26.5, 22.9, 27.5)]); round_ = sh.Point(19, 23.6).buffer(.9, quad_segs=10); sand2 = sh.unary_union([B_(4.0, 20.9, 4.92, 26.0), B_(4.0, 25.08, 9.94, 26.0)]).difference(basin2); shade_ = B_(21.6, 22.2, 26.2, 26.2); warn = B_(13.2, 18.1, 16.8, 18.7)
    edge = sh.unary_union([B_(-6, 18.16, 36, 18.62), B_(12.6, 18.62, 13.0, 30), B_(17.0, 18.62, 17.4, 30)]).difference(sh.unary_union([rose, warn])); rest = south.difference(sh.unary_union([rose, way, beds2, round_, sand2, basin2, shade_, edge, warn])); near = B_(0, 18, 30, 32)
    R.add('paving', carpet_of(rest.intersection(near), 0, T(0xd9c7a0, 0xcdb98f, 0xe2d2ae, 0xd2bd92), (1.2, .8), 41, .004, vary=.09), dens=26); R.add('paving', carpet_of(rest.difference(near), 0, T(0xcfbd97, 0xc6b388), (1.6, 1.6), 43, .006), dens=6); R.add('granite', carpet_of(edge.intersection(near), 0, [(.80, .62, .50), (.70, .55, .45)], (.6, .4), 42, .003), dens=26); R.add('granite', carpet_of(edge.difference(near), 0, [(.75, .60, .48)], (1.2, .46), 42, .003), dens=5)
    path(R, way, 13.0, 17.0, 18.7, 30); R.add('paving', carpet_of(shade_, 0, T(0xb68a52, 0xa67c48, 0xc49a60), (.5, .25), 46, .003, turn=45), dens=26); R.add('gravel', ground(sand2, .004, SANDY), dens=16); medallion(R, 15, 22, 2.95)
    add(basin(5.05, 21.05, 9.95, 24.95, c=LIME)); glass_pyramid(R, add, 7.5, 23)
    for q in beds2.geoms: add(planter(*q.bounds, h=.42, t=.16, c=LIME))
    add(dict(sandstone=at(sweep([(-.24, .50), (.02, .50), (.04, .48), (.04, .42), (0, .40), (0, .06), (.03, .04), (.03, 0)], [(.86 * math.cos(t), -.86 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 29)[:-1]][::-1], True, c=LIME, smooth=50), 19, 0, 23.6), soil=at(disc(.66, 24), 19, .42, 23.6)))
    add({m: at(g, 15.5, 0, 27.9) for m, g in archway(3.4, 3.0, 'Excalibur', depth=.5, c=LIME).items()}, 16, cut=1); add({m: at(g, 18.2, 0, 25.8) for m, g in signpost(['Excalibur']).items()}, 24, cut=1); add({m: at(g, 23.4, 0, 11.5) for m, g in signpost(['Luxor'], c=lin(0x2a2218)).items()}, 24, cut=1)
    for i, x in enumerate((21.4, 22.6, 23.8)): star(R, x, 21.6)
    add(garden_wall((28.55, 27.6), (28.55, 18.7), .62, .3, 4, LIME), 14); add(garden_wall((1.45, 18.7), (1.45, 27.6), .62, .3, 4, LIME), 14); far(R, (-4, -4.6, 34, 11.84), (-6, 18.16, 36, 36), tint=(1.12, 1.0, .82))
    overpass(R, add, text='EXCALIBUR'); totem(R, add, -.4, 7.6, 30, 'LUXOR', pyramid_picture)

    # ── light ──
    lamps(R, NEAR, BEYOND)
    F = lambda x, y, z, to, p, a=70, c=(1, .80, .52): R.lamp('spot', 'lamp_floods', at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.07, color=c)
    F(20.3, .15, 9.0, (.45, .62, -1), 16, 62); F(24.4, .15, 8.6, (-.42, .62, -1), 14, 62); F(24.9, .12, 4.0, (-1, .9, -.05), 6, 90)
    for a, b in ((-1, 1), (1, 1), (-1, -1), (1, -1)): F(8.5 + 1.75 * a, .44, 5.5 + 1.05 * b, (-.62 * a, 1.9, -.40 * b), 6.5, 46, (1, .84, .60))
    for z in (3.6, 6.4, 9.2):
        for s in (-1, 1): F(15 + s * 1.75, .06, z + .6, (s * 1, .62, -.42), 1.5, 95)
    for z in (7.6, 11.4): F(26.35, .08, z, (.75, 1.3, 0), 7, 80)
    F(27.9, .1, 12.0, (0, 1.6, -.5), 4, 90); F(12.4, .1, 3.0, (-.0, 1.2, -1), 2.2, 80); F(17.6, .1, 3.0, (0, 1.2, -1), 2.2, 80)
    for x in (2.0, 5, 11.4, 18.6, 21.4, 25.6): F(x, .10, -.9, (0, .9, -1), 2.4, 120, (1, .72, .40))
    for x, z in ((5, 3.2), (26.4, 3.4), (3.6, 14.0), (26.8, 14.0), (4.4, 21.2), (27, 22.3), (19, 24.1), (30.2, 5.0)): F(x, .5 if z > 23 else .1, z, (0, 1, -.1), 7, 60, (1, .84, .6))
    for x, z, s in ((6.2, 21.6, 1), (8.8, 24.4, -1)): R.lamp('area', 'lamp_floods', at=(x, .28, z), to=(0, 1, .02), power=1.6, size=(1.2, .7), color=(.55, .85, 1))
    for x in (6.4, 10.6): R.lamp('area', 'lamp_floods', at=(x, .28, 6.5), to=(0, 1, .02), power=.9, size=(.7, .5), color=(.55, .85, 1))
    plants(R, put_)


def path(R, area, x0, x1, z0, z1):
    """the processional way: slabs of dark granite with a band of ochre lozenges down each side"""
    band = sh.unary_union([B_(x0 + .30, z0, x0 + .66, z1), B_(x1 - .66, z0, x1 - .30, z1)]).intersection(area); loz = sh.unary_union([P for x in (x0 + .48, x1 - .48) for z in np.arange(z0 + .18, z1, .36) for P in [sh.Polygon([(x - .13, z), (x, z - .15), (x + .13, z), (x, z + .15)])]]).intersection(band)
    R.add('granite', carpet_of(area.difference(band), 0, [(.46, .45, .47), (.40, .39, .42), (.52, .50, .51)], (.8, .8), 33, .0025, origin=(x0 + .66 + .1, 0)), dens=26); R.add('granite', carpet_of(band.difference(loz), 0, [(.24, .28, .38)], (1.2, .36), 34, .001), dens=26); R.add('granite', carpet_of(loz, .0, [(1.7, 1.18, .62), (1.55, 1.05, .55)], None, 35, .002), dens=26)


def medallion(R, cx, cz, r):
    """a sun disc inlaid in the way: scarab and wings in a blue field, a ring of lotus, the names round it"""
    C = lambda q: sh.Point(cx, cz).buffer(q, quad_segs=24); ring = lambda a, b: C(a).difference(C(b)); BL, GO, CR, RU, DK = (.30, .52, .92), (1.75, 1.28, .62), (2.1, 1.85, 1.45), (1.25, .52, .32), (.34, .34, .38); S = lambda q: sh.MultiPolygon([p for p in getattr(q, 'geoms', [q]) if p.geom_type == 'Polygon' and p.area > 1e-5]); lay = lambda q, t, sd, tile=None: R.add('granite', slabs(S(q), tile, None, sd, .002, (cx, cz), sheet='rose').tint(t), dens=30)
    pet = sh.unary_union([sh.Polygon([(cx + q * math.sin(a + b), cz + q * math.cos(a + b)) for q, b in ((r * .70, -.075), (r * .82, -.085), (r * .90, 0), (r * .82, .085), (r * .70, .075))]) for a in np.arange(24) * math.pi / 12]); lay(ring(r + .06, r * .97), DK, 50); lay(ring(r * .97, r * .94), GO, 51); lay(ring(r * .94, r * .68).difference(pet), CR, 52, .5)
    for i, t in enumerate((BL, RU)): lay(sh.unary_union([p for j, p in enumerate(sorted(pet.geoms, key=lambda p: math.atan2(p.centroid.x - cx, p.centroid.y - cz))) if j % 2 == i]), t, 53 + i)
    lay(ring(r * .68, r * .65), GO, 55); up = lambda q: sh.affinity.translate(sh.affinity.scale(q, 1, -1, origin=(0, 0)), cx, cz); wing = [up(sh.Polygon([(s * x, y) for x, y in p])) for s in (-1, 1) for p in (((.28, .34), (1.0, .62), (1.62, .50), (1.55, .30), (.9, .32), (.26, .10)), ((.26, .06), (.9, .27), (1.48, .24), (1.30, .02), (.8, .06), (.25, -.14)), ((.25, -.18), (.8, .01), (1.18, -.06), (.95, -.26), (.55, -.24), (.22, -.36)))]
    body = up(eg._oval(0, -.12, .24, .40, 7)); head = up(eg._oval(0, .38, .17, .13, 6)); sun = up(eg._oval(0, .92, .30, .30, 8)); legs = up(sh.unary_union([eg._way([(s * .18, y), (s * .44, y + d), (s * .40, y + 2.1 * d)], .055) for s in (-1, 1) for y, d in ((.18, .16), (-.42, -.18))])).difference(sh.unary_union(wing)); inside = sh.unary_union([*wing, body, head, sun, legs]); lay(C(r * .65).difference(inside), (.20, .30, .52), 56, .62)
    for i, (q, t) in enumerate([(sh.unary_union(wing[0::3]), GO), (sh.unary_union(wing[1::3]), CR), (sh.unary_union(wing[2::3]), GO), (body, (.55, .95, .85)), (head, GO), (sun, RU), (legs, GO)]): lay(q, t, 60 + i)
    for t, a0 in (('LUXOR', 0), ('LAS VEGAS', 180)):
        for i, ch in enumerate(t):
            if ch == ' ': continue
            a = math.radians(a0) + (i - (len(t) - 1) / 2) * .105 * (1 if a0 == 0 else -1); q = letters(ch, .20, .004, 'marc', res=2).turn(-90, 'x'); k = r * .745; q = q.move(0, 0, 0).turn(math.degrees(a) if a0 == 0 else math.degrees(a) + 180) if False else q; R.add('brass', at(q, 0, 0, 0, math.degrees(a) + (180 if a0 == 180 else 0)).move(cx + k * math.sin(a), .003, cz + k * math.cos(a)), dens=0) if False else None


def glass_pyramid(R, add, x, z):
    """the house in little, of dark glass on a stone table in the pool; water runs down over the steps"""
    o = {}; [put(o, 'sandstone', block(2 * e, h, 2 * e, 0, y, 0, .012, c=LIME)) for e, y, h in ((1.45, .04, .42), (1.28, .46, .12))]; e, y, h = 1.12, .58, 1.52
    P = [(-e, y, e), (e, y, e), (e, y, -e), (-e, y, -e)]; top = (0, y + h, 0); put(o, 'pane_dark', Geo([*P, top], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]).smooth(0)); L = lambda a, b, t: tuple(np.add(a, np.multiply(np.subtract(b, a), t)))
    for i in range(4):
        a, b = P[i], P[(i + 1) % 4]; put(o, 'bronze', tube([a, top], .018, 6), tube([a, b], .02, 6)); put(o, 'bronze', *[tube([L(a, top, t), L(b, top, t)], .006, 4) for t in (.17, .34, .51, .68, .85)], *[tube([L(a, b, s), L(L(a, b, s), top, 1 - 0 if False else min(1, 1 - abs(0)))], .005, 4) for s in ()])
    put(o, 'glow_warm', Geo([L(p, top, .93) for p in P] + [(0, y + h + .01, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])); add({m: at(g, x, 0, z) for m, g in flat(o).items()}, 28, cut=0); R.lamp('point', 'lamp_signs', at=(x, 2.35, z), power=2.0, radius=.08, color=(1, .9, .74))


def pyramid_picture(b, u0, v0, u1, v1):
    """the sign's painted field: dusk, dunes, the pyramid with its beam"""
    o = {}; w, h = u1 - u0, v1 - v0; n = 9; sky = [lin(c) for c in (0x14183c, 0x232458, 0x3c2e6e, 0x643a72, 0x94486a, 0xc2605a, 0xe0824a, 0xeda24e, 0xf2bc62)]
    for i in range(n): y1, y0 = v1 - h * .72 * i / n, v1 - h * .72 * (i + 1) / n; put(o, 'p_soft', eg.raised(B_(u0, y0, u1, y1), b, .004, tuple(np.multiply(sky[i], .62))))
    hz = v1 - h * .72; put(o, 'p_soft', eg.raised(B_(u0, v0, u1, hz), b, .004, (.10, .045, .02))); mid = (u0 + u1) / 2; put(o, 'p_soft', eg.raised(sh.Polygon([(mid - .035, v1), (mid + .035, v1), (mid + .012, hz + h * .30), (mid - .012, hz + h * .30)]), b, .008, (1.0, .95, .80))); put(o, 'enamel', eg.raised(sh.Polygon([(mid - w * .40, hz - .02), (mid + w * .40, hz - .02), (mid, hz + h * .31)]), b, .010, (.012, .012, .018))); put(o, 'p_soft', *[eg.raised(eg._way([(mid + s * w * .40, hz - .02), (mid, hz + h * .31)], .022), b, .014, (.9, .62, .25)) for s in (-1, 1)])
    put(o, 'p_soft', eg.raised(sh.Polygon([(u0, v0), (u1, v0), (u1, hz - h * .10), (mid + w * .2, hz - h * .04), (mid - w * .1, hz - h * .12), (u0, hz - h * .05)]), b, .012, (.30, .13, .045))); put(o, 'glow_sign', at(letters('Inside', .20, .02, 'marc', res=2), 0, 0, 0).move(mid, v0 + .52, b[0][2] + .02), at(letters('the pyramid', .24, .02, 'marc', res=2), mid, v0 + .20, b[0][2] + .02)); return o


def eg_sign(R, add):
    """plate of the medallion's stars and the plaque before the sphinx"""
    d = {}; put(d, 'granite', at(sweep([(-.3, .62), (.0, .60), (.0, 0)], rect(-.42, -.14, .42, .14), True, c=(.5, .48, .46)), 0, 0, 0)); put(d, 'bronze', at(letters('The Sphinx', .085, .008, 'marc', res=2), 0, .40, .142), at(letters('answers most questions', .045, .006, 'marc', res=2), 0, .28, .142)); add({m: at(g, 22.2, 0, 7.72, -4) for m, g in flat(d).items()}, 26)


def plants(R, put):
    g = np.random.default_rng(17); f = lambda *a: tuple(float(q) for q in a)
    put('luxor_sphinx', (22.2, 4.6, -8)); put('ram_sphinx', *[(11.9, z, 90, .92) for z in (3.6, 6.4, 9.2)], *[(18.1, z, -90, .92) for z in (3.6, 6.4, 9.2)]); put('anubis_guard', (25.8, 7.3, -62, 1, .1), (25.8, 11.4, -62, 1, .1)); put('camel_resting', (5.2, 9, 58, .96)); put('mummy_figure', (10.5, 19)); put('photo_board', (20.8, 8.3)); put('tripod_camera', (20.6, 10.7, 180)); put('giant_lamp', (5.6, 18.9, 10)); put('souvenir_stall', (21.5, 19.7)); put('telescope', (4.6, 11, 180)); put('news_rack', (8.4, 19.6))
    put('obelisk', (5.6, 14.6, 0, .6), (24.4, 14.6, 0, .6)); put('bench', (8, 9.9, 180), (11.7, 20.7, 90), (11.7, 24.3, 90)); put('bin', (12.0, 18.95), (24.9, 18.95), (9.9, 9.9)); put('parasol_cream', (23.4, 23.6), (25.4, 25.8, 30)); put('cafe_table', (23.4, 23.6), (25.4, 25.8)); put('cafe_chair', (22.6, 23.7, 90), (24.2, 23.7, -90), (24.7, 25.6, 80), (26.1, 25.9, -90)); put('flagpole', (19.6, 1.3), (3.2, 6.6)); put('bollard', *[(x, 11.62) for x in (12.95, 17.05)], *[(x, 18.38) for x in (12.95, 17.05)], *[(x, 27.9) for x in (14.4, 16.6)]); put('traffic_signal', (17.35, 15, -90, .82), (12.65, 15, 90, .82)); put('column_ruin', (26.3, 2.9, 40, .8), (.6, 3.2, 120, .9), (24.9, -2.6, 10, 1.1))
    put('palm_date_m', (5, 2.6, 20, .82), (26.4, 2.4, 140, .86), (4.4, 20.4, 60, .78), (27, 21.6, 200, .82)); put('palm_date_s', (3.4, 14.62, 0, .8, .0), (26.8, 14.62, 80, .8)); put('palm_date_far', (19.4, -1.6, 50, 1.0), (29.9, 1.6, 0, .9), (-1.5, 11, 40, .9), (35, 11, 150, .95), (-1.5, 19.4, 80, .9), (10.6, 29.6, 20, .8), (4.2, 29.6, 210, .85), (11.2, -2.6, 200, 1.05), (2.4, -2.2, 90, 1.0), (30.8, -2.4, 10, 1.05), model='palm_date_m', lo=True); put('palm_fan_s', (3.4, 11, 0, .8), (10.9, 2.4, 60, .86)); put('palm_fan_far', (-5, 11, 0, 1), (35, 19.4, 80, 1), (31.6, 5.6, 30, .9), (-3.2, 3.6, 120, .95), (7.0, -3.2, 0, 1), (22.8, -3.4, 60, .95), model='palm_fan_m', lo=True); put('palm_fan_l', *[f(x, 15, 47 * i, .9 + .1 * (i % 3)) for i, x in enumerate((-4, 36, 44, -12, 54, -21, 64))], lo=True)
    # desert beds
    sand = [(8.0 - 2.7, 2.6, 5.2, .6, 0), (7.6, 14.6, 4.6, .5, .26), (18.0, 14.6, 4.6, .5, .26), (4.8, 27.0, 5.5, .5, .34), (18.1, 27.0, 4.5, .5, .34)]; kinds = ('agave', 'cactus_barrel', 'yucca', 'grass_tuft', 'cactus_barrel', 'agave'); spots = {}
    for j, (x, z, w, dd, y) in enumerate(sand):
        n = int(w / .62)
        for i in range(n): k = kinds[(i * 5 + j * 2) % 6]; s = dict(agave=.62, cactus_barrel=.95, yucca=.62, grass_tuft=.8)[k] * g.uniform(.8, 1.15); spots.setdefault(k, []).append(f(x + w * (i + .5) / n + g.uniform(-.1, .1), z + g.uniform(-.5, .5) * dd * .5, g.uniform(0, 360), s, y))
    for i in range(46):
        x, z = g.uniform(-3.6, 33.6), g.uniform(-4.0, .7)
        if 12.2 < x < 17.8: continue
        k = kinds[int(g.integers(6))]; spots.setdefault(k, []).append(f(x, z, g.uniform(0, 360), dict(agave=.95, cactus_barrel=1.2, yucca=1.0, grass_tuft=1.1)[k] * g.uniform(.75, 1.2), 0))
    for x, z in ((4.2, 4.2), (4.9, 5.6), (4.0, 7.3), (24.9, 2.0), (26.2, 4.9), (25.0, 6.0), (20.3, 1.7), (24.5, 4.2), (4.3, 21.8), (4.5, 23.3), (4.4, 25.3), (6.2, 25.6), (8.4, 25.5), (19, 23.6)): k = kinds[int(g.integers(6))]; spots.setdefault(k, []).append(f(x, z, g.uniform(0, 360), .8, .42 if (x, z) == (19, 23.6) else 0))
    for k, v in spots.items(): put(k, *v, lo=k in ('agave',))
    put('cactus_saguaro', (1.4, .2, 0, .95), (27.6, -.6, 120, 1.05), (9.2, -1.2, 200, .85), (20.6, -.2, 60, .8), (10.9, 14.6, 40, .42, .26), (21.6, 14.6, 10, .42, .26), lo=True); put('rock_heap', *[f(x, z, r, s) for x, z, r, s in ((4.6, 6.6, 0, .8), (26.4, 5.8, 90, .9), (7.8, -1.6, 30, 1.2), (28.6, .3, 10, 1.1), (.4, -1.4, 70, 1.2), (18.9, -2.4, 200, 1.0))], model='rocks_desert')
    put('hedge', *row(2.2, 13.0, 29.1, 1.95), *row(17.4, 28.4, 29.1, 1.95)); put('hedge', *[(1.0, z, 90, 1, 0) for z in np.arange(18.8, 28, 1.95)], *[(29.1, z, 90, 1, 0) for z in np.arange(18.8, 28, 1.95)], *[(2.5, z, 90, .95, 0) for z in np.arange(3.2, 11, 1.9)])
    put('grass_far', *[f(x, z, r, s) for x, z, r, s in zip(np.r_[g.uniform(-18, -5, 22), g.uniform(35, 52, 30)], g.uniform(-3, 7.6, 52), g.uniform(0, 360, 52), g.uniform(.8, 1.4, 52))], model='grass_tuft', lo=True); put('shrub_round', *[f(x, z, r, s) for x, z, r, s in zip(np.r_[g.uniform(-18, -5, 8), g.uniform(35, 52, 12)], g.uniform(-3, 7.2, 20), g.uniform(0, 360, 20), g.uniform(.7, 1.4, 20))], lo=True)
    seats = ('p_leather', 'p_plastic'); put('car_taxi', (40, 20.6, 90), lo=True, spare=seats) if False else None
