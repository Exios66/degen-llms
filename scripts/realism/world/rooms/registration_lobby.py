"""Registration at Mandalay Bay: a hall two storeys high, ivory plaster, square piers with carved capitals, three trays with gold leaf and crystal lanterns, a gallery with black iron all round, marble laid in slabs about a compass. The plan is the walk's (export-plan.mjs)."""
import shapely as sh
from classic import *
from reef import reef

H = 7.6; G = 4.3; X0, X1, Z0, Z1 = 2, 28, 3, 28; BACK = 2.5; ROSE, HONEY = lin(0xebe1cd), lin(0xebe4d5); WARM = (1, .955, .895); COVE = (1, .88, .72)
PIL_N = (7.1, 10.05, 13.7, 17.3, 19.95, 23.1); PIL_W = (6.6, 12.7, 17.9, 21.6, 25.2); PIERS = [(x, z) for x in (8.5, 22.5) for z in (10.5, 19.5)]
TRAYS = [(9.7, 4.6, 21.3, 9.5), (9.7, 11.5, 21.3, 18.5), (9.7, 20.5, 21.3, 27.0)]
AISLE = [(x, z) for x in (3.4, 24.0) for z in (4.7, 8.2, 11.7, 15.2, 18.7, 22.2)]      # corners of coffers 3 x 2.6 over the aisles, clear of the gallery


