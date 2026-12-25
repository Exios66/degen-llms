"""What the gaming rooms share: dark wood and gold of the South Seas. Walls with wainscot and pilasters, columns with palm capitals, sunk ceilings with bowls of capiz shell, lit signs, slot machines in rows,
planted dividers, the cage, wall cameras. Things face +z with their middle at 0, like those of classic.py; `on` puts such a {material: Geo} somewhere.

    from gaming import *
    carpet(R, 'casino_carpet')                                   a carpet of pictures.py becomes a material of the room
    on(R, column(4.6), 9.4, 8.6, cut=1)
    slots(R, [(20, 2.5, 0), (21, 2.5, 0)], first=1)              machines with their stools
"""
from hall import *
from registration_lobby import field, vestibule

GLOW, WARM, COVE = (1, .90, .72), (1, .94, .85), (1, .80, .56)
HARD = ('glass', 'brass', 'bronze', 'glow_warm', 'glow_sign', 'milk', 'crystal', 'capiz', 'neon')      # what needs no place in the lightmap: metal lives on what it mirrors, lamps on themselves
GILT = (1, 1, 1); BLACK = (.05, .045, .04)
MATS = {'capiz': dict(emit=[3.0, 2.0, 1.02], map='milk_c.webp', rough=.25, metal=0, size=.7), 'neon': dict(emit=[6, 6, 6], color=[.6, .6, .6], rough=.4, metal=0), 'screen': dict(color=[.02, .02, .022], emit=[.55, .42, .30], rough=.2, metal=0)}


def start(R, **more): R.extra.setdefault('materials', {}).update({k: dict(v) for k, v in {**MATS, **more}.items()})
def carpet(R, name, size=3.6): R.extra.setdefault('materials', {})[name] = dict(map=f'pictures/{name}_c.webp', size=size, rough=1, metal=0, detail='cloth')


def on(R, d, x=0, z=0, r=0, y=0, dens=24, s=1, **flags):
    for m, g in d.items(): R.add(m, at(g if isinstance(g, Geo) else join(g), x, y, z, r, s), dens=0 if m in HARD else dens, **flags)


def laid(R, mat, shape, y=0.0, dens=26, tint=None, turn=0, shift=(0, 0)):
    """a piece of carpet or floor: the plan's shape, the pattern in the room's own measure"""
    for p in poly(shape).geoms: R.add(mat, mosaic([(p, shift, turn, 1.0)], y), dens=dens, tint=tint)


def slim(R, name, swap={'p_plain': 'p_plastic', 'p_leather': 'p_plastic', 'p_metal': 'p_chrome', 'p_steel': 'p_chrome', 'p_dark': 'p_gloss', 'p_rubber': 'p_plastic'}):
    """fewer materials for a thing that stands in every corner: near relations are drawn as one"""
    from roomkit import merge
    ms = R.protos[name]['mats']; by = {}
    for m, d in ms.items(): by.setdefault(swap.get(m, m) if swap.get(m, m) in ms or m in swap else m, []).append(d)
    full = lambda d, keys: {**{k: d[k] if k in d else np.ones((len(d['v']), 1)) for k in keys}, 't': d['t']}
    for m, ds in by.items(): keys = {k for d in ds for k in d if k != 't'}; by[m] = merge([full(d, keys) for d in ds]) if len(ds) > 1 else ds[0]
    R.protos[name]['mats'] = by


# ── light ──
CAN = disc(.05, 14).flip(); RIM = lathe([(.082, .0), (.08, -.008), (.055, -.006), (.052, .03)], 16).flip()
def down(R, x, y, z, power, angle=80, color=WARM, **k): R.add('glow_warm', at(CAN, x, y + .028, z), dens=0); R.add('brass', at(RIM, x, y, z), dens=0); R.lamp('spot', at=(x, y - .015, z), power=power, angle=angle, blend=.8, radius=.05, color=color, **k)


def bowl(r=.42):
    """a shallow bowl of capiz shell in a brass ring under a ceiling, its rim .16 below y = 0"""
    n = 28; d = {}; put(d, 'capiz', lathe([(0.001, -.30), (r * .35, -.292), (r * .68, -.262), (r * .9, -.215), (r, -.16)], n)); put(d, 'brass', lathe([(r + .022, -.150), (r + .026, -.165), (r + .010, -.185), (r - .012, -.178)][::-1], n), lathe([(.0, -.352), (.022, -.335), (.03, -.318), (.016, -.302), (0, -.30)], 10), lathe([(.06, -.004), (.055, -.03), (.02, -.05), (.012, -.06)][::-1], 12))
    for i in range(3): a = i * 2 * math.pi / 3; put(d, 'brass', tube([(r * math.sin(a), -.16, r * math.cos(a)), (.03 * math.sin(a), -.02, .03 * math.cos(a))], .006, 5))
    return flat(d)


