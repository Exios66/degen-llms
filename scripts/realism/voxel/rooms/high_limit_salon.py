"""The high limit salon in cubes: hushed, black lacquer and rosewood, walls of painted silk with trees in blossom, lattices before lamplight, a round gate to the Foundation Room, a vault of gold leaf with a great lustre,
tables on black stone inlaid with gold, machines in alcoves, a private cage, a bar before lit onyx, a pool with koi round an old bonsai under a rain of crystal. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
import drawings_salon as art
import ornament as orn
from cubes_salon import *
from main_resort import tiles, rug, leather

H_ = 4.8; X0, X1, Z0, Z1 = 6, 24, 3, 28; HALL = (X0, Z0, X1, Z1); TOP = 4.35; BAND = 3.62; VAULT = (9.5, 7.4, 21.5, 18.4); COURT = (13.8, 16.9, 17.2, 19.5)


def build(R):
    R.volume = (6.5, 3.6, 23.5, 27.6, 1.9, [.4, 1.3, 2.7, 4.2]); R.layers = {'always': dict(spp=24)}; R.world = None; R.cubes = True; R.even = True; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}; R.coarse = dict(least=dict(cage=2, lustre=2), flat=('rugs',), drop=('rain',))
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.24, 'sat': 1.08, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 7, 'small': .17, 'shade': 7, 'lost': .006}; R.white = (1.62, 1.72, 1.92); R.cell = 60; box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15.5, 2.2, 22), *box_), ((15.5, 2.4, 11), *box_), ((8.4, 2.2, 13.6), *box_), ((21.8, 2.2, 13.6), *box_)]
    R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09], upright=-1.1); R.signed = ['foundation_room']; R.seats = []; R.keep = []
    R.views = dict(game=((15.5, 2.9, 27.4), (15.5, 2.0, 18), 46), south=((15.5, 2.9, 33.4), (15.5, 2.0, 24), 46), tables=((15.5, 2.9, 19.2), (15.5, 2.0, 10), 46), west=((9.4, 2.9, 20.4), (8.6, 2.0, 11), 46), east=((21, 2.9, 20.4), (21.8, 2.0, 11), 46), cage=((9.5, 2.9, 13), (9.4, 2.0, 4), 46), bar=((21, 2.9, 13), (21, 2.0, 4), 46), gate=((15.5, 2.9, 13.2), (15.5, 2.0, 4), 46), piano=((9.8, 2.9, 32), (9.6, 2.0, 23), 46), lounge=((20.8, 2.9, 32), (20.8, 2.0, 23), 46), plan=((15, 25, 15.6), (15, 0, 15.5), 60), up=((15.5, 1.7, 21), (15.5, 5.0, 12), 60))
    H = R.hall = masonry.Hall((3.2, -.2, -.6), (26.8, 6.6, 30)); H.seeds = [(15.5, 2, 21.5)]; T = salon(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); overhead(R, H, T); ground(R, H, T); north(R, H, T); tables(R, H, T); machines(R, H, T); court(R, H, T); south(R, H, T)


def calm(w, d):
    """one deep field with a double line of gold and a cloud in every corner"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); b = carpets.edge(np.ones((w, d), bool)); C = np.zeros((w, d), int); C[b < 12] = 1; C[(b == 12) | (b == 3) | (b == 4)] = 2; C[b == 15] = 2; C[(b > 5) & (b < 11) & (np.mod(i + j, 14) < 3)] = 4
    q = art.cloud(np.minimum(i, w - 1 - i) - 34., np.minimum(j, d - 1 - j) - 30., 18); C[(q == 1) & (b > 16)] = 2; C[(q == 2) & (b > 16)] = 5; return C


