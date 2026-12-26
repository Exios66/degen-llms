"""The fair in cubes: a high foyer under beams of oak that move in waves, a wall of glass with the town, a keynote stage before it, six stands with something to see on each, routes across the carpet like the lines of an underground,
a stair to more halls, badges, coffee, a queue for pens. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import masonry
from cubes_fair import *
from cubes_boulevard import layers as hours_

X0, X1, Z0, Z1 = 2, 28, 2, 28; TOP = 6.6; ENDZ = 27.8; CX = 15.5
LINES = [('v_pink', .62, [(15, 28), (15, 21.4), (13.1, 19.2), (13.1, 13), (15.2, 11.6), (15.2, 6.4)], ('KEYNOTE →', 15, 23.4, 90), ('YOU ARE LATE', 13.1, 15.6, 90)), ('v_yellow', .5, [(15.9, 28), (15.9, 26.6), (13.4, 24.2), (8.3, 24.2), (7.6, 23.4), (6.4, 23.4)], ('FREE PENS (3 HRS)', 10.9, 24.2, 0)),
         ('v_teal', .5, [(14.2, 28), (14.2, 21.8), (11.6, 17.7), (2, 17.4), (2, 16)], ('ULTRA ARENA', 5.8, 17.55, 0)), ('v_violet', .5, [(16.7, 28), (16.7, 20.6), (18, 17.8), (24.8, 17.8), (24.8, 12), (18.2, 12)], ('BOOTHS OF INTEREST', 21.6, 17.8, 0), ("SOMEONE'S INTEREST", 21.8, 12, 0)), ('v_orange', .4, [(17.4, 21.2), (17.4, 13), (16.8, 12.2), (6.2, 12.2), (6.2, 10.4)], ('EXIT (REBOOKED)', 10.2, 12.2, 0))]
FLOOR = ['p_indigo', 'p_deep', 'p_blue', 'p_violet', 'p_teal', 'p_gold', 'f_white', 'f_ink', 'f_gold', 'terr', 'terr2', 'v_white', *(l[0] for l in LINES)]


def build(R):
    import shapes; shapes.letters.simple = .26
    R.world = dict(place='sky_bridge', bearing=0, gain=1.15, low=dict(day_gold=(280, 16, .85), day_dawn=(82, 13, .5)), fill=dict(day_noon=1.1, day_gold=1.2, day_dawn=1.2), portals=[((15, 3.5, Z0 - .2), (0, 0, 1), 26, 5.6), ((X0 - .3, 5.0, 15), (1, 0, 0), 24, 1.5), ((X1 + .3, 5.0, 22), (-1, 0, 0), 10, 1.5)])
    R.volume = (2.8, 2.6, 27.2, 27.4, 2.05, [.4, 1.3, 2.6, 4.4]); R.layers = {k: v for k, v in hours_().items() if k.startswith('day_')} | {'always': dict(spp=24), 'lamp_room': dict(spp=28, share=[[-6, .68], [3, .58], [12, .38], [30, .28]])}; R.look = 'day_noon+always+lamp_room'; R.cubes = True; R.even = True; R.cell = 60; R.chunk = 18.; R.coarse = dict(least={}, flat=())
    R.extra['sunFrom'] = [.75, 1.0]; R.extra['materials'] = {**INKS, 'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.02, specular=.10)}; R.extra['grade'] = {'contrast': 1.22, 'sat': 1.08, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.extra['city'] = dict(place='sky_bridge', bearing=0, sharp=True, bright=2, lens=1.1); R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}
    box_ = ((X0, 0, Z0), (X1, TOP, Z1)); R.probes = [((15.5, 2.2, 21), *box_), ((15.5, 2.4, 9.6), *box_), ((6.6, 2.2, 13.2), *box_), ((24, 2.2, 14.4), *box_)]
    R.camera = dict(roof=TOP - .9, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['sky_bridge', 'ultra_arena']; R.seats = []
    R.keep = ['keynoteStage:live:0', 'expoUnicorn:live:0.05', 'roboDog:live:0.025', 'expoBooth:live:0.025', 'expoHalo:live:0', 'tubeDancer:live:0.04', 'robotTroupe:live:0.03', 'stuckRobot:live:0.03', 'demoPod:live:0.025', 'prizeWheel:live:0', 'giantPen:live:0.025', 'steamPlume']
    R.views = dict(game=((15.5, 2.9, 27.4), (15.5, 2.0, 18), 46), north=((15.5, 2.9, 14.6), (15.5, 2.3, 4), 50), west=((8, 2.9, 23.6), (6.4, 1.9, 13), 50), east=((23, 2.9, 23.6), (24.4, 1.9, 13), 50), nw=((7, 2.9, 15.6), (6.0, 1.8, 6), 50), ne=((24, 2.9, 15.6), (24.8, 1.8, 6), 50), desk=((20.4, 2.9, 30.2), (20.4, 1.6, 21), 46), cafe=((9.4, 2.9, 32), (9.4, 1.4, 22), 46), stairs=((23.4, 2.6, 17.8), (29.4, 2.0, 11.6), 56), booth=((21.4, 2.4, 20.2), (21.6, 1.5, 14), 46), up=((15.5, 1.7, 24), (15.5, 6.0, 10), 66), plan=((15, 27, 15.1), (15, 0, 15), 60))
    H = R.hall = masonry.Hall((.8, -.35, 0), (31.2, TOP + .45, 29.6)); H.seeds = [(CX, 2, 26)]; T = fair(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); stage(R, H, T); stands_(R, H, T); stair(R, H, T); small(R, H, T); hung(R, H, T); things(R, H, T)


def shell(R, H, T):
    P = T.panelwhite; W = T.steelwhite1; S = T.steelgrey1; G = T.gold1
    H.box(X0 - .1, 0, Z0 - .1, X1 + .1, TOP + .1, Z1 + .1, P); H.box(X0, 0, Z0, X1, TOP, Z1, None)
    # north: the town behind glass from knee to ceiling, in thin white posts
    H.box(X0, .45, 0, X1, 6.35, Z0, None); H.box(X0, 0, Z0 - .2, X1, .45, Z0, P); H.box(X0, .40, Z0 - .2, X1, .45, Z0 + .10, W); H.box(X0, 6.30, Z0 - .2, X1, 6.40, Z0 + .10, W); n = 20
    for i in range(n + 1): x = s5(X0 + 26 * i / n); a, b = max(X0, x - .05), min(X1, x + .05); H.box(a, .45, Z0 - .2, b, 6.30, Z0 + (.10 if i % 5 else .20), W)
    for y in (1.10, 3.55, 5.05): H.box(X0, y, Z0 - .15, X1, y + .05, Z0 + .05, W)
    R.add('city_glass', quad((X0, .45, Z0 - .1), (X1, .45, Z0 - .1), (X1, 6.3, Z0 - .1), (X0, 6.3, Z0 - .1)), dens=0)
    # both long walls: oak in slats between white piers, a line of light over the skirting, a row of windows under the ceiling
    for side in 'we':
        x = X0 if side == 'w' else X1; w = H.wall(x, 0, Z1 if side == 'w' else Z0, 90 if side == 'w' else -90); L = q_(26); U = lambda z: q_(Z1 - z if side == 'w' else z - Z0); span = lambda a, b: tuple(sorted((U(a), U(b))))
        w.cells(0, 0, 0, L, 6, 2, T.graphite1); w.cells(0, 6, 0, L, 7, 1, T.litwhite1)
        for k in range(0, L - 2, 6): w.cells(k + 1, 10, 0, k + 5, q_(4.0), 2, T.teakslat1)
        w.cells(0, q_(4.0), 0, L, q_(4.10), 4, W); w.cells(0, q_(4.10), 0, L, q_(4.10) + 1, 3, T.g_cyan1)
        for a, b in (((2.6, 8.0), (9.0, 13.4), (17.4, 21.6), (22.6, 27.0)) if side == 'w' else ((2.6, 8.0), (18.4, 22.4), (23.2, 27.0))):
            u0, u1 = span(a, b); w.cells(u0, q_(4.35), -q_(1.2), u1, q_(5.75), 0, None); w.frame(u0, q_(4.35), u1, q_(5.75), 2, 5, W, -3); m = max(2, round((u1 - u0) / 52)); [w.cells(u0 + round((u1 - u0) * i / m) - 1, q_(4.35), -3, u0 + round((u1 - u0) * i / m) + 1, q_(5.75), 1, W) for i in range(1, m)]; e = x - .06 if side == 'w' else x + .06; p, q = (b, a) if side == 'w' else (a, b); R.add('city_glass', quad((e, 4.35, p), (e, 4.35, q), (e, 5.75, q), (e, 5.75, p)), dens=0)
        for z in (2.2, 8.5, 13.8 if side == 'w' else 9.0, 17.2 if side == 'w' else 17.9, 22.1 if side == 'w' else 22.8, 27.6):
            u = U(z); w.cells(u - 7, 0, 0, u + 7, q_(TOP), 6, P); w.cells(u - 1, 10, 6, u + 1, q_(4.0), 7, T.litwhite1)
    w = H.wall(X1, 0, Z1, 180); w.cells(0, 0, -1, q_(26), 6, 0, T.graphite1); w.cells(0, q_(2.3), -1, q_(26), q_(2.4), 0, T.teakslat1)
    # west: the way to the arena, red behind its door; south: the way to the bridge
    H.box(.8, 0, 13.9, X0, 3.1, 17.1, T.c_red); H.box(.8, 0, 14, X0 + .2, 3.0, 17, None); H.box(X0, 0, 13.8, X0 + .125, 3.2, 14, T.c_black1); H.box(X0, 0, 17, X0 + .125, 3.2, 17.2, T.c_black1); H.box(X0, 3.0, 13.8, X0 + .15, 3.65, 17.2, T.c_black1); w = H.wall(X0 + .15, 3.0, 15.5, 90); w.frame(-68, 0, 68, 26, 1, 1, T.g_red1); fit(R, 'ULTRA ARENA', X0 + .15 + .03, 3.32, 15.5, 90, .34, 3.0, mat='glow_letters', c=None, cut=0); R.lamp('area', at=(1.4, 2.95, 15.5), to=(0, -1, 0), power=26, size=(.8, 2.8), color=(1, .34, .24)); H.box(.8, .3, 14.6, .85, 2.2, 16.4, T.g_red)
    H.box(13.9, 0, Z1, 17.1, 3.1, 29.6, P); H.box(14, 0, Z1 - .1, 17, 3.0, 29.6, None)
    lintel(R, X0, X1, TOP - .95, ENDZ - .27, 3.2)
    wave(R, H, T, (X0, Z0 + .3, X1, Z1), TOP); [tray(R, H, T, a, z - .05, a + 4.6, z + .05, TOP - .32, power=30, color=(1, .90, .76), look='litwhite1') for z in (5.0, 8.5, 12.0, 15.5, 19.0, 22.5, 26.0) for a in (2.9, 8.0, 13.1, 18.2, 23.1)]


def ground(R, H, T):
    H.box(X0 - .3, -.35, 0, X1 + 3.2, 0, 29.6, T.black); G = Ground(H, (X0 - 1.2, .3, X1 + 3.2, 29.6), FLOOR); X, Z, on = G.X, G.Z, G.on; every = on(-9, -9, 99, 99); G.paint(every, 'terr'); i, j = G.i, G.j; G.paint(every & ((np.mod(i, 48) == 0) | (np.mod(j - 10, 48) == 0)), 'terr2')
    # the carpet: large rings that lie over each other, a bud where four meet
    q = (3.0, 5.9, 27.0, 26.9); m = on(*q); G.paint(m, 'p_indigo'); P = 2.4; d = [np.hypot(np.mod(X + a, P) - P / 2, np.mod(Z + b, P) - P / 2) for a, b in ((0, 0), (P / 2, P / 2))]
    G.paint(m & (d[0] < 1.0) & (d[1] < 1.0), 'p_deep'); [G.paint(m & (np.abs(e - r) < .045), c) for e in d for r, c in ((1.0, 'p_blue'), (.78, 'p_violet'))]; [G.paint(m & (e < .20), 'p_teal') for e in d]; [G.paint(m & (e < .08), 'p_gold') for e in d]; G.edge(q, [(0, 1, 'f_gold'), (1, 6, 'p_deep'), (6, 7, 'p_blue')])
    # routes
    def far(pts): return np.min([np.hypot(X - a - (c - a) * t, Z - b - (d_ - b) * t) for (a, b), (c, d_) in zip(pts, pts[1:]) for t in [np.clip(((X - a) * (c - a) + (Z - b) * (d_ - b)) / ((c - a) ** 2 + (d_ - b) ** 2), 0, 1)]], axis=0)
    for c, w, pts, *_ in LINES: f = far(pts); G.paint(every & (f < w / 2 + .07), 'v_white'); G.paint(every & (f < w / 2), c)
    for c, w, pts, *_ in LINES: a, b = pts[-1]; f = np.hypot(X - a, Z - b); G.paint(f < .52, 'v_white'); G.paint(f < .45, c); G.paint(f < .26, 'v_white')
    with H.group('floor', mirror=.5, cut=0, light=4): G.lay(T)
    for c, w, pts, *names in LINES: [flatwords(R, t, x, z, w * .56, r, 0xffffff if c not in ('v_yellow', 'v_teal') else 0x1a1a3a, y=.006) for t, x, z, r in names]
    for x, z, t in ((5, 11, '100'), (25, 11, '200'), (9.4, 18.35, '300'), (21.6, 19.4 - 1.05, '400')): flatwords(R, t, x, z, .55, 0, 0x8fa4ff, y=.005)


def stage(R, H, T):
    """12 x 3.4 m, half a metre high: a wall for the pictures, fins of light, a lectern, a robot, the idea under its own lamp"""
    x, z, y = 15, 3.75, .5; x0, x1, z0, z1 = 9, 21, 2.1, 5.45; k = T
    with H.group('stage', cut=0):
        H.box(x0, 0, z0, x1, .45, z1, T.night1); H.box(x0 - .025, .45, z0, x1 + .025, y, z1 + .025, T.stagefloor1); f = H.wall(x, 0, z1, 0); n = q_(6); f.cells(-n, 15, 0, n, 16, 1, T.g_cyan1); [f.cells(-n + 4 + i * 16, 3, 0, -n + 14 + i * 16, 13, 1, (T.velvet1, T.night1)[i % 2]) for i in range(30)]
        for s in (-1, 1):
            for i in range(2): H.box(x + s * 4.4 - .75, 0, z1, x + s * 4.4 + .75, .35 - i * .175, z1 + .3 * (i + 1), T.stagefloor1); H.box(x + s * 4.4 - .75, .325 - i * .175, z1 + .3 * (i + 1) - .025, x + s * 4.4 + .75, .35 - i * .175, z1 + .3 * (i + 1), T.g_cyan1)
        H.box(10.4, y, 2.1, 19.6, 3.60, 2.30, T.c_black1); w = H.wall(x, 0, 2.30, 0); w.frame(-q_(4.6), 24, q_(4.6), 144, 3, 1, T.steel1); H.box(10.3, 3.60, 2.05, 19.7, 3.70, 2.45, T.gold1)
        for s in (-1, 1):
            for i in range(3): a = x + s * (4.95 + i * .42); h = 2.95 - i * .55; H.box(a - .15, y, 2.4 + i * .1, a + .15, y + h, 2.55 + i * .1, T.velvet1); H.box(a - .025, y + .1, 2.55 + i * .1, a + .025, y + h - .1, 2.575 + i * .1, T.g_lilac1)
            a = x + s * 5.3; H.box(a - .25, y, z + .8, a + .25, y + .95, z + 1.25, T.c_black1); W = H.wall(a, y, z + 1.25, 0); U, V = np.meshgrid(np.arange(-10, 10) + .5, np.arange(0, 38) + .5, indexing='ij'); masked(W, (np.hypot(U, V - 10) < 7) | (np.hypot(U, V - 26) < 7), -10, 0, 0, 1, T.graphite1); masked(W, (np.hypot(U, V - 10) < 2.4) | (np.hypot(U, V - 26) < 2.4), -10, 0, 1, 2, T.steel1)
        # a lectern, the pedestal of the idea
        a, b = 18.2, z + .7; H.box(a - .3, y, b - .225, a + .3, y + .05, b + .225, T.gold1); H.box(a - .25, y + .05, b - .175, a + .25, y + .95, b + .175, T.c_teal1); H.box(a - .325, y + .95, b - .225, a + .325, y + 1.0, b + .225, T.walnut1); W = H.wall(a, y, b + .175, 0); W.frame(-9, 3, 9, 37, 1, 1, T.gold1); ball(H, (a, y + .6, b + .18), (.12, .12, .03), T.gold1); dots(H, [(a + .1 - .04 * t, y + 1.0 + .3 * t, b - .05 - .1 * t) for t in np.linspace(0, 1, 16)], T.c_black1)
        turned(H, x - .9, y, z - .2, [(0, .15, (.50, .44), T.velvet1), (.15, .20, .46, T.g_pink1)]); robot(H, T, s5(x + 1.7), y, s5(z + .35))
        for a in (-5.4, -2.6, 2.6, 5.4): H.box(x + a - .125, 4.25, z - 1.2, x + a + .125, 4.40, z - 1.0, T.c_black1); H.box(x + a - .0125, 4.40, z - 1.1, x + a + .0125, TOP - .4, z - 1.0875, T.steel1, 'empty')
    R.lamp('area', at=(x, 2.05, 2.55), to=(0, -.1, 1), power=26, size=(8.6, 2.6), color=(.72, .74, 1)); [R.lamp('spot', at=(x + s * 2.4, 5.6, 8.4), to=(-s * .12, -1, -1.25), power=95, angle=44, blend=.6, radius=.1, color=(1, .92, .82)) for s in (-1, 1)]
    for a, t in ((5.4, 'EXHIBITS A TO M'), (24.6, 'EXHIBITS N TO Z')):
        with H.group('signs', cut=0): H.box(a - 1.7, 2.20, Z0 + .05, a + 1.7, 2.80, Z0 + .15, T.c_navy1); H.wall(a, 2.20, Z0 + .15, 0).frame(-68, 0, 68, 24, 1, 1, T.gold1)
        fit(R, t, a, 2.50, Z0 + .18, 0, .27, 3.0, mat='glow_letters', font='marc', c=None, cut=0)


def stands_(R, H, T):
    for k, x, z in (('dental', 4.7, 8), ('robotics', 25.3, 8), ('trading', 9.4, 15.3), ('predictions', 21.6, 15.3), ('swag', 4.9, 20.4), ('finance', 26, 20.4)): stand(R, H, T, x, z, k)


def stair(R, H, T):
    """east, behind the wall: a flight of white stone with light under every nose, glass to its side, up to halls that open tomorrow"""
    W, S = T.panelwhite1, T.steel1; x0, x1 = X1, 30.6; H.box(x0 - .1, 0, 9.4, x1 + .1, TOP - .3, 17.5, T.panelwhite); H.box(x0, 0, 9.5, x1, TOP - .4, 17.4, None); H.box(x0, 0, 9.5, x0 + .1, TOP - .4, 17.4, None); H.box(x1 - .05, 0, 9.5, x1, TOP - .4, 17.4, T.teakslat); [H.box(x1 - .075, .2, 9.8 + i * .9, x1 - .05, TOP - .6, 9.85 + i * .9, T.litwhite1) for i in range(9)]
    n = 22; rise = 3.3 / n; run = .25
    with H.group('stair', cut=0):
        for i in range(n):
            y = round((i + 1) * rise / .025) * .025; z1 = 16.4 - i * run; H.box(x0 + .2, 0, z1 - run, x1 - .05, y, z1, T.f_white1); H.box(x0 + .25, y - .075, z1, x1 - .1, y - .05, z1 + .025, T.litwhite1); H.box(x0 + .2, 0, z1 - run, x0 + .25, y - .025, z1, W)
        top = 16.4 - n * run; H.box(x0 + .2, 0, 9.5, x1 - .05, 3.3, top, T.f_white1); H.box(x0 + .9, 3.3, 9.5, x1 - .7, 5.4, 9.525, T.g_sun1); H.box(x0 + .8, 3.3, 9.5, x0 + .9, 5.5, 9.6, S); H.box(x1 - .7, 3.3, 9.5, x1 - .6, 5.5, 9.6, S); H.box(x0 + .8, 5.4, 9.5, x1 - .6, 5.5, 9.6, S)
        dots(H, [(x0 + .22, .95 + 3.3 * t, 16.4 - 5.5 * t) for t in np.linspace(0, 1, 260)], S, 2); [H.box(x0 + .2, i * rise * 4, 16.35 - i * run * 4, x0 + .225, i * rise * 4 + 1.0, 16.375 - i * run * 4, S) for i in range(6)]
        H.box(x0, 0, 9.4, x0 + .05, .30, 17.5, None); H.box(x0 - .05, TOP - 1.25, 9.4, x0 + .10, TOP - .4, 17.5, T.c_navy1); w = H.wall(x0 - .05, TOP - 1.25, 13.45, -90); w.frame(-160, 0, 160, 34, 1, 1, T.gold1)
    R.add('glass', quad((x0 + .21, .15, 16.4), (x0 + .21, 3.4, 10.9), (x0 + .21, 4.2, 10.9), (x0 + .21, .95, 16.4)), dens=0, cut=0); fit(R, 'MORE HALLS · OPEN TOMORROW', x0 - .05 - .03, TOP - .83, 13.45, -90, .34, 7.2, mat='glow_letters', font='marc', c=None, cut=0)
    R.lamp('area', at=((x0 + x1) / 2, TOP - .5, 13.4), to=(0, -1, 0), power=85, size=(2.0, 7), color=(1, .90, .76)); R.lamp('area', at=((x0 + x1) / 2, 4.4, 9.62), to=(0, -.2, 1), power=18, size=(1.2, 2), color=(1, .82, .52)); rope(R, 29.3, 17.0, 0, n=1, step=1.9)


def small(R, H, T):
    seats = [(x + i - 1.5, z) for z in (7.5, 8.7, 9.9) for x in (11.2, 19.8) for i in range(4)]
    with H.group('chairs', cut=0): [seat(H, T, a, b, T.velvet1) for a, b in seats]
    # the plinth of the unicorn, a pump that a man works
    x, z = 15.4, 16.1
    with H.group('unicorn', cut=0): turned(H, x, 0, z, [(0, .10, 1.46, T.c_black1), (.10, .20, 1.40, T.velvet1), (.125, .175, 1.42, T.g_pink1)]); H.box(x - .9, .10, z + 1.32, x + .9, .50, z + 1.42, T.c_navy1); H.wall(x, .10, z + 1.42, 0).frame(-36, 0, 36, 16, 1, 1, T.gold1); H.box(x - 2.05, 0, z + 1.07, x - 1.72, .10, z + 1.32, T.c_red1); dots(H, [(x - 1.72 + .8 * t, .05 + .15 * t * t, z + 1.2 - .5 * t) for t in np.linspace(0, 1, 60)], T.c_black1, 2)
    fit(R, 'VALUATION: $1,000,000,000', x, .37, z + 1.45, 0, .13, 1.7, depth=.012, c=0xffd98a, cut=0); fit(R, '(pre-revenue, post-puncture)', x, .21, z + 1.45, 0, .09, 1.6, depth=.01, c=0xffffff, cut=0)
    for a, b, c in ((2.6, 10.3, 'c_aqua1'), (22.4, 9.4, 'c_rose1'), (8.0, 21.6, 'c_orange1')):
        with H.group('blowers', cut=0): turned(H, a, 0, b, [(0, .05, .40, T.c_black1), (.05, .25, .36, getattr(T, c)), (.25, .30, .38, T.steel1), (.30, .325, .33, T.c_black1, .24)]); H.wall(a, 0, b + .34, 0).cells(-6, 3, 0, 6, 9, 1, T.graphite1)
    a, b = 10.6, 19.3
    with H.group('troupe', cut=0): H.box(a - 2.1, 0, b - .85, a + 2.1, .10, b + .85, T.c_black1); H.box(a - 2.125, .05, b - .875, a + 2.125, .075, b + .875, T.g_lilac1); H.box(a - 2.1, .10, b - .85, a + 2.1, .135, b + .85, T.night1)
    fit(R, 'THEY WERE BUILT TO DO YOUR TAXES', a, .025, b + .87, 0, .04, 2.4, depth=.006, c=0xffffff, cut=0)
    # the robot that would like to go on: its notice
    with H.group('notice', cut=0): H.box(2.55, 0, 11.75, 2.60, .5, 11.80, T.steel1); W = H.wall(2.62, .45, 11.78, 90); W.cells(-18, 0, -1, 18, 17, 1, T.c_yellow1); W.frame(-18, 0, 18, 17, 1, 2, T.c_black1)
    fit(R, 'DO NOT HELP', 2.66, .72, 11.78, 90, .12, .78, depth=.01, c=0x2a1420, cut=0); fit(R, 'it is learning', 2.66, .56, 11.78, 90, .09, .7, depth=.01, c=0x5a2a10, cut=0)
    a, b = 18.6, 19.2
    with H.group('pod', cut=0): turned(H, a, 0, b, [(0, .10, .84, T.c_black1), (.10, .125, .80, T.g_cyan1), (.125, .15, .77, T.night1), (.15, .50, (.44, .34), T.panelwhite1), (.50, .85, (.34, .52), T.panelwhite1), (.85, .90, .54, T.steelwhite1), (.90, .925, .52, T.g_cyan1), (.925, .95, .49, T.panelwhite1)]); H.wall(a, .58, b + .50, 0).cells(-13, 0, -4, 13, 7, 1, T.c_black1)
    fit(R, 'WHAT IS IT?', a, .665, b + .554, 0, .11, .58, depth=.01, c=0xffffff, cut=0); wheelstand(H, T, 22.4, 19.0); pedestal(H, T, 2.75, 22.9); cutout(R, H, T, 25.4, 24.0); badges(R, H, T, 22.8, 25.4); coffee(R, H, T, 10.6, 22.4)
    for t, l, a, b, c0, c1 in (('SHOE|LEATHER|SUMMIT', 'Hall C|bring your own|mallet', 7.7, 10.7, 0x8a4a24, 0x3a1a14), ('DISRUPT|LUNCH', 'wraps served|until noon', 27.3, 11.4, 0xc83a7a, 0x4a1a5a), ('BLOCKCHAIN|OF CUSTODY', 'a talk for|lawyers', 27.3, 13.2, 0x2a4ab0, 0x14204a), ('WELCOME|ATTENDEES', 'and whoever|you are', 13.2, 26.6, 0x5a1e78, 0x17606a), ('ULTRA|ARENA', '← fights that|end on time', 2.8, 17.6, 0x8a1c34, 0x2a0a18)): rollup(R, H, T, a, b, t, l, c0, c1, seed=a)
    # registration
    a, b = 20.2, 22.6
    with H.group('desk', cut=0):
        H.box(a - 2.5, 0, b - .25, a + 2.5, .10, b + .25, T.c_black1); H.box(a - 2.5, .10, b - .30, a + 2.5, 1.0, b + .30, T.c_navy1); H.box(a - 2.55, 1.0, b - .35, a + 2.55, 1.05, b + .40, T.f_white1); W = H.wall(a, 0, b + .30, 0); W.cells(-100, 5, 0, 100, 6, 1, T.g_cyan1); W.cells(-100, 38, 0, 100, 39, 1, T.g_cyan1)
        for i in range(-5, 5): W.cells(i * 20 + 1, 8, 0, i * 20 + 19, 36, 1, T.c_blue1)
        for i in range(3): c = a - 1.8 + i * 1.5; H.box(c - .25, 1.10, b + .02, c + .25, 1.40, b + .05, T.steelwhite1); H.box(c - .05, 1.05, b + .0, c + .05, 1.15, b + .05, T.steel1); H.box(c - .2, 1.05, b - .28, c + .2, 1.075, b - .1, T.graphite1); [H.box(c + .45 + u * .16, 1.05, b + .1, c + .57 + u * .16, 1.075 + .025 * u, b + .28, (T.c_white1, T.c_yellow1, T.g_cyan1)[u]) for u in range(3)]
    fit(R, 'REGISTRATION', a, .62, b + .30 + .045, 0, .30, 4.2, font='marc', mat='glow_letters', c=None, cut=0); fit(R, 'no badge, no floor', a, .28, b + .34, 0, .13, 2.4, depth=.012, c=0xffd98a, cut=0); R.lamp('spot', at=(a, 5.4, b + 1.8), to=(0, -1, -.42), power=70, angle=64, blend=.8, radius=.12, color=(1, .92, .80))


def hung(R, H, T):
    rows = [('THE', .11, 0xffe8b0), ('GENERALLY', .20, 0xffffff), ('CONFIDENT', .20, 0xffffff), ('EXPO', .34, 0xffd02a)]
    for i, (x, z, a, b) in enumerate(((12.3, 6.9, 0x2a2f86, 0x8a2f7a), (18.7, 6.9, 0x2a2f86, 0x8a2f7a), (12.3, 12.6, 0x7a2470, 0x17606a), (18.7, 12.6, 0x7a2470, 0x17606a), (12.3, 17.4, 0x17606a, 0x2a2f86), (18.7, 17.4, 0x17606a, 0x2a2f86))): flag(R, H, T, x, z, 3.75, 5.55, 1.3, a, b, rows, f'flag{i}', TOP)


def things(R, H, T):
    put = putter(R); rope(R, 5.8, 23.75, 0, n=2, step=1.6); rope(R, 4.6, 25.35, 0, n=2, step=1.6); rope(R, 20.2, 24.6, 0, n=2, step=1.6)
    put('planter_trough', *[(a + s, 2.6, 0) for a in (5.6, 24.4) for s in (-.75, .75)]); put('potted_palm_l', (2.8, 3, 20), (27.2, 3, 200), (27.2, 17.8, 80), (7, 27.2, 140)); put('sofa_2', (26.6, 26.6, 180)); put('kiosk', (17.9, 26, 0))
    for a, b, n in ((9.6, 25.6, 2), (11.9, 25.4, 3)): put('cafe_table', (a, b)); put('cafe_chair', *[(a + .78 * math.sin(2 * math.pi * i / n), b + .78 * math.cos(2 * math.pi * i / n), 360 * i / n) for i in range(n)])
