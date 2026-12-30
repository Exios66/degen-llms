"""Cars, bus and truck: straight steps, one dark line at every joint, real panes between posts of cubes. The front looks to +z."""
from vkit import *
RUB = 'rubber #17181a'; BLK = 'lacquer #101114'; CHR = 'chrome #d5d9de'; ST = 'steel #a9adb2'; DK = 'steel #54575c'; SEAT = 'leather #3a2c26'; SEAT2 = 'leather #2c211d'; LAMP = 'glow #fff3dc'; LENS = 'porcelain #dfe4ea'; RED = 'glow #ff1a14'; RED2 = 'lacquer #7c0c10'; AMB = 'soft #e8871a'; SCREEN = (.14, .17, .18, .46)


def wheel(v, z, R, x, w=.225, style='five', rim=ST, n=5):
    """both wheels of an axle; x: the outer face"""
    if getattr(v, 'lean', False):
        for s in (-1, 1): a, b = sorted((s * x, s * (x - w))); v.cyl(z, R, a, b, R, c=RUB, ax='x'); a, b = sorted((s * x, s * (x - .05))); v.cyl(z, R, a, b, R * .62, c=rim, ax='x'); v.cyl(z, R, a, b, R * .20, c=BLK, ax='x')
        return
    for s in (-1, 1):
        a, b = sorted((s * x, s * (x - w))); v.cyl(z, R, a, b, R, c=RUB, ax='x'); r = R * .74; f = lambda d, e: sorted((s * (x - d), s * (x - e)))
        v.cyl(z, R, *f(0, .05), r, ax='x', mode='cut'); v.cyl(z, R, *f(.05, .075), r, c=BLK, ax='x'); v.cyl(z, R, *f(0, .05), r, c=rim, ax='x', hole=r - v.h * 1.15)
        def spokes(X, Y, Z):
            a = np.arctan2(Y - R, Z - z); d = np.hypot(Y - R, Z - z); q = np.abs((a * n / tau + .25) % 1 - .5) / n * tau * d
            return (d < r) & ((q < (.030 if style != 'multi' else .017)) | (d < R * .22)) if style != 'steel' else (d < r) & ~((d > R * .40) & (d < R * .58) & (np.abs((a * 8 / tau) % 1 - .5) < .22))
        lo, hi = f(.025, .05); v.sdf(spokes, (lo, R - r, z - r), (hi, R + r, z + r), rim); v.cyl(z, R, *f(0, .05), R * .13, c=CHR, ax='x')


