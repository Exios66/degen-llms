"""The south casino floor in cubes: the reef. Walls of sea-green silk over mahogany, a round vault of sea light over the great wheel, lamps like jellyfish, arches of light over the aisles, a carpet of waves and shells,
the derby under its tote board, the dressage ring, two lounges round a bar with a roof of thatch. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
import ornament as orn
from cubes_seas import *
from main_resort import tiles, rug, leather

H_ = 5.2; X0, X1, Z0, Z1 = 2, 28, 2, 28; HALL = (X0, Z0, X1, Z1); FRIEZE = 4.05; TOP = H_ - .42
SEA = (.62, 1, .94); CORAL = (1, .56, .42)


def build(R):
    R.volume = (2.6, 2.6, 27.4, 27.6, 2.07, [.4, 1.3, 2.7, 4.4]); R.layers = {'always': dict(spp=24)}; R.world = None; R.cubes = True; R.even = True; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}; R.coarse = dict(least=dict(hut=3, arch9=2, arch19=2), flat=('rugs',))
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.22, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.white = (1.62, 1.72, 1.95); R.cell = 60; box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15.5, 2.2, 20.4), *box_), ((15.5, 2.4, 11), *box_), ((5.4, 2.2, 11.5), *box_), ((25.4, 2.2, 17.5), *box_)]
    R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 + .6, front=True); R.signed = ['main_resort', 'mandalay_place', 'house_of_blues', 'ultra_arena', 'mandalay_beach']; R.seats = [(3.3, 6.15), (26.7, 12.1), (26.7, 15.1)]; R.keep = []
    R.views = dict(game=((15.5, 2.9, 27.8), (15.5, 2.0, 18), 46), enter=((15.5, 2.9, 13.6), (15.5, 2.0, 4), 46), wheel=((15.5, 2.9, 21), (15.5, 2.0, 12), 46), west=((7.6, 2.9, 17), (6, 2.0, 7), 46), east=((23, 2.9, 17.5), (23.5, 2.0, 8), 46), bar=((15.5, 2.9, 33), (15.5, 1.8, 23), 46), lounge=((10, 2.9, 28.6), (14.5, 2.1, 22), 50), plan=((15.5, 25, 15.6), (15.5, 0, 15.5), 62), up=((15.5, 1.7, 20.5), (15.5, 5.6, 12), 60))
    H = R.hall = masonry.Hall((-.8, -.2, -.6), (30.8, 7.6, 30)); H.seeds = [(15.5, 2, 20.6)]; T = seas(H); T.silk_wall = T.silk_sea
    shell(R, H, T); overhead(R, H, T); ground(R, H, T); north(R, H, T); wheel_(R, H, T); west(R, H, T); east(R, H, T); lounges(R, H, T)


def shell(R, H, T):
    S = T.silk_wall; H.carve((X0, 0, Z0), (X1, H_, Z1), S); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, S); W = H.walls(HALL); un = lambda x: x - X0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0; us = lambda x: X1 - x
    H.carve((14, 0, 26), (17, H_, 29.4), S); H.box(14, 0, 27.95, 17, H_, 29.4, None); H.carve((14, 0, .9), (17, 3.35, 2), T.mahogany)
    cuts = dict(n=[(15.5, 1.8), (9, 2.6), (21.5, 3.1)], w=[(23.5, 1.75)], e=[(23.5, 1.75), (7.5, 1.75)], s=[(15.5, 1.75)]); posts = dict(n=[2.4, 6.1, 11.95, 13.3, 17.7, 18.05, 24.9, 27.6], w=[8.6, 11.2, 15.7, 20.9, 26.2], e=[3.2, 5.45, 9.45, 18.3, 21.4, 25.6], s=[3.4, 8.2, 13.2, 17.8, 22.8, 27.6]); posts['n'] = [2.4, 6.1, 24.9, 27.6]
    for k, u in (('n', un), ('w', uw), ('e', ue), ('s', us)):
        wall_, L = W[k]; c = sorted([(u(p) - a, u(p) + a) for p, a in cuts[k]] + [(u(p) - .30, u(p) + .30) for p in posts[k]]); a = 0
        for b0, b1 in c + [(L, L)]: b0 > a + .1 and lining(H, T, wall_, a, b0, TOP, frieze=FRIEZE, silk=S); a = max(a, b1)
        for p, d in cuts[k]: a, b = q_(u(p) - d), q_(u(p) + d); wave(H, T, wall_, a, b, q_(FRIEZE), q_(TOP - FRIEZE)); wall_.cells(a, 0 if k == 'n' and p != 15.5 else q_(3.4), -1, b, q_(FRIEZE), 0, S, 'full'); k == 'n' and p != 15.5 and lining(H, T, wall_, u(p) - d, u(p) + d, FRIEZE, silk=S, tall=False)
        for p in posts[k]: q = {'n': (p, Z0, 0), 'w': (X0, p, 90), 'e': (X1, p, -90), 's': (p, Z1, 180)}[k]; pil(H, T, *q, FRIEZE); wave(H, T, wall_, q_(u(p) - .30), q_(u(p) + .30), q_(FRIEZE), q_(TOP - FRIEZE))
    cornice(H, T.dark, HALL, H_, .80); n, w, e = (W[k][0] for k in 'nwe')
    archway(H, T, n, un(13.95), un(17.05), 3.3, .3); b = H.wall(15.5, 0, .9, 0); lining(H, T, b, -1.5, 1.5, 3.3, silk=T.silk, tall=False); shell_(H, T, n, un(15.5), 3.60, .30); screen(R, T, 'mega_jackpot', 15.5, 2.05, .9, 0, 2.4, .52, .05, 1.2); R.lamp('area', at=(15.5, 3.28, 1.5), power=4.5, size=(1.6, .4), color=GLOW)
    # ways out in the side walls, each with a glimpse behind it
    for x, z, r, text, tone, glow, name in ((X0, 23.5, 90, 'The Shoppes', T.teal1, (1, .92, .78), 'promo_gold'), (X1, 23.5, -90, 'House of Blues', H.look([0x1a2a5c], rough=.25, coat=.8, grain=1), (.45, .55, 1), None), (X1, 7.5, -90, 'Arena', T.burgundy1, (1, .62, .40), 'bout')):
        s = 1 if r == 90 else -1; wall_, u = (w, uw) if s > 0 else (e, ue); archway(H, T, wall_, u(z) - 1.5, u(z) + 1.5, 3.0); a, c = sorted((x - s * .3, x - s * 2.2)); H.carve((a, 0, z - 1.8), (c, 3.1, z + 1.8), T.mahogany); H.box(a, -.05, z - 1.8, c, 0, z + 1.8, T.black, 'full'); a, c = sorted((x - s * .35, x)); H.box(a, 0, z - 1.5, c, 3.0, z + 1.5, None); back = H.wall(x - s * 2.2, 0, z, r); lining(H, T, back, -1.8, 1.8, 3.05, tall=False, silk=T.silk_red if text != 'The Shoppes' else T.silk); shell_(H, T, wall_, u(z), 3.28, .30)
        R.lamp('area', at=(x - s * 1.3, 3.05, z), power=5, size=(.8, 2.4), color=glow); sign(R, T, text, x + s * .45, 3.40, z, r, 3.0, .50, tone, .30, .14, rods=H_)
        if name: screen(R, T, name, x - s * 2.15, 1.95, z, r, 2.2, .9, .05, 1.0)
        else: neon(H, T, back, 0, 1.95, [('blue', arc(0, 0, .62, .62, 0, 360, 60)), ('coral', [(.30, .34), (.12, .16), (-.02, .08), (-.16, -.02), (-.30, -.24), (-.12, -.36), (.04, -.22), (.10, -.04), (.02, .08)]), ('gold', [(.12, .16), (.44, .48)])], 1.2, 3, (1.9, 1.7))
    for x in (6.8, 24.4): eye(H, T, x, 3.90, Z0 + .02, 0)
    for x, z, r in [(X0, z, 90) for z in (12.0, 14.9, 16.6, 27.2)] + [(X1, z, -90) for z in (4.2, 19.9, 26.6)]: W_ = H.wall(x, 0, z, r); sconce(H, T, W_, 0, 2.55); a = math.radians(r); R.lamp('point', at=(x + .28 * math.sin(a), 2.72, z + .28 * math.cos(a)), power=.22, radius=.06, color=COVE)
    for name, x, z, r, y in (('flamingo', 12.4, Z0, 0, 2.75), ('palm', 18.25, Z0, 0, 2.75), ('shell', 5.0, Z0, 0, 2.75), ('cocktail', 26.2, Z0, 0, 2.60), ('bolt', X0, 10.0, 90, 2.75), ('dice', X0, 16.55, 90, 2.9), ('palm', X1, 19.6, -90, 2.6)):
        if name == 'dice': y = 3.2
        neon(H, T, H.wall(x, 0, z, r), 0, y, SIGNS[name], 1.0, 4); a = math.radians(r); R.lamp('area', at=(x + .3 * math.sin(a), y, z + .3 * math.cos(a)), to=(math.sin(a), 0, math.cos(a)), power=.5, size=(.6, .6), color=dict(flamingo=(1, .4, .7), palm=(.45, 1, .6), shell=(1, .55, .4), cocktail=(.45, 1, .95), bolt=(1, .75, .35), dice=(1, .75, .6))[name])


def overhead(R, H, T):
    for x in (6.5, 15.5, 24.5): R.lamp('area', at=(x, 4.2, 27.6), to=(0, -.4, -1), power=15, size=(7.5, .5), color=WARM)      # from the front, or what the walker sees of people and things would lie in the dark
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.walnut); H.box(14, H_, Z1, 17, H_ + .1, 29.4, T.walnut)
        coffers(R, T, (X0 + .5, 18.8, X1 - .5, Z1 - .4), H_, (9, 3), 3.4); coffers(R, T, (X0 + .5, Z0 + .5, X1 - .5, 9.2), H_, (9, 2), 3.4); coffers(R, T, (X0 + .5, 9.2, 10.6, 18.8), H_, (3, 3), 3.4); coffers(R, T, (20.4, 9.2, X1 - .5, 18.8), H_, (3, 3), 3.4); H.box(10.6, H_ - .025, 9.2, 20.4, H_, 18.8, T.cream1); H.ring((10.6, 9.2, 20.4, 18.8), H_ - .05, H_, .10, T.gold1)
        rotunda(R, T, 15.5, 14.0, 4.6, H_, 3, .5, .55)
    for i in range(7):
        a = i * TAU_ / 7; x, z = 15.5 + 3.35 * math.sin(a), 14 + 3.35 * math.cos(a); put(R, 'jelly_lamp', (x, z, 30 * i, 1.0, 4.95 - .28 * (i % 3)), cut=0); H.now = 'wires'; H.fields.setdefault('wires', {}).update(cut=0, light=0, mirror=0); H.box(x - .0125, 4.95 - .28 * (i % 3), z - .0125, x + .0125, 6.0, z + .0125, T.brass1); H.now = ''; R.lamp('area', at=(x, 3.75 - .28 * (i % 3), z), power=2.4, size=(.7, .7), color=(.80, 1, .92))
    for x, z in ((7.4, 22.6), (23.4, 22.6)): put(R, 'jelly_lamp', (x, z, 0, 1.15, 4.75), cut=0); H.box(x - .0125, 4.7, z - .0125, x + .0125, 5.6, z + .0125, T.brass1); R.lamp('area', at=(x, 3.4, z), power=6, size=(.8, .8), color=(1, .86, .72))


def ground(R, H, T):
    n, m = int((X1 - X0) / .05), int((29.4 - .9) / .05); z00 = .9; X, Z = np.meshgrid(X0 + (np.arange(n) + .5) * .05, z00 + (np.arange(m) + .5) * .05, indexing='ij'); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); inn = lambda a, b, c, d: (X > a) & (X < a + c) & (Z > b) & (Z < b + d)
    path = inn(14, 5, 3, 4.6) | inn(2, 18.7, 26, 1.3) | inn(13.8, 19, 3.4, 10.4) | inn(8.8, 9.2, 13.4, 1.0) | inn(8.8, 9.2, .8, 9.6) | inn(21.4, 9.2, .8, 9.6) | inn(8.8, 18, 13.4, 1) | inn(22, 6.0, 6, 0) ; pale = (inn(2, 20, 11.8, 8) | inn(17.2, 20, 10.8, 8)); carpet_ = ~(path | pale)
    with H.group('floor', mirror=.42, cut=0):
        CREAM, PALE, TEAL, BLACK, GOLD, WHITE, CORAL_ = range(7); SAND, DUNE = 7, 8; green = H.look([0x12444c, 0x174e56, 0x1e5a60], masonry.veins(24, .02, 9), rough=.10, vary=.06, tilt=.12); cor = H.look([0xc8604a, 0xd4705a], masonry.veins(20, 0, 4, 2), rough=.10, vary=.06, tilt=.12); L = [T.cream_stone, T.pale, green, T.black, T.goldstone, T.white_stone, cor, H.look([0xdcc49c, 0xd4b98e, 0xe2cca8], masonry.veins(26, .03, 5), rough=.10, vary=.05, tilt=.12), H.look([0xc9a878, 0xc09e6c], masonry.veins(20, .02, 7, 2), rough=.10, vary=.05, tilt=.12)]; F = np.zeros((n, m), int)
        e = carpets.edge(path); F[path] = BLACK; F[path & (e == 0)] = GOLD; F[path & (e == 4)] = GOLD; F[path & (e > 0) & (e < 4)] = TEAL; w1 = np.abs(np.sin((X + Z) * 2.2)); c = path & (e > 7); q = np.mod(X, 1.0) - .5; run = np.where(inn(2, 18.7, 26, 1.3), X, Z)
        for cx, cz in [(x, 19.35) for x in np.arange(3.0, 28, 1.25)] + [(15.5, z) for z in list(np.arange(5.8, 9, 1.25)) + list(np.arange(20.9, 21.5, 1)) + [26.4, 27.6]]: f = carpets.star5((X - cx) / .05, (Z - cz) / .05, 8.6, math.pi / 10); F[path & f] = GOLD; F[path & carpets.star5((X - cx) / .05, (Z - cz) / .05, 5.8, math.pi / 10)] = CORAL_
        # pale stone with waves of green in it
        e = carpets.edge(pale); F[pale] = SAND; wv = np.mod(j + 5 * np.sin(TAU_ * i / 60) + 2 * np.sin(TAU_ * i / 27 + 1), 14); F[pale & (wv < 5)] = CREAM; F[pale & (wv < 1.2)] = DUNE; a, b = np.mod(i, 22), np.mod(j, 22); F[pale & ((np.minimum(a, 22 - a) + np.minimum(b, 22 - b)) <= 2)] = TEAL; u = np.mod(i + j, 20) - 10; F[pale & (e < 9)] = TEAL; k = np.hypot(np.mod(np.where(np.minimum(i, n - i) < 14, j, i), 12) - 5.5, e - 7.0); F[pale & (e < 9) & (np.abs(k - 5.2) < .7)] = WHITE; F[pale & (e < 9) & (k < 2)] = GOLD; F[pale & (e == 9)] = GOLD; F[pale & (e == 0)] = GOLD
        tiles(H, F, L, X0, z00, pale)
    with H.group('floor_dark', mirror=.16, cut=0): tiles(H, F, L, X0, z00, path & ~pale)      # dark stone mirrors lamps, not the hall: more would turn it grey
    with H.group('pile', mirror=0, cut=0):
        wool = lambda *c: [H.look([v], rough=.97, vary=.12) for v in c]; C = carpets.reef(n, m, 10, 6); e = carpets.edge(carpet_); C[carpet_ & (e < 6)] = 3; C[carpet_ & ((e == 0) | (e == 5))] = 4; k = np.abs(np.mod(i + j, 8) - 3.5) + np.abs(e - 2.5); C[carpet_ & (e > 0) & (e < 5) & (k < 1.8)] = 6
        tiles(H, C, wool(0x0e4a54, 0x0b3d46, 0x14223e, 0x101b32, 0xc8923e, 0x9fd8d0, 0xd8563f, 0xf09a78, 0x2a8a86, 0xe6d8ba), X0, z00, carpet_)
    with H.group('rugs', mirror=0, cut=0):
        w1 = lambda *c: [H.look([v], rough=.97, vary=.12, grain=1) for v in c]; rug(H, carpets.whirl(q_(11.4), q_(7.6)), 15.5, 14.05, w1(0x0e4a54, 0x14223e, 0xc8923e, 0xd8563f, 0x9fd8d0, 0x2a8a86, 0xe6d8ba, 0x0b1626)); sea = w1(0x0f3c46, 0x0a2a32, 0xc8923e, 0xe6d8ba, 0xd8563f, 0x17525c); red = w1(0x4a1a22, 0x2e0f15, 0xc8923e, 0xe6d8ba, 0x2a8a86, 0x6a2630); moss = w1(0x0f4038, 0x0a2b26, 0xc8923e, 0xe6d8ba, 0xd8563f, 0x17554a)
        rug(H, carpets.deco(q_(7.4), q_(4.6)), 21.4, 6.5, moss); rug(H, carpets.deco(q_(5.4), q_(3.0)), 7.4, 22.6, sea); rug(H, carpets.deco(q_(5.4), q_(3.0)), 23.4, 22.6, red); g = np.random.default_rng(9); cs = w1(0xb42a34, 0x1c5a9c, 0x1f7a4c, 0xe6d8ba, 0xc8923e)
        for _ in range(26): x, z = 15.5 + g.normal(0, 1.2), 16.4 + g.normal(0, .4); H.box(x, 0, z, x + .05, .025, z + .05, cs[int(g.integers(5))])


def north(R, H, T):
    # the derby under its board
    screen(R, T, 'tote', 21.5, 2.62, Z0, 0, 5.0, 1.55, .12, .5, (.6, 1, .75)); sign(R, T, 'Pavilion Derby', 21.5, 3.78, Z0 + .12, 0, 4.2, .42, T.jade1, .26, .14, both=False); screen(R, T, 'dressage', 9, 2.62, Z0, 0, 4.2, 1.55, .12, .5, (.7, .85, 1)); sign(R, T, 'Dressage', 9, 3.78, Z0 + .12, 0, 3.0, .42, T.teal1, .26, .14, both=False)
    with H.group('derby', cut=0): derby(R, H, T, 21.3, 6.3)
    with H.group('ring', cut=0): arena(R, H, T, 9.0, 5.3)
    put(R, 'sofa_2', (7.9, 7.75, 180, .75), (10.45, 7.75, 180, .75), tint=(.25, .62, .64)); put(R, 'kentia', (12.75, 3.4, 330, .84), (18.25, 3.4, 150, .84), (2.8, 26.4, 90, .84), (26.9, 26.3, 200, .84), (2.8, 21.25, 200, .8), (26.9, 21.2, 340, .8), model='kentia_brass')


def derby(R, H, T, x, z):
    """six horses on a track of felt, seats before it, a rail and lamps"""
    a, b = 2.4, 1.15; f = lambda e: (lambda X, Y, Z: (np.maximum(np.abs(X - x) - (a - b), 0) ** 2 + (Z - z) ** 2) < (b + e) ** 2); s = lambda y0, y1, e, look: H.shape_(x - a - .2, y0, z - b - .2, x + a + .2, y1, z + b + .2, look, f(e)); s(0, .10, -.05, T.black1); s(.10, .125, -.025, T.gold1); s(.125, .80, -.05, T.mahogany1); s(.80, .825, 0, T.gold1); s(.825, .90, .05, T.black1); felt = H.look([0x1a6a3a, 0x1f7542], lambda i, j, k: np.mod(k // 5, 2), rough=.95, vary=.08, grain=1); earth = H.look([0xb8875a, 0xa87a4e], speck([2, 1], 4), rough=.95, vary=.1, grain=1); s(.875, .90, -.10, earth); s(.875, .90, -.62, felt)
    for e in (-.12, -.60):
        t = np.linspace(0, 1, 1800); L = 4 * (a - b) + TAU_ * (b + e); d = t * L; r = b + e; h = a - b; P = [(x - h + q, z + r) if q < 2 * h else (x + h + r * math.sin((q - 2 * h) / r), z + r * math.cos((q - 2 * h) / r)) if q < 2 * h + math.pi * r else (x + h - (q - 2 * h - math.pi * r), z - r) if q < 4 * h + math.pi * r else (x - h - r * math.sin((q - 4 * h - math.pi * r) / r), z - r * math.cos((q - 4 * h - math.pi * r) / r)) for q in d]; dots(H, [(p, .98, q) for p, q in P], T.white1); [H.box(p - .0125, .90, q - .0125, p + .0125, .98, q + .0125, T.white1) for p, q in P[::45]]
    silks = ((.9, .15, .15), (.15, .35, .9), (.95, .8, .15), (.1, .7, .35), (.95, .45, .1), (.7, .3, .85))
    for k in range(6): put(R, f'racer{k}', (x - 1.2 + k * .42, z + b - .26 - .07 * (k % 3), 0, 1.0, .90), model='derby_horse', tint=silks[k], lo=False, cut=0)
    w = H.wall(x, 0, z + b - .05, 0); n = q_(a - b)
    for k in range(5): c = -n + 5 + round((2 * n - 10) * k / 4); w.panel(c - 8, 9, c + 8, 30, [(1, 1, T.gold1), (None, 1, T.jade1)]); w.stamp(relief('.o.\nooo\n.o.', dict(o=(T.bulb1, 1))), c - 1, 18, 1)
    H.box(x - .7, .90, z - .22, x + .7, 1.30, z - .10, T.mahogany1); H.box(x - .725, 1.30, z - .25, x + .725, 1.325, z - .075, T.gold1); words(R, 'DERBY', x, 1.02, z - .10, 0, .19, .02, 'neon', tone=(1, .66, .26)); R.lamp('area', at=(x, 2.3, z), power=9, size=(3.6, 1.2), color=WARM); put(R, 'casino_stool', *[(x + d, z + 1.75, 180 + 7 * k) for k, d in enumerate((-1.4, -.5, .4, 1.1))], lo=True)


def arena(R, H, T, x, z):
    """a small riding ring of sand with a white horse, its letters and hedges"""
    q = lambda e, y0, y1, look: H.box(x - 1.28 - e, y0, z - .9 - e, x + 1.28 + e, y1, z + .9 + e, look); q(-.05, 0, .10, T.black1); q(-.025, .10, .125, T.gold1); q(-.05, .125, .60, T.mahogany1); q(0, .60, .625, T.gold1); q(.025, .625, .70, T.black1); sand = H.look([0xe8d2a4, 0xdcc48e, 0xf0deb6], speck([3, 2, 1], 6), rough=.95, vary=.08, grain=1); H.box(x - 1.13, .675, z - .75, x + 1.13, .70, z + .75, sand)
    for w, L in H.faces((x - 1.23, z - .85, x + 1.23, z + .85)).values(): n = q_(L); m = max(1, round(L / .8)); [w.panel(round(n * k / m) + 3, 7, round(n * (k + 1) / m) - 3, 22, [(1, 1, T.gold1), (2, 0, None), (1, 1, T.brass1), (None, 0, T.teal1)]) for k in range(m)]
    for e in (0, 1): H.ring((x - 1.18, z - .80, x + 1.18, z + .80), .75 + .05 * e, .775 + .05 * e, .025, T.white1)
    for dx in np.linspace(-1.16, 1.16, 9): [H.box(x + dx - .0125, .70, z + s * .79 - .0125, x + dx + .0125, .85, z + s * .79 + .0125, T.white1) for s in (-1, 1)]
    for s in (-1, 1): [H.box(x + s * 1.03 - .05, .70, z + d - .05, x + s * 1.03 + .05, .85, z + d + .05, T.leaf1) for d in (-.6, 0, .6)]
    put(R, 'dressage_horse', (x + .1, z + .1, -20, 1.9, .70), model='derby_horse', tint=(.08, .08, .12), cut=0); R.lamp('area', at=(x, 2.1, z), power=6, size=(2.4, 1.0), color=WARM)


def wheel_(R, H, T):
    with H.group('wheel', cut=1, gives=1): wheelstand(R, T, 15.5, 13.6, 'mega_wheel', 1.95, 1.12, turns=16)
    sign(R, T, 'Jackpot', 15.5, .235, 14.11, 0, 1.3, .14, T.burgundy1, .11, .02, both=False, bulbs=False, lamp_=0, gives='wheel')
    neonarch(R, T, 15.5, 8.9, 5, 'South Seas'); neonarch(R, T, 15.5, 19.4, 5, 'To the beach')
    for a, b, c, d in ((13.62, 4.9, 13.62, 8.4), (17.38, 4.9, 17.38, 8.4), (10.0, 9.5, 21.0, 9.5), (10.0, 18.5, 21.0, 18.5), (9.4, 10.0, 9.4, 18.0), (21.6, 10.0, 21.6, 18.0)):      # lines of light in the floor
        with H.group('lines', cut=0, light=0, mirror=0): k = int(max(c - a, d - b) / .2); [H.box(a + (c - a) * i / k, -.025, b + (d - b) * i / k, a + (c - a) * i / k + .05, .0, b + (d - b) * i / k + .05, T.amber1 if i % 2 else T.bulb1) for i in range(k + 1)]
    put(R, 'blackjack_table', (11, 11.9), (19.8, 15.9)); put(R, 'roulette_table', (20, 12.3, 0, 1.05)); put(R, 'poker_table', (11.2, 16, 0, 1.12)); put(R, 'table_chair', (9.9, 13.0, 150), (11, 13.25, 180), (12.1, 13.1, 200), (19.4, 17.1, 180), (20.8, 17.0, 195), (10.4, 17.1, 170), (11.6, 17.1, 180), (9.65, 16.05, 90), (12.75, 16.05, -90), (19.0, 13.4, 172), (21.0, 13.4, 188), lo=True, tint=(.30, .62, .64))
    for x, z in ((11, 11.9), (20, 12.3), (11.2, 16.0), (19.8, 15.9)): R.lamp('spot', at=(x, 5.0, z), power=26, angle=40, blend=.85, radius=.08, color=WARM)
    for x, z in ((15.5, 6.6), (15.5, 21.2), (6.6, 19.3), (23.6, 19.3), (15.5, 26.6), (22.7, 13.4)): R.lamp('spot', at=(x, 5.1, z), power=20, angle=50, blend=.85, radius=.06, color=WARM)


def west(R, H, T):
    slots(R, T, row(2.5, 2.65, 6, 90), 1); slots(R, T, row(2.5, 17.1, 3, 90), 3)
    with H.group('spine', cut=1, gives=1): island(R, T, 4.8, 6.0, 2, 'Lucky 7s', 3, T.burgundy1)
    with H.group('tower', cut=1, gives=1): carousel(R, T, 4.5, 13.5, 'tower_reef', 1, T.teal1)
    with H.group('claw', cut=1, gives=1): claw(R, H, T, 2.75, 10.0)
    picture(H, T, H.wall(2, 0, 13.35, 90), 0, 2.72, reefpicture(), 1, 1); R.lamp('area', at=(2.5, 3.5, 13.35), to=(-.6, -.8, 0), power=.8, size=(.05, 1.4), color=WARM)


def reefpicture(w=88, h=44):
    """a picture in cubes: fish over corals"""
    i, j = np.meshgrid(np.arange(w), np.arange(h), indexing='ij'); C = np.zeros((w, h, 3)); t = j / h; C[:] = np.array((8, 52, 84)) + t[..., None] * np.array((34, 110, 116)); ray = np.sin(i * .16 + j * .12) > .72; C[ray] += 16; g = np.random.default_rng(3)
    for c, x, r in (((226, 84, 66), 12, 9), ((240, 168, 74), 30, 6), ((196, 60, 120), 46, 10), ((88, 180, 150), 64, 7), ((232, 96, 78), 78, 9)):
        for a in np.linspace(-1.1, 1.1, 7):
            for q in np.linspace(0, 1, 40): X, Y = int(x + math.sin(a) * r * 1.3 * q), int(3 + math.cos(a) * r * 1.6 * q); C[max(X, 0):X + 2, Y:Y + 2] = c
    C[j < 4 + 2 * np.sin(i * .2)] = (222, 196, 140)
    for x, y, s, c in ((20, 30, 1, (250, 200, 60)), (42, 34, -1, (250, 130, 60)), (58, 26, 1, (250, 236, 210)), (72, 35, 1, (250, 200, 60)), (34, 24, -1, (120, 214, 220))): m = ((i - x) / 5.) ** 2 + ((j - y) / 3.) ** 2 < 1; C[m] = c; C[(np.abs(i - (x - s * 6)) < 2) & (np.abs(j - y) <= np.abs(i - (x - s * 4)))] = c; C[x + s * 2, y + 1] = (10, 10, 20)
    return C.clip(0, 255).astype(np.uint8)


def claw(R, H, T, x, z):
    """a glass case full of plush, its claw on a rail"""
    q = lambda e, y0, y1, look: H.box(x - .45 - e, y0, z - .45 - e, x + .45 + e, y1, z + .45 + e, look); q(-.05, 0, .10, T.black1); q(0, .10, .80, T.burgundy1); q(.025, .80, .85, T.gold1); q(0, 1.80, 2.10, T.burgundy1); q(.025, 1.80, 1.825, T.gold1); q(.025, 2.075, 2.10, T.gold1); H.box(x - .40, .80, z - .40, x + .40, .825, z + .40, T.teal1)
    for a in (-1, 1): [H.box(x + a * .425 - .025, .85, z + b * .425 - .025, x + a * .425 + .025, 1.80, z + b * .425 + .025, T.gold1) for b in (-1, 1)]
    g = np.random.default_rng(2); cs = [H.look([c], rough=.95, vary=.1, grain=1) for c in (0xe85a7a, 0xf0b93a, 0x3aa6b0, 0xf4ecd8, 0x8a5ac8, 0x58b070)]
    for k in range(20): c = (x + g.uniform(-.28, .28), .92 + .10 * (k // 7), z + g.uniform(-.28, .28)); look = cs[k % 6]; ball(H, c, (.09, .085, .085), look); ball(H, (c[0], c[1] + .11, c[2]), (.06, .06, .06), look); [ball(H, (c[0] + s * .05, c[1] + .17, c[2]), (.025, .025, .025), look) for s in (-1, 1)]
    H.box(x - .4, 1.75, z - .025, x + .4, 1.80, z + .025, T.chrome1); H.box(x + .10, 1.45, z - .0125, x + .125, 1.75, z + .0125, T.chrome1); [H.box(x + .11 + s * .06 - .0125, 1.32, z - .0125, x + .11 + s * .06 + .0125, 1.45, z + .0125, T.chrome1) for s in (-1, 1)]; H.box(x + .04, 1.44, z - .025, x + .19, 1.47, z + .025, T.chrome1)
    H.box(x + .45, .84, z - .30, x + .60, .90, z + .30, T.black1); H.box(x + .50, .90, z + .10, x + .55, 1.02, z + .15, T.chrome1); ball(H, (x + .525, 1.05, z + .125), (.04, .04, .04), T.rose_glow1); H.box(x + .50, .90, z - .175, x + .55, .925, z - .125, T.bulb1)
    for q in ([(1, -1), (1, 1)], [(-1, 1), (1, 1)], [(1, -1), (-1, -1)]): a, b = ((x + u * .44, z + v * .44) for u, v in q); R.add('glass', quad((a[0], .85, a[1]), (b[0], .85, b[1]), (b[0], 1.8, b[1]), (a[0], 1.8, a[1])), dens=0, gives='claw')
    words(R, 'THE CLAW', x + .46, 1.90, z, 90, .13, .015, 'neon', tone=(1, .66, .26)); R.lamp('area', at=(x, 1.74, z), power=1.4, size=(.6, .6), color=WARM)


def east(R, H, T):
    slots(R, T, row(27.5, 9.6, 8, -90), 2)
    with H.group('spine', cut=1, gives=1): island(R, T, 23.4, 15.4, 2, 'Neon Nights', 2, H.look([0x5a1650], rough=.25, coat=.8, grain=1))
    with H.group('six', cut=1, gives=1): wheelstand(R, T, 24.25, 11.3, 'big_six', 1.62, 1.25, turns=11, w=1.7, foot=.38); sign(R, T, 'Big Six', 24.25, .235, 11.69, 0, .9, .13, T.jade1, .10, .02, both=False, bulbs=False, lamp_=0)


def lounges(R, H, T):
    tiki(R, T, 15.5, 23.5); put(R, 'bar_stool', *[(15.5 + q * math.sin(math.radians(a)), 23.5 + q * math.cos(math.radians(a)), a + 180) for a, q in ((13, 1.97), (-45, 1.97), (-103, 1.97), (-167, 1.97), (135, 1.97), (77, 1.97))], lo=True, tint=(.9, .45, .36)); put(R, 'cocktail_glass', *[(15.5 + 1.42 * math.sin(math.radians(a)), 23.5 + 1.42 * math.cos(math.radians(a)), 0, 1, 1.10) for a in (-58, -22, 38, 110)], model='glass_tumblers', lo=True)
    for x, tone in ((7.4, (.25, .66, .68)), (23.4, (.62, .16, .18))): put(R, f'sofa{x:.0f}', (x, 21.35), model='sofa_3', tint=tone); put(R, f'chair{x:.0f}', (x - 2, 22.9, 90), (x + 2, 22.9, -90), model='lounge_chair', tint=tone); put(R, 'coffee_table_round', (x, 22.8, 0, .9)); put(R, 'orchid_bowl', (x, 22.8, 40, .8, .38))
    put(R, 'kiosk', (4.2, 26.1, 0)); put(R, 'service_cart', (12, 20.6, -20), lo=True); put(R, 'chip_stacks', (12, 20.6, -20, 1, 1.0), lo=True); put(R, 'console_table', (27.72, 25.0, -90)); put(R, 'orchid_bowl', (27.7, 25.0, 0, .9, .82)); put(R, 'flower_urn', (12.3, 26.3, 0, .74), (18.7, 26.3, 90, .74)); R.petals('flower_urn', [(.9, .28, .2), (.95, .5, .3), (.95, .85, .7), (.2, .6, .6), (.9, .3, .4)])
    with H.group('dice', cut=1, gives=1): dice_fountain(R, T, 18.55, 21.3, .58)
    with H.group('boxes', cut=1): divider(R, T, 8.6, 26.2, 3.0, 0, seed=1); divider(R, T, 22.4, 26.2, 3.0, 0, seed=2)
