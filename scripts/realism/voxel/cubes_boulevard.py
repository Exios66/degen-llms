"""What the blocks farther up the boulevard share with the one before the hotel (rooms/strip_sidewalk.py): the sunk wet road, the crossing, the median, the pavement's kerbs, the ground out to the town, lamps, raised words, the footbridge over the lanes, the tall sign with a living screen."""
import math
import numpy as np
from shapes import quad, at, letters, join, floor
from classic import lin
import masonry, room
from cubes_street import *

FAR = (-62, 92); D = .10; BIG = 99; LAMP = (1, .80, .52); HOT = (1, .84, .62)
DAY = {'day_' + h: dict(spp=14) if h in ('dawn', 'morning', 'noon') else dict(spp=24, less=2) for h in ('noon', 'night', 'morning', 'gold', 'dusk', 'dawn')}
TONES = ['ivory_pave', 'sand_pave', 'dark_pave', 'sea', 'gold', 'brick', 'brick2', 'coral', 'white_stone', 'asphalt', 'tar', 'puddle', 'line', 'yellow', 'kerbstone', 'redkerb', 'lawn', 'lawn2', 'lawn3', 'petal', 'soil', 'onyx', 'iron', 'gravel']


def layers(): return {k: dict(v) for k, v in DAY.items()} | {'lamp_' + l: dict(spp=32, less=2) for l in ('windows', 'streets', 'floods', 'signs')}


def outdoors(R, place, bearing, signed, gain=1.0):
    """light, eye and what the game draws itself, as before the hotel"""
    R.world = dict(place=place, bearing=bearing, gain=gain); R.look = 'day_noon'; R.volume = (0, 0, 30, 32, 2.0, [.4, 1.4, 3.2, 6.0]); R.cell = 1000; R.cubes = True; R.sizes = {1: (512, 512)}; R.few = 34000; R.layers = layers(); R.layers['lamp_windows']['share'] = [[-40, 1], [0, .9], [6, .65], [31, .55]]; R.layers['day_gold']['gain'] = 1.7; R.layers['day_dusk']['gain'] = 1.6; R.layers['day_night']['gain'] = 1.7; R.layers['lamp_streets']['gain'] = 1.55; R.layers['lamp_signs']['gain'] = 1.3
    R.probes = [((15, 2.4, 11.4), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True, 'round': True}; R.signed = signed; R.extra['grade'] = {'contrast': 1.22, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['deepSun'] = .15; R.extra['city'] = {'sharp': True, 'bearing': bearing}; R.extra['clear'] = .7; R.extra['crowd'] = {'mirror': 10.5, 'small': .17, 'shade': 13, 'lost': .007}; R.extra['furnish'] = {'most': [4e4, 7e4], 'clear': .5, 'slim': 1.0}; R.pure = True; R.webp = 87


def lean(R, dear=.8, W=9., smooth=.4, rough=None, **dears):
    """at the end of a build: the floor in one piece and in two stuffs (polished, rough) instead of a dozen, the house in pieces of nine metres, its simpler room with merged faces: far fewer triangles, the same picture"""
    H = R.hall; room.one_stuff(H.P, ('floor',), smooth=smooth); H.fields['floor'] = {**H.fields.get('floor', {}), 'whole': 1}; R.chunk = W; R.coarse = {**(getattr(R, 'coarse', None) or {}), 'one': tuple(H.P.groups)}
    if rough: [H.P.stuffs[H.P.tones[t][3]].update(rough=rough) for i, (t, g) in enumerate(H.P.ids) if i and H.P.groups[g] == 'floor' and not H.P.stuffs[H.P.tones[t][3]].get('metal')]
    for g in ('', 'gallery', 'ceiling'): H.fields[g] = {**H.fields.get(g, {}), 'dear': dears.get(g, dear)}


def pane(R, x0, y0, x1, y1, z, mat='glass', **k): R.add(mat, quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)), dens=0, **k)