def build(R):
    R.volume = (2.6, 3.6, 27.4, 27.6, 2.07, [.4, 1.3, 2.7, 5.0]); R.layers = {'always': dict(spp=18), **{'day_' + h: dict(spp=14, less=2) for h in ('dawn', 'morning', 'noon', 'gold', 'dusk')}}; R.world = dict(place='strip_sidewalk', bearing=302, gain=1.6, portals=[]); R.sizes = {0: (2048, 2048)}
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.2}; R.white = (1.75, 1.86, 2.1); R.cell = 60; R.probes = [((15.5, 2.2, 14.5), (X0, 0, Z0), (X1, H, Z1)), ((5.2, 2.2, 15.5), (X0, 0, Z0), (X1, H, Z1)), ((25.4, 2.2, 15.5), (X0, 0, Z0), (X1, H, Z1))]; R.camera = dict(roof=6.9, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36]); R.signed = ['main_resort', 'strip_sidewalk', 'valet_garage', 'hotel_tower', 'guest_corridor', 'guest_room']; R.keep = []
    R.views = dict(game=((15.5, 4.6, 24.6), (15.5, 1.5, 15.4), 46), desk=((15.5, 2.6, 15.0), (15.5, 2.6, 5), 50), west=((13.5, 3.2, 20), (3, 2.8, 13), 52), east=((17.5, 3.2, 20), (28, 2.8, 13), 52), up=((15.5, 1.7, 20), (14.5, 7.5, 9), 60), south=((15.5, 2.0, 10), (15.5, 3.4, 28), 60), pier=((11.6, 3.0, 13.6), (8.6, 4.6, 10.5), 45), floor=((15.5, 6.2, 22), (15.5, 0, 15.5), 50)); add = lambda d, dens=24, hardware=False, **k: [R.add(m, g, dens=0 if m in ('glass', 'city_glass', 'crystal', 'milk', 'iron') + (('brass', 'bronze') if hardware else ()) else dens, **k) for m, g in d.items()]
    WN, WW, WE, WS = wall(X0, 0, Z0, 0), wall(X0, 0, Z1, 90), wall(X1, 0, Z0, -90), wall(X1, 0, Z1, 180); W, D = X1 - X0, Z1 - Z0; whole = inside(X0, Z0, X1, Z1)
    un = lambda x: x - X0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0; us = lambda x: X1 - x

    # ── lower walls: openings, then skirting, panels and mouldings between them ──
    N_ = [(4.6, 2.8, 2.95), (8.52, 1.7, 2.75), (15.5, 3.4, 3.0), (21.5, 1.7, 2.75), (25.5, 2.8, 2.95)]; W_ = [(15.4, 3.0, 2.95)]; E_ = [(15.4, 3.4, 3.1)]; S_ = [(15.5, 3.2, 3.4)]; SW = [(5.4, 2.6), (9.6, 2.6), (21.4, 2.6), (25.6, 2.6)]
    for basis, w, u, op, top in ((WN, W, un, N_, G), (WW, D, uw, W_, G), (WE, D, ue, E_, G), (WS, W, us, S_, H)):
        holes = [(u(c) - a / 2, 0, u(c) + a / 2, h) for c, a, h in op]; glass = [(u(c) - a / 2, .9, u(c) + a / 2, 6.1) for c, a in SW] if basis is WS else []; R.add('plaster', sheet(basis, w, top, holes + glass, IVORY), dens=20)
        for q in holes: R.add('plaster', reveal(basis, q, .28)); R.add('plaster', architrave(basis, q[0], 0, q[2], q[3])); R.add('plaster', sweep([(0, .30), (.10, .29), (.115, .27), (.10, .25), (.09, .20), (.05, .14), (.03, .12), (.0, .12)][::1], [(q[2] + .26, 0), (q[0] - .26, 0)][::-1], False, (basis[0] + basis[2] * (q[3] + .06) + basis[3] * 0, basis[1], basis[3], basis[2]), c=WHITE, caps=True) if False else crown(basis, q[0] - .2, q[2] + .2, q[3] + .19))
        for q in glass: R.add('plaster', reveal(basis, q, .22), architrave(basis, *q, foot=False)) if False else (R.add('plaster', reveal(basis, q, .22)), R.add('plaster', architrave(basis, *q, foot=False)))
        # what is left between the openings
        blocked = sorted([(q[0] - .2, q[2] + .2) for q in holes]); free = []; a = 0
        for b0, b1 in blocked + [(w, w)]: (b0 - a > .05) and free.append((a, b0)); a = b1
        for a, b in free:
            pa, pb = (basis[0] + basis[1] * a)[[0, 2]], (basis[0] + basis[1] * b)[[0, 2]]; R.add('plaster', sweep(SKIRT, [pb, pa], False, c=WHITE))      # the room lies on the left of the way back
            cuts = sorted({a, b, *[p for p in ([un(x) for x in PIL_N] if basis is WN else [u(z) for z in PIL_W] if basis is not WS else []) if a < p < b]})
            for c0, c1 in zip(cuts, cuts[1:]):
                e0, e1 = c0 + (.62 if c0 in [un(x) for x in PIL_N] + [u(z) for z in PIL_W] else .24), c1 - (.62 if c1 in [un(x) for x in PIL_N] + [u(z) for z in PIL_W] else .24)
                if e1 - e0 > .4 and basis is not WS: R.add('plaster', panel(basis, e0, .56, e1, .98, k=.8)); R.add('plaster', panel(basis, e0, 1.22, e1, 3.42)); R.add('plaster', field(basis, e0 + .07, 1.29, e1 - .07, 3.35, HONEY), dens=20); R.add('plaster', panel(basis, e0 + .12, 1.34, e1 - .12, 3.30, k=.45)) if e1 - e0 > .8 else None
    # ── what is seen through the openings ──
    for x, w in ((4.6, 2.8), (25.5, 2.8)): add({m: at(g, x, 0, Z0 - .16) for m, g in doors(w, 2.95).items()}, hardware=True); vestibule(R, x, Z0 - .28, 0, w + .6, 2.2, 3.1)
    for x, t in ((8.52, 'Guest elevators'), (21.5, 'Suite elevator')): add({m: at(g, x, 0, Z0 - .24) for m, g in lift(1.66, 2.74).items()}); add(title(t, x, 3.17, Z0 + .012, size=.16, mat='bronze'), hardware=True)
    vestibule(R, 15.5, Z0 - .28, 0, 4.4, 5.0, 3.2, True); add(title('Casino', 15.5, 3.46, Z0 + .012, size=.15), hardware=True); add(title('Group check-in', 4.6, 3.46, Z0 + .012, size=.135), hardware=True); add(title('Wedding party this way', 25.5, 3.46, Z0 + .012, size=.115), hardware=True)
    add({m: at(g, X0 - .16, 0, 15.4, 90) for m, g in doors(3.0, 2.95).items()}, hardware=True); vestibule(R, X0 - .28, 15.4, 90, 3.6, 2.4, 3.1); add(title('Self parking', X0 + .012, 3.46, 15.4, 90, .14), hardware=True); lifts(R, X1 + .28, 15.4); add(title('Guest rooms', X1 - .012, 3.61, 15.4, -90, .15), hardware=True)
    add({m.replace('glass', 'city_glass'): at(g, 15.5, .042, Z1 + .16, 180) for m, g in doors(3.2, 3.4, transom=.8).items()}, hardware=True); add(title('Las Vegas Boulevard', 15.5, 3.92, Z1 - .012, 180, .14), hardware=True); R.world['portals'] += [((15.5, 1.7, Z1 + .3), (0, 0, -1), 3.2, 3.4)]
    for x, w in SW: add({m: at(g, x, 0, Z1, 180) for m, g in window(w, 5.2, .9).items()}, hardware=True); R.world['portals'].append(((x, 3.5, Z1 + .3), (0, 0, -1), w, 5.2))

    # ── gallery on three sides ──
    ring = [(X1, Z1), (X1, Z0), (X0, Z0), (X0, Z1)]; add(balcony(ring, G)); up = [(X1 + BACK, Z1), (X1 + BACK, Z0 - BACK), (X0 - BACK, Z0 - BACK), (X0 - BACK, Z1)]
    R.add('plaster', join([sheet(wall(X0, G, Z1, 180), BACK, H - G, (), ROSE), sheet(wall(X1 + BACK, G, Z1, 180), BACK, H - G, (), ROSE)]), dens=9)
    for (o, w) in ((wall(X0 - BACK, G, Z0 - BACK, 0), W + 2 * BACK), (wall(X0 - BACK, G, Z1, 90), D + BACK), (wall(X1 + BACK, G, Z0 - BACK, -90), D + BACK)):
        R.add('plaster', sheet(o, w, H - G, (), ROSE), dens=9); n = round(w / 3.1)
        for i in range(n): a = w * i / n + .42; b = w * (i + 1) / n - .42; R.add('plaster', panel(o, a, .5, b, 2.7), dens=14)
    R.add('carpet_cut', floor(X0 - BACK, Z0 - BACK, X1 + BACK, Z0, G - .002, lin(0x4c4640)), dens=6); R.add('carpet_cut', join([floor(X0 - BACK, Z0, X0, Z1, G - .002, lin(0x4c4640)), floor(X1, Z0, X1 + BACK, Z1, G - .002, lin(0x4c4640))]), dens=6); R.add('plaster', sweep(SKIRT, [(x, z) for x, z in up], False, c=WHITE).move(0, G, 0), dens=9)
    for m, g in cornice(up, H, False, .7).items(): R.add(m, g, dens=10)
    R.add('plaster', join([box(X0 - .36, H - .62, Z0, X0 + .02, H, Z1, 0, 'tnse' if False else 'tns'), box(X1 - .02, H - .62, Z0, X1 + .36, H, Z1, 0, 'tns'), box(X0 - .36, H - .62, Z0 - .36, X1 + .36, H, Z0 + .02, 0, 'tew')]).tint(IVORY), dens=14)
    for m, g in cornice(ring, H, True, .92).items(): R.add(m, g, dens=22)
    R.add('plaster', soffit(H, (X0 - BACK, Z0 - BACK, X1 + BACK, Z0 - .3)), dens=8); R.add('plaster', join([soffit(H, (X0 - BACK, Z0 - .3, X0 - .3, Z1)), soffit(H, (X1 + .3, Z0 - .3, X1 + BACK, Z1))]), dens=8)
    R.proto('stub', pier(.46, H - G - .6, 2.16, shaft_y=.42, sprays=False, block_=True, plain=True, leafy=False), dens=20); R.proto('pilaster', pier(.84, G - .02, 3.16, d=.26, shaft_y=.5), dens=24); R.proto('tall', pier(.84, H - .6, 4.9, d=.26, shaft_y=.5), dens=20)
    for x in PIL_N: R.put('pilaster', x, Z0); R.put('stub', x, Z0 - .17, y=G)
    for z in PIL_W: R.put('pilaster', X0, z, 90); R.put('pilaster', X1, z, -90); R.put('stub', X0 - .17, z, 90, y=G); R.put('stub', X1 + .17, z, -90, y=G)
    for x in (3.45, 7.5, 11.55, 19.45, 23.5, 27.55): R.put('tall', x, Z1, 180)
    for a, b in ((12.4, 13.35), (17.65, 18.6)): R.add('plaster', panel(WS, us(b), 1.22, us(a), 5.9)); R.add('plaster', panel(WS, us(b) + .12, 1.34, us(a) - .12, 5.78, k=.45)); R.add('plaster', panel(WS, us(b), .56, us(a), .98, k=.8))
    R.add('plaster', panel(WS, us(17.1), 4.55, us(13.9), 6.1)); R.add('plaster', field(WS, us(17.1) + .07, 4.62, us(13.9) - .07, 6.03, HONEY), dens=20)
    for x, w in SW: R.add('plaster', panel(WS, us(x) - w / 2, .56, us(x) + w / 2, .74, k=.6))
    # ── piers ──
    R.proto('pier', pier(1.0, H - .02, 5.3), dens=30, cut=1); [R.put('pier', x, z) for x, z in PIERS]

    # ── ceiling ──
    co = [(x, z, x + 2.6, z + 2.5) for x, z in AISLE]; R.add('plaster', soffit(H, (X0, Z0, X1, Z1), TRAYS + co, CREAM), dens=16); [add(coffer(*c, H), 18) for c in co]; R.proto('lantern', lantern(1.75), dens=0, hide='y>6.9'); r = .92
    for i, t in enumerate(TRAYS):
        d, (a, b, c, e, y) = tray(*t, H); add(d, 22); cz = (b + e) / 2; spots = [(15.5 + s * 2.35, cz) for s in (-1, 1)]; holes = [(x - r, cz - r, x + r, cz + r) for x, _ in spots]; R.add('plaster', soffit(y, (a, b, c, e), [], CREAM), dens=16)
        for q, (x, z) in zip(holes, spots):
            add(rose(*q, y), 34); R.puts.append(('lantern', float(x), y - .95, float(z), 0.0, 1.0, 0)); R.lamp('area', at=(x, y - .98, z), power=18, size=(1.5, 1.5), color=WARM)
            for s in (-1, 1): R.lamp('area', at=(x + s * .92, y - .6, z), to=(s, .5, 0), power=2.4, size=(1.6, .5), color=COVE); R.lamp('area', at=(x, y - .6, z + s * .92), to=(0, .5, s), power=2.4, size=(1.6, .5), color=COVE)
        x0, z0, x1, z1 = t
        for p, to, L in (((15.5, z0 + .30), (0, .75, .35), x1 - x0 - 1), ((15.5, z1 - .30), (0, .75, -.35), x1 - x0 - 1), ((x0 + .30, cz), (.35, .75, 0), z1 - z0 - 1), ((x1 - .30, cz), (-.35, .75, 0), z1 - z0 - 1)): R.lamp('area', at=(p[0], H + .37, p[1]), to=to, power=.8 * L, size=(L, .06), color=COVE)
    can = at(disc(.055, 14).flip(), 0, 0, 0); ringg = lathe([(.082, .0), (.08, -.008), (.058, -.006), (.056, .03)], 16).flip()
    def down(x, y, z, p, a, **k): R.add('glow_warm', at(can, x, y + .028, z), dens=0); R.add('brass', at(ringg, x, y, z), dens=0); R.lamp('spot', at=(x, y - .012, z), power=p, angle=a, blend=.75, radius=.05, color=WARM, **k)
    for x0, z0, x1, z1 in co: down((x0 + x1) / 2, H + .11, (z0 + z1) / 2, 34, 46)
    for z in np.arange(4.6, 27.5, 2.1): down(X0 + .5, G - .775, z, 2.6, 66); down(X1 - .5, G - .775, z, 2.6, 66)
    for x in np.arange(3.5, 28, 1.93): down(x, G - .775, Z0 + .5, 2.6, 66)
    for x, z in PIERS:
        for s in (-1, 1): R.lamp('area', at=(x + s * .72, 4.55, z), to=(-s * .12, 1, 0), power=.8, size=(.9, .05), color=COVE); R.lamp('area', at=(x, 4.55, z + s * .72), to=(0, 1, -s * .12), power=.8, size=(.9, .05), color=COVE)
    for i in range(9): x = X0 - .6 + 27.2 * (i + .5) / 9; R.lamp('area', at=(x, H - .05, Z0 - 1.4), power=1.1, size=(1.2, .5), color=COVE)
    for i in range(8): z = Z0 + 25 * (i + .5) / 8; [R.lamp('area', at=(x, H - .05, z), power=1.1, size=(.5, 1.2), color=COVE) for x in (X0 - 1.4, X1 + 1.4)]
    R.proto('sconce', sconce(), dens=0)
    for x, r_ in [(a + b, 0) for a, b in ((X0, 0),)][:0]: pass
    for z in (10.2, 19.8, 23.4): R.put('sconce', X0 + .01, z, 90, y=2.35); R.put('sconce', X1 - .01, z, -90, y=2.35); [R.lamp('point', at=(x, 2.52, z), power=.12, radius=.06, color=COVE) for x in (X0 + .2, X1 - .2)]

    # ── floor: slabs in borders and fields about the compass ──
    hall = sh.box(X0, Z0, X1, Z1); med = compass(15.5, 15.5, 3.2); disc_ = sh.Point(15.5, 15.5).buffer(3.2, quad_segs=24); feet = sh.unary_union([sh.box(x - .64, z - .64, x + .64, z + .64) for x, z in PIERS])
    frame = lambda q, a, b: sh.box(q[0] + a, q[1] + a, q[2] - a, q[3] - a).difference(sh.box(q[0] + b, q[1] + b, q[2] - b, q[3] - b)); full = (X0, Z0, X1, Z1); inner = (7.86, 9.86, 23.14, 20.14)
    dark = sh.unary_union([frame(full, .0, .34), frame(inner, 0, .28)]); gold = sh.unary_union([frame(full, .34, .40), frame(inner, .28, .335), frame(inner, -.055, 0)]); brown = sh.unary_union([frame(full, .40, .82)]); joinp = [sh.unary_union([sh.box(15.5 - w, 20.14, 15.5 + w, 27.6) for w in (1.9,)])]
    runner = sh.box(13.6, 20.14, 17.4, 27.18); rf = frame((13.6, 20.14, 17.4, 27.18), 0, .16); rg = frame((13.6, 20.14, 17.4, 27.18), .16, .2); loz = sh.unary_union([sh.Polygon([(15.5, z - .62), (16.35, z), (15.5, z + .62), (14.65, z)]) for z in np.arange(21.3, 27, 1.52)]); d2 = 19
    take_ = disc_; parts = [('marble_black', med['marble_black'], None), ('marble_gold', med['marble_gold'], None), ('marble_brown', med['marble_brown'], None), ('marble_white', med['marble_white'], None), ('marble_green', med['marble_green'], None), ('marble_cream', med['marble_cream'], None)]
    polys = lambda q: sh.MultiPolygon([p for s in (q if isinstance(q, list) else [q]) for p in getattr(s, 'geoms', [s]) if p.geom_type == 'Polygon' and p.area > 1e-5])
    for i, (m, q, _) in enumerate(parts): R.add(m, slabs(polys(q), None, m, seed=40 + i, vary=.03), dens=d2)
    dark = dark.difference(take_).union(rf); gold = gold.difference(take_).difference(runner).union(rg); R.add('marble_black', slabs(polys(dark), 1.2, 0, 1), dens=d2); R.add('marble_gold', slabs(polys(gold), None, 0, 2, .0006), dens=d2); R.add('marble_brown', slabs(polys(brown.difference(runner)), .84, 0, 3, vary=.10), dens=d2); R.add('marble_brown', slabs(polys(loz), None, 0, 4, vary=.1), dens=d2)
    used = sh.unary_union([take_, dark, gold, brown, loz, feet]); R.add('marble_cream', slabs(polys(runner.difference(sh.unary_union([dark, gold, loz]))), .95, 0, 5, origin=(13.6, 20.14)), dens=d2); mid = sh.box(inner[0] + .335, inner[1] + .335, inner[2] - .335, inner[3] - .335).difference(used).difference(runner); R.add('marble_cream', slabs(polys(mid), .7, 0, 6, turn=45, origin=(0, 0)), dens=d2)
    R.add('marble_cream', floor(X0, Z0, X1, Z1, -.002, (.50, .46, .41)), dens=0)      # grout
    # small dark stones where the diagonal slabs meet
    rest = hall.difference(sh.unary_union([used, mid, runner, sh.box(*inner)])); keys = [(x, z) for x in np.arange(2.95, 28, 1.1) for z in np.arange(3.95, 28, 1.1)]; dots = sh.unary_union([sh.Polygon([(x - .1, z), (x, z - .1), (x + .1, z), (x, z + .1)]) for x, z in keys if rest.contains(sh.Point(x, z).buffer(.12))]); R.add('marble_cream', slabs(polys(rest.difference(dots)), 1.1, 0, 7, origin=(2.95, 3.95)), dens=d2); R.add('marble_brown', slabs(polys(dots), None, 0, 8), dens=d2)

    # ── reception ──
    add({m: at(g, 15.5, 0, 7.2) for m, g in coved(10, 1.5, 1.12, panels=7).items()}, 34); add({m: at(g, 5.6, 0, 8.4) for m, g in coved(2.8, 1.4, 1.1, panels=2, r=.35).items()}, 34); add({m: at(g, 24.6, 0, 8.4) for m, g in coved(3.4, 1.4, 1.1, panels=2, r=.35).items()}, 34)
    reef(R, 15.5, 5.55, 10.2, .8, .85, 2.75); add(title('Registration', 15.5, 3.235, 5.55 + .4 + .052, size=.44, depth=.035, mat='bronze'), 60); R.lamp('area', at=(15.5, 3.72, 6.5), to=(0, -.62, -.6), power=1.6, size=(6, .05), color=WARM); add(title('Bell desk', 5.6, .62, 9.115, size=.12), 60); add(title('Concierge', 24.6, .62, 9.115, size=.12), 60)
    # ── pond of the koi ──
    pond(R, 25.6, 24.6, 1.2)
    # ── plinth in the middle of the compass ──
    pl = sweep([(-.5, 1.02), (.0, 1.02), (.05, 1.0), (.05, .955), (.02, .93), (-.03, .90), (-.05, .88), (-.05, .26), (.0, .22), (.05, .20), (.06, .16), (.06, .12), (.12, .10), (.12, 0)], rect(-.85, -.85, .85, .85), True, c=(1, 1, 1)); R.add('marble_brown', at(pl, 15.5, 0, 15.5), dens=34, cut=1); R.add('marble_brown', floor(15.13, 15.13, 15.87, 15.87, 1.02), dens=20, cut=1)
    for f in range(4): b = wall(0, 0, 0, 0); g = {'brass': panel(b, -.62, .33, .62, .82, (1, 1, 1), k=.6)}; R.add('brass', at(g['brass'], 0, 0, .8).turn(90 * f).move(15.5, 0, 15.5), dens=34, cut=1)

    furnish(R)


