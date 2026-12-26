"""A whole hall out of the walk's plan: walls with skirting, panels and cornice round whatever ground there is, openings where the doors are, a coffered ceiling with its lamps, a floor of slabs,
and everything the library of things has for what stands there. A start for a room of its own: call it in build(R), leave out what the room makes itself, then add what is special to the place.

    from hall import *
    def build(R):
        P = plan('hotel_tower')
        S = shell(R, P, H=4.6, wall=lin(0x24304a), floor=('marble_black', 1.2, .05))
        left = things(R, P, skip={'hotelRug'})          # what the library has nothing for is returned and reported
"""
import json, os
import shapely, shapely.geometry, shapely as sh
from classic import *

PLANS = os.environ.get('PLANS', '')


def plan(name): return json.load(open(f'{PLANS}/{name}.json'))


def ground(P): return sh.unary_union([sh.box(x, z, x + w, z + d) for k, q in P['floors'].items() if k != 'WALL' for x, z, w, d in q]).buffer(0)


def sides(shape):
    """the walls round a piece of ground: [(basis, length)], each seen from inside"""
    out = []; shape = shapely.geometry.polygon.orient(shape, 1.0)
    for ring in [shape.exterior, *shape.interiors]:
        p = np.array(ring.simplify(.01).coords)
        for a, b in zip(p, p[1:]):
            d = b - a; L = float(np.hypot(*d)); n = np.array([-d[1], d[0]]) / L; f = math.degrees(math.atan2(n[0], n[1])); u = np.array([math.cos(math.radians(f)), -math.sin(math.radians(f))]); o = a if d @ u > 0 else b; out.append((wall(float(o[0]), 0, float(o[1]), f), L))
    return out


def openings(P, W, size):
    """doors of the plan, neighbours together, each given to the wall next to it: {wall: [(middle, width, door)]}"""
    out = {}; left = [(d['x'] + .5, d['z'] + .5, d) for d in P['doors']]
    while left:
        g = [left.pop()]
        for q in left[:]:
            if any(abs(q[0] - r[0]) + abs(q[1] - r[1]) < 1.1 for r in g): g.append(q); left.remove(q)
        x, z = np.mean([q[:2] for q in g], 0); best = min(range(len(W)), key=lambda i: gap(W[i], x, z)); b, L = W[best]; u = (V3(x, 0, z) - b[0]) @ b[1]; w = min(size, L - .5); out.setdefault(best, []).append((float(np.clip(u, w / 2 + .2, L - w / 2 - .2)), w, g[0][2]))
    return out


def gap(w, x, z): (o, u, _, n), L = w; q = V3(x, 0, z) - o; a = float(q @ u); return abs(float(q @ n)) + max(0, -a, a - L) * 3


PANES = {'hotelNightWindow': (3.4, 2.2, .5), 'hotelSkyWindow': (7.0, 2.9, .3), 'arcadeWindow': (4.4, 2.8, .8), 'skyfallGlass': (12.0, 3.2, .1)}      # windows of the plan: width, height, sill where it does not say


def windows(P):
    """the plan's windows as (x, z, width, height, sill)"""
    out = []
    for p in P['props']:
        if p['name'] in PANES: w, h, s = PANES[p['name']]; v = p['v']; y = p['y'] + (v.get('y') or 0); out.append((*p['at'], v.get('w', w), v.get('h', h), y or s))
    return out