def shell(R, H, T):
    S = T.painted[0]; H.carve((X0, 0, Z0), (X1, H_, Z1), T.rosewood); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.rosewood); W = H.walls(HALL); n, w, e, s = (W[k][0] for k in 'nwes'); un = lambda x: x - X0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0; us = lambda x: X1 - x; wall_ = lambda *a, **k: silkwall(R, T, *a, h=TOP, top=BAND, **k)
    H.carve((14, 0, 26), (17, H_, 29.4), T.rosewood); H.box(14, 0, 27.95, 17, H_, 29.4, None)
    wall_(n, 0, un(13.55), [4, 7, 9], lit=.4); wall_(n, un(17.45), un(24), [8, 4, 12], lit=.4); wall_(n, un(13.55), un(17.45), None, bay=9, lit=.4)
    wall_(w, uw(9.7), uw(3), [3, 11, 7, 12]); wall_(w, uw(18.1), uw(9.7), [4, 8, 13, 16, 19], low=2.6); wall_(w, uw(22.0), uw(18.1), None, bay=4); wall_(w, uw(28), uw(22.0), [9, 6, 17, 4])
    wall_(e, ue(3), ue(9.7), [12, 9, 16, 4]); wall_(e, ue(9.7), ue(18.1), [7, 13, 4, 22, 8], low=2.6); wall_(e, ue(18.1), ue(22.0), None, bay=4); wall_(e, ue(22.0), ue(28), [17, 3, 8, 11]); wall_(s, 0, us(17.2), None, lit=0); wall_(s, us(13.8), us(6), None, lit=0)
    cornice(H, T.rose.dark, HALL, H_, .72)
    # the round gate and the little room behind it
    H.carve((13.4, 0, .9), (17.6, 3.7, 2.65), T.cinnabar); moongate(R, T, 15.5, Z0, 1.50, 1.85, .4); b = H.wall(15.5, 0, .9, 0); leather(R, H, T, b, 2.2, 2.7); B = lattice(T, 40, 100, 40); [b.stamp(B, a, 6, 0) for a in (-88, 48)]; [b.cells(a - 2, 0, 0, a + 42, 6, 2, T.lacquer1) for a in (-88, 48)]
    R.lamp('area', at=(15.5, 3.6, 1.8), power=6.5, size=(3.0, .8), color=GLOW); sign(R, T, 'Foundation Room', 15.5, 4.02, Z0 + .14, 0, 3.7, .44, T.lacquer1, .25, .12, both=False, tone=(1., .72, .40))
    # paintings, each with its lamp
    for x, r, P in ((X0, 90, art.favourite()), (X1, -90, art.lilies())): a = 1 if r == 90 else -1; picture(H, T, H.wall(x, 0, 20.2, r), 0, 2.32, P, 1, 1); W_ = H.wall(x, 0, 20.2, r); W_.cells(-14, q_(3.08), 0, 14, q_(3.08) + 2, 10, T.brass1); W_.cells(-13, q_(3.08) - 1, 6, 13, q_(3.08), 9, T.bulb1); R.lamp('area', at=(x + a * .55, 3.05, 20.2), to=(-a * .7, -.8, 0), power=2.2, size=(.05, 1.8), color=WARM)
    for x, z, r in [(X0, z, 90) for z in (8.6, 24.6)] + [(X1, z, -90) for z in (8.6, 24.6)] + [(x, Z0, 0) for x in (12.2, 18.8)][:0]: W_ = H.wall(x, 0, z, r); a = math.radians(r); sconce(H, T, W_, 0, 2.2); R.lamp('point', at=(x + .28 * math.sin(a), 2.37, z + .28 * math.cos(a)), power=.12, radius=.06, color=WARM)


