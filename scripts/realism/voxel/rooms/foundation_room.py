"""The Foundation Room in cubes: a members' club behind a round gate, carved teak and oxblood, four cusped windows over the whole boulevard, hangings between lit lattices, a hearth, the smiling one on his lotus, clouds of pierced lanterns, deep sofas on woven wheels.
The plan is the walk's (../../world/export-plan.mjs)."""
import copy, math
import numpy as np
import carpets, masonry
import drawings_salon as art
from cubes_raj import *
from cubes_hotel import lintel
from cubes_night import brighter
from cubes_seas import past

H_ = 4.9; X0, X1, Z0, Z1 = 3, 27, 3, 28; HALL = (X0, Z0, X1, Z1); FIELD = (9.6, 8.4, 21.4, 17.6); LAMP = 'lamp_room'; DAYS = ('dawn', 'morning', 'noon', 'gold', 'dusk', 'night'); BAYS = (10.1, 13.7, 17.3, 20.9); LOUNGES = ((6, 8.6, 'w'), (7.4, 17.4, 'a'), (22.6, 17.8, 'p'), (7, 24.2, 'w'), (23.6, 24.2, 't'))


def build(R):
    R.volume = (3.6, 3.9, 26.4, 27.6, 1.9, [.4, 1.3, 2.6, 4.2]); R.world = dict(place='foundation_room', bearing=8, gain=1.8, portals=[((x, 2.4, Z0 + .05), (0, 0, 1), 2.7, 3.2) for x in BAYS]); R.layers = {'always': dict(spp=24), LAMP: dict(spp=22, share=[[-6, 1], [4, .85], [16, .6]]), **{'day_' + h: dict(spp=14, less=2) for h in DAYS}}
    R.cubes = True; R.even = True; R.look = f'always+{LAMP}+day_night'; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()} | {'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.03, specular=.35)}; R.extra['grade'] = {'contrast': 1.22, 'sat': 1.10, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.white = (1.62, 1.70, 1.90); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',)); R.extra['city'] = dict(place='foundation_room', bearing=8, lens=1.12, dip=0.5, bright=2.2)
    box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15.5, 2.0, 20), *box_), ((15.5, 2.0, 8), *box_), ((6.5, 2.0, 13), *box_), ((23.5, 2.0, 13), *box_)]; R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['high_limit_salon']; R.seats = []; R.keep = ['gothicHearth:live:0', 'csPrayerWheels:live:0.03', 'csWishTree:live:0.03']
    R.views = dict(game=((15.5, 2.9, 27.8), (15.5, 2.0, 18.4), 46), door=((15.5, 2.9, 32.6), (15.5, 2.0, 23), 46), north=((15.5, 2.9, 15.4), (15.5, 2.0, 6), 46), west=((8, 2.9, 23.4), (7.6, 2.0, 14), 46), east=((22.4, 2.9, 20.4), (22.8, 2.0, 11), 46), hearth=((7, 2.9, 12.4), (6.6, 2.0, 3), 46), bar=((22.6, 2.9, 12.6), (23, 2.0, 3), 46), south=((9, 2.9, 32.6), (9, 2.0, 23), 46), plan=((15, 25, 15.6), (15, 0, 15.5), 60))
    H = R.hall = masonry.Hall((2.4, -.2, 2.0), (27.6, 6.6, 30)); H.seeds = [(15.5, 1.8, 20.5)]; T = raj(H); H.fields[''] = {'cut': 0}; T.wood = copy.copy(T); [setattr(T.wood, a + g, getattr(T, b + g)) for a, b in (('rosewood', 'teak'), ('lacquer', 'teakdark'), ('cinnabar', 'vermil')) for g in ('', '1')]
    shell(R, H, T); overhead(R, H, T); ground(R, H, T); north(R, H, T); lounges(R, H, T); middle(R, H, T); hours(R); brighter(R, 2.0, LAMP)


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.oxblood); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.teak); H.carve((14, 0, 26), (17, 3.4, 29.4), T.teak); H.box(14, 0, 27.95, 17, 3.4, 29.4, None); W = H.walls(HALL); n, w, e, s = (W[k][0] for k in 'nwes'); uw = lambda z: Z1 - z; ue = lambda z: z - Z0
    q = q_(24.); s.cells(0, 0, -1, q_(9.9), 38, 0, T.teak1); s.cells(q_(13.1), 0, -1, q, 38, 0, T.teak1)
    for a, b, ks in ((28, 21.6, [0, 'j', 1, 'j']), (21.6, 18.0, ['j', 2]), (18.0, 14.75, ['j', 'j']), (12.15, 8.0, ['j', 1, 'j']), (8.0, 3.2, ['j', 0, 'j'])): rajwall(R, T, w, uw(a), uw(b), H_, ks)
    rajwall(R, T, w, uw(14.75), uw(12.15), H_, [None]); picture(H, T, w, uw(13.45), 2.35, art.lilies(), 1, 1); R.lamp('area', at=(X0 + .6, 3.15, 13.45), to=(-.75, -.8, 0), power=2.4, size=(.05, 1.8), color=WARM); w.cells(q_(uw(13.45)) - 14, 125, 0, q_(uw(13.45)) + 14, 127, 10, T.brass1)
    for a, b, ks in ((3.2, 9.2, ['j', 2, 0, 'j']), (9.2, 15.0, ['j', 1, 'j', 'j']), (15.0, 21.6, ['j', 0, 'j', 2]), (21.6, 28, ['j', 1, 'j', 0])): rajwall(R, T, e, ue(a), ue(b), H_, ks)
    with H.group('console', cut=1): console(H, T, w, uw(13.4), .9)
    put(R, 'ginger_pot', (3.28, 13.25, 0, .42, .82)); put(R, 'candle_trio', (3.25, 13.68, 0, .8, .82))