def ceiling(R, box_, H, cells, hole=(), deep=.30, wood=True, lamp=9.0, tone=CREAM, dens=16, every=2):
    """a ceiling with sunk panels between beams: cells (across, along); `hole` rectangles stay open. In every second panel a bowl, in the others four small lamps"""
    x0, z0, x1, z1 = box_; nx, nz = cells; w, d = (x1 - x0) / nx, (z1 - z0) / nz; b = .34; q = [(x0 + i * w + b, z0 + k * d + b, x0 + (i + 1) * w - b, z0 + (k + 1) * d - b, i + k) for i in range(nx) for k in range(nz)]; clear = lambda c: not any(c[0] < h[2] + .25 and c[2] > h[0] - .25 and c[1] < h[3] + .25 and c[3] > h[1] - .25 for h in hole); q = [c for c in q if clear(c)]
    R.add('plaster', soffit(H, box_, [c[:4] for c in q] + list(hole), tone), dens=dens); R.proto('bowl', bowl(), dens=0, hide=f'y>{H - .1}')
    for a, e, c, f, n in q:
        p = inside(a, e, c, f); g = {}; put(g, 'mahogany' if wood else 'plaster', sweep([(.0, H + deep), (0, H + .05), (-.03, H + .03), (-.03, H - .012), (-.075, H - .02), (-.10, H)], p, True, c=(1, 1, 1) if wood else WHITE)); put(g, 'goldleaf', sweep([(.10, H + deep), (.085, H + deep - .03), (.03, H + deep - .055), (.0, H + deep - .06)], p, True)); put(g, 'plaster', soffit(H + deep, (a + .1, e + .1, c - .1, f - .1), (), tone)); on(R, flat(g), dens=dens)
        x, z = (a + c) / 2, (e + f) / 2
        if n % every == 0: R.puts.append(('bowl', x, H + deep, z, 0.0, 1.0, 0)); R.lamp('area', at=(x, H + deep - .33, z), power=lamp * .62, size=(.8, .8), color=GLOW); R.lamp('area', at=(x, H + deep - .15, z), to=(0, 1, .01), power=lamp * .16, size=(.7, .7), color=COVE)
        else: [down(R, x + s * (c - a) * .27, H + deep, z + t * (f - e) * .27, lamp * .55, 74) for s in (-1, 1) for t in (-1, 1)]


# ── walls ──
def leafy(k=1.0, n=3, spread=26, c=GILT):
    """a tuft of gilt palm leaves that opens upwards, its back to z = 0"""
    return join([acanthus(.62 * k, .30 * k, .22, 4, .024 * k, 6, 9, c).turn(-16, 'x').turn(-(i - (n - 1) / 2) * spread, 'z').move((i - (n - 1) / 2) * .10 * k, 0, .012 * k * (1 + (i % 2))) for i in range(n)])


def pilaster(h, w=.46, d=.13):
    """mahogany with gilt reeds between a plinth of black marble and a tuft of palm leaves under the beam"""
    o = {}; b = wall(-w / 2, 0, d, 0); y0, y1 = 1.12, h - .78; put(o, 'mahogany', box(-w / 2, .20, 0, w / 2, h - .10, d, .008, 'nbt')); put(o, 'marble_black', box(-w / 2 - .035, 0, 0, w / 2 + .035, .20, d + .035, .012, 'nb')); put(o, 'brass', box(-w / 2 - .012, .20, 0, w / 2 + .012, .225, d + .012, .003, 'nb'))
    for i in range(5): put(o, 'goldleaf', box((i - 2) * .072 - .014, y0, d, (i - 2) * .072 + .014, y1, d + .012, .008, 'n'))
    for y in (y0 - .10, y1 + .05): put(o, 'goldleaf', box(-w / 2 - .02, y, 0, w / 2 + .02, y + .05, d + .025, .012, 'n'))
    put(o, 'goldleaf', leafy(1.0).move(0, y1 + .10, d - .01)); put(o, 'mahogany', box(-w / 2 - .07, h - .13, 0, w / 2 + .07, h, d + .20, .012, 'nt'), panel(b, .07, .36, w - .07, .92, (1, 1, 1), k=.6)); return flat(o)