def car(v, body, line, a=0., W=.95, zf=2.45, zb=2.475, belt=.925, nose=.75, hood=.90, deck=.95, roof=1.475, A=(.975, .25), C=(-1.80, -1.05), axle=(1.47, -1.45), R=.335, sill=.225, posts=(-.30,), doors=(.80, -.30, -1.22), trim=CHR, rim=ST, style='five', n=5, face='bars', roof_in=.14, top=None, back=None):
    """a: half of the length put in between; belt, nose, hood, deck, roof: heights; A, C: foot and top of the screens; posts: between the side windows"""
    lean = getattr(v, 'lean', False); GLASS = 'lacquer #1d2226'      # for the far end of a street: closed windows, no seats, no joints
    h = v.h; F = zf + a; B = -zb - a; A = [q + a for q in A]; C = [q - a for q in C]; axle = (axle[0] + a, axle[1] - a); mid = (sill + belt) / 2
    side = [(F - .09, sill), (F - .01, sill + .075), (F, sill + .15), (F, nose - .13), (F - .05, nose - .05), (F - .17, nose), (F - .75, nose + (hood - nose) * .5), (A[0], hood), (A[0] - .05, belt), (C[0], deck), (B + .18, deck), (B + .055, deck - .025), (B, deck - .10), (B, sill + .175), (B + .035, sill + .075), (B + .115, sill)]
    w = lambda y: np.interp(y, [sill, sill + .05, sill + .1, belt - .201, belt - .2, belt - .026, belt - .025, belt + .03], [W - .05, W - .025, W, W, W - .025, W - .025, W - .05, W - .05])
    plan = lambda z: .24 * (np.clip(z - (F - .45), 0, 1) / .45) ** 2.4 + .17 * (np.clip((B + .40) - z, 0, 1) / .40) ** 2.4
    ins = Path(side)
    v.sdf(lambda x, y, z: (np.abs(x) <= w(y) - plan(z)) & ins.contains_points(np.c_[z, y]), (-W, sill, B), (W, max(deck, belt) + .02, F), body)
    # arches and wheels
    for z in axle: v.cyl(z, R, -W - .01, W + .01, R + .065, c=BLK, ax='x', mode='paint', hole=R + .035); [v.cyl(z, R, *sorted((s * (W + .01), s * (W - .275))), R + .04, ax='x', mode='cut') for s in (-1, 1)]; wheel(v, z, R, W - .012, style=style, rim=rim, n=n)
    v.box(-W, W, sill, sill + .05, B + .5, F - .5, BLK, mode='paint'); [v.box(-W + .3, W - .3, sill - .05, sill, z - .06, z + .06, BLK) for z in axle]
    # the cabin: a solid of the outline, hollowed, so that only roof and posts stay
    wc = lambda y: W - .075 - (y - belt) / (roof - belt) * roof_in; cab = [(A[0], belt - .03), (A[1], roof - .025), (A[1] - .10, roof), (C[1] + .10, roof), (C[1], roof - .025), (C[0], deck - .03)]; inc = Path(cab)
    v.sdf(lambda x, y, z: (np.abs(x) <= wc(y)) & inc.contains_points(np.c_[z, y]), (-W, belt - .03, C[0]), (W, roof, A[0]), top or body)
    if lean: v.sdf(lambda x, y, z: (np.abs(x) <= wc(y) - h * 1.05) & (y < roof - h * .9), (-W, belt, C[0] - .05), (W, roof, A[0] + .05), GLASS, 'paint')
    else: v.sdf(lambda x, y, z: (np.abs(x) <= wc(y) - h * 2.05) & (y < roof - h * 1.9), (-W, belt, C[0] - .05), (W, roof, A[0] + .05), None, 'cut')
    f0, f1 = A[0] - .30, C[0] + .42
    if not lean: v.box(-W + .15, W - .15, .45, max(belt, deck) + .02, f1 - .05, f0 + .05, SEAT2, mode='paint'); v.box(-W + .20, W - .20, .50, max(belt, deck) + .05, f1, f0, mode='cut')      # room for the seats
    v.box(-W + .15, W - .15, belt - .05, belt, f0, A[0] - .12, BLK, mode='paint'); v.box(-W + .15, W - .15, deck - .05, deck, C[0] + .10, f1, SEAT2, mode='paint')
    rows = [f0 - .62] + ([q for q in np.arange(f0 - 1.75, f1 + 1.0, -1.05)] if a else []) + [f1 + .12]
    for i, z in enumerate([] if lean else rows):
        for s in ((-1, 1) if i < len(rows) - 1 or 1 else ()): v.box(s * .10, s * (W - .25), .50, .65, z, z + .48, SEAT, r=.03); v.box(s * .10, s * (W - .25), .60, belt + .20, z - .04, z + .09, SEAT, r=.04); v.box(s * .25, s * .50, belt + .15, belt + .325, z - .03, z + .06, SEAT2, r=.02)
    lean or v.ring(.17, .012, .37, belt + .02, f0 - .06, BLK, 'z')
    # side windows: openings with a dark edge, posts in the middle
    def win(y0, y1, m): t0 = (y0 - belt) / (roof - belt); t1 = (y1 - belt) / (roof - belt); e = lambda P, t: P[0] + (P[1] - P[0]) * t; return [(e(A, t0) - m * 1.35, y0), (e(A, t1) - m * 1.35, y1), (e(C, t1) + m * 1.35, y1), (e(C, t0) + m * 1.35, y0)]
    o = win(belt + .02, roof - .05, .07); inn = win(belt + .05, roof - .075, .11); po, pi_ = Path(o), Path(inn); at_post = lambda z: np.any([np.abs(z - q) < .040 for q in (np.asarray(posts) if not a else np.linspace(A[1] - .75, C[1] + .65, 6))], 0)
    v.sdf(lambda x, y, z: (np.abs(x) > .45) & po.contains_points(np.c_[z, y]), (-W, belt, C[0]), (W, roof, A[0]), bands(lambda x, y, z: np.where(pi_.contains_points(np.c_[z, y]), 1, 0), trim, BLK), 'paint')
    v.sdf(lambda x, y, z: (np.abs(x) > .45) & pi_.contains_points(np.c_[z, y]) & ~at_post(z), (-W, belt, C[0]), (W, roof, A[0]), GLASS if lean else None, 'paint' if lean else 'cut')
    for s in (-1, 1): P = [(s * (wc(y) - h * 1.2), y, z) for z, y in (inn[3], inn[0], inn[1], inn[2])]; pane(v, P if s > 0 else [P[1], P[0], P[3], P[2]], TINT)
    y0, y1 = belt - .01, roof - .035; x0, x1 = wc(y0) - .04, wc(y1) - .04; d0, d1 = A[0] - .035, A[1] - .02; pane(v, [(-x0, y0, d0), (x0, y0, d0), (x1, y1, d1), (-x1, y1, d1)], SCREEN); d0, d1 = C[0] + .035, C[1] + .02; y0 = deck - .01; x0 = wc(y0) - .04; pane(v, [(x0, y0, d0), (-x0, y0, d0), (-x1, y1, d1), (x1, y1, d1)], SCREEN)
    v.box(-wc(belt) + .04, wc(belt) - .04, hood, belt, A[0] - .025, A[0] + .05, BLK, mode='paint')
    # joints: one row of darker cubes
    e = [q + (a if q > 0 else -a if q < -.6 else 0) for q in doors] if not a else [doors[0] + a, doors[0] + a - 1.1, -a - .15, -a - 1.15]; lo = sill + .10
    for s in () if lean else (-1, 1):
        for q in e: q = next((z + np.sign(q - z) * (R + .075) for z in axle if abs(q - z) < R + .07 and 0), q); v.sdf(lambda x, y, z: np.ones(len(x), bool), *[(min(s * (W - .06), s * (W + .01)), lo, q), (max(s * (W - .06), s * (W + .01)), belt, q + h * .9)], line, 'paint')
        v.box(s * (W - .06), s * (W + .01), lo - h, lo, e[-1], e[0] + h, line, mode='paint')
        for i, q in enumerate(e[:-1] if not a else (e[0], e[2])): q = (e[i + 1] if not a else e[1] if i == 0 else e[3]); v.box(s * (W - .03), s * (W + .002), belt - .125, belt - .10, q + .07, q + .22, CHR if trim == CHR else BLK)
        v.box(s * (W - .24), s * (W - .215), nose - .02, hood + .01, A[0] + .05, F - .16, line, mode='paint'); v.box(s * (W - .24), s * (W - .215), deck - .30, deck + .01, B - .01, C[0], line, mode='paint')
        v.box(s * (wc(belt) - .02), s * (W + .04), belt + .0, belt + .025, A[0] - .24, A[0] - .19, BLK); v.box(s * (W - .02), s * (W + .15), belt + .0, belt + .125, A[0] - .28, A[0] - .17, body, r=.03); v.box(s * W, s * (W + .125), belt + .025, belt + .10, A[0] - .285, A[0] - .27, CHR)
    v.box(-W + .22, W - .22, nose - .03, nose, F - .16, F - .13, line, mode='paint'); v.box(-W + .22, W - .22, deck - .30, deck - .275, B - .01, B + .1, line, mode='paint'); v.box(-W + .3, W - .3, hood - .1, hood + .01, A[0] + .05, A[0] + .075, line, mode='paint')
    # the face
    g0, g1 = nose - .30, nose - .12; m = F - .34; P = lambda x0, x1, y0, y1, c, z=m: [v.box(s * x0, s * x1, y0, y1, z, F + .05, c, mode='paint') for s in ((-1, 1) if x0 else (1,))] if x0 else v.box(-x1, x1, y0, y1, z, F + .05, c, mode='paint')
    P(0, .525, g0 - h, g1 + h, trim if face != 'mesh' else BLK); P(0, .50, g0, g1, BLK)
    if face == 'bars': [P(0, .50, y, y + h, ST) for y in np.arange(g0 + h, g1 - .01, h * 2)]
    elif face == 'upright': v.sdf(lambda x, y, z: np.floor(np.abs(x) / h) % 2 == 1, (-.5, g0, m), (.5, g1, F + .05), CHR, 'paint')
    else: v.sdf(lambda x, y, z: (np.floor(np.abs(x) / h) + np.floor(y / h)) % 2 == 1, (-.5, g0, m), (.5, g1, F + .05), DK, 'paint')
    P(.575, W, g1 - .075, g1 + .025, BLK); P(.60, W - .06, g1 - .05, g1, LENS); P(.625, .70, g1 - .05, g1, LAMP); P(.75, .825, g1 - .05, g1, LAMP); P(.60, W, g1, g1 + h, LAMP)
    P(0, .70, sill + .05, sill + .125, BLK); P(.60, .675, sill + .075, sill + .10, LAMP)
    v.box(-.17, .17, g0 - .165, g0 - .005, F - .03, F + .02, BLK); sign(v, .30, .15, 'plate', (0, g0 - .085, F + .0265))
    # the back
    m = B + .24; P = lambda x0, x1, y0, y1, c: [v.box(s * x0, s * x1, y0, y1, B - .05, m, c, mode='paint') for s in ((-1, 1) if x0 else (1,))] if x0 else v.box(-x1, x1, y0, y1, B - .05, m, c, mode='paint')
    t0, t1 = back or (deck - .20, deck - .075); P(.50, W, t0, t1, RED2); P(.525, W, t1 - .05, t1 - .025, RED); P(.525, W, t0 + .025, t0 + .05, RED); P(.56, .66, t0 + .05, t1 - .05, LENS); P(0, .50, (t0 + t1) / 2 - h, (t0 + t1) / 2, trim)
    P(0, W, sill, sill + .10, BLK); v.box(-.18, .18, t0 - .20, t0 - .03, B - .02, B + .03, BLK); sign(v, .30, .15, 'plate', (0, t0 - .115, B - .0265), 180); [v.box(s * .50, s * .65, sill, sill + .05, B - .02, B + .08, CHR) for s in (-1, 1)]