def words(R, t, x, y, z, r=0, size=.2, depth=.03, mat='glow_sign', font='marc', c=None, lamp='lamp_signs', res=2, side=True, spacing=1.0, **k):
    """raised words; letters that burn have dark sides, or at an angle they run into each other"""
    cut = lambda faces: at(letters(t, size, depth, font, res=res, faces=faces, spacing=spacing), x, y, z, r); glow = mat.startswith('glow'); g = cut('front' if glow else 'all'); k.setdefault('mirror', 1 if glow and 'gives' not in k else 0); g = g if c is None else g.tint(lin(c)); R.add(mat, g, dens=0, **({'lamp': lamp} if glow else {}), **k)
    if glow and side: R.add('enamel', cut('side').tint(lin(0x5a3a1c)), dens=0, **k)


# letters that are cream by day and burn at night
INKS = {'glow_letters': {'color': [1, .88, .62], 'emit': [2.6, 2.1, 1.4], 'metal': 0, 'rough': .35}, 'lit_red': {'color': [.44, .006, .010], 'emit': [1.0, .010, .016], 'metal': 0, 'rough': .35}, 'lit_blue': {'color': [.012, .05, .30], 'emit': [.02, .07, .42], 'metal': 0, 'rough': .35}}


def road(G, median=('ivory_pave', 'coral', 'sand_pave'), cross=('brick', 'brick2'), wet=()):
    """both carriageways, sunk; the crossing lies level with the pavements; the median"""
    on = G.on; X, Z = G.X, G.Z; r = on(-BIG, 12, BIG, 14) | on(-BIG, 16, BIG, 18); G.paint(r, 'asphalt'); G.Y[r] = 4; seed = 91 + len(wet) * 7
    n = masonry.noise(X * .42, Z * 0 + 2.2, Z * 1.1, seed) + .35 * masonry.noise(X * 1.7, Z * 0, Z * 2.6, seed + 1); G.paint(r & (n > .32), 'puddle')
    for x, z, a, b in wet: G.paint(r & (np.hypot((X - x) / a, (Z - z) / b) + .35 * masonry.noise(X * 1.3, Z * 0 + 5.1, Z * 2.4, 93) < 1), 'puddle')
    for a, b, c, d in ((-5.5, 12.55, -3.1, 13.5), (3.4, 16.5, 6.0, 17.5), (7.9, 12.62, 9.4, 13.4), (20.4, 16.12, 24.2, 16.9), (25.4, 12.9, 27.5, 13.9)): G.paint(on(a, b, c, d), 'tar')
    for z in (13.0, 17.0): G.paint((np.abs(Z - z) < .06) & (np.mod(X + .4, 4.6) < 1.8), 'line')
    for z in (13.8, 16.2): G.paint(np.abs(np.abs(Z - z) - .075) < .03, 'yellow')
    for z in (12.25, 17.75): G.paint(np.abs(Z - z) < .05, 'line')
    for x in (3.0, 10.2, 20.6, 27.4):
        for z in (12.12, 17.88): m = on(x - .4, z - .13, x + .4, z + .13); G.paint(m, 'iron'); G.paint(m & (np.mod(G.i, 2) == 0) & (np.abs(Z - z) < .08), 'onyx')
    for x, z in ((8.9, 13.2), (22.7, 16.9), (3.8, 17.2)): q = np.hypot(X - x, Z - z); G.paint(q < .42, 'iron'); G.paint((q < .30) & ((G.i + G.j) % 2 == 0), 'tar')
    b = on(13, 12, 17, 18); G.herringbone(b, *cross); G.Y[b] = 0
    for z0, z1 in ((12.3, 13.7), (16.3, 17.7)): G.paint(on(13, z0, 17, z1) & (np.mod(X - 13.05, .65) < .40), 'line')
    G.paint(on(13, 12, 13.1, 18) | on(16.9, 12, 17, 18), 'kerbstone')
    for s, x in ((-1, 13.0), (1, 17.0)):
        for k in range(1, 5): p, q = sorted((x + s * .25 * (k - 1), x + s * .25 * k)); m = r & (X > p) & (X < q); G.Y[m] = k - 1 if k < 4 else 3; G.paint(m, 'asphalt'); G.paint(m & (np.abs(np.mod(Z, 1.0) - .5) < .22 - .05 * k), 'line')
    med = on(-BIG, 14, 13, 16) | on(17, 14, BIG, 16); G.waves(med, median[0], median[1], per=1.6, high=.14, band=.22); G.paint(med & (np.abs(Z - 15) > .62), median[2]); G.paint(on(13.1, 14, 16.9, 16), median[2])