def dado(R, basis, a, e, h=1.02, dens=20):
    """wainscot in mahogany from a to e along a wall, with panels, rail and foot"""
    if e - a < .1: return
    o, U, V, N = basis; P = lambda u, v, n=.0: o + U * u + V * v + N * n; R.add('mahogany', quad(P(a, .1, .018), P(e, .1, .018), P(e, h, .018), P(a, h, .018), max(1, round((e - a) / 2)), 1), dens=dens); b = (o + N * .018, U, V, N); pa, pe = P(a, 0)[[0, 2]], P(e, 0)[[0, 2]]
    R.add('mahogany', sweep([(0, h + .07), (.05, h + .065), (.06, h + .045), (.045, h + .02), (.022, h - .01), (.018, h - .03)], [pe, pa], False), dens=dens); R.add('marble_black', sweep([(0, .16), (.030, .155), (.034, .14), (.034, 0)], [pe, pa], False), dens=dens); n = max(1, round((e - a) / 1.05)); w = (e - a) / n
    for i in range(n): R.add('mahogany', panel(b, a + w * i + .09, .27, a + w * (i + 1) - .09, h - .12, (1, 1, 1), k=.9), dens=dens)


def finish(R, basis, length, H, holes=(), posts=(), silk=lin(0x8a3a2c), frame='goldleaf', dens=20, wood=1.02, top=None, plain=()):
    """a whole wall: silk over wainscot, gilt frames between pilasters at `posts`, holes [(u0, v0, u1, v1)]; `plain` stretches (u0, u1) behind things carry no frames"""
    R.add('plaster', sheet(basis, length, H, holes, silk), dens=dens); o, U, V, N = basis; f = math.degrees(math.atan2(N[0], N[2])); top = top or H - .62; free = []; a = 0
    for q in sorted(holes):
        if q[1] > wood: continue
        R.add('mahogany', reveal(basis, q, .30, (1, 1, 1)), dens=dens); R.add('mahogany', architrave(basis, *q, (1, 1, 1), 1.15), dens=dens); free.append((a, q[0] - .21)); a = q[2] + .21
    free.append((a, length)); R.protos.get('pilaster') or R.proto('pilaster', pilaster(H), dens=22)
    for u in posts: p = o + U * u; R.put('pilaster', p[0], p[2], f)
    for a, e in free:
        dado(R, basis, a, e, wood, dens); cuts = [a] + [c for u in sorted(posts) if a < u < e for c in (u - .23, u + .23)] + [e]
        for c0, c1 in zip(cuts[::2], cuts[1::2]):
            if c1 - c0 < .7 or any(p[0] < (c0 + c1) / 2 < p[1] for p in plain): continue
            R.add(frame, panel(basis, c0 + .16, wood + .24, c1 - .16, top, (1, 1, 1)), dens=0 if frame == 'goldleaf' else dens)
    return f


# ── standing things ──
def column(h, r=.235):
    """a round column: foot of black marble, lower shaft in gilt reeds, mahogany above, a crown of palm leaves"""
    o = {}; put(o, 'marble_black', lathe([(r + .125, 0), (r + .125, .10), (r + .105, .12), (r + .10, .13), (r + .07, .20), (r + .045, .215)], 28)); put(o, 'brass', lathe([(r + .045, .215), (r + .055, .235), (r + .045, .262), (r + .01, .28)], 28), lathe([(r + .006, 1.10), (r + .036, 1.115), (r + .044, 1.14), (r + .036, 1.165), (r, 1.18)], 28), lathe([(r - .012, h - 1.05), (r + .03, h - 1.035), (r + .036, h - 1.01), (r + .03, h - .985), (r - .02, h - .97)], 28))
    put(o, 'goldleaf', lathe([(r + .012, .28), (r + .012, 1.10)], 72, rib=(18, .075))); put(o, 'mahogany', lathe([(r, 1.18), (r - .010, (h + 1) / 2), (r - .014, h - 1.05)], 28)); put(o, 'goldleaf', lathe([(r - .03, h - .97), (r + .0, h - .55), (r + .10, h - .22), (r + .16, h - .14)], 28))
    big = acanthus(.90, .34, .30, 4, .028, 6, 10).turn(-13, 'x'); small = acanthus(.58, .24, .22, 3, .022, 6, 8).turn(-9, 'x')
    for i in range(8): put(o, 'goldleaf', big.copy().move(0, h - .96, r - .01).turn(i * 45), small.copy().move(0, h - .97, r + .016).turn(i * 45 + 22.5))
    e = r + .24; put(o, 'mahogany', box(-e, h - .13, -e, e, h, e, .014, 't')); return flat(o)


