"""A model of triangles into cubes: closed, filled inside, in few clean colours.

    M = Mesh(points, triangles, uv=…, colour=…)                        metres; several with join([...])
    grid, at = cubes(M, cell, paint)                                   paint(M, triangle, weights, cell) -> a tone for every cube, see painted()
"""
import numpy as np
import native
from voxfile import coded, linear


class Mesh:
    """v (n, 3), t (m, 3); uv (n, 2) of a picture, rows from the top; c (n, 3) linear; mat (m,) number of the material of each triangle; thin (m,): counts wherever it touches a cell"""
    def __init__(self, v, t, uv=None, c=None, mat=None, thin=None): self.v = np.asarray(v, float); self.t = np.asarray(t, np.int64); self.uv = uv; self.c = c; self.mat = np.zeros(len(self.t), int) if mat is None else np.asarray(mat); self.thin = np.zeros(len(self.t), bool) if thin is None else np.broadcast_to(np.asarray(thin, bool), len(self.t))


def join(ms):
    n = np.cumsum([0] + [len(m.v) for m in ms]); some = lambda k, w: None if all(getattr(m, k) is None for m in ms) else np.concatenate([np.full((len(m.v), w), 1.0) if getattr(m, k) is None else getattr(m, k) for m in ms])
    return Mesh(np.concatenate([m.v for m in ms]), np.concatenate([m.t + a for m, a in zip(ms, n)]), some('uv', 2), some('c', 3), np.concatenate([m.mat for m in ms]), np.concatenate([m.thin for m in ms]))


def fetch(img, uv, cover):
    """linear picture (h, w, 3 or 4) at uv, averaged over about `cover` dots, repeated beyond 0..1"""
    import cv2
    k = max(1, int(round(cover)));
    if k > 1: img = cv2.blur(np.pad(img, ((k, k), (k, k), (0, 0)), 'wrap'), (k, k))[k:-k, k:-k]
    h, w = img.shape[:2]; return img[np.floor(uv[:, 1] * h).astype(int) % h, np.floor(uv[:, 0] * w).astype(int) % w]


def spread(M, tri):
    """dots of a picture of size 1 that a metre covers, for each triangle"""
    a, b, c = (M.v[M.t[tri, i]] for i in range(3)); p, q, r = (M.uv[M.t[tri, i]] for i in range(3)); area = np.linalg.norm(np.cross(b - a, c - a), axis=1); flat = abs((q - p)[:, 0] * (r - p)[:, 1] - (q - p)[:, 1] * (r - p)[:, 0]); return np.sqrt(flat / np.maximum(area, 1e-12))


def cubes(M, cell, paint, at=None, shape=None, fill=True, half=.5, pad=1):
    """-> grid [x][y][z] of tones (uint16), corner of cell 0 0 0 in metres. at: where the grid shall lie (default: the room's own grid, corners at whole multiples of the cell). What is inside takes the tone of the nearest outer cube."""
    if at is None: at = (np.floor(M.v.min(0) / cell + 1e-6) - pad) * cell; shape = None
    at = np.asarray(at, float); shape = tuple(int(n) for n in (shape or np.ceil((M.v.max(0) - at) / cell - 1e-6) + pad)); P = (M.v[M.t] - at) / cell
    tri, a, b = native.hits(P, shape, M.thin, half); on = tri >= 0; grid = np.zeros(shape, np.uint16); k = tri[on]; w = np.stack([1 - a[on] - b[on], a[on], b[on]], 1); grid[on] = paint(M, k, w, cell)
    if fill:
        inside = (grid == 0) & (native.air(grid != 0) != 2)
        if inside.any(): from scipy.ndimage import distance_transform_edt as edt; ix = edt(grid == 0, return_distances=False, return_indices=True); grid[inside] = grid[tuple(i[inside] for i in ix)]
    return grid, at


def tones(colours, k, seed=1, weights=None):
    """few clean colours out of many: linear (n, 3) -> number of its tone for each, tones in sRGB 0..255. Groups by what the eye tells apart, takes the middle one of each group."""
    from scipy.cluster.vq import kmeans2
    x = coded(np.asarray(colours, float)); lab = x @ np.array([[.3, .55, -.3], [.55, -.5, -.3], [.15, -.05, .6]]); lab[:, 1:] *= 1.4; u = np.unique(np.rint(x / 4), axis=0); k = min(k, len(u))
    if k < 2: return np.zeros(len(x), int), np.median(x, 0, keepdims=True)
    rng = np.random.default_rng(seed); pick = [rng.integers(len(lab))]; d = np.full(len(lab), 1e18)
    for _ in range(k - 1): d = np.minimum(d, ((lab - lab[pick[-1]]) ** 2).sum(1)); pick.append(int(np.argmax(d * rng.random(len(d)) ** .2)))
    _, lb = kmeans2(lab, lab[pick], 12, minit='matrix'); used = np.unique(lb); return np.searchsorted(used, lb), np.array([np.median(x[lb == q], 0) for q in used])


def mirror(grid, axis=0):
    """the half at the start of the axis, turned over onto the other half: for what is symmetric"""
    n = grid.shape[axis]; s = [slice(None)] * 3; s[axis] = slice(0, n // 2); f = [slice(None)] * 3; f[axis] = slice(None, None, -1); g = grid.copy(); h = g[tuple(s)][tuple(f)]; s[axis] = slice(n - n // 2, n); g[tuple(s)] = h; return g


def crumbs(grid, least=6):
    """bits of fewer than `least` cubes that hang in the air are taken away"""
    from scipy.ndimage import label
    lb, n = label(grid > 0, np.ones((3, 3, 3))); size = np.bincount(lb.ravel()); grid[(size < least)[lb] & (lb > 0)] = 0; return grid
