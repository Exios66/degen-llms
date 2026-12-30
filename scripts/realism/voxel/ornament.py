"""Drawings for cubes: curves, leaves, scrolls, keys, stars and carpets, as masks or numbers of tones on a grid. No Blender, no room."""
import math
import numpy as np


def mids(w, h): return np.meshgrid(np.arange(w) + .5, np.arange(h) + .5, indexing='ij')


def near(points, w, h):
    """distance of every cell's middle to a line through points -> [w][h], and how far along the line (0..1) the nearest place lies"""
    X, Y = mids(w, h); P = np.asarray(points, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; best = np.full((w, h), 1e9); at = np.zeros((w, h))
    for (a, b), l0, l1 in zip(zip(P, P[1:]), L, L[1:]):
        d = b - a; t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / max(d @ d, 1e-9), 0, 1); q = np.hypot(X - a[0] - t * d[0], Y - a[1] - t * d[1]); m = q < best; best[m] = q[m]; at[m] = ((l0 + t * (l1 - l0)) / max(L[-1], 1e-9))[m]
    return best, at


def curve(points, w, h, thick=1.0, end=None):
    """mask of a line `thick` cells wide, `end` wide at its end"""
    d, t = near(points, w, h); return d <= (thick + ((thick if end is None else end) - thick) * t) / 2 + .15


def inside(points, x, y):
    """which places lie in a polygon"""
    P = np.asarray(points, float); out = np.zeros(np.broadcast(x, y).shape, bool)
    for (a, b), (c, d) in zip(P, np.roll(P, -1, 0)): m = (b > y) != (d > y); out ^= m & (x < (c - a) * (y - b) / np.where(d == b, 1e-12, d - b) + a)
    return out


def scroll(w=56, h=16):
    """one wave of a leafy scroll, open at both ends so that it runs on -> heights 0..3 [w][h]: ground, leaves, stem, knots"""
    out = np.zeros((w, h), int); c = h / 2; A = h * .22; wide = np.zeros((3 * w, h), int)
    stem = [(x, c + A * math.sin(2 * math.pi * x / w)) for x in np.linspace(0, 3 * w, 180)]
    for n in range(6):
        s = 1 if n % 2 else -1; x0 = w * (n * .5 + .25); y0 = c - s * h * .02; R = min(h * .40, w * .2)
        turn = [(x0 + R * (1 - t * .78) * math.cos(a0), y0 + s * R * (1 - t * .78) * math.sin(a0)) for t in np.linspace(0, 1, 40) for a0 in (math.pi * (1.0 - 2.7 * t),)]; wide[curve(turn, 3 * w, h, 1.7, 1.2)] = 2; X, Y = mids(3 * w, h); wide[np.hypot(X - turn[-1][0], Y - turn[-1][1]) < 1.6] = 3
        for a, L in ((.15, 5), (-.35, 4.2)): lx, ly = x0 + w * (.20 + a * .2), c + s * h * .30 * (1 if a > 0 else -1); d, t = near([(lx - L * .7, ly - s * 1.2 * np.sign(a)), (lx, ly), (lx + L * .8, ly + s * 1.6 * np.sign(a))], 3 * w, h); wide[(d < 1.35 * np.sin(np.pi * np.clip(t * .9 + .08, 0, 1)) + .25) & (wide == 0)] = 1
    wide[curve(stem, 3 * w, h, 1.3) & (wide == 0)] = 2; return wide[w:2 * w]


def key(n=1):
    """Greek key, one turn 8 wide and 7 high for strokes of one cube -> mask [8 * n][7]"""
    a = ["########", "#.......", "#.#####.", "#.#...#.", "#.###.#.", "#.....#.", "#######."]; a = ["#######.", "#.....#.", "#.###.#.", "#.#...#.", "#.#####.", "#.......", "########"]; return np.tile(np.array([[c == '#' for c in r] for r in a[::-1]]).T, (n, 1))


def rosette(n=9, petals=8):
    """round flower -> heights 0..3 [n][n]"""
    X, Y = mids(n, n); x, y = X - n / 2, Y - n / 2; r = np.hypot(x, y) / (n / 2); a = np.arctan2(y, x); return np.where(r < .3, 3, np.where(r < .55 + .45 * np.abs(np.cos(a * petals / 2)) ** .8, np.where(r < .72, 2, 1), 0))