def overhead(R, H, T):
    for x in (9, 15, 21): R.lamp('area', at=(x, 4.0, 27.6), to=(0, -.4, -1), power=13, size=(5.0, .5), color=WARM)      # from the front, or faces would lie in the dark
    for z, p in ((19.4, 11), (11.6, 9)):
        for x in (10.5, 20.5): R.lamp('area', at=(x, 4.3, z), to=(0, -.55, -1), power=p, size=(5.0, .4), color=WARM)
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.rosewood); H.box(14, H_, Z1, 17, H_ + .1, 29.4, T.rosewood); v = VAULT
        beams(R, T, (X0 + .4, Z0 + .4, X1 - .4, v[1] - .15), H_, (6, 1)); beams(R, T, (X0 + .4, v[3] + .15, X1 - .4, Z1 - .4), H_, (6, 3)); beams(R, T, (X0 + .4, v[1] - .15, v[0] - .15, v[3] + .15), H_, (1, 4)); beams(R, T, (v[2] + .15, v[1] - .15, X1 - .4, v[3] + .15), H_, (1, 4)); D = copy.copy(T.rose.dark); D.gold1 = T.leafed; D.cream = T.leafed; f = dome(R, D, v, H_, .30, 1.0, D)
        n, m = q_(f[2] - f[0]), q_(f[3] - f[1]); C = np.zeros((n, m), int); i, j = np.meshgrid(np.arange(n) - n / 2 + .5, np.arange(m) - m / 2 + .5, indexing='ij'); r = np.hypot(i / 1.12, j); C[np.abs(r - 118) < 1.5] = 1; C[np.abs(r - 124) < .8] = 2; a = np.arctan2(j, i / 1.12)
        for k in range(8): t = k * TAU_ / 8; q = art.cloud(i - 92 * 1.12 * math.cos(t), -(j - 92 * math.sin(t)), 26); C[q == 1] = 1
        ids = np.array([0, T.lacquer1.ids()[0], T.cinnabar1.ids()[0]], np.uint16)[C]; H.stamp(ids[:, None, :], H.c((f[0] + f[2]) / 2, 0) - n // 2, H.c(f[4], 1) - 1, H.c((f[1] + f[3]) / 2, 2) - m // 2)
    W = overfront(R, X0, X1, H_, 5.8, T.lacquer1); L = q_(X1 - X0)      # the board over the open front: lacquer, a hem of gold, lattices before a dark silk
    with H.group('overfront'):
        a = q_(H_) - 12; W.cells(0, a, 0, L, a + 2, 6, T.line1); W.cells(0, a + 2, 0, L, a + 10, 4, T.rosewood1); W.cells(0, a + 10, 0, L, a + 12, 6, T.line1); n = 9
        for i in range(n): p, q = L * i // n // 2 * 2, L * (i + 1) // n // 2 * 2; W.frame(p + 4, a + 18, q - 4, a + 46, 2, 2, T.line1); W.cells(p + 8, a + 22, 0, q - 8, a + 42, 1, T.painted[0]); m = (p + q) // 4 * 2; [W.cells(m - 8 + k, a + 32 - (8 - k), 1, m + 8 - k, a + 32 + (8 - k), 2 + k // 4, (T.line1, T.cinnabar1)[k // 4 % 2]) for k in (0, 4)]
    for x in (9, 15, 21): R.lamp('area', at=(x, H_ - .1, 27.88), to=(0, 1, -.75), power=1.6, size=(5.0, .06), color=WARM)
    lustre_(R, T, 15.5, f[4], 12.9, 1.55, 5, 1.35, 22); [lustre_(R, T, x, H_ + .25, 5.6, .85, 4, 1.05, 9) for x in (12.7, 18.3)]
    x, z = 15.5, 18.2      # crystal that rains over the court: threads too thin for large cubes, which leave them out
    with H.group('hoops', light=0, cut=0, mirror=0, hide=past(15.5, 18.5, 1.4)): [drum(H, x, z, a - .05, a, 4.70, 4.75, T.gold1) for a in (.55, 1.0, 1.4)]; H.box(x - 1.4, 4.725, z - .025, x + 1.4, 4.80, z + .025, T.brass1); H.box(x - .025, 4.725, z - 1.4, x + .025, 4.80, z + 1.4, T.brass1)
    with H.group('rain', light=0, cut=0, mirror=0, dear=2, hide=past(15.5, 18.5, 1.4)):
        g = np.random.default_rng(6)
        for a, n in ((.525, 14), (.975, 26), (1.375, 36)):
            for k in range(n): t = k * TAU_ / n; X, Z = x + a * math.sin(t), z + a * math.cos(t); long = .55 + .55 * (.5 + .5 * math.sin(t * 3 + a * 4)) + g.uniform(0, .25); H.box(X - .0125, 4.70 - long, Z - .0125, X + .0125, 4.70, Z + .0125, T.drops); H.box(X - .025, 4.64 - long, Z - .025, X + .025, 4.70 - long, Z + .025, T.drops)
    R.lamp('area', at=(15.5, 3.7, 18.2), power=6, size=(2.2, 2.2), color=GLOW)


def ground(R, H, T):
    z00 = .9; n, m = int((X1 - X0) / .05), round((29.4 - z00) / .05); X, Z = np.meshgrid(X0 + (np.arange(n) + .5) * .05, z00 + (np.arange(m) + .5) * .05, indexing='ij'); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); inn = lambda a, b, c, d: (X > a) & (X < a + c) & (Z > b) & (Z < b + d); stone = inn(9, 8, 12, 11) | inn(13.4, .9, 4.2, 2.1) | inn(14, 3, 3, 5) | inn(14, 19, 3, 10.4); pile_ = ~stone
    with H.group('floor_dark', mirror=.16, cut=0):
        F = art.plum(n, m); e = carpets.edge(stone); F[stone & (e < 9)] = 0; F[stone & ((e == 0) | (e == 7) | (e == 8))] = 1; run = np.abs(np.mod(i + j, 10) - 4.5) + np.abs(e - 3.5); F[stone & (e > 0) & (e < 7) & (run < 2.2)] = 3; tiles(H, F, [T.black, T.goldstone, T.white_stone, H.look([0x7a1a1c, 0x86221f], masonry.veins(20, 0, 4, 2), rough=.10, vary=.06, tilt=.12)], X0, z00, stone)
        H.box(13.6, -.05, 2.55, 17.4, 0, 3.05, T.lacquer1); [H.box(13.6, -.05, a, 17.4, 0, a + .10, T.goldstone) for a in (2.55, 2.95)]      # the sill of the round gate, over what the wall leaves open
    with H.group('pile', mirror=0, cut=0):
        wool = lambda *c: [H.look([v], rough=.97, vary=.12) for v in c]; C = art.clouds(n, m, 12, 30); e = carpets.edge(pile_); C[pile_ & (e < 7)] = 1; C[pile_ & ((e == 0) | (e == 6))] = 2; k = np.abs(np.mod(i + j, 10) - 4.5) + np.abs(e - 3); C[pile_ & (e > 0) & (e < 6) & (k < 2.4)] = 4; tiles(H, C, wool(0x26101f, 0x1f0c1a, 0x8a6430, 0x5a3f22, 0x6a2438, 0xa8707a, 0x24483e, 0xb8a488), X0, z00, pile_)
    with H.group('rugs', mirror=0, cut=0):
        w1 = lambda *c: [H.look([v], rough=.97, vary=.12, grain=1) for v in c]; ink = w1(0x14202c, 0x0c141e, 0xc8923e, 0xf0dfc2, 0x8c2436, 0x1e3040); jade = w1(0x123e38, 0x0b2a27, 0xc8923e, 0xf0dfc2, 0x9c3048, 0x1a5248); wine = w1(0x4a0f22, 0x300916, 0xb08440, 0xd8c6a6, 0x14383a, 0x58142a);
        for x in (11.2, 19.8): rug(H, carpets.deco(q_(5.0), q_(3.6)), x, 9.2, jade)
        rug(H, carpets.deco(q_(4.2), q_(3.0)), 15.5, 14.2, wine); rug(H, carpets.deco(q_(4.2), q_(2.6)), 11, 16.2, ink); rug(H, carpets.deco(q_(4.2), q_(2.6)), 20, 16.2, ink); rug(H, carpets.runner(q_(2.4), q_(8.0)), 15.5, 23.6, wine); rug(H, calm(q_(4.8), q_(4.4)), 9.4, 23.7, wine); rug(H, calm(q_(5.2), q_(4.2)), 20.8, 23.2, jade)


