"""Betty's Bar in cubes: turquoise and cream like its front beside the hall, bamboo and striped awnings, bottles before lit sea glass, booths under puffer fish, a band in a clam, a volcano, neon on every wall.
The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
from cubes_betty import *
from cubes_hotel import lintel
from main_resort import tiles, rug, leather

H_ = 4.4; X0, X1, Z0, Z1 = 5, 25, 4, 28; HALL = (X0, Z0, X1, Z1); BOOTHS = (9.2, 11.95, 14.7)


def build(R):
    R.volume = (5.5, 4.6, 24.5, 27.6, 1.9, [.4, 1.3, 2.7, 3.9]); R.layers = {'always': dict(spp=24)}; R.world = None; R.cubes = True; R.even = True; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}; R.coarse = dict(least=dict(fairy=2, clam=2, shell=2, volcano=2), flat=('rugs',))
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.2, 'sat': 1.12, 'bloom': .17}; R.extra['deep'] = [.5, 2.0]; R.white = (1.62, 1.72, 1.92); R.cell = 60; box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15, 2.0, 11.5), *box_), ((11.6, 2.0, 21), *box_), ((19, 2.0, 21), *box_)]
    R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = []; R.seats = []; R.keep = ['bettyTorch:live:0', 'scorpionTable:live:0']
    R.views = dict(game=((15, 2.9, 24.4), (15, 2.0, 15), 46), bar=((15, 2.9, 15.6), (15, 2.0, 7), 46), west=((8.6, 2.9, 20.4), (8, 2.0, 12), 46), east=((21, 2.9, 20.4), (21.4, 2.0, 12), 46), volcano=((15, 2.9, 32), (15, 2.0, 23), 46), sofa=((8.8, 2.9, 30), (8.8, 2.0, 21), 46), games=((21, 2.9, 29), (21, 2.0, 20), 46), plan=((15, 25, 16.1), (15, 0, 16), 60))
    H = R.hall = masonry.Hall((3.8, -.2, 2.8), (26.2, 5.4, 30)); H.seeds = [(14.5, 2, 17.5)]; T = pub(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); bar(R, H, T); booths(R, H, T); stage(R, H, T); lounge(R, H, T); games(R, H, T)


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.deep); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.deep); H.carve((14, 0, 26), (17, H_, 29.4), T.deep); H.box(14, 0, 27.95, 17, H_, 29.4, None); W = H.walls(HALL); [pubwall(R, T, W[k][0], 0, W[k][1], H_) for k in 'nwe']; pubwall(R, T, W['s'][0], 0, 8, H_); pubwall(R, T, W['s'][0], 11, 20, H_)
    with H.group('ceiling', cut=0): H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.deep); H.box(14, H_, Z1, 17, H_ + .1, 29.4, T.deep); tinceiling(R, T, (X0, Z0, X1, Z1), H_, (5, 6), .55); lintel(R, X0 - .2, X1 + .2, H_ - .15, 27.44)
    # neon over the bamboo, each with its own light
    tone = dict(flamingo=PINK, cherries=(1, .5, .42), palm=(.5, 1, .6), rocket=AQUA, martini=AQUA, pineapple=(1, .8, .4), star=(1, .8, .4), eightball=(1, .92, .8))
    for x, r, L in ((X0, 90, (('flamingo', 8.1), ('cherries', 11.4), ('palm', 14.7), ('rocket', 18.0), ('martini', 23.9))), (X1, -90, (('pineapple', 8.1), ('star', 11.4), ('martini', 14.7), ('eightball', 22.4), ('palm', 25.2)))):
        for n, z in L: a = 1 if r == 90 else -1; neon(H, T, H.wall(x, 0, z, r), 0, 3.64, MORE[n], .98, 6, (1.3, 1.24)); R.lamp('area', at=(x + a * .42, 3.62, z), to=(a, -.8, 0), power=5.5, size=(.9, .9), color=tone[n])
    for x in (8.5, 15, 21.5): R.lamp('area', at=(x, 3.7, 27.6), to=(0, -.4, -1), power=11, size=(5.6, .5), color=WARM)
    for x, z, p in ((9.0, 10.2, 20), (13.0, 10.4, 24), (17.0, 9.6, 22), (12.6, 14.0, 26), (16.6, 14.6, 24), (21.6, 9.2, 20), (9.1, 21.0, 26), (9.6, 24.8, 24), (20.8, 18.2, 22), (20.8, 21.6, 26), (20.6, 24.9, 24), (15, 24.6, 26), (22.9, 19.4, 16), (12.0, 18.0, 20), (18.0, 18.2, 18)): R.lamp('spot', at=(x, 4.1, z), power=p * .85, angle=54, blend=.9, radius=.08, color=WARM)


def ground(R, H, T):
    n, m = int(20 / .05), int(25.4 / .05); X, Z = np.meshgrid(X0 + (np.arange(n) + .5) * .05, Z0 + (np.arange(m) + .5) * .05, indexing='ij'); dance = (X > 9) & (X < 21) & (Z > 8) & (Z < 16); F = floorplan(n, m, dance); e = np.minimum(np.minimum(X - 9, 21 - X), np.minimum(Z - 8, 16 - Z)); F[dance & (e < .10)] = 4; shine = dict(rough=.08, tilt=.10, vary=.04); all_ = np.ones((n, m), bool)
    L = [H.look([0x0f6468, 0x116c70], speck([3, 3], 61), **shine), H.look([0xe0d0aa, 0xd8c8a0], speck([3, 3], 62), **shine), H.look([0xe0607c], **shine), T.board, T.goldstone, H.look([0xf0e2c4], **shine), H.look([0x2a9a9c], **shine)]
    with H.group('floor', mirror=.42, cut=0): tiles(H, np.where(dance, F, 0), L, X0, Z0, dance)
    with H.group('floor_dark', mirror=.16, cut=0): tiles(H, np.where(dance, 3, F), L, X0, Z0, all_ & ~dance)
    with H.group('rugs', mirror=0, cut=0):
        w1 = [H.look([v], rough=.97, vary=.14, grain=1) for v in (0xb98a48, 0xa87a3c, 0x7a2a2a, 0x15686c, 0xe8d8b0)]
        def mat(w, d, round_):
            i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); r = np.hypot((i - w / 2) / (w / 2), (j - d / 2) / (d / 2)); C = ((i // 4 + j // 4) % 2).astype(int); q = r * w / 2 if round_ else np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); g = w / 2 - q if round_ else q; C[(g > 4) & (g < 9)] = 2; C[(g > 12) & (g < 15)] = 3; k = np.abs(np.mod(np.arctan2(i - w / 2, j - d / 2) / TAU_ * 24 if round_ else (i + j) / 16, 1) - .5); C[(g > 20) & (g < 32) & (k < .5 - np.abs(g - 26) / 14)] = 3; ids = np.array([t.ids()[0] for t in w1], np.uint16)[C]; round_ and ids.__setitem__(r > 1, 0); return ids[:, None, :]
        for x, z, w, d, o in ((9.1, 21.0, 5.0, 3.6, 0), (9.6, 24.8, 3.7, 3.7, 1), (20.6, 24.9, 3.7, 3.7, 1)): B = mat(q_(w), q_(d), o); H.stamp(B, H.c(x, 0) - B.shape[0] // 2, H.c(0, 1), H.c(z, 2) - B.shape[2] // 2)


def bar(R, H, T):
    backbar(R, T, 9.75, 20.25, Z0); n = H.wall(15, 0, Z0, 0); n.cells(-94, q_(3.10), 5, 94, q_(4.12), 9, T.deep1); n.frame(-94, q_(3.10), 94, q_(4.12), 2, 11, T.line1); words(R, "Betty's", 15, 3.53, Z0 + .235, 0, .66, .04, 'neon', font='marc', tone=(1., .36, .42)); R.lamp('area', at=(15, 3.55, Z0 + .75), to=(0, -.5, 1), power=7, size=(3.6, .6), color=PINK)
    for s in (-1, 1): neon(H, T, n, s * 1.90, 3.61, MORE['star'], .62, 9)
    for u, k in ((-7.4, 'cherries'), (7.6, 'pineapple')): neon(H, T, n, u, 3.64, MORE[k], .98, 6, (1.3, 1.24)); R.lamp('area', at=(15 + u, 3.62, Z0 + .42), to=(0, -.8, 1), power=5, size=(.9, .9), color=(1, .62, .42))
    surfboard(H, T, n, -6.08, 1.98, 1.75, .22); surfboard(H, T, n, 6.95, 1.98, 1.75, .22, T.duck1, T.turq1)
    with H.group('fairy', cut=0, light=0):
        for a, b in (((X0 + .1, 4.05, 16.2), (X1 - .1, 4.05, 16.2)), ((X0 + .1, 4.05, 24.0), (X1 - .1, 4.05, 24.0)), ((9, 4.05, 7.9), (15, 4.05, 16.2)), ((21, 4.05, 7.9), (15, 4.05, 16.2)), ((9, 4.05, 24.0), (15, 4.05, 16.2)), ((21, 4.05, 24.0), (15, 4.05, 16.2))): fairy(R, T, a, b, .50)
    with H.group('counter', cut=1): rollbar(R, T, 9.6, 20.4, 6.10, 6.85); put(R, 'beer_tap', (12.4, 6.42, 180, 1, 1.10), (17.6, 6.42, 180, 1, 1.10), lo=True, cut=1)
    put(R, 'bar_stool', *[(x, 7.40, 180 + (i * 37) % 14 - 7) for i, x in enumerate((10, 11, 13, 14, 16, 17, 19, 20))], lo=True, tint=(.86, .30, .28)); put(R, 'glasses', (10.9, 6.5, 0, .95, 1.10), (14.2, 6.5, 80, .95, 1.10), (19.2, 6.5, 40, .95, 1.10), model='glass_tumblers', lo=True)
    with H.group('counter', cut=1): cx, cz = 15.9, 6.48; drum(H, cx, cz, 0, .035, 1.10, 1.24, T.creme1); drum(H, cx, cz, 0, .19, 1.24, 1.26, T.creme1); drum(H, cx, cz, 0, .15, 1.26, 1.38, T.pinky1); drum(H, cx, cz, 0, .155, 1.31, 1.33, T.creme1); [ball(H, (cx + .11 * math.sin(k), 1.40, cz + .11 * math.cos(k)), (.026, .026, .026), T.coral1) for k in np.arange(8) * TAU_ / 8]
    with H.group('puffers', cut=0): [puffer(R, T, x, 3.05 + (i % 2) * .2, 6.6, .27, ('puff_gold', 'puff_pink', 'puff_gold', 'puff_aqua')[i], H_ - .1, (-20, 15, -12, 20)[i], 2.2) for i, x in enumerate((9.9, 12.0, 18.0, 20.1))]
    with H.group('jukebox', cut=1): jukebox(R, T, 7.6, 4.62)
    with H.group('idols', cut=1): idol(H, T, 6.0, 4.6, 1.75, 0); idol(H, T, 21.25, 4.6, 1.75, 1)
    darts(R, T, H.wall(23.1, 0, Z0, 0), 0, 1.72); R.lamp('area', at=(23.1, 2.5, Z0 + .6), to=(0, -.8, -.7), power=1.6, size=(1.0, .05), color=WARM)


def booths(R, H, T):
    for k, (x, s, seat, trim) in enumerate(((X0 + 1, 1, T.coral1, T.turq1), (X1 - 1, -1, T.turq1, T.pinky1))):
        for i, z in enumerate(BOOTHS):
            with H.group(f'booth_{k}{i}', cut=1): booth(R, T, x, z, s, seat, trim, f'booth_{k}{i}')
        w = H.wall(X0 if s > 0 else X1, 0, 11.95, 90 * s)
        with H.group('awnings', cut=0): awning(H, T, w, -4.1, 4.1, 2.92, .62, .30)
        with H.group('puffers', cut=0): [puffer(R, T, x + s * .25, 2.02, z, .20, ('puff_gold', 'puff_pink', 'puff_aqua')[(i + k) % 3], H_ - .1, 90 * s, 1.8) for i, z in enumerate(BOOTHS)]


def stage(R, H, T):
    clam(R, T, 19.2, 12.4, 1.55, -28); y = .25; put(R, 'drum_kit', (19.12, 12.47, -28, .74, y), cut=1); put(R, 'amp_stack', (18.42, 11.45, -40, .58, y), lo=True, cut=1); put(R, 'mic_stand', (18.62, 13.45, -28, .9, y), lo=True, cut=1)


def lounge(R, H, T):
    volcano(R, T, 15, 20); put(R, 'tiki_torch', *[(x, z, 0, 1) for x in (12.6, 17.4) for z in (17.5, 22.5)], lo=True); [R.lamp('point', at=(x, 1.95, z), power=.8, radius=.08, color=(1, .6, .3)) for x in (12.6, 17.4) for z in (17.5, 22.5)]
    with H.group('caddy', cut=1): tailfin(R, T, 9.1, 19.64)
    for i, (x, z) in enumerate(((9.1, 21.6), (9.6, 24.8), (20.6, 24.9))):
        with H.group(f'bowl_{i}', cut=1): scorpion(R, T, x, z)
    put(R, 'tubchair', (7.6, 21.8, 80, .88), (10.6, 21.8, -80, .88), *[(20.6 + dx, 24.9 + dz, r, .86) for dx, dz, r in ((-1.15, .2, 80), (1.15, .2, -80), (0, 1.15, 180))], model='lounge_chair', tint=(.18, .62, .60)); put(R, 'tubchair_r', *[(9.6 + dx, 24.8 + dz, r, .86) for dx, dz, r in ((-1.15, -.3, 80), (1.15, -.3, -80), (0, 1.15, 180))], model='lounge_chair', tint=(.80, .24, .28))
    with H.group('photos', cut=1): photobooth(R, T, 5.55, 24.6)
    with H.group('popcorn', cut=1): popcorn(R, T, 5.85, 17.8)
    banned(R, T, X0, 20.9); put(R, 'cocktail_table', (9.6, 16.9)); put(R, 'bar_stool_r', (8.85, 16.9, 90), (10.35, 16.9, -90), model='bar_stool', lo=True, tint=(.86, .30, .28)); put(R, 'glasses', (9.6, 16.9, 30, .9, .80), model='glass_tumblers', lo=True)
    put(R, 'palms', (5.6, 27.45, 0, .74), (24.4, 27.45, 90, .74), (24.4, 16.75, 160, .80), model='potted_monstera'); put(R, 'ginger', (12.9, 27.0, 40, .85), (17.1, 27.0, 130, .85), (5.6, 16.45, 70, .85), model='ginger_pot', lo=True)


def games(R, H, T):
    put(R, 'pinball', *[(24.2, z, -90) for z in (17.9, 19.0, 20.4)], cut=1); sign(R, T, 'Tilt Alley', X1 - .16, 3.62, 19.2, -90, 2.5, .62, T.deep1, .36, .12, both=False, tone=(.40, 1., .92)); R.lamp('area', at=(X1 - .6, 3.4, 19.2), to=(-.7, -1, 0), power=4, size=(.4, 2.4), color=AQUA)
    with H.group('shuffle', cut=1): shuffle(R, T, 20.8, 18.2)
    put(R, 'billiard_table', (20.95, 21.6, 90, .9)); 