GREY = 'lacquer #a9adb3 dye', 'lacquer #6c7076 dye'
@thing('car_saloon', far='half', lean=2)
def saloon(v): car(v, *GREY, style='multi', n=10)


@thing('car_taxi', far='half', lean=2)
def taxi(v):
    Y = 'lacquer #f0b010 dye'; car(v, Y, 'lacquer #a87408 dye', trim=BLK, face='mesh', style='steel', rim='steel #8d9196')
    for s in (-1, 1): v.sdf(lambda x, y, z: (np.floor(z / .05) + np.floor((y - .75) / .05)) % 2 == 0, (min(s * .85, s * 1.), .75, -1.2), (max(s * .85, s * 1.), .85, .80), BLK, 'paint'); sign(v, 1.36, .34, 'taxi_door', (s * .9535, .55, -.21), 90 * s)
    v.box(-.35, .35, 1.475, 1.50, -.35, -.10, BLK); v.box(-.30, .30, 1.50, 1.65, -.325, -.125, 'soft #fff0c8'); v.box(-.325, .325, 1.65, 1.675, -.35, -.10, BLK); [sign(v, .52, .14, 'taxi_top', (0, 1.575, z), t, 'screen') for z, t in ((-.1235, 0), (-.3265, 180))]


@thing('car_sport', far='half', lean=2)
def sport(v):
    R = 'lacquer #a01620 dye'; car(v, R, 'lacquer #5c0c13 dye', belt=.85, nose=.65, hood=.80, deck=.90, roof=1.30, sill=.175, A=(.90, .05), C=(-1.70, -.80), posts=(), doors=(.80, -.60), trim=BLK, face='mesh', rim=DK, n=5, roof_in=.17, top=BLK)
    v.box(-.80, .80, 1.05, 1.075, -2.475, -2.225, BLK); [v.box(s * .55, s * .60, .90, 1.05, -2.40, -2.30, BLK) for s in (-1, 1)]; [v.box(s * .92, s * 1.0, .45, .60, -.95, -.72, BLK, mode='paint') for s in (-1, 1)]
    [v.box(s * .10, s * .225, .60, 1.35, -2.5, 2.5, 'lacquer #e9e6df', mode='paint') or 0 for s in ()]


