"""Back of the house in cubes: a cross of painted concrete under pipes, ducts and strip lights. North the freight lift, a rail of costumes and the retired mascots; west the money and its cage; east lockers, time clock, a machine that keeps B4;
south every uniform of the house going round, past two machines that are out of order and still win. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import masonry
from cubes_backstage import *

H_ = 4.0; WAY = (12, 4, 18, 28); BAR = (4, 12, 26, 17); FLOOR = ['concfloor', 'concworn', 'concjoint', 'v_yellow', 'hazard', 'c_teal', 'c_white', 'c_red', 'slab', 'oxide', 'oxide2']


def build(R):
    import shapes; shapes.letters.simple = .26
    R.volume = (4.5, 4.5, 25.5, 27.5, 2.08, [.4, 1.3, 2.6, 3.7]); R.layers = {'always': dict(spp=30)}; R.look = 'always'; R.world = None; R.cubes = True; R.even = True; R.cell = 60; R.chunk = 18.; R.coarse = dict(least=dict(showrail=2, mascots=3), flat=()); R.extra['materials'] = {**INKS, 'attic': dict(color=[.05, .045, .05], emit=[.012, .010, .012], metal=0, rough=.8)}
    R.extra['grade'] = {'contrast': 1.22, 'sat': 1.08, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.probes = [((15, 1.9, 9), (12, 0, 4), (18, H_, 28)), ((15, 1.9, 21), (12, 0, 4), (18, H_, 28)), ((8, 1.9, 15), (4, 0, 12), (18, H_, 17)), ((22, 1.9, 15), (12, 0, 12), (26, H_, 17))]
    side = lambda a, b, w, e: dict(min=[a, 5], max=[b, 36], end=16.8, walls=[w, e, 16.95]); R.camera = dict(roof=H_ - .02, upright=-1.1, min=[12.5, 5], max=[17.5, 36], end=27.7, front=True, back=.10, walls=[4, 26, 27.91], parts=[[[0, 10, 12, 19], side(4.5, 17.5, 4, 18)], [[18, 10, 30, 19], side(12.5, 25.5, 12, 26)], [[12, 17, 18, 30], dict(walls=[12, 18, 27.91], end=25.5)]])
    R.signed = ['main_resort']; R.seats = []; R.keep = ['csConveyor:live:0.04', 'csFloorBot:live:0.02', 'csPipes:live']
    R.views = dict(game=((15, 2.9, 23), (15, 1.9, 14), 46), south=((15, 2.9, 27.8), (15, 1.9, 20), 46), north=((15, 2.7, 12.4), (15, 1.8, 4), 50), west=((8, 2.6, 19.6), (7.6, 1.5, 12), 52), east=((22, 2.6, 19.6), (22.2, 1.5, 12), 52), belt=((16.8, 2.4, 25.6), (12.6, 1.4, 20), 56), dead=((13.4, 2.4, 24.4), (17.6, 1.3, 18.6), 56), shelf=((16.6, 2.2, 11.4), (12.4, 1.3, 7.2), 56), plan=((15, 27, 16.1), (15, 0, 16), 56))
    H = R.hall = masonry.Hall((3.4, -.3, 3.2), (26.6, 4.9, 29.6)); H.seeds = [(15, 1.5, 8)]; T = backstage(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); overhead(R, H, T); north(R, H, T); west(R, H, T); east(R, H, T); loading(R, H, T)


def shell(R, H, T):
    C = T.blockcream
    for a, b in (((12, 0, 4), (18, H_, 28)), ((4, 0, 12), (26, H_, 17)), ((14, 0, 28), (17, 2.6, 29.4))): H.carve(a, b, C, .15)
    for q in ((12, 4, 18, 28), (4, 12, 26, 17)): H.box(q[0], H_, q[1], q[2], H_ + .10, q[3], T.ceil, 'full')
    painted(H, T, H.wall(12, 0, 4, 0), 0, 6, H_); painted(H, T, H.wall(4, 0, 12, 0), 0, 8, H_); painted(H, T, H.wall(18, 0, 12, 0), 0, 8, H_); painted(H, T, H.wall(4, 0, 17, 90), 0, 5, H_); painted(H, T, H.wall(26, 0, 12, -90), 0, 5, H_); painted(H, T, H.wall(12, 0, 12, 90), 0, 8, H_); painted(H, T, H.wall(18, 0, 4, -90), 0, 8, H_)
    # the walls of the loading corridor: seen from an arm the eye stands behind them
    for n, x, hide in (('side_w', 12, 'x<11.8'), ('side_e', 18, 'x>18.2')):
        with H.group(n, cut=0, hide=hide): H.box(*((11.85, 0, 17.05, 12, H_, 28) if x == 12 else (18, 0, 17.05, 18.15, H_, 28)), C); painted(H, T, H.wall(12, 0, 28, 90) if x == 12 else H.wall(18, 0, 17, -90), 0, 10.95 if x == 12 else 11, H_)
    # the corners of the crossing in yellow and black
    for x, z, a, b in ((12, 12, 1, -1), (18, 12, -1, -1)):
        H.box(min(x, x - .10 * a), 0, 11.90 if b < 0 else z, max(x, x - .10 * a), 1.6, 12.025, T.hazard1, 'full')
    # doors to the casino
    H.box(13.85, 0, 28, 14, 2.75, 28.1, T.c_orange1); H.box(17, 0, 28, 17.15, 2.75, 28.1, T.c_orange1); H.box(13.85, 2.6, 28, 17.15, 2.75, 28.1, T.c_orange1)
    lintel(R, 11.8, 18.2, H_, 27.44); lintel(R, 12.0, 27.44, H_, 16.94, side='w', hide='x>11.9'); lintel(R, 18.0, 27.44, H_, 16.94, side='e', hide='x<18.1'); lintel(R, 3.8, 11.98, H_, 16.94, hide='x>11.9'); lintel(R, 18.02, 26.2, H_, 16.94, hide='x<18.1')
    # wings to both sides of the open front: the corridor is narrow, the lens sees past its walls
    [R.add('attic', quad((a, -.3, 27.44), (b, -.3, 27.44), (b, 9, 27.44), (a, 9, 27.44)), dens=0, cut=0) for a, b in ((2, 11.9), (18.1, 28))]
    f = dict(dens=0, cut=0); y, t = H_ + .03, H_ + 6; R.add('attic', quad((18.25, y, 4), (18.25, y, 28), (18.25, t, 28), (18.25, t, 4)), hide='x>18.1', **f); R.add('attic', quad((11.75, y, 28), (11.75, y, 4), (11.75, t, 4), (11.75, t, 28)), hide='x<11.9', **f)


def ground(R, H, T):
    H.box(3.4, -.3, 3.2, 26.6, 0, 29.6, T.black); G = Ground(H, (3.4, 3.4, 26.6, 29.6), FLOOR); X, Z, on, i, j = G.X, G.Z, G.on, G.i, G.j; every = on(-9, -9, 99, 99); G.paint(every, 'concfloor'); G.paint(every & ((np.mod(X, 3) < .05) | (np.mod(Z, 2.75) < .05)), 'concjoint')
    n = np.sin(X * 1.7 + 1.3 * np.sin(Z * .9)) * np.cos(Z * 1.1 + X * .3); G.paint(on(13.9, 4.5, 16.6, 28) & (n > .35) & (np.mod(X, 3) >= .05) & (np.mod(Z, 2.75) >= .05), 'concworn')
    lane = on(13.8, 5.6, 16.6, 28) | on(4, 15.5, 26, 16.05); G.paint(lane, 'oxide'); G.paint(lane & (n > .35), 'oxide2'); G.paint(lane & ((np.mod(X, 3) < .05) | (np.mod(Z, 2.75) < .05)), 'concjoint')
    # the walkway between two yellow lines, dashes at the crossing
    for a in (13.75, 16.55): G.paint(on(a, 5.9, a + .10, 12) | on(a, 17.0, a + .10, 27.2), 'v_yellow')
    G.paint((on(12.2, 12.15, 17.8, 12.25) | on(12.2, 16.8, 17.8, 16.9)) & (np.mod(X, .6) < .35), 'v_yellow'); G.paint((on(10.6, 16.0, 11.95, 16.1) | on(18.05, 16.0, 25.8, 16.1) | on(4.2, 16.0, 10.6, 16.1)), 'v_yellow')
    # hazard before the lift and the counter
    G.paint(on(13.0, 4.35, 17.0, 5.6), 'hazard'); G.paint(on(13.2, 4.55, 16.8, 5.4), 'slab'); G.paint(on(4.4, 15.15, 10.4, 15.45), 'hazard'); G.paint(on(24.55, 13.0, 25.95, 13.2), 'hazard')
    # drains
    for a, b in ((15.2, 11.2), (15.2, 25.6)): m = on(a - .3, b - .3, a + .3, b + .3); G.paint(m, 'slab'); G.paint(m & (np.mod(i, 2) == 0) & on(a - .25, b - .25, a + .25, b + .25), 'concjoint')
    with H.group('floor', mirror=.42, cut=0, light=4): G.lay(T)
    for t, x, z, s, r in (('LIFT', 15.2, 7.2, .55, 0), ('↑', 15.2, 6.4, .7, 0), ('← COUNT', 13.0 - 1.9, 16.45, .42, 0), ('BREAK →', 19.4, 16.45, .42, 0), ('KEEP CLEAR', 15.0, 4.98, .34, 0), ('STAGE FACE ON', 15.2, 20.4, .34, 0), ('↓ CASINO', 15.2, 26.6, .42, 0)): flatwords(R, t, x, z, s, r, 0xf2b91e if s > .4 else 0xf6f1e2, y=.006)


def overhead(R, H, T):
    """slab with beams, a duct down each way, cable trays, strip lights"""
    with H.group('beams', cut=0):
        for z in (6.4, 9.1, 19.6, 22.4, 25.2): H.box(12, H_ - .25, z - .1, 18, H_, z + .1, T.slab)
        for x in (6.6, 9.4, 20.6, 23.4): H.box(x - .1, H_ - .25, 12, x + .1, H_, 17, T.slab)
    duct(H, T, (16.7, 4.2, 17.3, 23.6), 3.30, 3.70, 'z', 'duct_n'); duct(H, T, (16.7, 23.6, 17.3, 24.2), 3.30, H_, 'z', 'duct_n'); duct(H, T, (4.2, 12.9, 11.9, 13.4), 3.40, 3.75, 'x', 'duct_w'); duct(H, T, (18.1, 12.9, 25.8, 13.4), 3.40, 3.75, 'x', 'duct_e')
    with H.group('trays', cut=0): H.box(12.7, 3.55, 4.2, 13.0, 3.575, 27.8, T.steel1); [H.box(12.7 + i * .06, 3.575, 4.2, 12.735 + i * .06, 3.625, 27.8, (T.c_orange1, T.c_blue1, T.c_black1, T.c_yellow1)[i]) for i in range(4)]; [H.box(12.68, 3.5, z, 13.02, 3.55, z + .05, T.steel1) for z in np.arange(4.8, 27.8, 1.4)]
    for x, z, a, bad in ((15, 7, 'x', 0), (15, 10.4, 'x', 0), (8.4, 14.9, 'x', 0), (15.0, 14.5, 'x', 1), (22, 14.9, 'x', 0), (15, 18.6, 'x', 0), (15, 21.6, 'x', 0), (15, 24.6, 'x', 0)): batten(R, H, T, x, z, 3.32, H_, a, bad=bool(bad))


def north(R, H, T):
    freight(R, H, T, 15, 4)
    w = H.wall(12, 0, 4, 0); w.cells(q_(.25), q_(1.0), 0, q_(.85), q_(1.9), 5, T.duct1); w.panel(q_(.25), q_(1.0), q_(.85), q_(1.9), [(1, 1, T.slab1)], 5); fit(R, 'DANGER', 12.55, 1.66, 4.155, 0, .10, .5, depth=.01, c=0xc4242e, cut=0); fit(R, 'OF JACKPOT', 12.55, 1.52, 4.155, 0, .08, .5, depth=.01, c=0x1c1a20, cut=0); w.cells(q_(.45), q_(1.15), 5, q_(.65), q_(1.35), 6, T.c_yellow1)
    putter(R)('fire_extinguisher', (17.55, 4.2, 0)); [fit(R, t, x, 1.95, 4.09, 0, .15, 1.1, depth=.02, c=0xffd23a, cut=0) for t, x in (('NO GUESTS.', 14.35), ('HI, GUEST.', 15.65))]
    mascots(H, T, 12.42, 7.7); showrail(H, T, 17.4, 7.35, 1.85); hamper(H, T, 17.35, 10.0, 90, T.c_blue1); hamper(H, T, 12.8, 10.6, 90, T.c_red1)
    pipes(R, H, T, H.wall(12, 0, 12, 90), .2, 7.6, 2.75, valve=5.6, gauge=2.6); pipes(R, H, T, H.wall(18, 0, 4, -90), .3, 7.8, 2.45, runs=(('copper', 0, 3), ('coral', 9, 2), ('tin', -8, 2)), valve=2.2, gauge=5.4)
    fit(R, 'THEY WERE FAMOUS ONCE', 12.02, 2.28, 7.7, 90, .13, 2.3, depth=.015, c=0x7a1c2c, cut=0); R.lamp('spot', at=(14.2, 3.5, 8.0), to=(-1, -1.25, -.1), power=26, angle=60, blend=.8, radius=.08, color=(1, .86, .62)); R.lamp('spot', at=(15.6, 3.5, 7.8), to=(1, -1.2, -.2), power=26, angle=60, blend=.8, radius=.08, color=(1, .80, .66))


def west(R, H, T):
    countcage(R, H, T, 7.4, 13.5); w = H.wall(4, 0, 12, 0); pipes(R, H, T, w, .3, 7.7, 3.25, runs=(('copper', 0, 3), ('jade', 8, 2)), gauge=6.4)
    notices(R, H, T, w, 7.2, 1.65, 1.26, 1.10, [(-13, 9, 20, 22, 'white', [('LOST', .075, 0xc4242e), ('one dragon', .05, 0x1c1a20), ('segment', .05, 0x1c1a20), ('still warm', .042, 0x1c1a20)]), (11, 10, 22, 18, 'yellow', [('DEREK', .075, 0x1c1a20), ('is a robot.', .045, 0x1c1a20), ('Do not feed.', .045, 0xc4242e)]), (-11, -12, 22, 16, 'blush', [('POTLUCK FRI', .055, 0x7a1c2c), ('No crab. You', .042, 0x1c1a20), ('know why.', .042, 0x1c1a20)]), (12, -11, 20, 20, 'white', [('OF THE', .05, 0x1c2f62), ('MONTH: JOE', .055, 0x1c2f62), ('(42nd time)', .042, 0x1c1a20)])], 'board_w')
    W = H.wall(4, 0, 17, 90); cagelamp(R, H, T, W, 2.5, 2.75, (4.3, 2.75, 14.5), (1, -.4, 0)); fit(R, 'COUNT IT TWICE.', 4.02, 2.10, 14.5, 90, .30, 3.8, depth=.02, c=0x7a1c2c, cut=0); fit(R, 'THEN BLAME JOE.', 4.02, 1.62, 14.5, 90, .24, 3.8, depth=.02, c=0x176a68, cut=0)
    for x in (11.6, 18.3): turned(H, x, H_ - .35, 12.18, [(0, .08, (.05, .11), T.c_black1), (.08, .20, .13, T.panelwhite1), (.20, .35, .03, T.steel1)])


def east(R, H, T):
    w = H.wall(18, 0, 12, 0); lockers(R, H, T, 19.4, 12.27); timeclock(R, H, T, 21.55, 12)
    notices(R, H, T, w, 5.4, 1.65, 1.86, 1.10, [(-25, 4, 22, 28, 'white', [('ROTA', .08, 0x1c2f62), ('Mon Joe', .045, 0x1c1a20), ('Tue Joe', .045, 0x1c1a20), ('Wed Joe', .045, 0x1c1a20), ('Thu see Mon', .045, 0x1c1a20)]), (0, 9, 24, 20, 'yellow', [('SMILE', .085, 0xc4242e), ('teeth optional', .045, 0x1c1a20)]), (0, -13, 24, 14, 'aqua', [('YOGA 6 AM', .06, 0x1c1a20), ('nobody came', .042, 0x1c1a20)]), (25, 2, 22, 32, 'white', [('RULES', .08, 0x7a1c2c), ('1 The house wins', .042, 0x1c1a20), ('2 Mop the house', .042, 0x1c1a20), ('3 See rule 1', .042, 0x1c1a20)])], 'board_e')
    with H.group('smile', cut=0): H.box(20.2, 2.55, 12, 23.4, 2.95, 12.08, T.c_plum1); f = H.wall(21.8, 2.55, 12.08, 0); f.frame(-64, 0, 64, 16, 1, 1, T.gold1); [f.cells(u, 1, 1, u + 1, 2, 2, T.bulb1) for u in range(-60, 61, 8)]
    fit(R, 'SMILE, YOU ARE ON STAGE', 21.8, 2.77, 12.11, 0, .21, 2.9, font='marc', mat='glow_letters', c=None, cut=0); pipes(R, H, T, w, .3, 7.7, 3.25, runs=(('copper', 0, 3), ('jade', 8, 2)), valve=1.2)
    putter(R)('vending_machine', (25.25, 12.45, 0)); shrine(R, H, T, 24.2, 12.6); R.lamp('area', at=(25.25, 1.3, 13.0), to=(0, -.4, 1), power=5, size=(.8, 1.2), color=(.75, .92, 1)); breaktable(R, H, T, 22.6, 14.9, [(21.7, 15.4, 60, 'c_orange1'), (23.5, 14.4, -110, 'c_aqua1'), (22.7, 15.95, 175, 'c_yellow1')]); bucket(R, H, T, 17.6, 13.3); pallet(H, T, 25.3, 15.4, 3, True)
    hamper(H, T, 11.7, 13.9, 90, T.c_white1, fold=True); E = H.wall(26, 0, 12, -90); cagelamp(R, H, T, E, 2.5, 2.75, (25.7, 2.75, 14.5), (-1, -.4, 0)); fit(R, 'BREAK: 15 MIN.', 25.98, 2.10, 14.5, -90, .30, 3.8, depth=.02, c=0x7a1c2c, cut=0); fit(R, 'JOE: 15 YEARS.', 25.98, 1.62, 14.5, -90, .24, 3.8, depth=.02, c=0x176a68, cut=0)
    R.lamp('spot', at=(22.6, 3.3, 15.2), to=(0, -1, -.06), power=22, angle=70, blend=.8, radius=.10, color=(1, .82, .56))


def loading(R, H, T):
    conveyor(H, T, 12.95, 22.2); f = dict(hide='x>18.2')
    with H.group('run_e', cut=0, hide='x>18.2'):
        E = H.wall(18, 0, 17, -90); pipes(R, H, T, E, .6, 10.6, 2.62, runs=(('jade', 0, 3), ('coral', -9, 2), ('tin', 9, 2)), valve=8.8, gauge=3.6)
    for x, z, r, n in ((17.55, 18.6, -90, 2), (17.55, 19.7, -100, 3)):
        sea_.put(R, f'slot_{n}', (x, z, r, 1, .05), lo=True); W = Spot_(H, x, z, r); W.box(-.40, 0, -.38, .40, .05, .38, T.ebony1); a = math.radians(r); R.lamp('area', at=(x + .56 * math.sin(a), 1.35, z + .56 * math.cos(a)), to=(math.sin(a), -.5, math.cos(a)), power=1.0, size=(.5, .7), color=(1, .62, .36))
        with H.group('tags', cut=0): W.box(-.24, .92, .40, .24, 1.10, .425, T.c_yellow1)
        p = (x + .45 * math.sin(a), z + .45 * math.cos(a)); fit(R, 'OUT OF ORDER', p[0], 1.045, p[1], r, .055, .44, depth=.008, c=0xc4242e, cut=0); fit(R, 'STILL WINS', p[0], .965, p[1], r, .05, .4, depth=.008, c=0x1c1a20, cut=0)
    pallet(H, T, 17.2, 21.7, 1, True); hamper(H, T, 17.35, 23.4, 90, T.c_green1); hamper(H, T, 17.35, 25.0, 90, T.c_blue1)
    k = dict(cut=0, hide='x<11.8'); fit(R, 'TUX. VALET. CHEF. SEQUINS. REPEAT.', 12.02, 3.05, 22.2, 90, .26, 7.6, depth=.02, c=0x7a1c2c, **k); fit(R, 'THE HOUSE ALWAYS MOPS', 17.98, 1.62, 22.4, -90, .26, 4.6, depth=.02, c=0x7a1c2c, cut=0, hide='x>18.2')