def shell(R, P, H=4.4, wall=IVORY, fields=None, trim=WHITE, floor=('marble_cream', 1.1, .05), border='marble_brown', ceiling=CREAM, bay=4.6, door=(2.0, 2.7), panels=True, lamps=17.0, warm=(1, .95, .88), sconces=True, wash=1.0, glazed=None, dens=18, leaves=4):
    """walls, floor and ceiling; returns the ground, the walls and what was left open"""
    G = ground(P); parts = list(getattr(G, 'geoms', [G])); W = [w for g in parts for w in sides(g)]; D = openings(P, W, door[0]); c = lambda d, n=dens, **k: [R.add(m, g, dens=n if m not in ('glass', 'brass') else 0, **k) for m, g in d.items()]
    panes = {}
    for x, z, w, h, sill in windows(P) if glazed is None else glazed:      # each in the wall next to it, with the town behind it
        i = min(range(len(W)), key=lambda i: gap(W[i], x, z)); b, L = W[i]; w = min(w, L - .5); h = min(h, H - .7 - sill)
        if h > .6 and gap(W[i], x, z) < 2.5: panes.setdefault(i, []).append((float(np.clip((V3(x, 0, z) - b[0]) @ b[1], w / 2 + .2, L - w / 2 - .2)), w, h, sill))
    if panes and P['place'] and not R.world: R.world = dict(place=P['place']['key'], bearing=P['place']['bearing'], gain=1.6, portals=[]); R.layers = R.layers or {'always': dict(spp=24), **{'day_' + h: dict(spp=16, less=2) for h in ('dawn', 'morning', 'noon', 'gold', 'dusk')}}
    for i, (b, L) in enumerate(W):
        sash = [(u - w / 2, y, u + w / 2, y + h) for u, w, h, y in panes.get(i, ())]; holes = [(u - w / 2, 0, u + w / 2, door[1]) for u, w, _ in D.get(i, ())]; R.add('plaster', sheet(b, L, H, holes + sash, wall), dens=dens); at_ = lambda u, out=0: b[0] + b[1] * u + b[3] * out; free = []; a = 0
        for q in sorted(holes):
            R.add('plaster', reveal(b, q, .26), dens=dens); R.add('plaster', architrave(b, *q), dens=dens); m = at_((q[0] + q[2]) / 2, -.16); f = math.degrees(math.atan2(b[3][0], b[3][2])); c({m_: at(g, m[0], .042 if b[3][2] < -.5 else 0, m[2], f) for m_, g in doors(q[2] - q[0], q[3], leaves=leaves if q[2] - q[0] > 1.6 else 2).items()})
            free.append((a, q[0] - .2)); a = q[2] + .2
        for q in sash:
            R.add('plaster', reveal(b, q, .16, floor_=True), dens=dens); R.add('plaster', architrave(b, *q, foot=False), dens=dens); m = at_((q[0] + q[2]) / 2); f = math.degrees(math.atan2(b[3][0], b[3][2])); c({m_: at(g, m[0], 0, m[2], f) for m_, g in window(q[2] - q[0], q[3] - q[1], q[1]).items()}); c({'plaster': sweep(SKIRT, [at_(q[2])[[0, 2]], at_(q[0])[[0, 2]]], False, c=trim)} if q[1] > .4 else {})
            if R.world: o = at_((q[0] + q[2]) / 2, -.35); R.world['portals'].append(((o[0], (q[1] + q[3]) / 2, o[2]), tuple(float(t) for t in b[3]), q[2] - q[0], q[3] - q[1]))
        for q in sorted(sash): free = [r for a_, e_ in free + [(a, L)] for r in ((a_, min(e_, q[0] - .16)), (max(a_, q[2] + .16), e_)) if r[1] - r[0] > .05]; a = L
        if wash and L > 1.2: q = at_(L / 2, .42); R.lamp('area', at=(q[0], H - .16, q[2]), to=tuple(float(t) for t in V3(0, -1, 0) - b[3] * .55), power=wash * .62 * L * (H / 4), size=(L - .4, .05), color=(1, .88, .72))      # a hidden line of light behind the cornice
        for a, e in free + [(a, L)]:
            if e - a < .08: continue
            R.add('plaster', sweep(SKIRT, [at_(e)[[0, 2]], at_(a)[[0, 2]]], False, c=trim), dens=dens); n = max(1, round((e - a) / 2.4)); w = (e - a) / n
            if panels and w > .7:
                for k in range(n):
                    x0, x1 = a + w * k + .16, a + w * (k + 1) - .16; R.add('plaster', panel(b, x0, .5, x1, .95, trim, k=.8), dens=dens); R.add('plaster', panel(b, x0, 1.15, x1, H - .75, trim), dens=dens)
                    if sconces and k and k % 2 == n % 2: p = at_(a + w * k, .004); [R.add(m, at(g, p[0], 2.15, p[2], math.degrees(math.atan2(b[3][0], b[3][2]))), dens=0) for m, g in sconce().items()]; q = at_(a + w * k, .22); R.lamp('point', at=(q[0], 2.32, q[2]), power=.35, radius=.06, color=(1, .84, .64))
                    if fields is not None: R.add('plaster', quad(*[at_(u, .0015) + V3(0, v, 0) for u, v in ((x0 + .07, 1.22), (x1 - .07, 1.22), (x1 - .07, H - .82), (x0 + .07, H - .82))], c_=fields), dens=dens)
    # floor: a border along the walls, slabs inside
    m, tile, vary = floor; inner = G.buffer(-.42, join_style='mitre'); R.add(border, slabs(poly(G.buffer(-.02).difference(inner)), 1.2, 0, 1, vary=.08), dens=14); R.add(m, slabs(poly(inner), tile, 0, 2, vary=vary, origin=(.5, .5)), dens=14); x0, z0, x1, z1 = G.bounds; [R.add(m, mosaic([(p, (0, 0), 0, 1.0)], -.002).tint((.5, .47, .43)), dens=0) for p in poly(G).geoms]
    # ceiling: coffers in a grid where the ground reaches all round, a lamp in each; plain between them
    nx, nz = max(1, round((x1 - x0) / bay)), max(1, round((z1 - z0) / bay)); bx, bz = (x1 - x0) / nx, (z1 - z0) / nz; cells = [(x0 + bx * i + .62, z0 + bz * k + .62, x0 + bx * (i + 1) - .62, z0 + bz * (k + 1) - .62) for i in range(nx) for k in range(nz)]; cells = [q for q in cells if G.buffer(-.35).contains(sh.box(*q))]
    for p in poly(G.difference(sh.unary_union([sh.box(*q) for q in cells])) if cells else G).geoms: R.add('plaster', mosaic([(p, (0, 0), 0, 1.0)], H).flip().tint(ceiling), dens=dens * .7)
    can = at(disc(.075, 16).flip(), 0, 0, 0); rim = lathe([(.11, .0), (.105, -.01), (.08, -.008), (.076, .03)], 18).flip()
    deep = .24; R.white = (1.25, 1.33, 1.5) if R.white == (1, 1, 1) else R.white
    for q in cells: c(coffer(*q, H, deep), dens * .8); x, z = (q[0] + q[2]) / 2, (q[1] + q[3]) / 2; R.add('glow_warm', at(can, x, H + deep + .028, z), dens=0); R.add('brass', at(rim, x, H + deep, z), dens=0); R.lamp('spot', at=(x, H + deep - .015, z), power=lamps * (H / 4) ** 1.2, angle=100, blend=.8, radius=.07, color=warm)
    for g in parts:
        for ring in [shapely.geometry.polygon.orient(g, 1.0).exterior, *shapely.geometry.polygon.orient(g, 1.0).interiors]: c(cornice([tuple(q) for q in np.array(ring.simplify(.01).coords)[:-1]], H, True, .7, trim), dens)
    x, z = (x0 + x1) / 2, (z0 + z1) / 2; R.volume = (x0 + .5, z0 + .5, x1 - .5, z1 - .5, 2.0, [.4, 1.4, 2.8, H - .4] if H > 3.6 else [.4, 1.4, H - .4]); R.probes = R.probes or [((x, 1.9, z), (x0, 0, z0), (x1, H, z1))]; R.camera = R.camera or dict(roof=round(H - .3, 2), min=[x0 + .4, z0 + 1], max=[x1 - .4, z1 + 6]); R.layers = R.layers or {'always': dict(spp=24)}
    R.views = R.views or dict(game=((x, 3.2, z1 - 1), (x, 1.6, z1 - 12), 46), back=((x, 2.0, z0 + 2), (x, 1.9, z1), 60), west=((x + 2, 2.2, z), (x0, 1.7, z - 2), 56), east=((x - 2, 2.2, z), (x1, 1.7, z - 2), 56)); return dict(ground=G, walls=W, open=D)


