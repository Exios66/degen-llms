"""The Velvet Ledger in cubes: a supper club with a house band. Buttoned burgundy velvet between green lacquer and brass, a stage under a sun of coloured glass, an emerald bar, booths, round tables with lamps, and round the walls the strongroom, the deposit boxes, the coat check, the archive.
The plan is the walk's (../../world/export-plan.mjs). Everybody here is in evening dress; there is nothing else to see."""
import math
import numpy as np
import masonry
from cubes_supper import *
from cubes_hotel import lintel, wool

H_ = 4.9; X0, X1, Z0, Z1 = 2, 28, 4, 28; HALL = (X0, Z0, X1, Z1); LAMP = 'lamp_room'; TABLES = ((8.9, 18.6, 'w'), (21.6, 18.6, 'e'), (8.2, 23.9, 'e'), (21.6, 24.2, 'w'))


def build(R):
    R.volume = (2.6, 4.6, 27.4, 27.4, 1.9, [.4, 1.3, 2.4, 3.9]); R.layers = {'always': dict(spp=24), LAMP: dict(spp=22, share=[[-6, 1], [16, .85]])}
    R.cubes = True; R.even = True; R.look = f'always+{LAMP}'; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}; R.extra['grade'] = {'contrast': 1.22, 'sat': 1.08, 'bloom': .14}; R.extra['deep'] = [.5, 2.0]; R.white = (1.60, 1.70, 1.92); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',))
    box_ = ((X0, 0, 2), (X1, H_, Z1)); R.probes = [((15, 2.0, 14), *box_), ((7, 1.9, 20), *box_), ((23, 1.9, 20), *box_)]; R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['hotel_tower']; R.seats = []; R.keep = ['vaultDoor:live:0.025']
    R.views = dict(game=((15.5, 2.9, 27.8), (15.5, 2.0, 18.4), 46), door=((15.5, 2.9, 32.6), (15.5, 2.0, 23), 46), stage=((15.2, 2.9, 19.4), (15.2, 2.0, 10), 46), west=((7, 2.9, 19.4), (6.6, 2.0, 10), 46), east=((22.6, 2.9, 20.4), (23, 2.0, 11), 46), foyer=((7.4, 2.9, 30.4), (7, 2.0, 21), 46), plan=((15, 27, 15.6), (15, 0, 15.5), 60))
    H = R.hall = masonry.Hall((1.4, -.2, 1.4), (28.6, 6.6, 30)); H.seeds = [(15.5, 1.8, 16.0)]; T = supper(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); overhead(R, H, T); ground(R, H, T); sunstage(R, H, T, 15, 4.05); band(R, H, T); west(R, H, T); east(R, H, T); middle(R, H, T); lamps(R); brighter(R, 1.8, LAMP); R.layers[LAMP]['gain'] = 1.3; R.layers['always']['gain'] = 1.2


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.winedeep); [H.carve((a, 0, 2), (b, H_, Z0 + .2), T.winedeep) for a, b in ((X0, 7), (23, X1))]; H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.mahog); H.carve((14, 0, 26), (17, 3.2, 29.4), T.mahog); H.box(14, 0, 27.95, 17, 3.2, 29.4, None)
    n = H.wall(7, 0, Z0, 0); clubwall(R, T, n, 0, 16, H_, 6, .6, skip=((1, 15),)); w = H.wall(X0, 0, Z1, 90); e = H.wall(X1, 0, 2, -90); u = lambda z: Z1 - z; v = lambda z: z - 2
    clubwall(R, T, w, 0, u(2), H_, 11, skip=((u(25.8), u(20.6)), (u(19.2), u(16.0)), (u(13.8), u(6.2)))); clubwall(R, T, e, 0, v(28), H_, 11, skip=((v(4.4), v(7.6)), (v(8.4), v(13.3)), (v(18.6), v(23.2)))); clubwall(R, T, H.wall(X0, 0, 2, 0), 0, 5, H_, 2); clubwall(R, T, H.wall(23, 0, 2, 0), 0, 5, H_, 2)
    for x, r, z in ((7, -90, 2), (23, 90, Z0)): k = H.wall(x, 0, z, r); k.cells(0, 0, 0, 80, 200, 0, T.mahog1)
    s = H.wall(X1, 0, Z1, 180); [s.cells(a, 0, -1, b, 40, 0, T.mahog1) for a, b in ((0, q_(10.9)), (q_(14.1), q_(26)))]; [s.cells(a, 40, -1, b, 41, 0, T.line1) for a, b in ((0, q_(10.9)), (q_(14.1), q_(26)))]


