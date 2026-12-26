"""Building with cubes: a room is one grid of cells of 2.5 cm, drawn into in metres of the walk (x east, y up, z south).

    H = Hall((x0, y0, z0), (x1, y1, z1))            the box that holds everything: solid rock that is never drawn
    H.carve((x0, y0, z0), (x1, y1, z1), ivory)      a room in it, its walls, floor and ceiling two cubes thick; carve all rooms before anything is built in them
    ivory = H.look([0xefe9dc], rough=.75)           one colour; several with a pattern: H.look([...], veins(...))
    H.box(x0, y0, z0, x1, y1, z1, ivory)            None takes away again
    w = H.wall(x, y, z, facing)                     a wall's own axes: u to the right as one looks at it, v up, d out of it
    w.box(u0, v0, d0, u1, v1, d1, look); w.stamp(relief(ART, {...}), u, v, d)
    with H.group('gallery', hide='z<3'): …          what is drawn in here becomes a part of its own, with these fields

Cubes are 5 cm (grain 2) unless a look says grain=1: such shapes must begin and end on whole 5 cm. Whatever is drawn later wins.
"""
import contextlib, math
import numpy as np
from voxfile import BEYOND, Palette

CELL = .025


# ── what a surface looks like ──
class Look:
    """tones and a pattern: field(i, j, k) of cubes -> number of the tone"""
    def __init__(self, hall, tones, field=None, mix=1, **stuff): self.hall = hall; self.tones = tones; self.field = field; self.grain = stuff.setdefault('grain', 2); self.stuff = hall.P.stuff(mix, **stuff); self.made = {}
    def stuff_of(self, k): return self.hall.P.stuffs[self.stuff].get(k)
    def ids(self):
        g = self.hall.now
        if g not in self.made: self.made[g] = np.array([self.hall.P.tone(t, self.stuff, g) for t in self.tones], np.uint16)
        return self.made[g]
    def at(self, i, j, k):
        """cells (arrays that go together) -> ids"""
        t = self.ids()
        if self.field is None or len(t) == 1: return np.broadcast_to(t[0], np.broadcast(i, j, k).shape)
        g = self.grain; return t[np.clip(self.field(i // g, j // g, k // g), 0, len(t) - 1).astype(int)]


def dice(i, j, k, seed=0):
    """0..1 for whole numbers, always the same"""
    n = (np.asarray(i, np.int64) * 73856093) ^ (np.asarray(j, np.int64) * 19349663) ^ (np.asarray(k, np.int64) * 83492791) ^ (seed * 2654435761); n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.


def noise(x, y, z, seed=0):
    """soft noise -1..1, one lump a unit"""
    i, j, k = (np.floor(a).astype(np.int64) for a in (x, y, z)); f, g, h = (a - b for a, b in ((x, i), (y, j), (z, k))); f, g, h = (t * t * (3 - 2 * t) for t in (f, g, h)); out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + dice(i + a, j + b, k + c, seed) * (f if a else 1 - f) * (g if b else 1 - g) * (h if c else 1 - h)
    return out * 2 - 1


def veins(size=26, wide=.05, seed=1, clouds=3, slab=None):
    """polished stone: `clouds` tones in soft clouds, the tone after them for veins (wide=0: none). size: cubes from vein to vein; slab: cubes a slab, each with its own piece of the stone and its own shade"""
    def field(i, j, k):
        i, j, k = np.broadcast_arrays(i, j, k); lift = 0
        if slab: a, b, c = i // slab, j // slab, k // slab; n = dice(a, b * 0, c, seed + 5); lift = (n - .5) * .9; i = i + np.rint(n * 997).astype(int); k = k + np.rint(dice(a, b * 0, c, seed + 6) * 991).astype(int)
        s = 1. / size; x, y, z = i * s, j * s, k * s; wx = noise(x * 1.7, y * 1.7, z * 1.7, seed + 1) * .55 + noise(x * 4.1, y * 4.1, z * 4.1, seed + 2) * .16; n = noise(x + wx, y + wx * .7, z - wx, seed); m = noise(x * .8 - 7 + wx, y * .8, z * .8 + 3, seed + 3)
        t = np.floor(np.clip(.5 + .62 * m + lift * .5, 0, .999) * clouds); return np.where(np.abs(n) < wide * (.35 + .9 * np.clip(m + .5, 0, 1)), clouds, t) if wide else t
    return field


def speck(shares, seed=1, size=0):
    """tones strewn by their shares; size > 0: in lumps of so many cubes"""
    edge = np.cumsum(shares)[:-1] / sum(shares)
    def field(i, j, k): n = dice(i, j, k, seed) if not size else np.clip(.5 + .75 * noise(i / size, j / size, k / size, seed), 0, 1); return np.searchsorted(edge, n)
    return field


# ── small drawings ──
def relief(art, key, deep=None):
    """rows of letters from the top -> block [u][v][d] of ids. key: letter -> (look, cells out) or look; ' ' and '.' stay empty. deep: cells the thickest letter needs"""
    rows = [r for r in (art.strip('\n').split('\n') if isinstance(art, str) else art)]; w = max(len(r) for r in rows); key = {c: (v if isinstance(v, tuple) else (v, 1)) for c, v in key.items()}; out = np.zeros((w, len(rows), deep or max(d for _, d in key.values())), np.uint16)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in key: q, d = key[c]; out[x, len(rows) - 1 - y, :d] = q.ids()[(x + y) % len(q.tones)] if q is not None else 0
    return out


def mirrored(art):
    """the left half of a drawing with its middle column at the end -> the whole"""
    rows = art.strip('\n').split('\n'); w = max(map(len, rows)); rows = [r.ljust(w) for r in rows]; return [r + r[-2::-1] for r in rows]


def line(block, a, b, id_, thick=1, d=slice(0, 1)):
    """a straight bar in a block [u][v][d] from cell a to cell b, with no corner-to-corner steps"""
    (x0, y0), (x1, y1) = a, b; n = max(abs(x1 - x0), abs(y1 - y0)); last = None
    for s in range(n + 1):
        x = x0 + int(math.floor((x1 - x0) * s / max(n, 1) + .5)); y = y0 + int(math.floor((y1 - y0) * s / max(n, 1) + .5))
        for p in ([(last[0], y)] if last and last[0] != x and last[1] != y else []) + [(x, y)]: block[p[0]:p[0] + thick, p[1]:p[1] + thick, d] = id_
        last = (x, y)


def votes(P, need=4):
    """for halved(): how many of its 8 cells a cube of each id must fill, and how much one of its cells counts. A stuff with `wins` (gilt lines one cell wide) keeps its large cube from a single cell on, or the line would come out as crumbs"""
    n = len(P.ids); s = [P.stuffs[P.tones[t][3]] for t, _ in P.ids[1:]]; a = np.full(65536, need, np.uint8); b = np.ones(65536); wins = np.array([bool(k.get('wins')) for k in s]); a[1:n][wins] = 1; b[1:n] = np.where(wins, 1000., [5. if k['glow'] else 1. for k in s]); return a, b


def halved(b, need, first=None):
    """cells, with one more all round, as cubes twice as large. A cube stands where at least need[id] of its 8 cells are full, and takes the tone that shows most (first: how much more one id counts than another)"""
    e = b == 0; bare = e[:-2, 1:-1, 1:-1] | e[2:, 1:-1, 1:-1] | e[1:-1, :-2, 1:-1] | e[1:-1, 2:, 1:-1] | e[1:-1, 1:-1, :-2] | e[1:-1, 1:-1, 2:]; b = b[1:-1, 1:-1, 1:-1]; n = [k // 2 for k in b.shape]; eight = lambda a: a.reshape(n[0], 2, n[1], 2, n[2], 2).transpose(0, 2, 4, 1, 3, 5).reshape(*n, 8)
    c = eight(b); full = (c != 0).sum(-1); ids = np.where(c == 0, BEYOND, c).min(-1); bare = eight(bare & (b != 0)); some = bare.any(-1); C = c[some]; w = np.where(C == 0, 0, np.where(C == BEYOND, .1, 1 + 9. * bare[some])) * (1 if first is None else first[C])
    ids[some] = C[np.arange(len(C)), np.stack([(w * (C == C[:, k:k + 1])).sum(1) * (C[:, k] != 0) for k in range(8)], 1).argmax(1)] if len(C) else ids[some]; return np.where((full > 0) & (full >= need[ids]), ids, 0).astype(np.uint16)


class Hall:
    def __init__(self, lo, hi, cell=CELL):
        self.P = Palette(); self.cell = cell; self.lo = np.rint(np.array(lo) / cell).astype(int); self.shape = tuple(int(n) for n in np.rint(np.array(hi) / cell).astype(int) - self.lo); self.at = self.lo * cell; self.grid = np.full(self.shape, BEYOND, np.uint16); self.now = ''; self.fields = {'': {}}
        assert not (self.lo % 2).any(), 'the corner of the box must lie on whole 5 cm'

    def look(self, tones, field=None, mix=1, **stuff): return Look(self, tones, field, mix, **stuff)
    def c(self, v, a): return int(math.floor(v / self.cell + .5 + 1e-7)) - int(self.lo[a])

    @contextlib.contextmanager
    def group(self, name, **fields):
        """parts can be left out (hide, when, fine), thinned out (cut), burn with a group of lamps (lamp), have their light in coarser dots (light: cells a dot)"""
        old = self.now; self.now = name; self.fields.setdefault(name, {}).update(fields)
        try: yield self
        finally: self.now = old

    def cells(self, i0, j0, k0, i1, j1, k1, look, only=None):
        """a box of cells. only: 'empty', 'full' or 'rock' ones, or a mask of its shape"""
        i0, i1 = sorted((i0, i1)); j0, j1 = sorted((j0, j1)); k0, k1 = sorted((k0, k1)); i0, j0, k0 = max(i0, 0), max(j0, 0), max(k0, 0); i1, j1, k1 = min(i1, self.shape[0]), min(j1, self.shape[1]), min(k1, self.shape[2])
        if i0 >= i1 or j0 >= j1 or k0 >= k1: return
        g = self.grid[i0:i1, j0:j1, k0:k1]
        if look is None: v = 0
        elif look is BEYOND: v = BEYOND
        elif look.field is None: v = look.ids()[0]
        else:      # one look at each cube, then as many cells as it has
            G = look.grain; lo = [(a + int(b)) // G for a, b in zip((i0, j0, k0), self.lo)]; hi = [(a - 1 + int(b)) // G + 1 for a, b in zip((i1, j1, k1), self.lo)]; I, J, K = np.ix_(*[np.arange(a, b) for a, b in zip(lo, hi)]); v = look.at(I * G, J * G, K * G)
            if G > 1: v = v[np.ix_(*[(np.arange(a, b) + int(c)) // G - d for a, b, c, d in zip((i0, j0, k0), (i1, j1, k1), self.lo, lo)])]
        if only is None: g[...] = v
        else: m = {'empty': lambda: g == 0, 'full': lambda: g != 0, 'rock': lambda: g == BEYOND}[only]() if isinstance(only, str) else only; g[m] = np.broadcast_to(v, g.shape)[m]

    def box(self, x0, y0, z0, x1, y1, z1, look, only=None): self.cells(self.c(x0, 0), self.c(y0, 1), self.c(z0, 2), self.c(x1, 0), self.c(y1, 1), self.c(z1, 2), look, only)

    def carve(self, a, b, look, thick=.1, floor=None):
        """hollows a room out of the rock and gives it a skin; where it meets one that is there already the two become one"""
        x0, y0, z0 = a; x1, y1, z1 = b; t = thick; g = lambda e: tuple(slice(max(0, self.c(p - e, i)), self.c(q + e, i)) for i, (p, q) in enumerate(zip(a, b))); s = self.grid[g(t)]; s[s == BEYOND] = look.ids()[0]; self.grid[g(0)] = 0; floor and self.box(x0 - t, y0 - t, z0 - t, x1 + t, y0, z1 + t, floor, 'full')

    def blunt(self, x0, y0, z0, x1, y1, z1):
        """cuts what stands in a box again in whole cubes of 5 cm: for ornament that is only seen from afar"""
        lo = [max(1, self.c(v, i)) // 2 * 2 for i, v in enumerate((x0, y0, z0))]; hi = [min(self.shape[i] - 1, self.c(v, i) + 1) // 2 * 2 for i, v in enumerate((x1, y1, z1))]; lo = [max(v, 2) for v in lo]; at = tuple(slice(a, b) for a, b in zip(lo, hi))
        P = self.P; need, first = votes(P); first[first == 5.] = 1; small = halved(self.grid[tuple(slice(a - 1, b + 1) for a, b in zip(lo, hi))], need, first)
        for k in np.unique(small):
            if k in (0, BEYOND): continue
            t, g = P.ids[k]; r, gr, b, st = P.tones[t]; stuff = P.stuffs[st]
            if stuff['grain'] == 1: small[small == k] = P.tone((r, gr, b), P.stuff(P.mix[st + 1], **{**stuff, 'grain': 2}), P.groups[g])
        self.grid[at] = small.repeat(2, 0).repeat(2, 1).repeat(2, 2)

    def shape_(self, x0, y0, z0, x1, y1, z1, look, inside):
        """what of a box lies inside: inside(x, y, z) of the middles of its cubes, in metres"""
        a = [min(self.c(p, i), self.c(q, i)) for i, (p, q) in enumerate(((x0, x1), (y0, y1), (z0, z1)))]; b = [max(self.c(p, i), self.c(q, i)) for i, (p, q) in enumerate(((x0, x1), (y0, y1), (z0, z1)))]; a = np.maximum(a, 0); b = np.minimum(b, self.shape); g = look.grain if look is not None and look is not BEYOND else 1
        X, Y, Z = np.ix_(*[((np.arange(a[i], b[i]) + self.lo[i]) // g + .5) * g * self.cell for i in range(3)]); m = np.broadcast_to(inside(X, Y, Z), tuple(b - a)); self.cells(*a, *b, look, m)

    def stamp(self, block, i, j, k, over=True):
        """a block of ids, its corner at a cell; empty cells of it leave what is there"""
        a = np.maximum((i, j, k), 0); b = np.minimum(np.array((i, j, k)) + block.shape, self.shape)
        if (a >= b).any(): return
        s = block[tuple(slice(p - q, r - q) for p, q, r in zip(a, (i, j, k), b))]; g = self.grid[tuple(slice(p, q) for p, q in zip(a, b))]; m = s != 0 if over else (s != 0) & (g == 0); g[m] = np.where(s[m] == BEYOND + 0, BEYOND, s[m])

    def ring(self, q, y0, y1, a, look, b=0, only=None):
        """a strip round the inside of a rectangle on the plan q = (x0, z0, x1, z1), from b to a metres in from its edge (less than nothing: outside it)"""
        x0, z0, x1, z1 = q; lo, hi = min(a, b), max(a, b)
        self.box(x0 + lo, y0, z0 + lo, x1 - lo, y1, z0 + hi, look, only); self.box(x0 + lo, y0, z1 - hi, x1 - lo, y1, z1 - lo, look, only); self.box(x0 + lo, y0, z0 + hi, x0 + hi, y1, z1 - hi, look, only); self.box(x1 - hi, y0, z0 + hi, x1 - lo, y1, z1 - hi, look, only)

    def steps(self, q, y, rows, sides='nsew'):
        """a moulding round the inside of a rectangle: rows of (lower, upper, how far out, look) in cells, heights from y"""
        x0, z0, x1, z1 = q; e = self.cell
        for v0, v1, d, look in rows:
            a = d * e; Y0, Y1 = y + v0 * e, y + v1 * e; s = 1 if a >= 0 else -1
            if 'n' in sides: self.box(x0 if 'w' in sides or a > 0 else x0 + a, Y0, z0, x1, Y1, z0 + a, look)
            if 's' in sides: self.box(x0, Y0, z1 - a, x1, Y1, z1, look)
            if 'w' in sides: self.box(x0, Y0, z0, x0 + a, Y1, z1, look)
            if 'e' in sides: self.box(x1 - a, Y0, z0, x1, Y1, z1, look)

    def wall(self, x, y, z, facing): return Wall(self, x, y, z, facing)

    def walls(self, q, y=0, into=0):
        """the four walls of a rectangle, seen from inside, `into` metres in: (wall, length) for north, west, east, south; u from 0"""
        x0, z0, x1, z1 = q; e = into; return dict(n=(self.wall(x0 + e, y, z0 + e, 0), x1 - x0 - 2 * e), w=(self.wall(x0 + e, y, z1 - e, 90), z1 - z0 - 2 * e), e=(self.wall(x1 - e, y, z0 + e, -90), z1 - z0 - 2 * e), s=(self.wall(x1 - e, y, z1 - e, 180), x1 - x0 - 2 * e))

    def faces(self, q, y=0, out=0):
        """the four sides of a block, seen from outside"""
        x0, z0, x1, z1 = q; e = out; return dict(s=(self.wall(x0 - e, y, z1 + e, 0), x1 - x0 + 2 * e), e=(self.wall(x1 + e, y, z1 + e, 90), z1 - z0 + 2 * e), n=(self.wall(x1 + e, y, z0 - e, 180), x1 - x0 + 2 * e), w=(self.wall(x0 - e, y, z0 - e, -90), z1 - z0 + 2 * e))


class Wall:
    """u to the right as one looks at it, v up, d towards the looker; facing: 0 south, 90 east, 180 north, -90 west"""
    def __init__(self, hall, x, y, z, facing): self.h = hall; self.o = np.array([hall.c(x, 0), hall.c(y, 1), hall.c(z, 2)]); self.r = facing % 360; a = {0: ((1, 0), (0, 1)), 90: ((0, -1), (1, 0)), 180: ((-1, 0), (0, -1)), 270: ((0, 1), (-1, 0))}[self.r]; self.U = np.array([a[0][0], 0, a[0][1]]); self.N = np.array([a[1][0], 0, a[1][1]])
    def cell(self, u, v, d): return self.o + self.U * u + self.N * d + np.array([0, v, 0])
    def cells(self, u0, v0, d0, u1, v1, d1, look, only=None): a, b = self.cell(u0, v0, d0), self.cell(u1, v1, d1); self.h.cells(*a, *b, look, only)
    def box(self, u0, v0, d0, u1, v1, d1, look, only=None): q = lambda m: int(math.floor(m / self.h.cell + .5 + 1e-7)); self.cells(q(u0), q(v0), q(d0), q(u1), q(v1), q(d1), look, only)
    def turned(self, block): return {0: lambda b: b, 90: lambda b: b.transpose(2, 1, 0)[:, :, ::-1], 180: lambda b: b[::-1, :, ::-1], 270: lambda b: b.transpose(2, 1, 0)[::-1]}[self.r](block)
    def stamp(self, block, u, v, d, over=True):
        """block [u][v][d] with its lower left back corner at cells u, v, d"""
        a, b = self.cell(u, v, d), self.cell(u + block.shape[0], v + block.shape[1], d + block.shape[2]); self.h.stamp(self.turned(block), *np.minimum(a, b), over)

    def frame(self, u0, v0, u1, v1, wide, deep, look, d=0):
        """a frame of `wide` cells lying on the wall, `deep` cells thick; sizes in cells"""
        for q in ((u0, v0, u1, v0 + wide), (u0, v1 - wide, u1, v1), (u0, v0 + wide, u0 + wide, v1 - wide), (u1 - wide, v0 + wide, u1, v1 - wide)): self.cells(q[0], q[1], d, q[2], q[3], d + deep, look)

    def panel(self, u0, v0, u1, v1, rows, d=0):
        """nested frames from outside inwards: rows of (width, thickness, look) in cells; the last may be (None, thickness, look) for the field"""
        for wide, deep, look in rows:
            if u1 <= u0 or v1 <= v0: return
            if wide is None: self.cells(u0, v0, d, u1, v1, d + deep, look) if deep else self.cells(u0, v0, d - 1, u1, v1, d, look, 'full'); return
            if deep: self.frame(u0, v0, u1, v1, wide, deep, look, d)
            u0 += wide; v0 += wide; u1 -= wide; v1 -= wide

    def band(self, tile, u0, u1, v, d, ends=None):
        """a drawing repeated between two places, as often as it fits, the rest shared by both ends (filled with block `ends` cut to length)"""
        w = tile.shape[0]; n = (u1 - u0) // w; rest = u1 - u0 - n * w; a = u0 + rest // 2
        for i in range(n): self.stamp(tile, a + i * w, v, d)
        if ends is not None: rest // 2 and self.stamp(ends[:rest // 2], u0, v, d); (rest - rest // 2) and self.stamp(ends[:rest - rest // 2], a + n * w, v, d)
