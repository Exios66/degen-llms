"""Bodies out of rounded lumps: a distance field of balls, bars and boxes that flow into each other, skinned with an even net of quads.
For what no lathe and no sweep makes: rocks, stone faces, animals.

    s = Solid((x0, y0, z0), (x1, y1, z1), .04)          the box it lies in, the mesh width
    s.ball((x, y, z), (rx, ry, rz)); s.bar(a, b, ra, rb); s.block(at, half, round); each with k = how softly it joins, cut=True takes it away instead
    geo = s.skin(colour)          colour: a tone or a function (points, normals, hollowness) -> (n, 3)
"""
from classic import *


class Solid:
    def __init__(self, lo, hi, step):
        self.lo = np.array(lo, float); self.step = step; n = np.ceil((np.array(hi, float) - self.lo) / step).astype(int) + 1
        self.p = np.stack(np.meshgrid(*[self.lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1).astype(np.float32); self.d = np.full(tuple(n), 9.0, np.float32)

    def mix(self, d, k=.05, cut=False):
        if cut: h = np.clip(.5 - .5 * (d + self.d) / k, 0, 1); self.d = self.d * (1 - h) - d * h + k * h * (1 - h)
        else: h = np.clip(.5 + .5 * (self.d - d) / k, 0, 1); self.d = self.d * (1 - h) + d * h - k * h * (1 - h)
        return self

    def turned(self, at_, rot):
        q = self.p - np.array(at_, np.float32)
        for ax, deg in zip('zyx', (rot[2], rot[1], rot[0])):
            if deg: a = math.radians(-deg); c, s = math.cos(a), math.sin(a); m = {'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax]; q = q @ np.array(m, np.float32).T
        return q

    def ball(self, at_, r, k=.05, cut=False, rot=(0, 0, 0)):
        q = self.turned(at_, rot); r = np.broadcast_to(np.array(r, np.float32), 3); a = np.sqrt(((q / r) ** 2).sum(-1)); b = np.sqrt(((q / r ** 2) ** 2).sum(-1)) + 1e-6; return self.mix(a * (a - 1) / b, k, cut)

    def bar(self, a, b, ra, rb=None, k=.05, cut=False):
        a, b = np.array(a, np.float32), np.array(b, np.float32); rb = ra if rb is None else rb; ba = b - a; t = np.clip(((self.p - a) @ ba) / max(1e-9, float(ba @ ba)), 0, 1); return self.mix(np.linalg.norm(self.p - a - t[..., None] * ba, axis=-1) - (ra + (rb - ra) * t), k, cut)

    def way(self, pts, r, k=.05, cut=False):
        for i in range(len(pts) - 1): f = lambda j: r if np.ndim(r) == 0 else r[j]; self.bar(pts[i], pts[i + 1], f(i), f(i + 1), k, cut)
        return self

    def block(self, at_, half, r=.03, k=.03, cut=False, rot=(0, 0, 0)):
        q = np.abs(self.turned(at_, rot)) - (np.array(half, np.float32) - r); return self.mix(np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r, k, cut)

    def swell(self, amount, size, seed=1, octaves=3):
        """uneven, as if worn by water"""
        g = np.random.default_rng(seed); n = 0
        for o in range(octaves):
            for _ in range(5): w = g.normal(size=3); w = w / np.linalg.norm(w) * 2 * math.pi / (size / 2 ** o); n = n + np.sin(self.p @ w.astype(np.float32) + g.random() * 6.3 + 1.5 * np.sin(self.p @ (w[[1, 2, 0]] * .6).astype(np.float32) + g.random() * 6)) * .5 ** o
        self.d = self.d + n * amount / 4; return self

    def slab(self, axis, at_, width=.02, deep=.03):
        """a joint: a narrow groove in the skin along the plane axis = at_"""
        w = np.abs(self.p[..., axis] - at_); self.d = np.maximum(self.d, np.minimum(self.d + deep, (width - w) + 0 * w) if False else np.where(w < width, self.d + deep * (1 - w / width), self.d)); return self

    def skin(self, colour=(1, 1, 1), smooth=70, open_=()):
        """open_: sides left without a skin where the body goes on into a wall or the floor, as (axis, coordinate, +1 or -1: what lies beyond goes)"""
        d = self.d; s = d < 0; n = np.array(d.shape); c = np.zeros(tuple(n - 1), int)
        for i in (0, 1):
            for j in (0, 1):
                for k in (0, 1): c += s[i:n[0] - 1 + i, j:n[1] - 1 + j, k:n[2] - 1 + k]
        cell = (c > 0) & (c < 8); ix = np.argwhere(cell); no = np.full(cell.shape, -1); no[cell] = np.arange(len(ix)); acc = np.zeros((len(ix), 3)); cnt = np.zeros(len(ix)); E = [(a, b) for a in range(8) for b in range(8) if a < b and bin(a ^ b).count('1') == 1]; bit = lambda a: np.array([a >> 2 & 1, a >> 1 & 1, a & 1])
        for a, b in E:
            A, B = ix + bit(a), ix + bit(b); da, db = d[tuple(A.T)], d[tuple(B.T)]; m = (da < 0) != (db < 0); t = np.where(m, da / np.where(m, da - db, 1), 0)[:, None]; acc[m] += (A + (B - A) * t)[m]; cnt[m] += 1
        v = acc / cnt[:, None] * self.step + self.lo; f = []
        for ax in range(3):
            u, w = [q for q in range(3) if q != ax]; sl = [slice(None)] * 3; a = [slice(1, -1)] * 3; a[ax] = slice(0, -1); b = list(a); b[ax] = slice(1, None); s0, s1 = s[tuple(a)], s[tuple(b)]
            for inside in (True, False):
                e = np.argwhere(s0 & ~s1 if inside else ~s0 & s1); e[:, u] += 1; e[:, w] += 1; U, W = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[w]; q = np.stack([no[tuple((e - U * i - W * j).T)] for i, j in ((1, 1), (0, 1), (0, 0), (1, 0))], 1); f.append(q if inside == (ax != 1) else q[:, ::-1])
        f = np.concatenate(f); g = np.stack(np.gradient(d, self.step), -1); at_ = np.clip(((v - self.lo) / self.step).round().astype(int), 0, n - 1); nor = g[tuple(at_.T)]; nor /= np.linalg.norm(nor, axis=1)[:, None] + 1e-9
        import cv2
        from scipy.ndimage import gaussian_filter
        hollow = sum(gaussian_filter(np.clip(d, -3 * r, 3 * r), r / self.step)[tuple(at_.T)] / r * -1 for r in (self.step * 1.6, self.step * 5)) / 2      # > 0 in hollows, < 0 on edges
        keep = np.ones(len(f), bool)
        for ax, q, side in open_: keep &= ((v[f][:, :, ax] - q) * side < 0).any(1)
        f = f[keep]; use, inv = np.unique(f, return_inverse=True); v, nor, hollow = v[use], nor[use], hollow[use]; f = inv.reshape(-1, 4); col = colour(v, nor, hollow) if callable(colour) else np.tile(colour, (len(v), 1)); return Geo(v, f, None, np.clip(col[f].mean(1), 0, 1), smooth)


def cube(g, k=1.0):
    """places in the picture from the side each quad faces, k metres of it to a metre"""
    return g


def front(g): return g.plane((1, 0, 0), (0, 1, 0))
def above(g): return g.plane((1, 0, 0), (0, 0, 1))