def north(R, H, T):
    P = copy.copy(T.rose); P.silk = T.painted[0]; P.carpet_red1 = T.lacquer1; P.burgundy1 = T.lacquer1; R.bold = dict(fat=.006, tone=(1., .80, .50), space=1.06)
    with H.group('cage', cut=1): till(R, P, 7.1, 11.3, 3.0, 5.0, 4.30, 2, 'Private Cage', name='fortune_favours', wide=3.6); R.bold = None; R.lamp('area', at=(9.2, 3.62, 5.5), to=(0, -.6, -1), power=2.2, size=(3.0, .05), color=WARM)
    put(R, 'monitor', (8.15, 4.35, 180, .9, 1.02), (10.25, 4.35, 180, .9, 1.02), lo=True, cut=1); put(R, 'safe', (10.7, 3.65), lo=True, cut=1)
    with H.group('posts', cut=1): [post(H, T, x, 3.6, y1=H_ - .10) for x in (13.3, 17.7)]
    shelves(R, T, 19.65, 23.9, 3.0, .95, 2.85, 3, .28, name='salon', seed=3, power=1.3)
    with H.group('bar', cut=1): longbar(R, T, 19.72, 23.6, 4.22, 4.85)
    put(R, 'bar_stool', (20.0, 5.32, 180), (21.0, 5.32, 176), (23.0, 5.32, 186), lo=True, tint=(.16, .42, .34)); put(R, 'glasses', (20.7, 4.6, 8, 1, 1.10), (22.6, 4.62, -6, 1, 1.10), model='glass_tumblers', lo=True); put(R, 'drum_lamp', (19.85, 4.55, 0, .8, 1.10), (23.35, 4.55, 0, .8, 1.10)); [R.lamp('point', at=(x, 1.42, 4.55), power=.25, radius=.1, color=COVE) for x in (19.85, 23.35)]
    put(R, 'champagne_tower', (19.6, 6.05, 0, .92)); R.lamp('spot', at=(19.6, 4.9, 6.4), to=(0, -1, -.1), power=14, angle=26, blend=.8, radius=.05, color=WARM); put(R, 'kentia', (6.45, 7.5, 40, .6), (23.6, 8.5, 210, .6), model='kentia_brass')


