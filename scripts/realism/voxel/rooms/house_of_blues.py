"""The House of Blues in cubes: dark painted boards, folk pictures from floor to balcony, a stage with a curtain of patches and a winged heart over it, a rig of lamps that turn, a bar fronted in bottle caps, supper tables, the tree of blue bottles.
The plan is the walk's (../../world/export-plan.mjs). Two lights: the house (warm, by day) and the show (by night)."""
import math
import numpy as np
import masonry
from cubes_blues import *
from cubes_club import line_array, rig
from cubes_hotel import lintel
from cubes_night import brighter
from cubes_seas import past

H_ = 6.4; X0, X1, Z0, Z1 = 4, 26, 6, 28; HALL = (X0, Z0, X1, Z1); SY = .55; STAGE = (8, 6, 22, 10.9); HOUSE, SHOW_ = 'lamp_house', 'lamp_show'


def build(R):
    R.volume = (4.6, 6.6, 25.4, 27.4, 1.9, [.4, 1.3, 2.6, 4.4]); R.layers = {'always': dict(spp=24), HOUSE: dict(spp=22, share=[[-6, .55], [4, .9], [16, 1]]), SHOW_: dict(spp=22, share=[[-6, 1], [4, .7], [16, .22]])}
    R.cubes = True; R.even = True; R.look = f'always+{HOUSE}+{SHOW_}'; R.extra['grade'] = {'contrast': 1.20, 'sat': 1.10, 'bloom': .14}; R.extra['deep'] = [.5, 2.0]; R.white = (1.62, 1.72, 1.92); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',))
    box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15, 2.2, 13), *box_), ((8, 2.0, 21), *box_), ((21, 2.0, 21), *box_)]; R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['casino_floor_south', 'hob_green_room']; R.seats = []; R.keep = ['bluesRig:live:0.05', 'soulHeart:live:0.025']
    R.views = dict(game=((15.5, 2.9, 27.8), (15.5, 2.0, 18.4), 46), door=((15.5, 2.9, 32.6), (15.5, 2.0, 23), 46), stage=((15.5, 2.9, 20.4), (15.5, 2.0, 11), 46), west=((8, 2.9, 24.4), (7.6, 2.0, 15), 46), east=((21.4, 2.9, 25.4), (21.8, 2.0, 16), 46), supper=((8.6, 2.9, 32.4), (8.6, 2.0, 23), 46), plan=((15, 25, 16.6), (15, 0, 16.5), 60))
    H = R.hall = masonry.Hall((1.4, -.2, 5.0), (27.0, 8.0, 30)); H.seeds = [(15.5, 1.8, 16.5)]; T = blues(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); stage_(R, H, T); sides(R, H, T); bar(R, H, T); supper(R, H, T); lamps(R, H, T); brighter(R, 1.5, HOUSE, SHOW_)


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.plank_x); [H.box(a, 0, Z0 - .1, b, H_, Z1 + .1, T.plank_z) for a, b in ((X0 - .1, X0), (X1, X1 + .1))]; H.carve((14, 0, 26), (17, 3.2, 29.4), T.barn); H.box(14, 0, 27.95, 17, 3.2, 29.4, None); H.carve((2, 0, 14), (4.1, 3.0, 17), T.plank_x); H.box(3.85, 0, 14, 4.05, 3.0, 17, None); W = H.walls(HALL); n, w, e, s = (W[k][0] for k in 'nwes'); u = lambda z: Z1 - z; v = lambda z: z - Z0; q = q_
    s.cells(0, 0, -1, q(9.9), 40, 0, T.barn1); s.cells(q(13.1), 0, -1, q(22), 40, 0, T.barn1)
    def dado(k, a, b): k.cells(q(a), 0, 0, q(b), 6, 4, T.case1); k.cells(q(a), 6, 0, q(b), 34, 2, T.barndark1); [k.cells(c, 6, 2, c + 1, 34, 3, T.barn1) for c in range(q(a) + 3, q(b), 6)]; k.cells(q(a), 34, 0, q(b), 37, 5, T.barn1); k.cells(q(a), 37, 0, q(b), 38, 5, T.gold1)
    # west: door to the green room at z 14..17; murals above, boards below
    for a, b in ((u(28), u(17.1)), (u(13.9), u(6))): dado(w, a, b)
    dado(e, v(6), v(28)); dado(n, 0, 4.0); dado(n, 18.0, 22)
    salonwall(H, T, w, q(u(28)) + 2, 40, q(u(17.2)), 40 + 94 - 0, 3, skip=((q(u(26.9)), 0, q(u(23.5)), 114), (q(u(22.6)), 0, q(u(19.6)), 150))); salonwall(H, T, e, 4, 40, q(v(16.2)), 134, 8); salonwall(H, T, e, q(v(23.8)), 40, q(v(28)) - 2, 134, 5)
    salonwall(H, T, w, q(u(13.8)), 40, q(u(6)) - 2, 76, 11, rows=(34,)); salonwall(H, T, n, 4, 40, q(3.0), 150, 2); salonwall(H, T, n, q(19.0), 40, q(22) - 4, 150, 6)
    bigmural(R, T, w, u(22.6), 4.75, 'river', 9.6, 2.2, 4); bigmural(R, T, e, v(21.8), 4.75, 'train', 11.2, 2.2, 4); bigmural(R, T, w, u(10), 5.0, 'band', 7.0, 1.8, 3); bigmural(R, T, e, v(10), 5.0, 'garden', 7.0, 1.8, 3)
    # the way backstage: a frame of light bulbs, a curtain tied to the side, a corridor papered with boards
    f = w; a, b = q(u(17)), q(u(14)); f.cells(a - 6, 0, 0, a, 126, 6, T.barn1); f.cells(b, 0, 0, b + 6, 126, 6, T.barn1); f.cells(a - 6, 120, 0, b + 6, 130, 6, T.barn1); f.frame(a - 6, -4, b + 6, 130, 1, 7, T.gold1)
    [f.cells(x, 122, 6, x + 2, 124, 8, T.bulb) for x in range(a - 2, b + 2, 9)]; [f.cells(x, y, 6, x + 2, y + 2, 8, T.bulb) for x in (a - 4, b + 2) for y in range(12, 118, 10)]
    bw = H.wall(2, 0, 17, 90); hang(T, bw, folk('hand', 44, 60, 3), 38, 36, 0); capframe(H, T, bw, 34, 32, 86, 100, 0, 4, 5); bn = H.wall(2, 0, 14, 0); hang(T, bn, folk('sun', 40, 40, 1), 14, 44, 0); capframe(H, T, bn, 10, 40, 58, 88, 0, 4, 5)
    with H.group('curtain_w', cut=0): drapes(T, bn, 40, 0, 40, 116, 'patch', 4, 46, -1, 8, 5)
    R.lamp('area', at=(3.0, 2.95, 15.5), to=(0, -1, .01), power=16, size=(1.4, 2.4), color=BULB)