@thing('car_limo', far='half', lean=2)
def limo(v): car(v, 'lacquer #f1f0ec dye', 'lacquer #a3a29d dye', a=1.8, face='upright', style='multi', n=12, rim=CHR)


@thing('car_suv', far='half', lean=2)
def suv(v):
    car(v, 'lacquer #23272e dye', 'lacquer #0b0c0e dye', W=.985, zf=2.45, zb=2.475, belt=1.15, nose=1.0, hood=1.125, deck=1.15, roof=1.80, sill=.30, A=(.95, .30), C=(-2.30, -2.05), axle=(1.52, -1.50), R=.39, posts=(-.28, -1.30), doors=(.80, -.28, -1.05), rim=CHR, face='bars', roof_in=.12, back=(.85, 1.10))
    for s in (-1, 1): v.box(s * .725, s * .75, 1.85, 1.875, -1.9, .10, CHR); [v.box(s * .725, s * .75, 1.80, 1.85, z, z + .05, CHR) for z in (-1.85, -.90, .05)]


def tyre_arches(v, axles, R, W, c=BLK):
    for z in axles: v.cyl(z, R, -W - .02, W + .02, R + .11, c=c, ax='x', mode='paint', hole=R + .06); [v.cyl(z, R, *sorted((s * (W + .02), s * (W - .36))), R + .07, ax='x', mode='cut') for s in (-1, 1)]