def tables(R, H, T):
    put(R, 'baccarat_table', (11.2, 8.8), (19.8, 8.8)); put(R, 'blackjack_table', (15.5, 13.75, 0, 1.04)); put(R, 'roulette_table', (11, 15.9)); put(R, 'poker_table', (20, 15.9, 0, 1.12))
    put(R, 'table_chair', *[(x, 10.1, r) for x, r in ((10.3, 176), (11.2, 180), (12.1, 186), (18.9, 176), (19.8, 180), (20.7, 186))], (14.4, 15.05, 165), (15.5, 14.95, 180), (16.6, 15.05, 195), (10.2, 16.95, 172), (11.8, 16.95, 186), (19.0, 16.9, 172), (20.0, 16.95, 180), (21.0, 16.9, 188), lo=True, tint=(.46, .10, .15))
    for x, z, p in ((11.2, 8.8, 30), (19.8, 8.8, 30), (15.5, 13.7, 26), (11, 15.9, 28), (20, 15.9, 28)): R.lamp('spot', at=(x, 4.7, z), power=p, angle=42, blend=.8, radius=.08, color=WARM)


def machines(R, H, T):
    """seven machines a side in alcoves of lacquer, a canopy of gold over them"""
    G, K, M = T.line1, T.lacquer1, T.rosewood1; zs = [10.4 + 1.15 * i for i in range(7)]
    for x, r, name in ((X0, 90, 'tower_gold'), (X1, -90, 'tower_reef')):
        a = 1 if r == 90 else -1; slots(R, T.rose, [(x + a * .5, z, r) for z in zs], 0 if a > 0 else 2)
        with H.group('alcoves', cut=0):
            w = H.wall(x, 0, 13.85, r); L = q_(4.05); w.cells(-L, 0, 0, L, q_(2.42), 2, K)
        with H.group(f'canopy_{name[6:]}', cut=0, gives=1, near=2.5):      # goes as a whole when the lens comes beside it
            w.cells(-L - 2, q_(2.42), 0, L + 2, q_(2.42) + 7, 26, K); w.cells(-L - 3, q_(2.42) - 1, 0, L + 3, q_(2.42), 27, G); w.cells(-L - 3, q_(2.42) + 7, 0, L + 3, q_(2.42) + 8, 27, G); w.stamp(lattice(T, 2 * L, 6, 14, back=0), -L, q_(2.42) + 1, 24); [w.cells(-L, q_(2.42) + 7, d, L, q_(2.42) + 8, d + 1, G) for d in (6, 20)]
            for k in range(8): u = round((-4.025 + 1.15 * k) / CELL); w.cells(u - 2, 0, 0, u + 2, q_(2.42), 22, M); w.cells(u - 1, 6, 22, u + 1, q_(2.42) - 1, 23, G)
        R.lamp('area', at=(x + a * .4, 2.38, 13.85), power=5, size=(.4, 7.8), color=COVE); screen(R, T, name, x + a * .02, 3.20, 13.85, r, 1.95, .65, .06, .8, frame=2)