def poly(q): return sh.MultiPolygon([p for p in getattr(q, 'geoms', [q]) if p.geom_type == 'Polygon' and p.area > 1e-4])


def rug(w, d, field, band, line, seed=0):
    """cut pile: two lines, a band, and a field with a scatter of lozenges; its middle at 0"""
    fr = lambda e, f: sh.box(e - w / 2, e - d / 2, w / 2 - e, d / 2 - e).difference(sh.box(f - w / 2, f - d / 2, w / 2 - f, d / 2 - f)); core = sh.box(.42 - w / 2, .42 - d / 2, w / 2 - .42, d / 2 - .42); n, m = max(1, round((w - .8) / .62)), max(1, round((d - .8) / .62))
    loz = sh.unary_union([sh.Polygon([(p - .12, q), (p, q - .16), (p + .12, q), (p, q + .16)]) for i in range(n) for j in range(m) for p, q in (((i - (n - 1) / 2) * .62 + (.155 if j % 2 else -.155), (j - (m - 1) / 2) * .62),)]).intersection(core.buffer(-.04)); one = lambda q, t, i: slabs(poly(q), None, None, i, 0, vary=0, y=.012).tint(t)
    return join([one(fr(0, .10), line, 1), one(fr(.10, .34), band, 2), one(fr(.34, .42), line, 3), one(core.difference(loz), field, 4), one(loz, band, 5), sweep([(0, .012), (.006, .006), (.006, 0)], rect(-w / 2, -d / 2, w / 2, d / 2), True, c=line)])