def ground(R, H, T):
    with H.group('floor_dark', cut=0, mirror=.16): H.box(X0 - .1, -.05, Z0 - .1, X1 + .1, 0, Z1 + .1, T.boards); H.box(14, -.05, 28, 17, 0, 29.4, T.boards); H.box(2, -.05, 14, 4.1, 0, 17, T.boards)
    with H.group('rugs', cut=0, mirror=0):
        rug_(H, T, wildrug(q_(5.4), q_(3.4), RED, GOLD, TEAL), 10.5, 18.0); rug_(H, T, wildrug(q_(4.6), q_(3.2), BLUE, GOLD, BRICK), 19.6, 18.2); rug_(H, T, wildrug(q_(7.4), q_(5.4), TEAL, GOLD, BRICK), 8.9, 24.8); rug_(H, T, wildrug(q_(5.6), q_(3.4), BRICK, GOLD, TEAL), 21.2, 25.6); rug_(H, T, wildrug(q_(2.6), q_(3.6), RED, GOLD, BLUE), 15.5, 25.0); rug_(H, T, wildrug(q_(4.4), q_(1.7), TEAL, GOLD, BRICK), 4.6, 15.5); rug_(H, T, sunrug(2.2), 15.5, 20)
        p = flagstrip(q_(6.4), q_(3.0), 1); s = folk('sun', q_(3.0), q_(3.0), 0); P = Pic(q_(6.4), q_(3.0), INDIGO); P.paste(p, 0, 0); P.paste(s, q_(1.7), 0); N = P.numbers()[:, ::-1]; N[:3] = N[-3:] = GOLD; N[:, :3] = N[:, -3:] = GOLD; rug_(H, T, N, 15, 13.4)