def uplit(R, x, z, h, power=1.0):
    for f in range(4): a = math.radians(45 + 90 * f); R.lamp('area', at=(x + .46 * math.sin(a), h - 1.25, z + .46 * math.cos(a)), to=(-.35 * math.sin(a), 1, -.35 * math.cos(a)), power=power * .8, size=(.16, .16), color=COVE)


def divider(w=3.0, d=.56, h=.72):
    """a planted wall between aisles: mahogany panels, a cap of black marble, a brass rail above it; soil inside"""
    o = {}; x, z = w / 2, d / 2; put(o, 'marble_black', box(-x - .02, 0, -z - .02, x + .02, .10, z + .02, .006, 'b')); put(o, 'mahogany', box(-x, .10, -z, x, h - .04, z, .004, 'bt')); n = max(1, round(w / 1.0)); q = w / n
    for f, half, m in ((0, z, n), (180, z, n)): b = wall(-x if f == 0 else x, 0, half if f == 0 else -half, f); [put(o, 'mahogany', panel(b, i * q + .07, .18, (i + 1) * q - .07, h - .12, (1, 1, 1), k=.8)) for i in range(m)]
    e = .11; put(o, 'marble_black', sweep([(0, h - .045), (.02, h - .04), (.022, h - .01), (.012, h), (-e, h), (-e, h - .10)], rect(-x, -z, x, z), True)); put(o, 'soil', floor(-x + e, -z + e, x - e, z - e, h - .075)); y = h + .17
    for s in (-1, 1): put(o, 'brass', tube([(-x + .06, y, s * (z - .055)), (x - .06, y, s * (z - .055))], .016, 8)); [put(o, 'brass', tube([(u, h, s * (z - .055)), (u, y, s * (z - .055))], .010, 6)) for u in np.linspace(-x + .06, x - .06, n + 1)]
    for s in (-1, 1): put(o, 'brass', tube([(s * (x - .06), y, -z + .055), (s * (x - .06), y, z - .055)], .016, 8))
    return flat(o)


def planted(R, x, z, w=3.0, r=0, bloom=(0xd8574a, 0xf0a35a, 0xf6e2c4)):
    """a divider with its plants"""
    name = f'divider{w}'; name in R.protos or R.proto(name, divider(w), dens=26); R.put(name, x, z, r); R.thing('div_lily', 'potted_lily', True); R.thing('div_mon', 'potted_monstera', True); a = math.radians(r); n = max(3, round(w / .5)); bush(R)
    for i in range(n): u = (i + .5) / n * (w - .5) - (w - .5) / 2; R.put('bush' if i % 2 else 'fern', x + u * math.cos(a), z - u * math.sin(a), 70 * i, .42 if i % 2 else .50, .60)


def bush(R):
    """plants without their pots, for boxes"""
    if 'bush' in R.protos: return
    for n, m in (('bush', 'potted_monstera'), ('fern', 'potted_lily')):
        R.thing(n, m, True); ms = R.protos[n]['mats']; R.protos[n]['mats'] = {k: v for k, v in ms.items() if k == 'p_leaf'} or ms
        for d in R.protos[n]['mats'].values(): d['v'] = d['v'] - (0, np.percentile(d['v'][:, 1], 6), 0)


def lettered(text, w, h=.46, size=.24, font='marc', body=lin(0x5a0f1c), depth=.17, bulbs=True, both=True):
    """a lit sign: a bowed board in lacquer with brass edges, letters that shine, small lamps along both edges; middle at y = 0"""
    o = {}; z = depth / 2; y = h / 2; put(o, 'enamel', box(-w / 2, -y, -z, w / 2, y, z, .03, '', body)); faces = (1, -1) if both else (1,)
    put(o, 'brass', *[sweep([(0, -.006), (0, .022), (-.022, .030), (-.040, .022), (-.044, -.002)], rect(-w / 2, -y, w / 2, y), True, wall(0, 0, s * z, 0 if s > 0 else 180)) for s in faces]); g = letters(text, size, .02, font, res=2); k = min(1, (w - .5) / np.ptp(g.v[:, 0])); g.v = g.v * (k, k, 1)
    for s in faces:
        put(o, 'neon', g.copy().tint((1.0, .62, .25)).move(0, -size * k / 2, z + .012).turn(0 if s > 0 else 180))
        if bulbs: n = max(4, round(w / .17)); lamp_ = lathe([(.014, 0), (.017, .010), (.011, .022), (.0005, .026)], 6).turn(90, 'x'); [put(o, 'neon', lamp_.copy().tint((1.15, .78, .36)).move(-w / 2 + (i + .5) * w / n, e * (y - .055), z).turn(0 if s > 0 else 180)) for i in range(n) for e in (-1, 1)]
    return flat(o)


