"""The hotel's halls in cubes: piers with capitals, cornices, trays with hidden light, galleries with iron rails, doors, lifts, desks, a reef behind glass, lustres.
Sizes in metres unless it says cells. `T` is the box of looks made by looks(H): T.white, T.white1 (cubes of 2.5 cm) and so on."""
import math
from types import SimpleNamespace
import numpy as np
import ornament as orn
from masonry import CELL, dice, line, noise, relief, speck, veins

q_ = lambda m: int(math.floor(m / CELL + .5 + 1e-7))


def looks(H):
    """the stuffs of the lobby: few clean tones each. The names with a 1 are for ornament of 2.5 cm"""
    T = SimpleNamespace(); L = H.look; pl = dict(rough=.62, vary=.06); one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    one('white', [0xf4f0e6], **pl); one('ivory', [0xeae3d4], **pl); one('honey', [0xe3d6bb], **pl); one('cream', [0xeee6d5], **pl); one('sand', [0xcdb892], **pl); one('rose', [0xe9dcc6], **pl)
    st = dict(rough=.10, vary=.06, tilt=.12); one('cream_stone', [0xf3ebdd, 0xeee5d4, 0xe9dfcc], veins(60, 0, 3, slab=22), **st); one('pale', [0xe9dcc4, 0xe4d6bb, 0xdfcfb2], veins(60, 0, 11, slab=14), **st)
    one('brown', [0x5a3825, 0x63402b, 0x6c4730, 0x7d5539], veins(40, .02, 5), **st); one('black', [0x1c1b1d, 0x232225, 0x2b2a2d, 0x4c4741], veins(40, .012, 7), **st); one('green', [0x1f4a3c, 0x28594a, 0x336a58, 0x6f9682], veins(20, .03, 9), **st); one('goldstone', [0xc8963f, 0xd6a850, 0xe0b866], speck([1, 2, 1], 13, 4), **st); one('white_stone', [0xf6f2ea, 0xeee9de], veins(26, .04, 15, 1), **st)
    one('column', [0xf3ede1, 0xeee6d8, 0xe9e0cf], veins(70, 0, 21, 3), rough=.26, vary=.06, tilt=.08)
    one('gold', [0xf0bd62, 0xe6ae50, 0xf7cb78], speck([3, 3, 2], 17), rough=.27, metal=1, vary=.08, tilt=.75); one('brass', [0xe2b25c], rough=.20, metal=1, vary=.05, tilt=.35); one('bronze', [0x7a5634], rough=.34, metal=1, vary=.06, tilt=.4); one('iron', [0x211f20], rough=.42, vary=.08, coat=0)
    one('wood', [0x5a2f1c, 0x6a3a23, 0x74432a], lambda i, j, k: np.clip(1.5 + 1.6 * noise(i * .05, j * .6, k * .6, 31) + .5 * noise(i * .3, j * 1.7, k * 1.7, 32), 0, 2.99) // 1, rough=.30, vary=.05, coat=.6)
    one('carpet_dark', [0x4d463d, 0x554d43], speck([1, 1], 37), rough=.95, vary=.08); one('carpet_red', [0x7a1c20, 0x8a2628], speck([2, 1], 39), rough=.95, vary=.08)
    one('glow', [0xffd9a0], rough=.5, glow=5.5, vary=0); one('milk', [0xfff0d6], rough=.4, glow=3.4, vary=.03); one('light', [0xffe7c2], rough=.4, glow=9, vary=0); T.crystal = L([0xfff6e4, 0xf6e0b8, 0xffffff, 0xe0bf88], lambda i, j, k: np.searchsorted([.45, .78, .9], dice(i, 0 * j, k, 41)), grain=1, rough=.12, glow=2.6, vary=.10, tilt=.8, coat=1); T.H = H; return T


# ── mouldings ──
def gilt(T):
    """what lines of gold one cell wide are made of. A room that sets T.line1 (a look with `wins`, see masonry.votes) has them whole in large cubes too, and plain lines instead of rows of beads"""
    return getattr(T, 'line1', T.gold1)


def dentils(look, w=2, gap=2, h=4, d=3): b = np.zeros((w + gap, h, d), np.uint16); b[gap // 2:gap // 2 + w] = look.ids()[0]; return b


def beads(look, w=2): b = np.zeros((w, 1, 1), np.uint16); b[:w if look.stuff_of('wins') else max(1, w // 2)] = look.ids()[0]; return b


def eggs(a, b):
    return relief("""
ooo.i.
oOOo..
oOOoi.
oOOoi.
.oo.i.
""", dict(o=(a, 1), O=(a, 2), i=(b, 1)))


def cornice(H, T, q, y, k=1.0, sides='nsew', deep=.52):
    """under a ceiling at y, round the inside of a rectangle"""
    D = q_(deep * k); W, G = T.white, gilt(T); rows = [(-4, 0, D, W), (-6, -4, D - 2, W), (-10, -6, D - 8, T.ivory), (-12, -10, D - 10, W), (-14, -12, max(D - 13, 5), T.white1), (-16, -14, max(D - 15, 4), T.white1), (-17, -16, 4, G), (-20, -17, 2, T.white1)]; H.steps(q, y, rows, sides)
    for s, (w, L) in H.walls(q, y).items():
        if s in sides: n = q_(L); w.band(dentils(T.white1, 4, 4), D - 8, n - D + 8, -10, D - 8); w.band(beads(G, 4), D - 2, n - D + 2, -5, D - 2)


def flutes(H, q, y0, y1, look, sides='nsew', deep=.05):
    """a square shaft of 3 n + 2 cubes a side, a groove in every third, rounded off at both ends"""
    H.box(q[0], y0, q[1], q[2], y1, q[3], look)
    for s, (w, L) in H.faces(q, y0).items():
        if s not in sides: continue
        n = q_(L) // 2; h = q_(y1 - y0); d = q_(deep)
        for i in range(2, n - 1, 3): w.cells(i * 2, 4, -d, i * 2 + 2, h - 4, 0, None)


def capital(H, T, q, y, k=1.0, sides='nsew', gold=True, rows=2):
    """on a shaft q: a ring, two rows of leaves under a flaring bell, volutes at the corners, a slab. It is .95 k high and stands .36 k out at the top"""
    n = q_(.95 * k); e = np.array([min(v, 1) for v in np.linspace(0, 1, n)]); out = np.rint(q_(.24 * k) * np.clip((e - .30) / .52, 0, 1) ** 1.7).astype(int) + 1; W = T.white1; w1, g1 = W.ids()[0], (T.gold1.ids() if gold else W.ids()); tip = getattr(T, 'tips', True); F = H.faces(q, y); top = int(n * .82); grow = lambda s, v: v if s in sides else 0
    def slab(v0, v1, d, look): a = d * CELL; H.box(q[0] - a * ('w' in sides), y + v0 * CELL, q[1] - a * ('n' in sides), q[2] + a * ('e' in sides), y + v1 * CELL, q[3] + a * ('s' in sides), look)
    slab(-3, -1, 1, gilt(T) if gold else W); slab(-1, 2, 2, W)
    for v in range(2, top): slab(v, v + 1, int(out[v]), T.ivory1)
    h1, h2 = int(n * .44), int(n * .66); wide = max(7, int(q_(.30 * k)) | 1)
    for s in sides:
        w, L = F[s]; N = q_(L); m = int(out.max()) + 12; B = np.zeros((N + 2 * m, top, m + 8), np.uint16); D = np.broadcast_to(out[:top], (N + 2 * m, top)).copy(); tone = np.full(D.shape, w1)
        def place(c, foot, h, push, wd):
            f, rib = orn.leaf(wd, h); a = c + m - wd // 2; b = min(foot + h, top); cut = b - foot; x0, x1 = max(a, 0), min(a + wd, D.shape[0]); f, rib = f[x0 - a:x1 - a, :cut], rib[x0 - a:x1 - a, :cut]; dep = np.where(f > 0, out[foot:b] + np.maximum(1, np.rint(f * push)) - (rib & (f < .75)), 0).astype(int); S = D[x0:x1, foot:b]; mm = dep > S; S[mm] = dep[mm]; tone[x0:x1, foot:b][mm] = np.where((f > .74) & tip, g1[(np.arange(x0, x1)[:, None] + np.arange(cut)) % len(g1)], w1)[mm]
        c = max(2, round(N / (wide + 2)));
        for i in range(c + 1): place(round(N * i / c), 3, h2, 7 * k ** .5, wide)                                # behind, between and at the corners
        for i in range(c if rows > 1 else 0): place(round(N * (i + .5) / c), 2, h1, 8 * k ** .5, wide)
        u = np.arange(-m, N + m)
        for d in range(1, m + 8): mm = (D >= d) & ((u[:, None] >= -D) & (u[:, None] < N + D)); B[:, :, d - 1][mm] = tone[mm]
        w.stamp(B, -m, 0, 0, over=True)
    # volutes: a coil on every free corner
    r = max(4, int(q_(.13 * k))); coil = orn.rosette(2 * r + 1, 4); a = int(out.max()); X, Y = orn.mids(2 * r + 1, 2 * r + 1); d_ = np.hypot(X - r - .5, Y - r - .5); C = np.where(d_ < 1.3, 3, np.where(d_ < r * .55, 0, np.where(d_ < r + .3, 2, 0))); C[(d_ < r * .55) & (C == 0)] = 1
    for s in sides:
        w, L = F[s]; N = q_(L); b = np.zeros((*C.shape, 4), np.uint16)
        for t in range(1, 4): b[C >= t, t - 1] = w1
        b[C == 3] = np.where(b[C == 3] > 0, g1[0], 0)
        for x in (-a - 1, N + a - 2 * r): w.stamp(b, x, top - 2 * r - 1, a + 1); w.cells(x, top - 2 * r, a - 3, x + 2 * r + 1, top, a + 1, W, 'empty')
    slab(top, top + 2, a + 2, gilt(T) if gold else W); slab(top + 2, n - 3, a + 5, W); slab(n - 3, n, a + 7, W)
    for s in sides:
        w, L = F[s]; N = q_(L)
        if n - 3 - top - 2 >= 3: w.band(dentils(W, 2, 2, n - 6 - top, 1), -a - 4, N + a + 4, top + 2, a + 5)


def pier(H, T, x, z, w=1.0, y1=7.6, cap=5.3):
    """a free square pier on a plinth of brown marble"""
    h = w / 2; f = lambda e: (x - h - e, z - h - e, x + h + e, z + h + e); b = lambda e, y0, y, look: H.box(x - h - e, y0, z - h - e, x + h + e, y, z + h + e, look); b(.20, 0, .20, T.brown); b(.15, .20, .30, T.black); b(.125, .30, .325, gilt(T)); b(.10, .325, .40, T.white1); b(.05, .40, .50, T.white); b(.075, .50, .55, T.white1); b(0, .55, .65, T.white)
    flutes(H, f(0), .65, cap - .15, T.column); b(0, cap - .15, cap, T.white); b(.025, cap - .175, cap - .15, gilt(T)); capital(H, T, f(0), cap, w); b(0, cap + .925, y1, T.ivory)
    for s, (W, L) in H.faces(f(0), cap + 1.0).items(): n = q_(L); v = q_(y1 - cap - 1.0); v > 24 and W.panel(6, 6, n - 6, v - 22, [(1, 1, T.white1), (1, 2, T.white1), (1, 1, gilt(T)), (3, 0, None), (1, 1, T.white1)])


def pilaster(H, T, x, z, facing, w=.85, d=.25, y1=3.675, y0=0, scale=None):
    """half a pier on a wall; its capital ends under y1"""
    k = scale or w * .74; snap = lambda v: round((v - w / 2) / .05) * .05 + w / 2; x, z = (snap(x), z) if facing % 180 == 0 else (x, snap(z)); W = H.wall(x, y0, z, facing); a, b = W.cell(-q_(w / 2), 0, 0), W.cell(q_(w / 2), 0, q_(d)); lo, hi = (np.minimum(a, b) + H.lo) * CELL, (np.maximum(a, b) + H.lo) * CELL; q = (lo[0], lo[2], hi[0], hi[2]); wall_ = {0: 'n', 90: 'w', 180: 's', 270: 'e'}[facing % 360]; sides = ''.join(s for s in 'nsew' if s != wall_); top = y1 - .95 * k; n = q_(w / 2); D = q_(d)
    for v0, v1, e, look in ((0, 6, 4, T.brown), (6, 10, 3, T.white1), (10, 11, 2, gilt(T)), (11, 14, 2, T.white1)): W.cells(-n - e, v0, 0, n + e, v1, D + e, look)
    flutes(H, q, y0 + .35, top - .10, T.column, sides); H.box(q[0], top - .10, q[1], q[2], top, q[3], T.white1); capital(H, T, q, top, k, sides)


# ── walls ──
def opening(H, T, w, u0, u1, h, deep=.3, foot=0, sill=False, wide=7, board=0):
    """cuts a hole into a wall and puts a moulded frame with a little cornice round it, or, `board` metres wide, a dark board in a gilt frame for its name"""
    a, b, v0, v1 = q_(u0), q_(u1), q_(foot), q_(h); W = T.white1; w.cells(a - 4, v0 - 4, -q_(deep), b + 4, v1 + 4, 0, T.white, 'rock'); w.cells(a, v0, -q_(deep), b, v1, 8, None); low = v0 if not sill else v0 - wide
    for i, (e0, e1, d, look) in enumerate(((0, 1, 3, gilt(T)), (1, 3, 2, W), (3, 5, 3, W), (5, wide, 4, W))):
        w.cells(a - e1, low if not sill else v0 - e1, 0, a - e0, v1 + e1, d, look); w.cells(b + e0, low if not sill else v0 - e1, 0, b + e1, v1 + e1, d, look); w.cells(a - e1, v1 + e0, 0, b + e1, v1 + e1, d, look); sill and w.cells(a - e1, v0 - e1, 0, b + e1, v0 - e0, d, look)
    if board: c, n = (a + b) // 2, q_(board / 2); w.cells(c - n, v1 + wide, 0, c + n, v1 + wide + 1, 2, W); w.panel(c - n, v1 + wide + 1, c + n, v1 + wide + 13, [(1, 2, gilt(T)), (None, 1, T.plain_black1)])
    elif not sill:
        for e, v, d in ((8, 0, 4), (9, 2, 6), (10, 4, 8)): w.cells(a - e, v1 + wide + 7 + v, 0, b + e, v1 + wide + 9 + v, d, W)
        w.band(dentils(W, 2, 2, 2, 2), a - 7, b + 7, v1 + wide + 5, 0); w.cells(a - 8, v1 + wide + 13, 0, b + 8, v1 + wide + 14, 7, gilt(T))


def dado(H, T, w, u0, u1, top=3.4, tall=True):
    """a stretch of wall between two places: skirting of stone, low panels, a rail, high panels with a honey ground"""
    a, b = q_(u0), q_(u1);
    if b - a < 3: return
    W, G = T.white1, gilt(T); w.cells(a, 0, 0, b, 6, 2, T.brown1); w.cells(a, 6, 0, b, 7, 2, G); w.cells(a, 7, 0, b, 11, 1, W); w.cells(a, 38, 0, b, 40, 2, W); w.cells(a, 40, 0, b, 41, 3, W); w.cells(a, 41, 0, b, 42, 2, G); w.cells(a, 42, 0, b, 44, 1, W)
    n = max(1, round((b - a) / 74)); e = 5
    for i in range(n):
        p, q = a + round((b - a) * i / n) + e, a + round((b - a) * (i + 1) / n) - e
        if q - p < 10: continue
        w.panel(p, 14, q, 35, [(1, 1, W), (1, 2, W), (2, 1, W), (None, 0, T.ivory1)])
        if tall: w.panel(p, 49, q, q_(top), [(1, 1, W), (1, 2, W), (1, 1, G), (2, 1, W), (None, 0, T.honey1)]); w.panel(p + 8, 57, q - 8, q_(top) - 8, [(1, 1, W)]) if q - p > 34 else None


def rail(H, T, w, u0, u1, v0=0, h=36, bay=56):
    """black iron between two places (cells): two rails, crosses with a gilt flower in rings, a brass handrail; what is left over stands as bars at the ends"""
    I, G = T.iron1.ids()[0], T.gold1; N = u1 - u0; n = max(1, N // bay); rest = (N - n * bay) // 2; B = np.zeros((N + 2, h + 2, 3), np.uint16); s = slice(1, 2); B[:, 4:5, s] = I; B[:, h - 7:h - 6, s] = I; mid = (4 + h - 7) // 2; half = (h - 7 - 5) // 2
    for i in range(n + 1):
        x = rest + i * bay; B[x:x + 2, 0:h - 2, 0:2] = I; B[max(x - 1, 0):x + 3, 0:2, :] = I
        if i == n: break
        c = x + bay // 2
        for sx in (-1, 1):
            for sy in (-1, 1): line(B, (c + (sx > 0) - (sx < 0) * 0, mid), (c + (sx > 0) + sx * half * 2, mid + sy * half), I, 1, s)
        X, Y = orn.mids(N + 2, h + 2); r = np.hypot(X - c - .5 - .5, Y - mid - .5); B[(r < 5.6) & (r > 4.3), 1] = I; B[r < 2.6, 1] = G.ids()[0]; B[r < 1.6, 2] = G.ids()[0]; B[r < 1.6, 0] = G.ids()[0]
        for sx in (-1, 1): X0 = c + .5 + sx * bay * .32; r = np.hypot(X - X0 - .5, Y - mid - .5); B[(r < 3.4) & (r > 2.1), 1] = I
    for a, b in ((0, rest), (rest + n * bay, N)):
        for x in range(a + 4, b - 2, 5): B[x, 4:h - 6, 1] = I
    w.stamp(B[:N + 2], u0, v0, -1); w.cells(u0 - 1, v0 + h - 2, -2, u1 + 1, v0 + h, 2, T.brass1)


def doorleaves(H, T, w, u, wide, h, leaves=4, transom=.45, d=-6):
    """frames of glass doors in brass, their middle at u; -> panes (u0, v0, u1, v1) in metres, to be glazed"""
    a, b, v = q_(u - wide / 2), q_(u + wide / 2), q_(h); B = T.brass1; t = v - q_(transom); w.frame(a, 0, b, v, 2, 4, B, d - 1); w.cells(a, 0, d - 1, b, 1, d + 3, None); w.cells(a, t - 2, d - 1, b, t, d + 3, B); n = b - a - 4; panes = [(a + 2, t, b - 2, v - 2)]
    for i in range(leaves):
        p, q = a + 2 + round(n * i / leaves), a + 2 + round(n * (i + 1) / leaves); w.cells(p, 1, d, q, t - 2, d + 2, B); w.cells(p + 3, 9, d, q - 3, t - 5, d + 2, None); panes.append((p + 3, 9, q - 3, t - 5)); x = q - 2 if i % 2 == 0 else p + 1
        for e in (d - 2, d + 3): w.cells(x, 34, e, x + 1, 56, e + 1, T.gold1); w.cells(x, 36, min(e + 1, d), x + 1, 37, max(e, d + 2), T.gold1); w.cells(x, 53, min(e + 1, d), x + 1, 54, max(e, d + 2), T.gold1)
        if i: w.cells(p, 1, d, p + (1 if i % 2 == 0 else 0), t - 2, d + 2, T.bronze1)
    return [tuple(x * CELL for x in p) for p in panes], (d + 1) * CELL


def liftdoors(H, T, w, u, wide, h, d=-6):
    """a pair of dark bronze doors in frames of gold with a rising sun across both, drawn in whole cubes of 5 cm: straight rays in even steps, a clean half disc, left like right. `wide` and `h` in whole 5 cm"""
    a, b, v = q_(u - wide / 2), q_(u + wide / 2), q_(h); w.cells(a, 0, d - 2, b, v, d, T.bronze1); n, m = (b - a) // 4, v // 2; g = gilt(T).ids()[0]; S = np.zeros((n, m), bool)
    x, y = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); e = np.minimum(np.minimum(x, n - 1 - x), np.minimum(y, m - 1 - y)); S[e == 1] = True; low = 14; up = y - low; free = e > 2      # x from the joint outwards
    S[(np.hypot(x + .5, up - .5) < 4.6) & (up >= 1)] = True; S[(up == 0) & free] = True; [S.__setitem__((up == -3 * k) & free, True) for k in (1, 2, 3)]
    for i, j in ((0, 1), (1, 4), (1, 2), (1, 1), (2, 1)):      # so many cubes outwards for so many upwards
        t = np.arange(400) / 4; px = np.floor(t * i / math.hypot(i, j) + (.5 if i else 1.5)).astype(int); py = np.floor(t * j / math.hypot(i, j) + 1.5).astype(int); k = (t > 6.4) & (px < n) & (py + low < m); k[k] = free[px[k], py[k] + low]; S[px[k], py[k] + low] = True
    B = np.zeros((n * 4, m * 2, 1), np.uint16); big = S.repeat(2, 0).repeat(2, 1); B[n * 2:][big] = g; B[:n * 2][::-1][big] = g; w.stamp(B, a, 0, d)


def vestibule(H, T, x, z, facing, wide, deep, h, floor, carpet=None, walls_=True):
    """the room behind an opening, running back from (x, z)"""
    w = H.wall(x, 0, z, facing); a, D, v = q_(wide / 2), q_(deep), q_(h); w.cells(-a - 2, -2, -D - 2, a + 2, v + 2, 0, T.cream); w.cells(-a - 2, -2, 0, a + 2, v + 2, 4, T.cream, 'rock'); w.cells(-a, 0, -D, a, v, 0, None); w.cells(-a, -2, -D, a, 0, 12, floor)
    if carpet: P = orn.carpet(2 * (a - 10), 2 * (D // 2 - 4)); lay(H, w, P, -a + 10, -D + 6, carpet)
    b = H.wall(*((w.cell(-a, 0, -D) + H.lo) * CELL), facing); dado(H, T, b, 0, 2 * a * CELL, h - .25); b.cells(0, v - 6, 0, 2 * a, v, 2, T.white1); b.cells(0, v - 7, 0, 2 * a, v - 6, 1, gilt(T))


def lay(H, w, P, u, d, looks_):
    """a drawing P [along u][towards the looker] of numbers laid into the floor in front of a wall; with w = None on the plan (u, d: metres east and south of its corner)"""
    ids = np.array([t.ids()[0] for t in looks_], np.uint16)[P][:, None, :]
    if w is None: H.stamp(ids, H.c(u, 0), H.c(0, 1) - 1, H.c(d, 2))
    else: w.stamp(ids, u, -1, d)


# ── ceilings ──
def tray(H, T, q, y, rise=.9):
    """a sunk field in a ceiling at y whose lower lip hides lamps: they light a vault of gold leaf. -> middle field (x0, z0, x1, z1, height), where the lamps lie: distance in from the edge, height"""
    x0, z0, x1, z1 = q; top = y + rise; H.box(x0, y - .05, z0, x1, top, z1, None); W, G, L_ = T.white1, T.gold1, gilt(T); e = CELL; H.box(x0 - .1, top, z0 - .1, x1 + .1, top + .05, z1 + .1, T.cream)
    H.ring(q, y - .05, y, -.15, W, 0); H.ring(q, y - .075, y - .05, -.10, L_, -.05)                          # frame on the ceiling, outside the opening
    for a, b, v0, v1, look in ((0, 6, 0, 8, T.ivory1), (6, 9, 1, 8, W), (9, 12, 3, 8, W), (12, 13, 4, 7, L_), (12, 16, 5, 9, W), (16, 17, 7, 10, W)): H.ring(q, y + v0 * e, y + v1 * e, b * e, look, a * e)
    H.ring(q, y, top, 2 * e, T.ivory1)
    for i, (a, b, v) in enumerate(((2, 3, 18), (3, 5, 22), (5, 8, 25), (8, 12, 27), (12, 17, 29), (17, 23, 30))): H.ring(q, y + v * e, top, b * e, G, a * e)
    for a, b, v, look in ((23, 25, 29, W), (25, 27, 27, W), (27, 29, 28, W), (29, 33, 31, W), (33, 34, 31, L_), (34, 40, 33, W)): H.ring(q, y + v * e, top, b * e, look, a * e)
    for s, (w, L) in H.walls(q, y).items(): n = q_(L); w.band(dentils(W, 2, 2, 2, 1), 10, n - 10, 1, 9)
    a = 40 * e; return (x0 + a, z0 + a, x1 - a, z1 - a, top), (7 * e, 9.6 * e)


def coffer(H, T, q, y, deep=.10):
    """a shallow sunk panel with a round lamp in it"""
    x0, z0, x1, z1 = q; W, G = T.white1, gilt(T); H.box(x0, y - .05, z0, x1, y + deep, z1, None); H.box(x0 - .05, y + deep, z0 - .05, x1 + .05, y + deep + .05, z1 + .05, T.cream); H.ring(q, y - .025, y, -.075, W); H.ring(q, y, y + deep + .05, -.05, T.ivory1)
    for a, b, v in ((0, 2, 1), (2, 4, 2), (4, 5, 3)): H.ring(q, y + v * CELL, y + deep, b * CELL, W, a * CELL)
    H.ring(q, y + deep - .025, y + deep, .30, G, .275); lamp(H, T, (x0 + x1) / 2, y + deep, (z0 + z1) / 2)


def lamp(H, T, x, y, z):
    """a sunk lamp in a brass ring, in a ceiling at y"""
    H.shape_(x - .15, y - .025, z - .15, x + .15, y, z + .15, T.brass1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < .125) & (np.hypot(X - x, Z - z) > .075)); H.shape_(x - .1, y, z - .1, x + .1, y + .025, z + .1, T.light1, lambda X, Y, Z: np.hypot(X - x, Z - z) < .085)


def even(w, tile, u0, u1, v, d):
    """like Wall.band, but every tile begins on a whole cube of 5 cm, so that the drawing is the same in large cubes"""
    n = (u1 - u0) // tile.shape[0]; a = u0 + (u1 - u0 - n * tile.shape[0]) // 2; at = w.cell(a, 0, 0); k = 0 if w.r % 180 == 0 else 2; a += int(at[k]) % 2
    for i in range(n): w.stamp(tile, a + i * tile.shape[0], v, d)


def frieze(T):
    """a Greek key of gold on a calm ground, whole cubes of 5 cm: 7 high"""
    K = orn.key(1).repeat(2, 0).repeat(2, 1); t = np.zeros((*K.shape, 2), np.uint16); t[K] = gilt(T).ids()[0]; return t


def gallery(H, T, q, y, sides='nwe', front=.9, back=2.5):
    """the slab of a gallery that stands `front` into the hall: mouldings, a frieze between two gilt lines, a rail"""
    x0, z0, x1, z1 = q; F = q_(front); W, G = T.white1, gilt(T)
    H.steps(q, y, [(-26, -24, F - 8, T.ivory), (-24, -22, F - 4, W), (-22, -20, F, W), (-20, -18, F, G), (-18, -4, F - 2, T.sand), (-4, -2, F, G), (-2, 0, F + 4, W)], sides); K = frieze(T)
    for s, (w, L) in H.walls(q, y).items():
        if s not in sides: continue
        lo, hi = {'n': (F - 1, q_(L) - F + 1), 'w': (0, q_(L) - F + 1), 'e': (F - 1, q_(L))}[s]; even(w, K, lo + 2, hi - 2, -18, F - 2)
        a, b = {'n': (F - 1, q_(L) - F + 1), 'w': (2, q_(L) - F + 1), 'e': (F - 1, q_(L) - 2)}[s]; rail(H, T, w.h.wall(*((w.cell(0, 0, F - 3) + H.lo) * CELL), {'n': 0, 'w': 90, 'e': -90}[s]), a, b)


# ── what stands ──
def rounded(x, z, w, d, r):
    """a counter's outline on the plan with its front corners (south) rounded"""
    def f(X, Y, Z, e=0):
        dx = np.abs(X - x) - (w / 2 + e); dz = Z - (z + d / 2 + e); back = Z >= z - d / 2 - 1e-6; R = r + e; cx, cz = dx + R, dz + R; return back & (dx <= 0) & (dz <= 0) & ~((cx > 0) & (cz > 0) & (np.hypot(np.maximum(cx, 0), np.maximum(cz, 0)) > R))
    return f


def counter(H, T, x, z, w, d, h=1.125, r=.4, panels=5, turn=0, low=.825, lip=.45):
    """a reception desk facing south: brown marble in gilt frames, a pale slab for guests, the clerks' side lower and of wood"""
    f = rounded(x, z, w, d, r); b = lambda y0, y1, e, look, back=0: H.shape_(x - w / 2 - .2, y0, z - d / 2 + back, x + w / 2 + .2, y1, z + d / 2 + .2, look, lambda X, Y, Z: f(X, Y, Z, e)); b(0, .10, -.05, T.black1); b(.10, .125, -.025, gilt(T)); b(.125, h - .125, 0, T.brown1); b(h - .125, h - .10, .025, gilt(T)); b(h - .10, h - .05, .05, T.pale1); b(h - .05, h, .10, T.pale1)
    H.box(x - w / 2 + .15, low, z - d / 2 - .01, x + w / 2 - .15, h + .01, z + d / 2 - lip, None); H.box(x - w / 2 + .15, low - .05, z - d / 2, x + w / 2 - .15, low, z + d / 2 - lip, T.wood1); H.box(x - w / 2 + .05, 0, z - d / 2, x + w / 2 - .05, low - .05, z - d / 2 + .05, T.wood1)
    W = H.wall(x - w / 2 + r, 0, z + d / 2, 0); L = q_(w - 2 * r); hi = q_(h) - 8
    for i in range(panels):
        a, c = round(L * i / panels) + 3, round(L * (i + 1) / panels) - 3; W.panel(a, 8, c, hi, [(2, 1, T.gold1), (2, 0, None), (1, 1, T.brass1), (None, 0, T.black1)]); s = orn.rosette(9, 8); m = np.zeros((9, 9, 2), np.uint16); m[s > 0, 0] = T.gold1.ids()[0]; m[s > 1, 1] = T.gold1.ids()[1]; W.stamp(m, (a + c) // 2 - 4, (8 + hi) // 2 - 4, 0)


def lustre(H, T, cx, y, cz, half=.85, drop=.85):
    """a square lamp of hanging crystal: rings of gilt brass, one inside the other and each lower, with glowing strings between them; it hangs from y and is about 1.1 times `drop` high"""
    x, j, z = H.c(cx, 0), H.c(y, 1), H.c(cz, 2); G, B, C = T.gold1, T.brass1, T.crystal; S = getattr(T, 'spark', C); R0 = q_(half); K = q_(drop)
    def ring(r, v0, v1, look, t=1):
        for a in (-1, 1): p, q = sorted((a * r, a * (r - t))); H.cells(x + p, j + v0, z - r, x + q, j + v1, z + r, look); H.cells(x - r, j + v0, z + p, x + r, j + v1, z + q, look)
    H.cells(x - R0 - 4, j - 2, z - R0 - 4, x + R0 + 4, j, z + R0 + 4, T.white1); ring(R0 + 2, -4, -2, G, 2); ring(R0 + 1, -6, -4, B, 1)
    for n, (f, a, b) in enumerate(((1, 6, .46), (.76, 8, .64), (.52, 10, .82), (.28, 12, 1.0))):
        r = q_(half * f); top = -a; low = -int(K * b); ring(r, low, top, C, 1)                                                      # the curtain, its strings in relief, the hem in waves
        for c in range(-r + 1, r - 1, 2):
            w = 2 + int(round(2 * abs(math.sin(c * math.pi / max(6, r * .5))))); q = low - w
            for s in (-1, 1):
                o = s * r if s > 0 else -r - 1; H.cells(x + c, j + q, z + o, x + c + 1, j + top - 1, z + o + 1, C); H.cells(x + o, j + q, z + c, x + o + 1, j + top - 1, z + c + 1, C); S is C or c % 4 or (H.cells(x + c, j + q, z + o, x + c + 1, j + q + 2, z + o + 1, S), H.cells(x + o, j + q, z + c, x + o + 1, j + q + 2, z + c + 1, S))
        ring(r + 2, top - 1, top + 1, G, 3); ring(r + 1, top - int(K * b * .45), top - int(K * b * .45) + 1, G, 1)
        for s in (-1, 1): p, q = sorted((s * r, s * (r - q_(half * .24)))); n < 3 and (H.cells(x + p, j + top - 1, z - 1, x + q, j + top, z + 1, B), H.cells(x - 1, j + top - 1, z + p, x + 1, j + top, z + q, B))
        r > 6 and H.cells(x - r + 1, j + low, z - r + 1, x + r - 1, j + low + 1, z + r - 1, T.milk1, 'empty')
    H.cells(x - 2, j - K, z - 2, x + 2, j - 2, z + 2, B); H.cells(x - 3, j - K - 8, z - 3, x + 3, j - K - 3, z + 3, C); H.cells(x - 2, j - K - 10, z - 2, x + 2, j - K - 8, z + 2, G); H.cells(x - 1, j - K - 12, z - 1, x + 1, j - K - 10, z + 1, G)


def sconce(H, T, w, u, v):
    """a wall lamp with two candles under pleated shades"""
    a, b = q_(u), q_(v); G = T.gold1; w.cells(a - 2, b - 6, 0, a + 2, b + 6, 1, G); w.cells(a - 1, b - 8, 0, a + 1, b + 8, 2, G)
    for s in (-1, 1): c = a + s * 6; w.cells(min(a, c), b - 3, 2, max(a, c) + (s < 0) * 0, b - 2, 4, G); w.cells(c - 1, b - 3, 2, c + 1, b, 4, G); w.cells(c - 2, b, 1, c + 2, b + 1, 5, G); w.cells(c - 2, b + 1, 1, c + 2, b + 7, 5, T.milk1); w.cells(c - 2, b + 7, 1, c + 2, b + 8, 5, G)


def bar(H, T, q, h, panels=2):
    """a counter that is seen from all sides, on a rectangle of the plan"""
    x0, z0, x1, z1 = q; b = lambda y0, y1, e, look: H.box(x0 - e, y0, z0 - e, x1 + e, y1, z1 + e, look); b(0, .10, -.05, T.black1); b(.10, .125, -.025, gilt(T)); b(.125, h - .10, 0, T.brown1); b(h - .10, h - .075, .025, gilt(T)); b(h - .075, h, .05, T.pale1)
    for s, (w, L) in H.faces(q).items():
        n = panels if L > 1 else 1; N = q_(L)
        for i in range(n): w.panel(round(N * i / n) + 4, 8, round(N * (i + 1) / n) - 4, q_(h) - 8, [(1, 1, T.gold1), (2, 0, None), (1, 1, T.brass1), (None, 0, T.black1)])


def window(H, T, w, u, wide, foot, h, cols=3, rows=5, d=-6):
    """a tall window of bronze bars in an opening -> its panes in metres, their depth"""
    a, b, v0, v1 = q_(u - wide / 2), q_(u + wide / 2), q_(foot), q_(foot + h); B = T.bronze1; w.frame(a, v0, b, v1, 2, 4, B, d - 1); X = [a + 2 + round((b - a - 4) * i / cols) for i in range(cols + 1)]; Y = [v0 + 2 + round((v1 - v0 - 4) * i / rows) for i in range(rows + 1)]
    for x in X[1:-1]: w.cells(x - 1, v0 + 2, d, x + 1, v1 - 2, d + 2, B)
    for y in Y[1:-1]: w.cells(a + 2, y - 1, d, b - 2, y + 1, d + 2, B)
    for x in X[1:-1]:
        for y in Y[1:-1]: w.cells(x - 2, y - 2, d, x + 2, y + 2, d + 3, T.gold1)
    return [tuple(c * CELL for c in (a + 2, v0 + 2, b - 2, v1 - 2))], (d + 1) * CELL


def surround(H, T, w, u, wide, h, look=None):
    """flat bronze round a lift's doors, with a lit sign over them"""
    a, b, v = q_(u - wide / 2), q_(u + wide / 2), q_(h); L = look or T.bronze1; w.cells(a - 5, 0, 0, a, v + 5, 2, L); w.cells(b, 0, 0, b + 5, v + 5, 2, L); w.cells(a - 5, v, 0, b + 5, v + 5, 2, L); w.cells(a - 6, v + 5, 0, b + 6, v + 6, 3, gilt(T)); c = (a + b) // 2; w.cells(c - 5, v + 9, 0, c + 5, v + 12, 1, L); w.cells(c - 4, v + 10, 1, c + 4, v + 11, 2, T.glow1)
