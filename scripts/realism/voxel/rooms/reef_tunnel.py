"""The tunnel through the reef in cubes: a walk of black stone under a vault of glass and bronze across the floor of a sea; to the north a sunken temple, corals, a colossal face, stepped towers in the haze; right before the lens what is left of an old casino; at both ends gates of warm sandstone under roots."""
import math
import numpy as np
from shapes import quad, at
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_reef import *

X0, X1, Z0, Z1 = 2.8, 27.2, .3, 26.0; TOP = 7.9; HIGH, HALF, ZC = 3.15, 2.15, 15.0; BAYS = 8; RIBS = [X0 + (X1 - X0) * k / BAYS for k in range(BAYS + 1)]; WARM = (1, .74, .42); GLOW = (1, .82, .56); SEA = (.30, .80, 1.0); DEEP = (.10, .46, 1.0)
DYES = [0xff5a3c, 0xff8a1e, 0xf23c8c, 0x9a5cf0, 0xffcf3a, 0x2fc8b4, 0xff7fa8, 0x4a8cff, 0xe83a52, 0x7ad84a]


def ground(x, z):
    """how high the sea bed lies"""
    n = .10 * soft(x, z, 3.4, 5) + .028 * np.sin(z * 8 + 4.5 * soft(x, z, 1.6, 6) + x * .8); north = .16 + 1.15 * np.clip((11.6 - z) / 9.5, 0, 1) ** 1.4 + .35 * np.exp(-((x - 5) ** 2 + (z - 9.4) ** 2) / 5) + .45 * np.exp(-((x - 25) ** 2 + (z - 9.0) ** 2) / 6); south = -.12 - .55 * np.clip((z - 20.4) / 4, 0, 1); return np.where(z < ZC, north, south) + n