def hung(R, text, x, y, z, w, H, r=0, **k):
    """such a sign on two rods from the ceiling"""
    d = lettered(text, w, **k); on(R, d, x, z, r, y, dens=20); a = math.radians(r)
    for s in (-1, 1): p = (x + s * w * .36 * math.cos(a), z - s * w * .36 * math.sin(a)); R.add('brass', tube([(p[0], y + k.get('h', .46) / 2 - .01, p[1]), (p[0], H, p[1])], .011, 6), dens=0)
    n = (math.sin(a), 0, math.cos(a)); [R.lamp('area', at=(x + e * n[0] * .30, y, z + e * n[2] * .30), to=tuple(e * v for v in n), power=.35 * w, size=(w * .8, .2), color=GLOW) for e in ((1, -1) if k.get('both', True) else (1,))]


def screen(R, name, w, h, x, y, z, r=0, frame='brass', power=.5, color=(1, .72, .45), rim=.05, box_=True, tilt=0):
    """a surface that the game paints (screens.js), in a frame; middle at x, y, z. Its light falls into the room"""
    q = quad((-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0), uv=((0, 0), (1, 0), (1, -1), (0, -1))); b = wall(0, 0, 0, 0); f = sweep([(0, 0), (0, .03), (-rim * .3, .04), (-rim, .03), (-rim, -.06)], rect(-w / 2, -h / 2, w / 2, h / 2), True, b); body = box(-w / 2 - rim, -h / 2 - rim, -.10, w / 2 + rim, h / 2 + rim, -.004, .004, 's', BLACK)
    for m, g, k in (('screen', q, dict(dens=0, live=f'screen:{name}')), (frame, f, dict(dens=0)), *([('enamel', body, dict(dens=10))] if box_ else [])): tilt and g.turn(tilt, 'x'); R.add(m, at(g, x, y, z, r), **k)
    a = math.radians(r); t = math.radians(tilt); n = (math.sin(a) * math.cos(t), -math.sin(t), math.cos(a) * math.cos(t)); R.lamp('area', at=(x + n[0] * .12, y + n[1] * .12, z + n[2] * .12), to=n, power=power * w * h, size=(w * .9, h * .9), color=color)


def eye():
    """a camera under its dark dome on a bracket, back on z = 0"""
    o = {}; put(o, 'enamel', box(-.07, -.10, 0, .07, .10, .03, .008, 'n', lin(0xd8d2c6)), at(lathe([(.125, .0), (.125, .035), (.10, .06), (.03, .07), (.001, .07)], 20, lin(0xd8d2c6)), 0, .02, .20), tube([(0, .05, .02), (0, .09, .10), (0, .085, .20)], .022, 8, c=lin(0xd8d2c6))); put(o, 'pane_dark', at(lathe([(.001, -.10), (.045, -.092), (.082, -.062), (.103, -.02), (.108, .02)], 20), 0, 0, .20)); return flat(o)


# ── machines ──
KINDS = 4
def slots(R, places, first=0, stool=.80, lo=False, crowd=True):
    """slot machines at (x, z, turn), each on a plinth with a stool before it"""
    for i, (x, z, r) in enumerate(places):
        n = (i + first) % KINDS + 1; name = f'slot{n}' + '_' * lo
        if name not in R.protos: R.thing(name, f'slot_{n}', lo); slim(R, name)
        a = math.radians(r); R.put(name, x, z, r, 1, .05); R.add('mahogany', at(box(-.46, 0, -.42, .46, .05, .40, .008, 'b'), x, 0, z, r), dens=16); R.add('brass', at(sweep([(.004, .046), (.006, .03), (.004, .012)], [(.46, -.42), (.46, .40), (-.46, .40), (-.46, -.42)], False), x, 0, z, r), dens=0)
        R.lamp('area', at=(x + .56 * math.sin(a), 1.28, z + .56 * math.cos(a)), to=(math.sin(a), -.35, math.cos(a)), power=.42, size=(.5, .6), color=((1, .62, .5), (.6, .9, 1), (.8, .7, 1), (.65, 1, .72))[n - 1])
        if stool: 'casino_stool' in R.protos or (R.thing('casino_stool', lo=True), slim(R, 'casino_stool', {})); R.put('casino_stool', x + stool * math.sin(a), z + stool * math.cos(a), r + 180 + (i * 47 % 25 - 12))