@thing('bus', far='half', lean=2, cell=.05)
def bus(v):
    W = 1.25; WH = 'lacquer #e9ebec'; T = 'lacquer #176675'; T2 = 'lacquer #0f4753'; Z0, Z1 = -6.0, 6.0; IN = 'soft #6a5a40'
    out = [(Z0, .30), (Z0, 4.05), (Z0 + .10, 4.20), (Z1 - .55, 4.20), (Z1 - .40, 4.10), (Z1 - .20, 2.70), (Z1, 1.30), (Z1, .30)]; v.poly(out, -W, W, WH, 'x'); [v.box(s * (W - .05), s * W, 4.10, 4.25, Z0, Z1, mode='cut') for s in (-1, 1)]
    v.box(-W, W, .95, 1.15, Z0, Z1, T, mode='paint'); v.box(-W, W, .85, .90, Z0, Z1, T2, mode='paint'); v.box(-W, W, .30, .45, Z0, Z1, BLK, mode='paint'); ax = (3.35, -3.15); tyre_arches(v, ax, .50, W)
    for z in ax: wheel(v, z, .50, W - .02, .30, 'steel', 'steel #c4c8cc')
    # two decks of windows: a hollow with seats and light behind one long pane, posts of cubes
    for y0, y1, back in ((1.30, 2.10, -5.3), (2.90, 3.70, -5.3)):
        v.box(-W + .05, W - .05, y0 - .4, y1 + .1, Z0 + .3, Z1 - .75, BLK, mode='paint'); v.box(-W + .10, W - .10, y0 - .35, y1 + .05, Z0 + .35, Z1 - .80, mode='cut'); v.box(-.6, .6, y1 + .05, y1 + .10, Z0 + .5, Z1 - 1.2, 'soft #ffe2ae', mode='paint')
        for z in np.arange(-5.2, 4.6, .85): [v.box(s * .35, s * 1.05, y0 - .1, y0 + .45, z, z + .10, 'velvet #1c5f70') or v.box(s * .35, s * 1.05, y0 + .45, y0 + .5, z, z + .10, 'plastic #c9a24a') for s in (-1, 1)]
        for s in (-1, 1):
            v.box(s * (W - .05), s * W, y0 - .05, y1 + .05, back - .05, 5.0, BLK, mode='paint'); q = np.linspace(back, 4.95, 8); [v.box(s * (W - .10), s * W, y0, y1, a + .05, b - .05, mode='cut') for a, b in zip(q[:-1], q[1:])]; P = [(s * (W - .03), y0, 4.95), (s * (W - .03), y0, back), (s * (W - .03), y1, back), (s * (W - .03), y1, 4.95)]; pane(v, P if s > 0 else [P[1], P[0], P[3], P[2]], TINT)
    for s in (-1, 1): sign(v, 8.6, .66, 'bus_ad', (s * (W + .003), 2.50, -.40), 90 * s, 'print'); [v.box(s * (W - .05), s * W, .70, .75, z, z + .1, AMB, mode='paint') for z in (-4.3, -1.6, 1.2, 4.6)]
    # doors on the kerb side
    for z0, z1 in ((4.35, 5.35), (-.65, .65)):
        m = (z0 + z1) / 2; v.box(W - .10, W, .40, 2.25, z0, z1, BLK); [v.box(W - .10, W, .50, 2.15, a, b, mode='cut') for a, b in ((z0 + .05, m - .05), (m + .05, z1 - .05))]; v.box(W - .15, W - .10, .45, 2.2, z0, z1, 'plastic #2c3034'); pane(v, [(W - .03, .5, z1 - .05), (W - .03, .5, z0 + .05), (W - .03, 2.15, z0 + .05), (W - .03, 2.15, z1 - .05)]); [v.box(W, W + .05, .9, 1.7, a, a + .05, CHR) for a in (m - .1, m + .05)]
    # the face: two raked screens, the name of the line between them
    f = lambda y: Z1 - .20 * np.clip((y - 1.3) / 1.4, 0, 1) - .20 * np.clip((y - 2.7) / 1.4, 0, 1)
    for y0, y1 in ((1.25, 2.45), (2.95, 3.85)): v.box(-1.15, 1.15, y0 - .05, y1 + .05, Z1 - .6, Z1 + .1, BLK, mode='paint'); v.box(-1.10, 1.10, y0, y1, Z1 - .85, Z1 + .1, mode='cut'); a, b = f(y0) - .03, f(y1) - .03; pane(v, [(-1.10, y0, a), (1.10, y0, a), (1.10, y1, b), (-1.10, y1, b)], SCREEN); v.box(-1.1, 1.1, y0 - .05, y0, Z1 - .8, Z1 - .3, 'plastic #26292d', mode='paint')
    v.ring(.22, .02, .55, 1.40, 5.35, BLK, 'z', n=24); v.box(.3, .8, 1.0, 1.75, 4.85, 4.95, SEAT)
    v.box(-1.0, 1.0, 2.50, 2.90, Z1 - .3, Z1 + .1, BLK, mode='paint'); v.box(-.95, .95, 2.50, 2.90, 5.70, 5.85, BLK); sign(v, 1.7, .30, 'bus_dest', (0, 2.70, 5.854), 0, 'screen')
    for s in (-1, 1): v.box(s * .70, s * 1.20, .65, .90, Z1 - .1, Z1 + .05, BLK, mode='paint'); v.box(s * .75, s * .90, .70, .85, Z1 - .05, Z1, LAMP, mode='paint'); v.box(s * .95, s * 1.10, .70, .85, Z1 - .05, Z1, LAMP, mode='paint'); v.line([(s * 1.2, 3.1, 5.65), (s * 1.40, 3.1, 6.05), (s * 1.40, 2.6, 6.05)], BLK); v.box(s * 1.30, s * 1.50, 2.2, 2.6, 6.0, 6.10, BLK); v.box(s * 1.05, s * 1.2, 1.0, 1.7, Z0, Z0 + .05, RED2, mode='paint'); v.box(s * 1.05, s * 1.2, 1.4, 1.6, Z0, Z0 + .05, RED, mode='paint'); v.box(s * 1.05, s * 1.2, 1.1, 1.2, Z0, Z0 + .05, AMB, mode='paint')
    sign(v, .30, .15, 'plate', (0, .60, Z1 + .003)); sign(v, .30, .15, 'plate2', (0, .72, Z0 - .003), 180); sign(v, 1.9, .76, 'board_slots', (0, 2.45, Z0 - .003), 180, 'print')
    v.box(-1.05, 1.05, 2.95, 3.75, Z0, Z0 + .05, BLK, mode='paint'); v.box(-.85, .85, .95, 1.9, Z0, Z0 + .05, 'plastic #2a2d30', mode='paint'); [v.box(-.80, .80, y, y + .05, Z0, Z0 + .05, 'plastic #0c0d0e', mode='paint') for y in np.arange(1.05, 1.85, .10)]; v.box(-.75, .75, 4.20, 4.30, -4.5, -2.3, WH); v.box(-.6, .6, 4.20, 4.30, 1.7, 3.1, WH)