def court(R, H, T):
    x, z = 15.5, 18.2; x0, z0, x1, z1 = COURT; r = 1.18
    with H.group('basin', cut=0):
        q = lambda e, y0, y1, look: H.shape_(x0 - e, y0, z0 - e, x1 + e, y1, z1 + e, look, lambda X, Y, Z: np.hypot(X - x, Z - z) > r); H.box(x0, 0, z0, x1, .025, z1, T.black1); q(-.05, 0, .06, T.black1); q(0, .05, .36, T.lacquer1); q(.025, .075, .10, T.gold1); q(.05, .36, .425, T.black1); q(.025, .335, .36, T.gold1); drum(H, x, z, r, r + .05, .40, .45, T.gold1)
        for w, L in H.faces(COURT).values(): n = q_(L); m = round(L / .55); [w.panel(round(n * k / m) + 2, 5, round(n * (k + 1) / m) - 2, 13, [(1, 1, T.gold1), (None, 1, T.cinnabar1)]) for k in range(m)]
        for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)): cx, cz = x + a * 1.42, z + c * 1.02; H.shape_(cx - .3, .40, cz - .3, cx + .3, .475, cz + .3, T.leaf1, lambda X, Y, Z: (np.hypot(X - cx, Z - cz) + .10 * dice(np.floor(X / .05).astype(int), 0, np.floor(Z / .05).astype(int), 3) < .20) & (np.hypot(X - x, Z - z) > r + .06))
        rock = H.look([0x4c4a48, 0x5c5a56, 0x3c3a3a], speck([2, 2, 1], 82, 3), rough=.85, vary=.1, grain=1); H.shape_(x - .6, .02, z - .5, x + .6, .62, z + .5, rock, lambda X, Y, Z: np.hypot((X - x) / .44, (Z - z) / .36) + (Y / .58) ** 2 * .7 + .16 * noise(X / .09, Y / .09, Z / .09, 6) < 1)
    with H.group('bonsai', cut=1, gives=1): bonsai(H, T, x, .50, z, 1.12)
    R.extra['pond'] = dict(at=[x, .33, z], r=round(r - .01, 3), floor=.03); R.lamp('area', at=(x, .30, z), to=(0, -1, .01), power=.5, size=(1.4, 1.4), color=(.6, 1, .95)); R.lamp('spot', at=(x, 4.6, z + 1.5), to=(0, -1, -.42), power=34, angle=38, blend=.8, radius=.08, color=(1, .94, .84))
    with H.group('boxes', cut=1): divider(R, T.rose, 9.68, 19.5, 3.8, 0, seed=2); divider(R, T.rose, 21.2, 19.5, 4.0, 0, seed=5)


