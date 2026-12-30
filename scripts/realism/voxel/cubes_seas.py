"""The gaming halls in cubes: the South Seas in mahogany, honey silk and gold leaf. Palm columns with gilt crowns, coffers with bowls of capiz, walls with wainscot and a frieze of waves,
lit signs, the cage, planted dividers, rows, islands and carousels of machines, a lotus of light, dice, a turntable. Drawings of carpets: carpets.py.
Sizes in metres unless it says cells. `T = seas(H)` holds the looks of cubes_classic and those of this file; T.dark is the same box with mahogany for plaster and gold for leaves, for classic pilasters, cornices, counters.

A name that begins with a capital R as first argument also places lamps, letters, screens or things in the room.
"""
import copy, math
import numpy as np
import ornament as orn, carpets
from masonry import CELL, dice, noise, relief, speck, veins
from cubes_classic import *
from shapes import at, letters, quad

GLOW, WARM, COVE = (1, .87, .68), (1, .93, .82), (1, .83, .62)
MATS = {'neon': dict(emit=[1.35, 1.35, 1.35], color=[.6, .6, .6], rough=.4, metal=0), 'neon_soft': dict(emit=[1.2, 1.2, 1.2], color=[.6, .6, .6], rough=.4, metal=0), 'screen': dict(color=[.02, .02, .022], emit=[.55, .42, .30], rough=.2, metal=0)}


def silk_():
    """the pattern of damask on the walls"""
    D = carpets.damask(); return lambda i, j, k: D[np.mod(i + k, D.shape[0]), np.mod(j, D.shape[1])]