def row(x, z, n, r): return [(x + i + .5, z, r) if round(r / 90) % 2 == 0 else (x, z + i + .5, r) for i in range(n)]


def island(R, x, z, n, text, first=0, H=4.6, body=lin(0x0f3a20)):
    """two rows back to back, a mahogany spine between them that carries the sign"""
    slots(R, row(x, z - .43, n, 180) , first); slots(R, row(x, z + .43, n, 0), first + 2); m = x + n / 2; R.add('mahogany', box(m - n / 2 - .06, 0, z - .045, m + n / 2 + .06, 2.36, z + .045, .01, 'b'), dens=16); [R.add('goldleaf', box(m + s * (n / 2 + .06) - .03, 0, z - .47, m + s * (n / 2 + .06) + .03, 1.0, z + .47, .012, 'b'), dens=0) for s in ()]
    on(R, lettered(text, n + .5, .5, .27, body=body), m, z, 0, 2.62, dens=20); [R.lamp('area', at=(m, 2.62, z + s * .32), to=(0, -.3, s), power=.5 * n, size=(n * .9, .3), color=GLOW) for s in (-1, 1)]


def carousel(R, x, z, name, first=0, body=lin(0x5a0f1c), H=4.6):
    """six machines in a ring round a drum with the climbing jackpot, a gilt lotus on top"""
    slots(R, [(x + math.sin(math.radians(60 * i)) * 1.22, z + math.cos(math.radians(60 * i)) * 1.22, 60 * i) for i in range(6)], first, stool=.80); o = {}
    put(o, 'mahogany', lathe([(.62, 0), (.62, .10), (.55, .12), (.52, 2.18), (.60, 2.24)], 24)); put(o, 'brass', lathe([(.98, 2.30), (1.01, 2.32), (1.01, 2.36), (.98, 2.38)], 36), lathe([(.98, 3.02), (1.01, 3.04), (1.01, 3.08), (.98, 3.10)], 36)); put(o, 'enamel', lathe([(.55, 2.20), (.98, 2.30)], 36, body), lathe([(.965, 2.38), (.965, 3.02)], 36, body), lathe([(.98, 3.10), (.80, 3.20), (.50, 3.24), (.30, 3.25), (.001, 3.25)], 36, body))
    for i in range(12): put(o, 'goldleaf', acanthus(.52, .26, .26, 3, .02, 6, 8).turn(-24, 'x').move(0, 3.20, .30).turn(i * 30)); i % 2 or put(o, 'goldleaf', acanthus(.44, .24, .10, 3, .02, 6, 8).turn(-6, 'x').move(0, 3.24, .12).turn(i * 30 + 15))
    put(o, 'capiz', lathe([(.20, 3.25), (.23, 3.36), (.17, 3.50), (.001, 3.56)], 16)); on(R, flat(o), x, z, 0, dens=20)
    for i in range(24): a = math.radians(i * 15 + 7.5); R.add('neon', at(lathe([(.016, 0), (.02, .014), (.0005, .03)], 6).turn(90, 'x').tint((1.1, .74, .34)), x + .985 * math.sin(a), 2.34, z + .985 * math.cos(a), i * 15 + 7.5), dens=0); i % 1 or R.add('neon', at(lathe([(.016, 0), (.02, .014), (.0005, .03)], 6).turn(90, 'x').tint((1.1, .74, .34)), x + .985 * math.sin(a), 3.06, z + .985 * math.cos(a), i * 15 + 7.5), dens=0)
    n = 10
    for f in range(4):      # four bent panels of light round the drum
        g = []; 
        for i in range(n): t0, t1 = (math.radians(90 * f - 41 + 82 * k / n) for k in (i, i + 1)); p = lambda t, y: (.972 * math.sin(t), y, .972 * math.cos(t)); g.append(quad(p(t0, 2.42), p(t1, 2.42), p(t1, 2.98), p(t0, 2.98), uv=((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, -1), (i / n, -1))))
        R.add('screen', at(join(g), x, 0, z), dens=0, live=f'screen:{name}'); a = math.radians(90 * f); R.lamp('area', at=(x + 1.15 * math.sin(a), 2.7, z + 1.15 * math.cos(a)), to=(math.sin(a), -.2, math.cos(a)), power=.7, size=(1, .4), color=GLOW)