def build(R):
    R.volume = (3.4, 1.0, 26.6, 25.4, 2.05, [.4, 1.4, 2.9, 5.4]); R.world = None; R.cubes = True; R.even = True; R.cell = 60
    R.layers = {'always': dict(spp=24, gain=.85), 'lamp_day': dict(spp=20, gain=.85, less=2, share=[[-10, .30], [0, .55], [12, 1], [40, 1.1]])}; R.look = 'always+lamp_day'
    R.extra['materials'] = INKS | {'glass': dict(color=[.93, .97, .97], glass=True, metal=0, rough=.02, tint=.03, specular=.22)}; R.extra['grade'] = {'contrast': 1.24, 'sat': 1.12, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.extra['water'] = False
    box_ = ((X0, 0, 12.8), (X1, 3.2, 17.2)); R.probes = [((6.5, 1.7, 15), *box_), ((15, 1.7, 15), *box_), ((23.5, 1.7, 15), *box_)]
    R.camera = dict(roof=5.2, min=[X0 + 1.2, Z0 + 1], max=[X1 - 1.2, 36], margin=2.4, end=25.4, back=.10, walls=[X0, X1, Z1], pitch=13, dist=8.3, rise=.95); R.signed = ['mandalay_beach', 'shark_reef']; R.seats = []; R.keep = ['deepDiver:live:0.03', 'poolGary:live:0.025']; R.extra['sea'] = life()
    R.views = dict(game=((15, 3.1, 24.2), (15, 1.75, 14), 46), west=((6, 3.1, 24.2), (6, 1.75, 14), 46), east=((24, 3.1, 24.2), (24, 1.75, 14), 46), head=((15, 2.0, 14.5), (15, 2.6, 6), 60), along=((24, 1.8, 15.2), (4, 1.7, 14.6), 60), plan=((15, 25, 13.1), (15, 0, 13), 60))
    H = R.hall = masonry.Hall((1.2, -.9, -.2), (28.8, 8.2, 26.6)); H.seeds = [(15, 2, 15), (15, 4, 22), (15, 5, 9), (2.0, 1.5, 15), (28.0, 1.5, 15)]; T = reef(H); H.fields[''] = {'cut': 0}
    # what lies behind the glass is not looked for in the polished floor (dry), and phones have it in larger blocks
    R.coarse = dict(twice=dict(bed=(4, None), ruins=(4, None)))
    with H.group('bed', dry=1, cut=0): bed_(H, T)
    with H.group('flanks', dry=1, cut=0): sides(R, H, T)
    with H.group('ruins', dry=1, cut=0): temple(R, H, T)
    walk(R, H, T); vault(R, H, T); small(R, H, T); lights(R); growth(R)


def bed_(H, T):
    P = Plan(H); y = ground(P.X, P.Z); a = P.rect(-9, -9, 99, 99); P.put(a, T.sand, y); P.put(soft(P.X, P.Z, .55, 3) > .55, T.sand2); r = soft(P.X, P.Z, 2.2, 31) + .5 * soft(P.X, P.Z, .7, 32); k = (r > .52) & ((P.Z < 12.2) | (P.Z > 18.2)); P.put(k, T.reefrock, y + np.clip((r - .52) * .9, 0, .5)); t = P.rect(X0 - 2, 12.55, X1 + 2, 17.45); P.put(t, T.basalt, 0); P.pour()


def sides(R, H, T):
    H.box(0, -.9, -.2, X0, TOP + .3, 26.6, T.temple); H.box(X1, -.9, -.2, 29, TOP + .3, 26.6, T.temple); H.box(X0, -.9, -.2, X1, TOP + .3, Z0, T.abyss); H.box(X0, -.9, Z1, X1, TOP + .3, 26.6, T.abyss)
    # flanks of the temple north and south of the gates
    for x, a, s in ((X0, 90, 1), (X1, -90, -1)):
        w = H.wall(x, 0, ZC, a); q = lambda z: int(round((ZC - z) / CELL)) * s; lo, hi = sorted((q(Z0), q(11.4))); flank(H, T, w, lo, hi, 7, 132, seed=1 if s > 0 else 2); lo, hi = sorted((q(18.6), q(Z1))); flank(H, T, w, lo, hi, 7, 146, seed=3)
        # the gate: a tower that leaps forward, a door, over it the colossal face
        for i, (d, y0, y1, e) in enumerate(((.30, -.4, 3.45, 2.75), (.45, 3.45, 3.65, 2.95), (.30, 3.65, 6.9, 1.9), (.40, 6.9, 7.1, 2.1))): a0, a1 = sorted((x, x + s * d)); H.box(a0, y0, ZC - e, a1, y1, ZC + e, T.temple if i % 2 == 0 else T.carved1)
        f = H.wall(x + s * .30, 0, ZC, a)
        for q_0 in (-104, 76): f.cells(q_0, 0, 0, q_0 + 28, 138, 3, T.temple); f.cells(q_0 + 4, 20, 3, q_0 + 24, 120, 4, T.carved1); M = fishes(20, 24, 20); [masked(f, M == 1, q_0 + 4, v, 4, 5, T.fired1) for v in (26, 60, 94)]
        H.box(*sorted((x - s * 1.7, x + s * .66)), 0, 0, None) if 0 else None; c0, c1 = sorted((x - s * 1.45, x + s * .7)); H.box(c0, 0, ZC - 1.4, c1, 2.75, ZC + 1.4, None); H.box(c0, -.05, ZC - 1.4, c1, 0, ZC + 1.4, T.basalt)
        f.frame(-62, 0, 62, 114, 6, 3, T.bronze1); g = H.wall(x - s * 1.45, 0, ZC, a); g.cells(-60, 0, -4, 60, 112, 0, T.temple1); g.cells(-46, 0, 0, 46, 100, 3, T.carved1); g.cells(-40, 0, 0, 40, 94, 3, None); g.cells(-40, 0, -1, 40, 94, 1, T.verdigris1); g.cells(-1, 0, 1, 1, 94, 2, T.bronze1); g.frame(-36, 6, -4, 88, 2, 1, T.bronze1, 1); g.frame(4, 6, 36, 88, 2, 1, T.bronze1, 1)
        for u in (-20, 20): M = beast(0 if s > 0 else 1, 28, 34); masked(g, M == 1, u - 14, 44, 1, 2, T.bronze1)
        colossus(H, T, (x + s * .42, 3.62, ZC + .35), a - s * 24, 1.28, lit=True); roots(H, T, (x + s * .75, 7.4, ZC - 1.6), (s, 0), 3, 3.6, 11 + s); roots(H, T, (x + s * .42, 7.2, ZC + 1.9), (s, 0), 3, 4.6, 21 + s); roots(H, T, (x + s * .35, 7.0, 9.4), (s, 0), 4, 5, 31 + s); roots(H, T, (x + s * .35, 6.6, 21.5), (s, 0), 4, 5, 41 + s)


def temple(R, H, T):
    """what sank: the head, columns, a gate, stepped towers in the haze"""
    y = lambda x, z: float(ground(np.float64(x), np.float64(z)))
    for x, z, w, h in ((6.2, 2.4, 3.4, 5.2), (23.6, 2.2, 3.6, 5.8), (10.4, 1.5, 2.0, 4.2), (19.4, 1.5, 2.0, 4.6)): shrine(H, T, x, z, w, h, .7)
    for i in range(5): e = 3.4 - .42 * i; H.box(15 - e, .1, 6.0 - e * .72, 15 + e, .55 + .20 * i, 6.0 + e * .60, T.temple)
    M = fishes(144, 8, 24); w = H.wall(15, .95, 6.0 + (3.4 - .42 * 2) * .60, 0)
    colossus(H, T, (15, 1.30, 6.2), 0, 1.45, lit=True); roots(H, T, (15.9, 5.0, 7.0), (0, 1), 3, 3.4, 5)
    for x, z, h, b, n in ((11, 6.4, 5.2, None, 1), (19, 6.4, 5.2, 3.1, 2), (8, 5.6, 5.2, 2.0, 3), (22, 5.6, 5.2, None, 4), (5.0, 7.6, 4.6, None, 5), (25.0, 7.4, 4.6, 1.5, 6)): column(H, T, x, z, h, .42, y(x, z) - .15, b, n)
    # figs that split the ruins: roots down the shrines and the whole columns
    for x, y1, z, n, l, q in ((6.2, 5.6, 4.6, 4, 4.2, 61), (23.6, 6.0, 4.4, 4, 4.6, 62), (11, 5.0, 6.95, 2, 3.8, 63), (22, 5.6, 6.15, 2, 4.2, 64), (13.6, 4.4, 7.3, 2, 2.8, 65)): roots(H, T, (x, y1, z), (0, 1), n, l, q)
    H.box(4.2, y(5, 7.6) + 4.4, 7.1, 6.0, y(5, 7.6) + 4.75, 8.1, T.temple); H.box(21.2, y(22, 5.6) + 5.0, 5.0, 22.9, y(22, 5.6) + 5.4, 6.2, T.temple)
    # a drum that rolled, blocks
    for x, z, r, l in ((9.2, 9.6, .36, 1.0), (20.6, 9.8, .36, .8)): H.shape_(x - l / 2, 0, z - .5, x + l / 2, 1.2, z + .5, T.carved1, lambda X, Y, Z: np.hypot(Y - y(x, z) - r * .7, Z - z) < r * (1 - .08 * (np.cos(np.arctan2(Y - y(x, z) - r * .7, Z - z) * 12) < -.5)))
    for x, z, e in ((17.4, 9.9, .32), (12.2, 9.2, .28), (6.4, 11.2, .25), (23.4, 11.0, .3)): H.box(x - e, 0, z - e * .8, x + e, y(x, z) + e * 1.1, z + e * .8, T.temple1)


def walk(R, H, T):
    """the way: black stone with a wave of brass, borders of warm slabs, curbs with fishes"""
    G = Ground(H, (1.2, 12.6, 28.8, 17.4), TONES + ['temple', 'carved', 'basalt', 'water_stone', 'verdigris', 'fired', 'bronze', 'hollow']); on = G.on; X, Z = G.X, G.Z; G.slabs(on(-9, 0, 99, 99), 'carved', 14, 'hollow'); m = on(-9, 13.55, 99, 16.45); G.slabs(m, 'basalt', 20, 'water_stone')
    for z in (13.55, 16.45): G.paint(np.abs(Z - z) < .08, 'bronze')
    for z, s in ((13.95, 1), (16.05, -1)):
        u = np.mod(X, 1.0) - .5; r = np.hypot(u, (Z - z) * 1.0); a = np.arctan2((Z - z) * s, u); G.paint(m & (np.abs(Z - z) < .26) & (np.abs(np.mod(r - a * .16 / math.pi, .16) - .08) < .040) & (r < .30), 'bronze'); G.paint(m & (np.abs(Z - z + s * .24) < .028), 'bronze')
    # fishes that swim along the middle, a ring under each rib
    for k in range(BAYS):
        c = (RIBS[k] + RIBS[k + 1]) / 2; u, v = X - c, Z - 15; q = 1 if k % 2 else -1; u = u * q
        body = np.hypot(u / .62, v / .24) < 1; tail = (u < -.48) & (u > -.92) & (np.abs(v) < (-u - .38) * .60); G.paint(body | tail, 'verdigris' if k % 2 else 'bronze'); G.paint(body & (np.abs(np.mod(u + np.abs(v) * .8, .2) - .1) < .03) & (u < .2), 'basalt'); G.paint(np.hypot(u - .40, v + .06) < .05, 'basalt')
    for x in RIBS[1:-1]: d = np.hypot(X - x, Z - 15); G.paint((d < .44) & (d > .33), 'bronze'); G.paint(d < .22, 'verdigris')
    with H.group('floor', mirror=1, cut=0): G.lay(T)
    for z0, z1, h, s in ((12.60, 12.95, .45, 1), (17.05, 17.40, .30, -1)):
        H.box(X0, 0, z0, X1, h, z1, T.temple1); H.box(X0, h - .05, z0 - .025, X1, h, z1 + .025, T.carved1); w = H.wall(15, 0, z1 if s > 0 else z0, 0 if s > 0 else 180); n = q_((X1 - X0) / 2) - 24; M = fishes(2 * n, q_(h) - 5, 24 if s > 0 else 18); w.cells(-n, 2, 0, n, 3, 1, T.bronze1); masked(w, M == 1, -n, 2, 0, 1, T.fired1)
    with H.group('kerb_light', light=0, cut=0): H.box(X0 + .6, .02, 12.95, X1 - .6, .045, 12.975, T.aqua_glow1); H.box(X0 + .6, .02, 17.025, X1 - .6, .045, 17.05, T.aqua_glow1)


def vault(R, H, T):
    P, f = arch(HIGH, HALF)
    for k, x in enumerate(RIBS[1:-1]):
        with H.group(f'rib{k}', cut=1, gives=1): rib(H, T, x, ZC, HIGH, HALF, .125, .10)
        with H.group(f'ribglow{k}', light=0, cut=0, mirror=1): H.box(x - .025, HIGH - .025, ZC - .9, x + .025, HIGH, ZC + .9, T.ember1)
    with H.group('ridge', cut=0): H.box(X0 + .5, HIGH, ZC - .05, X1 - .5, HIGH + .05, ZC + .05, T.verdigris1)
    for s, n in ((-1, 'north'), (1, 'south')):
        pts = [(z, y) for z, y in P if (z <= .01 if s < 0 else z >= -.01)]
        for (za, ya), (zb, yb) in zip(pts[:-1:2], pts[2::2]): R.add('glass', quad((X0 + .5, ya, ZC + za), (X1 - .5, ya, ZC + za), (X1 - .5, yb, ZC + zb), (X0 + .5, yb, ZC + zb)), dens=0, mirror=0)


def plaque(R, H, T, x, z, text, name, wide=1.3):
    """a sign that hangs in the vault before a gate"""
    with H.group(name, cut=1, gives=1): H.box(x - wide / 2, 2.38, z - .05, x + wide / 2, 2.74, z, T.water_stone1); w = H.wall(x, 2.38, z, 0); n = q_(wide / 2); w.frame(-n, 0, n, 14, 1, 1, T.bronze1); [H.box(x + s * wide * .36 - .0125, 2.74, z - .05, x + s * wide * .36 + .0125, 3.10, z - .025, T.bronze1) for s in (-1, 1)]
    words(R, text, x, 2.475, z + .004, size=.19, depth=.012, mat='glow_letters', res=3, side=False, cut=0, gives=name)


def small(R, H, T):
    put = putter(R); plaque(R, H, T, 4.55, 14.3, 'Shark Reef', 'sign_w'); plaque(R, H, T, 25.45, 14.3, 'Pool Deck', 'sign_e')
    put('photo_kiosk', (10.5, 13.55), crisp=1); put('shark_jaws', (19.5, 13.5), crisp=1); words(R, 'SAY FINS', 10.5, 1.555, 13.55 + .215, size=.085, depth=.004, mat='glow_letters', side=False, res=3)
    words(R, 'STAND HERE. SMILE.', 19.5, .035, 13.5 + .447, size=.05, depth=.004, mat='glow_letters', side=False, res=3)
    for name, x, a, b in (('panel_tiger', 6.2, 'SAND TIGER', 'Looks furious. Is not.'), ('panel_hammer', 13.6, 'HAMMERHEAD', '360 degree vision. Saw you.'), ('panel_ray', 16.4, 'EAGLE RAY', 'Flies. Do not tell birds.'), ('panel_turtle', 23.6, 'GREEN TURTLE', 'Checked in in 1974')):
        put(name, (x, 13.4), crisp=1); words(R, a, x, .72 + .137, 13.4 + .041, size=.062, depth=.004, mat='glow_letters', side=False, res=3); words(R, b, x, .72 + .078, 13.4 + .041, size=.042, depth=.004, mat='glow_letters', side=False, res=3)
    put('reef_bench', (7.6, 16.4), (15.5, 16.4), (22.6, 16.4))
    # the old casino on the sea bed
    put('deep_slot', (8.4, 19.0, 4, .92, -.14), crisp=1); put('deep_wheel', (13.4, 19.3, 0, .92, -.12), crisp=1); put('deep_sign', (17.6, 19.3, -4, 1, -.16), crisp=1); put('car_cabrio', (22.6, 20.1, 98, .92, -.30)); put('deep_dice', (15.4, 18.7, 0, .8, -.12), (11.2, 18.6, 40, .8, -.12)); put('reef_urn', (19.7, 18.6, 40, 1, -.12), (5.4, 18.8, -30, 1, -.12))


def dyed(R, name, k): R.thing(f'{name}_{k}', name, False, tint=[1.15 * c for c in lin(DYES[k])[:3]], mirror=0)


def growth(R):
    """corals: thick at the foot of the glass and on the rocks, thinner into the haze"""
    put = putter(R); g = np.random.default_rng(12); names = ['coral_stag', 'coral_table', 'coral_fan', 'coral_tube', 'coral_brain', 'coral_finger', 'coral_anemone', 'coral_barrel']; done = []; y = lambda x, z: float(ground(np.float64(x), np.float64(z)))
    solid = [(15, 6.2, 2.9), (11, 6.4, .8), (19, 6.4, .8), (8, 5.6, .8), (22, 5.6, .8), (5, 7.6, .8), (25, 7.4, .8), (9.2, 9.6, .7), (20.6, 9.8, .7), (6.2, 2.4, 2), (23.6, 2.2, 2), (15, 1.6, 2)]
    def grow(x, z, s, near):
        if any(math.hypot(x - a, z - b) < c + .3 * s for a, b, c in solid) or any(math.hypot(x - a, z - b) < .40 * (s + t) for a, b, t in done): return
        done.append((x, z, s)); k = names[int(g.integers(8))]; q = int(g.integers(5)) * 2 + names.index(k) % 2; dyed(R, k, q); R.put(f'{k}_{q}', float(x), float(z), float(g.uniform(-35, 35) if k == 'coral_fan' else g.uniform(0, 360)), float(s), y(x, z) - .05)
    for _ in range(420): x = g.uniform(X0 + .6, X1 - .6); z = 12.2 - abs(g.normal()) * 1.6; z > 7.5 and soft(np.float64(x), np.float64(z), 2.2, 31) > -.35 and grow(x, z, g.uniform(.65, 1.25), True)
    for _ in range(90): grow(g.uniform(X0 + .8, X1 - .8), g.uniform(3.4, 7.6), g.uniform(1.1, 1.8), False)
    for x, z, s in ((3.9, 18.2, .7), (6.9, 18.3, .55), (10.0, 18.2, .5), (12.2, 18.0, .4), (15.9, 18.0, .4), (19.0, 18.2, .5), (24.8, 18.2, .7), (26.2, 18.6, .9), (3.6, 19.4, .9), (11.6, 20.3, .8), (15.6, 20.4, .8), (19.6, 20.6, .8), (6.4, 20.6, .9), (25.6, 20.6, 1.0)): grow(x, z, s, True)
    put('sea_weed', *[(x, z, a, s, y(x, z) - .08) for x, z, a, s in ((4.2, 10.4, 0, 1), (4.7, 9.8, 80, 1.2), (9.9, 7.6, 30, 1.1), (20.2, 7.8, 200, 1.1), (25.6, 10.2, 120, 1.0), (25.1, 9.7, 10, 1.2), (12.6, 8.4, 70, .9), (17.6, 8.2, 260, .9), (3.9, 6.0, 0, 1.4), (26.2, 5.4, 0, 1.4))], mirror=0)
    for x, z, c in ((9.6, 18.0, 0), (16.9, 18.1, 1), (21.0, 18.0, 8), (7.8, 12.1, 0), (21.6, 12.0, 4)): dyed(R, 'sea_star', c); R.put(f'sea_star_{c}', x, z, 40 * x, 1.2, y(x, z))


def lights(R):
    L = lambda x, y, z, to, p, size=(1, 1), c=WARM, layer='always': R.lamp('area', layer, at=(x, y, z), to=to, power=p, size=size, color=c); S = lambda x, y, z, to, p, a=70, c=WARM, layer='always': R.lamp('spot', layer, at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.08, color=c)
    # the sea is the lamp: broad light from the surface, bluer by night
    for x in (7, 15, 23):
        for z, p in ((5, 80), (11, 62), (20.5, 48)): L(x, 7.6, z, (0, -1, .05), p * 1.5, (6.5, 4.5), SEA, 'lamp_day')
        L(x, 7.5, 9, (0, -1, .1), 60, (6, 8), DEEP); L(x, 4.6, 24.4, (0, -.45, -1), 13, (5, 1.2), (.62, .88, 1.0))
    # shafts on the face, the towers and columns
    S(12.2, 7.4, 11.5, (.52, -.72, -1), 190, 36, (.75, .95, 1.0)); S(17.6, 1.2, 10.4, (-.5, .42, -1), 38, 50, WARM); S(12.4, 1.1, 10.2, (.5, .45, -1), 26, 50, (1, .62, .32))
    for x, z in ((11, 6.4), (19, 6.4), (8, 5.6), (22, 5.6), (5, 7.6), (25, 7.4)): S(x + .5, .9, z + 1.6, (-.22, 1, -.75), 18, 62, (.45, .95, 1.0))
    for x, c in ((6.2, (.25, .85, 1)), (23.6, (.25, .85, 1)), (15, (.4, .9, 1))): S(x, .9, 5.0, (0, .8, -1), 30, 80, c)
    # the walk: small warm lamps under the ribs, a wash from the ridge for faces
    for x in RIBS[1:-1]: S(x, HIGH - .08, ZC, (0, -1, 0), 18, 118, GLOW); L(x, HIGH - .10, ZC + .9, (0, -.6, -1), 5, (.8, .15), GLOW)
    for x in RIBS[:-1]: L(x + 1.5, HIGH - .15, 16.2, (0, -.55, -1), 7, (2.2, .2), (1, .90, .76))
    S(10.5, 3.0, 14.9, (0, -.8, -1), 14, 50, GLOW); S(19.5, 3.0, 15.0, (0, -.9, -1), 34, 70, GLOW); [S(x, 2.9, 14.6, (0, -1, -.75), 12, 46, GLOW) for x in (6.2, 13.6, 16.4, 23.6)]
    # gates and their faces
    for x, s in ((X0, 1), (X1, -1)): S(x + s * 2.6, 3.4, 17.4, (-s * .8, .75, -.9), 26, 74, WARM); S(x + s * 1.5, 3.4, 13.0, (-s * .4, 1, .7), 17, 70, (1, .55, .25)); L(x - s * .3, 2.6, ZC, (0, -1, 0), 15, (1.2, 2.2), GLOW); [S(x + s * .9, .4, z, (-s * .35, 1, 0), 9, 80, WARM) for z in (8.5, 10.6, 19.6, 22.4)]; [S(x + s * 3.0, 5.6, z, (-s * 1, -.45, 0), 44, 80, (.62, .94, 1)) for z in (10.0, 20.4, 23.4)]
    # the casino before the lens: a lamp on each piece
    for x, p, c in ((8.6, 60, (1, .86, .66)), (13.4, 52, (1, .90, .74)), (17.6, 40, (.6, .92, 1)), (22.6, 64, (1, .84, .64)), (4.6, 34, (.5, .9, 1)), (26, 30, (.5, .9, 1))): S(x, 4.6, 22.3, (0, -1, -.80), p * .5, 56, c)


def life():
    """what swims (docs/js/gfx/voxel/sea.js)"""
    cast = [('sea_whale', (15, 5.4, 5.6), (9.5, 2.4), .62, dict(lift=.4, bob=.25, **{'from': .1})), ('sea_manta', (13, 5.0, 8.6), (8.2, 2.6), -.75, dict(bob=.4, **{'from': .55})), ('sea_manta', (20, 5.9, 5.4), (4.6, 1.8), .6, dict(s=.72, bob=.3)),
        ('sea_shark', (15, 2.6, 10.6), (9.4, 1.35), .85, dict(bob=.2, **{'from': .20})), ('sea_shark', (12.5, 4.25, 13.4), (7.6, 2.9), -.8, dict(s=.95, bob=.12, **{'from': .82})), ('sea_hammer', (17, 3.6, 9.4), (7.8, 2.2), -.95, dict(bob=.3, **{'from': .70})), ('sea_ray', (10.5, 1.9, 10.9), (5.2, 1.0), .8, dict(bob=.25)), ('sea_ray', (15, 4.5, 15.2), (8.6, 2.4), .7, dict(s=.9, bob=.2, **{'from': .3})), ('sea_turtle', (20.8, 2.7, 11.1), (3.8, .9), -.42, dict(bob=.35, **{'from': .4})), ('sea_turtle', (7.5, 4.3, 12.6), (3.4, 2.0), .38, dict(s=.8, bob=.3)), ('sea_grouper', (22.4, 1.0, 19.0), (3.4, .5), .30, dict(bob=.08, s=.8))]
    shoals = [('fish_jack', 34, (10, 3.4, 10.4), (5.6, 1.4), .95, (.55, .5, 1.3), {}), ('fish_tang', 18, (20.5, 1.7, 11.5), (3.4, .55), -.55, (.35, .35, .8), {}), ('fish_blue', 16, (13.0, 1.5, 11.6), (3.6, .5), .5, (.35, .35, .8), {}), ('fish_anthia', 46, (15, 2.3, 9.0), (4.6, 1.0), .6, (.8, .6, 1.2), {}), ('fish_anthia', 26, (6.0, 1.9, 10.9), (2.2, .7), -.5, (.5, .4, .8), {}), ('fish_idol', 9, (15, 2.9, 11.6), (6.4, .8), .45, (.4, .45, .9), {}), ('fish_parrot', 7, (23, 2.0, 11.2), (2.6, .9), .5, (.5, .4, 1.0), {}), ('fish_clown', 9, (17.2, .85, 11.9), (1.1, .25), .3, (.2, .18, .5), {}), ('fish_jack', 22, (18, 5.4, 11.0), (7.0, 2.6), -.9, (.6, .5, 1.4), {}),
        ('fish_tang', 9, (10.5, .9, 18.6), (4.4, .35), .45, (.18, .22, .7), {}), ('fish_clown', 8, (17.6, .75, 18.5), (1.6, .3), -.3, (.18, .2, .5), {}), ('fish_blue', 8, (20.8, 1.05, 18.7), (4.2, .4), -.45, (.2, .2, .7), {})]
    return dict(depths=[.016, .125, .200, .105], pane=12.9, net=[.75, .34], floor=.2, sky=[.55, 1.0, 1.10], cast=[{'is': n, 'at': at_, 'r': r, 'v': v, **k} for n, at_, r, v, k in cast], shoals=[{'is': n, 'n': c, 'at': at_, 'r': r, 'v': v, 'spread': s, 'bob': .15, **k} for n, c, at_, r, v, s, k in shoals],
        jellies=[dict(box=[24.0, 2.6, 9.0, 26.4, 6.2, 11.8], n=6, s=.8, cube=.045, tones=[[0xff9ac8, 0xffd0a0], [0xb48cff, 0xff9ad8]]), dict(box=[3.6, 3.0, 8.4, 5.4, 6.4, 11.4], n=5, s=.75, cube=.045, tones=[[0x8ce8ff, 0xffe0b0], [0xffb27a, 0xff7f9a]])], top=dict(y=TOP, box=[X0, Z0, X1, 14]), shafts=[[x, z, w, .16] for x, z, w in ((5.6, 6.4, .5), (9.0, 9.0, .7), (12.4, 6.0, .9), (14.6, 9.6, .5), (17.6, 7.4, .8), (20.8, 9.2, .6), (23.6, 6.2, .8), (25.6, 9.6, .4))], bubbles=[[7.4, .3, 11.4, 5], [14.2, .4, 11.2, 5], [22.8, .4, 10.8, 5], [9.2, .6, 19.2, 3.0], [21.2, .3, 20.0, 3.0], [24.6, .2, 19.6, 2.6]])