@thing('billboard_truck', far='half', lean=2, cell=.025)
def truck(v):
    WH = 'lacquer #e9ebec'; L2 = 'lacquer #8f9295'; W = .975; Z1 = 3.70; FR = 'steel #7c8084'
    v.poly([(1.90, .45), (1.90, 2.20), (1.95, 2.225), (3.25, 2.225), (3.35, 2.175), (3.675, 1.10), (3.70, 1.05), (3.70, .45)], -W, W, WH, 'x'); [v.box(s * (W - .025), s * W, 2.175, 2.25, 1.8, 3.8, mode='cut') for s in (-1, 1)]
    ax = (2.95, -2.05); tyre_arches(v, ax[:1], .40, W); wheel(v, ax[0], .40, W - .01, .24, 'steel', 'steel #c4c8cc'); wheel(v, ax[1], .40, W, .42, 'steel', 'steel #c4c8cc')
    v.box(-W + .05, W - .05, 1.10, 2.15, 1.95, 3.4, SEAT2, mode='paint'); v.box(-W + .075, W - .075, 1.10, 2.125, 2.0, 3.8, mode='cut'); v.box(-W + .05, W - .05, 1.05, 1.10, 1.95, 3.6, BLK, mode='paint')
    for s in (-1, 1): v.box(s * .12, s * .8, 1.1, 1.75, 2.05, 2.2, SEAT); v.box(s * .3, s * .6, 1.75, 1.9, 2.05, 2.15, SEAT2)
    v.ring(.2, .012, .45, 1.32, 3.1, BLK, 'z'); f = lambda y: 3.675 - (y - 1.10) * .302
    for s in (-1, 1):      # posts, roof edge, side windows
        v.sdf(lambda x, y, z: np.abs(z - f(y)) < .05, (min(s * W, s * (W - .075)), 1.10, 3.2), (max(s * W, s * (W - .075)), 2.2, 3.75), WH); v.sdf(lambda x, y, z: z < f(y) - .10, (min(s * W, s * (W - .1)), 1.25, 2.15), (max(s * W, s * (W - .1)), 2.0, 3.7), None, 'cut'); P = [(s * (W - .02), 1.24, f(1.24) - .10), (s * (W - .02), 1.24, 2.15), (s * (W - .02), 2.0, 2.15), (s * (W - .02), 2.0, f(2.0) - .10)]; pane(v, P if s > 0 else [P[1], P[0], P[3], P[2]], TINT)
        v.box(s * (W - .02), s * W, .60, 1.225, 2.10, 2.125, L2, mode='paint'); v.box(s * (W - .02), s * W, 1.05, 1.075, 2.18, 2.35, BLK, mode='paint'); v.line([(s * W, 1.9, 3.38), (s * (W + .175), 1.9, 3.42), (s * (W + .175), 1.8, 3.42)], BLK); v.box(s * (W + .1), s * (W + .25), 1.45, 1.825, 3.38, 3.43, BLK)
        v.box(s * .60, s * .90, .70, .875, 3.6, Z1 + .02, BLK, mode='paint'); v.box(s * .65, s * .80, .725, .85, 3.65, Z1 + .02, LAMP, mode='paint'); v.box(s * .85, s * W, .725, .85, 3.6, Z1 + .02, AMB, mode='paint')
    pane(v, [(-.9, 1.10, f(1.10) - .02), (.9, 1.10, f(1.10) - .02), (.9, 2.15, f(2.15) - .02), (-.9, 2.15, f(2.15) - .02)], SCREEN); v.box(-.55, .55, .675, .975, 3.65, Z1 + .02, BLK, mode='paint'); [v.box(-.55, .55, y, y + .025, 3.65, Z1 + .02, CHR, mode='paint') for y in np.arange(.70, .97, .05)]; v.box(-W, W, .45, .60, 3.6, 3.75, 'plastic #25282b'); sign(v, .30, .15, 'plate', (0, .525, 3.7535)); v.box(-.7, .7, 2.225, 2.30, 2.9, 3.0, WH); [v.box(x, x + .1, 2.23, 2.275, 3.0, 3.025, AMB) for x in (-.65, -.25, .15, .55)]
    # the bed and the two boards
    [v.box(s * .35, s * .45, .50, .70, -3.55, 2.0, FR) for s in (-1, 1)]; v.box(-W, W, .70, .80, -3.6, 1.80, FR); v.box(-W, W, .725, .775, -3.6, 1.80, 'steel #5d6165', mode='paint'); v.box(-.45, .45, .80, 1.10, -3.5, 1.65, BLK); v.box(-.45, .45, 1.10, 3.55, -3.55, 1.70, 'plastic #17181b')
    for s in (-1, 1):
        v.box(s * .45, s * .50, 1.15, 3.5, -3.55, 1.70, CHR); v.box(s * .475, s * .50, 1.25, 3.4, -3.475, 1.625, mode='cut'); v.box(s * .45, s * .475, 1.25, 3.4, -3.475, 1.625, BLK, mode='paint'); sign(v, 5.0, 2.05, 'board_show', (s * .4785, 2.325, -.925), 90 * s, 'screen')
        v.box(s * .65, s * .9, .55, .68, -3.62, -3.58, RED2); v.box(s * .70, s * .85, .575, .65, -3.64, -3.60, RED); [v.box(s * (W - .02), s * W, .74, .76, z, z + .05, AMB, mode='paint') for z in (-2.9, -1.0, .8)]
    v.box(-.45, .45, .45, .60, 1.0, 1.7, DK); sign(v, .30, .15, 'plate', (0, .55, -3.57), 180); v.box(-.18, .18, .47, .64, -3.56, -3.54, BLK)