def south(R, H, T):
    with H.group('vitrine', cut=1, gives=1):
        x, z = 11.2, 21.6; vitrine(R, T, x, z); bag = H.look([0xe8b23a, 0xdfa52e], speck([2, 1], 7), rough=.35, vary=.05, grain=1, coat=.5); red = H.look([0xb01c24], rough=.35, vary=.04, grain=1, coat=.5); H.box(x - .16, .925, z - .12, x + .16, .975, z + .12, T.black1)
        f = lambda X, Y, Z: (np.abs(X - x) < .19 - .02 * np.cos((Y - 1.22) * 8)) & (np.abs(Z - z) < .10 * np.sqrt(np.clip(1 - ((Y - 1.22) / .27) ** 2, 0, 1)) + .013); H.shape_(x - .22, .975, z - .13, x + .22, 1.475, z + .13, bag, f); H.shape_(x - .22, 1.075, z - .13, x + .22, 1.375, z + .13, red, f); H.shape_(x - .22, .975, z - .03, x + .22, 1.0, z + .03, T.gold1, f); H.shape_(x - .22, 1.45, z - .03, x + .22, 1.475, z + .03, T.gold1, f)
        words(R, 'B4', x, 1.155, z + .118, 0, .15, .008, 'enamel', tone=(.96, .82, .40)); words(R, 'on loan, 1999', x, .60, z + .455, 0, .075, .01, 'brass', wide=.62)
    put(R, 'concert_piano', (9.6, 23.6, 160), dear=1); R.lamp('spot', at=(10.2, 4.7, 23.6), power=17, angle=44, blend=.85, radius=.08, color=WARM); put(R, 'host_podium', (13.4, 21.4, 180, 1.1), cut=0)
    put(R, 'sofa_3', (20.8, 21.75), tint=(.17, .44, .35)); put(R, 'lounge_chair', (18.75, 23.6, 90), (22.85, 23.6, -90), tint=(.62, .13, .20)); put(R, 'coffee_table_round', (20.8, 23.6)); put(R, 'orchid_bowl', (20.8, 23.6, 20, .8, .425)); R.lamp('spot', at=(20.8, 4.7, 23.4), power=26, angle=46, blend=.85, radius=.08, color=WARM)
    for x, z, r in ((6.35, 20.2, 90), (23.65, 20.2, -90), (23.65, 26.2, -90)): W_ = H.wall(X0 if r == 90 else X1, 0, z, r); console(H, T, W_, 0); put(R, 'orchids', (x - .13 * (1 if r == 90 else -1), z, r + 20, .8, .825), model='orchid_bowl')
    rope(R, 14, 24.2, 90, 2, 1.0); rope(R, 17, 24.2, 90, 2, 1.0); put(R, 'kentia', (6.55, 27.0, 90, .72), model='kentia_brass'); put(R, 'ginger', (13.2, 26.3, 40, .85), (17.8, 26.3, 160, .85), model='ginger_pot', lo=True)
    for z in (21.4, 24.4, 27.0): R.lamp('spot', at=(15.5, 4.7, z), power=20, angle=46, blend=.85, radius=.06, color=WARM)