def north(R, H, T):
    n = H.wall(X0, 0, Z0, 0); u = lambda x: x - X0; rajwall(R, T, n, .02, u(8.35), H_, [None], lit=0); n.cells(q_(u(6.9)), q_(.98), 0, q_(u(8.35)), q_(3.5), 1, T.oxblood1); rajwall(R, T, n, u(22.65), 23.98, H_, [None, None], lit=.0)
    for x in BAYS: rajwall(R, T, n, u(x) - 1.8, u(x) + 1.8, H_, [None], dado=.55, top=4.0, lit=0); archwindow(R, T, n, u(x), 3.15, .60, 3.75)
    hearth(R, T, 5, Z0); seated(R, T, 15.5, 5.2)
    # the bar in its corner, under an arch
    with H.group('counter', cut=1): longbar(R, T, 23.35, 26.85, 4.30, 4.85, 1.10, front=T.oxblood1, top=T.nero1, brass=False)
    shelves(R, T.wood, 23.4, 26.8, Z0, .95, 2.75, 3, .28, glow=T.amber1 if False else T.onyx1, power=1.1); N, M = q2(3.5), q2(.9); O = cusped(N, M, N / 2 - 6, 2, lobes=7, point=1.2, bite=.06); arch(H, T, n, q_(u(25.1)) - N // 2, q_(2.98), N, M, O, 13)
    put(R, 'bar_stool', *[(x, 5.32, 180 + d) for x, d in ((24.0, 6), (25.0, -8), (26.0, 4))], lo=True, tint=(.52, .16, .16)); put(R, 'glasses', (24.2, 4.6, 0, .9, 1.10), (26.2, 4.6, 70, .9, 1.10), model='glass_tumblers', lo=True); put(R, 'bar_lamp', (23.55, 4.55, 0, .8, 1.10), model='drum_lamp'); R.lamp('point', at=(23.55, 1.5, 4.6), power=.3, radius=.1, color=SPICE)
    for x, z in ((13.4, 5.4), (17.6, 5.4), (12.6, 26.3), (18.4, 26.3), (3.5, 20.6), (26.5, 20.8)): candelabra(R, T, x, z)
    censer(R, T, 12.4, 7.6, 'censer_w'); censer(R, T, 18.6, 7.6, 'censer_e'); wheels(R, T, 3.75, 16.2); wishtree(R, T, 20.3, 9.4)


def overhead(R, H, T):
    lintel(R, X0 - .2, X1 + .2, H_ - .06, 27.44); v = FIELD; W = T.wood
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.teak); H.box(14, 3.4, Z1, 17, 3.5, 29.4, T.teak); a, b = v[1] - .1, v[3] + .1
        beams(R, W, (X0 + .3, Z0 + .3, X1 - .3, a), H_, (7, 2), .8); beams(R, W, (X0 + .3, b, X1 - .3, Z1 - .3), H_, (7, 3), .8); beams(R, W, (X0 + .3, a, v[0] - .1, b), H_, (2, 3), .8); beams(R, W, (v[2] + .1, a, X1 - .3, b), H_, (2, 3), .8); D = copy.copy(T.rose.dark); D.gold1 = T.leafed; D.cream = T.oxblood; D.white1 = D.ivory1 = T.teak1; D.white = D.ivory = T.teak; f = dome(R, D, v, H_, .30, 1.1, D)
        n = min(q_(f[2] - f[0]), q_(f[3] - f[1])) // 2 * 2 - 8; M = mandala(n, (7, 0, 3, 7, 3, 3, 0)); tone = np.array([T.vermil1.ids()[0], 0, 0, T.leafed.ids()[0], 0, 0, 0, T.teakdark1.ids()[0]], np.uint16); ids = np.where(M >= 0, tone[np.clip(M, 0, 7)], 0).astype(np.uint16); H.stamp(ids[:, None, :], H.c((f[0] + f[2]) / 2, 0) - n // 2, H.c(f[4], 1) - 1, H.c((f[1] + f[3]) / 2, 2) - n // 2)
    for x, z, w, d, n, top, s, tones in ((6, 8.1, 3.6, 1.6, 6, H_, 1, None), (15.5, 11.2, 6.2, 2.4, 13, f[4], 2, None), (7.4, 17.3, 3.2, 1.2, 6, H_, 3, ('amber', 'rose', 'amber')), (22.6, 17.4, 3.2, 1.2, 6, H_, 4, ('amber', 'ruby', 'rose')), (6.0, 23.4, 3.4, 1.4, 6, H_, 5, None), (22.9, 23.4, 3.4, 1.4, 6, H_, 6, None)):
        name = f'lanterns{s}'; H.fields.setdefault(name, {}).update(hide=past(x, z, w / 2, .3)); cloud_(R, T, x, z, w, d, n, top, s, 3.30, 4.15 if top == H_ else 4.5, name=name, power=3.0 if n < 9 else 6.0, **({} if tones is None else dict(tones=tones)))
    for x in (8.5, 15.5, 22.5): R.lamp('area', layer=LAMP, at=(x, 4.3, 27.6), to=(0, -.45, -1), power=11, size=(5.4, .5), color=WARM)
    for x, z in ((8, 20.2), (15.5, 19.6), (23, 20.2), (8, 12.0), (23, 12.0)): R.lamp('area', layer=LAMP, at=(x, 4.6, z), to=(0, -.6, -1), power=7.5, size=(4.6, .4), color=WARM)
    for x, z, p, a in ((15.4, 17.2, 20, 50), (15.5, 23.6, 18, 46), (18.5, 23.6, 11, 34), (26.0, 12, 13, 46), (24.4, 5.6, 13, 50), (10.2, 6.2, 13, 46), (20.8, 6.2, 13, 46), (11.6, 21.4, 12, 40), (22.4, 21.4, 12, 40), (7.4, 15.2, 12, 44), (22.6, 15.6, 12, 44), (4.6, 16.2, 14, 40), (4.4, 13.4, 9, 36)): R.lamp('spot', layer=LAMP, at=(x, H_ + .2, z), power=p, angle=a, blend=.9, radius=.08, color=WARM)