def overhead(R, H, T):
    lintel(R, X0 - .2, X1 + .2, H_ - .06, 27.44)
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, 1.9, X1 + .1, H_ + .1, Z1 + .1, T.mahogdark); H.box(14, 3.2, Z1, 17, 3.3, 29.4, T.mahog); x, z = 15, 12.6
        for i, (a, b) in enumerate(((5.6, 4.2), (5.0, 3.6), (4.4, 3.0))): H.box(x - a, H_ + .15 * i, z - b, x + a, H_ + .15 * (i + 1), z + b, None); H.box(x - a - .1, H_ + .15 * (i + 1), z - b - .1, x + a + .1, H_ + .15 * (i + 1) + .1, z + b + .1, (T.greenlac, T.mahog, T.winedeep)[i]) ; H.box(x - a, H_ + .15 * i, z - b, x + a, H_ + .15 * (i + 1), z + b, None)
        for i, (a, b) in enumerate(((5.6, 4.2), (5.0, 3.6), (4.4, 3.0))):
            for q in ((-a - .05, -b - .05, a + .05, -b), (-a - .05, b, a + .05, b + .05), (-a - .05, -b, -a, b), (a, -b, a + .05, b)): H.box(x + q[0], H_ + .15 * i - .025, z + q[1], x + q[2], H_ + .15 * i, z + q[3], T.gold1)
        for z_ in (19.2, 23.4): H.box(X0, H_ - .20, z_ - .2, X1, H_, z_ + .2, T.mahog); H.box(X0, H_ - .225, z_ - .15, X1, H_ - .20, z_ + .15, T.gold1)
        for x_ in (8.4, 21.6): H.box(x_ - .2, H_ - .15, Z0, x_ + .2, H_, Z1, T.mahog)
    baton_(R, H, T, 4.4, 5.4, 3.35, .75, H_, 3, 'lustre_w', 5); baton_(R, H, T, 25.4, 5.4, 3.35, .75, H_, 3, 'lustre_e', 5); H.fields.setdefault('lustre_m', {}).update(hide=past(15, 12.2, 1.2, .3)); baton_(R, H, T, 15, 12.2, 4.05, 1.15, H_ + .45, 4, 'lustre_m', 12)


def ground(R, H, T):
    n, m = q_(26.4), q_(28.); x0, z0 = 1.8, 1.8; i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); X, Z = x0 + (i + .5) * CELL, z0 + (j + .5) * CELL; mask = (Z < Z1) | ((X > 14) & (X < 17)); F = np.zeros((n, m), int); u, v = np.mod(X - 15, 1.6) - .8, np.mod(Z - 12.4, 1.6) - .8; F[(np.minimum(np.abs(np.abs(u) - .8), np.abs(np.abs(v) - .8)) < .0126)] = 2; c_ = 1.6 - np.abs(u) - np.abs(v); F[c_ < .17] = 1; F[np.abs(c_ - .18) < .02] = 2
    with H.group('floor_dark', cut=0, mirror=.16): 
        # black and oxblood marble in turn, each slab with its own veins; brass between them, dull, so that the squares do not shout
        ii, kk = np.floor((X - 15) / 1.6).astype(int), np.floor((Z - 12.4) / 1.6).astype(int); V = veins(38, .016, 9)(i + ii * 131, 0 * i, j + kk * 77).astype(int); F = np.where(F == 0, 3 + V + 4 * ((ii + kk) % 2), F); M = lambda c: H.look([c], rough=.12, vary=.05)
        pave(H, F, [M(0x0c0706), T.greenlac1, H.look([0x7a5626], rough=.34, metal=1, vary=.03, grain=1), *map(M, (0x0c0706, 0x130b09, 0x1b110d, 0x4e3a2c, 0x260a0b, 0x300e0e, 0x3b1512, 0x6e4030))], x0, z0, mask, -.05, 1, 2)
    with H.group('rugs', cut=0, mirror=0):
        wine = wool(H, 0x4c0c1a, 0xb8843a, 0x1e060d, 0x601020); green = wool(H, 0x0f4030, 0xc08a3c, 0x0a1c18, 0x14533e); lay_(H, sunrug_(13.4, 8.6)[:, ::-1], 15, 12.2, wine); lay_(H, sunrug_(5, 8.4), 15, 22.6, green); lay_(H, sunrug_(4.4, 3.8), 24.4, 11, green); a, b = fanround(2.0), fanround(1.8); [lay_(H, a, x, z, wine if k == 'e' else green) for x, z, k in TABLES]; lay_(H, b, 25.3, 24.9, green)