def leaf(w, h, lobes=4):
    """an acanthus leaf standing up -> how far it comes forward, 0..1 [w][h], 0 where there is none; and a mask of its ribs"""
    X, Y = mids(w, h); s = np.abs(X - w / 2) / (w / 2); t = Y / h; out = np.sin(np.pi * np.minimum(1, .2 + .8 * t) ** .85) ** .6 * (1 - .18 * t); lob = np.abs(np.sin(np.pi * lobes * (t - .10 * s))) ** .55; m = s <= out * (.68 + .34 * lob); fwd = .32 + .16 * np.cos(np.pi * s * .8) + .52 * np.clip((t - .55) / .45, 0, 1) ** 1.6; rib = (s < .9 / w * 1.2) | (np.abs(np.mod(t * lobes - .5 * s + .1, 1) - .5) < .11) & (s > .12) & (s < .78); return np.where(m, fwd, 0), rib & m


def star(x, y, r):
    """the compass: sixteen points in three tiers, on places in metres from its middle -> 0 outside, else 1.. two numbers for each tier (left and right half of a point), 7 for the hub"""
    out = np.zeros(np.broadcast(x, y).shape, int); P = lambda a, q: (q * math.sin(math.radians(a)), q * math.cos(math.radians(a)))
    for tier, (n, off, tip, foot, hub) in reversed(list(enumerate(((4, 0, .97, .17, 45), (4, 45, .78, .165, 45), (8, 22.5, .56, .22, 22.5))))):
        for i in range(n):
            a = off + i * 360 / n
            for sgn in (-1, 1): out[inside([(0, 0), P(a, r * tip), P(a + sgn * hub, r * foot)], x, y)] = 1 + tier * 2 + (sgn > 0)
    out[np.hypot(x, y) < r * .055] = 7; return out


def quarters(w, d, paint):
    """a field of w x d cells, the same in all four quarters: paint(a, b) with the distance of a cell from the edges, counted from the corner (0, 1, …), and x, y from the middle in cells"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); return paint(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j), np.abs(i - (w - 1) / 2), np.abs(j - (d - 1) / 2))


def carpet(w, d):
    """a carpet with a middle star, corner pieces and two borders -> tones 0..6 [w][d]: field, dark, gold, ivory, second colour, light of the field, red"""
    def paint(a, b, x, y):
        e = np.minimum(a, b); along = np.where(a < b, y, x); out = np.zeros(a.shape, int); d1 = x + y * 1.0
        # field: a net of lozenges with a flower in each
        p, q = np.mod(x + y, 16), np.mod(x - y, 16); net = (p < 1) | (q < 1); out[net] = 5; fx, fy = np.mod(x + .5, 16) - 8, np.mod(y + .5, 16) - 8; f = np.abs(fx) + np.abs(fy); f2 = np.abs(np.mod(x + 8.5, 16) - 8) + np.abs(np.mod(y + 8.5, 16) - 8); near_ = np.minimum(f, f2); out[near_ < 3.2] = 4; out[near_ < 1.6] = 2
        # middle: nested lozenges with steps
        m = np.maximum(x / 1.35 + y, np.maximum(x / 1.9, y / 1.25) * 1.0); R = min(w, d) * .30
        for k, c in ((1.16, 2), (1.10, 1), (.96, 4), (.72, 2), (.68, 6), (.44, 3), (.40, 1), (.26, 2), (.14, 6)): out[m < R * k] = c
        petals = (np.abs(x / 1.35 - y) < 1.6) & (m < R * .96) & (m > R * .72); out[petals] = 3; out[((x < 2) | (y < 2)) & (m < R * .96) & (m > R * .72)] = 3
        # corners
        c = (a - 14) + (b - 14); inn = (a >= 14) & (b >= 14)
        for k, v in ((R * .74, 2), (R * .69, 1), (R * .60, 4), (R * .34, 2), (R * .29, 6), (R * .12, 3)): out[inn & (c < k)] = v
        # borders: dark with ivory and gold flowers between two narrow ones
        out[e < 14] = 1; s = np.mod(along + 6, 12) - 6; t = e - 7.5; fl = np.abs(s) + np.abs(t) * 1.15; out[(e < 14) & (fl < 4.6)] = 2; out[(e < 14) & (fl < 3.2)] = 3; out[(e < 14) & (fl < 1.4)] = 6; g = np.abs(np.mod(along, 12) - 6) + np.abs(t); out[(e < 14) & (g < 2.2)] = 4
        out[(e == 12) | (e == 3)] = 2; out[(e == 13)] = 1; out[e < 3] = 4; out[(e < 3) & (np.mod(along, 4) < 2) & (e == 1)] = 3; out[e == 0] = 1; return out
    return quarters(w, d, paint)