def kerbs(G, red=None):
    """edges of stone along road and median, studs before the crossing. Last, over all other ground"""
    on = G.on; X, Z = G.X, G.Z
    for z, s in ((12, -1), (14, 1), (16, -1), (18, 1)): m = ((Z - z) * s > 0) & ((Z - z) * s < .15); G.paint(m & ~((X > 13) & (X < 17) & ((z == 14) | (z == 16))), 'kerbstone')
    if red: G.paint(on(red[0], 18, red[1], 18.15) if len(red) == 2 else on(*red), 'redkerb')
    for z in (11.35, 18.15): m = on(13, z, 17, z + .50); G.paint(m, 'yellow'); G.paint(m & (np.mod(G.i, 3) == 0) & (np.mod(G.j, 3) == 0), 'line')


def far(R, box_, pave=(1.0, .94, .80), garden=(.42, .66, .30), north=6.9, town='gravel'):
    """the ground beyond the cubes, in the same colours, out to the town"""
    X0, X1, Z0, Z1 = box_; g = lambda m, q, y, c, d=2: [R.add(m, floor(a, b, c_, e, y).tint(c), dens=d, atlas=1, mirror=0) for a, b, c_, e in q]; side = lambda z0, z1: [(FAR[0], z0, X0, z1), (X1, z0, FAR[1], z1)]
    for z0, z1 in ((12, 14), (16, 18)): g('asphalt', side(z0, z1), -D, (.62, .66, .78))
    g('kerb', side(14, 16) + side(18, 18.3) + side(11.7, 12), 0, (1, .95, .85)); g('paving', side(north, 11.7) + side(18.3, 40), 0, pave); g(town, side(-30, north), 0, garden); g(town, [(X0, -30, X1, Z0)], 0, garden); g('paving', [(X0, Z1, X1, 60)], 0, pave)
    for z0, z1 in ((13.76, 13.82), (16.18, 16.24)): g('stucco', side(z0, z1), -D + .004, lin(0xf0b429), 0)
    R.add('stucco', join([floor(x, z - .06, x + 1.8, z + .06, -D + .004) for z in (13, 17) for a, b in ((FAR[0], X0 - 2), (X1, FAR[1] - 2)) for x in np.arange(a, b, 4.6)]).tint((.9, .88, .82)), dens=0, mirror=0)
    R.add('kerb', join([quad((a, -D, z), (b, -D, z), (b, 0, z), (a, 0, z)) for z in (12, 16) for a, b in ((FAR[0], X0), (X1, FAR[1]))]), dens=0, mirror=0)


def onward(R, z0, pave, band, x=15, wide=1.5, trees='cypress', size=.8, end=-27):
    """the way that goes on behind the north arch, so that one sees through it where it leads: paving with a band of colour, hedges, trees and lit lanterns to both sides"""
    g = lambda a, b, y, c, m='paving': R.add(m, floor(a, end, b, z0, y).tint(c), dens=2, atlas=1, mirror=0); g(x - wide - .5, x + wide + .5, .010, pave)
    for s in (-1, 1): a, b = sorted((x + s * (wide - .30), x + s * wide)); g(a, b, .016, band)
    put = putter(R); L = []
    for s in (-1, 1): put(f'onward_hedge{s}', *[(x + s * (wide + .95), z, 90 + 90 * (s > 0) * 2) for z in np.arange(z0 - 1.05, end, -2.06)], model='hedge', lo=True, mirror=0)
    for i, z in enumerate(np.arange(z0 - 1.6, end, -4.2)):
        put('onward_tree', *[(x + s * (wide + 1.9), z - 1.4, 40 * i + 90 * s, size * (1 + .06 * (i % 3))) for s in (-1, 1)], model=trees, lo=True, mirror=0, fine=1)
        for s in (-1, 1): L.append((x + s * (wide + .30), z))
    R.thing('onward_lamp', 'street_lamp_twin', lamp='lamp_streets', cut=1)
    for px, z in L[2:]: R.put('onward_lamp', px, z, 0, .85); R.lamp('point', 'lamp_streets', at=(px, 3.7, z), power=16, radius=.18, color=LAMP)