def stage_(R, H, T):
    a, z0, b, zf = STAGE; W = H.wall(a, 0, zf, 0); L = q_(b - a); y = q_(SY)
    with H.group('stage', cut=0):
        H.box(a, 0, z0, b, SY - .05, zf - .05, T.case1); H.box(a, SY - .05, z0, b, SY, zf, T.boards); W.cells(0, 0, -2, L, y - 2, 0, T.barndark1); hang(T, W, flagstrip(L, y - 5, 0), 0, 1, 0); W.cells(0, y - 3, 0, L, y, 3, T.barnlight1); W.cells(0, y - 4, 0, L, y - 3, 2, T.gold1); [W.cells(u, y, -1, u + 2, y + 2, 1, T.bulb) for u in range(8, L - 6, 18)]
        for s in (-1, 1): x = 15 + s * 6; H.box(x - .6, 0, zf, x + .6, .175, zf + .60, T.barn1); H.box(x - .6, .175, zf, x + .6, .35, zf + .30, T.barn1); H.box(x - .6, .15, zf + .575, x + .6, .175, zf + .61, T.gold1); H.box(x - .6, .325, zf + .275, x + .6, .35, zf + .31, T.gold1)
        H.box(13.7, SY, 6.45, 16.3, SY + .22, 8.65, T.case1); H.box(13.65, SY + .20, 6.40, 16.35, SY + .25, 8.70, T.gold1); H.box(13.75, SY + .22, 6.5, 16.25, SY + .25, 8.6, T.cloth_[BRICK])
    n = H.wall(X0, 0, Z0, 0); u = lambda x: q_(x - X0)
    with H.group('backdrop', cut=0):
        w, h = q_(8.2), q_(3.0); p = Pic(w, h, RED); x, y0 = w / 2, h * .52; [p.poly([(x, y0), (x + w * math.cos(t), y0 + w * math.sin(t)), (x + w * math.cos(t + TAU / 44), y0 + w * math.sin(t + TAU / 44))], ORANGE) for t in np.arange(0, TAU, TAU / 22)]
        for s, k, c in ((-1, 'hand', INDIGO), (1, 'sun', INDIGO)): p.disc(x + s * w * .36, h * .56, h * .34, INK); p.disc(x + s * w * .36, h * .56, h * .32, c); q = folk(k, int(h * .46), int(h * .46), 0); p.paste(q, x + s * w * .36 - h * .23, h * .56 - h * .23)
        p.poly(heartline(x, h * .57, h * .38), INK); p.poly(heartline(x, h * .57, h * .35), CREAM); p.poly(heartline(x, h * .57, h * .31), BRICK); face(p, x, h * .53, h * .17, GOLD); hang(T, n, p, u(15) - w // 2, y + 2, 2); capframe(H, T, n, u(15) - w // 2 - 5, y - 2, u(15) + w // 2 + 5, y + h + 7, 2, 5, 6)
        # curtains of patches at both sides, tied; a deep hem of bows over all
        for s in (-1, 1): c = u(15 + s * 5.3); D = q_(3.1); drapes(T, n, c - 52, y, 104, D, 'patch', 10, 44, -s, 9, 3 + s, .42, 6); drapes(T, n, u(15 + s * 6.8) - 22, y, 44, D, T.velvet1, 16, 0, 1, 7, deep=5)
        swags(T, n, u(8), u(22), y + q_(3.35), 9, 24, 22, [T.velvet1, T.cloth_[GOLD]]); n.cells(u(8), y + q_(3.35) - 2, 0, u(22), y + q_(3.35) + 4, 28, T.barn1); hang(T, n, flagstrip(u(22) - u(8), 14, 2), u(8), y + q_(3.35) + 4, 27); n.cells(u(8), y + q_(3.35) + 4, 0, u(22), y + q_(3.35) + 18, 27, T.barndark1); n.cells(u(8), y + q_(3.35) + 18, 0, u(22), y + q_(3.35) + 20, 30, T.gold1)
    # galleries hung on the tall wall, people stand on them at y 4.25
    for c, k in ((9.6, 'gal_w'), (20.4, 'gal_e')):
        with H.group(k, cut=0):
            H.box(c - 2.7, 4.10, 6, c + 2.7, 4.25, 7.1, T.barn1); g = H.wall(c - 2.7, 4.25, 7.1, 0); L = q_(5.4); g.cells(0, 0, -2, L, 24, 0, T.barndark1); hang(T, g, flagstrip(L - 4, 20, 3), 2, 1, 0); g.cells(-1, 23, -4, L + 1, 26, 3, T.barnlight1); g.cells(-1, 26, -3, L + 1, 27, 2, T.gold1); g.cells(0, -6, 0, L, -5, 1, T.warmline); [g.cells(q_(i * 1.3 + .07) - 1, 27, -2, q_(i * 1.3 + .07) + 1, 30, 0, T.bulb) for i in range(5)]
    soul(R, H, T, 15, 4.75, 6.12)
    with H.group('rig', cut=0): rig(H, T.steel1, (8.0, 4.75, 7.6), (22.0, 4.75, 7.6), .15); [H.box(x - .025, 4.9, 7.575, x + .025, H_, 7.625, T.steel1) for x in (8.6, 12.2, 17.8, 21.4)]; [(H.box(x - .10, 4.38, 7.5, x + .10, 4.60, 7.7, T.case1)) for x in ((i - 3.5) * 1.62 + 15 for i in range(8))]; [(H.box(x - .32, 4.95, 7.68, x + .32, 5.28, 7.78, T.case1), [H.box(x + k - .10, 5.02, 7.78, x + k + .10, 5.22, 7.805, T.bulb) for k in (-.15, .15)]) for x in (10.95, 15, 19.05)]
    put(R, 'drum_kit', (15, 7.55, 0, 1, SY + .25)); put(R, 'amp_stack', (12.7, 7, 0, 1, SY), (17.3, 7, 0, 1, SY)); put(R, 'guitar_stand', (19.8, 7.5, -14, 1, SY), (20.7, 7.7, -20, 1, SY)); put(R, 'upright_piano', (9.9, 7.8, 50, 1, SY)); put(R, 'mic_stand', (15, 10, 0, 1, SY), (12.4, 9.8, 0, .92, SY), (17.8, 9.8, 0, .92, SY)); put(R, 'double_bass', (19.2, 8.75, -10, 1, SY)); put(R, 'speaker_tower', (8.75, 10.1, 8, 1, SY), (21.25, 10.1, -8, 1, SY))
    with H.group('bench', cut=0): H.box(10.55, SY, 8.3, 10.95, SY + .42, 8.7, T.case1); H.box(10.5, SY + .42, 8.25, 11.0, SY + .47, 8.75, T.velvet1)
    [line_array(H, T, x, 9.6, 5.5, 5, 'arrays') for x in (7.0, 23.0)]


def sides(R, H, T): balcony(R, H, T, X0, 7.0, 13.6, 1, name='balcony_w', seed=1); balcony(R, H, T, X1, 7.0, 13.6, -1, name='balcony_e', seed=2)


def bar(R, H, T):
    with H.group('counter', cut=1): capbar(R, H, T, 23.05, 16.5, 23.5)
    backbar(R, H, T, X1, 16.3, 23.7, -90, 3, 2.75, .45, 1.7); put(R, 'bar_stool', *[(22.45, 18.0 + i * 1.0, -90 + (i * 23 % 20 - 10)) for i in range(5)], lo=True, tint=(.55, .12, .14)); put(R, 'glasses', (23.5, 17.7, 0, .9, 1.10), (23.5, 21.3, 80, .9, 1.10), model='glass_tumblers', lo=True)
    put(R, 'bar_lamp', (23.5, 16.9, 0, .8, 1.10), (23.5, 23.1, 0, .8, 1.10), model='drum_lamp'); [R.lamp('point', at=(23.4, 1.55, z), power=.6, radius=.1, color=BULB) for z in (16.9, 23.1)]
    put(R, 'road_case', (25.4, 15.62, -90)); put(R, 'road_case2', (25.4, 15.62, -84, .8, .80), model='road_case')
    with H.group('signs_e', cut=0): sign(R, T, 'Rhythm & Riffs', 25.2, 3.12, 20, -90, 4.6, .62, size=.34, rods=None, font='marc')
    put(R, 'merch_stall', (4.85, 21.1, 90)); put(R, 'sauce_shelf', (4.02, 25.2, 90)); put(R, 'crossroads_post', (5.62, 23.5)); put(R, 'bottle_tree', (15.5, 20, 0, 1)); R.lamp('point', at=(15.5, 1.9, 20.7), power=1.6, radius=.25, color=(.34, .52, 1)); rope(R, 5.35, 14.0, 0, 2, .8)


def supper(R, H, T):
    put(R, 'gingham_table', (7.6, 23.5), (10.7, 23.6), (7.2, 26), (10.2, 26.3)); tb = [(9.5, 17.5), (11.5, 18.5), (18.5, 17.5), (20.5, 19.5), (18.5, 21.5)]; put(R, 'cocktail_table', *tb, (21.2, 25.9)); put(R, 'stool_r', *[(x + k * .52, z + k * .52, k * 45) for i, (x, z) in enumerate(tb) if i % 2 == 0 for k in (-1, 1)], model='bar_stool', tint=(.62, .13, .16), lo=True); put(R, 'stool_t', *[(x + k * .52, z + k * .52, k * 45) for i, (x, z) in enumerate(tb) if i % 2 for k in (-1, 1)], model='bar_stool', tint=(.10, .34, .38), lo=True)
    [R.lamp('point', at=(x, .75, z), power=.35, radius=.05, color=BULB) for x, z in ((7.6, 23.5), (10.7, 23.6), (7.2, 26), (10.2, 26.3))]
    put(R, 'sofa', (21.2, 24.5, 0), model='sofa_3', tint=(.50, .10, .14)); put(R, 'chair', (23.4, 25.9, -80), (19, 25.9, 80), model='lounge_chair', tint=(.10, .33, .38)); put(R, 'potted_palm', (25.55, 27.45, 0, .66), (12.5, 27.45, 90, .60)); put(R, 'potted_monstera', (17.5, 27.45, 0, .62))
    with H.group('podium', cut=1):
        x, z = 12.4, 21.2; H.box(x - .45, 0, z - .25, x + .45, 1.05, z + .25, T.barn1); H.box(x - .5, 1.05, z - .3, x + .5, 1.10, z + .3, T.barnlight1); w = H.wall(x, 0, z + .25, 0); hang(T, w, folk('heart', 28, 20, 0), -14, 5, 0); w.frame(-16, 3, 16, 27, 2, 2, T.gold1); w.cells(-17, 29, 0, 17, 40, 1, T.barndark1)
    words(R, 'Crossroads', x, .80, z + .285, 0, .15, .02, 'brass', wide=.78)


def lamps(R, H, T):
    lintel(R, X0 - .2, X1 + .2, H_ - .06, 27.44)
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.barndark); H.box(14, 3.2, Z1, 17, 3.3, 29.4, T.barndark); H.box(2, 3.0, 14, 4.0, 3.1, 17, T.barndark)
        for z in (12, 16, 20, 24): H.box(X0, H_ - .35, z - .15, X1, H_, z + .15, T.barn); H.box(X0, H_ - .375, z - .10, X1, H_ - .35, z + .10, T.gold1)
        for x in (8, 12.5, 17.5, 22): H.box(x - .10, H_ - .20, Z0, x + .10, H_, Z1, T.barn)
    for i, z in enumerate((17.6, 24.4)): festoon(R, H, T, X0 + .1, X1 - .1, z, 5.7, 3 + i, .6, f'bulbs{i}', 9); H.fields[f'bulbs{i}']['hide'] = past(15, z, 14, .3)
    for x in (8, 15, 22): R.lamp('area', layer=HOUSE, at=(x, 5.6, 27.6), to=(0, -.62, -1), power=30, size=(5.6, .5), color=WARM); R.lamp('area', layer=HOUSE, at=(x, 5.9, 19.8), to=(0, -.8, -.8), power=11, size=(4.8, .5), color=WARM)
    for x, z, p, a in ((8.9, 24.6, 44, 64), (21.2, 25.2, 42, 60), (15, 25.4, 26, 56), (10.4, 18.2, 20, 54), (19.6, 18.6, 20, 54), (22.6, 20, 20, 50), (5.8, 21.1, 16, 44), (12.4, 21.6, 10, 30), (15.5, 20.6, 10, 40)): R.lamp('spot', at=(x, H_ + .3, z), power=p, angle=a, blend=.9, radius=.10, color=WARM)
    for x in (10.95, 15, 19.05): R.lamp('spot', at=(x, 5.1, 9.6), to=(0, -.75, -.62), power=26, angle=70, blend=.9, radius=.12, color=WARM)
    R.lamp('area', at=(15, .62, 10.7), to=(0, .5, -1), power=11, size=(13, .1), color=BULB)
    for i, c in enumerate((SHOW[0], SHOW[1], SHOW[2], SHOW[3], SHOW[4], SHOW[2], SHOW[0], SHOW[1])): x = (i - 3.5) * 1.62 + 15; R.lamp('spot', layer=SHOW_, at=(x, 4.35, 7.7), to=((i - 3.5) * .10, -1, .55 + .25 * (i % 2)), power=70, angle=44, blend=.7, radius=.08, color=c)
    for x, c in ((9.6, SHOW[1]), (15, SHOW[2]), (20.4, SHOW[0])): R.lamp('area', layer=SHOW_, at=(x, 4.2, 9.4), to=(0, -.35, -1), power=26, size=(3.6, .4), color=c)
    for x, c in ((8, SHOW[3]), (22, SHOW[0])): R.lamp('area', layer=SHOW_, at=(x, 5.8, 15), to=(0, -1, .01), power=20, size=(4, 3), color=c)