def furnish(R):
    """what stands in the hall, from the library of things; places and turns as in the walk"""
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    put('gilt_lion', (15.5, 15.5, 0, 1, 1.02), swap={'p_metal': 'goldleaf'}); put('sofa_2', (11, 11.0), (20, 11.0)); put('lounge_chair', *[(x + s * 1.6, 12.4, -s * 90) for x in (11, 20) for s in (-1, 1)]); put('lounge_chair_', (24.6, 12.2, -30), (4, 26.8, 130), (27.2, 26.8, -140), model='lounge_chair', lo=True)
    put('coffee_table_round', (11, 12.35), (20, 12.35)); put('borne', (11, 18, 0, .84), (20, 18, 40, .84)); put('flower_urn', (13.2, 27.2), (17.8, 27.2)); R.petals('flower_urn', [lin(0xe88a8f), lin(0xb5304a), lin(0xf6d9c8), lin(0xf2b3a0), lin(0xfbeee0)]); put('orchid_bowl', (11, 12.35, 0, 1, .42), (20, 12.35, 50, 1, .42))
    [put(n, *[(x, z, 70 * i + 9 * len(n), .84) for i, (x, z) in enumerate(q)], model='kentia_brass', lo=n == 'kentia_') for n, q in (('kentia_', ((2.75, 6.3), (2.8, 14.0), (27.25, 6.3), (2.7, 27.3))), ('kentia', ((27.3, 21.3), (12, 23.6), (19, 23.6))))]; put('potted_lily', (7, 27.3, 0, .8), (24, 27.2, 60, .8), (9.75, 5.6, 0, .75), (21.25, 5.6, 90, .75))
    put('kentia_gallery', *[(x, z, 40 * i, .7, G) for i, (x, z) in enumerate(((5.8, 1.2), (12, 1.2), (19, 1.2), (25.2, 1.2), (.4, 10), (.4, 19.6), (29.6, 10), (29.6, 19.6)))], model='kentia_brass', lo=True)
    ropes = [((3.2 + 1.4 * i, 4.75), 0) for i in range(2)] + [((24.1 + 1.4 * i, 4.75), 0) for i in range(2)] + [((x, 12.3 - 1.4 * i), 90) for x in (13.5, 17.5) for i in range(2)]
    put('rope_140', *[(p[0] + (.7 if not r else 0), p[1] - (.7 if r else 0), r) for p, r in ropes], lo=True); put('stanchion', *sorted({(round(p[0] + (1.4 * k if not r else 0), 3), round(p[1] - (1.4 * k if r else 0), 3)) for p, r in ropes for k in (0, 1)}), lo=True)
    put('floor_lantern', *[(x, z) for x in (12, 19) for z in (21.5, 26.4)], lo=True); put('luggage_cart', (2.9, 11.4, 70), (4.6, 16.6, -30)); put('luggage_cart_loaded', (5.4, 11.9, 12), (26.8, 11.7, -75), lo=True); put('luggage_pile', (5.4, 22.2, 20), lo=True); put('suitcase_leather', (2.8, 8.9, 80), (3.0, 9.6, 100, .85), (12.9, 9.3, 15, .9), (7.0, 23.2, 40), (4.0, 20.7, -25, .9), lo=True)
    put('grand_piano', (8.6, 24.4, 0), lo=True); put('wedding_arch', (21.9, 21.2)); put('balloon_bunch', (20.3, 21.4), (23.6, 21.4, 60), (9.2, 20.4, 30), lo=True); put('notice_stand', (3.1, 18.7, 62)); put('console_table', (27.72, 13.0, -90)); put('table_lamp', (27.72, 12.7, 0, 1, .82))
    put('monitor', *[(x, 7.0, 180 + d, 1, .82) for x, d in ((12.3, 6), (15.4, -4), (18.6, 8))], (5.2, 8.2, 175, 1, .82), (24.2, 8.2, 185, 1, .82), lo=True); put('keyboard', *[(x, 6.72, 180, 1, .82) for x in (12.3, 15.4, 18.6)], lo=True); put('phone', (13.4, 6.75, 180, 1, .82), (17.3, 6.75, 180, 1, .82), (6.2, 8.1, 180, 1, .82), (25.3, 8.1, 180, 1, .82), lo=True); put('desk_bell', *[(x, 7.72, 0, 1, 1.12) for x in (12.9, 16.1, 18.0)], (6.4, 8.92, 0, 1, 1.1), (25.6, 8.92, 0, 1, 1.1), lo=True); put('orchid_bowl', (11.3, 7.70, 0, .8, 1.12), (19.7, 7.70, 0, .8, 1.12)); put('table_lamp', (10.95, 7.2, 0, 1, 1.12), (20.05, 7.2, 0, 1, 1.12))
    # the welcome bar: a marble counter with its glass urns
    for m, g in coved(2.6, .72, .95, panels=2, r=.12).items(): R.add(m, at(g, 27.4, 0, 18.7, -90), dens=30)
    put('tea_urn', *[(27.35, 18.7 + dz, -90, 1, .95) for dz in (-.8, -.35, .1)], lo=True); put('glass_tumblers', (27.35, 19.35, -90, 1, .95), lo=True)
    # rugs: a field, two borders and a vine of lozenges, cut pile
    def rug(x, z, w, d, a, b, c, y=.012):
        fr = lambda e, f: sh.box(x - w / 2 + e, z - d / 2 + e, x + w / 2 - e, z + d / 2 - e).difference(sh.box(x - w / 2 + f, z - d / 2 + f, x + w / 2 - f, z + d / 2 - f)); core = sh.box(x - w / 2 + .42, z - d / 2 + .42, x + w / 2 - .42, z + d / 2 - .42); n, m = round((w - .8) / .62), round((d - .8) / .62)
        lozs = sh.unary_union([sh.Polygon([(p - .12, q), (p, q - .16), (p + .12, q), (p, q + .16)]) for i in range(n) for j in range(m) for p, q in ((x + (i - (n - 1) / 2) * .62 + (.155 if j % 2 else -.155), z + (j - (m - 1) / 2) * .62),)]).intersection(core.buffer(-.04)); key = f'rug{x}{z}'; L_ = lambda q, t, i: R.add('carpet_cut', slabs(sh.MultiPolygon([p for p in getattr(q, 'geoms', [q]) if p.geom_type == 'Polygon']), None, None, i, 0, vary=0, y=y, sheet=key).tint(t), dens=30)
        L_(fr(0, .10), c, 1); L_(fr(.10, .34), b, 2); L_(fr(.34, .42), c, 3); L_(core.difference(lozs), a, 4); L_(lozs, b, 5); R.add('carpet_cut', sweep([(0, y), (.006, .006), (.006, 0)], rect(x - w / 2, z - d / 2, x + w / 2, z + d / 2), True, c=c), dens=0)
    for x in (11, 20): rug(x, 12.1, 4.2, 3.0, lin(0x24505a), lin(0xc9a868), lin(0x163038))
    rug(8.4, 24.6, 4.8, 4.0, lin(0x6a1a26), lin(0xc49a5a), lin(0x3a1018))