def band(R, H, T):
    y = .5; [desk_(H, T, x, 5.45, y + .24) for x in (9.9, 11.4, 12.9)]; [desk_(H, T, x, 6.62, y) for x in (10.3, 11.8, 13.3)]
    put(R, 'concert_piano', (18.10, 6.12, -80, .80, y), dear=1); put(R, 'drum_kit', (15.4, 5.2, 0, .80, y)); put(R, 'double_bass', (20.95, 6.35, -12, 1, y)); put(R, 'mic_stand', (16.1, 7.1, 0, .85, y))
    with H.group('stools', cut=0): [(drum(H, x, z, 0, .16, y + .42, y + .48, T.wine1), drum(H, x, z, 0, .03, y, y + .42, T.gold1), drum(H, x, z, 0, .14, y, y + .025, T.gold1)) for x, z in ((10.3, 6.05), (11.8, 6.05), (13.3, 6.05))]; H.box(16.8, y, 6.0, 17.15, y + .43, 6.6, T.black1); H.box(16.775, y + .43, 5.975, 17.175, y + .48, 6.625, T.wine1)


def west(R, H, T):
    backbar(R, H, T, X0, 6.4, 13.6, 90, 3, 2.75, .40, 1.8)
    with H.group('counter', cut=1): emeraldbar(R, H, T, 4.95, 6.5, 13.5)
    put(R, 'bar_stool', *[(5.62, 8.0 + i * 1.0, 90 + (i * 23 % 20 - 10)) for i in range(5)], lo=True, tint=(.50, .10, .16)); put(R, 'glasses', (4.55, 7.9, 0, .9, 1.10), (4.55, 12.0, 80, .9, 1.10), model='glass_tumblers', lo=True); put(R, 'bar_lamp', (4.55, 6.9, 0, .8, 1.10), (4.55, 13.1, 0, .8, 1.10), model='drum_lamp'); [R.lamp('point', at=(4.6, 1.52, z), power=.5, radius=.1, color=LAMPLIGHT) for z in (6.9, 13.1)]
    sign(R, T, 'Liquidity', 2.16, 3.12, 10, 90, 3.4, .56, size=.34, font='marc'); coats(R, H, T, X0, 17.6); library(R, H, T, X0, 23.2)

    ticker(R, H, T, 7, 14.8)


def east(R, H, T):
    vault(R, H, T, X1, 6); deposits(R, H, T, X1, 10.9); sign(R, T, 'Private Felt', 27.62, 3.25, 10.9, -90, 3.4, .50, size=.30, font='marc'); put(R, 'blackjack_table', (24.4, 10.6, 0, 1.08)); put(R, 'felt_stool', *[(x, 11.62 - abs(x - 24.4) * .16, 180 - (x - 24.4) * 14) for x in (23.02, 24.0, 25.0, 25.98)], model='club_stool', tint=(.50, .10, .16)); rope(R, 24.4, 14.0, 0, 4, 1.0)
    put(R, 'safe', (27.25, 14.6, -90)); put(R, 'safe_r', (27.25, 16.0, -90), model='safe', tint=(.55, .16, .20)); put(R, 'safe_s', (27.35, 17.3, -90, .8), model='safe', tint=(.30, .30, .38)); quotes(R, H, T, X1, 20.9); telephone(R, H, T, 22.9, 14.6)