def ground(R, H, T):
    n, m = q_(24.), q_(26.4); x0, z0 = X0, Z0; i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); X, Z = x0 + (i + .5) * CELL, z0 + (j + .5) * CELL; mask = (Z < Z1) | ((X > 14) & (X < 17)); wood = (X > 9) & (X < 22) & (Z > 9) & (Z < 19)
    with H.group('floor_dark', cut=0, mirror=.16):
        e = np.minimum(np.minimum(X - 9, 22 - X), np.minimum(Z - 9, 19 - Z)) / CELL; F = np.zeros((n, m), int); K = khatam(n, m, 40, (0, 0)); F[K] = 1; band_ = (e > -26) & (e <= 0); F[band_] = 0; F[(e > -3) & (e <= 0)] = 2; F[(e > -26) & (e <= -23)] = 2; s = khatam(n, m, 20, (0, 0)); F[band_ & (e < -3) & (e > -23) & s] = 2; pave(H, F, [H.look([0x120a06, 0x170d08, 0x1b100a], veins(46, .014, 5, slab=20), rough=.12, vary=.05), H.look([0x2c170c], rough=.12, vary=.05, grain=1), T.line1], x0, z0, mask & ~wood, -.05, 1, 2)
        x, y = np.abs(np.mod(i, 48) - 24 + .5), np.abs(np.mod(j, 48) - 24 + .5); sq = np.minimum(np.maximum(x, y), (x + y) / math.sqrt(2)); G = np.where(sq < 16, 0, 1); G[(np.abs(sq - 16) < .8)] = 3; G[(np.minimum(x, y) < .55) & (np.maximum(x, y) > 16)] = 3; G[sq < 7] = 2; G[np.abs(sq - 7) < .7] = 3; pave(H, G, [T.leaf_teak, T.teak1, T.teaklight1, T.teakdark1] if hasattr(T, 'leaf_teak') else [H.look([0x6e3c20, 0x784426], lambda i, j, k: (noise(i * .06, 0 * j, k * .7, 9) > 0) * 1, rough=.24, vary=.06, coat=.5, grain=1), H.look([0x55301a, 0x5e361e], lambda i, j, k: (noise(i * .7, 0 * j, k * .06, 10) > 0) * 1, rough=.24, vary=.06, coat=.5, grain=1), H.look([0x9a6236], rough=.24, vary=.08, coat=.5, grain=1), H.look([0x2a160d], rough=.3, vary=.05, grain=1)], x0, z0, wood, -.05, 1, 2)
    with H.group('rugs', cut=0, mirror=0):
        L = T.weave
        for x, z, w, d, a, b in ((15.5, 13.0, 10.6, 8.0, 0, 2), (15.5, 24.0, 2.4, 6.6, 0, 7), *[(x, z + .3, 5.0, 3.6, *{'w': (0, 2), 'a': (5, 0), 'p': (2, 0), 't': (0, 5)}[k]) for x, z, k in LOUNGES]): P = persian(q2(w), q2(d), a, b); ids = np.array([t.ids()[0] for t in L], np.uint16)[P]; H.stamp(ids[:, None, :], H.c(s5(x), 0) - P.shape[0] // 2, H.c(0, 1), H.c(s5(z), 2) - P.shape[1] // 2)


TINT = {'w': (.52, .13, .18), 'a': (.66, .36, .14), 'p': (.38, .20, .34), 't': (.13, .40, .44)}


def lounges(R, H, T):
    for k in 'wapt':
        put(R, 'sofa_' + k, *[(x, z - 1, 0) for x, z, q in LOUNGES if q == k], model='sofa_2', tint=TINT[k]); put(R, 'chair_' + k, *[(x + s * 1.95, z + .6, -s * 90, 1.08) for x, z, q in LOUNGES if q == k for s in (-1, 1)], model='lounge_chair', tint=TINT[k])
    for i, (x, z, k) in enumerate(LOUNGES):
        with H.group(f'table{i}', cut=1): lowtable(H, T, x, s5(z + .55))
        R.lamp('point', at=(x + .42, .75, z + .55), power=.4, radius=.05, color=EMBER)
    folding(R, T, 7.4, 14.9, 'screen_w', 1); folding(R, T, 22.6, 15.3, 'screen_e', 2); [H.fields[n].update(hide=past(x, z, 1.5, .3)) for n, x, z in (('screen_w', 7.4, 14.9), ('screen_e', 22.6, 15.3))]; jalistand(R, T, 11.6, 21, 'jali_w', h=1.45); jalistand(R, T, 22.4, 21, 'jali_e', h=1.45); member_desk(R, T, 18.5, 23.6)
    put(R, 'desk_lamp', (18.9, 23.55, 0, .7, 1.12), model='drum_lamp'); R.lamp('point', at=(18.9, 1.5, 23.65), power=.3, radius=.1, color=SPICE); put(R, 'kentia_brass', (9.5, 13.42, 0, .54), (21.5, 13.5, 120, .56), (3.45, 26.5, 40, .54), (20.5, 7.5, 200, .58))


def middle(R, H, T):
    t = (.13, .40, .44); put(R, 'sofa_t3', (15.5, 9.8, 0, .89), model='sofa_long', tint=t); put(R, 'sofa_t', (12.5, 11.8, 90, .92), (18.5, 11.8, -90, .92), model='sofa_2', tint=t)
    with H.group('table_m', cut=1): lowtable(H, T, 15.5, 11.7, 2.0, 1.0)
    R.lamp('point', at=(16.14, .75, 11.7), power=.45, radius=.05, color=EMBER); put(R, 'poker_table', (15.4, 17.2, 0, 1.12)); put(R, 'table_chair', *[(x, z, r) for x, z, r in ((14.0, 18.62, 172), (15.0, 18.72, 178), (16.0, 18.72, 182), (17.0, 18.62, 188))], lo=True); slots(R, T, [(26.52, 11.4, -90), (26.52, 12.55, -90)], 1); column_(H, T, 26.5, 9.6, H_, .22, 'post_n'); column_(H, T, 26.5, 14.6, H_, .22, 'post_s')


def hours(R):
    for h, p, c in (('dawn', 22, (1., .74, .62)), ('morning', 44, (.96, .97, 1.)), ('noon', 50, (.96, .98, 1.)), ('gold', 40, (1., .74, .46)), ('dusk', 15, (.92, .54, .80)), ('night', 7, (.80, .60, 1.))): [R.lamp('area', layer='day_' + h, at=(x, 2.3, Z0 + .15), to=(0, -.18, 1), power=p * .32, size=(2.7, 3.2), color=c) for x in BAYS]