def field(basis, u0, v0, u1, v1, c):
    """the painted ground inside a panel"""
    o, U, V, N = basis; p = lambda u, v: o + U * u + V * v + N * .0015; return quad(p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1), 1, 1, c)


def crown(basis, u0, u1, v):
    """the little cornice over a door, returned at both ends, its foot at height v on the wall"""
    o, U, V, N = basis; k = [(u0, 0), (u0, .0001), (u1, .0001), (u1, 0)]; plan = (o + V * v, U, N, V); prof = [(-.0, .20), (.15, .20), (.155, .19), (.155, .165), (.135, .15), (.10, .115), (.085, .105), (.06, .10), (.045, .06), (.02, .02), (.015, 0)]; flipped = np.cross(U, N) @ V < 0
    path = [(u0, -.01), (u0, 0), (u1, 0), (u1, -.01)]; g = sweep(prof, path if flipped else path[::-1], False, plan, 30, WHITE); a, b = g.v @ U, (o @ U); top = quad(o + U * (u0 - .15) + V * (v + .2), o + U * (u0 - .15) + V * (v + .2) + N * .15, o + U * (u1 + .15) + V * (v + .2) + N * .15, o + U * (u1 + .15) + V * (v + .2), c_=WHITE); return g


def vestibule(R, x, z, r, w, d, h, casino=False):
    """the space behind an opening: runs d metres back from the wall's line"""
    b = {}; put(b, 'plaster', sheet(wall(-w / 2, 0, -d, 0), w, h, (), CREAM), sheet(wall(-w / 2, 0, 0, 90), d, h, (), CREAM), sheet(wall(w / 2, 0, -d, -90), d, h, (), CREAM), soffit(h, (-w / 2, -d, w / 2, 0), (), CREAM))
    if casino: put(b, 'carpet_cut', floor(-w / 2, -d, w / 2, 0, 0, lin(0x7a1c20))); put(b, 'marble_black', floor(-w / 2, -.02, w / 2, .3, .001))
    else: put(b, 'marble_cream', floor(-w / 2, -d, w / 2, .3, 0))
    put(b, 'plaster', sweep(SKIRT, [(w / 2, 0), (w / 2, -d), (-w / 2, -d), (-w / 2, 0)], False, c=WHITE), panel(wall(-w / 2, 0, -d, 0), .4, .6, w - .4, h - .5)); a = math.radians(r)
    for m, g in flat(b).items(): R.add(m, at(g, x, 0, z, r), dens=10)
    p = (x + math.sin(a) * -d * .5, h - .04, z + math.cos(a) * -d * .5); R.lamp('area', at=p, power=3.2 if not casino else 4.5, size=(w * .5, .4), color=(1, .74, .46) if casino else (1, .84, .66))


