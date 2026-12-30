"""The guests' floor in cubes, upstairs over the lobby: a broad corridor with slim piers, beams and gilt trays, silk between ivory panels, numbered doors with lamps beside them, a woven carpet that runs round the red seat at the crossing;
in the west arm a window seat over the town and the lifts, in the east arm the ice machine and the glass doors of the bridge. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
from cubes_hotel import *
from cubes_seas import MATS, words as seas_words

H_ = 3.95; TOP = 3.2; LOW = 3.45; NAVE = (9, 2, 21, 28); WINDOW = {'dawn': (6.0, (1., .72, .55)), 'morning': (9.0, (1., .93, .84)), 'noon': (11.0, (.93, .97, 1.)), 'gold': (8.0, (1., .74, .46)), 'dusk': (3.4, (.62, .56, 1.)), 'night': (1.5, (.62, .60, 1.))}


def build(R):
    R.volume = (2.5, 2.5, 27.5, 27.5, 2.08, [.4, 1.3, 2.6, 3.7]); R.layers = {'always': dict(spp=24, share=[[-55, .94], [-22, 1], [1, .97], [14, .86], [34, .80]]), **{'day_' + h: dict(spp=10, less=2) for h in WINDOW}}; R.world = None; R.cubes = True; R.even = True; R.extra['materials'] = {**{k: dict(v) for k, v in MATS.items()}, 'attic': dict(color=[.06, .034, .018], emit=[.050, .027, .013], metal=0, rough=.7)}
    R.look = 'always+day_noon'; R.extra['grade'] = {'contrast': 1.16, 'sat': 1.0, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.white = (1.68, 1.68, 1.76); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',)); box_ = ((3, 0, 2), (27, H_, 28)); R.probes = [((15.5, 1.9, 9.5), (9, 0, 2), (21, H_, 28)), ((15.5, 1.9, 21.5), (9, 0, 2), (21, H_, 28)), ((6, 1.9, 14.8), (3, 0, 4), (9, H_, 19)), ((24.2, 1.9, 14.8), (21, 0, 4), (27, H_, 19))]
    R.extra['city'] = dict(place='guest_corridor', bearing=350, lens=1.15, dip=8, bright=2.1); side = lambda a, b, w, e: dict(min=[a, 3], max=[b, 36], end=18.8, walls=[w, e, 18.95])
    R.camera = dict(roof=H_ - .02, min=[9.4, 3], max=[20.6, 36], end=27.7, front=True, back=.10, walls=[3, 27, 27.91], parts=[[[0, 0, 9, 19], side(3.4, 20.6, 3, 21)], [[21, 0, 30, 19], side(9.4, 26.6, 9, 27)], [[9, 19, 21, 30], dict(walls=[9, 21, 27.91])]]); R.signed = ['hotel_tower', 'registration_lobby', 'delano_wing', 'guest_room']; R.keep = []; R.seats = [(4.9, 11.42), (7.4, 17.4), (15.5, 14.35)]
    R.views = dict(game=((15.5, 2.9, 23.5), (15.5, 2.0, 14.5), 46), leg=((15.5, 2.9, 32), (15.5, 2.0, 23), 46), suite=((15.5, 2.9, 12.6), (15.5, 2.0, 3.6), 46), west=((7.6, 2.3, 18.8), (5.6, 1.4, 11), 62), east=((22.4, 2.3, 18.8), (24.4, 1.4, 11), 62), nook=((6.4, 2.3, 7.9), (6.9, 1.5, 4), 66), side=((17.6, 1.7, 23.2), (9, 1.6, 22.4), 60), door=((14.2, 1.6, 6.2), (15.7, 1.6, 2), 50), up=((15.5, 1.5, 21), (15.5, 3.9, 12), 70), plan=((15.5, 26, 15.2), (15.5, 0, 15.0), 62), floor=((13.2, 3.0, 19.2), (15.2, 0, 15.2), 60), lift=((8, 1.7, 15.6), (2, 1.7, 15.5), 60))
    H = R.hall = masonry.Hall((.6, -.2, .4), (30.4, 4.9, 30.2)); H.seeds = [(15.5, 1.5, 8)]; T = suite(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); overhead(R, H, T); ground(R, H, T); furnish(R)


def shell(R, H, T):
    I = T.ivory
    for a, b in (((9, 0, 2), (21, H_, 28)), ((5, 0, 4), (25, H_, 8)), ((3, 0, 11), (27, H_, 19)), ((2, 0, 14), (28, 3.0, 17)), ((14, 0, 28), (17, 3.0, 29))): H.carve(a, b, I)
    # the two walls between a side room and an arm go as a whole when the guest stands behind them; under and behind them the hall goes on
    for name, x0, x1, xa, xb in (('wall_nw', 5, 9, 3, 5), ('wall_ne', 21, 25, 25, 27)):
        H.box(x0, -.1, 8, x1, 0, 11, I); H.box(x0, H_, 8, x1, H_ + .1, 11, I); a, b = (x0 - .1, x0) if xa < x0 else (x1, x1 + .1); H.box(a, 0, 7.9, b, H_, 10.4, I); H.box(xa, -.1, 10.3, xb, 0, 11, I); H.box(xa, H_, 10.3, xb, H_ + .1, 11, I); H.box(xa, 0, 10.2, xb, H_, 10.3, I)
        with H.group(name, gives=1, cut=1): H.box(x0, 0, 8, x1, H_, 11, I); H.box(xa, 0, 10.3, xb, H_, 11, I)
    N = H.wall(9, 0, 2, 0); W = H.wall(9, 0, 28, 90); E = H.wall(21, 0, 2, -90)
    # north end: the suite and its neighbours
    n = lambda x: x - 9; roomdoor(R, H, T, N, n(15.5), 1 - 1, hero=True); roomdoor(R, H, T, N, n(11.0), 1, 'dnd'); roomdoor(R, H, T, N, n(19.4), 2, 'clean'); run(H, T, N, 12, [(n(15.5) - .92, n(15.5) + .92), (n(11) - .78, n(11) + .78), (n(19.4) - .78, n(19.4) + .78)], TOP)
    for x in (13.2, 17.6): R.lamp('spot', at=(x, 3.8, 3.0), to=(0, -1, -.55), power=5, angle=70, blend=.9, radius=.05, color=WARM)
    plate(R, 13.2, 2.62, 2.10, 0, 13, 1.35); N.cells(q_(n(13.2)) - 29, q_(2.62) - 9, 0, q_(n(13.2)) + 29, q_(2.62) + 9, 3, T.gold1)
    for w, L in ((W, None), (E, None)):
        u = (lambda z: 28 - z) if w is W else (lambda z: z - 2); a = sorted((u(28), u(19))); d = [u(z) for z in (20.2, 23.2, 26.2)]; aside = 'x<8.8' if w is W else 'x>21.2'      # seen from an arm the eye stands behind this wall
        with H.group('side_' + ('w' if w is W else 'e'), cut=0, hide=aside):
            H.box(*((8.7, 0, 19.05, 9, H_, 28) if w is W else (21, 0, 19.05, 21.3, H_, 28)), I)      # the wall itself too, with the depth of its doors
            run(H, T, w, a[1], [(v - .78, v + .78) for v in d], TOP, a[0])
            for v, k, tag in zip(d, (5, 6, 7) if w is W else (8, 9, 10), (None, 'clean', None) if w is W else (None, 'dnd', None)): roomdoor(R, H, T, w, v, k, tag, hide=aside)
        a = sorted((u(2), u(4))); run(H, T, w, a[1], [], TOP, a[0])
    # side rooms: the wall with a door, the outer wall
    for x0, door, k, tag in ((5, 6.3, 3, 'dnd'), (21, 23.1, 4, None)):
        w = H.wall(x0, 0, 4, 0); roomdoor(R, H, T, w, door - x0, k, tag); run(H, T, w, 4, [(door - x0 - .78, door - x0 + .78)], TOP)
    run(H, T, H.wall(5, 0, 8, 90), 4, [], TOP); run(H, T, H.wall(25, 0, 4, -90), 4, [], TOP)
    # arms
    for w, L, z0 in ((H.wall(3, 0, 19, 90), 8, None), (H.wall(27, 0, 11, -90), 8, None)): run(H, T, w, L, [(1.75 if w.r == 90 else 2.75, 5.25 if w.r == 90 else 6.25)], TOP)
    for x0 in (3, 21): flat(H, T, H.wall(x0 + 6, 0, 19, 180), 6, TOP)
    with H.group('wall_nw', gives=1, cut=1):
        flat(H, T, H.wall(9, 0, 8, 180), 4, TOP); run(H, T, H.wall(9, 0, 11, 90), 3, [], TOP); w = H.wall(3, 0, 11, 0); f = dict(gives='wall_nw', cut=0); opening(H, T, w, .7, 5.3, 3.02, deep=.45, foot=.55, sill=True, wide=6); back = citywindow(R, H, T, w, 3.0, 4.6, .55, 2.47, cols=4, d=-14, transom=.55, **f); R.add('city_sheet', back(-.42), dens=0, hide='g<10.9&x<10.2', **f); w.box(.35, 3.20, 0, 5.65, 3.26, .14, T.gold1); w.box(.35, 3.0, .10, 5.65, 3.20, .16, T.velvet1); curtain(H, T.velvet1, w, .38, 1.35, .10, 3.2, 0, 1, 1.15); curtain(H, T.velvet1, w, 4.65, 5.62, .10, 3.2, 0, -1, 1.15)
    with H.group('wall_ne', gives=1, cut=1):
        flat(H, T, H.wall(25, 0, 8, 180), 4, TOP); run(H, T, H.wall(21, 0, 8, -90), 3, [], TOP); w = H.wall(21, 0, 11, 0); niche(R, H, T, w)
    seat(R, H, T); lifts(R, H, T); bridge(R, H, T); lintel(R, 8.8, 21.2, H_, 27.44); lintel(R, 9.0, 27.44, H_, 18.94, side='w', hide='x>8.9'); lintel(R, 21.0, 27.44, H_, 18.94, side='e', hide='x<21.1'); behind(R); above(R); lintel(R, 2.8, 8.98, H_, 18.94, hide='x>8.9'); lintel(R, 21.02, 27.2, H_, 18.94, hide='x<21.1')
    for h, (p, c) in WINDOW.items(): R.lamp('area', layer='day_' + h, at=(6, 1.85, 10.84), to=(0, -.18, 1), power=p * 4.2, size=(4.4, 2.3), color=c)


def niche(R, H, T, w):
    """where the machines stand: a bay of black and cream tiles under a lit board"""
    tiles = H.look([0xf3ecdc, 0x24343c], lambda i, j, k: (i // 3 + j // 3) % 2, rough=.12, vary=.04); a, b, v = q_(.45), q_(4.05), q_(2.75); w.cells(a, 0, -8, b, v, 0, None); w.cells(a - 2, 0, -10, b + 2, v + 2, -8, tiles, 'full'); w.panel(a - 6, 0, b + 6, v + 6, [(1, 3, gilt(T)), (4, 2, T.white1), (1, 3, gilt(T))]); w.cells(a, 0, 0, b, 6, 3, None)
    w.cells(a, v - 3, -8, b, v, -6, T.milk1); R.lamp('area', at=(23.25, 2.66, 10.95), to=(0, -1, .25), power=5, size=(3.3, .1), color=(.86, .95, 1)); run(H, T, w, 6, [(0, 4.3)], TOP)
    sign_ = H.look([0x0f3c5c], rough=.25, vary=.04, coat=.8, grain=1); c = q_(1.0); w.cells(c - 16, q_(2.86), 0, c + 16, q_(3.14), 5, sign_); w.frame(c - 17, q_(2.86) - 1, c + 17, q_(3.14) + 1, 1, 6, T.gold1); seas_words(R, 'Ice', 22.0, 2.925, 11.13, 0, .18, .02, 'neon', tone=(.62, .92, 1.0), gives='wall_ne', cut=0)


def above(R):
    """dark boards over the ceiling: past the edge of a tray, where the beam before it is cut open for the eye, one looks out over it"""
    f = dict(dens=0, cut=0); y, t = H_ + .03, H_ + 6
    R.add('mahogany', quad((8.5, y, 19.5), (21.5, y, 19.5), (21.5, t, 19.5), (8.5, t, 19.5)), hide='z<19.6', **f)
    R.add('attic', quad((21.2, y, 2), (21.2, y, 28), (21.2, t, 28), (21.2, t, 2)), hide='x>21.1', **f); R.add('attic', quad((8.8, y, 28), (8.8, y, 2), (8.8, t, 2), (8.8, t, 28)), hide='x<8.9', **f)
    R.add('attic', quad((8.75, y, 2), (8.75, y, 19), (8.75, t, 19), (8.75, t, 2)), **f); R.add('attic', quad((21.25, y, 19), (21.25, y, 2), (21.25, t, 2), (21.25, t, 19)), **f)      # and the same for those who stand in an arm


def behind(R):
    """where a whole wall has given way the sides of its place show: light within it, which nobody sees while it stands"""
    for x in (7, 23): R.lamp('point', at=(x, 2.0, 9.4), power=2.0, radius=.35, color=WARM); R.lamp('area', at=(x, 3.2, 9.4), to=(0, -1, 0), power=2.4, size=(2.4, 1.6), color=WARM)


def seat(R, H, T):
    """the window seat: a bench of ivory panels with a mattress of velvet and cushions, drapes on both sides"""
    with H.group('seat', cut=0):
        H.box(3.45, 0, 10.62, 8.55, .40, 11.35, T.white1); w = H.wall(3.45, 0, 11.35, 0); n = q_(5.1); [w.panel(round(n * i / 5) + 3, 4, round(n * (i + 1) / 5) - 3, 14, [(1, 1, T.white1), (1, 2, T.white1), (1, 1, gilt(T)), (None, 0, T.ivory1)]) for i in range(5)]; w.cells(0, 0, 0, n, 3, 2, T.brown1); H.box(3.40, .375, 10.62, 8.60, .40, 11.40, gilt(T)); H.box(3.50, .40, 10.64, 8.50, .50, 11.375, T.velvet1)
        for x, c, t in ((3.85, 0xc9974a, 0), (4.25, 0x4b8078, 1), (5.75, 0xeadbc0, 0), (6.9, 0xc0606c, 1), (7.75, 0x4b8078, 0), (8.15, 0xc9974a, 1)):
            look = H.look([c], rough=.92, vary=.08, grain=1); H.shape_(x - .22, .50, 10.66, x + .22, .92, 10.92, look, lambda X, Y, Z: (np.abs((X - x) / .21) ** 3 + np.abs((Y - .70) / .20) ** 3 + np.abs((Z - 10.79 + .16 * (Y - .7)) / .085) ** 2) < 1)


def lifts(R, H, T):
    """two pairs of doors with rising suns at the end of the west arm, one at the end of the hall"""
    w = H.wall(2, 0, 17, 90); H.box(1.7, 0, 14, 2, 3.0, 17, T.walnut); b = H.wall(2, 0, 14, 0); b.cells(0, 0, 0, 40, 6, 2, T.brown1); b.cells(0, 6, 0, 40, 120, 1, T.walnut1); b.panel(4, 12, 36, 112, [(1, 2, gilt(T)), (None, 0, T.silk)])
    for u in (.78, 2.22): w.box(u - .65, 0, -.25, u + .65, 2.5, 0, T.bronze1); w.box(u - .55, 0, -.2, u + .55, 2.4, .1, None); liftdoors(H, T, w, u, 1.1, 2.4, -4); surround(H, T, w, u, 1.1, 2.4)
    w.cells(q_(1.5) - 2, 42, 0, q_(1.5) + 2, 52, 1, T.brass1); w.cells(q_(1.5), 46, 1, q_(1.5) + 1, 48, 2, T.glow1); sign(R, H, T, 'Registration', 3, 90, 1.7); R.lamp('area', at=(2.5, 2.96, 15.5), power=5, size=(.4, 2.2), color=WARM); H.box(3.0, 2.95, 14, 3.05, 3.0, 17, gilt(T))
    s = H.wall(17, 0, 29, 180); H.box(14, 0, 29, 17, 3.0, 29.3, T.walnut); s.box(.6, 0, -.2, 2.4, 2.4, .1, None); liftdoors(H, T, s, 1.5, 1.8, 2.4, -4); surround(H, T, s, 1.5, 1.8, 2.4); R.lamp('area', at=(15.5, 2.96, 28.5), power=4, size=(2.2, .4), color=WARM)
    for x, r in ((3, 90), (27, -90)): a = H.wall(x, 0, 17 if r == 90 else 14, r); a.panel(-6, -6, 126, 126, [(1, 4, gilt(T)), (4, 3, T.white1), (1, 4, gilt(T))])


def bridge(R, H, T):
    """glass doors in brass at the end of the east arm and what one sees of the way over to the Delano: a pale passage with a white orchid of light"""
    b = H.wall(27, 0, 14, 0); b.cells(0, 0, 0, 40, 6, 2, T.brown1); b.cells(0, 6, 0, 40, 120, 1, T.walnut1); b.panel(4, 12, 36, 112, [(1, 2, gilt(T)), (None, 0, T.silk)]); H.box(27.9, 0, 14, 28.3, 3.0, 17, T.white1); w = H.wall(28, 0, 14, -90); vestibule(H, T, 28.3, 15.5, -90, 2.7, 1.5, 2.9, T.white_stone); w.box(.15, 0, -.4, 2.85, 2.85, .1, None); panes(R, w, *doorleaves(H, T, w, 1.5, 2.7, 2.85, d=-8)); R.lamp('area', at=(29.0, 2.82, 15.5), power=7, size=(1.0, 2.0), color=(.96, .97, 1.)); sign(R, H, T, 'Delano', 27, -90, 1.1)


def sign(R, H, T, text, x, r, wide):
    """over the way out of an arm: gold letters that shine on a dark plate"""
    e = H.wall(x, 0, 15.5, r); n = q_(wide / 2); e.cells(-n, q_(3.13), 0, n, q_(3.41), 4, T.plain_black1); e.frame(-n - 1, q_(3.13) - 1, n + 1, q_(3.41) + 1, 1, 5, T.gold1); seas_words(R, text, x + (.115 if r > 0 else -.115), 3.195, 15.5, r, .20, .02, 'neon', tone=(.90, .64, .30), fat=.004, space=1.08, wide=wide - .3)


def overhead(R, H, T):
    with H.group('ceiling', cut=0):
        for z in (10.5, 19.5): beam(H, T, (9, z - .3, 21, z + .3), LOW, H_)
        beam(H, T, (9, 27.2, 21, 27.8), LOW, H_)
        for x in (12.5, 18.5): [beam(H, T, (x - .25, a, x + .25, b), LOW, H_) for a, b in ((2, 10.2), (10.8, 19.2), (19.8, 27.2))]
        for x0, x1 in ((8.6, 9.0), (21.0, 21.4)): [beam(H, T, (x0, a, x1, b), LOW, H_) for a, b in ((4, 8), (11, 19))]
        N = H.walls((9, 2, 21, 28)); crown(H, T, N['n'][0], 0, 12, H_); [crown(H, T, N[s][0], a, b, H_) for s, a, b in (('w', 24, 26), ('w', 17, 20), ('w', 0, 9), ('e', 0, 2), ('e', 6, 9), ('e', 17, 26))]
        for x0, z0, x1, z1 in ((5, 4, 8.6, 8), (21.4, 4, 25, 8), (3, 11, 8.6, 19), (21.4, 11, 27, 19)): [crown(H, T, w, 0, L, H_) for s, (w, L) in H.walls((x0, z0, x1, z1)).items() if s in 'n' + ('w' if x0 < 9 else 'e')]
        for i, q in enumerate(((13.0, 2.7, 18.0, 9.9), (13.0, 11.3, 18.0, 18.7), (13.0, 20.3, 18.0, 26.8), (3.5, 12.6, 8.2, 17.4), (21.8, 12.6, 26.5, 17.4))):
            (x0, z0, x1, z1, y), (a, b) = tray(H, T, q, H_, .85); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; X0, Z0, X1, Z1 = q
            for p, to, L in (((cx, Z0 + a), (0, .75, .35), X1 - X0 - .8), ((cx, Z1 - a), (0, .75, -.35), X1 - X0 - .8), ((X0 + a, cz), (.35, .75, 0), Z1 - Z0 - .8), ((X1 - a, cz), (-.35, .75, 0), Z1 - Z0 - .8)): R.lamp('area', at=(p[0], H_ + b, p[1]), to=to, power=.75 * L, size=(L, .05), color=COVE)
            n = 2 if i in (0, 2) else 1
            for k in range(n):
                z = s5(cz + (k - (n - 1) / 2) * 2.4)
                with H.group(f'lustre{i}{k}', light=0, cut=0): lustre(H, T, s5(cx), y, z, .45, .62)
                R.lamp('area', at=(cx, y - .92, z), power=11, size=(.9, .9), color=WARM); [R.lamp('area', at=(cx + e * .54, y - .45, z), to=(e, .4, 0), power=1.2, size=(.8, .4), color=COVE) for e in (-1, 1)]
        for x0, x1 in ((9.3, 11.9), (19.1, 21 - .3)):
            for z in (3.0, 5.4, 7.8, 11.6, 14.0, 16.4, 20.2, 22.4, 24.6): q = (s5(x0 + .1), z, s5(x1 - .1 if x1 < 20 else x0 + 1.55), z + 1.9); coffer(H, T, q, H_, .10); R.lamp('spot', at=((q[0] + q[2]) / 2, H_ + .03, z + .95), power=13, angle=62, blend=.8, radius=.05, color=WARM)
        for x in (5.7, 22.1): q = (x, 4.8, x + 2.2, 7.2); coffer(H, T, q, H_); R.lamp('spot', at=(x + 1.1, H_ + .03, 6.0), power=26, angle=74, blend=.8, radius=.05, color=WARM)
        # over every door a lamp in the ceiling
        for x, z in [(9.75, z) for z in (20.2, 23.2, 26.2)] + [(20.25, z) for z in (20.2, 23.2, 26.2)] + [(11, 2.75), (19.4, 2.75), (6.3, 4.55), (23.1, 4.55)]: R.lamp('spot', at=(x, 3.75, z), power=5, angle=58, blend=.9, radius=.05, color=WARM)
        [R.lamp('spot', at=(x, 3.75, 2.8), power=4.5, angle=58, blend=.9, radius=.05, color=WARM) for x in (15.1, 15.9)]
    for x in (12.5, 18.5):
        for z in (10.5, 19.5, 27.5):
            with H.group(f'post{x:.0f}{z:.0f}', gives=1, cut=1, **({'hide': 'z>27.9'} if z > 27 else {})): post(H, T, x, z, .5, LOW)
            z < 27 and R.lamp('spot', at=(x, 3.8, z + 1.7), to=(0, -1, -.62), power=11, angle=52, blend=.9, radius=.06, color=WARM)      # its face towards the eye


def ground(R, H, T):
    x0, z0, x1, z1 = 1.95, 1.95, 28.05, 29.05; n, m = q_((x1 - x0) / 2), q_((z1 - z0) / 2); X, Z = np.meshgrid(x0 + (np.arange(n) + .5) * .05, z0 + (np.arange(m) + .5) * .05, indexing='ij'); inn = lambda a, b, c, d, X=X, Z=Z: (X > a) & (X < c) & (Z > b) & (Z < d)
    halls = lambda X, Z: inn(9, 2, 21, 28, X, Z) | inn(5, 4, 25, 11, X, Z) | inn(3, 10.3, 27, 19, X, Z); stone = inn(2, 14, 3, 17) | inn(27, 14, 28, 17) | inn(14, 28, 17, 29) | inn(21.35, 11, 25.2, 12.1); way = lambda X, Z: inn(13.1, 2.5, 17.9, 27.4, X, Z) | inn(3.2, 14.0, 26.8, 17.0, X, Z) | (np.hypot(X - 15.5, Z - 13.5) < 3.2)
    with H.group('floor', cut=0):
        F = np.zeros((n, m), int); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); e = carpets.edge(stone); F[(i // 6 + j // 6) % 2 == 0] = 1; F[e < 3] = 2; F[e == 3] = 3; pave(H, F, [T.cream_stone1, T.brown1, T.black1, T.goldstone1], x0, z0, stone, -.05, 2, 2)
        F = trellis(n, m); mask = halls(X, Z) & ~stone; e = carpets.edge(mask & ~way(X, Z)); F[(e >= 0) & (e < 4)] = 1; F[e == 2] = 3; pave(H, F, wool(H, *HUSH), x0, z0, mask, -.05, 2, 2)
    with H.group('rugs', cut=0, mirror=0):
        n, m = n * 2, m * 2; X, Z = np.meshgrid(x0 + (np.arange(n) + .5) * .025, z0 + (np.arange(m) + .5) * .025, indexing='ij'); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); mask = way(X, Z); F = hush(n, m, 34, 20); e = carpets.edge(mask); F = braid(F, e, i, j)
        # round the red seat: a ring of palm leaves on black
        r = np.hypot(X - 15.5, Z - 13.5) / .025; a = np.arctan2(X - 15.5, Z - 13.5); c = (r > 50) & (r < 104); F[c] = 1; k = np.mod(a / TAU * 20, 1) - .5; q = (r - 56) / 42; leaf = np.abs(k) * r * TAU / 20 < 11 * np.sin(np.pi * np.clip(q, 0, 1)) ** .8; F[c & leaf & (q > 0) & (q < 1)] = 6; F[c & leaf & (np.abs(k) * r * TAU / 20 < .8) & (q > 0) & (q < 1)] = 3; F[(np.abs(r - 104) < 1.2) | (np.abs(r - 108) < .7)] = 3; F[(r > 98) & (r < 101)] = 4
        pave(H, F, wool(H, *HUSH), x0, z0, mask, 0, 1, 1)


def furnish(R):
    """what stands on the floor; places and turns as in the walk (docs/rpg/js/world3d/rooms/hotel.js says which tiles they shut)"""
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    put('console_table', (13.1, 2.27), (17.6, 2.27)); put('flower_urn', (13.1, 2.27, 0, .42, .98), (17.6, 2.27, 60, .42, .98)); put('table_lamp', (13.72, 2.27, 0, .9, .98), (16.98, 2.27, 0, .9, .98)); [R.lamp('point', at=(x, 1.5, 2.4), power=.5, radius=.09, color=GLOW) for x in (13.72, 16.98)]
    put('sofa_2', (11.0, 6.3)); put('lounge_chair', (19.6, 7.2, 40), (4.2, 17.4, 90), (7.4, 17.4, -90)); put('lounge_chair_red', (22.6, 17.4, 90), (25.8, 17.4, -90), model='lounge_chair', tint=(.72, .16, .22)); put('coffee_table_round', (11.0, 7.65, 0, .9), (20.3, 8.6, 0, .85), (5.8, 17.5, 0, .85), (24.2, 17.5, 0, .85)); put('orchid_bowl', (11.0, 7.65, 0, 1, .38), (24.2, 17.5, 60, 1, .36), (5.8, 17.5, 30, 1, .36))
    put('giant_lamp', (9.75, 8.9, 0, .72)); R.lamp('point', at=(9.75, 1.45, 8.9), power=2.2, radius=.22, color=GLOW); put('borne', (15.5, 13.5, 0, .86), dear=1)
    put('kentia_brass', (5.65, 6.7, 20, .72), (24.35, 6.7, 70, .72), (3.65, 12.95, 40, .74)); put('ginger_pot', (12.5, 20.6, 0, .8), (18.5, 21.0, 40, .8), (9.55, 24.75, 80, .8), (20.45, 21.7, 10, .8))
    put('painting_1', (8.35, 4.03, 0, 1, 1.72), (9.03, 21.72, 90, .8, 1.72)); put('painting_2', (21.7, 4.03, 0, .8, 1.72), (20.97, 21.72, -90, .8, 1.72)); put('painting_3', (26.05, 11.03, 0, 1, 1.72), (9.03, 24.72, 90, .8, 1.72), (20.97, 24.72, -90, .8, 1.72))
    put('mirror_round', (17.6, 2.05, 0, 1.15, 1.95)); put('ice_machine', (22, 11.28)); put('vending_machine', (23.2, 11.30, 0, .98), (24.35, 11.30, 0, .98)); put('linen_cart', (18.95, 12.4)); put('towel_stack', (22.75, 13.4, 20))
    put('towel_elephant', (17.4, 6.4, 184, 1.05), (17.1, 4, 192, 1.05)); put('towel_swan', (17.5, 10, 175, 1.05), (17.4, 5.2, 180, 1.05)); put('towel_rabbit', (17.3, 8.8, 180, 1.1)); put('towel_cobra', (17.3, 7.6, 176, 1.1)); put('towel_crab', (18, 11.2, 160, 1.1))
    put('lion_balloon', (12.4, 8.9, 12)); put('luggage_cart_loaded', (12, 21.3, 80)); put('dome_cart', (18.7, 25, 84)); put('drinks_tray', (5.4, 4.7, 12), (9.75, 19.4, 80), (24.4, 4.75, -20), (20.25, 24.4, -80))