def made_rug(R, p): v = p['v']; c, b = lin(v.get('c', 0x5a1c28)), lin(v.get('c2', 0xc49a5a)); R.add('carpet_cut', at(rug(v.get('w', 3.4), v.get('d', 2.4), c, b, tuple(np.multiply(c, .5))), *at3(p), p['r']), dens=24)
def made_lift(R, p): [R.add(m, at(g, p['at'][0], p['y'], p['at'][1] + .015, p['r']), dens=0 if m == 'brass' else 20) for m, g in lift(1.5, 2.5).items()]; f = p['r']; R.add('plaster', architrave(wall(p['at'][0] - .78 * math.cos(math.radians(f)), 0, p['at'][1] + .78 * math.sin(math.radians(f)), f), 0, 0, 1.56, 2.52), dens=20)
def made_door(R, p):
    """the door of a guest room: mahogany with two panels, moulded frame, handle with its reader, number"""
    b = wall(-.48, 0, .002, 0); e = [(0, 0), (.004, .012), (.016, .014), (.022, .004), (.034, 0)]; g = {'mahogany': join([quad((-.46, .01, .014), (.46, .01, .014), (.46, 2.12, .014), (-.46, 2.12, .014)), sweep(e, rect(.14, .22, .82, .86), True, (b[0] + V3(0, 0, .012), *b[1:])), sweep(e, rect(.14, 1.0, .82, 1.96), True, (b[0] + V3(0, 0, .012), *b[1:]))]), 'plaster': architrave(b, 0, 0, .96, 2.14), 'brass': join([box(.34, .98, .014, .40, 1.16, .03, .004), box(.27, 1.05, .05, .40, 1.075, .068, .004)])}
    [R.add(m, at(q, *at3(p), p['r']), dens=0 if m == 'brass' else 24) for m, q in g.items()]; a = math.radians(p['r']); R.add('brass', title(str(p['v'].get('n', '')), p['at'][0] + .02 * math.sin(a), 1.62 + p['y'], p['at'][1] + .02 * math.cos(a), p['r'], size=.075, depth=.006)['brass'], dens=0)


def at3(p): return p['at'][0], p['y'], p['at'][1]