def lifts(R, x, z):
    """the lift hall behind the east wall: three pairs of brass doors, bronze surrounds"""
    d, w, h = 3.2, 5.6, 3.3; b = {}; W0 = wall(-w / 2, 0, -d, 0); op = [(.55, 0, 1.9, 2.5), (2.125, 0, 3.475, 2.5), (3.7, 0, 5.05, 2.5)]; put(b, 'plaster', sheet(W0, w, h, op, CREAM), sheet(wall(-w / 2, 0, 0, 90), d, h, (), CREAM), sheet(wall(w / 2, 0, -d, -90), d, h, (), CREAM), soffit(h, (-w / 2, -d, w / 2, 0), (), CREAM)); put(b, 'marble_cream', floor(-w / 2, -d, w / 2, .3, 0))
    for q in op:
        put(b, 'bronze', reveal(W0, q, .12, (1, 1, 1)), architrave(W0, *q, (1, 1, 1), .7)); [put(b, m, at(g, -w / 2 + (q[0] + q[2]) / 2, 0, -d - .10)) for m, g in lift(1.35, 2.5).items()]; put(b, 'glow_warm', quad(*[W0[0] + W0[1] * (u + (q[0] + q[2]) / 2) + V3(0, v, .004) for u, v in ((-.05, 2.72), (.05, 2.72), (.05, 2.80), (-.05, 2.80))]))
    R_ = -90
    for m, g in flat(b).items(): R.add(m, at(g, x, 0, z, R_), dens=0 if m == 'glow_warm' else 14)
    R.lamp('area', at=(x + 1.6, h - .04, z), power=5.5, size=(.5, 3.4), color=(1, .82, .62))


def pond(R, x, z, r):
    """a round basin of black and gold marble with water"""
    R.add('marble_black', at(lathe([(r + .10, 0), (r + .10, .05), (r + .05, .08), (r + .05, .34), (r + .09, .37), (r + .10, .40), (r + .09, .43), (r - .12, .44), (r - .14, .43), (r - .14, -.02)], 48), x, 0, z), dens=30); R.add('marble_gold', at(lathe([(r + .052, .19), (r + .058, .195), (r + .058, .225), (r + .052, .23)], 48), x, 0, z), dens=30); R.add('marble_green', at(disc(r - .13, 48, .03), x, 0, z), dens=20); R.add('water_pool', at(disc(r - .135, 48, .33), x, 0, z), dens=0)
    R.lamp('area', at=(x, .30, z), to=(0, -1, .01), power=.5, size=(1.2, 1.2), color=(.6, 1, .95))