def middle(R, H, T):
    greatbook(R, H, T, 15, 11.3); bull(R, H, T, 15, 18.7); put(R, 'booth_w', (9.92, 9.6, 90), (9.92, 12.65, 90), model='velvet_booth', tint=(.52, .10, .17)); put(R, 'booth_e', (20.08, 9.6, -90), (20.08, 12.65, -90), model='velvet_booth', tint=(.08, .34, .25)); put(R, 'booth_table', *[(x, z, 0, .8) for x in (10.45, 19.55) for z in (9.6, 12.65)], model='candle_table'); [R.lamp('point', at=(x, .68, z), power=.45, radius=.05, color=CANDLE) for x in (10.45, 19.55) for z in (9.6, 12.65)]
    for i, (x, z, k) in enumerate(TABLES): cardtable(R, H, T, x, z, T.emerald1 if k == 'e' else T.wine1, f'table{i}'); put(R, f'tub_{k}', *[(x + 1.4 * math.sin(math.radians(a)), z + 1.4 * math.cos(math.radians(a)), a + 180, .90) for a in (45, 135, 225, 315)], model='lounge_chair', tint=(.52, .10, .17) if k == 'w' else (.08, .34, .25))
    put(R, 'champagne_tower', (25.3, 24.9)); put(R, 'floor_lantern', *[(x, z, 0, .62) for x in (13, 17) for z in (17.3, 21.4)]); [R.lamp('point', at=(x, .8, z), power=.5, radius=.05, color=CANDLE) for x in (13, 17) for z in (17.3, 21.4)]; put(R, 'kentia_brass', (6.5, 6.5, 0, .56), (23.5, 6.5, 90, .56), (2.5, 26.6, 40, .56), (26.6, 26.6, 200, .56), (11.5, 26.55, 90, .52), (26.75, 18.55, 10, .50)); rope(R, 11.6, 25.02, 0, 3, .9)
    with H.group('desk', cut=1): x, z = 18.2, 25.8; H.box(x - .45, 0, z - .28, x + .45, 1.05, z + .28, T.mahog1); H.box(x - .5, 1.05, z - .33, x + .5, 1.10, z + .33, T.marmo1); H.box(x - .475, 1.025, z - .305, x + .475, 1.05, z + .305, T.line1); H.box(x - .475, 0, z - .305, x + .475, .10, z + .305, T.marmo1); W = H.wall(x, 0, z + .28, 0); W.frame(-15, 6, 15, 27, 1, 2, T.gold1); tufted(T, W, -14, 7, 14, 26, None, 10, 12); W.cells(-16, 29, 0, 16, 40, 1, T.greenlac1); W.frame(-16, 29, 16, 40, 1, 2, T.line1); H.box(x - .2, 1.10, z - .15, x + .15, 1.15, z + .1, T.wine1)
    words(R, 'The Ledger', 18.2, .80, 25.8 + .31, 0, .15, .02, 'brass', wide=.70); put(R, 'desk_lamp', (18.52, 25.72, 0, .7, 1.10), model='drum_lamp'); R.lamp('point', at=(18.5, 1.45, 25.9), power=.3, radius=.1, color=LAMPLIGHT)


def lamps(R):
    for x in (7, 15, 23): R.lamp('area', layer=LAMP, at=(x, 4.5, 27.6), to=(0, -.5, -1), power=10, size=(6.2, .4), color=WARM); R.lamp('area', layer=LAMP, at=(x, 4.6, 18.8), to=(0, -.6, -1), power=8, size=(5.6, .4), color=WARM)
    for x, z, p, a in ((25.3, 24.7, 14, 40), (18.2, 26, 11, 34), (24.4, 10.8, 20, 52), (10.2, 11.2, 16, 52), (19.8, 11.2, 16, 52), (5.4, 10, 14, 50), (26.6, 6.4, 12, 44), (26.4, 16, 13, 46), (4.6, 17.6, 12, 44), (4.0, 23.4, 14, 50), (15, 22.8, 24, 48), (15, 26.2, 14, 44), (9, 21.2, 12, 44), (21.4, 21.2, 12, 44), (22.9, 14.8, 8, 30), (7, 15, 8, 30)): R.lamp('spot', layer=LAMP, at=(x, H_ + .15, z), power=p, angle=a, blend=.9, radius=.09, color=WARM)