# ── the cage ──
def cage(R, x, z, w, d, H, label='Cashier', windows=4, tall=2.62, till=.5):
    """the cashiers behind brass bars: front at z + d / 2, back on the wall; the fascia goes up to the ceiling"""
    f = z + d / 2; x0, x1 = x - w / 2, x + w / 2; back = z - d / 2; o = {}; W = w / windows; top = 1.12
    put(o, 'mahogany', box(x0, .12, f - .34, x1, top - .05, f - .06, .004, 'b')); put(o, 'marble_black', box(x0, 0, f - .34, x1, .12, f - .03, .006, 'b')); put(o, 'marble_brown', box(x0, top - .05, f - .52, x1, top, f + .04, .014))
    for i in range(windows): b = wall(x0, 0, f - .06, 0); put(o, 'mahogany', panel(b, i * W + .10, .22, (i + 1) * W - .10, top - .16, (1, 1, 1))); put(o, 'goldleaf', panel(b, i * W + .22, .34, (i + 1) * W - .22, top - .28, (1, 1, 1), k=.5))
    for i in range(windows + 1): u = x0 + i * W; e = .07; u = min(max(u, x0 + e), x1 - e); put(o, 'mahogany', box(u - e, top, f - .22, u + e, tall, f - .08, .008, 'bt')); put(o, 'goldleaf', leafy(.42, 3).move(u, tall - .30, f - .078))
    for i in range(windows):
        a, e = x0 + i * W + .09, x0 + (i + 1) * W - .09; m = (a + e) / 2; n = max(3, round((e - a) / .105)); y = f - .15
        for k in range(1, n): u = a + (e - a) * k / n; low = top + (.36 if abs(u - m) < .27 else 0); put(o, 'brass', tube([(u, low, y), (u, tall - .02, y)], .0085, 6)); put(o, 'brass', at(lathe([(.009, -.02), (.017, 0), (.009, .02)], 6), u, 1.95, y))
        put(o, 'brass', box(m - .30, top + .35, y - .014, m + .30, top + .375, y + .014, .003), *[box(m + s * .30 - .012, top, y - .014, m + s * .30 + .012, top + .37, y + .014, .003) for s in (-1, 1)], tube([(a, 1.72, y), (e, 1.72, y)], .011, 6), tube([(a, 2.18, y), (e, 2.18, y)], .011, 6), box(m - .22, top + .002, y - .16, m + .22, top + .016, y + .13, .004))
    put(o, 'mahogany', box(x0, tall, f - .30, x1, H, f - .06, .006, 'nt')); [put(o, 'goldleaf', sweep([(0, yy + .05), (.03, yy + .045), (.036, yy + .02), (.0, yy)], [(x1, f - .06), (x0, f - .06)], False)) for yy in (tall + .02, H - .12)]
    # behind the bars: a lit room with shelves, drawers, a clock
    b = wall(x0, 0, back + .02, 0); put(o, 'plaster', quad((x0, 0, back + .02), (x1, 0, back + .02), (x1, tall + .3, back + .02), (x0, tall + .3, back + .02), 3, 1, lin(0xb79a6c)), quad((x1, 0, back), (x1, 0, f - .3), (x1, tall + .3, f - .3), (x1, tall + .3, back), 1, 1, lin(0x6e4a30)).flip(), soffit(tall + .28, (x0, back, x1, f - .28), (), CREAM), floor(x0, back, x1, f - .3, .004, lin(0x3a2a22)))
    put(o, 'mahogany', *[box(x0 + .1, yy, back + .02, x1 - .1, yy + .03, back + .30, .004, 'n') for yy in (.95, 1.55, 1.95)], box(x0 + .1, .0, back + .02, x1 - .1, .95, back + .42, .004, 'nb'), quad((x1 + .002, 0, f - .06), (x1 + .002, 0, back), (x1 + .002, H, back), (x1 + .002, H, f - .06))); b = wall(x1 + .002, 0, f - .06, 90); put(o, 'mahogany', *[panel(b, .12, v0, d - .2, v1, (1, 1, 1)) for v0, v1 in ((.2, 1.0), (1.2, 2.5), (2.75, H - .3))])
    on(R, flat(o), dens=24); on(R, title(label, x, tall + (H - tall) * .28 if False else tall + .09, f - .055, 0, .155, mat='brass', depth=.02)); g = np.random.default_rng(5)
    for u in np.arange(x0 + .3, x1 - .3, .34):      # racks of chips and bundles on the shelves
        for yy in (.98, 1.58):
            c = [lin(q) for q in (0xb3263e, 0x1f7a4c, 0x1c1a24, 0x6b3a8c, 0xe2ac4a, 0x2f5ea8)][int(g.integers(6))]; R.add('p_plastic' if False else 'enamel', join([box(u - .12, yy, back + .10, u + .12, yy + .02, back + .26, .003, 'b', BLACK)] + [at(lathe([(.019, 0), (.019, .20 * g.uniform(.5, 1))], 8, c).turn(0), u - .09 + k * .045, yy + .02, back + .18) for k in range(5)]), dens=0)
    for i in range(windows): m = x0 + (i + .5) * W; R.lamp('area', at=(m, tall + .2, z - .1), power=5.0, size=(W * .6, .5), color=WARM); R.lamp('area', at=(m, tall - .1, f - .30), to=(0, -1, .25), power=.8, size=(W * .6, .05), color=WARM)