def putter(R):
    def put(name, *spots, model=None, lo=False, **k):
        R.thing(name, model, lo, **k)
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, float(x), float(z), float(r), float(s), y)
    return put


def row(x0, x1, z, step, y, s=1.0, r=0): return [(x, z, (r + 180 * (i % 2)), s, y) for i, x in enumerate(np.arange(x0 + step / 2, x1, step))]


def lamps(R, near, beyond, power=20):
    R.thing('street_lamp_twin', lamp='lamp_streets', cut=1)
    for x, z in [*near, *beyond]: R.put('street_lamp_twin', x, z, 0, 1.0); R.lamp('point', 'lamp_streets', at=(x, 4.35, z), power=power, radius=.18, color=LAMP)


def neon(H, name, dear=1, **k): return H.group('neon_' + name, lamp='lamp_signs', light=0, cut=1, gives=1, dear=dear, **k)      # goes with its sign


def totem(R, H, T, x, z, name, live, tone='sea', w=1.7, top=5.70, size=.42, font='marc', crown=None, spacing=1.0):
    """a tall sign that looks south: a living screen between slim panels, the name above it, bulbs"""
    W, G, S = T.pale_stone1, T.gold1, getattr(T, tone + '1'); q = (x - w, z - .3, x + w, z + .3); f = H.wall(x - w, 0, z + .3, 0); L = q_(2 * w)
    with H.group('pylon', cut=1, gives=1, dear=.7):
        block(H, T, q, [(0, .10, .10, T.base_stone), (.10, .90, .05, T.base_stone), (.90, .95, .10, W), (.95, .975, .075, G), (.975, 5.6, 0, T.stone), (4.70, 4.725, .025, G), (5.5, 5.55, .05, W), (5.55, 5.6, .10, W), (5.6, 5.625, .125, G), (5.625, 5.70, .15, W)]); H.box(x - 1.3, 1.25, z + .15, x + 1.3, 4.55, z + .35, T.onyx1); a, b = q_(w - 1.3), q_(w + 1.3); f.frame(a - 3, 47, b + 3, 185, 3, 3, G); f.frame(a - 6, 44, b + 6, 188, 3, 2, W); f.cells(q_(.25), 190, -1, L - q_(.25), 219, 0, S, 'full'); crown and crown(f, L)
    with neon(H, 'pylon', .7): [f.cells(q_(.25), v, 1, L - q_(.25), v + 1, 2, T.n_amber1) for v in (189, 219)]; [f.cells(u, v, 3, u + 2, v + 2, 4, T.n_amber1 if (v // 6) % 2 else T.n_white1) for v in range(48, 184, 6) for u in (a - 6, b + 4)]
    words(R, name, x, 4.90, z + .305, size=size, depth=.012, side=False, res=3, mat='glow_letters', cut=0, gives='pylon', font=font, spacing=spacing); R.add('p_screen', quad((x - 1.27, 1.28, z + .355), (x + 1.27, 1.28, z + .355), (x + 1.27, 4.52, z + .355), (x - 1.27, 4.52, z + .355), uv=((0, 0), (1, 0), (1, -1), (0, -1))), dens=0, live='screen:' + live, cut=0, gives='pylon')
    R.lamp('area', 'lamp_signs', at=(x, 2.9, z + .5), to=(.15, -.35, 1), power=14, size=(2.4, 3.2), color=(1, .74, .50))


def spill(R, a=(1, .36, .50), b=(.18, .5, 1), south=((15, 6.5, 33, 55, (1, .74, .40)), (3, 6, 31, 42, (1, .66, .42)), (27, 6, 31, 50, (.30, .55, 1)))):
    """what other houses throw onto the road from both sides and over the guest's shoulder"""
    S = lambda x, y, z, to, p, size, c: R.lamp('area', 'lamp_signs', at=(x, y, z), to=to, power=p, size=size, color=c)
    for x, y, z, p, c in south: S(x, y, z, ((15 - x) * .02, -.66, -1), p, (6, 2), c)
    S(-6, 5.5, 13, (1, -.45, .1), 45, (6, 3), a); S(35, 5.5, 17, (-1, -.45, -.1), 55, (6, 3), b)


def footbridge(R, H, T, x, z0, z1, text, y=3.55, w=2.2, tone='sea1', name='footbridge', stone='pale_stone', crown=None):
    """over both carriageways: a box of steel and glass on three piers, its name towards the crossing"""
    W, G, S, P = getattr(T, stone + '1'), T.gold1, getattr(T, tone), getattr(T, stone); h = w / 2; f = H.wall(x - h, y, z0, -90); L = q_(z1 - z0)
    with H.group(name, cut=1):
        for z in (z0 + .55, 15.0, z1 - .55): block(H, T, (x - .35, z - .35, x + .35, z + .35), [(0, .30, .10, T.base_stone), (.30, y - .30, 0, P), (y - .30, y - .275, .05, G), (y - .275, y, .30, W)])
        H.box(x - h, y, z0, x + h, y + .45, z1, P); H.box(x - h - .05, y + .40, z0 - .05, x + h + .05, y + .45, z1 + .05, W); H.box(x - h - .05, y, z0 - .05, x + h + .05, y + .05, z1 + .05, W); H.box(x - h, y + 2.2, z0, x + h, y + 2.35, z1, P); H.box(x - h - .10, y + 2.35, z0 - .10, x + h + .10, y + 2.40, z1 + .10, W); H.box(x - h - .125, y + 2.30, z0 - .125, x + h + .125, y + 2.325, z1 + .125, G)
        for s in (-1, 1):
            u = x + s * (h - .05)
            for i in range(9): z = z0 + .05 + (z1 - z0 - .10) * i / 8; H.box(u - .05, y + .45, z - .05, u + .05, y + 2.2, z + .05, T.bronze1)
            H.box(u - .05, y + 1.35, z0, u + .05, y + 1.40, z1, T.bronze1)
        c = L // 2; n = q_(1.75); f.cells(c - n - 3, 0, 0, c + n + 3, 18, 2, S); crown and crown((x - h - .10, z0 - .10, x + h + .10, z1 + .10), y + 2.40)
        for z in (z0, z1): H.box(x - h, y + .45, z, x + h, y + 2.2, z + (.10 if z == z0 else -.10), P)
    with H.group(name + '_lit', lamp='lamp_streets', light=0, cut=0): H.box(x - .15, y + 2.15, z0 + .3, x + .15, y + 2.2, z1 - .3, T.n_warm1)
    for s in (-1, 1): u = x + s * (h - .05); R.add('glass', quad((u, y + .45, z0), (u, y + .45, z1), (u, y + 2.2, z1), (u, y + 2.2, z0)), dens=0, mirror=0)
    words(R, text, x - h - .055, y + .13, (z0 + z1) / 2, -90, .24, .012, 'glow_letters', side=False); R.lamp('area', 'lamp_streets', at=(x, y + 2.1, (z0 + z1) / 2), power=30, size=(1.4, z1 - z0 - 1), color=(1, .84, .6))


def roundwords(R, t, x, z, r, size=.24, middle=180, step=None, mat='brass', y=.006, top=False):
    """flat letters let into the pavement along a ring; `middle`: bearing of the word's middle, 180 = south, read from outside the ring (or with top=True from the south, at the far side)"""
    n = len(t); a = step or math.degrees(size * .92 / r)
    for i, c in enumerate(t):
        if c == ' ': continue
        k = i - (n - 1) / 2; b = middle + (k if top else -k) * a; g = letters(c, size, .004, 'marc', res=2, faces='front').turn(-90, 'x'); rad = math.radians(b); px, pz = x + r * math.sin(rad), z - r * math.cos(rad)      # lies flat, its head to the north
        turn = -b if top else 180 - b; R.add(mat, at(g.move(0, 0, size / 2), 0, 0, 0, turn).move(px, y, pz), dens=0, mirror=0)