def seas(H):
    T = looks(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1}))); pol = dict(rough=.42, vary=.05, coat=.35)
    # wood is oiled, not lacquered: dark wood that mirrors a bright hall turns grey
    grain = lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .05, j * .5, k * .05, 31) + .5 * noise(i * .3, j * 1.7, k * .3, 32), 0, 2.99) // 1
    one('walnut', [0x34221a, 0x3e2a20, 0x483226], grain, **pol); one('mahogany', [0x4a1f12, 0x572616, 0x632e1a], grain, **pol); one('ebony', [0x231411, 0x2c1a15], speck([1, 1], 5, 6), **pol); one('burgundy', [0x5c0f1e], rough=.25, vary=.05, coat=.8); one('teal', [0x0f4a52], rough=.3, vary=.05, coat=.7); one('jade', [0x1c6a4c], rough=.3, vary=.05, coat=.7)
    silk = silk_()
    T.silk = L([0xdab67c, 0xc79f60], silk, rough=.55, vary=.05); T.silk_red = L([0x7a1a28, 0x8e2834], silk, rough=.55, vary=.05); T.silk_sea = L([0x14555e, 0x1d6870], silk, rough=.55, vary=.05)
    one('capiz', [0xffd9a0, 0xffcc88, 0xffe4b8], lambda i, j, k: np.floor(dice(i // 3, j // 2, k // 3, 9) * 3), rough=.35, glow=2.6, vary=.05); one('bulb', [0xffdf9c], rough=.4, glow=3.4, vary=0); one('amber', [0xffa63a], rough=.4, glow=3.6, vary=.04)
    one('rose_glow', [0xff6a7c, 0xff8a86], speck([2, 1], 3, 2), rough=.4, glow=1.25, vary=.05); one('coral_glow', [0xff8a3a, 0xffa24c], speck([2, 1], 4, 2), rough=.4, glow=1.7, vary=.05); one('ivory_glow', [0xffe2ae], rough=.4, glow=2.6, vary=.05)
    one('soil', [0x2c1d15, 0x3a281c], speck([1, 1], 3), rough=.95, vary=.1, coat=0); one('leaf', [0x1f6b34, 0x2c8040, 0x185a2c], speck([2, 1, 1], 8, 3), rough=.5, vary=.1); one('red_pile', [0x8c1424, 0x7a101e], speck([2, 1], 39), rough=.95, vary=.08); one('palm', [0xe9dcc0, 0xe2d2b0], veins(50, 0, 21, 2), rough=.35, vary=.06, tilt=.08); one('chrome', [0xc9ced4], rough=.18, metal=1, vary=.05, tilt=.3)
    T.line1 = L([0xf0bd62], rough=.27, metal=1, vary=.04, tilt=.45, grain=1, wins=1); one('aqua', [0x2f7f80, 0x35898a], speck([1, 1], 33), rough=.45, vary=.05, coat=.4); one('ring', [0xb9a67f], rough=.4, vary=.05); one('leafgold', [0xeab655], rough=.27, metal=1, vary=.10, tilt=.75)      # line1: lines of gold that stay whole in large cubes
    one('dice_red', [0xb0121f, 0xba1826], rough=.12, coat=1, vary=.02, tilt=.03)
    D_ = copy.copy(T); D_.white, D_.white1, D_.ivory, D_.ivory1, D_.honey, D_.honey1, D_.cream, D_.column, D_.column1, D_.brown, D_.brown1, D_.pale, D_.pale1 = T.mahogany, T.mahogany1, T.mahogany, T.mahogany1, T.silk, T.silk, T.cream, T.mahogany, T.mahogany1, T.black, T.black1, T.black, T.black1; T.dark = D_
    G_ = copy.copy(D_); G_.white1 = G_.ivory1 = T.palm1; G_.tips = False; T.gilt = G_; S_ = copy.copy(T); S_.gold1 = T.aqua1; T.sea = S_; return T      # gilt: capitals of pale stone with gold rings; sea: a vault of sea green instead of gold leaf


# ── points: whatever is bent ──
def dots(H, P, look, g=1, only=None):
    """cubes at places (n, 3) in metres; g cells wide; look: one, or a list with `only` as the number of the look of each place"""
    looks_ = look if isinstance(look, (list, tuple)) else [look]; which = np.zeros(len(P), int) if only is None else only; C = np.floor(np.asarray(P) / CELL / g + 1e-6).astype(int); C, ix = np.unique(C, axis=0, return_index=True); which = which[ix]; e = np.stack(np.meshgrid(*[np.arange(g)] * 3, indexing='ij'), -1).reshape(-1, 3)
    Q = (C[:, None] * g + e).reshape(-1, 3); w = np.repeat(which, len(e)); p = Q - H.lo; ok = ((p >= 0) & (p < H.shape)).all(1); Q, w, p = Q[ok], w[ok], p[ok]
    for n, l in enumerate(looks_): m = w == n; m.any() and H.grid.__setitem__((p[m, 0], p[m, 1], p[m, 2]), l.at(Q[m, 0], Q[m, 1], Q[m, 2]))


def blade(H, o, yaw, path, wide, body, rim=None, rib=None, cup=0., notch=0, g=1, foot=.15, tip=.75):
    """a leaf or petal: from o outwards in direction yaw along path [(out, up)], `wide` metres to either side, its edges lifted by cup, cut into fingers by notch"""
    p = np.asarray(path, float); l = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; s0 = CELL * g * .45; n = max(4, int(l[-1] / s0)); m = max(3, int(wide * 2 / s0)); t, s = np.meshgrid((np.arange(n) + .5) / n, (np.arange(m) + .5) / m * 2 - 1, indexing='ij'); q = t * l[-1]; out = np.interp(q, l, p[:, 0]); up = np.interp(q, l, p[:, 1]); w = wide * np.sin(np.pi * np.clip(foot + (1 - foot) * t, 0, 1)) ** tip
    k = np.ones(t.shape, bool)
    if notch: k = (np.abs(s) < .30) | (np.mod(t * notch - np.abs(s) * .9, 1) < .62)
    a = math.radians(yaw); side = s * w; up = up + cup * s * s * w; P = np.stack([o[0] + math.sin(a) * out + math.cos(a) * side, o[1] + up, o[2] + math.cos(a) * out - math.sin(a) * side], -1)[k]; e = CELL * g * 1.3; what = np.where((np.abs(side) > w - e) | (q > l[-1] - e), 1, np.where(np.abs(side) < e * .5, 2, 0))[k]; dots(H, P, [body, rim or body, rib or body], g, what)


def ball(H, c, r, look, g=1, sq=1.): H.shape_(c[0] - r[0] - .05, c[1] - r[1] - .05, c[2] - r[2] - .05, c[0] + r[0] + .05, c[1] + r[1] + .05, c[2] + r[2] + .05, look, lambda X, Y, Z: ((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2 <= 1)
def drum(H, x, z, a, b, y0, y1, look): H.shape_(x - b - .05, y0, z - b - .05, x + b + .05, y1, z + b + .05, look, lambda X, Y, Z: (np.hypot(X - x, Z - z) < b) & (np.hypot(X - x, Z - z) >= a))


# ── columns ──
def palmtree(H, T, x, z, y1, r=.25, crown=.95, leaves=10, own=None):
    """a column like a royal palm: a foot of black marble, a ringed trunk of ivory with gold at every ring, a crown of gilt leaves under the ceiling. own: a name for the crown as a group of its own (neon_NAME goes with the part NAME), which no floor mirrors and which low graphics may draw larger"""
    e = r + .10; H.box(x - e, 0, z - e, x + e, .10, z + e, T.black1); drum(H, x, z, 0, e, .10, .20, T.black1); drum(H, x, z, 0, r + .075, .20, .225, T.gold1); drum(H, x, z, 0, r + .05, .225, .35, T.mahogany1); drum(H, x, z, 0, r + .075, .35, .40, T.gold1); top = y1 - 1.0; step = .30; y = .40; i = 0
    while y < top - .01:
        h = min(step, top - y); drum(H, x, z, 0, r - .025, y, y + h, T.palm1); drum(H, x, z, 0, r, y + h * .5, y + h - .05, T.palm1); drum(H, x, z, 0, r + .025, y + h - .05, y + h - .025, T.palm1); drum(H, x, z, 0, r + .025, y + h - .025, y + h, T.line1 if i % 4 == 3 else T.ring1); y += h; i += 1
    drum(H, x, z, 0, r + .05, top, top + .05, T.gold1); drum(H, x, z, 0, r - .05, top, y1, T.palm1); drum(H, x, z, 0, r + .20, y1 - .10, y1 - .05, T.gold1); drum(H, x, z, 0, r + .30, y1 - .05, y1, T.mahogany1); a = r - .04; was = H.now; H.now = own or was
    if own: H.fields.setdefault(own, {}).update(cut=1, gives=1, mirror=0)
    for k in range(leaves):      # long leaves that bow over, short ones between
        w = k * 360 / leaves; blade(H, (x, top, z), w, [(a, .05), (a + .16, .42), (a + .42, .68), (a + .74, .70), (crown + .05, .52), (crown + .12, .36)], .17, T.leafgold, T.leafgold, T.bronze, -.35, 9, 2); blade(H, (x, top, z), w + 180 / leaves, [(a, .02), (a + .10, .22), (a + .28, .36), (a + .46, .30), (a + .54, .16)], .12, T.leafgold, T.leafgold, T.bronze, -.3, 6, 2)
    H.now = was; H.blunt(x - crown - .3, top + .075, z - crown - .3, x + crown + .3, y1 - .05, z + crown + .3)


def uplit(R, x, z, y, power=1.0, r=.55):
    for f in range(4): a = math.radians(45 + 90 * f); R.lamp('area', at=(x + r * math.sin(a), y, z + r * math.cos(a)), to=(-.3 * math.sin(a), 1, -.3 * math.cos(a)), power=power, size=(.18, .18), color=COVE)


# ── walls ──
def lining(H, T, w, u0, u1, h, foot=1.1, frieze=None, silk=None, tall=True, bay=1.9):
    """a stretch of wall: black skirting, wainscot, a gilt frame on silk, under the ceiling a frieze of waves. frieze: its lower edge"""
    a, b = q_(u0), q_(u1); M, G = T.mahogany1, T.line1; f = q_(foot); t = q_(frieze if frieze else h)
    if b - a < 3: return
    w.cells(a, 0, 0, b, 6, 2, T.black1); w.cells(a, 6, 0, b, 7, 2, G); w.cells(a, 7, 0, b, f, 1, T.mahogany); w.cells(a, 7, 1, b, 10, 2, M); w.cells(a, f - 4, 0, b, f - 1, 3, M); w.cells(a, f - 1, 0, b, f, 2, G); w.cells(a, f, -1, b, t, 0, silk or T.silk, 'full'); n = max(1, round((b - a) / 34)); e = 3
    for i in range(n): p, q = a + round((b - a) * i / n) + e, a + round((b - a) * (i + 1) / n) - e; q - p > 8 and w.panel(p, 13, q, f - 7, [(1, 1, M), (1, 2, M), (1, 1, G), (2, 1, M), (None, 0, T.ebony1)], 1)
    n = max(1, round((b - a) / q_(bay))); e = 6
    for i in range(n if tall else 0): p, q = a + round((b - a) * i / n) + e, a + round((b - a) * (i + 1) / n) - e; q - p > 14 and (w.panel(p, f + 6, q, t - 6, [(1, 1, M), (1, 2, M), (1, 2, G), (1, 1, M)]), w.panel(p + 6, f + 12, q - 6, t - 12, [(1, 1, G)]) if q - p > 26 else None)
    if frieze: wave(H, T, w, a, b, t, q_(h) - t)


def surf(h, p=18):
    """one running wave, p large cubes long and h high: 1 its line of gold, 2 foam, 3 water behind the crest"""
    X, Y = np.meshgrid(np.arange(3 * p) + .5, np.arange(h) + .5, indexing='ij'); out = np.zeros(X.shape, int); R_ = h * .40; cy = h - R_ - .8
    for n in range(-1, 4):
        cx = n * p + p * .56; t = np.linspace(0, 1, 60); a = math.pi * (1.0 - 2.35 * t); r = R_ * (1 - .74 * t); pts = [(cx - p * .62, .9), (cx - p * .42, 1.5), (cx - R_ - .6, cy - R_ * .55)] + [(cx + q * math.cos(b), cy + q * math.sin(b)) for q, b in zip(r, a)]; body = (Y < np.interp(X, [cx - p * .62, cx - R_ - .4, cx - R_ * .2, cx + R_ * .3], [.5, cy, h - 1.5, .5], left=0, right=0)); out[body & (out == 0)] = 3
        P = np.array([(x + p, y) for x, y in pts]); d = np.full(X.shape, 99.)
        for (x0, y0), (x1, y1) in zip(P[:-1], P[1:]): L = max(1e-6, (x1 - x0) ** 2 + (y1 - y0) ** 2); q = np.clip(((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / L, 0, 1); d = np.minimum(d, np.hypot(X - x0 - q * (x1 - x0), Y - y0 - q * (y1 - y0)))
        out[d < .72] = 1
    out[:, 0] = 1; return out[p:2 * p]


def wave(H, T, w, a, b, v, high):
    """a frieze in sea green: a running wave of gold between two mouldings, drawn in cubes of 5 cm so that it is the same from afar"""
    M, G = T.mahogany1, T.line1; w.cells(a, v, 0, b, v + high, 1, T.teal); w.cells(a, v, 0, b, v + 2, 4, M); w.cells(a, v + 2, 0, b, v + 3, 3, G); w.cells(a, v + high - 3, 0, b, v + high, 4, M); w.cells(a, v + high - 4, 0, b, v + high - 3, 3, G); lo = v + 4 + v % 2; h = (v + high - 4 - lo) // 2
    if h < 4: return
    h = min(h, 9); S = surf(h); u = np.arange(a, b); B = S[(u // 2) % S.shape[0]].repeat(2, 1)[:, :, None]; t = np.zeros((*B.shape[:2], 2), np.uint16); q = B[:, :, 0]; t[q == 1] = T.gold1.ids()[0]; t[q == 2] = T.ivory1.ids()[0]; t[q == 3, 0] = T.aqua1.ids()[0]; w.stamp(t, a, lo, 0)


def pil(H, T, x, z, facing, y1, w=.55, d=.15): pilaster(H, T.gilt, x, z, facing, w, d, y1, scale=.60)


def archway(H, T, w, u0, u1, h, deep=.3):
    """an opening in a frame of mahogany and gold, a shell with palm leaves over it"""
    a, b, v = q_(u0), q_(u1), q_(h); M, G = T.mahogany1, T.gold1; G = T.line1; w.cells(a - 4, -4, -q_(deep), b + 4, v + 4, 0, T.mahogany, 'rock'); w.cells(a, 0, -q_(deep), b, v, 8, None)
    for e0, e1, d, look in ((0, 1, 4, G), (1, 4, 3, M), (4, 6, 4, M), (6, 7, 5, G), (7, 10, 4, M)): w.cells(a - e1, 0, 0, a - e0, v + e1, d, look); w.cells(b + e0, 0, 0, b + e1, v + e1, d, look); w.cells(a - e1, v + e0, 0, b + e1, v + e1, d, look)
    for s in (a - 11, b + 1): w.cells(s - 1, 0, 0, s + 11, 8, 6, T.black1); w.cells(s - 1, 8, 0, s + 11, 9, 6, G)


def doors(R, H, T, w, x, z, u, wide=3.0, h=3.0, d=-6, leaf=None):
    """a pair of tall doors shut in an opening of a wall: the rising sun of the lobby's lifts in gilt over dark bronze, a brass pull to each side of the joint, a plate at the foot. w: the wall, u the middle along it, x, z the same place in the room; `wide` and `h` in whole 5 cm"""
    D = copy.copy(T); D.bronze1 = leaf or T.bronze1; a, b, v = q_(u - wide / 2), q_(u + wide / 2), q_(h); w.cells(a, 0, d - 6, b, v, d - 2, T.mahogany); liftdoors(H, D, w, u, wide, h, d); m = q_(u); w.cells(m - 1, 0, d, m + 1, v, d + 1, T.black1); w.cells(a, 0, d, b, 4, d + 1, T.brass1)
    for s in (-1, 1):
        p, q = sorted((m + s * 5, m + s * 7)); w.cells(p, 34, d + 2, q, 84, d + 4, T.brass1)
        for k in (36, 58, 80): w.cells(p, k, d, q, k + 2, d + 2, T.brass1)
        w.cells(p - 1, 82, d + 1, q + 1, 84, d + 5, T.gold1); w.cells(p - 1, 34, d + 1, q + 1, 36, d + 5, T.gold1)
    n = w.N; R.lamp('area', at=(x + n[0] * .75, h - .1, z + n[2] * .75), to=(-n[0] * .75, -1, -n[2] * .75), power=3.2, size=(.2, wide * .8) if n[0] else (wide * .8, .2), color=WARM)


def shell_(H, T, w, u, v, r=.42):
    """a gilt shell with leaves to both sides, flat on a wall"""
    n = q_(r); X, Y = np.meshgrid(np.arange(-3 * n, 3 * n) + .5, np.arange(n + 2) + .5, indexing='ij'); R_ = np.hypot(X, Y); a = np.arctan2(X, Y); B = np.zeros((*X.shape, 4), np.uint16); m = (R_ < n * (.90 + .10 * np.abs(np.cos(a * 4.5)))); ray = np.abs(np.mod(a * 9 / math.pi + .5, 1) - .5); g = T.gold1.ids(); B[m, :2] = g[0]; B[m & (ray > .16), 2] = g[1]; B[R_ < n * .24] = g[2]
    for s in (-1, 1): x = X * s - n * .8; y = Y - n * .16; f = carpets.frond(y - .22 * x, x, n * 2.0, .12, 9, .20); q = (f > 0) & ~m; B[q, :2] = g[0]; B[(f == 2) & ~m, 2] = g[1]
    w.stamp(B, q_(u) - 3 * n, q_(v), 0)


def picture(H, T, w, u, v, C, g=2, d=0):
    """a painting in cubes: colours [w][h][3], g cells a dot, in a gilt frame; its middle at u, v"""
    n, m = C.shape[0] * g, C.shape[1] * g; a, b = q_(u) - n // 2, q_(v) - m // 2; w.panel(a - 6, b - 6, a + n + 6, b + m + 6, [(1, 2, T.gold1), (2, 4, T.gold1), (2, 3, T.gold1), (1, 2, T.ebony1)], d); flat = C.reshape(-1, 3); tones, ix = np.unique(flat, axis=0, return_inverse=True); look = H.look([int(r) << 16 | int(q) << 8 | int(s) for r, q, s in tones], rough=.5, vary=.03, grain=1); ids = look.ids()[ix.ravel()].reshape(C.shape[:2]).repeat(g, 0).repeat(g, 1)[:, :, None]; w.stamp(np.repeat(ids, 2, 2).astype(np.uint16), a, b, d)


# ── ceilings ──
def coffers(R, T, box_, y, cells, lamp_=6.0, deep=.35, bowls=1, skip=()):
    """a field of sunk panels between mahogany beams: in every one gold leaf, a rosette of light: bowls of capiz and, between them, sunk lamps"""
    H = R.hall; x0, z0, x1, z1 = box_; nx, nz = cells; s5 = lambda v: round(v / .05) * .05; X = [s5(x0 + (x1 - x0) * i / nx) for i in range(nx + 1)]; Z = [s5(z0 + (z1 - z0) * i / nz) for i in range(nz + 1)]; b = .175; M, G, W = T.walnut1, T.line1, T.cream1
    for i in range(nx):
        for k in range(nz):
            if (i, k) in skip: continue
            q = (X[i] + b, Z[k] + b, X[i + 1] - b, Z[k + 1] - b); b = .15 if False else b; q = tuple(s5(v) for v in q); H.box(q[0], y - .05, q[1], q[2], y + deep, q[3], None); H.box(q[0] - .05, y + deep, q[1] - .05, q[2] + .05, y + deep + .05, q[3] + .05, T.cream)
            H.ring(q, y - .025, y, -.05, M); H.ring(q, y, y + deep + .05, -.05, T.walnut); H.ring(q, y + .05, y + .075, .05, G); H.ring(q, y + .075, y + .15, .10, M); H.ring(q, y + .15, y + .20, .075, W); H.ring(q, y + .20, y + deep, .05, W); H.ring(q, y + deep - .075, y + deep, .15, G, .05); H.ring(q, y + deep - .05, y + deep, .20, W, .15); w, d = q[2] - q[0], q[3] - q[1]; H.ring(q, y + deep - .025, y + deep, .40, G, .375)
            x, z = (q[0] + q[2]) / 2, (q[1] + q[3]) / 2
            if (i + k) % 2 == 0 and bowls: bowl(H, T, x, y + deep, z, .36); R.lamp('area', at=(x, y - .10, z), power=lamp_, size=(.8, .8), color=GLOW); R.lamp('area', at=(x, y + .14, z), to=(0, 1, .01), power=lamp_ * .10, size=(.7, .7), color=COVE)
            else: [(lamp(H, T, s5(x + a * w * .27), y + deep, s5(z + c * d * .27)), R.lamp('spot', at=(s5(x + a * w * .27), y + deep - .04, s5(z + c * d * .27)), power=lamp_ * .8, angle=62, blend=.8, radius=.05, color=WARM)) for a in (-1, 1) for c in (-1, 1)]


def bowl(H, T, x, y, z, r=.42):
    """a shallow bowl of capiz shell on three rods under a ceiling at y"""
    drum(H, x, z, 0, .075, y - .025, y, T.gold1); H.box(x - .025, y - .20, z - .025, x + .025, y - .025, z + .025, T.gold1); drum(H, x, z, r - .025, r + .035, y - .225, y - .175, T.gold1); H.shape_(x - r, y - .375, z - r, x + r, y - .20, z + r, T.capiz1, lambda X, Y, Z: (np.hypot(X - x, Z - z) / r) ** 2 + ((Y - (y - .20)) / .17) ** 2 < 1); H.box(x - .05, y - .40, z - .05, x + .05, y - .35, z + .05, T.gold1); H.box(x - .025, y - .425, z - .025, x + .025, y - .40, z + .025, T.gold1)


def dome(R, T, q, y, power=.8, rise=.9, look=None):
    """classic.tray with its hidden cove, and the lamps of it; -> middle field and its height"""
    f, (a, b) = tray(R.hall, look or T, q, y, rise); x0, z0, x1, z1 = q; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for p, to, L in (((cx, z0 + a), (0, .75, .35), x1 - x0 - 1), ((cx, z1 - a), (0, .75, -.35), x1 - x0 - 1), ((x0 + a, cz), (.35, .75, 0), z1 - z0 - 1), ((x1 - a, cz), (-.35, .75, 0), z1 - z0 - 1)): R.lamp('area', at=(p[0], y + b, p[1]), to=to, power=power * L, size=(L, .05), color=COVE)
    return f


# ── light and letters ──
def goes(R):
    """what is written on a thing that gives way goes with it"""
    H = R.hall; return {'gives': H.now} if H.fields.get(H.now, {}).get('gives') else {}


def words(R, t, x, y, z, r=0, size=.2, depth=.018, mat='brass', rim=0., font='marc', wide=None, tone=None, dz=.004, fat=0., space=1., mid=False, **k):
    """letters on a line at height y. mid: y is the middle of the capitals, which stand .84 of `size` high"""
    k = {**goes(R), **k}
    depth = max(depth, .045) if size > .14 else depth      # the far cubes are twice as large: thin letters would drown in their board
    lit = mat.startswith('neon')      # what shines is one clean face: glowing edges would run into each other seen from the side
    g = letters(t, size, depth, font, bevel=rim, res=1 if size < .2 else 2, faces='front' if lit else 'all', fat=fat, spacing=space); f = min(1, wide / max(1e-6, float(np.ptp(g.v[:, 0])))) if wide else 1; g.v = g.v * (f, f, 1); g.v[:, 0] -= (g.v[:, 0].min() + g.v[:, 0].max()) / 2; tone is not None and g.tint(tone); y -= f * size * .42 if mid else 0; R.add(mat, at(at(g, 0, 0, dz), x, y, z, r), dens=0, **k)


def sign(R, T, text, x, y, z, r, w, h=.45, body=None, size=.24, d=.15, both=True, bulbs=True, tone=(1., .70, .34), rods=None, font='marc', lamp_=.35, crest=False, at_=(0,), back=None, **k):
    """a lit board: lacquer in a gilt frame, letters that shine, small lamps along its edges. x, y, z its middle; rods: height of the ceiling it hangs from; at_: where along the board the text stands, once or more often; back: another text on its other side.
    R.bold = dict(fat=, tone=, space=) in a room makes the letters of all its boards heavier, in the middle of the board, without the inner line. A tone near white does not do: seen through the sharp picture of high graphics its edges burn out and the strokes run together"""
    bold = getattr(R, 'bold', None) or {}; tone = bold.get('tone', tone)
    H = R.hall; n = q_(w / 2); W = H.wall(x, y - h / 2, z, r); D = q_(d / 2); v = q_(h); B = body or T.burgundy1; W.cells(-n, 0, -D, n, v, D, B); faces = [(W, D)] + ([(H.wall(x, y - h / 2, z, r + 180), D)] if both else [])
    for F, e in faces:
        F.frame(-n - 1, -1, n + 1, v + 1, 2, 2, T.gold1, e - 1); bold or F.frame(-n + 3, 3, n - 3, v - 3, 1, 1, T.line1, e)
        if bulbs: [F.cells(u, c, e, u + 1, c + 1, e + 1, T.bulb1) for u in range(-n + 4, n - 3, 4) for c in (1, v - 2)]
    for s in ((-1, 1) if rods else ()): c = s * int(n * .72); W.cells(c, v, 0, c + 1, q_(rods - y + h / 2), 1, T.brass1)
    for s in (1, -1) if both else (1,):
        a = math.radians(r + (0 if s > 0 else 180)); nx, nz = round(math.sin(a)), round(math.cos(a)); F = faces[0 if s > 0 else 1][0]; face = float(((F.o + H.lo) * CELL) @ (nx, 0, nz)) + D * CELL; out = math.ceil(face / .05 - 1e-4) * .05 + .012 - .054 - (x * nx + z * nz)      # before the board in large cubes as well
        for u in at_: words(R, back if back and s < 0 else text, x + nx * out + nz * u, y - (0 if bold else size * .36), z + nz * out - nx * u, r + (0 if s > 0 else 180), size, .05, 'neon', font=font, wide=w - (.2 if bold else .3), tone=tone, mid=bool(bold), **{'fat': bold.get('fat', 0.), 'space': bold.get('space', 1.), **k})
        lamp_ and R.lamp('area', at=(x + nx * .28, y, z + nz * .28), to=(nx, -.25, nz), power=lamp_ * w, size=(w * .8, .2), color=GLOW)
    if crest: W.cells(-n - 2, v + 1, -D - 1, n + 2, v + 2, D + 1, T.gold1); shell_(H, T, H.wall(x, y - h / 2, z, r), 0, h + .05, min(.34, h * .7))


def screen(R, T, name, x, y, z, r, w, h, d=.10, power=.5, color=(1, .72, .45), frame=3, box_=True, **k):
    """a surface that the game paints (docs/js/gfx/traced/screens.js) in a gilt frame of cubes; x, y, z its middle, the back on z"""
    k = {**goes(R), **k}; H = R.hall; n, v = q_(w / 2), q_(h / 2); W = H.wall(x, y, z, r); D = q_(d); f = frame; box_ and W.cells(-n - f, -v - f, 0, n + f, v + f, D, T.ebony1); W.frame(-n - f, -v - f, n + f, v + f, 1, D + 2, T.gold1); W.frame(-n - f + 1, -v - f + 1, n + f - 1, v + f - 1, f - 1, D + 1, T.gold1); a = math.radians(r); e = (D + 1.4) * CELL; g = quad((-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0), uv=((0, 0), (1, 0), (1, -1), (0, -1))); p = (W.o + H.lo) * CELL; R.add('screen', at(g, p[0] + math.sin(a) * e, p[1], p[2] + math.cos(a) * e, r), dens=0, live=f'screen:{name}', **k); R.lamp('area', at=(x + math.sin(a) * (e + .12), y, z + math.cos(a) * (e + .12)), to=(math.sin(a), -.1, math.cos(a)), power=power * w * h, size=(w * .9, h * .9), color=color)


# ── machines ──
KINDS = 4; TINTS = ((1, .55, .32), (.45, .9, 1), (.72, .55, 1), (.45, 1, .62))
QUIET = {'bed_bloom', 'bed_leaf', 'table_chair', 'casino_stool', 'bar_stool', 'monitor', 'safe', 'chip_stacks', 'desk_bell', 'potted_lily', 'flower_urn', 'orchid_bowl', 'dragon_link', 'dragon_head', 'dragon_tail'}      # nobody looks for them in the floor
def put(R, name, *spots, model=None, cut=None, **k):
    if (model or name) in QUIET: k.setdefault('mirror', 0)
    R.thing(name, model=model, **k, **({} if cut is None else {'cut': cut}))
    for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)


def slots(R, T, places, first=0, stool=.62, base=True, bare=(), **more):
    """machines at (x, z, turn), each with a stool before it, on a common plinth of cubes. What stands is drawn by the game. Stools are pushed in, so that a guest
    has room to stand; where somebody sits (R.seats) the stool is under them. bare: machines that are played standing"""
    H = R.hall
    for i, (x, z, r) in enumerate(places):
        n = (i + first) % KINDS + 1; put(R, f'slot_{n}' + ('_own' if more else ''), (x, z, r, 1, .05), model=f'slot_{n}', lo=True, **more); a = math.radians(r)
        if base: W = H.wall(x, 0, z, r); W.box(-.50, 0, -.45, .50, .05, .45, T.ebony1); W.box(-.50, .025, .425, .50, .05, .45, T.gold1)
        R.lamp('area', at=(x + .56 * math.sin(a), 1.35, z + .56 * math.cos(a)), to=(math.sin(a), -.5, math.cos(a)), power=.75, size=(.5, .7), color=TINTS[n - 1])
        sat = any(math.hypot(x + .8 * math.sin(a) - u, z + .8 * math.cos(a) - v) < .2 for u, v in getattr(R, 'seats', ())); out = .8 if sat else stool
        if sat or i not in bare: put(R, 'stool_more' if i % 3 == 1 and not sat else 'casino_stool', (x + out * math.sin(a), z + out * math.cos(a), r + 180 + (0 if sat else i * 47 % 25 - 12)), model='casino_stool', lo=True, **({'fine': 1} if i % 3 == 1 and not sat else {}))      # a third is left out on low


def row(x, z, n, r): return [(x + i + .5, z, r) if round(r / 90) % 2 == 0 else (x, z + i + .5, r) for i in range(n)]


def island(R, T, x, z, n, text, first=0, body=None, bare=(), out=.10):
    """two rows back to back, a spine of mahogany between them with the lit sign on top; out: how far it stands out beyond the machines"""
    H = R.hall; slots(R, T, row(x, z - .43, n, 180), first, bare=bare); slots(R, T, row(x, z + .43, n, 0), first + 2); m = x + n / 2; H.box(x - out, 0, z - .05, x + n + out, 2.40, z + .05, T.mahogany1); H.box(x - out - .025, 2.40, z - .15, x + n + out + .025, 2.45, z + .15, T.gold1)
    for e in (x - out, x + n + out - .05): H.box(e - .025, 0, z - .075, e + .075, 2.40, z + .075, T.gold1)
    sign(R, T, text, m, 2.72, z, 0, n + .5, .5, body, .36 if getattr(R, 'bold', None) else .30, .2, crest=True, lamp_=.6)


def carousel(R, T, x, z, name, first=0, body=None, **more):
    """six machines in a ring round a tower with a climbing jackpot on four sides, a gilt lotus of light on top"""
    H = R.hall; slots(R, T, [(x + math.sin(math.radians(60 * i)) * 1.22, z + math.cos(math.radians(60 * i)) * 1.22, 60 * i) for i in range(6)], first, stool=.50, base=False, bare=(0, 3), **more); B = body or T.burgundy1; b = lambda e, y0, y1, look: drum(H, x, z, 0, e, y0, y1, look); s5 = lambda v: round(v / .05) * .05
    b(1.66, 0, .05, T.ebony1); drum(H, x, z, 1.62, 1.66, .025, .05, T.gold1); b(.70, .05, .15, T.black1); b(.60, .15, 2.15, T.mahogany1)
    for k in range(24): a = k * TAU_ / 24; dots(H, [(x + .60 * math.sin(a), y, z + .60 * math.cos(a)) for y in np.arange(.2, 2.1, .02)], T.gold1)
    b(.70, 2.10, 2.15, T.gold1); b(.80, 2.15, 2.20, T.mahogany1); b(.95, 2.20, 2.25, T.gold1); h = 1.0; H.box(x - h, 2.25, z - h, x + h, 3.05, z + h, B); H.ring((x - h, z - h, x + h, z + h), 2.225, 2.275, -.05, T.gold1); H.ring((x - h, z - h, x + h, z + h), 3.025, 3.075, -.05, T.gold1); H.ring((x - h, z - h, x + h, z + h), 3.075, 3.125, -.025, T.mahogany1, .2)
    for r in (0, 90, 180, -90): a = math.radians(r); screen(R, T, name, x + h * math.sin(a), 2.65, z + h * math.cos(a), r, 1.8, .60, .025, 1.1, frame=2, box_=False)
    b(.75, 3.05, 3.15, T.gold1); b(.55, 3.15, 3.25, T.mahogany1); lotus(H, T, x, 3.20, z, .95)


TAU_ = 2 * math.pi
def lotus(H, T, x, y, z, k=1.0, g=1, tones=None, rings=(10, 10, 8)):
    """an open lotus of glowing shell with gilt edges, about k metres in radius, its heart a lamp"""
    G = T.gold1 if g == 1 else T.gold; a = '1' if g == 1 else ''; t = tones or [getattr(T, n + a) for n in ('rose_glow', 'coral_glow', 'ivory_glow')]
    for ring, (n, r, up, w, off) in enumerate(((rings[0], 1.0, .42, .27, 0), (rings[1], .74, .62, .23, 180 / rings[1]), (rings[2], .46, .74, .18, 0))):
        for i in range(n): blade(H, (x, y, z), off + i * 360 / n, [(.10 * k, 0), (r * .5 * k, up * .16 * k), (r * .85 * k, up * .55 * k), (r * k, up * k)], w * k, t[ring], G, None, .25, 0, g, .22, .62)
    ball(H, (x, y + .16 * k, z), (.16 * k, .18 * k, .16 * k), T.bulb1 if g == 1 else T.bulb)


# ── what is built in ──
def divider(R, T, x, z, w=3.0, r=0, h=.70, d=.55, seed=0, text=None):
    """a low planted wall between aisles: mahogany panels in gilt lines, a cap of black marble, leaves and blossoms. text: words of light on one long board in front instead of the panels"""
    H = R.hall; W = H.wall(x, 0, z, r); n, D, v = q_(w / 2), q_(d / 2), q_(h); W.cells(-n - 1, 0, -D - 1, n + 1, 4, D + 1, T.black1); W.cells(-n, 4, -D, n, v - 2, D, T.mahogany1); W.cells(-n - 1, v - 3, -D - 1, n + 1, v - 2, D + 1, T.line1); W.cells(-n - 2, v - 2, -D - 2, n + 2, v, D + 2, T.black1); W.cells(-n + 3, v - 4, -D + 3, n - 3, v, D - 3, None); W.cells(-n + 3, v - 5, -D + 3, n - 3, v - 4, D - 3, T.soil1); m = max(1, round(w / 1.0))
    for F, L in ((W, 2 * n), (H.wall(x, 0, z, r + 180), 2 * n)): [F.panel(-n + round(L * i / m) + 3, 7, -n + round(L * (i + 1) / m) - 3, v - 6, [(1, 1, T.line1), (2, 0, None), (1, 1, T.line1)], D) for i in range(m)] if not (text and F is W) else F.panel(-n + 3, 5, n - 3, v - 5, [(1, 1, T.line1), (None, 0, T.burgundy1)], D)
    a = math.radians(r); k = max(2, round(w / .62)); text and words(R, text, x + (d / 2 + .02) * math.sin(a), .125 + (h - .25) / 2, z + (d / 2 + .02) * math.cos(a), r, .22, .05, 'neon', wide=w - .4, mid=True, **(getattr(R, 'bold', None) or {}))
    for i in range(k): u = (i + .5) / k * (w - .3) - (w - .3) / 2; put(R, ('div_bloom', 'div_leaf', 'div_more', 'div_leaf')[i % 4], (x + u * math.cos(a), z - u * math.sin(a), 70 * i + 31 * seed, 1, h - .10), model='bed_leaf' if i % 2 else 'bed_bloom', cut=1, **({'fine': 1} if i % 4 == 2 else {}))      # half of the blossoms are left out on low


def till(R, T, x0, x1, back, front, h=4.6, windows=4, label='Cashier', top=1.1, tall=2.5, name='mega_jackpot', wide=5.0):
    """the cage: a counter of black marble, brass bars between gilt posts, a lit room with safes behind them, over it the sign and the board of the jackpot"""
    H = R.hall; M, G = T.mahogany1, T.line1; f = front - .10; W = (x1 - x0) / windows; w = H.wall(x0, 0, f, 0); L = q_(x1 - x0); H.box(x0, 0, f - .40, x1, top - .05, f, T.mahogany1); H.box(x0, 0, f - .40, x1, .125, f + .05, T.black1); H.box(x0, .125, f - .1, x1, .15, f + .05, G); H.box(x0, top - .05, f - .55, x1, top, f + .10, T.black1); H.box(x0, top - .075, f - .1, x1, top - .05, f + .075, G)
    for i in range(windows): a, b = q_(i * W) + 5, q_((i + 1) * W) - 5; w.panel(a, 10, b, q_(top) - 6, [(1, 1, G), (2, 0, None), (1, 2, M), (1, 1, G), (None, 0, T.ebony1)]); s = orn.rosette(13, 8); m = np.zeros((13, 13, 2), np.uint16); m[s > 0, 0] = T.gold1.ids()[0]; m[s > 1, 1] = T.gold1.ids()[1]; w.stamp(m, (a + b) // 2 - 6, 17, 0)
    v0, v1 = q_(top), q_(tall)
    for i in range(windows + 1):
        u = min(max(q_(i * W), 3), L - 3); w.cells(u - 3, v0, -8, u + 3, v1, -2, M); w.cells(u - 3, v0, -8, u + 3, v0 + 4, -1, G); w.cells(u - 1, v0 + 6, -2, u + 1, v1 - 14, -1, G); w.cells(u - 4, v1 - 6, -9, u + 4, v1, -1, G); w.cells(u - 3, v1 - 11, -8, u + 3, v1 - 6, -1, G)
        if i == windows: break
        a, b = u + 3, min(q_((i + 1) * W), L - 3) - 3; c = (a + b) // 2
        for x in range(a + 3, b - 1, 4): low = v0 + (15 if abs(x - c) < 11 else 0); w.cells(x, low, -5, x + 1, v1, -4, T.brass1)
        w.cells(a, v0 + 26, -5, b, v0 + 27, -4, T.brass1); w.cells(a, v1 - 12, -5, b, v1 - 11, -4, T.brass1); w.cells(c - 12, v0, -6, c - 11, v0 + 16, -3, G); w.cells(c + 11, v0, -6, c + 12, v0 + 16, -3, G); w.cells(c - 12, v0 + 15, -6, c + 12, v0 + 16, -3, G); w.cells(c - 9, v0, -8, c + 9, v0 + 1, 2, T.brass1)
        for x in range(a + 5, b - 4, 8): w.stamp(relief('.o.\nooo\n.o.', dict(o=(G, 1))), x, v1 - 20, -4)      # gilt knots where the bars are tied
    H.box(x0, tall, f - .35, x1, h, f - .025, T.mahogany); H.box(x0 - .05, tall, f - .4, x1 + .05, tall + .075, f + .05, M); H.box(x0 - .05, tall + .075, f - .4, x1 + .05, tall + .10, f + .075, G); w.panel(4, q_(tall) + 7, L - 4, q_(tall) + 25, [(1, 1, G), (2, 0, None), (None, 0, T.burgundy1)], -1); b_ = getattr(R, 'bold', None); words(R, label, (x0 + x1) / 2, tall + .40, f - .02, 0, .34, .05, 'neon', mid=True, **b_) if b_ else words(R, label, (x0 + x1) / 2, tall + .29, f - .02, 0, .30, .03, 'brass', rim=.006); y = tall + .70
    H.box(x0 - .05, y, f - .4, x1 + .05, y + .05, f + .05, M); screen(R, T, name, (x0 + x1) / 2, (y + h) / 2 + .02, f - .05, 0, wide, wide / 4.8, .05, .55, frame=3)
    for s in (0, 1): c = (x0 + (x0 + x1) / 2 - wide / 2) / 2 if s == 0 else (x1 + (x0 + x1) / 2 + wide / 2) / 2; shell_(H, T, H.wall(c, 0, f - .025, 0), 0, (y + h) / 2 - .20, .20)
    H.box(x0 - .05, h - .10, f - .45, x1 + .05, h - .05, f + .05, M); H.box(x0 - .05, h - .05, f - .5, x1 + .10, h, f + .10, G); H.box(x0, h - .15, back, x1, h - .10, f, T.mahogany)
    # behind the bars
    H.box(x0, 0, back, x1, .025, f - .4, T.carpet_red1); b = H.wall(x0, 0, back, 0); b.box(0, 0, 0, x1 - x0, tall + .35, .05, T.silk); b.box(.1, 0, .05, x1 - x0 - .1, .95, .25, M); b.box(.05, .95, .05, x1 - x0 - .05, 1.0, .30, T.black1); H.box(x0, tall + .35, back, x1, tall + .40, f - .3, T.cream); g = np.random.default_rng(3); chips = [getattr(T, n) for n in ('burgundy1', 'teal1', 'jade1', 'gold1', 'white1', 'ebony1')]
    for i in range(int((x1 - x0) / .30) - 1): b.panel(6 + i * 12, 6, 16 + i * 12, 34, [(1, 1, T.brass1), (2, 0, None), (None, 1, M)], 10)
    for v in (1.45, 1.90): b.box(.1, v, .05, x1 - x0 - .1, v + .05, .25, M); [b.cells(u, q_(v) + 2, 5, u + 2, q_(v) + 2 + int(g.integers(3, 10)), 7, chips[int(g.integers(6))]) for u in range(8, L - 8, 4)]
    H.box(x1 - .05, 0, back, x1, h, f, T.mahogany1); s = H.wall(x1, 0, f, 90); [s.panel(4, a_, q_(f - back) - 4, b_, [(1, 1, M), (1, 2, M), (1, 1, G), (2, 1, M), (None, 0, T.ebony1)]) for a_, b_ in ((8, q_(1.05)), (q_(1.15), q_(tall)), (q_(tall) + 6, q_(h) - 10))]
    for i in range(windows): m = x0 + (i + .5) * W; R.lamp('area', at=(m, tall + .30, (back + f) / 2 - .1), power=3.4, size=(W * .6, .5), color=WARM); R.lamp('area', at=(m, tall - .05, f + .22), to=(0, -1, .2), power=.9, size=(W * .6, .05), color=WARM)
    return f


def desk(R, T, x, z, w, d, title, h=1.075, body=None):
    """a counter seen from all sides, lettered in front"""
    H = R.hall; bar(H, T.dark, (x - w / 2, z - d / 2, x + w / 2, z + d / 2), h, max(2, round(w / .9))); W = H.wall(x, 0, z + d / 2, 0); n = q_(w / 2); W.cells(-n + 4, 12, 0, n - 4, q_(h) - 9, 2, body or T.teal1); W.frame(-n + 3, 11, n - 3, q_(h) - 8, 1, 3, T.gold1); words(R, title, x, .52, z + d / 2 + .05, 0, .21, .02, 'neon', wide=w - .5, tone=(1., .68, .30)); R.lamp('area', at=(x, h - .06, z + d / 2 + .16), to=(0, -1, -.6), power=1.2, size=(w - .4, .05), color=WARM)


def rope(R, x, z, r, n=2, step=1.0):
    """posts and ropes in a line, its middle at x, z"""
    a = math.radians(r); k = step / 1.4; u = (math.cos(a), -math.sin(a)); L = n * step; put(R, 'rope_140', *[(x + q * u[0], z + q * u[1], r, k, .9 * (1 - k)) for q in (-L / 2 + (i + .5) * step for i in range(n))], lo=True); put(R, 'stanchion', *[(x + (i * step - L / 2) * u[0], z + (i * step - L / 2) * u[1]) for i in range(n + 1)], lo=True)


def eye(H, T, x, y, z, r):
    """a camera under its dark dome on the wall"""
    W = H.wall(x, y, z, r); W.cells(-3, -3, 0, 3, 5, 1, T.ivory1); W.cells(-1, 2, 1, 1, 4, 7, T.ivory1); c = W.cell(0, 0, 8) + H.lo; X, Y, Z = c * CELL; drum(H, X, Z, 0, .125, Y, Y + .075, T.ivory1); H.shape_(X - .1, Y - .1, Z - .1, X + .1, Y, Z + .1, T.black1, lambda a, b, d: (a - X) ** 2 + (b - Y) ** 2 + (d - Z) ** 2 < .01)


def die(H, T, c, s, turn, look, pips, faces=(1, 2, 3)):
    """a die of edge s about c, turned by a matrix; pips are sunk"""
    M = np.array(turn); h = s / 2; R_ = s * .92; k = np.arange(-R_, R_, CELL) + CELL / 2; o = np.round(np.array(c) / CELL) * CELL; P = np.stack(np.meshgrid(k, k, k, indexing='ij'), -1).reshape(-1, 3); Q = P @ M; A = np.abs(Q); a = np.sort(A, 1); inn = (A < h).all(1) & (a[:, 1] + a[:, 2] < s * .955) & (a.sum(1) < s * 1.36); dots(H, P[inn] + o, look); rim = inn & (a[:, 1] > h - CELL * 1.6); dots(H, P[rim] + o, T.gold1); S = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (1, -1), (-1, -1)], 5: [(-1, 1), (1, 1), (1, -1), (-1, -1), (0, 0)], 6: [(-1, 1), (1, 1), (1, -1), (-1, -1), (-1, 0), (1, 0)]}
    for ax in range(3):
        for sg in (-1, 1):
            n = faces[ax] if sg > 0 else 7 - faces[ax]; u, v = Q[:, (ax + 1) % 3], Q[:, (ax + 2) % 3]; f = (Q[:, ax] * sg > h - CELL * 1.7) & inn
            for p, q in S[n]: m = f & (np.hypot(u - p * s * .26, v - q * s * .26) < max(s * .085, CELL * 1.6)); m.any() and dots(H, P[m] + o, pips)


def rot(x=0, y=0, z=0):
    a, b, c = (math.radians(v) for v in (x, y, z)); X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z


def dice_fountain(R, T, x, z, k=1.0):
    """two red dice with golden edges on a drum full of blossoms"""
    H = R.hall; e = .85 * k; drum(H, x, z, 0, e, 0, .10, T.black1); drum(H, x, z, 0, e - .025, .10, .125, T.gold1); drum(H, x, z, 0, e - .075, .125, .40, T.mahogany1); drum(H, x, z, 0, e - .025, .40, .425, T.gold1); drum(H, x, z, 0, e, .425, .50, T.black1); drum(H, x, z, 0, e - .10, .45, .50, T.soil1); n = 16
    for i in range(n): a = i * TAU_ / n; dots(H, [(x + (e - .075) * math.sin(a), y, z + (e - .075) * math.cos(a)) for y in np.arange(.14, .39, .02)], T.gold1)
    put(R, 'dice_bloom', *[(x + (e - .22) * math.sin(i * TAU_ / 7), z + (e - .22) * math.cos(i * TAU_ / 7), 51 * i, .62 * k, .44) for i in range(7)], model='bed_bloom', cut=1)
    die(H, T, (x, .50 + .33 * k, z), .66 * k, rot(), T.dice_red1, T.ivory1, (3, 5, 6)); die(H, T, (x, .50 + .95 * k, z), .58 * k, rot(0, 45, 0), T.dice_red1, T.ivory1, (2, 6, 4)); R.lamp('area', at=(x, .56, z + e - .1), to=(0, .8, -.5), power=.5, size=(1.1, .1), color=COVE)


def turntable(R, T, x, z, r=2.0):
    """a round stage of black marble with a line of light under its edge"""
    H = R.hall; drum(H, x, z, 0, r - .05, 0, .10, T.black1); drum(H, x, z, r - .15, r - .05, .025, .075, T.amber1); drum(H, x, z, 0, r, .10, .15, T.black1); drum(H, x, z, r - .025, r + .025, .125, .175, T.gold1); drum(H, x, z, 0, r - .025, .15, .175, T.black1); drum(H, x, z, r - .30, r - .25, .15, .175, T.gold1)
    for i in range(12): a = i * TAU_ / 12; R.lamp('area', at=(x + (r + .08) * math.sin(a), .07, z + (r + .08) * math.cos(a)), to=(math.sin(a), -.6, math.cos(a)), power=.12, size=(.9, .05), color=COVE)


# ── the south floor ──
def rotunda(R, T, cx, cz, r, y, steps=3, rise=.45, power=.5, color=(.55, 1, .92)):
    """a round vault of stepped rings, each lip hiding a line of light, a sun of gold ribs in the middle; -> its height"""
    H = R.hall
    for i in range(steps):
        a = r - i * .85; y0 = y + i * rise; y1 = y0 + rise; H.shape_(cx - a, y0 - .1 * (i == 0), cz - a, cx + a, y1, cz + a, None, lambda X, Y, Z: np.hypot(X - cx, Z - cz) < a); drum(H, cx, cz, 0, a + .15, y1, y1 + .05, T.cream); drum(H, cx, cz, a, a + .10, y0 - .05, y1, T.white1); n = 40 if i < 2 else 28
        drum(H, cx, cz, a - .30, a, y0 + .025, y0 + .10, T.white1); drum(H, cx, cz, a - .325, a - .30, y0 + .05, y0 + .15, T.line1); drum(H, cx, cz, a - .30, a - .275, y0 + .10, y0 + .15, T.white1); i == 0 and drum(H, cx, cz, a, a + .20, y0 - .05, y0, T.gold1)
        for k in range(12): t = k * TAU_ / 12; R.lamp('area', at=(cx + (a - .16) * math.sin(t), y0 + .19, cz + (a - .16) * math.cos(t)), to=(-.4 * math.sin(t), 1, -.4 * math.cos(t)), power=power, size=(a * .5, .05), color=color)
    a = r - steps * .85 + .45; top = y + steps * rise; X = Z = None
    H.shape_(cx - a, top - .05, cz - a, cx + a, top, cz + a, T.leafgold, lambda X, Y, Z: (np.hypot(X - cx, Z - cz) < a) & (np.hypot(X - cx, Z - cz) > .6) & ((np.abs(np.mod(np.arctan2(X - cx, Z - cz) / TAU_ * 16, 1) - .5) < .18) | (np.abs(np.hypot(X - cx, Z - cz) - a + .06) < .05) | (np.abs(np.hypot(X - cx, Z - cz) - a * .62) < .03))); drum(H, cx, cz, 0, .65, top - .10, top, T.leafgold); return top


NEON = dict(aqua=0x4af4ea, coral=0xff6a52, pink=0xff5ab4, gold=0xffc04a, green=0x5cf08a, blue=0x5a8cff, ivory=0xfff0d0)
def neon(H, T, w, u, v, lines, k=1.0, d=3, plate=None):
    """a drawing in tubes of light on a wall: [(colour, [(x, y), …])] in metres about u, v; plate: a dark board behind"""
    T.tubes = getattr(T, 'tubes', None) or {n: H.look([c], rough=.4, glow=2.0, vary=.02, grain=1, wins=1) for n, c in NEON.items()}; a, b = q_(u), q_(v)
    if plate: p, q = q_(plate[0] / 2), q_(plate[1] / 2); w.cells(a - p, b - q, 0, a + p, b + q, 1, T.ebony1); w.frame(a - p, b - q, a + p, b + q, 1, 2, T.gold1)
    for c, pts in lines:
        P = np.array(pts, float) * k / CELL; lo = np.floor(P.min(0)).astype(int) - 2; n = np.ceil(P.max(0)).astype(int) + 3 - lo; m = orn.curve(P - lo, n[0], n[1], 1.3); B = np.zeros((n[0], n[1], 1), np.uint16); B[m, 0] = T.tubes[c].ids()[0]; w.stamp(B, a + lo[0], b + lo[1], d); g = np.argwhere(m)[::23]
        for x, y in g: w.cells(a + lo[0] + x, b + lo[1] + y, 1 if plate else 0, a + lo[0] + x + 1, b + lo[1] + y + 1, d, T.ebony1)


def arc(cx, cy, rx, ry, a, b, n=24): return [(cx + rx * math.cos(math.radians(t)), cy + ry * math.sin(math.radians(t))) for t in np.linspace(a, b, n)]
SIGNS = dict(
    wave=[('aqua', [(x, .12 * math.sin(x * 9) + .10) for x in np.linspace(-.9, .9, 50)]), ('blue', [(x, .12 * math.sin(x * 9 + .5) - .14) for x in np.linspace(-.8, .8, 50)]), ('gold', arc(0, .30, .26, .26, 10, 170))],
    flamingo=[('pink', [(-.05, -.02), (-.24, .02), (-.34, -.08), (-.20, -.18), (.04, -.14), (.14, -.02), (.06, .10), (-.02, .22), (.04, .36), (.16, .38), (.20, .28)]), ('coral', [(-.08, -.18), (-.06, -.42), (-.10, -.60)]), ('coral', [(.0, -.16), (.10, -.36), (-.02, -.42)]), ('ivory', [(.20, .28), (.16, .20)])],
    palm=[('gold', [(0, -.60), (.05, -.2), (.02, .16)]), *[('green', [(.02, .16), (.02 + x * .5, .16 + y), (.02 + x, .16 + y - .22)]) for x, y in ((-.46, .16), (.46, .16), (-.30, .32), (.30, .32), (-.40, -.02), (.42, -.02))]],
    shell=[('coral', arc(0, -.10, .42, .46, 15, 165) + [(-.10, -.22), (.10, -.22), arc(0, -.10, .42, .46, 15, 165)[0]]), *[('gold', [(0, -.18), (.36 * math.cos(math.radians(t)), -.10 + .38 * math.sin(math.radians(t)))]) for t in (50, 75, 105, 130)]],
    cocktail=[('aqua', [(-.30, .30), (.30, .30), (0, -.04), (-.30, .30)]), ('aqua', [(0, -.04), (0, -.42)]), ('aqua', [(-.18, -.42), (.18, -.42)]), ('green', arc(.06, .22, .07, .07, 0, 360)), ('coral', [(.02, .10), (.26, .52)]), ('gold', arc(-.20, .40, .13, .13, -60, 200))],
    bolt=[('gold', [(.10, .50), (-.20, -.02), (.02, -.02), (-.10, -.50), (.22, .08), (.0, .08), (.10, .50)]), ('coral', arc(0, 0, .52, .62, 0, 360, 48))],
    dice=[('ivory', [(-.42, -.34), (-.02, -.34), (-.02, .06), (-.42, .06), (-.42, -.34)]), ('coral', [(.06, -.10), (.38, -.26), (.54, .06), (.22, .22), (.06, -.10)]), *[('gold', arc(x, y, .025, .025, 0, 360, 8)) for x, y in ((-.32, -.24), (-.22, -.14), (-.12, -.04), (.22, -.08), (.38, .04))]])


def past(x, z, half, near=.6):
    """the rule (`hide`) for what stands across the way at x, z: gone as a whole once the guest is north of it, for then it is between him and the eye"""
    return f'x>{x - half - 1.2:.2f}&x<{x + half + 1.2:.2f}&z>{z:.2f}&g<{z - near:.2f}'


def neonarch(R, T, x, z, w, text, y=2.75, back=None):
    """an arch of light over an aisle: two bamboo posts with rings of gold, a double bow, the words in its middle. Once the guest has gone through it is not drawn: it would hang before the lens"""
    H = R.hall; gone = past(x, z, w / 2, .5); name = f'arch{z:.0f}'
    for s in (-1, 1):
        with H.group(f'{name}_{s + 1}', cut=1, gives=1):
            c = x + s * w / 2; H.box(c - .30, 0, z - .30, c + .30, .15, z + .30, T.black1); H.box(c - .275, .15, z - .275, c + .275, .175, z + .275, T.gold1); H.box(c - .25, .175, z - .25, c + .25, .55, z + .25, T.mahogany1); H.box(c - .275, .55, z - .275, c + .275, .60, z + .275, T.gold1)
            for i in range(6): e = .36 if y < 2.77 else (y - .6) / 6; a = .6 + i * e; drum(H, c, z, 0, .125, a, a + e, T.palm1); drum(H, c, z, 0, .15, a + e - .05, a + e, T.gold1)
            H.box(c - .175, y, z - .175, c + .175, y + .05, z + .175, T.gold1); H.box(c - .125, y + .05, z - .125, c + .125, y + .20, z + .125, T.mahogany1)
    with H.group(name, cut=0, light=0, hide=gone):
        T.tubes = getattr(T, 'tubes', None) or {n: H.look([c], rough=.4, glow=2.0, vary=.02, grain=1, wins=1) for n, c in NEON.items()}; h = w / 2
        for k, (dr, tone) in enumerate(((0, 'aqua'), (.13, 'coral'), (.26, 'aqua'))): t = np.linspace(0, math.pi, 1400); dots(H, np.stack([x + (h - dr) * np.cos(t), y + .15 + (1.05 - dr) * np.sin(t), np.full(t.shape, z)], 1), T.tubes[tone], 2)
        t = np.linspace(0, math.pi, 1400); [dots(H, np.stack([x + (h + .06) * np.cos(t), y + .15 + 1.11 * np.sin(t), np.full(t.shape, z + e)], 1), T.gold, 2) for e in (-.05, 0, .05)]
        for s in (-1, 1): H.box(x + s * h * .45 - .0125, y + .9, z, x + s * h * .45 + .0125, y + 1.1, z + .025, T.gold1)
    with H.group(name, cut=0, light=0, hide=gone): sign(R, T, text, x, y + .62, z, 0, w * .62, .56 if getattr(R, 'bold', None) else .48, T.teal1, .37 if getattr(R, 'bold', None) else .30, .12, tone=(1., .42, .32), lamp_=.5, back=back, hide=gone)
    for s in (-1, 1): R.lamp('area', at=(x, y + .4, z + s * .5), to=(0, -.8, s * .4), power=2.6, size=(w * .8, .3), color=(.6, 1, .92))


def tiki(R, T, x, z, r=1.65, h=1.10):
    """a round bar under a roof of palm thatch: counter of teak and shell, four carved posts, bottles on the ring over the barmaid"""
    H = R.hall; teak = T.mahogany1; straw = [H.look([c], rough=.9, vary=.10, coat=0, grain=1) for c in (0xc39a5c, 0xb08546, 0xd4b176, 0x97703c)]; i = r - .50
    with H.group('counter', cut=1):
        drum(H, x, z, i, r - .05, 0, .10, T.black1); drum(H, x, z, i + .15, r - .10, .10, h - .10, teak); drum(H, x, z, i + .15, r - .075, .10, .125, T.line1); drum(H, x, z, i - .05, r + .05, h - .10, h - .075, T.line1); drum(H, x, z, i - .05, r + .10, h - .075, h, T.black1); n = 24
        for k in range(n):
            a = k * TAU_ / n; dots(H, [(x + (r - .09) * math.sin(a), y, z + (r - .09) * math.cos(a)) for y in np.arange(.14, h - .11, .02)], T.line1); b = a + TAU_ / n / 2; s = [(p, q) for p in np.arange(-.14, .141, .0125) for q in np.arange(-.20, .201, .0125)]; F = carpets.shell(np.array([p for p, _ in s]) / CELL, np.array([-q for _, q in s]) / CELL, 5.0, 5); H.now = 'shells'; H.fields.setdefault('shells', {}).update(cut=1, mirror=0); dots(H, [(x + (r - .085) * math.sin(b) + p * math.cos(b), .55 + q, z + (r - .085) * math.cos(b) - p * math.sin(b)) for (p, q), f in zip(s, F) if f], T.line1); H.now = 'counter'
        dots(H, [(x + (r + .06) * math.sin(a), .25, z + (r + .06) * math.cos(a)) for a in np.linspace(0, TAU_, 900)], T.brass1); drum(H, x, z, i - .08, i + .16, .78, .80, teak)
    with H.group('hut', cut=1, gives=1):
        for k in range(4):
            a = math.radians(45 + 90 * k); c, e = x + (r - .28) * math.sin(a), z + (r - .28) * math.cos(a); drum(H, c, e, 0, .075, h, 2.75, teak); [drum(H, c, e, 0, .10, y, y + .05, T.gold1) for y in (h, 1.75, 2.45)]
        drum(H, x, z, r - .55, r - .10, 2.30, 2.35, teak); drum(H, x, z, r - .10, r - .075, 2.30, 2.40, T.gold1); g = np.random.default_rng(5); bott = [H.look([c], rough=.1, glow=.6, vary=.02, grain=1) for c in (0xd9822b, 0x3f9a5a, 0xc23a3a, 0x3a86b4, 0xe8c25a, 0xd8d0c0)]
        for k in range(44): a = k * TAU_ / 44; c, e = x + (r - .32) * math.sin(a), z + (r - .32) * math.cos(a); q = .05 * int(g.integers(3, 6)); H.box(c - .025, 2.35, e - .025, c + .025, 2.35 + q, e + .025, bott[int(g.integers(6))]); H.box(c - .0125, 2.35 + q, e - .0125, c + .0125, 2.40 + q, e + .0125, T.gold1)
        for k in range(3):      # an open roof: a collar of thatch in three rings, each covering the next, uneven at the hem; the middle stays open so that the hall is seen through it
            a = r + .20 - k * .15; y = 2.70 + k * .10
            for n, look in enumerate(straw):      # strands run outwards and down, every one ends where it likes
                def leaf(X, Y, Z, n=n, a=a, y=y, k=k): t = np.floor(np.arctan2(X - x, Z - z) * a / .05).astype(int); d = np.hypot(X - x, Z - z) + (Y - y) * 1.1; return (np.floor(dice(t, 0, k, 7) * 4) == n) & (d < a) & (d > a - .27 + (Y - y) * .6) & ((Y > y) | (d > a - .09) & (Y > y - .025 * np.floor(dice(t, 1, k, 3) * 5)))
                H.shape_(x - a - .1, y - .10, z - a - .1, x + a + .1, y + .125, z + a + .1, look, leaf)
        drum(H, x, z, r - .38, r - .30, 3.0, 3.05, T.gold1)
        for k in range(16): a = k * TAU_ / 16; H.box(x + (r + .02) * math.sin(a) - .025, 2.56, z + (r + .02) * math.cos(a) - .025, x + (r + .02) * math.sin(a) + .025, 2.62, z + (r + .02) * math.cos(a) + .025, T.bulb1)
    R.lamp('area', at=(x, 2.26, z), power=4, size=(2.0, 2.0), color=GLOW); [R.lamp('area', at=(x + (r + .3) * math.sin(a), 2.5, z + (r + .3) * math.cos(a)), to=(.3 * math.sin(a), -1, .3 * math.cos(a)), power=1.2, size=(1.6, .1), color=COVE) for a in np.arange(8) * TAU_ / 8]


def wheelstand(R, T, x, z, name, y, s=1.0, r=0, turns=14, w=2.6, foot=.5, sign_=None):
    """a wheel of fortune on its stand; the game turns it"""
    H = R.hall; R_ = (1.25 if name == 'mega_wheel' else .75) * s; f = 1
    H.box(x - w / 2, 0, z - foot, x + w / 2, .15, z + foot, T.black1); H.box(x - w / 2 - .025, .15, z - foot - .025, x + w / 2 + .025, .175, z + foot + .025, T.gold1); H.box(x - w / 2 + .1, .175, z - foot + .1, x + w / 2 - .1, .30, z + foot - .1, T.burgundy1); H.box(x - .20, .30, z - .30, x + .20, y + .15, z - .10, T.mahogany1); H.box(x - .225, y - R_ * .4, z - .325, x + .225, y - R_ * .4 + .05, z - .075, T.gold1); H.box(x - .06, y - .06, z - .10, x + .06, y + .06, z + .05, T.gold1)
    for e in (-1, 1): H.box(x + e * R_ * .62 - .10, .30, z - .30, x + e * R_ * .62 + .10, y - R_ * .55, z - .15, T.mahogany1); H.box(x + e * R_ * .62 - .125, .30, z - .325, x + e * R_ * .62 + .125, .36, z - .125, T.gold1)
    H.box(x - .05, y + R_ - .02, z - .15, x + .05, y + R_ + .20, z + .10, T.gold1); H.box(x - .025, y + R_ - .10, z + .075, x + .025, y + R_ + .05, z + .10, T.red_pile1); put(R, name, (x, z + .04, r, s, y), cut=1, roll=turns)
    R.lamp('area', at=(x, y, z + .35), to=(0, -.35, 1), power=2.2 * s, size=(R_ * 1.6, R_ * 1.2), color=(1, .72, .5)); [R.lamp('spot', at=(x + e * 1.1, y + R_ + .95, z + 1.6), to=(-e * .45, -.75, -1), power=16 * s, angle=60, blend=.8, radius=.06, color=WARM) for e in (-1, 1)]