def niche(R, basis_z, x, w, h, depth, mats=('mahogany', lin(0x5a0f1c)), carpet_='casino_carpet'):
    """a deep opening in the north wall that ends in a pair of doors of bronze and leather"""
    z = basis_z; back = z - depth; o = {}; L, E = x - w / 2, x + w / 2; put(o, 'mahogany', quad((L, 0, z), (L, 0, back), (L, h, back), (L, h, z)), quad((E, 0, back), (E, 0, z), (E, h, z), (E, h, back)), soffit(h, (L, back, E, z), (), (1, 1, 1)), quad((L, 0, back), (E, 0, back), (E, h, back), (L, h, back))); b = wall(L, 0, back + .004, 0)
    dw = w * .5 - .26
    for s in (0, 1):
        u = .24 + s * (dw + .04); put(o, 'bronze', panel(b, u, .02, u + dw, h - .34, (1, 1, 1), k=1.0)); put(o, 'p_leather', *[box(L + u + .08 + i * (dw - .16) / 3, .12 + j * (h - .60) / 7, back + .004, L + u + .08 + (i + 1) * (dw - .16) / 3, .12 + (j + 1) * (h - .60) / 7, back + .036, .016, 'n', mats[1]) for i in range(3) for j in range(7)]); hx = L + u + (dw - .06 if s == 0 else .06); put(o, 'brass', tube([(hx, .85, back + .10), (hx, 1.55, back + .10)], .016, 8), *[tube([(hx, yy, back + .02), (hx, yy, back + .10)], .010, 6) for yy in (.92, 1.48)])
    on(R, flat(o), dens=20); R.lamp('area', at=(x, h - .05, z - depth / 2), power=3.2, size=(w * .5, .3), color=GLOW)


def curtain(R, x, z, r=0, w=1.1, h=2.7, c=lin(0x6a1020), hand=1):
    """silk tied back with a cord, hanging from y = h"""
    n = 40; m = 16; v = []; 
    for j in range(m + 1):
        t = j / m; y = h * (1 - t); tie = math.exp(-((y - 1.05) / .34) ** 2); wide = w * (1 - .62 * tie * (1 if y > .2 else 1) - .12 * (1 - t) * 0); shift_ = hand * -(w - wide) * .5
        for i in range(n + 1): u = i / n - .5; fold = math.sin(i / n * math.pi * 2 * 6.5 + .5 * math.sin(3 * t)) * (.052 + .012 * t) * (1 - .45 * tie); v.append((u * wide + shift_ * 1.0, y + .012, .09 + fold + .05 * tie))
    f = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)]; R.add('p_velvet', at(Geo(v, f, c=c, smooth=80), x, 0, z, r), dens=0); cx = hand * -(w * .62) * .5; R.add('goldleaf', at(tube([(cx - w * .24, 1.10, .06), (cx, 1.03, .22), (cx + w * .24, 1.10, .06)], .022, 7), x, 0, z, r), dens=0)


def rope(R, x, z, r, n=2, step=1.0):
    """posts and ropes in a line, its middle at x, z"""
    a = math.radians(r); k = step / 1.4; R.thing('rope_140', lo=True); R.thing('stanchion', lo=True); u = (math.cos(a), -math.sin(a)); L = n * step
    for i in range(n): q = -L / 2 + (i + .5) * step; R.protos.get(f'rope{step}') or R.protos.__setitem__(f'rope{step}', {**R.protos['rope_140'], 'mats': {m: {**d, 'v': d['v'] * (k, 1, 1)} for m, d in R.protos['rope_140']['mats'].items()}}); R.put(f'rope{step}', x + q * u[0], z + q * u[1], r)
    for i in range(n + 1): q = -L / 2 + i * step; R.put('stanchion', x + q * u[0], z + q * u[1])


def seats(R, spots, name='table_chair', lo=True, y=0): R.thing(name, lo=lo); [R.put(name, x, z, r, 1, y) for x, z, r in spots]