MAKE = {'hotelRug': made_rug, 'casinoRug': made_rug, 'decoRug': made_rug, 'loungeRug': made_rug, 'hotelLift': made_lift, 'hotelRoomDoor': made_door, **{k: (lambda R, p: None) for k in PANES}, 'doorway': lambda R, p: None, 'downlight': lambda R, p: None}      # what we build ourselves: old name -> f(R, what stands in the plan)
TAKE = {'sofa': 'sofa_2', 'tuftedSofa': 'sofa_leather', 'tubChair': 'lounge_chair', 'hotelLoungeChair': 'lounge_chair', 'hotelCoffeeTable': 'coffee_table_round', 'carvedLowTable': 'coffee_table_round', 'hotelOrchids': 'orchid_bowl', 'hotelBalloons': 'balloon_bunch', 'hotelTorchere': 'floor_lamp', 'hotelFloorLight': 'floor_lamp', 'hotelGiantLamp': 'floor_lamp', 'hotelConsole': 'console_table', 'hotelNoticeBoard': 'notice_stand', 'blackjackTable': 'blackjack_table', 'rouletteTable': 'roulette_table', 'crapsTable': 'craps_table', 'baccaratTable': 'baccarat_table', 'pokerTable': 'poker_table', 'highSlot': 'slot_3', 'babyGrand': 'grand_piano', 'grandPiano': 'grand_piano', 'poolTable': 'billiard_table', 'hotelKingBed': 'bed_king', 'hotelHostStand': 'host_podium', 'memberStand': 'host_podium', 'pitPodium': 'host_podium', 'dinerBooth': 'velvet_booth', 'supperTable': 'dining_table', 'hotelLounger': 'lounger', 'stripAnubis': 'ram_sphinx', 'vendingMachine': 'vending_machine', 'massageChair': 'recliner', 'hotelTelescope': 'telescope', 'brassTelescope': 'telescope', 'skyfallSofa': 'sofa_leather', 'skyfallTable': 'cocktail_table', 'bistroSet': 'cafe_table', 'guitarRack': 'guitar_stand', 'paTower': 'speaker_tower', 'candelabrum': 'candle_trio', 'greenRoomSofa': 'sofa_leather', 'tailfinSofa': 'velvet_booth', 'bettyTorch': 'tiki_torch', 'guardianLion': 'gilt_lion', 'hotelBalloons': 'balloon_bunch', 'hotelWeddingArch': 'wedding_arch', 'hotelLuggageHill': 'luggage_pile'}


SHINE = {'floor_lamp': [(1.42, 1.1)], 'table_lamp': [(.45, .5)], 'floor_lantern': [(1.35, .5)], 'giant_lamp': [(2.2, 1.6)], 'candle_trio': [(.2, .1)]}      # what gives light: height, power


def things(R, P, skip=(), take={}, lo=()):
    """stands the library's things where the walk has theirs (list.json says what replaces what; take: {old name: new name} goes before; MAKE builds what is part of the house); returns what has no counterpart"""
    f = os.path.join(os.environ.get('LIB', ''), 'list.json'); L = json.load(open(f)) if os.path.exists(f) else {}; by = {}; left = {}
    for k, v in L.items(): [by.setdefault(w, k) for w in (v.get('replaces') or '').replace(',', ' ').split()]
    for p in P['props']:
        n = p['name']
        if n in skip: continue
        if n in MAKE and n not in take: MAKE[n](R, p); continue
        new = take.get(n) or (TAKE.get(n) if TAKE.get(n) in L else None) or by.get(n)
        if not new: left[n] = left.get(n, 0) + 1; continue
        for y, power in SHINE.get(new, ()): R.lamp('point', at=(p['at'][0], p['y'] + y * p['s'], p['at'][1]), power=power, radius=.09, color=(1, .82, .60))
        low = n in lo or new in lo; R.thing(new + '_' * low, new, low); R.put(new + '_' * low, p['at'][0], p['at'][1], p['r'], p['s'], p['y'])
    left and print('nothing in the library for:', ', '.join(f'{k} {v}' for k, v in sorted(left.items(), key=lambda q: -q[1])), flush=True); return left
